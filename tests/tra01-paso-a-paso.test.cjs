const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const os = require('node:os');
const { chromium } = require(path.join(os.homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));

test('TRA-01 Segunda ejecución: box «Mi trámite paso a paso» debajo de recientes, barra verde Vista, claro/oscuro, movimiento reducido y móvil', { timeout: 90000 }, async () => {
  const server = require('../tools/motor01-preview.cjs').createMotor01Server();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const browser = await chromium.launch({ channel: 'chrome', headless: true });

  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
    const page = await context.newPage();
    page.setDefaultTimeout(15000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await context.route(/^https:\/\//, route => route.abort());
    await context.route('**/assets/datos/ajustes-pagina.json', route =>
      route.fulfill({ json: require('../assets/js/editor/ajustes-proyecto-datos.js').empty() })
    );

    const url = `http://127.0.0.1:${server.address().port}/adc/index.html?adc-preview=1&adc-inicio=1&adc-motor01=incapacidad`;
    await page.goto(url);
    await page.evaluate(() => {
      adcSetSharedField('perfilApellidos', 'PRUEBA');
      adcSetSharedField('perfilNombres', 'ANA');
      adcSetSharedField('dni', '30123456');
      $('sexo').value = 'F';
      inst = [];
      addInst({
        name: 'IES Elegida',
        office: '1438',
        level: 'Superior',
        entries: [{
          type: 'asignatura',
          subject: 'Matemática',
          year: '1',
          division: '1',
          revista: 'Titular',
          turno: 'Mañana',
          schedule: [2, 2, 2, 2, 2, 0, 0],
          djIntervals: [0, 1, 2, 3, 4].map(day => ({ day, start: '08:00', end: '10:00' }))
        }]
      });
    });

    await page.locator('#adcTabTramites2').click();
    await page.locator('#adcTramitesNavMenu [data-adc-tramites-section=new]').click();
    await page.locator('[data-mt2-frequent]').getByRole('button', { name: 'Enfermedad o lesión común', exact: true }).click();
    const dialog = page.locator('#adcTramites2 .mt2-dialog');
    await page.locator('#adcMT2IllnessSchool').selectOption({ label: 'IES Elegida' });
    await dialog.getByRole('button', { name: 'Continuar', exact: true }).click();
    await page.locator('#adcMT2IllnessFrom').fill('2026-12-01');
    await page.locator('#adcMT2IllnessUntil').fill('2026-12-04');
    await dialog.getByRole('button', { name: 'Seguir', exact: true }).click();
    await dialog.getByRole('button', { name: 'Aceptar', exact: true }).click();
    await page.waitForFunction(() => document.body.dataset.adcMt2Dl01Ready === 'true');

    const recentPanel = page.locator('#adcMT2DL01Region > [data-dl01-recent-panel]');
    const tra01Panel = page.locator('#adcMT2DL01Region > [data-tra01-panel]');
    const workspace = page.locator('#adcMT2DL01Region > #adcMT2DL01Workspace');

    // Ubicación exacta en columna izquierda, inmediatamente debajo de «Trámites realizados recientemente», fuera del PDF
    assert.equal(await recentPanel.isVisible(), true);
    assert.equal(await tra01Panel.isVisible(), true);
    assert.equal(await workspace.locator('[data-tra01-panel]').count(), 0, 'TRA-01 no está dentro de la caja del PDF');

    const [recentBox, traBox, wsBox] = await Promise.all([
      recentPanel.boundingBox(),
      tra01Panel.boundingBox(),
      workspace.boundingBox()
    ]);
    assert.ok(traBox.y >= recentBox.y + recentBox.height - 1, `TRA-01 debajo de recientes (${recentBox.y}+${recentBox.height} <= ${traBox.y})`);
    assert.ok(Math.abs(traBox.x - recentBox.x) <= 4, 'TRA-01 alineado en la misma columna izquierda');
    assert.ok(traBox.x + traBox.width <= wsBox.x + 2, 'TRA-01 no invade ni superpone el visor/ACC1');

    // Contenido inicial: todos los pasos sin tildar para que el docente los marque a medida que avanza
    assert.equal(await tra01Panel.locator('#adcTra01Title').textContent(), 'Mi trámite paso a paso');
    assert.match(await tra01Panel.locator('[data-tra01-management]').textContent(), /Enfermedad o lesión común.*IES Elegida/);
    assert.match(await tra01Panel.locator('[data-tra01-sample-note]').textContent(), /Recorrido verificado \(TRA-01\)/i);
    assert.equal(await tra01Panel.locator('[data-tra01-count]').textContent(), '0 de 5 pasos completados');
    assert.equal(await tra01Panel.locator('[data-tra01-percent]').textContent(), '0 %');
    assert.equal(await tra01Panel.locator('.mt2-tra01-state[data-tra01-state]').getAttribute('data-tra01-tone'), 'attention');
    assert.equal(await tra01Panel.locator('[data-tra01-step-toggle][aria-checked="true"]').count(), 0, 'Ningún paso aparece pre-tildado al abrir el formulario');
    assert.equal(await tra01Panel.locator('[data-tra01-step-toggle="dl01"]').getAttribute('aria-checked'), 'false');
    assert.equal(await tra01Panel.locator('[data-tra01-step-toggle="ol01"]').getAttribute('aria-checked'), 'false');
    assert.equal(await tra01Panel.locator('[data-tra01-step-toggle="certificado"]').getAttribute('aria-checked'), 'false');

    // Barra verde brillante estilo Vista: inicia en 0 % y avanza cuando el docente marca pasos
    const fill = tra01Panel.locator('[data-tra01-fill]');
    const sheen = tra01Panel.locator('.mt2-tra01-progress-sheen');
    const initialBarStyle = await fill.evaluate(el => {
      const cs = getComputedStyle(el);
      const bar = getComputedStyle(el.parentElement);
      return { bg: cs.backgroundImage, radius: bar.borderRadius, width: el.style.width };
    });
    assert.match(initialBarStyle.bg, /gradient/i, 'Barra verde con degradado vertical');
    assert.notEqual(initialBarStyle.radius, '0px', 'Bordes redondeados');
    assert.equal(initialBarStyle.width, '0%');
    assert.notEqual(await sheen.evaluate(el => getComputedStyle(el).animationName), 'none', 'Reflejo animado mientras hay pasos pendientes');

    // Casillero alineado al lado derecho de la fila y en verde recién cuando el docente lo marca realizado
    const firstRowBtn = tra01Panel.locator('[data-tra01-step-open="dl01"]');
    const firstCheckBtn = tra01Panel.locator('[data-tra01-step-toggle="dl01"]');
    const [rowBtnBox, checkBtnBox] = await Promise.all([firstRowBtn.boundingBox(), firstCheckBtn.boundingBox()]);
    assert.ok(checkBtnBox.x >= rowBtnBox.x + rowBtnBox.width - 2, 'El casillero está alineado a la derecha de la fila');
    assert.equal(await firstCheckBtn.getAttribute('role'), 'checkbox');
    await firstCheckBtn.click();
    assert.equal(await firstCheckBtn.getAttribute('aria-checked'), 'true');
    assert.equal(await tra01Panel.locator('[data-tra01-count]').textContent(), '1 de 5 pasos completados');
    assert.equal(await tra01Panel.locator('[data-tra01-percent]').textContent(), '20 %');
    assert.equal(await fill.evaluate(el => el.style.width), '20%');
    assert.equal(
      await firstCheckBtn.locator('.mt2-tra01-check').evaluate(el => getComputedStyle(el).backgroundColor),
      'rgb(30, 166, 73)',
      'Casillero realizado pintado en verde'
    );

    // Clic sobre fila externa abre visor simple mostrando la imagen genérica completa
    await tra01Panel.locator('[data-tra01-step-open="certificado"]').click();
    const refDialog = page.locator('#adcTra01RefDialog');
    assert.equal(await refDialog.isVisible(), true, 'Visor de referencia abierto al tocar la fila externa');
    const refImg = refDialog.locator('.mt2-tra01-ref-img');
    await refImg.waitFor({ state: 'visible' });
    await refImg.evaluate(img => img.decode());
    const imgMetrics = await refImg.evaluate(el => {
      const img = el.getBoundingClientRect();
      const stage = el.parentElement.getBoundingClientRect();
      return {
        complete: el.complete,
        naturalWidth: el.naturalWidth,
        fitsWidth: img.width <= stage.width + 2,
        fitsHeight: img.height <= stage.height + 2
      };
    });
    assert.equal(imgMetrics.complete && imgMetrics.naturalWidth > 0, true, 'Imagen genérica cargada');
    assert.equal(imgMetrics.fitsWidth && imgMetrics.fitsHeight, true, 'La imagen se muestra completa dentro del visor');
    await page.keyboard.press('Escape');
    assert.equal(await refDialog.isVisible(), false, 'Escape cierra el visor simple');

    const sieStep = tra01Panel.locator('[data-tra01-step-open="dictamen-sie"]');
    assert.match(await sieStep.innerText(), /Dictamen realizado por SIE/);
    assert.equal(await tra01Panel.locator('[data-tra01-step-open="sample-inst"]').count(), 0);
    await sieStep.click();
    const pdf = refDialog.locator('.mt2-tra01-ref-pdf');
    assert.equal(await pdf.isVisible(), true);
    assert.equal(await pdf.getAttribute('src'), 'assets/formularios/SR-01-Ejemplo-ADC-Anonimizado.pdf#view=Fit');
    const response = await page.request.get(new URL(await pdf.getAttribute('src'), page.url()).href);
    assert.equal(response.ok(), true, 'PDF disponible bajo el prefijo /adc/');
    assert.equal((await response.body()).subarray(0, 5).toString(), '%PDF-');
    await page.keyboard.press('Escape');

    // Marcar todos los pasos hasta 100 % y verificar detención de animación + estado completo
    const pendingToggles = tra01Panel.locator('[data-tra01-step-toggle][aria-checked="false"]');
    while (await pendingToggles.count()) {
      await pendingToggles.first().click();
    }
    assert.equal(await tra01Panel.locator('[data-tra01-count]').textContent(), '5 de 5 pasos completados');
    assert.equal(await tra01Panel.locator('[data-tra01-percent]').textContent(), '100 %');
    assert.equal(await fill.evaluate(el => el.style.width), '100%');
    assert.equal(await tra01Panel.locator('.mt2-tra01-state[data-tra01-state]').getAttribute('data-tra01-tone'), 'complete');
    assert.equal(await sheen.evaluate(el => getComputedStyle(el).animationName), 'none', 'Animación detenida al llegar al 100 %');

    // Revertir un paso baja de 100 % a 80 % y reactiva tono naranja de atención
    await tra01Panel.locator('[data-tra01-step-toggle]').first().click();
    assert.equal(await tra01Panel.locator('[data-tra01-count]').textContent(), '4 de 5 pasos completados');
    assert.equal(await tra01Panel.locator('[data-tra01-percent]').textContent(), '80 %');
    assert.equal(await tra01Panel.locator('.mt2-tra01-state[data-tra01-state]').getAttribute('data-tra01-tone'), 'attention');

    // Tema oscuro + prefers-reduced-motion
    const lightBg = await tra01Panel.evaluate(el => getComputedStyle(el).backgroundColor);
    await page.locator('#adcThemeSwitch').click();
    const darkBg = await tra01Panel.evaluate(el => getComputedStyle(el).backgroundColor);
    assert.notEqual(darkBg, lightBg, 'TRA-01 adapta colores en modo oscuro');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    assert.equal(await sheen.evaluate(el => getComputedStyle(el).display), 'none', 'Respeta prefers-reduced-motion');

    // Móvil 390px: apilamiento debajo de recientes y sobre el documento sin desborde horizontal
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.setViewportSize({ width: 390, height: 900 });
    await page.waitForTimeout(100);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'Sin desborde horizontal en 390px');
    const [mRecent, mTra, mWs] = await Promise.all([
      recentPanel.boundingBox(),
      tra01Panel.boundingBox(),
      workspace.boundingBox()
    ]);
    assert.ok(mTra.y >= mRecent.y + mRecent.height - 1, 'En móvil TRA-01 va debajo de recientes');
    assert.ok(mWs.y >= mTra.y + mTra.height - 1, 'En móvil el visor queda debajo de TRA-01 sin superposición');

    // Presionar fila de «DJ-01 · Declaración jurada de cargos» abre DJ-01 y conserva el borrador de DL-01
    await page.setViewportSize({ width: 1440, height: 1000 });
    await tra01Panel.locator('[data-tra01-step-open="dj01"]').click();
    await page.waitForSelector('#dj:not(.hide)');
    assert.equal(await page.locator('#djSheet2 [data-dj01-input="dj01-p2-presentada"]').inputValue(), 'IES Elegida', 'La institución del recorrido se precarga en DJ-01');
    assert.equal(await page.evaluate(() => djSnapshotRows()[0].institution), 'IES Elegida');
    assert.equal(await page.locator('body').getAttribute('data-adc-mt2-document'), 'dj01');
    assert.equal(await page.evaluate(() => adcMotor01Drafts.has('dl01-mt2')), true, 'El borrador de DL-01 se conserva al ir a DJ-01');
    assert.equal(await page.locator('#dj').getAttribute('data-dj-tra01'), 'true', 'DJ-01 activa el modo contextual TRA-01');

    // En modo TRA-01: «Nueva declaración» oculto, «Tipo de declaración» junto a «Mis Borradores» y «Ir a hoja 1/2» centrado al formulario
    assert.equal(await page.locator('#djTabNew').isVisible(), false, 'Nueva declaración eliminada visualmente');
    const [djDraftsBox, djModeBox, djNavBox, djShellBox] = await Promise.all([
      page.locator('#djTabDrafts').boundingBox(),
      page.locator('#dj .dj-tabs .dj-mode-inline').boundingBox(),
      page.locator('#dj .dj-page-nav').boundingBox(),
      page.locator('#dj .adc-dj01-vpi-host [data-vpi-shell]').boundingBox()
    ]);
    assert.ok(djModeBox.x >= djDraftsBox.x + djDraftsBox.width - 2, 'Tipo de declaración ubicado al lado de Mis Borradores');
    assert.ok(Math.abs((djNavBox.x + djNavBox.width / 2) - (djShellBox.x + djShellBox.width / 2)) <= 8, 'Ir a hoja 1/2 centrado respecto al formulario');

    // «Presentada ante» compactado con flecha desplegable y TRA-01 abierto debajo
    const presentedBox = page.locator('#djPresentedBox');
    const compactToggle = page.locator('#djPresentedCompactToggle');
    const traDjPanel = page.locator('#djTra01Mount [data-tra01-panel]');
    const hasConflicts = await page.evaluate(() => Boolean(adcDJ01Conflicts.getActive().length));
    assert.equal(await presentedBox.getAttribute('data-compact-open'), String(hasConflicts), 'Se abre si hay horarios pendientes de revisión');
    if(hasConflicts)await compactToggle.click();
    assert.equal(await presentedBox.getAttribute('data-compact-open'), 'false', 'Presentada ante inicia compactado en modo TRA-01');
    assert.equal(await compactToggle.isVisible(), true);
    assert.equal(await compactToggle.getAttribute('aria-expanded'), 'false');
    assert.equal(await page.locator('#djCargoList').isVisible(), false, 'Lista de instituciones oculta mientras Presentada ante está compactada');
    assert.equal(await page.locator('.dj-inst-heading').isVisible(), true, 'Conserva el título Mis instituciones y cargos');
    assert.equal(await page.locator('#djPresentedAt').isVisible(), false, 'La caja cerrada ocupa sólo una línea');
    assert.equal(await traDjPanel.isVisible(), true, 'TRA-01 abierto en el lateral de DJ-01');
    const [presRect, traDjRect] = await Promise.all([presentedBox.boundingBox(), traDjPanel.boundingBox()]);
    assert.ok(traDjRect.y >= presRect.y + presRect.height - 1, 'TRA-01 se ubica debajo de la caja compacta Presentada ante');

    // Desplegar y volver a compactar instituciones con la flecha
    await compactToggle.click();
    assert.equal(await presentedBox.getAttribute('data-compact-open'), 'true');
    assert.equal(await page.locator('#djCargoList').isVisible(), true, 'Al abrir la flecha se despliegan las instituciones');
    await compactToggle.click();
    assert.equal(await presentedBox.getAttribute('data-compact-open'), 'false');
    assert.equal(await page.locator('#djCargoList').isVisible(), false);

    // Abrir DJ-01 de manera independiente restaura Presentada ante normal y oculta TRA-01
    await page.evaluate(() => window.adcMT2Documents.open('dj01'));
    await page.waitForSelector('#dj:not(.hide)');
    assert.equal(await page.locator('#dj').getAttribute('data-dj-tra01'), null);
    assert.equal(await page.locator('#djTra01Mount').isVisible(), false);
    assert.equal(await compactToggle.isVisible(), false);
    assert.equal(await page.locator('#djCargoList').isVisible(), true, 'En DJ-01 independiente las instituciones permanecen tal cual');
    assert.equal(await page.locator('#djTabNew').isVisible(), false, 'En DJ-01 independiente Nueva declaración sigue oculta');

    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
});
