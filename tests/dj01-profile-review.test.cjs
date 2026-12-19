const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const os = require('node:os');
const { chromium } = require(path.join(os.homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));

test('DJ-01: revisión compartida en acceso directo, omisiones, filas manuales, historial y normalización', { timeout: 120000 }, async () => {
  const server = require('../tools/motor01-preview.cjs').createMotor01Server();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
    page.setDefaultTimeout(15000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await require('./support/dialogos.cjs').autoDialogs(page);
    await page.route(/^https:\/\//, route => route.abort());
    await page.route('**/assets/datos/ajustes-pagina.json', route => route.fulfill({ json: require('../assets/js/editor/ajustes-proyecto-datos.js').empty() }));
    await page.goto(`http://127.0.0.1:${server.address().port}/adc/index.html?adc-preview=1&adc-inicio=1`);
    await page.evaluate(() => {
      adcSetSharedField('perfilApellidos', 'PRUEBA');
      adcSetSharedField('perfilNombres', 'ANA');
      adcSetSharedField('dni', '30123456');
      inst = [];
      addInst({ name: 'Escuela Prueba', level: 'Secundario', entries: [{
        type: 'asignatura', subject: 'Matemática', course: '1 1', revista: 'Titular', turno: 'Mañana',
        schedule: [2, 0, 0, 0, 0, 0, 0], djIntervals: [{ day: 0, start: '08:00', end: '09:20' }],
        djPeriods: [{ id: 'periodo', desde: '2024-03-01', hasta: '', modo: 'continua' }]
      }] });
      tab('dj');
    });
    await page.waitForSelector('#djPreview [data-dj01-input="dj01-p1-r1-lunes"]');
    await require('./support/dj01-profile-review.cjs').verifyProfileReview(page);

    const cases = await page.evaluate(() => {
      const snapshot = { rows: djSnapshotRows() };
      const analyze = values => adcDJ01Casilleros.getProfileReview(snapshot, { values });
      const sameTime = analyze({ 'dj01-p1-r1-lunes': '8.00 - 09:20' });
      const sameDate = analyze({ 'dj01-p1-r1-desde': '01/03/2024' });
      const extra = analyze({ 'dj01-p1-r2-institucion': 'Escuela manual', 'dj01-p1-r2-lunes': '10:00 a 11:00' });
      const missing = analyze(Object.fromEntries(adcDJ01Casilleros.getBoxes().filter(box => box.id.startsWith('dj01-p1-r1-')).map(box => [box.id, ''])));
      const transfer = structuredClone(snapshot); transfer.rows[0].transfer = true; transfer.rows[0].affected = true; transfer.rows[0].intervals = [];
      const transferReview = adcDJ01Casilleros.getProfileReview(transfer, { values: {} });
      return { sameTime, sameDate, extra, missing, transferReview };
    });
    assert.deepEqual(cases.sameTime, [], 'formatos equivalentes no son errores');
    assert.deepEqual(cases.sameDate, []);
    assert.equal(cases.extra[0].kind, 'extra');
    assert.equal(cases.missing[0].kind, 'missing');
    assert.deepEqual(cases.transferReview, [], 'no confunde reglas de traslado con diferencias');

    await page.evaluate(() => djSelect(djEntries()[0].key, false));
    await page.locator('[data-dj01-review-action="open"]').click();
    assert.match(await page.locator('.dj01-review-popup').innerText(), /no está seleccionado/);
    await page.locator('.dj01-review-popup [data-dj01-review-action="restore"]').click();
    assert.equal(await page.evaluate(() => djSnapshotRows().length), 1, 'incorporar reutiliza la selección existente');

    const extraField = page.locator('#djPreview [data-dj01-input="dj01-p1-r2-institucion"]');
    await extraField.fill('Escuela manual');
    await page.locator('[data-dj01-review-action="open"]').click();
    assert.match(await page.locator('.dj01-review-popup').innerText(), /no tiene un cargo de origen/);
    await page.locator('.dj01-review-popup [data-dj01-review-action="restore"]').click();
    assert.equal(await page.locator('#djPreview [data-dj01-input="dj01-p1-r2-institucion"]').inputValue(), '');

    // Se recorren los avisos en el mismo popup sin tocar datos ni abrir informes.
    await page.locator('#djPreview [data-dj01-input="dj01-p1-r1-lunes"]').fill('06:00 a 06:40');
    await page.locator('#djPreview [data-dj01-input="dj01-p1-r2-institucion"]').fill('Otra fila');
    const beforeNavigation = await page.evaluate(() => JSON.stringify(adcDJ01Casilleros.exportSnapshotState()));
    await page.locator('[data-dj01-review-action="open"]').click();
    await page.locator('.dj01-review-popup [data-dj01-review-action="next"]').click();
    assert.match(await page.locator('.dj01-review-popup-tag').innerText(), /Fila 2/i);
    await page.locator('.dj01-review-popup [data-dj01-review-action="previous"]').click();
    assert.match(await page.locator('.dj01-review-popup-tag').innerText(), /Fila 1/i);
    assert.equal(await page.evaluate(() => JSON.stringify(adcDJ01Casilleros.exportSnapshotState())), beforeNavigation);
    await page.evaluate(() => { window.__removeReviewGuard = adcNavigation.registerGuard(next => next === 'profile' ? false : undefined); });
    await page.locator('.dj01-review-popup [data-dj01-review-action="profile"]').click();
    assert.equal(await page.locator('#dj').isVisible(), true, 'se respetan las guardas de salida');
    assert.equal(await page.locator('[data-dj01-review-return]').count(), 0);
    await page.evaluate(() => { window.__removeReviewGuard(); });
    await page.locator('[data-dj01-review-action="open"]').click();
    await page.locator('.dj01-review-popup [data-dj01-review-action="restore"]').click();
    await page.locator('#djPreview [data-dj01-review-action="next"]').click();
    await page.locator('.dj01-review-popup [data-dj01-review-action="restore"]').click();

    // Copias históricas no reciben avisos ni cambian el PDF exportado.
    const history = await page.evaluate(async () => {
      const snapshot = djBuildLiveSnapshot();
      const root = document.createElement('div'); root.id = 'djHistoryDetailFixture';
      root.innerHTML = adcDJ01Casilleros.renderSheetsHtml(snapshot);
      adcDJ01Casilleros.hydrate(root, snapshot);
      const pdf = await adcDJ01Casilleros.buildPdf(snapshot);
      const doc = await PDFLib.PDFDocument.load(pdf);
      return { notices: root.querySelectorAll('[data-dj01-profile-review], .dj01-profile-row').length, pages: doc.getPageCount() };
    });
    assert.deepEqual(history, { notices: 0, pages: 2 });
    await page.evaluate(() => djRender());
    await page.locator('#djPreview [data-dj01-input="dj01-p1-r1-lunes"]').fill('06:00 a 06:40');
    await page.locator('[data-dj01-review-action="open"]').click();
    await page.locator('[data-dj01-review-action="accept"]').click();
    await page.locator('#djPreview [data-dj01-input="dj01-p1-r1-lunes"]').fill('06:00 a 07:00');
    assert.equal(await page.locator('#djPreview .dj01-profile-time').count(), 1, 'otra edición exige revisión nueva');
    await page.locator('#djPreview [data-dj01-input="dj01-p1-r1-desde"]').fill('02/03/2024');
    assert.equal(await page.evaluate(() => adcDJ01Casilleros.getProfileReview().some(item => item.fields.some(field => field.key === 'desde'))), false, 'la sincronización histórica de fechas no genera diferencias contra datos viejos');
    await page.locator('[data-dj01-review-action="open"]').click();
    await page.locator('[data-dj01-review-action="accept"]').click();
    await page.evaluate(() => {
      window.adcUserStorage = { ...window.adcUserStorage, scope: () => 'otra-cuenta-fixture' };
      djRender();
    });
    assert.equal(await page.locator('#djPreview .dj01-profile-time').count(), 1, 'la confirmación no pasa a otra cuenta');
    await page.locator('[data-dj01-review-action="open"]').click();
    await page.locator('[data-dj01-review-action="accept"]').click();
    await page.evaluate(() => {
      window.adcTra01Panel = { ...window.adcTra01Panel, getActiveSession: () => ({ open: true, step: 'dj01', source: 'fixture', id: 'otra-gestion' }) };
      djRender();
    });
    assert.equal(await page.locator('#djPreview .dj01-profile-time').count(), 1, 'la confirmación no pasa a otra gestión');
    const outputDir = process.env.ADC_DJ01_REVIEW_SHOTS;
    if (outputDir) {
      require('node:fs').mkdirSync(outputDir, { recursive: true });
      await page.locator('[data-dj01-review-action="open"]').click();
      await page.screenshot({ path: path.join(outputDir, 'dj01-revision-integrada-desktop.png'), fullPage: true });
      await page.keyboard.press('Escape');
    }
    await page.setViewportSize({ width: 390, height: 844 });
    const card = await page.locator('.dj01-profile-review').boundingBox();
    assert.ok(card.width > 0);
    await page.locator('[data-dj01-review-action="open"]').click();
    const popupBox = await page.locator('.dj01-review-popup').boundingBox();
    assert.ok(popupBox.x >= 0 && popupBox.x + popupBox.width <= 390 && popupBox.y >= 0 && popupBox.y + popupBox.height <= 844);
    if (outputDir) await page.screenshot({ path: path.join(outputDir, 'dj01-revision-integrada-mobile.png'), fullPage: true });
    await page.emulateMedia({ media: 'print' });
    assert.equal(await page.locator('.dj01-review-popup').isVisible(), false, 'el popup abierto no se imprime');
    await page.emulateMedia({ media: 'screen' });
    await page.keyboard.press('Escape');
    assert.deepEqual(errors, []);
  } finally {
    await browser.close(); server.closeAllConnections(); await new Promise(resolve => server.close(resolve));
  }
});
