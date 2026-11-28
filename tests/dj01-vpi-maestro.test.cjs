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
    page.on('dialog', dialog => dialog.accept());
    await context.route(/^https:\/\//, route => route.abort());
    await context.route('**/assets/datos/ajustes-pagina.json', route =>
      route.fulfill({ json: require('../assets/js/editor/ajustes-proyecto-datos.js').empty() })
    );

    const url = `http://127.0.0.1:${server.address().port}/adc/index.html?adc-preview=1&adc-inicio=1&adc-motor01=incapacidad`;
    await page.goto(url);
    await page.evaluate(seedDJ01Profile);

    // Abrir DJ-01 haciendo clic real en la tarjeta del Catálogo de trámites (MT2)
    await page.locator('#adcTabTramites2').click();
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
    assert.equal(await shell.locator('.vpi-vertical-scroll').isVisible(), true);
    assert.equal(await shell.locator('.vpi-floating-fullscreen').isVisible(), true);
    assert.equal(await shell.locator('#djSheet1').isVisible(), true);
    assert.equal(await shell.locator('#djSheet2').isVisible(), true);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'Sin desborde horizontal en 1440px');

    const storageAfterOpen = await page.evaluate(() => ({ ...localStorage }));

    // Captura 1440px tema claro
    await page.screenshot({ path: path.join(outputDir, 'dj01-vpi-1440.png'), fullPage: false });

    // Tiradores de redimensionamiento horizontal (drag + teclado) y vertical (drag + doble clic reset)
    const widthBeforeResize = (await shell.boundingBox()).width;
    const rightHandle = shell.locator('[data-vpi-resize="right"]');
    const rhBox = await rightHandle.boundingBox();
    await page.mouse.move(rhBox.x + rhBox.width / 2, rhBox.y + rhBox.height / 2);
    await page.mouse.down();
    await page.mouse.move(rhBox.x + rhBox.width / 2 - 120, rhBox.y + rhBox.height / 2);
    await page.mouse.up();
    const widthAfterDrag = (await shell.boundingBox()).width;
    assert.ok(widthAfterDrag < widthBeforeResize - 50, `Tirador derecho encoge el visor (${widthBeforeResize} -> ${widthAfterDrag})`);
    await rightHandle.focus();
    await rightHandle.press('ArrowRight');
    assert.ok((await shell.boundingBox()).width > widthAfterDrag, 'Teclado en tirador amplía el visor');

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

    // Controles de zoom (+, -, slider, rueda, ajustar a pantalla, ajustar al ancho)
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
    assert.ok(Number(await slider.inputValue()) > beforeWheel, 'Rueda sin Ctrl hace zoom');

    // Pan 2D con arrastre real de mouse a 160%
    await slider.evaluate(el => { el.value = '160'; el.dispatchEvent(new Event('input', { bubbles: true })); });
    await page.evaluate(() => { document.activeElement?.blur(); getSelection().removeAllRanges(); });
    await page.mouse.move(vpBox.x + 220, vpBox.y + 160);
    await page.mouse.down();
    await page.mouse.move(vpBox.x + 120, vpBox.y + 80);
    await page.mouse.up();
    const panScroll = await viewport.evaluate(el => ({ left: el.scrollLeft, top: el.scrollTop }));
    assert.ok(panScroll.left > 10 && panScroll.top > 10, `Pan 2D desplaza ambos ejes: ${JSON.stringify(panScroll)}`);

    // Maximizar y restaurar (botón flotante, doble clic y Escape con fallback si requestFullscreen rechaza)
    await shell.evaluate(el => { el.requestFullscreen = () => Promise.reject(Error('Fallback de prueba')); });
    await shell.locator('.vpi-floating-fullscreen').click();
    assert.equal(await shell.evaluate(el => el.classList.contains('vpi-expanded')), true);
    await page.keyboard.press('Escape');
    assert.equal(await shell.evaluate(el => el.classList.contains('vpi-expanded')), false);
    await viewport.dispatchEvent('dblclick');
    assert.equal(await shell.evaluate(el => el.classList.contains('vpi-expanded')), true);
    await viewport.dispatchEvent('dblclick');
    assert.equal(await shell.evaluate(el => el.classList.contains('vpi-expanded')), false);

    // Verificar invariancia de localStorage durante operaciones puras del visor
    assert.deepEqual(await page.evaluate(() => ({ ...localStorage })), storageAfterOpen, 'Zoom/pan/resize/fullscreen no alteran localStorage');

    // Actualización en vivo dentro de DJ-01 con VPI activo
    await page.locator('#djPresentedAt').selectOption({ index: 1 });
    await shell.locator('#djSheet2 [data-dj01-input="dj01-p2-lugar"]').fill('Fontana');
    await page.waitForTimeout(80);
    assert.match(await shell.locator('#djSheet2').textContent(), /Fontana/);

    // Tema oscuro en móvil 390px sin desborde ni barra legacy superpuesta
    await page.locator('#adcThemeSwitch').click();
    await page.setViewportSize({ width: 390, height: 844 });
    await shell.locator('[data-vpi-action="width"]').click();
    await page.waitForTimeout(150);
    assert.equal(await page.locator('#dj .adc-dj-view-controls').isVisible(), false, 'Barra legacy oculta también en 390px tras interactuar');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'Sin desborde horizontal en 390px oscuro');
    await page.screenshot({ path: path.join(outputDir, 'dj01-vpi-390.png'), fullPage: false });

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
