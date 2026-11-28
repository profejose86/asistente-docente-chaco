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

test('DJ01-CAS-01 Prueba A: PDF oficial intacto, 9 filas completas, diagonal Col 1->9, compactación >9, MNC-01, Lugar/Fecha en 2 cajas, tarjetas guiadas y PDF aplanado', { timeout: 120000 }, async () => {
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

    // 1. Grilla por defecto de 9 filas x 11 columnas editables = 99 casilleros (Col. 12 excluida)
    const p1Count = await page.locator('#djSheet1 [data-dj01-box]').count();
    assert.equal(p1Count, 99, 'Página 1 genera exactamente 99 casilleros (9 filas x 11 columnas)');
    assert.equal(await page.locator('#djSheet1 [data-dj01-box*="firma"]').count(), 0, 'Columna de Firma del Director excluida');

    // 2. Verificar diagonal desde fila 3 (primer cuadro vacío, arriba-izquierda) hasta fin de Col. 9 Viernes (abajo-derecha)
    const diag = await page.evaluate(() => {
      const line = document.querySelector('#djSheet1 line.dj01-empty-diagonal');
      return line ? {
        x1: Number(line.getAttribute('x1')),
        y1: Number(line.getAttribute('y1')),
        x2: Number(line.getAttribute('x2')),
        y2: Number(line.getAttribute('y2'))
      } : null;
    });
    assert.ok(diag, 'Existe línea diagonal en cuadros vacíos de Página 1');
    assert.ok(Math.abs(diag.x1 - 35.54) < 0.1);
    assert.ok(Math.abs(diag.y1 - 198.64) < 0.1, `Diagonal arranca en fila 3 (top=198.64), fue ${diag.y1}`);
    assert.ok(Math.abs(diag.x2 - 735.58) < 0.1, `Diagonal termina en Col 9 Viernes (735.58), fue ${diag.x2}`);
    assert.ok(Math.abs(diag.y2 - 504.46) < 0.1);

    // 3. Lugar y Fecha separados en 2 cajas en Página 2
    assert.equal(await page.locator('#djSheet2 [data-dj01-box="dj01-p2-lugar"]').count(), 1);
    assert.equal(await page.locator('#djSheet2 [data-dj01-box="dj01-p2-fecha"]').count(), 1);

    // 4. N.º 113–130 presentes con MNC-01 y N.º 132–134 comprobante sin autocompletar por defecto
    assert.equal(await page.locator('#djSheet2 [data-dj01-box="dj01-p2-jub-beneficio"]').count(), 1);
    assert.equal(await page.locator('#djSheet2 [data-dj01-box^="dj01-p2-jub-"][data-dj01-group="jubilacion"]').count(), 16);
    assert.equal(await page.locator('#djSheet2 [data-dj01-group="actividades"]').count(), 2);
    assert.equal(await page.locator('#djSheet2 [data-dj01-input="dj01-p2-diaizq"]').inputValue(), '', 'Comprobante día sin autocompletado por defecto');
    assert.equal(await page.locator('#djSheet2 [data-dj01-input="dj01-p2-mesizq"]').inputValue(), '', 'Comprobante mes sin autocompletado por defecto');
    assert.equal(await page.locator('#djSheet2 [data-dj01-input="dj01-p2-anioizq"]').inputValue(), '', 'Comprobante año sin autocompletado por defecto');

    // Marcar MNC en Beneficio Jubilación y Actividades Privadas
    await page.locator('#djSheet2 [data-dj01-box="dj01-p2-jub-beneficio"] .adc-mnc-button').click();
    assert.equal(await page.locator('#djSheet2 [data-dj01-box="dj01-p2-jub-beneficio"] .adc-mnc-line').isVisible(), true);
    await page.locator('#djSheet2 [data-dj01-box="dj01-p2-act-0"] .adc-mnc-button').click();
    assert.equal(await page.locator('#djSheet2 [data-dj01-box="dj01-p2-act-0"] .adc-mnc-line').isVisible(), true);

    // 5. Tarjetas guiadas visibles y botón toggle de comprobante en Prueba A
    assert.equal(await page.locator('#djGuidedCards .dj01-guided-card').count(), 4);
    await page.locator('[data-guide-receipt-toggle]').click();
    assert.equal(await page.locator('#djSheet2 [data-dj01-receipt="1"]').count(), 0, 'Toggle excluye comprobante institución (B)');
    await page.locator('[data-guide-receipt-toggle]').click();
    assert.equal(await page.locator('#djSheet2 [data-dj01-receipt="1"]').count(), 3, 'Toggle vuelve a habilitar comprobante editable');

    // 6. Edición de texto y compatibilidad VPI zoom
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
    assert.ok(Math.abs(beforeRatio.rx - afterRatio.rx) < 0.005 && Math.abs(beforeRatio.ry - afterRatio.ry) < 0.005, 'Alineación invariante con zoom 175%');

    // 7. Split con TIJ-01
    const splitRes = await page.evaluate(() => Boolean(window.adcDJ01Casilleros.splitBox('dj01-p2-lugar', 'horizontal', 0.5)));
    assert.equal(splitRes, true);
    assert.equal(await page.locator('#djSheet2 [data-dj01-box="dj01-p2-lugar-p2"]').count(), 1);
    await page.evaluate(() => window.adcDJ01Casilleros.resetLayout());

    // 8. Exportar PDF aplanado
    const pdfSummary = await page.evaluate(async () => {
      const bytes = await window.adcDJ01Casilleros.buildPdf();
      const doc = await PDFLib.PDFDocument.load(bytes);
      return {
        pages: doc.getPageCount(),
        size0: doc.getPage(0).getSize(),
        size1: doc.getPage(1).getSize(),
        fields: doc.getForm().getFields().length
      };
    });
    assert.equal(pdfSummary.pages, 2);
    assert.equal(pdfSummary.size0.width, 1008);
    assert.equal(pdfSummary.size0.height, 612);
    assert.equal(pdfSummary.fields, 0, 'PDF exportado completamente aplanado');

    // 9. Compactación con > 9 filas
    await page.evaluate(() => {
      const entries = [];
      for (let i = 0; i < 11; i++) {
        entries.push({
          id: 'c' + i,
          type: 'asignatura',
          subject: 'Materia ' + (i + 1),
          course: '1° 1ª',
          revista: 'Titular',
          turno: 'Mañana',
          schedule: [1, 0, 0, 0, 0, 0, 0],
          djIntervals: [{ day: 0, start: '08:00', end: '08:40' }],
          djPeriods: [{ id: 'pr' + i, desde: '2025-03-01', hasta: '', modo: 'continua' }]
        });
      }
      inst[0].entries = entries;
      djPersist();
      djRender();
    });
    assert.equal(await page.locator('#djSheet1 [data-dj01-box]').count(), 121, '11 filas x 11 columnas = 121 casilleros compactados');
    assert.equal(await page.locator('#djSheet1 line.dj01-empty-diagonal').count(), 0, 'Sin diagonal cuando hay >= 9 filas');

    // 10. Ocultación de controles administrativos y bordes en impresión
    await page.evaluate(() => { document.body.classList.add('dj-print-mode'); });
    await page.emulateMedia({ media: 'print' });
    assert.equal(await page.locator('#djGuidedCards').isVisible(), false);
    const borderWidthInPrint = await page.locator('#djSheet2 [data-dj01-box="dj01-p2-apellido"]').evaluate(el => getComputedStyle(el).borderTopWidth);
    assert.equal(borderWidthInPrint, '0px', 'Sin bordes administrativos al imprimir');
    await page.emulateMedia({ media: 'screen' });
    await page.evaluate(() => { document.body.classList.remove('dj-print-mode'); });

    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
});
