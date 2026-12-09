const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const os = require('node:os');
const { chromium } = require(path.join(os.homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));

function seedProfileWithMultipleCargos() {
  adcSetSharedField('perfilApellidos', 'RODRÍGUEZ');
  adcSetSharedField('perfilNombres', 'CARLOS ALBERTO');
  adcSetSharedField('dni', '30456789');
  adcSetSharedField('sexo', 'M');
  adcSetSharedField('perfilClase', '1984');
  adcSetSharedField('perfilDomicilio', 'Belgrano 320');
  adcSetSharedField('perfilLocalidad', 'Resistencia');
  adcSetSharedField('perfilTitulo', 'Profesor en Historia');
  adcSetSharedField('perfilOtorgado', 'UNNE');
  adcSetSharedField('perfilRegistro', '54321');
  adcSetSharedField('perfilAntiguedad', '12 años');
  inst = [];
  addInst({
    name: 'E.E.S. N° 76 José María Paz',
    localidad: 'Resistencia',
    level: 'Secundario',
    entries: [
      {
        id: 'e1',
        type: 'asignatura',
        subject: 'Historia',
        course: '1° 1ª',
        revista: 'Titular',
        turno: 'Mañana',
        schedule: [3, 0, 0, 0, 0, 0, 0],
        djIntervals: [{ day: 0, start: '07:45', end: '09:05' }],
        djPeriods: [{ id: 'p1', desde: '2020-03-01', hasta: '', modo: 'continua' }]
      },
      {
        id: 'e2',
        type: 'asignatura',
        subject: 'Formación Ética',
        course: '3° 2ª',
        revista: 'Interino',
        turno: 'Mañana',
        schedule: [0, 3, 0, 0, 0, 0, 0],
        djIntervals: [{ day: 1, start: '09:15', end: '10:35' }],
        djPeriods: [{ id: 'p2', desde: '2022-04-10', hasta: '', modo: 'continua' }]
      },
      {
        id: 'e3',
        type: 'cargo',
        cargoName: 'Asesor Pedagógico',
        revista: 'Suplente',
        turno: 'Tarde',
        schedule: [1, 1, 1, 1, 1, 0, 0],
        djIntervals: [{ day: 2, start: '14:00', end: '18:00' }],
        djPeriods: [{ id: 'p3', desde: '2025-05-02', hasta: '', modo: 'sin-termino' }]
      }
    ]
  });
  addInst({
    name: 'E.E.T. N° 21 General Belgrano',
    localidad: 'Resistencia',
    level: 'Secundario',
    entries: [
      {
        id: 'e4',
        type: 'asignatura',
        subject: 'Geografía',
        course: '2° 1ª',
        revista: 'Titular',
        turno: 'Tarde',
        schedule: [0, 0, 0, 3, 0, 0, 0],
        djIntervals: [{ day: 3, start: '15:00', end: '16:20' }],
        djPeriods: [{ id: 'p4', desde: '2019-03-15', hasta: '', modo: 'continua' }]
      }
    ]
  });
  djPersist();
}

test('DJ-01: ordenar materias y cargos desde la barra lateral y desde la planilla oficial con persistencia', { timeout: 120000 }, async () => {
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

    const url = `http://127.0.0.1:${server.address().port}/adc/index.html?adc-preview=1&adc-inicio=1`;
    await page.goto(url);
    await page.evaluate(seedProfileWithMultipleCargos);

    await page.locator('#adcTabTramites2').click();
    await page.locator('#adcTramitesNavMenu [data-adc-tramites-section=new]').click();
    await page.locator('#adcMT2Catalog [data-mt2-form="dj01"]').click();
    await page.waitForSelector('#dj:not(.hide) #djSheet1 .dj01-pdf-paper');

    const getPlanillaCargos = () => page.evaluate(() =>
      [1, 2, 3, 4].map(r => document.querySelector(`#djSheet1 [data-dj01-input="dj01-p1-r${r}-cargo"]`)?.value.split('\n')[0] || '')
    );
    const getSidebarFirstSchoolBadges = () =>
      page.locator('#djCargoList [data-dj-group]').first().locator('.dj-course-badge').allInnerTexts();

    // Conserva los 99 casilleros editables oficiales de Hoja 1
    assert.equal(await page.locator('#djSheet1 [data-dj01-box]').count(), 99);
    assert.deepEqual(await getPlanillaCargos(), ['Historia', 'Formación Ética', 'Asesor Pedagógico', 'Geografía']);

    // Expandir la primera institución en la barra lateral y mover «Asesor Pedagógico» arriba con ↑
    await page.locator('#djCargoList [data-dj-group]').first().locator('.dj-accordion-toggle').click();
    assert.deepEqual(await getSidebarFirstSchoolBadges(), ['1° 1.ª · Historia', '3° 2.ª · Formación Ética', 'Asesor Pedagógico']);

    const sideMetrics = await page.locator('#dj .dj-side').evaluate(el => ({ cw: el.clientWidth, sw: el.scrollWidth }));
    assert.ok(sideMetrics.sw <= sideMetrics.cw + 2, `Barra lateral sin desborde horizontal (${sideMetrics.sw} <= ${sideMetrics.cw})`);

    const thirdItemUp = page.locator('#djCargoList [data-dj-group]').first().locator('[data-dj-course-up]').nth(2);
    await thirdItemUp.click();
    assert.deepEqual(await getSidebarFirstSchoolBadges(), ['1° 1.ª · Historia', 'Asesor Pedagógico', '3° 2.ª · Formación Ética']);
    assert.deepEqual(await getPlanillaCargos(), ['Historia', 'Asesor Pedagógico', 'Formación Ética', 'Geografía']);

    // Escribir una nota manual en la celda de Licencia de Fila 2 («Asesor Pedagógico») y verificar que viaja con la fila
    const r2Lic = page.locator('#djSheet1 [data-dj01-input="dj01-p1-r2-licencia"]');
    await r2Lic.fill('Art. 318');
    assert.equal(await r2Lic.inputValue(), 'Art. 318');

    // Desde la planilla: subir Fila 2 («Asesor Pedagógico») al primer lugar con el botón ↑ de la planilla
    await page.locator('#djSheet1 [data-dj01-row-up="1"]').click();
    assert.deepEqual(await getPlanillaCargos(), ['Asesor Pedagógico', 'Historia', 'Formación Ética', 'Geografía']);
    assert.deepEqual(await getSidebarFirstSchoolBadges(), ['Asesor Pedagógico', '1° 1.ª · Historia', '3° 2.ª · Formación Ética']);
    assert.equal(await page.locator('#djSheet1 [data-dj01-input="dj01-p1-r1-licencia"]').inputValue(), 'Art. 318', 'La edición manual viaja con el cargo a la Fila 1');
    assert.equal(await page.locator('#djSheet1 [data-dj01-input="dj01-p1-r2-licencia"]').inputValue(), '');

    // Desde la planilla: arrastrar con puntero la Fila 4 («Geografía», de otra escuela) hasta la Fila 2 (intercalado entre escuelas)
    const dragR4 = page.locator('#djSheet1 [data-dj01-row-drag="3"]');
    const guideR2 = page.locator('#djSheet1 [data-dj01-row-guide="1"]');
    const [srcBox, dstBox] = await Promise.all([dragR4.boundingBox(), guideR2.boundingBox()]);
    await page.mouse.move(srcBox.x + srcBox.width / 2, srcBox.y + srcBox.height / 2);
    await page.mouse.down();
    await page.mouse.move(srcBox.x + srcBox.width / 2, dstBox.y + dstBox.height / 2, { steps: 8 });
    await page.mouse.up();

    assert.deepEqual(await getPlanillaCargos(), ['Asesor Pedagógico', 'Geografía', 'Historia', 'Formación Ética']);

    // Desde teclado dentro de una celda de la planilla: Alt + ArrowDown baja «Geografía» de Fila 2 a Fila 3
    await page.locator('#djSheet1 [data-dj01-input="dj01-p1-r2-cargo"]').focus();
    await page.keyboard.press('Alt+ArrowDown');
    assert.deepEqual(await getPlanillaCargos(), ['Asesor Pedagógico', 'Historia', 'Geografía', 'Formación Ética']);

    // Persistencia tras recargar la página y generación de PDF
    await page.reload();
    await page.locator('#adcTabTramites2').click();
    await page.locator('#adcTramitesNavMenu [data-adc-tramites-section=new]').click();
    await page.locator('#adcMT2Catalog [data-mt2-form="dj01"]').click();
    await page.waitForSelector('#dj:not(.hide) #djSheet1 .dj01-pdf-paper');
    assert.deepEqual(await getPlanillaCargos(), ['Asesor Pedagógico', 'Historia', 'Geografía', 'Formación Ética'], 'El orden personalizado se conserva tras recargar');
    assert.equal(await page.locator('#djSheet1 [data-dj01-input="dj01-p1-r1-licencia"]').inputValue(), 'Art. 318');

    const pdfLen = await page.evaluate(async () => (await window.adcDJ01Casilleros.buildPdf()).byteLength);
    assert.ok(pdfLen > 10000, 'El PDF oficial DJ-01 se genera correctamente con el nuevo orden');

    // En modo impresión los controles laterales de orden en la planilla quedan ocultos
    const hiddenInPrint = await page.evaluate(() => {
      document.body.classList.add('dj-print-mode');
      const disp = getComputedStyle(document.querySelector('#djSheet1 .dj01-row-order-layer')).display;
      document.body.classList.remove('dj-print-mode');
      return disp;
    });
    assert.equal(hiddenInPrint, 'none', 'Los controles de orden no se imprimen en papel');

    // Botón «Restablecer orden» vuelve al orden automático original
    await page.locator('#djResetOrder').click();
    assert.deepEqual(await getPlanillaCargos(), ['Historia', 'Formación Ética', 'Asesor Pedagógico', 'Geografía']);
    assert.equal(await page.locator('#djSheet1 [data-dj01-input="dj01-p1-r3-licencia"]').inputValue(), 'Art. 318', 'La edición manual vuelve a viajar con Asesor Pedagógico a Fila 3');

    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
});
