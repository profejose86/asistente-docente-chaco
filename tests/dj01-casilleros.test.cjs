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
  addInst({
    name: 'E.E.T. N° 22 Puerto Vilelas',
    localidad: 'PUERTO VILELAS',
    contactoFuente: 'manual',
    level: 'Secundario',
    entries: []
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
    await require('./support/dialogos.cjs').autoDialogs(page);
    await context.route(/^https:\/\//, route => route.abort());
    await context.route('**/assets/datos/ajustes-pagina.json', route =>
      route.fulfill({ json: require('../assets/js/editor/ajustes-proyecto-datos.js').empty() })
    );

    const url = `http://127.0.0.1:${server.address().port}/adc/index.html?adc-preview=1&adc-inicio=1&adc-motor01=incapacidad`;
    await page.goto(url);
    await page.evaluate(seedDJ01TwoRows);

    await page.locator('#adcTabTramites2').click();await page.locator('#adcTramitesNavMenu [data-adc-tramites-section=new]').click();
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

    // 3. Shift + Enter baja de fila y Shift + Flechas navega en las 4 direcciones entre cuadros
    const r1Inst = page.locator('#djSheet1 [data-dj01-input="dj01-p1-r1-institucion"]');
    await r1Inst.click();
    await r1Inst.press('Shift+Enter');
    assert.equal(await page.evaluate(() => document.activeElement?.dataset?.dj01Input), 'dj01-p1-r2-institucion', 'Shift+Enter baja a la fila 2');
    await page.keyboard.press('Shift+ArrowUp');
    assert.equal(await page.evaluate(() => document.activeElement?.dataset?.dj01Input), 'dj01-p1-r1-institucion', 'Shift+Flecha Arriba sube a fila 1');
    await page.keyboard.press('Shift+ArrowRight');
    assert.equal(await page.evaluate(() => document.activeElement?.dataset?.dj01Input), 'dj01-p1-r1-cargo', 'Shift+Flecha Derecha mueve al cuadro derecho');
    await page.keyboard.press('Shift+ArrowRight');
    assert.equal(await page.evaluate(() => document.activeElement?.dataset?.dj01Input), 'dj01-p1-r1-licencia');
    await page.keyboard.press('Shift+ArrowDown');
    assert.equal(await page.evaluate(() => document.activeElement?.dataset?.dj01Input), 'dj01-p1-r2-licencia', 'Shift+Flecha Abajo baja un cuadro');
    await page.keyboard.press('Shift+ArrowLeft');
    assert.equal(await page.evaluate(() => document.activeElement?.dataset?.dj01Input), 'dj01-p1-r2-cargo', 'Shift+Flecha Izquierda mueve al cuadro izquierdo');
    await page.keyboard.press('Shift+ArrowUp');
    assert.equal(await page.evaluate(() => document.activeElement?.dataset?.dj01Input), 'dj01-p1-r1-cargo');

    // Hoja 2 también soporta navegación Shift + Flechas
    await page.locator('#djSheet2 [data-dj01-input="dj01-p2-lugar"]').click();
    await page.keyboard.press('Shift+ArrowRight');
    assert.equal(await page.evaluate(() => document.activeElement?.dataset?.dj01Input), 'dj01-p2-fecha', 'Hoja 2 Shift+Flecha Derecha navega entre cuadros');
    await page.keyboard.press('Shift+ArrowLeft');
    assert.equal(await page.evaluate(() => document.activeElement?.dataset?.dj01Input), 'dj01-p2-lugar', 'Hoja 2 Shift+Flecha Izquierda vuelve al cuadro');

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

    // 5. Botón "Agregar una fila" y "− Eliminar última fila" (9 -> 10 -> 11 -> 10 -> 9)
    const addRowBtn = page.locator('#djSheet1 [data-dj01-add-row]');
    const removeRowBtn = page.locator('#djSheet1 [data-dj01-remove-row]');
    assert.equal(await addRowBtn.isVisible(), true);
    assert.equal(await removeRowBtn.count(), 0, 'Con 9 filas predeterminadas no se muestra Eliminar última fila');

    await addRowBtn.click();
    assert.equal(await page.locator('#djSheet1 [data-dj01-box]').count(), 110, '10 filas x 11 columnas = 110 casilleros dentro del mismo espacio');
    assert.equal(await page.evaluate(() => document.activeElement?.dataset?.dj01Input), 'dj01-p1-r10-institucion', 'Enfoca nueva fila 10');
    assert.equal(await removeRowBtn.isVisible(), true);
    assert.equal((await removeRowBtn.textContent()).trim(), '− Eliminar última fila');

    // Misma tipografía/borde/padding que "+ Agregar una fila" y tonalidad naranja en modo claro y oscuro
    const lightStyles = await page.evaluate(() => {
      const add = document.querySelector('#djSheet1 [data-dj01-add-row]');
      const rem = document.querySelector('#djSheet1 [data-dj01-remove-row]');
      const a = getComputedStyle(add);
      const r = getComputedStyle(rem);
      return {
        sameFontSize: a.fontSize === r.fontSize,
        samePadding: a.paddingTop === r.paddingTop && a.paddingLeft === r.paddingLeft,
        sameHeight: Math.abs(add.getBoundingClientRect().height - rem.getBoundingClientRect().height) <= 1,
        remBg: r.backgroundColor,
        remBorder: r.borderTopColor
      };
    });
    assert.equal(lightStyles.sameFontSize, true);
    assert.equal(lightStyles.samePadding, true);
    assert.equal(lightStyles.sameHeight, true);
    assert.notEqual(lightStyles.remBg, 'rgb(238, 244, 253)');

    await page.evaluate(() => { document.documentElement.setAttribute('data-theme', 'dark'); });
    const darkRemBg = await removeRowBtn.evaluate(el => getComputedStyle(el).backgroundColor);
    assert.notEqual(darkRemBg, lightStyles.remBg, 'Respeta modo oscuro');
    await page.evaluate(() => { document.documentElement.removeAttribute('data-theme'); });

    await addRowBtn.click();
    assert.equal(await page.locator('#djSheet1 [data-dj01-box]').count(), 121, '11 filas = 121 casilleros');

    // Eliminar fila 11 vacía sin diálogo de confirmación
    const beforeEmptyRemove = await page.evaluate(()=>__adcDialogMessages.length);
    await removeRowBtn.click();
    assert.equal(await page.evaluate(()=>__adcDialogMessages.length), beforeEmptyRemove, 'Fila vacía se elimina directamente sin confirmación');
    assert.equal(await page.locator('#djSheet1 [data-dj01-box]').count(), 110, 'Volvió a 10 filas');
    assert.equal(await removeRowBtn.isVisible(), true);

    // Con datos en fila 10: cancelar confirmación conserva la fila y sus datos
    const r10Input = page.locator('#djSheet1 [data-dj01-input="dj01-p1-r10-institucion"]');
    await r10Input.fill('Escuela Extra 10');
    await page.evaluate(()=>__adcDialogDecisions.push(false));
    const beforeDismiss = (await page.evaluate(()=>__adcDialogMessages)).length;
    await removeRowBtn.click();
    assert.equal(await page.evaluate(()=>__adcDialogMessages.length), beforeDismiss + 1, 'Solicita confirmación cuando la última fila tiene datos');
    assert.match(await page.evaluate(()=>__adcDialogMessages.at(-1)), /fila N\.º 10/i);
    assert.equal(await page.locator('#djSheet1 [data-dj01-box]').count(), 110, 'Al cancelar confirmación no elimina fila 10');
    assert.equal(await r10Input.inputValue(), 'Escuela Extra 10');

    // Aceptar confirmación elimina fila 10, limpia su borrador y oculta el botón al volver a 9 filas
    const beforeAccept = (await page.evaluate(()=>__adcDialogMessages)).length;
    await removeRowBtn.click();
    assert.equal(await page.evaluate(()=>__adcDialogMessages.length), beforeAccept + 1);
    assert.equal(await page.locator('#djSheet1 [data-dj01-box]').count(), 99, 'Volvió a las 9 filas predeterminadas');
    assert.equal(await removeRowBtn.count(), 0, 'Desaparece al regresar a 9 filas');
    const storeAfterRemove = await page.evaluate(() => JSON.parse(localStorage.getItem('adc_dj01_casilleros_v1') || '{}'));
    assert.equal(storeAfterRemove.extraRows, 0);
    assert.equal(Object.keys(storeAfterRemove.values || {}).some(k => k.startsWith('dj01-p1-r10-')), false);

    // Volver a agregar fila 10 verifica que quedó limpia y permite validar impresión y PDF con 10 filas
    await addRowBtn.click();
    assert.equal(await page.locator('#djSheet1 [data-dj01-input="dj01-p1-r10-institucion"]').inputValue(), '');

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

    assert.equal(await page.locator('#djSheet2 [data-dj01-group="actividades"]').count(), 2, 'Actividades privadas conserva las 2 cajas editables');
    assert.equal(await page.locator('#djSheet2 [data-dj01-group="actividades"] .adc-mnc-button').count(), 0, 'Sin botón X de MNC-01 en Actividades privadas');
    await page.locator('#djSheet2 [data-dj01-input="dj01-p2-act-0"]').fill('Actividad privada 1');
    await page.locator('#djSheet2 [data-dj01-input="dj01-p2-act-1"]').fill('Actividad privada 2');
    assert.equal(await page.locator('#djSheet2 [data-dj01-input="dj01-p2-act-0"]').inputValue(), 'Actividad privada 1');
    assert.equal(await page.locator('#djSheet2 [data-dj01-input="dj01-p2-act-1"]').inputValue(), 'Actividad privada 2');
    assert.equal(await page.locator('#djSheet2 [data-dj01-input="dj01-p2-diaizq"]').inputValue(), '');
    assert.equal(await page.locator('#djSheet2 [data-dj01-input="dj01-p2-mesizq"]').inputValue(), '');
    assert.equal(await page.locator('#djSheet2 [data-dj01-input="dj01-p2-anioizq"]').inputValue(), '');

    // 6b. "Presentada ante:": caja editable + desplegable ancho completo inmediatamente abajo + tarjeta obligatoria antes de imprimir
    const presentadaBox = page.locator('#djSheet2 [data-dj01-box="dj01-p2-presentada"]');
    const presentadaInput = page.locator('#djSheet2 [data-dj01-input="dj01-p2-presentada"]');
    const presentadaToggle = page.locator('#djSheet2 [data-dj01-presentada-toggle]');
    const presentadaMenu = page.locator('#djSheet2 [data-dj01-presentada-menu]');
    assert.equal(await presentadaInput.isVisible(), true);
    assert.equal(await presentadaToggle.isVisible(), true);
    assert.equal(await presentadaMenu.isVisible(), false);
    const schoolOptions = await presentadaMenu.locator('[data-dj01-presentada-option]').allTextContents();
    assert.deepEqual(schoolOptions, ['E.E.S. N° 150 Carlos Alberto Zamudio', 'E.E.T. N° 22 Puerto Vilelas']);

    await presentadaToggle.click();
    assert.equal(await presentadaMenu.isVisible(), true);
    const menuGeom = await page.evaluate(() => {
      const box = document.querySelector('#djSheet2 [data-dj01-box="dj01-p2-presentada"]').getBoundingClientRect();
      const menu = document.querySelector('#djSheet2 [data-dj01-presentada-menu]').getBoundingClientRect();
      return { box, menu };
    });
    assert.ok(Math.abs(menuGeom.menu.left - menuGeom.box.left) <= 2, 'Desplegable alineado exactamente al borde izquierdo de la caja');
    assert.ok(Math.abs(menuGeom.menu.width - menuGeom.box.width) <= 2, 'Desplegable ocupa todo el ancho de la caja');
    assert.ok(menuGeom.menu.top >= menuGeom.box.bottom - 1 && menuGeom.menu.top <= menuGeom.box.bottom + 6, 'Desplegable aparece inmediatamente debajo');

    await presentadaMenu.locator('[data-dj01-presentada-option]').first().click();
    assert.equal(await presentadaMenu.isVisible(), false);
    assert.equal(await presentadaInput.inputValue(), 'E.E.S. N° 150 Carlos Alberto Zamudio', 'Desplegable carga la escuela del perfil');
    const lugarInput = page.locator('#djSheet2 [data-dj01-input="dj01-p2-lugar"]');
    assert.equal(await lugarInput.inputValue(), 'Resistencia, Chaco', 'Lugar toma la localidad del padrón + ", Chaco"');
    const lugarMeta = await page.evaluate(() => {
      const box = window.adcDJ01Casilleros.getBox('dj01-p2-lugar');
      const inp = document.querySelector('#djSheet2 [data-dj01-input="dj01-p2-lugar"]');
      return { x: box.x, w: box.w, align: box.align, textAlign: getComputedStyle(inp).textAlign };
    });
    assert.ok(lugarMeta.x < 540 && lugarMeta.w >= 195 && Math.abs((lugarMeta.x + lugarMeta.w) - 729.71) < 0.2, 'Lugar ampliado hacia la izquierda manteniendo el borde derecho');
    assert.equal(lugarMeta.align, 'right');
    assert.equal(lugarMeta.textAlign, 'right', 'Lugar siempre alineado a la derecha');

    await presentadaInput.fill('Instituto Superior Manual');
    assert.equal(await presentadaInput.inputValue(), 'Instituto Superior Manual', 'Conserva edición manual libre');
    assert.equal(await presentadaMenu.locator('[data-dj01-presentada-option]').first().getAttribute('aria-selected'), 'false');

    await page.evaluate(() => { window.testPrintCalls = 0; window.print = () => { window.testPrintCalls++; }; djPrint(); });
    await page.waitForSelector('[data-dj01-presentada-confirm], .adc-review[data-adc-review-stage="summary"]:not([hidden])');
    const guidedBtn = page.getByRole('button', { name: 'Continuar igual', exact: true });
    if (await guidedBtn.isVisible()) await guidedBtn.click();
    await page.waitForSelector('[data-dj01-presentada-confirm]');
    assert.equal(await page.locator('[data-dj01-confirm-value]').textContent(), 'Instituto Superior Manual');
    await page.locator('[data-dj01-confirm-action="edit"]').click();
    assert.equal(await page.evaluate(() => window.testPrintCalls), 0, 'Corregir en la planilla cancela la impresión');
    assert.equal(await page.evaluate(() => document.activeElement?.dataset?.dj01Input), 'dj01-p2-presentada');

    await page.evaluate(() => { djPrint(); });
    await page.waitForSelector('[data-dj01-presentada-confirm], .adc-review[data-adc-review-stage="summary"]:not([hidden])');
    if (await guidedBtn.isVisible()) await guidedBtn.click();
    await page.waitForSelector('[data-dj01-presentada-confirm]');
    await page.locator('[data-dj01-confirm-select]').selectOption({ index: 2 });
    assert.equal(await page.locator('[data-dj01-confirm-value]').textContent(), 'E.E.T. N° 22 Puerto Vilelas');
    assert.equal(await presentadaInput.inputValue(), 'E.E.T. N° 22 Puerto Vilelas');
    await page.locator('[data-dj01-confirm-action="accept"]').click();
    await page.waitForFunction(() => window.testPrintCalls === 1);
    await page.evaluate(() => { document.body.classList.remove('dj-print-mode'); });
    assert.equal(await lugarInput.inputValue(), 'Puerto Vilelas, Chaco', 'Al confirmar escuela en tarjeta, Lugar toma su localidad + ", Chaco"');

    // 6c. Fecha automática de hoy con calendario en la misma caja, alineada a la izquierda y expandida a la derecha
    const fechaInput = page.locator('#djSheet2 [data-dj01-input="dj01-p2-fecha"]');
    const fechaBtn = page.locator('#djSheet2 [data-dj01-fecha-btn]');
    const fechaPicker = page.locator('#djSheet2 [data-dj01-fecha-picker]');
    const expectedToday = await page.evaluate(() => {
      const m = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
      const d = new Date();
      return `${d.getDate()} de ${m[d.getMonth()]} de ${d.getFullYear()}`;
    });
    assert.equal(await fechaInput.inputValue(), expectedToday, 'Precarga automáticamente la fecha de hoy en formato "D de mes de AAAA"');
    assert.equal(await fechaBtn.isVisible(), true);
    const fechaMeta = await page.evaluate(() => {
      const box = window.adcDJ01Casilleros.getBox('dj01-p2-fecha');
      const inp = document.querySelector('#djSheet2 [data-dj01-input="dj01-p2-fecha"]');
      return { w: box.w, align: box.align, textAlign: getComputedStyle(inp).textAlign };
    });
    assert.ok(fechaMeta.w >= 180, 'Caja de fecha expandida hacia la derecha');
    assert.equal(fechaMeta.align, 'left');
    assert.equal(fechaMeta.textAlign, 'left', 'Fecha alineada a la izquierda');
    await fechaPicker.evaluate(el => {
      el.value = '2026-07-16';
      el.dispatchEvent(new Event('change', { bubbles: true }));
    });
    assert.equal(await fechaInput.inputValue(), '16 de julio de 2026', 'Calendario actualiza la caja en formato largo');

    // 6d. Apellido y Nombres izquierdo: tamaño >= 9, expande ancho y pasa a 2 líneas sobre la línea guía ante nombres muy largos
    const nombreIzqInput = page.locator('#djSheet2 [data-dj01-input="dj01-p2-nombreizq"]');
    const nombreInitMeta = await page.evaluate(() => {
      const b = window.adcDJ01Casilleros.getBox('dj01-p2-nombreizq');
      const inp = document.querySelector('#djSheet2 [data-dj01-input="dj01-p2-nombreizq"]');
      return { w: b.w, h: b.h, baseSize: b.baseSize, fontSize: parseFloat(getComputedStyle(inp).fontSize) };
    });
    assert.ok(nombreInitMeta.baseSize >= 9 && nombreInitMeta.fontSize >= 9, 'Letra nunca menor a 9');
    await nombreIzqInput.fill('FERNÁNDEZ DE KIRCHNER Y GÓMEZ DE LA SERNA, MARÍA ALEJANDRA GUADALUPE');
    const nombreLongMeta = await page.evaluate(() => {
      const b = window.adcDJ01Casilleros.getBox('dj01-p2-nombreizq');
      const inp = document.querySelector('#djSheet2 [data-dj01-input="dj01-p2-nombreizq"]');
      return { tag: inp.tagName, w: b.w, h: b.h, top: b.top, baseSize: b.baseSize, fontSize: parseFloat(getComputedStyle(inp).fontSize) };
    });
    assert.equal(nombreLongMeta.tag, 'TEXTAREA', 'Genera cuadro de 2 líneas para nombre muy largo');
    assert.ok(nombreLongMeta.h >= 24 && (nombreLongMeta.top + nombreLongMeta.h) <= 320.5, '2 líneas apoyadas sobre la línea punteada guía');
    assert.ok(nombreLongMeta.baseSize >= 9 && nombreLongMeta.fontSize >= 9, 'Mantiene letra >= 9 también en nombres muy largos');

    // 6e. Casillero naranja del comprobante + ícono "i" con tarjeta popup informativa
    const receiptDateToggle = page.locator('#djSheet2 [data-dj01-receipt-date-toggle]');
    const receiptInfoBtn = page.locator('#djSheet2 [data-dj01-receipt-info-btn]');
    const receiptInfoPop = page.locator('#djSheet2 [data-dj01-receipt-info-pop]');
    assert.equal(await receiptDateToggle.isVisible(), true);
    assert.equal(await receiptDateToggle.isChecked(), false);
    assert.match(await page.locator('#djSheet2 [data-dj01-receipt-date-wrap]').textContent(), /Tildar casillero para poner misma fecha/);
    assert.equal(await receiptInfoPop.isVisible(), false);
    await receiptInfoBtn.hover();
    assert.equal(await receiptInfoPop.isVisible(), true, 'Tarjeta popup aparece al pasar el mouse sobre el ícono i');
    assert.match(await receiptInfoPop.textContent(), /birome azul/);
    await page.mouse.move(10, 10);

    await receiptDateToggle.check();
    assert.equal(await page.locator('#djSheet2 [data-dj01-input="dj01-p2-diaizq"]').inputValue(), '16');
    assert.equal(await page.locator('#djSheet2 [data-dj01-input="dj01-p2-mesizq"]').inputValue(), 'julio');
    assert.equal(await page.locator('#djSheet2 [data-dj01-input="dj01-p2-anioizq"]').inputValue(), '2026');
    await receiptDateToggle.uncheck();
    assert.equal(await page.locator('#djSheet2 [data-dj01-input="dj01-p2-diaizq"]').inputValue(), '');

    // 7. Sin tarjetas guiadas ni paneles externos de Borrador / Datos personales pendientes / Lugar y fecha; comprobante siempre presente incluso si había receiptMode="excluded"
    assert.equal(await page.locator('#djGuidedCards').count(), 0, 'Sin tarjetas guiadas debajo del formulario');
    assert.equal(await page.locator('#djP2Editor [data-djp2]').count(), 0, 'Sin editor externo redundante de Lugar y fecha');
    assert.equal(await page.locator('#adcSharedFields').count(), 0, 'Sin panel externo de Borrador / Datos personales pendientes');
    assert.equal(await page.locator('#djP2Editor').isVisible(), false, 'Contenedor #djP2Editor oculto');
    const domInput = page.locator('#djSheet2 [data-dj01-input="dj01-p2-domicilio"]');
    const domPrev = await domInput.inputValue();
    await domInput.fill('');
    const reviewCheck = await page.evaluate(() => {
      const field = document.querySelector('#djSheet2 [data-dj01-input="dj01-p2-domicilio"]');
      return djReviewPending().map(item => ({
        key: item.key, fieldId: item.fieldId, message: item.message,
        insideSheet2: Boolean(item.controls?.[0]?.closest?.('#djSheet2')),
        exactControl: item.controls?.[0] === field,
        resolvesBoth: djValidationField('domicilio') === field && djValidationField('dj01-p2-domicilio') === field
      }));
    });
    const domPendings = reviewCheck.filter(item => item.key === 'domicilio' || item.fieldId === 'dj01-p2-domicilio');
    assert.equal(domPendings.length, 1, 'Un domicilio vacío genera una sola inconsistencia');
    const domPending = domPendings[0];
    assert.equal(domPending.key, 'domicilio', 'Se conserva la clave lógica histórica');
    assert.equal(domPending.fieldId, 'dj01-p2-domicilio', 'El contrato identifica explícitamente el casillero ACC1');
    assert.equal(domPending.message, 'Domicilio — Falta completar.');
    assert.ok(domPending.insideSheet2 && domPending.exactControl && domPending.resolvesBoth, 'Las dos referencias resuelven al mismo control real de Hoja 2');
    await page.evaluate(() => djValidateAction('domicilio-contract', null));
    await page.locator('.dj01-validation-list li').filter({ hasText: 'Domicilio — Falta completar.' }).getByRole('button', { name: 'Corregir', exact: true }).click();
    assert.equal(await domInput.evaluate(field => document.activeElement === field), true, 'Corregir enfoca el domicilio real');
    await domInput.fill(domPrev);
    assert.equal(await page.evaluate(() => djReviewPending().some(item => item.key === 'domicilio' || item.fieldId === 'dj01-p2-domicilio')), false, 'Completar el domicilio retira la inconsistencia');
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

    // 9. Impresión oculta botones de fila, desplegable Presentada ante, calendario de Fecha, casillero de jubilación, inputs, tarjetas y bordes
    await page.evaluate(() => { document.body.classList.add('dj-print-mode'); });
    await page.emulateMedia({ media: 'print' });
    assert.equal(await addRowBtn.isVisible(), false);
    assert.equal(await removeRowBtn.isVisible(), false);
    assert.equal(await presentadaToggle.isVisible(), false);
    assert.equal(await presentadaMenu.isVisible(), false);
    assert.equal(await fechaBtn.isVisible(), false);
    assert.equal(await receiptDateToggle.isVisible(), false);
    assert.equal(await page.locator('#djSheet2 .dj01-jub-toggle').isVisible(), false);
    assert.equal(await page.locator('#djSheet2 [data-dj01-box="dj01-p2-apellido"]').evaluate(el => getComputedStyle(el).borderTopWidth), '0px');
    await page.emulateMedia({ media: 'screen' });
    await page.evaluate(() => { document.body.classList.remove('dj-print-mode'); });

    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
});

test('DJ01-CAS-01 conflictos y errores de intervalos: distintos colores en formulario, salto al curso desplegado y toast verde a Mi Perfil Docente', { timeout: 90000 }, async () => {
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
      adcSetSharedField('perfilApellidos', 'PÉREZ');
      adcSetSharedField('perfilNombres', 'MARÍA LUJÁN');
      adcSetSharedField('dni', '31234567');
      inst = [];
      addInst({
        name: 'E.E.S. N° 10 Conflicto A',
        level: 'Secundario',
        entries: [{
          id: 'c1',
          type: 'asignatura',
          subject: 'Inglés',
          course: '1° 1ª',
          revista: 'Interino',
          turno: 'Mañana',
          schedule: [1, 1, 0, 0, 0, 0, 0],
          djIntervals: [
            { day: 0, start: '08:00', end: '08:40' },
            { day: 1, start: '16:00', end: '15:00' }
          ],
          djPeriods: [{ id: 'p1', desde: '2026-03-01', hasta: '', modo: 'continua' }]
        }]
      });
      addInst({
        name: 'E.E.T. N° 20 Conflicto B',
        level: 'Secundario',
        entries: [{
          id: 'c2',
          type: 'asignatura',
          subject: 'Matemática',
          course: '2° 1ª',
          revista: 'Suplente',
          turno: 'Mañana',
          schedule: [1, 0, 0, 0, 0, 0, 0],
          djIntervals: [
            { day: 0, start: '08:20', end: '09:00' }
          ],
          djPeriods: [{ id: 'p2', desde: '2026-03-01', hasta: '', modo: 'continua' }]
        }]
      });
      djPersist();
    });

    await page.locator('#adcTabTramites2').click();await page.locator('#adcTramitesNavMenu [data-adc-tramites-section=new]').click();
    await page.locator('#adcMT2Catalog [data-mt2-form="dj01"]').click();
    await page.waitForSelector('#dj:not(.hide) #djSheet1 .dj01-pdf-paper');

    // 1. Múltiples conflictos/errores aparecen con distintos colores dentro del formulario (Hoja 1)
    const r1LunesPill = page.locator('#djSheet1 [data-dj01-box="dj01-p1-r1-lunes"] .dj01-conflict-pill').first();
    const r2LunesPill = page.locator('#djSheet1 [data-dj01-box="dj01-p1-r2-lunes"] .dj01-conflict-pill').first();
    const r1MartesPill = page.locator('#djSheet1 [data-dj01-box="dj01-p1-r1-martes"] .dj01-conflict-pill').first();
    assert.equal(await r1LunesPill.isVisible(), true);
    assert.equal(await r2LunesPill.isVisible(), true);
    assert.equal(await r1MartesPill.isVisible(), true);
    const colorLunes1 = await r1LunesPill.getAttribute('data-dj01-conflict-color');
    const colorLunes2 = await r2LunesPill.getAttribute('data-dj01-conflict-color');
    const colorMartes = await r1MartesPill.getAttribute('data-dj01-conflict-color');
    assert.ok(colorLunes1 && colorMartes);
    assert.equal(colorLunes1, colorLunes2, 'El par solapado comparte el mismo color en ambas filas');
    assert.notEqual(colorLunes1, colorMartes, 'Conflictos distintos muestran colores distintos dentro del formulario');

    // 2. Ambos acordeones (institución y curso) empiezan cerrados
    assert.equal(await page.locator('#djCargoList [data-dj-group]').first().getAttribute('data-dj-open'), 'false');
    assert.equal(await page.locator('#djCargoList [data-dj-course-toggle]').first().getAttribute('aria-expanded'), 'false');

    // En modo impresión se ocultan las marcas de color de conflictos sin romper la hoja
    await page.evaluate(() => { document.body.classList.add('dj-print-mode'); });
    await page.emulateMedia({ media: 'print' });
    assert.equal(await r1MartesPill.isVisible(), false, 'Las píldoras de conflicto se ocultan al imprimir');
    await page.emulateMedia({ media: 'screen' });
    await page.evaluate(() => { document.body.classList.remove('dj-print-mode'); });

    // 3. Clic sobre el color de Martes dentro del formulario despliega institución + curso y enfoca el intervalo erróneo
    await r1MartesPill.click();
    assert.equal(await page.locator('#djCargoList [data-dj-group]').first().getAttribute('data-dj-open'), 'true');
    const courseDetail = page.locator('#djCargoList [data-dj-course]').first().locator('.dj-course-detail');
    assert.equal(await courseDetail.isVisible(), true, 'Despliega hasta el curso afectado aunque estuviera cerrado');
    const martesUid = await r1MartesPill.getAttribute('data-dj01-conflict-uid');
    const isFocusedInMartes = await page.evaluate(uid => {
      const row = document.querySelector(`#djCargoList [data-dj-interval="${uid}"][data-index="1"]`)?.closest('.dj-hours');
      return Boolean(row && row.contains(document.activeElement));
    }, martesUid);
    assert.equal(isFocusedInMartes, true, 'Enfoca el control del intervalo con error');

    // 4. Corregir 16:00-15:00 a 16:00-16:40 impacta en Mi perfil docente y muestra toast verde abajo a la derecha
    const endClock = page.locator(`#djCargoList .dj-hours:has([data-dj-interval="${martesUid}"][data-index="1"]) .adc-24-clock[data-clock-field="end"]`);
    await endClock.locator('[data-clock-hour]').selectOption('16');
    await endClock.locator('[data-clock-minute]').selectOption('40');

    const toast = page.locator('#djToast');
    await toast.waitFor({ state: 'visible' });
    assert.equal((await toast.textContent()).trim(), 'Información actualizada en Mi Perfil Docente');
    const toastMeta = await toast.evaluate(el => {
      const cs = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return { bg: cs.backgroundColor, rightGap: window.innerWidth - r.right, bottomGap: window.innerHeight - r.bottom };
    });
    assert.match(toastMeta.bg, /rgb\(21, 128, 61\)|rgb\(20, 83, 45\)/, 'Toast de fondo verde');
    assert.ok(toastMeta.rightGap >= 0 && toastMeta.rightGap <= 40 && toastMeta.bottomGap >= 0 && toastMeta.bottomGap <= 40, 'Toast ubicado en la esquina inferior derecha');

    // Desaparece el conflicto en Martes dentro del formulario y se refleja en Mi perfil docente
    assert.equal(await page.locator('#djSheet1 [data-dj01-box="dj01-p1-r1-martes"] .dj01-conflict-pill').count(), 0);
    await page.locator('.adc-mt2-document-back').click();
    await page.locator('#tabP').click();
    const profileEndVal = await page.locator(`[data-profile-schedule="${martesUid}"] [data-pi="${martesUid}"][data-index="1"][data-field="end"]`).inputValue();
    assert.equal(profileEndVal, '16:40', 'La corrección impacta en Mi perfil docente');

    // 5. Volver a DJ-01 con el segundo acordeón aún cerrado y hacer clic en el color del solapamiento en fila 2 Lunes
    await page.locator('#adcTabTramites2').click();await page.locator('#adcTramitesNavMenu [data-adc-tramites-section=new]').click();
    await page.locator('#adcMT2Catalog [data-mt2-form="dj01"]').click();
    await page.waitForSelector('#dj:not(.hide) #djSheet1 .dj01-pdf-paper');
    const r2LunesPillAgain = page.locator('#djSheet1 [data-dj01-box="dj01-p1-r2-lunes"] .dj01-conflict-pill').first();
    assert.equal(await page.locator('#djCargoList [data-dj-group]').nth(1).getAttribute('data-dj-open'), 'false');
    await r2LunesPillAgain.click();
    assert.equal(await page.locator('#djCargoList [data-dj-group]').nth(1).getAttribute('data-dj-open'), 'true');
    const lunes2Uid = await r2LunesPillAgain.getAttribute('data-dj01-conflict-uid');
    const lunes2StartClock = page.locator(`#djCargoList .dj-hours:has([data-dj-interval="${lunes2Uid}"][data-index="0"]) .adc-24-clock[data-clock-field="start"]`);
    const lunes2EndClock = page.locator(`#djCargoList .dj-hours:has([data-dj-interval="${lunes2Uid}"][data-index="0"]) .adc-24-clock[data-clock-field="end"]`);
    await lunes2StartClock.locator('[data-clock-hour]').selectOption('08');
    await lunes2StartClock.locator('[data-clock-minute]').selectOption('40');
    await lunes2EndClock.locator('[data-clock-hour]').selectOption('09');
    await lunes2EndClock.locator('[data-clock-minute]').selectOption('20');
    assert.equal(await page.locator('#djSheet1 .dj01-conflict-pill').count(), 0, 'Todos los conflictos resueltos y limpiados del formulario');
    assert.equal((await toast.textContent()).trim(), 'Información actualizada en Mi Perfil Docente');

    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
});

test('DJ01-CAS-01 Nueva declaración viva, ACC1, Mi Historial en VPI, Mis Borradores, medidas y modo sin conexión con colores', { timeout: 120000 }, async () => {
  const server = require('../tools/motor01-preview.cjs').createMotor01Server();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const browser = await chromium.launch({ channel: 'chrome', headless: true });

  try {
    const context = await browser.newContext({ viewport: { width: 1920, height: 1100 } });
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
    await page.evaluate(seedDJ01TwoRows);

    await page.locator('#adcTabTramites2').click();await page.locator('#adcTramitesNavMenu [data-adc-tramites-section=new]').click();
    await page.locator('#adcMT2Catalog [data-mt2-form="dj01"]').click();
    await page.waitForSelector('#dj:not(.hide) #djSheet1 .dj01-pdf-paper');

    // 1. Subpestaña "Mis Borradores" junto a "Mi historial", "Nueva declaración" eliminada visualmente, "Tipo de declaración" al lado y botones "Ir a hoja 1/2" centrados
    assert.equal(await page.locator('#djTabNew').isVisible(), false, '#djTabNew oculto al eliminarse "Nueva declaración"');
    const subtabsOrder = await page.locator('#dj .dj-tabs button:not([hidden])').allInnerTexts();
    assert.ok(subtabsOrder.some(t => /Mi historial/.test(t)));
    assert.ok(subtabsOrder.some(t => /Mis Borradores/.test(t)));
    const [draftsBtnBox, modeBox, pageNavBox, formShellBox] = await Promise.all([
      page.locator('#djTabDrafts').boundingBox(),
      page.locator('#dj .dj-tabs .dj-mode-inline').boundingBox(),
      page.locator('#dj .dj-page-nav').boundingBox(),
      page.locator('#dj .adc-dj01-vpi-host [data-vpi-shell]').boundingBox()
    ]);
    assert.ok(modeBox && draftsBtnBox && modeBox.x >= draftsBtnBox.x + draftsBtnBox.width - 2, 'Tipo de declaración ubicado al lado de Mis Borradores');
    assert.ok(Math.abs((pageNavBox.x + pageNavBox.width / 2) - (formShellBox.x + formShellBox.width / 2)) <= 8, 'Ir a hoja 1/2 centrado respecto al formulario');
    assert.equal(await page.locator('#djPresentedCompactToggle').isVisible(), false, 'En DJ-01 independiente no se compacta Presentada ante');
    assert.equal(await page.locator('#djTra01Mount').isVisible(), false, 'En DJ-01 independiente no aparece TRA-01');
    assert.equal(await page.locator('#djPresentedAt').isVisible(), true);
    assert.equal(await page.locator('#djCargoList').isVisible(), true);
    assert.equal(await page.locator('#djProfileLiveSummary').isVisible(), true);
    assert.match(await page.locator('#djProfileLiveSummary').textContent(), /PÉREZ/);

    // Actualizar perfil impacta en vivo en "Nueva declaración"
    await page.evaluate(() => {
      const dom = document.getElementById('perfilDomicilio');
      dom.value = 'Belgrano 999';
      dom.dispatchEvent(new Event('change', { bubbles: true }));
    });
    assert.match(await page.locator('#djProfileLiveSummary').textContent(), /Belgrano 999/);
    assert.equal(await page.locator('#djSheet2 [data-dj01-input="dj01-p2-domicilio"]').inputValue(), 'Belgrano 999');

    // 2. Barra lateral muestra todas las herramientas en apertura inicial (sin recorte horizontal) y conserva ajuste del divisor
    const sideGroup = page.locator('#djCargoList [data-dj-group]').first().locator('.dj-accordion-toggle');
    await sideGroup.click();
    await page.locator('#djCargoList [data-dj-course-toggle]').first().click();
    const sideMetrics = await page.locator('#dj .dj-side').evaluate(el => ({
      width: el.getBoundingClientRect().width,
      clientWidth: el.clientWidth,
      scrollWidth: el.scrollWidth
    }));
    assert.ok(sideMetrics.width >= 455, `Ancho inicial de barra lateral amplio (${sideMetrics.width})`);
    assert.ok(sideMetrics.scrollWidth <= sideMetrics.clientWidth + 2, `Todas las herramientas visibles sin recorte horizontal (${sideMetrics.scrollWidth} <= ${sideMetrics.clientWidth})`);

    // 3. Visor de DJ-01 con medidas ~20cm alto x ~33cm ancho (y redimensionable manualmente)
    const vpiBox = await page.locator('#dj .adc-dj01-vpi-host [data-vpi-shell]').boundingBox();
    assert.ok(Math.abs(vpiBox.height - (20 * 96 / 2.54)) <= 12, `Alto 20cm (~756px): ${vpiBox.height}`);
    assert.ok(Math.abs(vpiBox.width - (33 * 96 / 2.54)) <= 18, `Ancho 33cm (~1247px): ${vpiBox.width}`);

    // 4. ACC1 presente arriba y abajo del visor + limpieza con confirmación
    assert.equal(await page.locator('#dj .dj01-acc1-group[data-acc1-position="top"]').isVisible(), true);
    assert.equal(await page.locator('#dj .dj01-acc1-group[data-acc1-position="bottom"]').isVisible(), true);
    assert.equal(await page.locator('#dj .dj01-acc1-group[data-acc1-position="top"] button').count(), 5);

    // 5. Descargar e Imprimir guardan automáticamente copia en "Mi historial" con escuela y fecha, y abren en Visor Maestro
    await page.locator('#djPresentedAt').selectOption({ index: 1 });
    const downloadPromise = page.waitForEvent('download');
    await page.locator('#dj [data-dj01-acc1="top"] [data-dj01-acc1-action="download"]').click();
    await downloadPromise;
    await page.evaluate(() => { window.testPrintCalls = 0; window.print = () => { window.testPrintCalls++; }; });
    await page.locator('#dj [data-dj01-acc1="top"] [data-dj01-acc1-action="print"]').click();
    await page.waitForSelector('.adc-review[data-adc-review-stage="summary"]:not([hidden]), [data-dj01-presentada-confirm]');
    const contBtn = page.getByRole('button', { name: 'Continuar igual', exact: true });
    if (await contBtn.isVisible()) await contBtn.click();
    await page.waitForSelector('[data-dj01-presentada-confirm]');
    await page.locator('[data-dj01-confirm-action="accept"]').click();
    await page.waitForFunction(() => window.testPrintCalls === 1);
    await page.evaluate(() => { document.body.classList.remove('dj-print-mode'); });

    await page.locator('#djTabHistory').click();
    assert.equal(await page.locator('#djHistoryList .dj-item').count(), 2, 'Descargar e Imprimir registran copias automáticas en Mi historial');
    assert.match(await page.locator('#djHistoryList').textContent(), /E\.E\.S\. N° 150 Carlos Alberto Zamudio/);
    await page.locator('#djHistoryList [data-dj-view="0"]').click();
    await page.waitForSelector('#djHistoryDetail [data-vpi-shell][data-vpi-active="true"]');
    await page.waitForSelector('#djHistoryDetail canvas[data-vpi-rendered="true"]');

    // 6. Sin conexión: aviso naranja abajo a la derecha, autoguardado en "Mis Borradores" y comparación en colores al volver online
    await page.locator('#djHistory [data-dj-back-form]').click();
    await page.evaluate(() => {
      Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => false });
      window.dispatchEvent(new Event('offline'));
    });
    const offlineNotice = page.locator('#djOfflineNotice');
    assert.equal(await offlineNotice.isVisible(), true);
    const offlineMeta = await offlineNotice.evaluate(el => {
      const cs = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return { bg: cs.backgroundColor, rightGap: window.innerWidth - r.right, bottomGap: window.innerHeight - r.bottom };
    });
    assert.equal(offlineMeta.bg, 'rgb(194, 65, 12)');
    assert.ok(offlineMeta.rightGap >= 0 && offlineMeta.rightGap <= 40 && offlineMeta.bottomGap >= 0 && offlineMeta.bottomGap <= 40);

    // Edición sin conexión dentro del formulario
    const act0 = page.locator('#djSheet2 [data-dj01-input="dj01-p2-act-0"]');
    await act0.fill('Borrador sin internet');

    // Regresa conexión y usuario hace un cambio posterior -> diferencia visible en colores en Mis Borradores
    await page.evaluate(() => {
      Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => true });
      window.dispatchEvent(new Event('online'));
    });
    assert.equal(await offlineNotice.isVisible(), false);
    await act0.fill('Dato modificado online');

    await page.locator('#djTabDrafts').click();
    const diffRow = page.locator('#djDraftsList [data-dj-diff-row="dj01-p2-act-0"]');
    assert.equal(await diffRow.isVisible(), true);
    const diffColors = await diffRow.evaluate(row => ({
      draftBg: getComputedStyle(row.querySelector('.dj-diff-val-draft')).backgroundColor,
      draftText: row.querySelector('.dj-diff-val-draft').textContent,
      curBg: getComputedStyle(row.querySelector('.dj-diff-val-current')).backgroundColor,
      curText: row.querySelector('.dj-diff-val-current').textContent
    }));
    assert.equal(diffColors.draftText, 'Borrador sin internet');
    assert.equal(diffColors.curText, 'Dato modificado online');
    assert.notEqual(diffColors.draftBg, diffColors.curBg);

    await diffRow.locator('[data-dj-draft-use-field]').click();
    await page.locator('#djTabDrafts').click();
    assert.equal(await page.locator('#djSheet2 [data-dj01-input="dj01-p2-act-0"]').inputValue(), 'Borrador sin internet');

    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
});

test('DJ-01 Casilleros: institución Superior/Terciario formatea Cargo u Horas Cátedras en 3 líneas con Carrera', { timeout: 90000 }, async () => {
  const server = require('../tools/motor01-preview.cjs').createMotor01Server();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const browser = await chromium.launch({ channel: 'chrome', headless: true });

  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
    const errors = [];
    page.on('pageerror', err => errors.push(err.message));
    await page.route(/^https:\/\//, route => route.abort());

    await page.goto(`http://127.0.0.1:${server.address().port}/adc/index.html?adc-preview=1&adc-inicio=1`);
    await page.evaluate(() => {
      adcSetSharedField('perfilApellidos', 'GÓMEZ');
      adcSetSharedField('perfilNombres', 'CARLOS');
      adcSetSharedField('dni', '30111222');
      $('sexo').value = 'M';
      inst = [];
      addInst({
        name: 'IES San Fernando Rey',
        office: '1438',
        level: 'Superior',
        entries: [{
          type: 'asignatura',
          career: 'Profesorado en Historia',
          subject: 'Historia Argentina',
          course: '3 1',
          revista: 'Titular',
          turno: 'Noche',
          schedule: [2, 0, 2, 0, 0, 0, 0],
          djIntervals: [{ day: 0, start: '19:00', end: '20:20' }, { day: 2, start: '19:00', end: '20:20' }]
        }]
      });
      tab('dj');
    });

    await page.waitForSelector('#djSheet1 [data-dj01-input="dj01-p1-r1-cargo"]');
    const cargoVal = await page.locator('#djSheet1 [data-dj01-input="dj01-p1-r1-cargo"]').inputValue();
    assert.equal(cargoVal, 'Historia Argentina - 3° 1.ª\nProfesorado en Historia\n4 hs · Noche');

    const pdfText = await page.evaluate(async () => {
      const bytes = await adcDJ01Casilleros.buildPdf();
      const base = new URL('assets/vendor/pdfjs/', location.href).href;
      const pdfjs = await import(`${base}pdf.min.mjs`);
      pdfjs.GlobalWorkerOptions.workerSrc = `${base}pdf.worker.min.mjs`;
      const pdf = await pdfjs.getDocument({ data: bytes, isEvalSupported: false }).promise;
      const page1 = await pdf.getPage(1);
      const txt = (await page1.getTextContent()).items.map(item => item.str).join(' ');
      await pdf.destroy();
      return txt;
    });
    assert.match(pdfText, /Historia Argentina - 3° 1\.ª/);
    assert.match(pdfText, /Profesorado en Historia/);
    assert.match(pdfText, /4 hs · Noche/);

    // Verificar conversión de horarios con cualquier separador a "hh:mm a hh:mm" con 0 adelante en Lunes a Viernes
    const lunesInput = page.locator('#djSheet1 [data-dj01-input="dj01-p1-r1-lunes"]');
    assert.equal(await lunesInput.inputValue(), '19:00 a 20:20');
    await lunesInput.fill('7.30-8.10');
    assert.equal(await lunesInput.inputValue(), '07:30 a 08:10');
    const martesInput = page.locator('#djSheet1 [data-dj01-input="dj01-p1-r1-martes"]');
    await martesInput.fill('08:55–09:35\n8.50 al 9.30');
    assert.equal(await martesInput.inputValue(), '08:55 a 09:35\n08:50 a 09:30');

    // Verificar que Fecha desde / Fecha hasta en la planilla actualizan Fecha de alta / Fecha hasta en el lateral
    const desdeCell = page.locator('#djSheet1 [data-dj01-input="dj01-p1-r1-desde"]');
    const hastaCell = page.locator('#djSheet1 [data-dj01-input="dj01-p1-r1-hasta"]');
    await desdeCell.fill('05-mar-2025');
    await desdeCell.press('Tab');
    assert.equal(await desdeCell.inputValue(), '05/03/2025');
    assert.equal(await page.locator('#djCargoList [data-dj-period][data-field="desde"]').first().inputValue(), '05/03/2025');
    await hastaCell.fill('15/12/2026');
    await hastaCell.press('Tab');
    assert.equal(await page.locator('#djCargoList [data-dj-period][data-field="modo"]').first().inputValue(), 'fecha');
    assert.equal(await page.locator('#djCargoList [data-dj-period][data-field="hasta"]').first().inputValue(), '15/12/2026');

    // Verificar conversión "21-dic-2026" -> "21/12/2026" también en filas vacías/manuales (sin uid)
    const r2Desde = page.locator('#djSheet1 [data-dj01-input="dj01-p1-r2-desde"]');
    const r2Hasta = page.locator('#djSheet1 [data-dj01-input="dj01-p1-r2-hasta"]');
    await r2Desde.fill('21-dic-2026');
    await r2Desde.press('Tab');
    await r2Hasta.fill('21/dic/2026');
    await r2Hasta.press('Tab');
    assert.equal(await r2Desde.inputValue(), '21/12/2026');
    assert.equal(await r2Hasta.inputValue(), '21/12/2026');

    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
});
