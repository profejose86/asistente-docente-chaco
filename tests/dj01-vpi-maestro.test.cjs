const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { chromium } = require(path.join(os.homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));

function seedDJ01Profile() {
  adcSetSharedField('perfilApellidos', 'GÓMEZ');
  adcSetSharedField('perfilNombres', 'LAURA MARÍA');
  adcSetSharedField('dni', '29876543');
  adcSetSharedField('sexo', 'F');
  adcSetSharedField('perfilClase', '1983');
  adcSetSharedField('perfilDomicilio', 'Av. 25 de Mayo 420');
  adcSetSharedField('perfilLocalidad', 'Resistencia');
  adcSetSharedField('perfilTitulo', 'Profesora de Matemática');
  adcSetSharedField('perfilOtorgado', 'IES San Fernando Rey');
  adcSetSharedField('perfilRegistro', '12345');
  adcSetSharedField('perfilAntiguedad', '10 años');
  inst = [];
  addInst({
    name: 'E.E.S. N° 76 José María Paz',
    level: 'Secundario',
    entries: [{
      id: 'e1',
      type: 'asignatura',
      subject: 'Matemática',
      course: '3° 1ª',
      revista: 'Titular',
      turno: 'Mañana',
      schedule: [2, 2, 0, 0, 0, 0, 0],
      djIntervals: [
        { day: 0, start: '07:45', end: '09:05' },
        { day: 1, start: '07:45', end: '09:05' }
      ],
      djPeriods: [{ id: 'p1', desde: '2018-03-05', hasta: '', modo: 'continua' }]
    }]
  });
  addInst({
    name: 'E.E.S. N° 45 Héroes del Atlántico Sur',
    level: 'Secundario',
    entries: [{
      id: 'e2',
      type: 'cargo',
      cargoName: 'Preceptora',
      revista: 'Interino',
      turno: 'Tarde',
      schedule: [1, 1, 1, 1, 1, 0, 0],
      djIntervals: [
        { day: 0, start: '13:30', end: '18:00' },
        { day: 2, start: '13:30', end: '18:00' }
      ],
      djPeriods: [{ id: 'p2', desde: '2021-04-01', hasta: '', modo: 'continua' }]
    }]
  });
  djPersist();
}

test('DJ01-VPI-MAESTRO: DJ-01 abierto desde catálogo usa VPI Maestro con tiradores, zoom, pan, actualización en vivo e impresión equivalente', { timeout: 120000 }, async () => {
  const server = require('../tools/motor01-preview.cjs').createMotor01Server();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const outputDir = process.env.ADC_DJ01_VPI_SHOTS || fs.mkdtempSync(path.join(os.tmpdir(), 'adc-dj01-vpi-'));
  fs.mkdirSync(outputDir, { recursive: true });

  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
    const page = await context.newPage();
    page.setDefaultTimeout(15000);

    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await require('./support/dialogos.cjs').autoDialogs(page);
    await context.route(/^https:\/\//, route => route.abort());
    await context.route('**/assets/datos/ajustes-pagina.json', route =>
      route.fulfill({ json: require('../assets/js/editor/ajustes-proyecto-datos.js').empty() })
    );

    const url = `http://127.0.0.1:${server.address().port}/adc/index.html?adc-preview=1&adc-inicio=1&adc-motor01=incapacidad`;
    await page.goto(url);
    await page.evaluate(seedDJ01Profile);

    // Abrir DJ-01 haciendo clic real en la tarjeta del Catálogo de trámites (MT2)
    await page.locator('#adcTabTramites2').click();await page.locator('#adcTramitesNavMenu [data-adc-tramites-section=new]').click();
    await page.locator('#adcMT2Catalog [data-mt2-form="dj01"]').click();

    await page.waitForSelector('#dj:not(.hide)');
    await page.waitForSelector('.adc-dj01-vpi-host.adc-mt2-viewer-active [data-vpi-shell][data-vpi-active="true"]');

    const shell = page.locator('#dj .adc-dj01-vpi-host [data-vpi-shell]');
    const viewport = shell.locator('.vpi-viewport');
    const slider = shell.locator('[data-vpi-zoom-slider]');

    assert.equal(await page.locator('body').getAttribute('data-adc-mt2-document'), 'dj01');
    assert.equal(await page.locator('#dj .adc-dj-view-controls').isVisible(), false, 'Barra legacy oculta bajo VPI Maestro');
    assert.equal(await slider.getAttribute('min'), '25');
    assert.equal(await slider.getAttribute('max'), '200');
    assert.equal(await shell.locator('[data-vpi-resize]').count(), 4);
    assert.equal(await shell.locator('.vpi-vertical-scroll').count(), 1, 'Una única barra vertical discreta');
    assert.equal(await shell.locator('.vpi-vertical-scroll').isVisible(), true);
    assert.equal(await viewport.evaluate(el => getComputedStyle(el).scrollbarWidth), 'none', 'Sin barra vertical duplicada en el viewport');
    assert.equal(await shell.locator('.vpi-floating-fullscreen').isVisible(), true);
    const floatBtnBox = await shell.locator('.vpi-floating-fullscreen').boundingBox();
    assert.ok(floatBtnBox.width >= 44 && floatBtnBox.height >= 44, `Área táctil mínima 44x44 en botón flotante (${floatBtnBox.width}x${floatBtnBox.height})`);
    assert.ok(await page.locator('#dj .dj01-acc1-group').count() >= 1, 'Compatibilidad con barra ACC1 en DJ-01');
    assert.equal(await shell.locator('#djSheet1').isVisible(), true);
    assert.equal(await shell.locator('#djSheet2').isVisible(), true);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'Sin desborde horizontal en 1440px');

    const storageAfterOpen = await page.evaluate(() => ({ ...localStorage }));

    // Captura 1440px tema claro
    await page.screenshot({ path: path.join(outputDir, 'dj01-vpi-1440.png'), fullPage: false });

    // Tiradores de redimensionamiento horizontal (derecho e izquierdo, ew-resize, vpi-resizing, reajuste en modo Ajustar y conservación en zoom manual)
    const leftHandle = shell.locator('[data-vpi-resize="left"]');
    const rightHandle = shell.locator('[data-vpi-resize="right"]');
    assert.equal(await leftHandle.evaluate(el => getComputedStyle(el).cursor), 'ew-resize', 'Tirador izquierdo usa cursor ew-resize');
    assert.equal(await rightHandle.evaluate(el => getComputedStyle(el).cursor), 'ew-resize', 'Tirador derecho usa cursor ew-resize');

    assert.equal(await shell.locator('[data-vpi-action="width"]').getAttribute('aria-pressed'), 'true', 'DJ-01 inicia en modo Ajustar al ancho');
    const scaleBeforeWidthDrag = Number(await slider.inputValue());
    const widthBeforeResize = (await shell.boundingBox()).width;
    const rhBox = await rightHandle.boundingBox();
    await page.mouse.move(rhBox.x + rhBox.width / 2, rhBox.y + rhBox.height / 2);
    await page.mouse.down();
    await page.mouse.move(rhBox.x + rhBox.width / 2 - 140, rhBox.y + rhBox.height / 2, { steps: 4 });
    assert.equal(await shell.evaluate(el => el.classList.contains('vpi-resizing')), true, 'Estado visual vpi-resizing activo durante el arrastre');
    await page.mouse.up();
    assert.equal(await shell.evaluate(el => el.classList.contains('vpi-resizing')), false, 'Estado visual vpi-resizing se limpia al soltar');
    const widthAfterRightDrag = (await shell.boundingBox()).width;
    assert.ok(widthAfterRightDrag < widthBeforeResize - 50, `Tirador derecho encoge el visor (${widthBeforeResize} -> ${widthAfterRightDrag})`);
    const scaleAfterWidthDrag = Number(await slider.inputValue());
    assert.ok(scaleAfterWidthDrag < scaleBeforeWidthDrag, `Modo Ajustar al ancho recalcula escala al cambiar ancho (${scaleBeforeWidthDrag}% -> ${scaleAfterWidthDrag}%)`);

    // Tirador izquierdo arrastra hacia adentro para encoger un paso intermedio adicional y hacia afuera para ampliar
    const lhBox = await leftHandle.boundingBox();
    await page.mouse.move(lhBox.x + lhBox.width / 2, lhBox.y + lhBox.height / 2);
    await page.mouse.down();
    await page.mouse.move(lhBox.x + lhBox.width / 2 + 60, lhBox.y + lhBox.height / 2, { steps: 4 });
    await page.mouse.up();
    const widthAfterLeftShrink = (await shell.boundingBox()).width;
    assert.ok(widthAfterLeftShrink < widthAfterRightDrag - 20, `Tirador izquierdo encoge el visor (${widthAfterRightDrag} -> ${widthAfterLeftShrink})`);

    // En zoom manual, redimensionar el contenedor conserva el porcentaje elegido
    await slider.evaluate(el => { el.value = '135'; el.dispatchEvent(new Event('input', { bubbles: true })); });
    assert.equal(Number(await slider.inputValue()), 135);
    await rightHandle.focus();
    await rightHandle.press('ArrowRight');
    await rightHandle.press('ArrowRight');
    assert.ok((await shell.boundingBox()).width > widthAfterLeftShrink, 'Teclado en tirador amplía el visor');
    assert.equal(Number(await slider.inputValue()), 135, 'Zoom manual (135%) se conserva al redimensionar contenedor');

    const heightBeforeResize = (await shell.boundingBox()).height;
    const bottomHandle = shell.locator('[data-vpi-resize="bottom-right"]');
    await bottomHandle.scrollIntoViewIfNeeded();
    const bhBox = await bottomHandle.boundingBox();
    await page.mouse.move(bhBox.x + bhBox.width / 2, bhBox.y + bhBox.height / 2);
    await page.mouse.down();
    await page.mouse.move(bhBox.x + bhBox.width / 2, bhBox.y + bhBox.height / 2 + 80, { steps: 5 });
    await page.mouse.up();
    assert.ok((await shell.boundingBox()).height > heightBeforeResize + 40, 'Tirador inferior aumenta la altura');
    await bottomHandle.dispatchEvent('dblclick');
    assert.ok(Math.abs((await shell.boundingBox()).height - heightBeforeResize) <= 4, 'Doble clic restaura altura por defecto');

    // Controles de zoom (+, -, slider, rueda, Ctrl+rueda, ajustar a pantalla, ajustar al ancho)
    await viewport.scrollIntoViewIfNeeded();
    await shell.locator('[data-vpi-action="page"]').click();
    assert.equal(await shell.locator('[data-vpi-action="page"]').getAttribute('aria-pressed'), 'true');
    const pageScale = Number(await slider.inputValue());
    await shell.locator('[data-vpi-action="width"]').click();
    assert.equal(await shell.locator('[data-vpi-action="width"]').getAttribute('aria-pressed'), 'true');
    const widthScale = Number(await slider.inputValue());
    assert.ok(widthScale >= pageScale, 'Ajustar al ancho escala al menos igual que Ajustar a pantalla en DJ-01');

    await shell.locator('[data-vpi-action="in"]').click();
    const afterIn = Number(await slider.inputValue());
    assert.ok(afterIn > widthScale, 'Botón + amplía el zoom');
    await shell.locator('[data-vpi-action="out"]').click();
    assert.ok(Number(await slider.inputValue()) < afterIn, 'Botón - reduce el zoom');

    const vpBox = await viewport.boundingBox();
    const beforeWheel = Number(await slider.inputValue());
    await page.mouse.move(vpBox.x + vpBox.width / 2, vpBox.y + vpBox.height / 2);
    await page.mouse.wheel(0, -140);
    const afterWheel = Number(await slider.inputValue());
    assert.ok(afterWheel > beforeWheel, 'Rueda sin Ctrl hace zoom');

    // Ctrl + rueda NO debe ser interceptado por VPI
    await page.keyboard.down('Control');
    await page.mouse.wheel(0, -140);
    await page.keyboard.up('Control');
    assert.equal(Number(await slider.inputValue()), afterWheel, 'Ctrl + rueda no es interceptado por VPI');

    // Rueda con Tuerquita activa (adcDesignActive) no altera zoom
    await page.evaluate(() => document.body.classList.add('adcDesignActive'));
    await page.mouse.wheel(0, -140);
    assert.equal(Number(await slider.inputValue()), afterWheel, 'Rueda con Tuerquita activa no altera zoom');
    await page.evaluate(() => document.body.classList.remove('adcDesignActive'));

    // Barra vertical única funcional por teclado
    await slider.evaluate(el => { el.value = '160'; el.dispatchEvent(new Event('input', { bubbles: true })); });
    await page.evaluate(() => { document.activeElement?.blur(); getSelection().removeAllRanges(); });
    const scrollBeforeBar = await viewport.evaluate(el => el.scrollTop);
    const vScroll = shell.locator('.vpi-vertical-scroll');
    await vScroll.focus();
    await vScroll.press('ArrowRight');
    await vScroll.press('ArrowRight');
    const scrollAfterBar = await viewport.evaluate(el => el.scrollTop);
    assert.ok(scrollAfterBar > scrollBeforeBar, `Barra vertical única desplaza por teclado (${scrollBeforeBar} -> ${scrollAfterBar})`);
    await viewport.evaluate(el => { el.scrollTop = 0; el.scrollLeft = 0; });

    // Pan 2D con arrastre real de mouse a 160% y cursores grab / grabbing
    await page.evaluate(() => { document.activeElement?.blur(); getSelection().removeAllRanges(); });
    assert.equal(await viewport.evaluate(el => getComputedStyle(el).cursor), 'grab', 'Cursor grab en zona desplazable');
    const panBox = await viewport.boundingBox();
    const panStartX = Math.round(panBox.x + Math.min(220, panBox.width * 0.45));
    const panStartY = Math.round(panBox.y + 36);
    await page.mouse.move(panStartX, panStartY);
    await page.mouse.down();
    await page.mouse.move(panStartX - 100, panStartY - 24);
    assert.equal(await shell.evaluate(el => el.classList.contains('vpi-grabbing')), true, 'Clase vpi-grabbing activa durante pan');
    assert.equal(await viewport.evaluate(el => getComputedStyle(el).cursor), 'grabbing', 'Cursor grabbing durante el arrastre');
    await page.mouse.up();
    assert.equal(await shell.evaluate(el => el.classList.contains('vpi-grabbing')), false, 'Clase vpi-grabbing se retira al soltar');
    const panScroll = await viewport.evaluate(el => ({ left: el.scrollLeft, top: el.scrollTop }));
    assert.ok(panScroll.left > 10 && panScroll.top > 10, `Pan 2D desplaza ambos ejes: ${JSON.stringify(panScroll)}`);

    // Tuerquita activa (adcDesignActive) bloquea pan y doble clic de pantalla completa
    await page.evaluate(() => document.body.classList.add('adcDesignActive'));
    const panBeforeDesign = await viewport.evaluate(el => ({ left: el.scrollLeft, top: el.scrollTop }));
    await page.mouse.move(panStartX, panStartY);
    await page.mouse.down();
    await page.mouse.move(panStartX - 60, panStartY - 20);
    assert.equal(await shell.evaluate(el => el.classList.contains('vpi-grabbing')), false, 'Pan no se activa mientras Tuerquita (adcDesignActive) está activa');
    await page.mouse.up();
    const panAfterDesign = await viewport.evaluate(el => ({ left: el.scrollLeft, top: el.scrollTop }));
    assert.equal(panAfterDesign.left, panBeforeDesign.left, 'Pan horizontal bloqueado mientras Tuerquita (adcDesignActive) está activa');
    await viewport.dispatchEvent('dblclick');
    assert.equal(await shell.evaluate(el => el.classList.contains('vpi-expanded')), false, 'Doble clic bloqueado mientras Tuerquita está activa');
    await page.evaluate(() => document.body.classList.remove('adcDesignActive'));

    // Maximizar y restaurar (botón flotante, botón barra inferior, doble clic, Escape, etiquetas accesibles, ocultamiento suave y sin alterar history)
    const historyLenBefore = await page.evaluate(() => history.length);
    await shell.evaluate(el => { el.requestFullscreen = () => Promise.reject(Error('Fallback de prueba')); });
    const floatBtn = shell.locator('.vpi-floating-fullscreen');
    const bottomFullBtn = shell.locator('[data-vpi-action="fullscreen"]');
    assert.equal(await floatBtn.getAttribute('aria-pressed'), 'false');
    await floatBtn.click();
    assert.equal(await shell.evaluate(el => el.classList.contains('vpi-expanded')), true);
    assert.equal(await floatBtn.getAttribute('aria-pressed'), 'true');
    assert.match(await floatBtn.getAttribute('aria-label'), /Restaurar/i);
    await page.keyboard.press('Escape');
    assert.equal(await shell.evaluate(el => el.classList.contains('vpi-expanded')), false);
    assert.equal(await floatBtn.getAttribute('aria-pressed'), 'false');
    await bottomFullBtn.click();
    assert.equal(await shell.evaluate(el => el.classList.contains('vpi-expanded')), true, 'Botón de barra inferior activa pantalla completa');
    await bottomFullBtn.click();
    assert.equal(await shell.evaluate(el => el.classList.contains('vpi-expanded')), false, 'Botón de barra inferior restaura');
    await page.mouse.dblclick(panStartX, panStartY);
    await page.waitForTimeout(80);
    assert.equal(await shell.evaluate(el => el.classList.contains('vpi-expanded')), true);
    const expBox = await viewport.boundingBox();
    await page.mouse.dblclick(expBox.x + 24, expBox.y + 24);
    await page.waitForTimeout(80);
    assert.equal(await shell.evaluate(el => el.classList.contains('vpi-expanded')), false);
    assert.equal(await page.evaluate(() => history.length), historyLenBefore, 'Pantalla completa no manipula history/botón Atrás');

    // Ocultamiento suave del botón flotante tras ~2 s de inactividad (cuando el cursor está fuera y sin foco)
    await page.evaluate(() => { document.activeElement?.blur?.(); });
    await page.mouse.move(10, 10);
    await page.waitForTimeout(1900);
    assert.equal(await shell.evaluate(el => el.classList.contains('vpi-controls-visible')), false, 'Controles flotantes se ocultan tras inactividad');

    // Gestos táctiles (CDP): pinza 2 dedos y doble toque en zona libre
    const cdp = await context.newCDPSession(page);
    const vpTouchBox = await viewport.boundingBox();
    const cx = Math.round(vpTouchBox.x + vpTouchBox.width * 0.5);
    const cy = Math.round(vpTouchBox.y + vpTouchBox.height * 0.35);
    const scaleBeforePinch = Number(await slider.inputValue());
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x: cx - 30, y: cy, id: 1 }, { x: cx + 30, y: cy, id: 2 }]
    });
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [{ x: cx - 80, y: cy, id: 1 }, { x: cx + 80, y: cy, id: 2 }]
    });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    const scaleAfterPinch = Number(await slider.inputValue());
    assert.ok(scaleAfterPinch > scaleBeforePinch, `Pinza 2 dedos amplía el zoom (${scaleBeforePinch}% -> ${scaleAfterPinch}%)`);

    // Doble toque táctil en zona libre alterna pantalla completa
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: cx, y: cy, id: 3 }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await page.waitForTimeout(80);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: cx, y: cy, id: 4 }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    assert.equal(await shell.evaluate(el => el.classList.contains('vpi-expanded')), true, 'Doble toque táctil maximiza el visor');
    await page.keyboard.press('Escape');
    assert.equal(await shell.evaluate(el => el.classList.contains('vpi-expanded')), false);

    // Verificar invariancia de localStorage durante operaciones puras del visor
    assert.deepEqual(await page.evaluate(() => ({ ...localStorage })), storageAfterOpen, 'Zoom/pan/resize/fullscreen/gestos no alteran localStorage');

    // Actualización en vivo dentro de DJ-01 con VPI activo y sin conflictos con campos editables
    await page.locator('#djPresentedAt').selectOption({ index: 1 });
    const lugarInput = shell.locator('#djSheet2 [data-dj01-input="dj01-p2-lugar"]');
    await lugarInput.fill('Fontana');
    await lugarInput.focus();
    const scaleWithInputFocus = Number(await slider.inputValue());
    const inputBox = await lugarInput.boundingBox();
    if (inputBox) {
      await page.mouse.move(inputBox.x + inputBox.width / 2, inputBox.y + inputBox.height / 2);
      await page.mouse.wheel(0, -140);
      assert.equal(Number(await slider.inputValue()), scaleWithInputFocus, 'Rueda sobre campo editable enfocado no dispara zoom');
    }
    await page.waitForTimeout(80);
    assert.match(await shell.locator('#djSheet2').textContent(), /Fontana/);

    // Tema oscuro en móvil 390px: tiradores en franja superior sin tapar viewport, sin desborde y adaptación al rotar
    await page.locator('#adcThemeSwitch').click();
    await page.setViewportSize({ width: 390, height: 844 });
    await shell.locator('[data-vpi-action="width"]').click();
    await page.waitForTimeout(150);
    assert.equal(await page.locator('#dj .adc-dj-view-controls').isVisible(), false, 'Barra legacy oculta también en 390px tras interactuar');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'Sin desborde horizontal en 390px oscuro');
    const mobileVpBox = await viewport.boundingBox();
    const mobileLeftHandleBox = await leftHandle.boundingBox();
    const mobileRightHandleBox = await rightHandle.boundingBox();
    assert.ok(
      mobileLeftHandleBox.y + mobileLeftHandleBox.height <= mobileVpBox.y + 4 &&
      mobileRightHandleBox.y + mobileRightHandleBox.height <= mobileVpBox.y + 4,
      'Tiradores en 390px quedan en la franja superior sin tapar el área del documento'
    );
    await page.screenshot({ path: path.join(outputDir, 'dj01-vpi-390.png'), fullPage: false });

    // Rotación móvil 390x844 -> 640x390 -> 844x390 -> 390x844 recalcula el encaje sin desborde
    const scalePortrait = Number(await slider.inputValue());
    await page.setViewportSize({ width: 640, height: 390 });
    await page.evaluate(() => window.dispatchEvent(new Event('orientationchange')));
    await page.waitForTimeout(180);
    const scaleLandscape = Number(await slider.inputValue());
    assert.ok(scaleLandscape > scalePortrait, `Al rotar a móvil horizontal se recalcula el encaje (${scalePortrait}% -> ${scaleLandscape}%)`);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'Sin desborde horizontal tras rotar a 640x390');
    await page.setViewportSize({ width: 844, height: 390 });
    await page.evaluate(() => window.dispatchEvent(new Event('orientationchange')));
    await page.waitForTimeout(120);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'Sin desborde horizontal en 844x390');
    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() => window.dispatchEvent(new Event('orientationchange')));
    await page.waitForTimeout(180);

    // Volver al catálogo MT2 desmonta limpiamente VPI y restaura #djPreview
    await page.locator('#adcThemeSwitch').click();
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.locator('.adc-mt2-document-back').click();
    assert.equal(await page.locator('#adcTramites2').isVisible(), true);
    const mountedParentAfterBack = await page.evaluate(() => document.getElementById('djPreview')?.parentElement?.className || '');
    assert.equal(mountedParentAfterBack, 'dj-preview', '#djPreview regresa a su contenedor original al volver');

    // Equivalencia de impresión PDF respecto a la apertura clásica sin MT2
    await page.locator('#adcMT2Catalog [data-mt2-form="dj01"]').click();
    await page.waitForSelector('[data-vpi-shell][data-vpi-active="true"]');
    await page.evaluate(() => { document.body.classList.add('dj-print-mode'); });
    await page.emulateMedia({ media: 'print' });
    const vpiPrintPdf = await page.pdf({ preferCSSPageSize: true });
    await page.emulateMedia({ media: 'screen' });
    await page.evaluate(() => { document.body.classList.remove('dj-print-mode'); });

    const baselinePage = await context.newPage();
    await baselinePage.route(/^https:\/\//, route => route.abort());
    await baselinePage.route('**/assets/datos/ajustes-pagina.json', route =>
      route.fulfill({ json: require('../assets/js/editor/ajustes-proyecto-datos.js').empty() })
    );
    await baselinePage.goto(url);
    await baselinePage.evaluate(seedDJ01Profile);
    await baselinePage.evaluate(() => {
      tab('dj');
      const opt = document.querySelector('#djPresentedAt option:nth-child(2)')?.value || '';
      if (opt) djSetPresentedAt(opt);
    });
    await baselinePage.locator('#djSheet2 [data-dj01-input="dj01-p2-lugar"]').fill('Fontana');
    await baselinePage.evaluate(() => { document.activeElement?.blur?.(); });
    await baselinePage.evaluate(() => { document.body.classList.add('dj-print-mode'); });
    await baselinePage.emulateMedia({ media: 'print' });
    const classicPrintPdf = await baselinePage.pdf({ preferCSSPageSize: true });
    await baselinePage.close();

    const summaries = [];
    for (const buffer of [vpiPrintPdf, classicPrintPdf]) {
      summaries.push(await page.evaluate(async data => {
        const directory = new URL('assets/vendor/pdfjs/', location.href);
        const pdfjs = await import(directory.href + 'pdf.min.mjs');
        pdfjs.GlobalWorkerOptions.workerSrc = directory.href + 'pdf.worker.min.mjs';
        const doc = await pdfjs.getDocument({ data: Uint8Array.from(data), isEvalSupported: false }).promise;
        const result = [];
        for (let i = 1; i <= doc.numPages; i++) {
          const pdfPage = await doc.getPage(i);
          result.push({
            size: pdfPage.view,
            text: (await pdfPage.getTextContent()).items.map(item => item.str).join(' ')
          });
        }
        await doc.destroy();
        return result;
      }, Array.from(buffer)));
    }
    assert.equal(summaries[0].length, summaries[1].length, 'Misma cantidad de páginas en impresión PDF');
    assert.deepEqual(summaries[0], summaries[1], 'Salida PDF de impresión idéntica al modo clásico');

    assert.deepEqual(errors, []);
    console.log('Capturas DJ01-VPI-MAESTRO:', outputDir);
  } finally {
    await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
});
