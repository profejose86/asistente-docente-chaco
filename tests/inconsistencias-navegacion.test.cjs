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
const screenshotDir = path.join(root, 'output', 'etapa4-navegacion');

test('Etapa 4: navegación guiada, resolución, confirmación e invalidación en Perfil Docente', { timeout: 180000 }, async t => {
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

    await t.test('1. Resolver DNI inválido -> corregir -> multi-resolución -> volver a revisión conservando borrador', async () => {
      await importProfile(profiles[8]); // P09
      await page.evaluate(() => {
        tab('profile');
        document.getElementById('dni').value = '123';
        document.getElementById('dni').dispatchEvent(new Event('input', { bubbles: true }));
        document.getElementById('perfilApellidos').value = 'ApellidoBorrador';
        document.getElementById('perfilApellidos').dispatchEvent(new Event('input', { bubbles: true }));
        djChosen = {};
        djRender();
        window.adcInconsistencyCenter.expand();
        window.adcInconsistencyCenter.refresh();
      });

      // Captura 1: tarjetas con acciones de Etapa 4
      await page.locator('#adcInconsistencyCenter').scrollIntoViewIfNeeded();
      await page.screenshot({ path: path.join(screenshotDir, '1-revision-tarjetas-etapa4.png') });

      const dniCard = page.locator('#adcInconsistencyCenter [data-adc-inc-id="perfil:PROFILE_DNI_INVALID:dni"]');
      assert.equal(await dniCard.locator('[data-adc-inc-action="resolve"]').count(), 1);
      // Error rojo NO puede ofrecer "Confirmar revisión"
      assert.equal(await dniCard.locator('[data-adc-inc-action="confirm-open"]').count(), 0);

      await dniCard.locator('[data-adc-inc-action="resolve"]').click();
      await page.waitForSelector('#adcGuidanceBar:not([hidden])');

      const afterJump = await page.evaluate(() => ({
        activeId: document.activeElement?.id,
        dniValue: document.getElementById('dni').value,
        hasTargetClass: document.getElementById('dni').classList.contains('adc-inc-target'),
        barVisible: !document.getElementById('adcGuidanceBar').hidden,
        barSeverity: document.getElementById('adcGuidanceBar').dataset.severity,
        barHasConfirm: Boolean(document.querySelector('#adcGuidanceBar [data-adc-gb-action="confirm"]'))
      }));
      assert.equal(afterJump.activeId, 'dni');
      assert.equal(afterJump.dniValue, '123', 'no modifica automáticamente el dato');
      assert.equal(afterJump.hasTargetClass, true);
      assert.equal(afterJump.barVisible, true);
      assert.equal(afterJump.barSeverity, 'error');
      assert.equal(afterJump.barHasConfirm, false, 'error rojo sin confirmar revisión');

      // Captura 2: campo resaltado + barra guía contextual
      await page.waitForTimeout(150);
      await page.screenshot({ path: path.join(screenshotDir, '2-resolver-campo-resaltado-escritorio.png') });

      // Corregir DNI: debe revalidar sin mover foco ni saltar a otro campo, y resolver DNI + DL01_IDENTITY_REQUIRED
      await page.locator('#dni').fill('30123456');
      await page.waitForTimeout(80);
      const afterFix = await page.evaluate(() => ({
        activeId: document.activeElement?.id,
        barStatus: document.getElementById('adcGuidanceBar').dataset.status,
        barSeverity: document.getElementById('adcGuidanceBar').dataset.severity,
        barText: document.getElementById('adcGuidanceBar').textContent,
        hasResolvedBadge: Boolean(document.querySelector('#adcGuidanceBar .adc-gb-resolved')),
        hasErrorBadge: Boolean(document.querySelector('#adcGuidanceBar .adc-inc-badge-error')),
        hasAnySeverityBadge: Boolean(document.querySelector('#adcGuidanceBar .adc-inc-badge')),
        dniStillActive: Boolean(window.adcInconsistencies.getById('perfil:PROFILE_DNI_INVALID:dni') && window.adcInconsistencies.getById('perfil:PROFILE_DNI_INVALID:dni').status !== 'resolved'),
        dlIdStillActive: Boolean(window.adcInconsistencies.getById('dl01:DL01_IDENTITY_REQUIRED:perfil') && window.adcInconsistencies.getById('dl01:DL01_IDENTITY_REQUIRED:perfil').status !== 'resolved')
      }));
      assert.equal(afterFix.activeId, 'dni', 'nunca cambia de campo mientras el docente escribe');
      assert.equal(afterFix.barStatus, 'resolved');
      assert.equal(afterFix.barSeverity, 'resolved');
      assert.equal(afterFix.hasResolvedBadge, true);
      assert.equal(afterFix.hasErrorBadge, false, 'sin etiqueta roja cuando ya quedó resuelta');
      assert.equal(afterFix.hasAnySeverityBadge, false, 'solo estado verde Corregido y revalidado');
      assert.match(afterFix.barText, /Corregido y revalidado/i);
      assert.equal(afterFix.dniStillActive, false);
      assert.equal(afterFix.dlIdStillActive, false);

      // Captura 3: estado corregido y revalidado
      await page.screenshot({ path: path.join(screenshotDir, '3-corregido-barra-guia-escritorio.png') });

      // Volver a revisión conserva borrador y panel expandido
      await page.locator('#adcGuidanceBar [data-adc-gb-action="back"]').click();
      await page.waitForTimeout(80);
      const afterReturn = await page.evaluate(() => ({
        view: window.adcNavigation.current(),
        expanded: window.adcInconsistencyCenter.isExpanded(),
        barHidden: document.getElementById('adcGuidanceBar').hidden,
        apellidosDraft: document.getElementById('perfilApellidos').value
      }));
      assert.equal(afterReturn.view, 'profile');
      assert.equal(afterReturn.expanded, true);
      assert.equal(afterReturn.barHidden, true);
      assert.equal(afterReturn.apellidosDraft, 'ApellidoBorrador');
    });

    await t.test('2. Múltiples instituciones y cargos: enfoque exacto (F02, F03, F01) y contrato domicile -> dj01-p2-domicilio', async () => {
      await page.evaluate(() => {
        window.adcInconsistencies.resetState();
        applyData({
          nombre: 'Docente Multi',
          apellidos: 'Multi',
          nombres: 'Docente',
          dni: '29555666',
          sexo: 'M',
          perfilDJ: { nacimiento: '1985-03-15', clase: '1985', domicilio: 'Belgrano', numeroCalle: '100', localidad: 'Resistencia', registro: '987' },
          inst: [
            {
              id: 10,
              name: 'EES N.º 10 Norte',
              level: 'Secundario',
              office: '101',
              entries: [
                {
                  djUid: 'uid-a1',
                  type: 'asignatura',
                  subject: 'Matemática',
                  course: '1° A',
                  revista: 'Titular',
                  turno: 'Mañana',
                  schedule: [2, 0, 0, 0, 0, 0, 0],
                  djIntervals: [{ day: 0, start: '08:00', end: '08:40' }, { day: 0, start: '08:40', end: '09:20' }],
                  djPeriods: [{ id: 'p1', desde: '2020-03-01', hasta: '', modo: 'continua' }]
                }
              ]
            },
            {
              id: 20,
              name: 'EES N.º 20 Sur',
              level: 'Secundario',
              office: '202',
              entries: [
                {
                  djUid: 'uid-b1',
                  type: 'asignatura',
                  subject: 'Matemática',
                  course: '2° B',
                  revista: 'Interino',
                  turno: 'Tarde',
                  schedule: [1, 0, 0, 0, 0, 0, 0],
                  djIntervals: [{ day: 0, start: '14:00', end: '14:40' }],
                  djPeriods: [{ id: 'p2', desde: '2021-03-01', hasta: '', modo: 'continua' }]
                },
                {
                  djUid: 'uid-b2',
                  type: 'asignatura',
                  subject: 'Física',
                  course: '3° C',
                  revista: 'Suplente',
                  turno: 'Tarde',
                  schedule: [0, -1, 0, 0, 0, 0, 0], // F02 en Martes (day 1)
                  djIntervals: [],
                  djPeriods: [{ id: 'p3', desde: '2026-11-10', hasta: '2026-02-01', modo: 'fecha' }] // F03 invertido
                }
              ]
            }
          ]
        });
        // Mantener acordeones contraídos inicialmente para verificar que Resolver los abre
        perfilInstitucionesAbiertas.clear();
        perfilCargosAbiertos.clear();
        render();
        tab('dj');
        djChosen = {};
        djRender();
        tab('profile');
        window.adcInconsistencyCenter.expand();
        window.adcInconsistencyCenter.refresh();
      });

      // F02: debe expandir la segunda institución y cargo uid-b2 y enfocar el input de Martes (-1)
      const inst2Id = await page.evaluate(() => inst[1].id);
      const inst1Id = await page.evaluate(() => inst[0].id);
      const f02Id = 'instituciones:ENTRY_SCHEDULE_INVALID:uid-b2:schedule:1';
      const f02Res = await page.evaluate(id => window.adcInconsistencyCenter.resolve(id), f02Id);
      assert.equal(f02Res.ok, true);
      const f02Focus = await page.evaluate(({ id1, id2 }) => ({
        val: document.activeElement?.value,
        oninput: document.activeElement?.getAttribute('oninput') || '',
        inst2Open: perfilInstitucionesAbiertas.has(id2),
        cargoB2Open: perfilCargosAbiertos.has('uid-b2'),
        inst1Open: perfilInstitucionesAbiertas.has(id1)
      }), { id1: inst1Id, id2: inst2Id });
      assert.equal(f02Focus.val, '-1');
      assert.match(f02Focus.oninput, new RegExp(`updD\\(${inst2Id},1,1,`));
      assert.equal(f02Focus.inst2Open, true);
      assert.equal(f02Focus.cargoB2Open, true);
      assert.equal(f02Focus.inst1Open, false, 'no abre la institución equivocada');

      // Corregir Martes a 0 -> F02 resuelto
      await page.locator(`#entries-${inst2Id} input[oninput*="updD(${inst2Id},1,1,"]`).fill('0');
      await page.waitForTimeout(60);
      const f02After = await page.evaluate(id => window.adcInconsistencies.getById(id), f02Id);
      assert.ok(f02After && f02After.status === 'resolved' && f02After.blocksFinalization === false);

      // F03: período invertido abre DJ-01, acordeón de institución 20 y cargo uid-b2
      const f03Id = 'instituciones:ENTRY_PERIOD_INVERTED:uid-b2:period:p3';
      const f03Res = await page.evaluate(id => window.adcInconsistencyCenter.resolve(id), f03Id);
      assert.equal(f03Res.ok, true);
      assert.equal(f03Res.view, 'dj');
      const f03Focus = await page.evaluate(() => ({
        view: window.adcNavigation.current(),
        periodAttr: document.activeElement?.getAttribute('data-dj-period'),
        fieldAttr: document.activeElement?.getAttribute('data-field')
      }));
      assert.equal(f03Focus.view, 'dj');
      assert.equal(f03Focus.periodAttr, 'uid-b2');
      assert.equal(f03Focus.fieldAttr, 'hasta');

      // Contrato domicilio -> dj01-p2-domicilio + borrador de perfil/DJ-01 conservado al volver
      await page.evaluate(() => {
        document.getElementById('perfilApellidos').value = 'BorradorDJ01';
        document.getElementById('perfilApellidos').dispatchEvent(new Event('input', { bubbles: true }));
        const dom = djValidationField('dj01-p2-domicilio');
        if (dom) { dom.value = ''; dom.dispatchEvent(new Event('input', { bubbles: true })); }
        window.adcInconsistencyCenter.refresh();
      });
      const domId = await page.evaluate(() =>
        window.adcInconsistencies.filter({ formId: 'dj01', fieldId: 'dj01-p2-domicilio' })[0]?.id || null
      );
      assert.ok(domId, 'existe inconsistencia domicilio');
      const domRes = await page.evaluate(id => window.adcInconsistencyCenter.resolve(id), domId);
      assert.equal(domRes.ok, true);
      assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('data-dj01-input')), 'dj01-p2-domicilio');
      await page.evaluate(() => {
        const dom = djValidationField('dj01-p2-domicilio');
        if (dom) { dom.value = 'Calle Corregida DJ01'; dom.dispatchEvent(new Event('input', { bubbles: true })); }
      });
      // Volver al origen usando «Volver a revisión»
      await page.locator('#adcGuidanceBar [data-adc-gb-action="back"]').click();
      await page.waitForTimeout(60);
      const djReturn = await page.evaluate(() => ({
        view: window.adcNavigation.current(),
        expanded: window.adcInconsistencyCenter.isExpanded(),
        profileDraft: document.getElementById('perfilApellidos').value,
        djDomValue: djValidationField('dj01-p2-domicilio')?.value || ''
      }));
      assert.equal(djReturn.view, 'profile');
      assert.equal(djReturn.expanded, true);
      assert.equal(djReturn.profileDraft, 'BorradorDJ01');
      assert.equal(djReturn.djDomValue, 'Calle Corregida DJ01');

      // DL-01: resolver desde Perfil Docente, editar y volver conservando datos, borrador y contexto
      await page.evaluate(() => {
        const hasta = document.getElementById('hasta');
        const desde = document.getElementById('desde');
        const escSel = document.getElementById('escuelaSelect');
        if (escSel && escSel.options.length > 1) escSel.value = escSel.options[1].value;
        if (desde) desde.value = '';
        if (hasta) hasta.value = '2026-12-22';
        window.adcInconsistencyCenter.refresh();
      });
      const dlId = await page.evaluate(() =>
        window.adcInconsistencies.filter({ formId: 'dl01', fieldId: 'desde' })[0]?.id || null
      );
      assert.ok(dlId, 'existe inconsistencia DL-01 desde');
      const dlRes = await page.evaluate(id => window.adcInconsistencyCenter.resolve(id), dlId);
      assert.equal(dlRes.ok, true);
      assert.equal(dlRes.view, 'license');
      assert.equal(await page.evaluate(() => document.activeElement?.id), 'desde');
      await page.locator('#desde').fill('2026-12-21');
      await page.locator('#adcGuidanceBar [data-adc-gb-action="back"]').click();
      await page.waitForTimeout(60);
      const dlReturn = await page.evaluate(() => ({
        view: window.adcNavigation.current(),
        expanded: window.adcInconsistencyCenter.isExpanded(),
        profileDraft: document.getElementById('perfilApellidos').value,
        dlDesde: document.getElementById('desde')?.value || '',
        dlHasta: document.getElementById('hasta')?.value || ''
      }));
      assert.equal(dlReturn.view, 'profile');
      assert.equal(dlReturn.expanded, true);
      assert.equal(dlReturn.profileDraft, 'BorradorDJ01');
      assert.equal(dlReturn.dlDesde, '2026-12-21');
      assert.equal(dlReturn.dlHasta, '2026-12-22');
    });

    await t.test('3. Resolver siguiente prioriza rojo -> naranja -> azul y soporta origen trámite reutilizable', async () => {
      await page.evaluate(() => {
        tab('profile');
        document.getElementById('dni').value = '99'; // error rojo
        document.getElementById('dni').dispatchEvent(new Event('input', { bubbles: true }));
        window.restoredFromTramite = false;
        window.adcInconsistencyCenter.refresh();
      });

      const first = await page.evaluate(() => window.adcInconsistencyCenter.resolveNext({
        origin: {
          type: 'tramite',
          label: 'Volver al trámite',
          restore: () => { window.restoredFromTramite = true; }
        }
      }));
      assert.equal(first.ok, true);
      const firstInfo = await page.evaluate(() => window.adcInconsistencyCenter.getActiveGuidance());
      assert.equal(firstInfo.severity, 'error', 'prioriza rojo primero');
      assert.equal(firstInfo.originType, 'tramite');
      assert.equal(firstInfo.originLabel, 'Volver al trámite');
      assert.equal(await page.locator('#adcGuidanceBar [data-adc-gb-action="back"]').textContent(), 'Volver al trámite');

      // Pasar al siguiente sin saltos automáticos
      await page.locator('#adcGuidanceBar [data-adc-gb-action="next"]').click();
      const secondInfo = await page.evaluate(() => window.adcInconsistencyCenter.getActiveGuidance());
      assert.notEqual(secondInfo.itemId, firstInfo.itemId);

      // Volver al trámite ejecuta callback de restauración
      await page.locator('#adcGuidanceBar [data-adc-gb-action="back"]').click();
      assert.equal(await page.evaluate(() => window.restoredFromTramite), true);
    });

    await t.test('4. Confirmar revisión: advertencias revisables, cancelación, invalidación al editar y rechazo en errores/info', async () => {
      await importProfile(profiles[8]); // P09: F01 warning revisable + info (numeroCalle, registro)
      await page.evaluate(() => {
        tab('profile');
        djChosen = {};
        djRender();
        window.adcInconsistencyCenter.expand();
        window.adcInconsistencyCenter.refresh();
      });

      // Avisos informativos NO muestran Confirmar revisión
      const infoConfirmCount = await page.locator('#adcInconsistencyCenter .adc-inc-card.adc-inc-sev-info [data-adc-inc-action="confirm-open"]').count();
      assert.equal(infoConfirmCount, 0, 'informativos sin confirmación innecesaria');

      const warnId = await page.evaluate(() =>
        window.adcInconsistencies.getActive().find(it => it.severity === 'warning' && it.reviewable)?.id || null
      );
      assert.ok(warnId);

      const warnCard = page.locator(`#adcInconsistencyCenter [data-adc-inc-id="${warnId}"]`);
      const beforePending = await page.evaluate(() => window.adcInconsistencies.count().pending);

      // Abrir explicación previa y cancelar: nada cambia
      await warnCard.locator('[data-adc-inc-action="confirm-open"]').click();
      assert.match(await warnCard.locator('.adc-inc-confirm-box').textContent(), /sin modificar tus datos/i);
      await warnCard.locator('[data-adc-inc-action="confirm-cancel"]').click();
      assert.equal(await page.evaluate(() => window.adcInconsistencies.count().pending), beforePending);

      // Confirmar explícitamente sin cambiar datos
      await warnCard.locator('[data-adc-inc-action="confirm-open"]').click();
      await warnCard.locator('[data-adc-inc-action="confirm-accept"]').click();
      assert.equal(await page.evaluate(id => window.adcInconsistencies.getById(id)?.status, warnId), 'reviewed');
      assert.equal(await page.evaluate(() => window.adcInconsistencies.count().pending), beforePending - 1);

      // Cambiar dato relacionado invalida la confirmación automáticamente
      await page.evaluate(() => {
        inst[1].entries[0].djPeriods = [{ id: 'p-new', desde: '', hasta: '2026-06-01', modo: 'fecha' }];
        window.adcInconsistencyCenter.refresh();
      });
      assert.equal(await page.evaluate(id => window.adcInconsistencies.getById(id)?.status, warnId), 'pending');

      // Motor rechaza confirmación sobre error rojo
      const errConfirm = await page.evaluate(() => {
        document.getElementById('dni').value = '12';
        document.getElementById('dni').dispatchEvent(new Event('input', { bubbles: true }));
        window.adcInconsistencies.revalidate();
        return window.adcInconsistencies.confirmReview('perfil:PROFILE_DNI_INVALID:dni');
      });
      assert.equal(errConfirm.ok, false);
      assert.equal(errConfirm.reason, 'error_not_reviewable');
    });

    await t.test('5. Destino ambiguo (F04 duplicado) o inexistente: sin botón Resolver ni navegación incorrecta', async () => {
      const missingRes = await page.evaluate(() => window.adcInconsistencyCenter.resolve('id-que-no-existe'));
      assert.equal(missingRes.ok, false);

      await page.evaluate(() => {
        window.adcInconsistencies.resetState();
        applyData({
          nombre: 'Docente F04',
          dni: '30111222',
          inst: [{
            id: 1,
            name: 'EES Dup',
            level: 'Secundario',
            office: '1',
            entries: [
              { djUid: 'dup-uid', type: 'asignatura', subject: 'A', revista: 'Titular', turno: 'Mañana', schedule: [1, 0, 0, 0, 0, 0, 0], djPeriods: [{ id: 'p1', desde: '2020-01-01', hasta: '', modo: 'continua' }] },
              { djUid: 'dup-uid', type: 'asignatura', subject: 'B', revista: 'Titular', turno: 'Tarde', schedule: [1, 0, 0, 0, 0, 0, 0], djPeriods: [{ id: 'p2', desde: '2020-01-01', hasta: '', modo: 'continua' }] }
            ]
          }]
        });
        window.adcInconsistencyCenter.expand();
        window.adcInconsistencyCenter.refresh();
      });

      const dupCard = page.locator('#adcInconsistencyCenter [data-adc-inc-id="instituciones:ENTRY_DUPLICATE_UID:dup-uid"]');
      assert.equal(await dupCard.count(), 1);
      assert.equal(await dupCard.locator('[data-adc-inc-action="resolve"]').count(), 0, 'F04 sin botón Resolver ambiguo');
      assert.match(await dupCard.locator('.adc-inc-card-note').textContent(), /respaldo JSON/i);
      const dupRes = await page.evaluate(() => window.adcInconsistencyCenter.resolve('instituciones:ENTRY_DUPLICATE_UID:dup-uid'));
      assert.equal(dupRes.ok, false);
      assert.equal(dupRes.reason, 'ambiguous');
    });

    await t.test('6. Movimiento reducido, teclado, móvil emulado (390px) sin tapar campo, @media print y los 10 JSON intactos', async () => {
      await importProfile(profiles[8]);
      // Probar movimiento reducido y sin animación
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.setViewportSize({ width: 390, height: 844 });
      await page.evaluate(() => {
        tab('profile');
        document.getElementById('dni').value = '123';
        document.getElementById('dni').dispatchEvent(new Event('input', { bubbles: true }));
        window.adcInconsistencyCenter.expand();
        window.adcInconsistencyCenter.refresh();
      });
      await page.locator('#adcInconsistencyCenter [data-adc-inc-id="perfil:PROFILE_DNI_INVALID:dni"] [data-adc-inc-action="resolve"]').click();
      // Esperar a que finalice el desplazamiento en móvil
      await page.evaluate(() => new Promise(resolve => {
        let last = window.scrollY;
        let stable = 0;
        const tick = () => {
          if (Math.abs(window.scrollY - last) < 0.5) stable++;
          else { stable = 0; last = window.scrollY; }
          if (stable >= 4) resolve();
          else requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }));

      const mobileVis = await page.evaluate(() => {
        const dni = document.getElementById('dni');
        const bar = document.getElementById('adcGuidanceBar');
        const r = dni.getBoundingClientRect();
        const b = bar.getBoundingClientRect();
        return {
          activeId: document.activeElement?.id,
          hasTarget: dni.classList.contains('adc-inc-target'),
          animationName: getComputedStyle(dni).animationName,
          dniTop: r.top,
          dniBottom: r.bottom,
          barTop: b.top,
          vh: window.innerHeight,
          overflow: document.documentElement.scrollWidth > window.innerWidth
        };
      });
      assert.equal(mobileVis.animationName, 'none', 'sin pulso con reduced-motion');
      assert.equal(mobileVis.activeId, 'dni', 'campo enfocado en móvil');
      assert.equal(mobileVis.hasTarget, true, 'campo resaltado en móvil');
      assert.ok(mobileVis.dniTop >= 0, `dniTop visible (${mobileVis.dniTop})`);
      assert.ok(mobileVis.dniBottom <= mobileVis.barTop - 4, `barra flotante no tapa DNI (dniBottom=${mobileVis.dniBottom}, barTop=${mobileVis.barTop})`);
      assert.equal(mobileVis.overflow, false, 'sin desborde móvil light');

      // Captura móvil DESPUÉS de finalizar el desplazamiento
      await page.locator('html').evaluate(el => { el.dataset.theme = 'light'; });
      await page.screenshot({ path: path.join(screenshotDir, '4-resolver-movil-light.png') });
      await page.locator('html').evaluate(el => { el.dataset.theme = 'dark'; });
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth), false, 'sin desborde móvil dark');

      // Exclusión en impresión/PDF
      await page.emulateMedia({ media: 'print' });
      assert.equal(await page.locator('#adcGuidanceBar').evaluate(el => getComputedStyle(el).display), 'none');
      assert.equal(await page.locator('#dni').evaluate(el => getComputedStyle(el).outlineStyle), 'none');
      await page.emulateMedia({ media: 'screen', reducedMotion: 'no-preference' });

      // Escape desde la barra guía vuelve a revisión
      await page.locator('#adcGuidanceBar').focus().catch(() => {});
      await page.locator('#adcGuidanceBar [data-adc-gb-action="back"]').focus();
      await page.keyboard.press('Escape');
      assert.equal(await page.evaluate(() => document.getElementById('adcGuidanceBar').hidden), true);

      // Todos los 10 perfiles compatibles con canResolve sin errores
      for (let i = 0; i < profiles.length; i++) {
        await importProfile(profiles[i]);
        const ok = await page.evaluate(() => {
          djChosen = {};
          djRender();
          const items = window.adcInconsistencies.getActive();
          for (const it of items) {
            const info = window.adcInconsistencyCenter.canResolve(it.id);
            if (typeof info.resolvable !== 'boolean') return false;
          }
          return true;
        });
        assert.equal(ok, true, `canResolve P${i + 1}`);
      }
    });

    assert.deepEqual(pageErrors, [], 'sin errores de consola/página');
    assert.deepEqual(hashes(), beforeHashes, 'hashes SHA-256 de los 10 JSON intactos');
  } finally {
    await browser.close();
    server.close();
  }
});
