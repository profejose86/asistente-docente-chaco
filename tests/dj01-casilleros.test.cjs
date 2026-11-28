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

test('DJ01-CAS-01 Prueba A: autoajuste, centrado, Shift+Enter, rayas -------, agregar fila, diagonal dinámica Col 11, MNC Actividades, sin recuadros rojos y PDF aplanado', { timeout: 120000 }, async () => {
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

    // 2. Rayas "-------" en celdas vacías entre Licencia (Art. N) y Viernes de filas ocupadas; ausentes en filas vacías debajo
    const r1Lic = page.locator('#djSheet1 [data-dj01-input="dj01-p1-r1-licencia"]');
    const r1Mie = page.locator('#djSheet1 [data-dj01-input="dj01-p1-r1-miercoles"]');
    const r3Lic = page.locator('#djSheet1 [data-dj01-input="dj01-p1-r3-licencia"]');
    assert.equal(await r1Lic.getAttribute('data-dj01-dash'), '1');
    assert.equal(await r1Lic.getAttribute('placeholder'), '-------');
    assert.equal(await page.locator('#djSheet1 [data-dj01-box="dj01-p1-r1-licencia"] .dj01-box-print').textContent(), '-------');
    assert.equal(await r1Mie.getAttribute('data-dj01-dash'), '1');
    assert.equal(await r3Lic.getAttribute('data-dj01-dash'), null, 'Fila vacía debajo sin guiones mientras está bajo la diagonal');

    // 3. Shift + Enter salta el foco a la fila de abajo
    const r1Inst = page.locator('#djSheet1 [data-dj01-input="dj01-p1-r1-institucion"]');
    await r1Inst.click();
    await r1Inst.press('Shift+Enter');
    assert.equal(await page.evaluate(() => document.activeElement?.dataset?.dj01Input), 'dj01-p1-r2-institucion', 'Shift+Enter baja a la fila 2');

    // 4. Diagonal desde fila 3 Col 1 hasta fin de Col 11 (Fecha Hasta = 838.42) y salto dinámico al editar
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
    assert.ok(diagInit && Math.abs(diagInit.x1 - 35.54) < 0.1);
    assert.ok(Math.abs(diagInit.y1 - row3Top) < 0.2);
    assert.ok(Math.abs(diagInit.x2 - 838.42) < 0.2);
    assert.ok(Math.abs(diagInit.y2 - 504.46) < 0.1);

    // Al escribir en fila 3: la diagonal salta a fila 4 manteniendo el foco, y la fila 3 recibe "-------" en Licencia..Viernes vacías
    const r3Input = page.locator('#djSheet1 [data-dj01-input="dj01-p1-r3-institucion"]');
    await r3Input.click();
    await r3Input.fill('E.E.T. N° 21 Manual');
    assert.equal(await page.evaluate(() => document.activeElement?.dataset?.dj01Input), 'dj01-p1-r3-institucion', 'No pierde foco');
    assert.equal(await r3Lic.getAttribute('data-dj01-dash'), '1', 'Fila recién editada obtiene rayas -------');
    const diagRow4 = await getDiag();
    assert.ok(diagRow4 && diagRow4.y1 > diagInit.y1 + 20, 'Diagonal saltó a fila 4');

    // Al completar fila 9, no genera diagonal; al vaciar fila 9 y fila 3, vuelve a fila 3
    await page.locator('#djSheet1 [data-dj01-input="dj01-p1-r9-institucion"]').fill('Fila 9 completa');
    assert.equal(await getDiag(), null);
    await page.locator('#djSheet1 [data-dj01-input="dj01-p1-r9-institucion"]').fill('');
    await r3Input.fill('');
    assert.equal(await r3Lic.getAttribute('data-dj01-dash'), null);

    // 5. Botón "Agregar una fila" al final izquierdo de la última fila (9 -> 10) dentro del mismo espacio
    const addRowBtn = page.locator('#djSheet1 [data-dj01-add-row]');
    assert.equal(await addRowBtn.isVisible(), true);
    await addRowBtn.click();
    assert.equal(await page.locator('#djSheet1 [data-dj01-box]').count(), 110, '10 filas x 11 columnas = 110 casilleros dentro del mismo espacio');
    assert.equal(await page.evaluate(() => document.activeElement?.dataset?.dj01Input), 'dj01-p1-r10-institucion', 'Enfoca nueva fila 10');

    // 6. Hoja 2: sin recuadros rojos, Jubilación deshabilitado por defecto (13 casilleros, 4 filas tabla), habilitable solo con casillero, sin MNC-01, Actividades privadas con MNC-01, Lugar/Fecha en 2 cajas, comprobante sin autocompletar
    assert.equal(await page.locator('#djSheet2 .dj01-red-callout').count(), 0, 'Sin recuadros rojos en Hoja 2');
    assert.equal(await page.locator('#djSheet2 [data-dj01-box="dj01-p2-lugar"]').count(), 1);
    assert.equal(await page.locator('#djSheet2 [data-dj01-box="dj01-p2-fecha"]').count(), 1);
    assert.equal(await page.locator('#djSheet2 [data-dj01-group="jubilacion"]').count(), 13, '1 Beneficio + 4 filas x 3 columnas (sin fila fantasma bajo encabezados)');
    assert.equal(await page.locator('#djSheet2 [data-dj01-group="jubilacion"] .adc-mnc-button').count(), 0);
    const jubToggle = page.locator('#djSheet2 [data-dj01-jub-toggle]');
    const jubBenefInput = page.locator('#djSheet2 [data-dj01-input="dj01-p2-jub-beneficio"]');
    const jubRow0LeyInput = page.locator('#djSheet2 [data-dj01-input="dj01-p2-jub-0-ley"]');
    assert.equal(await jubToggle.isChecked(), false, 'Casillero de jubilación desmarcado por defecto');
    assert.equal(await jubBenefInput.isDisabled(), true, 'Beneficio de jubilación inactivo sin marcar');
    assert.equal(await jubRow0LeyInput.isDisabled(), true, 'Tabla Ley/Importe/Cargo inactiva sin marcar');
    await jubToggle.check();
    assert.equal(await jubBenefInput.isEnabled(), true, 'Beneficio habilitado al marcar el casillero');
    assert.equal(await jubRow0LeyInput.isEnabled(), true, 'Tabla Ley/Importe/Cargo habilitada al marcar el casillero');
    assert.equal(await page.evaluate(() => document.activeElement?.dataset?.dj01Input), 'dj01-p2-jub-beneficio');
    await jubBenefInput.fill('Jubilación Ordinaria');
    await jubRow0LeyInput.fill('4044');
    await jubToggle.uncheck();
    assert.equal(await jubBenefInput.isDisabled(), true, 'Vuelve a deshabilitarse al desmarcar');
    await jubToggle.check();
    assert.equal(await jubBenefInput.inputValue(), 'Jubilación Ordinaria', 'Conserva borrador al volver a habilitar');

    assert.equal(await page.locator('#djSheet2 [data-dj01-group="actividades"] .adc-mnc-button').count(), 2);
    assert.equal(await page.locator('#djSheet2 [data-dj01-input="dj01-p2-diaizq"]').inputValue(), '');
    assert.equal(await page.locator('#djSheet2 [data-dj01-input="dj01-p2-mesizq"]').inputValue(), '');
    assert.equal(await page.locator('#djSheet2 [data-dj01-input="dj01-p2-anioizq"]').inputValue(), '');

    await page.locator('#djSheet2 [data-dj01-box="dj01-p2-act-0"] .adc-mnc-button').click();
    assert.equal(await page.locator('#djSheet2 [data-dj01-box="dj01-p2-act-0"] .adc-mnc-line').isVisible(), true);

    // 7. Tarjetas guiadas y comprobante toggle
    assert.equal(await page.locator('#djGuidedCards .dj01-guided-card').count(), 4);
    await page.locator('[data-guide-receipt-toggle]').click();
    assert.equal(await page.locator('#djSheet2 [data-dj01-receipt="1"]').count(), 0);
    await page.locator('[data-guide-receipt-toggle]').click();
    assert.equal(await page.locator('#djSheet2 [data-dj01-receipt="1"]').count(), 3);

    // 8. Exportar PDF aplanado
    const pdfSummary = await page.evaluate(async () => {
      const bytes = await window.adcDJ01Casilleros.buildPdf();
      const doc = await PDFLib.PDFDocument.load(bytes);
      return { pages: doc.getPageCount(), size0: doc.getPage(0).getSize(), size1: doc.getPage(1).getSize(), fields: doc.getForm().getFields().length };
    });
    assert.equal(pdfSummary.pages, 2);
    assert.equal(pdfSummary.size0.width, 1008);
    assert.equal(pdfSummary.size0.height, 612);
    assert.equal(pdfSummary.fields, 0);

    // 9. Impresión oculta botón "Agregar una fila", casillero de jubilación, inputs, tarjetas y bordes
    await page.evaluate(() => { document.body.classList.add('dj-print-mode'); });
    await page.emulateMedia({ media: 'print' });
    assert.equal(await addRowBtn.isVisible(), false);
    assert.equal(await page.locator('#djSheet2 .dj01-jub-toggle').isVisible(), false);
    assert.equal(await page.locator('#djGuidedCards').isVisible(), false);
    assert.equal(await page.locator('#djSheet2 [data-dj01-box="dj01-p2-apellido"]').evaluate(el => getComputedStyle(el).borderTopWidth), '0px');
    await page.emulateMedia({ media: 'screen' });
    await page.evaluate(() => { document.body.classList.remove('dj-print-mode'); });

    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
});
