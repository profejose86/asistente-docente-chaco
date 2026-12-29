const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');
const { chromium } = require(path.join(os.homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));

const root = path.resolve(__dirname, '..');
const folder = path.join(__dirname, 'Perfiles');
const files = fs.readdirSync(folder).filter(name => name.endsWith('.json')).sort();
const profiles = files.map(name => JSON.parse(fs.readFileSync(path.join(folder, name), 'utf8')));
const hashes = () => files.map(name => crypto.createHash('sha256').update(fs.readFileSync(path.join(folder, name))).digest('hex'));
const screenshotDir = path.join(root, 'output', 'etapa3-inconsistencias');

test('Etapa 3: centro visual de inconsistencias en Perfil Docente', { timeout: 180000 }, async t => {
  const beforeHashes = hashes();
  fs.mkdirSync(screenshotDir, { recursive: true });
  const server = require('../tools/motor01-preview.cjs').createMotor01Server();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const browser = await chromium.launch({
    executablePath: process.env.ADC_CHROME_PATH || (process.platform === 'win32' ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : undefined),
    headless: true
  });

  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
    await context.route(/^https?:\/\/(?!127\.0\.0\.1:)/, route => route.abort());
    const page = await context.newPage();
    const pageErrors = [];
    page.on('pageerror', err => pageErrors.push(err.message));

    await page.goto(`http://127.0.0.1:${server.address().port}/adc/index.html?adc-preview=1`);
    await page.waitForFunction(() => Boolean(window.adcInconsistencies && window.adcInconsistencyCenter));
    // La fachada vigente abre Inicio; esta suite verifica explícitamente Perfil.
    await page.locator('#tabP').click();
    await page.evaluate(() => {
      window.testNotices = [];
      window.adcDialogs.alert = async message => { window.testNotices.push(message); };
    });

    async function importProfile(profile) {
      return page.evaluate(async raw => {
        const count = window.testNotices.length;
        const text = typeof raw === 'string' ? raw : JSON.stringify(raw);
        importJSONFile({ target: { files: [new File([text], 'fixture.json', { type: 'application/json' })] } });
        await new Promise((resolve, reject) => {
          let tries = 0;
          const timer = setInterval(() => {
            if (window.testNotices.length > count) { clearInterval(timer); resolve(); }
            else if (++tries > 100) { clearInterval(timer); reject(Error('FileReader sin resultado')); }
          }, 10);
        });
        window.adcInconsistencyCenter.refresh();
        return window.testNotices.at(-1);
      }, profile);
    }

    await t.test('1. Ubicación, estado inicial contraído y ausencia de botones de Etapa 4', async () => {
      const info = await page.evaluate(() => {
        const center = document.getElementById('adcInconsistencyCenter');
        const profile = document.getElementById('profile');
        const firstSection = document.querySelector('#profile > section');
        const title = document.getElementById('adcInconsistencyCenterTitle');
        const toggle = document.getElementById('adcInconsistencyCenterToggle');
        const body = document.getElementById('adcInconsistencyCenterBody');
        const ids = [...document.querySelectorAll('[id]')].map(n => n.id);
        return {
          exists: Boolean(center),
          isFirstChild: profile.firstElementChild === center,
          tagName: center.tagName,
          firstSectionHeading: firstSection?.querySelector('h2')?.textContent?.trim(),
          role: center.getAttribute('role'),
          labelledBy: center.getAttribute('aria-labelledby'),
          titleText: title?.textContent?.trim(),
          expanded: center.dataset.expanded,
          ariaExpanded: toggle?.getAttribute('aria-expanded'),
          bodyHidden: body?.hidden,
          uniqueIds: new Set(ids).size === ids.length,
          hasLegacyPendingNote: Boolean(document.getElementById('adcProfilePendingNote')),
          noPopups: !document.querySelector('.adc-review:not([hidden]), .adc-pending-card:not([hidden])')
        };
      });
      assert.equal(info.exists, true);
      assert.equal(info.isFirstChild, true);
      assert.equal(info.tagName, 'DIV');
      assert.match(info.firstSectionHeading, /1\. Datos personales/);
      assert.equal(info.role, 'region');
      assert.equal(info.labelledBy, 'adcInconsistencyCenterTitle');
      assert.equal(info.titleText, 'Revisión de tus datos');
      assert.equal(info.expanded, 'false');
      assert.equal(info.ariaExpanded, 'false');
      assert.equal(info.bodyHidden, true);
      assert.equal(info.uniqueIds, true);
      assert.equal(info.hasLegacyPendingNote, true);
      assert.equal(info.noPopups, true);
    });

    await t.test('2. Comparación exacta contra adcInconsistencies para los 10 perfiles originales', async () => {
      for (let i = 0; i < profiles.length; i++) {
        const notice = await importProfile(profiles[i]);
        assert.match(notice, /Respaldo importado/, `P${i + 1}`);

        const comparison = await page.evaluate(() => {
          djChosen = {};
          djRender();
          window.adcInconsistencyCenter.expand();
          window.adcInconsistencyCenter.refresh();

          const engine = window.adcInconsistencies;
          const active = engine.getActive().filter(it => it.status !== 'resolved');
          const counts = engine.count();
          const grouped = engine.groupBy('institution');

          const expectedPending = { error: 0, warning: 0, info: 0 };
          let expectedReviewed = 0;
          for (const it of active) {
            if (it.status === 'reviewed') expectedReviewed++;
            else expectedPending[it.severity]++;
          }

          const cards = [...document.querySelectorAll('#adcInconsistencyCenter .adc-inc-card')];
          const cardIds = cards.map(c => c.dataset.adcIncId);
          const groupKeys = [...document.querySelectorAll('#adcInconsistencyCenter .adc-inc-group')].map(g => g.dataset.adcIncGroup);
          const chipVal = key => {
            const node = document.querySelector(`#adcInconsistencyCenter [data-adc-inc-count="${key}"]`);
            return node ? Number(node.dataset.adcIncValue) : 0;
          };
          const buttons = [...document.querySelectorAll('#adcInconsistencyCenter button')].map(b => b.textContent.trim());

          // Verificar orden rojo -> naranja -> azul dentro de cada subgrupo
          const orderViolations = [];
          const sevRank = { error: 0, warning: 1, info: 2 };
          for (const sg of document.querySelectorAll('#adcInconsistencyCenter .adc-inc-subgroup')) {
            let prev = -1;
            for (const c of sg.querySelectorAll('.adc-inc-card')) {
              const r = sevRank[c.dataset.adcIncSeverity] ?? 9;
              if (r < prev) orderViolations.push({ prev, r, id: c.dataset.adcIncId });
              prev = r;
            }
          }

          return {
            activeCount: active.length,
            cardCount: cards.length,
            uniqueCardIds: new Set(cardIds).size,
            sameIds: [...new Set(cardIds)].sort().join('|') === [...new Set(active.map(it => it.id))].sort().join('|'),
            sameGroups: [...groupKeys].sort().join('|') === Object.keys(grouped).sort().join('|'),
            pendingMatch: chipVal('error') === expectedPending.error &&
              chipVal('warning') === expectedPending.warning &&
              chipVal('info') === expectedPending.info &&
              chipVal('reviewed') === expectedReviewed,
            enginePending: counts.pending,
            uiPending: Number(document.getElementById('adcInconsistencyCenter').dataset.pendingCount),
            buttons,
            orderViolations,
            emptyText: document.querySelector('#adcInconsistencyCenter .adc-inc-empty')?.textContent || ''
          };
        });

        assert.equal(comparison.cardCount, comparison.activeCount, `cantidad tarjetas P${i + 1}`);
        assert.equal(comparison.uniqueCardIds, comparison.cardCount, `sin duplicados P${i + 1}`);
        assert.equal(comparison.sameIds, true, `IDs coincidentes P${i + 1}`);
        assert.equal(comparison.sameGroups, true, `grupos coincidentes P${i + 1}`);
        assert.equal(comparison.pendingMatch, true, `contadores por gravedad P${i + 1}`);
        assert.equal(comparison.uiPending, comparison.enginePending, `total pendiente P${i + 1}`);
        assert.deepEqual(comparison.orderViolations, [], `orden rojo/naranja/azul P${i + 1}`);
        if (comparison.activeCount === 0) {
          assert.match(comparison.emptyText, /no implica que todos tus datos estén completos/i, `mensaje discreto P${i + 1}`);
        }
        // Botones autorizados en el Centro (Etapa 4 agrega Resolver / Resolver siguiente / Confirmar revisión)
        for (const label of comparison.buttons) {
          assert.match(label, /^(Ver revisión|Seguir editando|Resolver|Resolver siguiente|Confirmar revisión|Confirmar|Cancelar)$/);
        }
      }
    });

    await t.test('3. Estado sin inconsistencias: mensaje discreto sin afirmar completitud total', async () => {
      await page.evaluate(() => {
        window.adcInconsistencies.resetState();
        applyData({
          nombre: 'Docente Prueba',
          apellidos: 'Prueba',
          nombres: 'Docente',
          dni: '30111222',
          sexo: 'F',
          perfilDJ: {
            nacimiento: '1988-05-10',
            clase: '1988',
            domicilio: 'Calle Falsa',
            numeroCalle: '123',
            localidad: 'Resistencia',
            registro: '4567'
          },
          inst: [{
            id: 1,
            name: 'EES N.º 99 Prueba',
            level: 'Secundario',
            office: 'OF-99',
            entries: [{
              djUid: 'e-clean-1',
              type: 'asignatura',
              subject: 'Historia',
              course: '1° A',
              revista: 'Titular',
              turno: 'Mañana',
              schedule: [1, 0, 1, 0, 0, 0, 0],
              djIntervals: [
                { day: 0, start: '08:00', end: '08:40' },
                { day: 2, start: '08:00', end: '08:40' }
              ],
              djPeriods: [{ id: 'p1', desde: '2020-03-01', hasta: '', modo: 'continua' }]
            }]
          }]
        });
        djChosen = {};
        tab('dj');
        djRender();
        const djPresEl = document.getElementById('djPresentedAt');
        if (djPresEl) djPresEl.value = '1';
        const djPresInput = (typeof djValidationField === 'function' && djValidationField('dj01-p2-presentada')) ||
          document.querySelector('[data-dj01-input="dj01-p2-presentada"]');
        if (djPresInput) {
          djPresInput.value = 'EES N.º 99 Prueba';
          djPresInput.dispatchEvent(new Event('input', { bubbles: true }));
        }
        const djLugarInput = (typeof djValidationField === 'function' && djValidationField('dj01-p2-lugar')) ||
          document.querySelector('[data-dj01-input="dj01-p2-lugar"]');
        if (djLugarInput) {
          djLugarInput.value = 'Resistencia';
          djLugarInput.dispatchEvent(new Event('input', { bubbles: true }));
        }
        tab('profile');
        const desdeEl = document.getElementById('desde');
        const hastaEl = document.getElementById('hasta');
        const escEl = document.getElementById('escuelaSelect');
        if (desdeEl) desdeEl.value = '2026-12-21';
        if (hastaEl) hastaEl.value = '2026-12-21';
        if (escEl) {
          if (![...escEl.options].some(o => o.value === '1')) {
            const opt = document.createElement('option');
            opt.value = '1';
            opt.textContent = 'EES N.º 99 Prueba';
            escEl.append(opt);
          }
          escEl.value = '1';
        }
        window.adcInconsistencyCenter.collapse();
        window.adcInconsistencyCenter.refresh();
      });

      const state = await page.evaluate(() => {
        const active = window.adcInconsistencies.getActive();
        const center = document.getElementById('adcInconsistencyCenter');
        const msg = center.querySelector('.adc-inc-empty')?.textContent?.trim() || '';
        const toggle = document.getElementById('adcInconsistencyCenterToggle');
        return {
          activeLen: active.length,
          activeIds: active.map(x => x.id),
          hasIssues: center.dataset.hasIssues,
          msg,
          toggleHidden: toggle.hidden
        };
      });
      assert.deepEqual(state.activeIds, [], 'perfil completo sin inconsistencias automáticas');
      assert.equal(state.activeLen, 0);
      assert.equal(state.hasIssues, 'false');
      assert.match(state.msg, /No se detectaron inconsistencias automáticas/i);
      assert.match(state.msg, /no implica que todos tus datos estén completos/i);
      assert.equal(state.toggleHidden, true);

      await page.setViewportSize({ width: 1440, height: 1000 });
      await page.locator('html').evaluate(el => { el.dataset.theme = 'light'; });
      await page.locator('#adcInconsistencyCenter').screenshot({ path: path.join(screenshotDir, 'estado-vacio-escritorio-claro.png') });
    });

    await t.test('4. Múltiples gravedades (rojo/naranja/azul), bloqueo, advertencia revisada y edición en vivo sin duplicados', async () => {
      await importProfile(profiles[8]); // P09: F01 warning + info (numeroCalle, registro)
      await page.evaluate(() => {
        tab('profile');
        // Introducir error estructural (DNI inválido) y un período invertido en P09
        const dniInput = document.getElementById('dni');
        dniInput.value = '123';
        dniInput.dispatchEvent(new Event('input', { bubbles: true }));
        inst[0].entries[0].djPeriods = [{ id: 'p-bad', desde: '2026-10-10', hasta: '2026-01-01', modo: 'fecha' }];
        render();
        djChosen = {};
        djRender();
        window.adcInconsistencyCenter.expand();
        window.adcInconsistencyCenter.refresh();
      });

      const mixed = await page.evaluate(() => {
        const active = window.adcInconsistencies.getActive();
        const cards = [...document.querySelectorAll('#adcInconsistencyCenter .adc-inc-card')];
        const badges = cards.map(c => c.querySelector('.adc-inc-badge')?.textContent?.trim());
        const hasBlockFlag = cards.some(c => /Impide finalizar/i.test(c.querySelector('.adc-inc-block-flag')?.textContent || ''));
        const hasSvgIcons = cards.every(c => Boolean(c.querySelector('.adc-inc-icon')));
        const errorWarningInfoPresent = ['error', 'warning', 'info'].every(sev => active.some(it => it.severity === sev));
        const groups = [...document.querySelectorAll('#adcInconsistencyCenter .adc-inc-group-title')].map(n => n.textContent.trim());
        const globalFirst = groups[0] === 'Datos personales y generales';
        return { count: cards.length, badges, hasBlockFlag, hasSvgIcons, errorWarningInfoPresent, groups, globalFirst };
      });
      assert.equal(mixed.errorWarningInfoPresent, true);
      assert.equal(mixed.hasBlockFlag, true);
      assert.equal(mixed.hasSvgIcons, true);
      assert.equal(mixed.globalFirst, true);
      assert.ok(mixed.badges.includes('Error comprobado'));
      assert.ok(mixed.badges.includes('Requiere revisión'));
      assert.ok(mixed.badges.includes('Información pendiente'));

      // Confirmar una advertencia revisable desde la API del motor y verificar separación visual y de contadores
      const revCheck = await page.evaluate(() => {
        const warn = window.adcInconsistencies.getActive().find(it => it.severity === 'warning' && it.reviewable);
        if (!warn) return { ok: false };
        const beforePending = window.adcInconsistencies.count().pending;
        const confirmed = window.adcInconsistencies.confirmReview(warn.id);
        window.adcInconsistencyCenter.refresh();
        const afterPending = window.adcInconsistencies.count().pending;
        const afterReviewed = window.adcInconsistencies.count().reviewed;
        const card = document.querySelector(`#adcInconsistencyCenter [data-adc-inc-id="${CSS.escape(warn.id)}"]`);
        const reviewedChip = document.querySelector('#adcInconsistencyCenter [data-adc-inc-count="reviewed"]');
        return {
          ok: confirmed.ok,
          beforePending,
          afterPending,
          afterReviewed,
          cardHasReviewedClass: card?.classList.contains('is-reviewed'),
          cardStateText: card?.querySelector('.adc-inc-state')?.textContent?.trim(),
          reviewedChipValue: reviewedChip ? Number(reviewedChip.dataset.adcIncValue) : 0
        };
      });
      assert.equal(revCheck.ok, true);
      assert.equal(revCheck.afterPending, revCheck.beforePending - 1);
      assert.equal(revCheck.afterReviewed, 1);
      assert.equal(revCheck.cardHasReviewedClass, true);
      assert.equal(revCheck.cardStateText, 'Revisada');
      assert.equal(revCheck.reviewedChipValue, 1);

      // Capturas escritorio (claro y oscuro) con las tres gravedades + revisada
      await page.setViewportSize({ width: 1440, height: 1000 });
      await page.locator('html').evaluate(el => { el.dataset.theme = 'light'; });
      await page.locator('#adcInconsistencyCenter').scrollIntoViewIfNeeded();
      await page.screenshot({ path: path.join(screenshotDir, 'panel-expandido-escritorio-claro.png') });
      await page.locator('html').evaluate(el => { el.dataset.theme = 'dark'; });
      await page.screenshot({ path: path.join(screenshotDir, 'panel-expandido-escritorio-oscuro.png') });

      // Capturas móvil emulado (390px, claro y oscuro) + 2 columnas sin desborde horizontal
      await page.setViewportSize({ width: 390, height: 844 });
      const infoChipPlural = await page.locator('#adcInconsistencyCenter [data-adc-inc-count="info"]').textContent();
      assert.match(infoChipPlural, /\b3 avisos informativos\b/);
      const mobileGridCols = await page.locator('#adcInconsistencyCenter .adc-inc-counters').evaluate(el => ({
        display: getComputedStyle(el).display,
        cols: getComputedStyle(el).gridTemplateColumns.trim().split(/\s+/).length
      }));
      assert.equal(mobileGridCols.display, 'grid');
      assert.equal(mobileGridCols.cols, 2, 'contadores en 2 columnas en 390px');
      for (const theme of ['light', 'dark']) {
        await page.locator('html').evaluate((el, value) => { el.dataset.theme = value; }, theme);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
        assert.equal(overflow, false, `sin desborde móvil ${theme}`);
        await page.locator('#adcInconsistencyCenter').scrollIntoViewIfNeeded();
        await page.screenshot({ path: path.join(screenshotDir, `panel-expandido-movil-${theme}.png`) });
      }
      await page.setViewportSize({ width: 320, height: 740 });
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth), false, 'sin desborde 320px');
      const narrowCols = await page.locator('#adcInconsistencyCenter .adc-inc-counters').evaluate(el =>
        getComputedStyle(el).gridTemplateColumns.trim().split(/\s+/).length
      );
      assert.equal(narrowCols, 1, 'contadores vuelven a 1 columna en 320px');

      // Verificar singular «1 aviso informativo» al completar número de calle y registro
      const singularCheck = await page.evaluate(async () => {
        const numInput = document.getElementById('perfilNumeroCalle');
        const regInput = document.getElementById('perfilRegistro');
        if (!numInput || !regInput) return '';
        numInput.value = '456';
        regInput.value = '1234';
        numInput.dispatchEvent(new Event('input', { bubbles: true }));
        regInput.dispatchEvent(new Event('input', { bubbles: true }));
        await new Promise(r => setTimeout(r, 40));
        const text = document.querySelector('#adcInconsistencyCenter [data-adc-inc-count="info"]')?.textContent?.trim() || '';
        numInput.value = '';
        regInput.value = '';
        numInput.dispatchEvent(new Event('input', { bubbles: true }));
        regInput.dispatchEvent(new Event('input', { bubbles: true }));
        await new Promise(r => setTimeout(r, 40));
        return text;
      });
      assert.match(singularCheck, /\b1 aviso informativo\b/);

      // Corrección en vivo sin duplicados ni recarga
      const liveFix = await page.evaluate(async () => {
        const dniInput = document.getElementById('dni');
        const beforeCards = document.querySelectorAll('#adcInconsistencyCenter .adc-inc-card').length;
        dniInput.value = '30123456';
        dniInput.dispatchEvent(new Event('input', { bubbles: true }));
        await new Promise(r => setTimeout(r, 40));
        const expected = window.adcInconsistencies.getActive().filter(it => it.status !== 'resolved');
        const afterCards = document.querySelectorAll('#adcInconsistencyCenter .adc-inc-card').length;
        const dniCardStillThere = Boolean(document.querySelector('#adcInconsistencyCenter [data-adc-inc-id="perfil:PROFILE_DNI_INVALID:dni"]'));
        const dlIdCardStillThere = Boolean(document.querySelector('#adcInconsistencyCenter [data-adc-inc-id="dl01:DL01_IDENTITY_REQUIRED:perfil"]'));
        const ids = [...document.querySelectorAll('#adcInconsistencyCenter .adc-inc-card')].map(c => c.dataset.adcIncId);
        return {
          beforeCards,
          afterCards,
          expectedLen: expected.length,
          dniCardStillThere,
          dlIdCardStillThere,
          uniqueIds: new Set(ids).size === ids.length
        };
      });
      assert.equal(liveFix.dniCardStillThere, false);
      assert.equal(liveFix.dlIdCardStillThere, false);
      assert.equal(liveFix.afterCards, liveFix.expectedLen);
      assert.ok(liveFix.afterCards < liveFix.beforeCards);
      assert.equal(liveFix.uniqueIds, true);
    });

    await t.test('5. Teclado («Ver revisión», «Seguir editando», Escape), sin cambios de datos y exclusión en impresión/PDF', async () => {
      await page.setViewportSize({ width: 1440, height: 1000 });
      await page.locator('html').evaluate(el => { el.dataset.theme = 'light'; });
      const dataBefore = await page.evaluate(() => {
        window.adcInconsistencyCenter.collapse();
        return JSON.stringify(data());
      });

      const toggle = page.locator('#adcInconsistencyCenterToggle');
      await toggle.focus();
      await page.keyboard.press('Enter');
      assert.equal(await toggle.getAttribute('aria-expanded'), 'true');
      assert.equal(await toggle.textContent(), 'Seguir editando');

      // Escape contrae y devuelve el foco a "Ver revisión"
      await page.keyboard.press('Escape');
      assert.equal(await toggle.getAttribute('aria-expanded'), 'false');
      assert.equal(await toggle.textContent(), 'Ver revisión');
      assert.equal(await page.evaluate(() => document.activeElement?.id), 'adcInconsistencyCenterToggle');

      // Espacio abre, clic en "Seguir editando" inferior cierra sin tocar datos ni confirmaciones
      await page.keyboard.press('Space');
      assert.equal(await toggle.getAttribute('aria-expanded'), 'true');
      const reviewedBefore = await page.evaluate(() => window.adcInconsistencies.count().reviewed);
      await page.locator('#adcInconsistencyCenterCollapse').click();
      assert.equal(await toggle.getAttribute('aria-expanded'), 'false');
      assert.equal(await page.evaluate(() => window.adcInconsistencies.count().reviewed), reviewedBefore);
      assert.equal(await page.evaluate(() => JSON.stringify(data())), dataBefore);

      // Exclusión en impresión / PDF
      await page.emulateMedia({ media: 'print' });
      assert.equal(await page.locator('#adcInconsistencyCenter').evaluate(el => getComputedStyle(el).display), 'none');
      await page.emulateMedia({ media: 'screen' });
    });

    await t.test('6. Contrato domicilio -> dj01-p2-domicilio y hashes de JSON intactos', async () => {
      await page.evaluate(() => {
        tab('dj');
        djChosen = {};
        djRender();
      });
      await page.waitForSelector('#djSheet2 [data-dj01-input="dj01-p2-domicilio"]');
      const domContract = await page.evaluate(() => {
        const input = document.querySelector('#djSheet2 [data-dj01-input="dj01-p2-domicilio"]');
        const prev = input.value;
        input.value = '';
        input.dispatchEvent(new Event('input', { bubbles: true }));
        window.adcInconsistencyCenter.expand();
        window.adcInconsistencyCenter.refresh();
        const items = window.adcInconsistencies.filter({ formId: 'dj01', fieldId: 'dj01-p2-domicilio' });
        const card = items.length ? document.querySelector(`#adcInconsistencyCenter [data-adc-inc-id="${CSS.escape(items[0].id)}"]`) : null;
        input.value = prev;
        input.dispatchEvent(new Event('input', { bubbles: true }));
        return {
          len: items.length,
          fieldId: items[0]?.fieldId,
          rendered: Boolean(card),
          cardText: card?.textContent || ''
        };
      });
      assert.equal(domContract.len, 1);
      assert.equal(domContract.fieldId, 'dj01-p2-domicilio');
      assert.equal(domContract.rendered, true);
      assert.match(domContract.cardText, /Domicilio/i);
    });

    assert.deepEqual(pageErrors, [], 'sin errores de consola/página');
    assert.deepEqual(hashes(), beforeHashes, 'hashes SHA-256 de los 10 perfiles intactos');
  } finally {
    await browser.close();
    server.close();
  }
});
