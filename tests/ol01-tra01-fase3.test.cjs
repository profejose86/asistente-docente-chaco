const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const os = require('node:os');
const { chromium } = require(path.join(os.homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));

test('OL01-INT Fase 3: panel «¿Qué querés hacer ahora?», botones ACC1, continuar al siguiente, resumen y progreso honesto', { timeout: 120000 }, async () => {
  const server = require('../tools/motor01-preview.cjs').createMotor01Server();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const browser = await chromium.launch({ channel: 'chrome', headless: true });

  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
    const page = await context.newPage();
    page.setDefaultTimeout(15000);
    const errors = [];
    page.on('pageerror', err => errors.push(err.message));
    await context.route(/^https:\/\//, route => route.abort());
    await context.route('**/assets/datos/ajustes-pagina.json', route =>
      route.fulfill({ json: require('../assets/js/editor/ajustes-proyecto-datos.js').empty() })
    );

    const url = `http://127.0.0.1:${server.address().port}/adc/index.html?adc-preview=1&adc-inicio=1&adc-motor01=incapacidad`;
    await page.goto(url);
    await page.evaluate(() => {
      adcSetSharedField('perfilApellidos', 'LÓPEZ');
      adcSetSharedField('perfilNombres', 'CARLA');
      adcSetSharedField('dni', '32111222');
      $('sexo').value = 'F';
      $('perfilDomicilio').value = 'Sarmiento 250';
      $('perfilLocalidad').value = 'Resistencia';
      inst = [];
      addInst({
        name: 'IES San Fernando Rey',
        localidad: 'Resistencia',
        office: '1438',
        level: 'Superior',
        entries: [{
          type: 'asignatura',
          subject: 'Lengua',
          year: '1',
          division: '1',
          revista: 'Titular',
          turno: 'Mañana',
          schedule: [2, 2, 2, 2, 2, 0, 0],
          djIntervals: [0, 1, 2, 3, 4].map(day => ({ day, start: '08:00', end: '10:00' }))
        }]
      });
    });

    // 1. Iniciar Enfermedad o lesión común y pasar a OL-01 desde TRA-01
    await page.locator('#adcTabTramites2').click();
    await page.locator('#adcTramitesNavMenu [data-adc-tramites-section=new]').click();
    await page.locator('[data-mt2-frequent]').getByRole('button', { name: 'Enfermedad o lesión común', exact: true }).click();
    const dialog = page.locator('#adcTramites2 .mt2-dialog');
    await page.locator('#adcMT2IllnessSchool').selectOption({ label: 'IES San Fernando Rey' });
    await dialog.getByRole('button', { name: 'Continuar', exact: true }).click();
    await page.locator('#adcMT2IllnessFrom').fill('2026-12-10');
    await page.locator('#adcMT2IllnessUntil').fill('2026-12-12');
    await dialog.getByRole('button', { name: 'Seguir', exact: true }).click();
    await dialog.getByRole('button', { name: 'Aceptar', exact: true }).click();
    await page.waitForFunction(() => document.body.dataset.adcMt2Dl01Ready === 'true');

    await page.locator('#adcMT2DL01Region > [data-tra01-panel] [data-tra01-step-open="ol01"]').click();
    await page.waitForSelector('#adcOL:not(.hide)');

    const olTraPanel = page.locator('#olTra01Mount [data-tra01-panel]');
    const nextBox = page.locator('#olTra01NextBox');
    assert.equal(await nextBox.isVisible(), true, 'Panel «¿Qué querés hacer ahora?» visible dentro del recorrido');
    assert.equal(await nextBox.locator('#adcTra01OlNextTitle').textContent(), '¿Qué querés hacer ahora?');
    assert.equal(await nextBox.locator('.acc1-icon').count(), 4, 'Reutiliza íconos aprobados de ACC1');
    assert.deepEqual(
      await nextBox.locator('[data-tra01-next-action]').allInnerTexts(),
      ['Ver Vista Preliminar', 'Descargar PDF', 'Imprimir ahora', 'Continuar al siguiente documento']
    );

    // 2. Vista preliminar, Descargar PDF e Imprimir ahora NO incrementan el porcentaje automáticamente
    await page.locator('#adcOL [name=reason]').fill('Motivo conservado en Fase 3');
    await nextBox.locator('[data-tra01-next-action="preview"]').click();
    await page.waitForSelector('#adcOLPreview iframe');
    assert.equal(await olTraPanel.locator('[data-tra01-percent]').textContent(), '0 %', 'Vista preliminar no sube progreso');

    const downloadPromise = page.waitForEvent('download');
    await nextBox.locator('[data-tra01-next-action="download"]').click();
    const download = await downloadPromise;
    assert.match(download.suggestedFilename(), /OL-01/);
    assert.equal(await olTraPanel.locator('[data-tra01-step-id="ol01"]').getAttribute('data-tra01-state'), 'Descarga iniciada');
    assert.equal(await olTraPanel.locator('[data-tra01-percent]').textContent(), '0 %', 'Descarga iniciada no sube progreso automáticamente');

    // Simular print sin bloquear diálogo nativo
    await page.evaluate(() => { window.__printCalled = 0; const orig = HTMLIFrameElement.prototype; });
    await nextBox.locator('[data-tra01-next-action="print"]').click();
    await page.waitForFunction(() => document.querySelector('#olTra01Mount [data-tra01-step-id="ol01"]')?.getAttribute('data-tra01-state') === 'Impresión solicitada');
    assert.equal(await olTraPanel.locator('[data-tra01-percent]').textContent(), '0 %', 'Impresión solicitada no sube progreso automáticamente');
    assert.match(await nextBox.locator('[data-tra01-next-status]').textContent(), /no puede confirmar/i);

    // 3. Marcar explícitamente OL-01 como preparado sí avanza la barra verde (0 % -> 20 %)
    await nextBox.locator('[data-tra01-ol-mark]').click();
    assert.equal(await olTraPanel.locator('[data-tra01-step-id="ol01"]').getAttribute('data-tra01-state'), 'Preparado');
    assert.equal(await olTraPanel.locator('[data-tra01-percent]').textContent(), '20 %');
    assert.match(await olTraPanel.locator('[data-tra01-breakdown]').textContent(), /Formularios ADC preparados: 1\/3.*Externos declarados por vos \(no verificados por ADC\): 0\/2/);

    // 4. «Continuar al siguiente documento» abre DJ-01 y al volver a OL-01 conserva lo editado
    await nextBox.locator('[data-tra01-next-action="continue"]').click();
    await page.waitForSelector('#dj:not(.hide)');
    assert.equal(await page.locator('#djTra01Mount [data-tra01-panel]').isVisible(), true);
    await page.locator('#djTra01Mount [data-tra01-step-open="ol01"]').click();
    await page.waitForSelector('#adcOL:not(.hide)');
    assert.equal(await page.locator('#adcOL [name=reason]').inputValue(), 'Motivo conservado en Fase 3');

    // 5. Recorrido sin más formularios pendientes (Familiar enfermo): muestra Resumen de documentación y excluye paso pendiente normativo del avance
    await page.locator('#adcTabTramites2').click();
    await page.locator('#adcTramitesNavMenu [data-adc-tramites-section=new]').click();
    await page.locator('#adcMT2Search').fill('Atención a familiar');
    await page.locator('[data-mt2-explorer-reason="Enfermedad de un miembro del grupo familiar"]').getByRole('button', { name: 'Iniciar mi trámite paso a paso' }).click();
    await dialog.getByRole('button', { name: 'Iniciar recorrido con OL-01', exact: true }).click();
    await page.waitForSelector('#adcOL:not(.hide)');

    assert.equal(await olTraPanel.locator('[data-tra01-count]').textContent(), '0 de 3 pasos completados', 'Excluye el paso pendiente de confirmación institucional del total');
    assert.match(await olTraPanel.locator('[data-tra01-breakdown]').textContent(), /excluido del avance/);
    assert.equal(await nextBox.locator('[data-tra01-summary]').isVisible(), true, 'Muestra resumen de documentación al no quedar otros formularios ADC pendientes');
    assert.match(await nextBox.locator('[data-tra01-summary]').innerText(), /no significa presentación administrativa ni licencia otorgada/i);

    // 6. Modo oscuro, movimiento reducido y móvil 390px sin desborde horizontal
    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const width of [390, 1440]) {
      await page.setViewportSize({ width, height: 960 });
      for (const theme of ['light', 'dark']) {
        if (await page.locator('html').getAttribute('data-theme') !== theme) await page.locator('#adcThemeSwitch').click();
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, `Sin desborde Fase 3 ${width}/${theme}`);
      }
    }

    // 7. OL-01 independiente oculta #olTra01NextBox
    await page.evaluate(() => adcMT2Documents.open('ol01'));
    await page.waitForSelector('#adcOL:not(.hide)');
    assert.equal(await nextBox.isVisible(), false, 'OL-01 independiente no muestra el panel del recorrido');

    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
});
