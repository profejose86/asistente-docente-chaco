const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const zlib = require('node:zlib');
const { chromium } = require(path.join(os.homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));

test('TRA-01 Descargar/Imprimir Todo: leyenda al final de todos los recorridos, barras verde/naranja, iconos a la derecha y Bajar todo como ZIP', { timeout: 150000 }, async () => {
  const server = require('../tools/motor01-preview.cjs').createMotor01Server();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const browser = await chromium.launch({ channel: 'chrome', headless: true });

  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true });
    const page = await context.newPage();
    await page.clock.setFixedTime(new Date('2026-12-10T12:00:00-03:00'));
    const errors = [];
    page.on('pageerror', err => errors.push(err.message));
    await context.route(/^https:\/\//, route => route.abort());

    await page.goto(`http://127.0.0.1:${server.address().port}/adc/index.html?adc-preview=1&adc-inicio=1`);
    await page.evaluate(() => {
      adcSetSharedField('perfilApellidos', 'GÓMEZ');
      adcSetSharedField('perfilNombres', 'CARLOS');
      adcSetSharedField('dni', '30111222');
      $('sexo').value = 'M';
      $('perfilDomicilio').value = 'Av. 9 de Julio 450';
      $('perfilLocalidad').value = 'Resistencia';
      $('perfilTitulo').value = 'Profesor en Historia';
      $('perfilOtorgado').value = 'IES San Fernando Rey';
      $('perfilRegistro').value = '12345';
      $('perfilClase').value = '1988';
      $('perfilAntiguedadVista').value = '10';
      inst = [];
      addInst({
        name: 'IES San Fernando Rey',
        office: '1438',
        level: 'Superior',
        locality: 'Resistencia',
        entries: [{
          djUid: 'hist-1',
          type: 'asignatura',
          subject: 'Historia Argentina',
          year: '2',
          division: '1',
          revista: 'Titular',
          turno: 'Mañana',
          schedule: [3, 3, 3, 3, 0, 0, 0],
          djIntervals: [0, 1, 2, 3].map(day => ({ day, start: '08:00', end: '10:00' }))
        }]
      });
    });

    // 1. Iniciar recorrido Exámenes (Nota, DL-01, OL-01, DJ-02 + Constancia externa)
    await page.evaluate(() => {
      const schoolId = String(inst[0].id);
      const m = adcTra01Panel.startManagement({
        id: 'bundle-exam-1',
        reason: 'Exámenes',
        institutionId: schoolId,
        institutionName: inst[0].name,
        activeStep: 'nota-examen',
        posts: { [`${schoolId}:hist-1`]: { included: true, schoolId, uid: 'hist-1', revista: 'Titular', turno: 'Mañana' } },
        dl01: { institutionId: schoolId, desde: '2026-12-14', hasta: '2026-12-15', presentacion: '2026-12-16' }
      });
      adcExamNote.open({ management: m });
    });
    await page.waitForSelector('#adcMT2ExamNote:not([hidden])');

    // Verificar que «Descargar/Imprimir Todo» está al final del panel «Mi trámite paso a paso» debajo de la lista
    const examPanel = page.locator('#examNoteTra01Mount [data-tra01-panel]');
    const launchBtn = examPanel.locator('[data-tra01-download-all]');
    assert.equal(await launchBtn.isVisible(), true);
    assert.equal(await launchBtn.innerText(), 'Descargar/Imprimir Todo');
    const listBox = await examPanel.locator('[data-tra01-list]').boundingBox();
    const launchBox = await launchBtn.boundingBox();
    assert.ok(launchBox.y >= listBox.y + listBox.height - 1, 'La leyenda aparece al final de la lista del paso a paso');

    // Marcar Nota y DL-01 como preparados; dejar OL-01 y DJ-02 sin marcar (en preparación)
    await examPanel.locator('[data-tra01-step-toggle="nota-examen"]').click();
    await examPanel.locator('[data-tra01-step-toggle="dl01"]').click();

    // Abrir popup «Descargar/Imprimir Todo»
    await launchBtn.click();
    const modal = page.locator('dialog.mt2-tra01-bundle-dialog');
    await modal.waitFor({ state: 'visible' });

    const rows = modal.locator('.mt2-tra01-bundle-row');
    assert.equal(await rows.count(), 4, 'Incluye los 4 archivos descargables de Exámenes (Nota, DL-01, OL-01, DJ-02)');

    // Verificar barras verdes en los listos y «En preparación» con barra anaranjada en los pendientes
    for (const [idx, expectedReady, expectedText] of [[0, 'true', 'Listo'], [1, 'true', 'Listo'], [2, 'false', 'En preparación'], [3, 'false', 'En preparación']]) {
      const row = rows.nth(idx);
      assert.equal(await row.getAttribute('data-bundle-ready'), expectedReady);
      assert.equal(await row.locator('[data-bundle-state-label]').innerText(), expectedText);
      const barFillColor = await row.locator('.mt2-tra01-bundle-bar-fill').evaluate(el => getComputedStyle(el).backgroundImage);
      if (expectedReady === 'true') {
        assert.match(barFillColor, /rgb\(40,\s*196,\s*76\)|#28c44c/i, 'Barra verde para archivo listo');
      } else {
        assert.match(barFillColor, /rgb\(245,\s*158,\s*11\)|#f59e0b/i, 'Barra anaranjada para archivo en preparación');
      }
      // Verificar iconos de descargar e imprimir alineados al final sobre el margen derecho
      const rBox = await row.boundingBox();
      const aBox = await row.locator('.mt2-tra01-bundle-actions').boundingBox();
      assert.ok(aBox.x > rBox.x + rBox.width / 2, 'Íconos sobre el lateral derecho');
      assert.ok((rBox.x + rBox.width) - (aBox.x + aBox.width) <= 14, `Íconos bien sobre el margen derecho (${JSON.stringify({ rBox, aBox })})`);
      assert.equal(await row.locator('[data-bundle-action="download"]').isVisible(), true);
      assert.equal(await row.locator('[data-bundle-action="print"]').isVisible(), true);
    }

    // Verificar botón inferior «Bajar todo como ZIP» debajo de toda la lista
    const zipBtn = modal.locator('[data-bundle-zip]');
    assert.equal(await zipBtn.innerText(), 'Bajar todo como ZIP');
    const lastRowBox = await rows.last().boundingBox();
    const zipBox = await zipBtn.boundingBox();
    assert.ok(zipBox.y >= lastRowBox.y + lastRowBox.height - 1, 'Bajar todo como ZIP queda abajo del todo');

    // Capturas visual en 1440px y 390px (claro y oscuro) sin desborde horizontal
    fs.mkdirSync('output/bundle-popup', { recursive: true });
    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: 920 });
      for (const theme of ['light', 'dark']) {
        await page.evaluate(t => { document.documentElement.dataset.theme = t; }, theme);
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, `Sin desborde ${width}/${theme}`);
        const rBox = await rows.first().boundingBox();
        const aBox = await rows.first().locator('.mt2-tra01-bundle-actions').boundingBox();
        assert.ok(aBox.x + aBox.width <= rBox.x + rBox.width + 1);
        await page.screenshot({ path: `output/bundle-popup/examenes-${width}-${theme}.png` });
      }
    }
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.evaluate(() => { document.documentElement.dataset.theme = 'light'; });

    const saveDownload = async dl => {
      const file = path.join(os.tmpdir(), `adc-bundle-${Date.now()}-${dl.suggestedFilename()}`);
      await dl.saveAs(file);
      return { name: dl.suggestedFilename(), bytes: fs.readFileSync(file) };
    };

    // Descarga individual de DJ-02 y DL-01 desde los íconos derechos
    let [dl] = await Promise.all([
      page.waitForEvent('download'),
      modal.locator('[data-bundle-for="dj02"][data-bundle-action="download"]').click()
    ]);
    let saved = await saveDownload(dl);
    assert.equal(saved.name, 'DJ-02_declaracion-jurada-licencias.pdf');
    assert.equal(saved.bytes.subarray(0, 4).toString(), '%PDF');

    // Imprimir individual de DL-01 solicita diálogo de impresión en marco oculto
    await modal.locator('[data-bundle-for="dl01"][data-bundle-action="print"]').click();
    await page.waitForFunction(() => /Diálogo de impresión solicitado/.test(document.querySelector('[data-bundle-item="dl01"] .mt2-tra01-bundle-row-status')?.textContent || ''));

    // «Bajar todo como ZIP» empaqueta Nota, DL-01, OL-01 y DJ-02 con CRC válido y restaura la vista de la Nota
    [dl] = await Promise.all([
      page.waitForEvent('download', { timeout: 60000 }),
      zipBtn.click()
    ]);
    saved = await saveDownload(dl);
    assert.match(saved.name, /^Examenes_\d{4}-\d{2}-\d{2}\.zip$/);

    const zip = saved.bytes;
    const view = new DataView(zip.buffer, zip.byteOffset, zip.byteLength);
    assert.equal(view.getUint32(zip.length - 22, true), 0x06054b50, 'Directorio final ZIP válido');
    const total = view.getUint16(zip.length - 22 + 10, true);
    let pos = view.getUint32(zip.length - 22 + 16, true);
    const entries = {};
    for (let i = 0; i < total; i++) {
      assert.equal(view.getUint32(pos, true), 0x02014b50);
      const crc = view.getUint32(pos + 16, true);
      const size = view.getUint32(pos + 24, true);
      const nameLen = view.getUint16(pos + 28, true);
      const extra = view.getUint16(pos + 30, true);
      const comment = view.getUint16(pos + 32, true);
      const local = view.getUint32(pos + 42, true);
      const name = zip.subarray(pos + 46, pos + 46 + nameLen).toString();
      const dataStart = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true);
      const data = zip.subarray(dataStart, dataStart + size);
      assert.equal(zlib.crc32(data), crc, `CRC válido para ${name}`);
      assert.equal(data.subarray(0, 4).toString(), '%PDF', `${name} es un PDF válido`);
      entries[name] = size;
      pos += 46 + nameLen + extra + comment;
    }
    assert.equal(total, 4, `Los 4 PDF de Exámenes incluidos en el ZIP (${Object.keys(entries).join(', ')})`);
    assert.equal(await modal.isVisible(), true, 'El popup se mantiene abierto tras generar el ZIP');
    await modal.getByRole('button', { name: 'Cerrar ventana' }).click();
    assert.equal(await page.locator('#adcMT2ExamNote').isVisible(), true, 'La vista activa de la Nota se conserva');

    // 2. Verificar presencia de «Descargar/Imprimir Todo» también en Enfermedad común, Justificada y Largo tratamiento
    await page.evaluate(() => adcMT2Documents.openIllness({ institutionId: inst[0].id, from: '2026-12-14', until: '2026-12-15', presentation: '2026-12-16' }));
    await page.waitForFunction(() => document.body.dataset.adcMt2Dl01Ready === 'true');
    assert.equal(await page.locator('#adcMT2DL01Region [data-tra01-download-all]').innerText(), 'Descargar/Imprimir Todo');

    await page.evaluate(() => {
      const createdAt = '2026-12-01T10:00:00.000Z';
      adcUserStorage.setItem('adc_tra01_largo_v1', JSON.stringify({
        version: 1,
        current: 'long-bundle',
        items: [{ id: 'long-bundle', kind: 'first', institutionId: String(inst[0].id), dl01: { institutionId: String(inst[0].id), desde: '2026-12-01', hasta: '2026-12-30' }, createdAt, updatedAt: createdAt, tasks: {}, posts: {}, activeStep: 'dl01' }]
      }));
      adcTra01Panel.resumeManagement('long-bundle', 'long');
    });
    await page.locator('#adcLongTreatmentSide [data-tra01-download-all]').waitFor({ state: 'visible' });
    assert.equal(await page.locator('#adcLongTreatmentSide [data-tra01-download-all]').innerText(), 'Descargar/Imprimir Todo');
    await page.locator('#adcLongTreatmentSide [data-tra01-download-all]').click();
    await modal.waitFor({ state: 'visible' });
    assert.equal(await modal.locator('.mt2-tra01-bundle-row').count(), 4, 'Largo tratamiento muestra DL-01, OL-01, DJ-01 y Nota');
    assert.equal(await modal.locator('[data-bundle-zip]').innerText(), 'Bajar todo como ZIP');
    await modal.getByRole('button', { name: 'Cerrar ventana' }).click();

    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
    server.close();
  }
});
