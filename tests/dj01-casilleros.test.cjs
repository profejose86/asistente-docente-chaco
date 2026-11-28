const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');
const { chromium } = require(path.join(os.homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));

function seedDJ01TwoRows() {
  adcSetSharedField('perfilApellidos', 'PÉREZ');
  adcSetSharedField('perfilNombres', 'MARÍA LUJÁN');
  adcSetSharedField('dni', '31234567');
  adcSetSharedField('sexo', 'F');
  adcSetSharedField('perfilClase', '1985');
  adcSetSharedField('perfilDomicilio', 'Sarmiento 450');
  adcSetSharedField('perfilLocalidad', 'Resistencia');
  adcSetSharedField('perfilTitulo', 'Profesora en Inglés');
  adcSetSharedField('perfilOtorgado', 'IES San Fernando Rey');
  adcSetSharedField('perfilRegistro', '98765');
  adcSetSharedField('perfilAntiguedad', '8 años');
  inst = [];
  addInst({
    name: 'E.E.S. N° 150 Carlos Alberto Zamudio',
    level: 'Secundario',
    entries: [{
      id: 'e1',
      type: 'asignatura',
      subject: 'Inglés',
      course: '1° 1ª',
      revista: 'Suplente',
      turno: 'Tarde',
      schedule: [3, 0, 0, 0, 0, 0, 0],
      djIntervals: [
        { day: 0, start: '14:25', end: '15:05' },
        { day: 0, start: '15:05', end: '15:45' }
      ],
      djPeriods: [{ id: 'p1', desde: '2026-08-19', hasta: '', modo: 'sin-termino' }]
    }, {
      id: 'e2',
      type: 'asignatura',
      subject: 'Inglés',
      course: '2° 1ª',
      revista: 'Interino',
      turno: 'Tarde',
      schedule: [0, 2, 0, 0, 0, 0, 0],
      djIntervals: [{ day: 1, start: '17:15', end: '17:55' }],
      djPeriods: [{ id: 'p2', desde: '2026-04-01', hasta: '', modo: 'continua' }]
    }]
  });
  djPersist();
}

test('DJ01-CAS-01 Prueba A: autoajuste, centrado, espacio superior, diagonal dinámica Col 11, MNC solo en Actividades, recuadros rojos y PDF aplanado', { timeout: 120000 }, async () => {
  const originalPdfPath = path.resolve(__dirname, '../materiales/DDJJ_Formulario.pdf');
  const assetPdfPath = path.resolve(__dirname, '../assets/formularios/DJ-01.pdf');
  const origHash = crypto.createHash('sha256').update(fs.readFileSync(originalPdfPath)).digest('hex');
  const assetHash = crypto.createHash('sha256').update(fs.readFileSync(assetPdfPath)).digest('hex');
  assert.equal(assetHash, origHash, 'DJ-01.pdf conserva byte a byte el PDF oficial original');

  const server = require('../tools/motor01-preview.cjs').createMotor01Server();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const browser = await chromium.launch({ channel: 'chrome', headless: true });

  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
    const page = await context.newPage();
    page.setDefaultTimeout(15000);
    const errors = [];
    page.on('pageerror', err => errors.push(err.message));
    page.on('dialog', d => d.accept());
    await context.route(/^https:\/\//, route => route.abort());
    await context.route('**/assets/datos/ajustes-pagina.json', route =>
      route.fulfill({ json: require('../assets/js/editor/ajustes-proyecto-datos.js').empty() })
    );

    const url = `http://127.0.0.1:${server.address().port}/adc/index.html?adc-preview=1&adc-inicio=1&adc-motor01=incapacidad`;
    await page.goto(url);
    await page.evaluate(seedDJ01TwoRows);

    await page.locator('#adcTabTramites2').click();
    await page.locator('#adcMT2Catalog [data-mt2-form="dj01"]').click();
    await page.waitForSelector('#dj:not(.hide) #djSheet1 .dj01-pdf-paper');
    await page.waitForSelector('#djSheet2 .dj01-pdf-paper');

    // 1. Grilla 9 filas x 11 columnas = 99 casilleros, texto centrado y espacio antes del párrafo
    assert.equal(await page.locator('#djSheet1 [data-dj01-box]').count(), 99);
    assert.equal(await page.locator('#djSheet1 [data-dj01-box*="firma"]').count(), 0);
    const p1Style = await page.locator('#djSheet1 [data-dj01-input="dj01-p1-r1-institucion"]').evaluate(el => {
      const cs = getComputedStyle(el);
      return { align: cs.textAlign, padTop: parseFloat(cs.paddingTop) };
    });
    assert.equal(p1Style.align, 'center', 'Texto centrado siempre en Hoja 1');
    assert.ok(p1Style.padTop >= 4, 'Espacio superior antes del párrafo en Hoja 1');

    // 2. Diagonal desde fila 3 Col 1 hasta fin de Col 11 (Fecha Hasta = 838.42)
    const getDiag = () => page.evaluate(() => {
      const line = document.querySelector('#djSheet1 line.dj01-empty-diagonal');
      return line ? {
        x1: Number(line.getAttribute('x1')),
        y1: Number(line.getAttribute('y1')),
        x2: Number(line.getAttribute('x2')),
        y2: Number(line.getAttribute('y2'))
      } : null;
    });
    const row3Top = await page.evaluate(() => window.adcDJ01Casilleros.getPage1Layout().rowMetas[2].top);
    const diagInit = await getDiag();
    assert.ok(diagInit, 'Diagonal inicial presente');
    assert.ok(Math.abs(diagInit.x1 - 35.54) < 0.1);
    assert.ok(Math.abs(diagInit.y1 - row3Top) < 0.2, `Arranca en fila 3 autoajustada (${row3Top}), fue ${diagInit.y1}`);
    assert.ok(Math.abs(diagInit.x2 - 838.42) < 0.2, `Termina en Col 11 Fecha Hasta (838.42), fue ${diagInit.x2}`);
    assert.ok(Math.abs(diagInit.y2 - 504.46) < 0.1);

    // Al escribir en fila 3, la diagonal salta automáticamente a fila 4 manteniendo el foco
    const r3Input = page.locator('#djSheet1 [data-dj01-input="dj01-p1-r3-institucion"]');
    await r3Input.click();
    await r3Input.fill('E.E.T. N° 21 Manual');
    assert.equal(await page.evaluate(() => document.activeElement?.dataset?.dj01Input), 'dj01-p1-r3-institucion', 'No pierde foco al saltar la diagonal');
    const diagRow4 = await getDiag();
    assert.ok(diagRow4 && diagRow4.y1 > diagInit.y1 + 20, `Diagonal saltó a fila 4 (${diagRow4?.y1} > ${diagInit.y1})`);

    // Si se completa la última fila (fila 9), no genera diagonal
    await page.locator('#djSheet1 [data-dj01-input="dj01-p1-r9-institucion"]').fill('Fila 9 completa');
    assert.equal(await getDiag(), null, 'Sin filas vacías debajo, no genera diagonal');

    // Al vaciar fila 9 y fila 3, vuelve a fila 3
    await page.locator('#djSheet1 [data-dj01-input="dj01-p1-r9-institucion"]').fill('');
    await r3Input.fill('');
    const diagBack = await getDiag();
    const row3TopBack = await page.evaluate(() => window.adcDJ01Casilleros.getPage1Layout().rowMetas[2].top);
    assert.ok(diagBack && Math.abs(diagBack.y1 - row3TopBack) < 0.2, 'Diagonal regresa a fila 3 al vaciar');

    // Autoajuste al contenido con texto extenso multilínea
    const hBefore = await page.evaluate(() => window.adcDJ01Casilleros.getBox('dj01-p1-r1-cargo').h);
    await page.locator('#djSheet1 [data-dj01-input="dj01-p1-r1-cargo"]').fill('Línea 1 extensa\nLínea 2 extensa\nLínea 3 extensa\nLínea 4 extensa\nLínea 5 extensa');
    const hAfter = await page.evaluate(() => window.adcDJ01Casilleros.getBox('dj01-p1-r1-cargo').h);
    assert.ok(hAfter > hBefore, `Fila 1 se autoajustó al contenido (${hBefore} -> ${hAfter})`);
    await page.locator('#djSheet1 [data-dj01-input="dj01-p1-r1-cargo"]').fill('');

    // 3. Lugar y Fecha separados en 2 cajas
    assert.equal(await page.locator('#djSheet2 [data-dj01-box="dj01-p2-lugar"]').count(), 1);
    assert.equal(await page.locator('#djSheet2 [data-dj01-box="dj01-p2-fecha"]').count(), 1);

    // 4. SIN MNC-01 en Jubilación/Tabla; CON MNC-01 en Actividades privadas; comprobante sin autocompletar
    assert.equal(await page.locator('#djSheet2 [data-dj01-group="jubilacion"] .adc-mnc-button').count(), 0, 'Jubilación y Tabla SIN MNC-01');
    assert.equal(await page.locator('#djSheet2 [data-dj01-group="actividades"] .adc-mnc-button').count(), 2, 'Actividades privadas CON MNC-01');
    assert.equal(await page.locator('#djSheet2 [data-dj01-input="dj01-p2-diaizq"]').inputValue(), '');
    assert.equal(await page.locator('#djSheet2 [data-dj01-input="dj01-p2-mesizq"]').inputValue(), '');
    assert.equal(await page.locator('#djSheet2 [data-dj01-input="dj01-p2-anioizq"]').inputValue(), '');

    await page.locator('#djSheet2 [data-dj01-box="dj01-p2-act-0"] .adc-mnc-button').click();
    assert.equal(await page.locator('#djSheet2 [data-dj01-box="dj01-p2-act-0"] .adc-mnc-line').isVisible(), true);

    // 5. 4 Recuadros rojos visibles en pantalla + tarjetas guiadas + toggle
    assert.equal(await page.locator('#djSheet2 .dj01-red-callout').count(), 4);
    assert.equal(await page.locator('#djSheet2 .dj01-red-callout').first().isVisible(), true);
    assert.equal(await page.locator('#djGuidedCards .dj01-guided-card').count(), 4);
    await page.locator('[data-guide-callouts]').click();
    assert.equal(await page.locator('#djSheet2 .dj01-red-callout').first().isVisible(), false);
    await page.locator('[data-guide-callouts]').click();
    assert.equal(await page.locator('#djSheet2 .dj01-red-callout').first().isVisible(), true);

    await page.locator('[data-guide-receipt-toggle]').click();
    assert.equal(await page.locator('#djSheet2 [data-dj01-receipt="1"]').count(), 0);
    await page.locator('[data-guide-receipt-toggle]').click();
    assert.equal(await page.locator('#djSheet2 [data-dj01-receipt="1"]').count(), 3);

    // 6. Edición Lugar y zoom VPI
    await page.locator('#djSheet2 [data-dj01-input="dj01-p2-lugar"]').fill('Barranqueras');
    assert.equal(await page.locator('#djP2Editor [data-djp2="lugar"]').inputValue(), 'Barranqueras');

    const slider = page.locator('#dj [data-vpi-zoom-slider]');
    const beforeRatio = await page.evaluate(() => {
      const paper = document.querySelector('#djSheet2 .dj01-pdf-paper').getBoundingClientRect();
      const box = document.querySelector('#djSheet2 [data-dj01-box="dj01-p2-apellido"]').getBoundingClientRect();
      return { rx: (box.left - paper.left) / paper.width, ry: (box.top - paper.top) / paper.height };
    });
    await slider.evaluate(el => { el.value = '175'; el.dispatchEvent(new Event('input', { bubbles: true })); });
    await page.waitForTimeout(80);
    const afterRatio = await page.evaluate(() => {
      const paper = document.querySelector('#djSheet2 .dj01-pdf-paper').getBoundingClientRect();
      const box = document.querySelector('#djSheet2 [data-dj01-box="dj01-p2-apellido"]').getBoundingClientRect();
      return { rx: (box.left - paper.left) / paper.width, ry: (box.top - paper.top) / paper.height };
    });
    assert.ok(Math.abs(beforeRatio.rx - afterRatio.rx) < 0.005 && Math.abs(beforeRatio.ry - afterRatio.ry) < 0.005);

    // 7. TIJ-01 split + PDF aplanado + compactación > 9 filas
    assert.equal(await page.evaluate(() => Boolean(window.adcDJ01Casilleros.splitBox('dj01-p2-lugar', 'horizontal', 0.5))), true);
    assert.equal(await page.locator('#djSheet2 [data-dj01-box="dj01-p2-lugar-p2"]').count(), 1);
    await page.evaluate(() => window.adcDJ01Casilleros.resetLayout());

    const pdfSummary = await page.evaluate(async () => {
      const bytes = await window.adcDJ01Casilleros.buildPdf();
      const doc = await PDFLib.PDFDocument.load(bytes);
      return { pages: doc.getPageCount(), size0: doc.getPage(0).getSize(), size1: doc.getPage(1).getSize(), fields: doc.getForm().getFields().length };
    });
    assert.equal(pdfSummary.pages, 2);
    assert.equal(pdfSummary.size0.width, 1008);
    assert.equal(pdfSummary.size0.height, 612);
    assert.equal(pdfSummary.fields, 0);

    await page.evaluate(() => {
      const entries = [];
      for (let i = 0; i < 11; i++) {
        entries.push({
          id: 'c' + i, type: 'asignatura', subject: 'Materia ' + (i + 1), course: '1° 1ª',
          revista: 'Titular', turno: 'Mañana', schedule: [1, 0, 0, 0, 0, 0, 0],
          djIntervals: [{ day: 0, start: '08:00', end: '08:40' }],
          djPeriods: [{ id: 'pr' + i, desde: '2025-03-01', hasta: '', modo: 'continua' }]
        });
      }
      inst[0].entries = entries;
      djPersist();
      djRender();
    });
    assert.equal(await page.locator('#djSheet1 [data-dj01-box]').count(), 121);
    assert.equal(await getDiag(), null);

    // 8. Ocultación de recuadros rojos, tarjetas y bordes administrativos al imprimir
    await page.evaluate(() => { document.body.classList.add('dj-print-mode'); });
    await page.emulateMedia({ media: 'print' });
    assert.equal(await page.locator('#djGuidedCards').isVisible(), false);
    assert.equal(await page.locator('#djSheet2 .dj01-red-callout').first().isVisible(), false, 'Recuadros rojos no se imprimen');
    assert.equal(await page.locator('#djSheet2 [data-dj01-box="dj01-p2-apellido"]').evaluate(el => getComputedStyle(el).borderTopWidth), '0px');
    await page.emulateMedia({ media: 'screen' });
    await page.evaluate(() => { document.body.classList.remove('dj-print-mode'); });

    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
});
