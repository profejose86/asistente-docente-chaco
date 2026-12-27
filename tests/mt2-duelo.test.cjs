const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const zlib = require('node:zlib');
const { chromium } = require(path.join(os.homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));

function extractPdfStreamsText(bytes) {
  const buf = Buffer.from(bytes);
  const raw = buf.toString('latin1');
  const texts = [raw];
  let idx = 0;
  while ((idx = raw.indexOf('stream', idx)) !== -1) {
    let start = idx + 6;
    if (raw[start] === '\r' && raw[start + 1] === '\n') start += 2;
    else if (raw[start] === '\n') start += 1;
    const end = raw.indexOf('endstream', start);
    if (end === -1) break;
    let slice = buf.subarray(start, end);
    while (slice.length && (slice[slice.length - 1] === 0x0a || slice[slice.length - 1] === 0x0d)) {
      slice = slice.subarray(0, slice.length - 1);
    }
    try {
      const inflated = zlib.inflateSync(slice).toString('latin1');
      texts.push(inflated);
      const decodedHex = inflated.replace(/<([0-9A-Fa-f]{2,})>/g, (_, hex) =>
        hex.length % 2 === 0 ? Buffer.from(hex, 'hex').toString('latin1') : ''
      );
      texts.push(decodedHex);
    } catch (_) {}
    idx = end + 9;
  }
  return texts.join('\n');
}

function listZipFileNames(bytes) {
  const buf = Buffer.from(bytes);
  const names = [];
  let offset = 0;
  while (offset + 30 <= buf.length && buf.readUInt32LE(offset) === 0x04034b50) {
    const compSize = buf.readUInt32LE(offset + 18);
    const nameLen = buf.readUInt16LE(offset + 26);
    const extraLen = buf.readUInt16LE(offset + 28);
    const nameStart = offset + 30;
    names.push(buf.subarray(nameStart, nameStart + nameLen).toString('utf8'));
    offset = nameStart + nameLen + extraLen + compSize;
  }
  return names;
}

test('Duelo: variables por situación de revista y recorrido completo de 4 pasos (01 Nota, 02 DL-01, 03 DJ-02, 04 Certificado de Difunción)', { timeout: 180000 }, async () => {
  const server = require('../tools/motor01-preview.cjs').createMotor01Server();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const browser = await chromium.launch({ channel: 'chrome', headless: true });

  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true });
    const page = await context.newPage();
    await page.clock.setFixedTime(new Date('2026-11-02T12:00:00-03:00'));
    page.setDefaultTimeout(20000);
    const errors = [];
    page.on('pageerror', err => errors.push(err.message));
    await context.route(/^https:\/\//, route => route.abort());
    await context.route('**/assets/datos/ajustes-pagina.json', route =>
      route.fulfill({ json: require('../assets/js/editor/ajustes-proyecto-datos.js').empty() })
    );

    const url = `http://127.0.0.1:${server.address().port}/adc/index.html?adc-preview=1&adc-inicio=1&adc-motor01=incapacidad`;
    await page.goto(url);

    await page.evaluate(() => {
      adcSetSharedField('perfilApellidos', 'RODRÍGUEZ');
      adcSetSharedField('perfilNombres', 'MARÍA LAURA');
      adcSetSharedField('dni', '31444555');
      $('sexo').value = 'F';
      $('perfilDomicilio').value = 'Av. Alberdi 450';
      $('perfilLocalidad').value = 'Resistencia';
      inst = [];
      // Institución 1: Situación mixta (Titular + Interino + Suplente)
      addInst({
        name: 'IES San Fernando Rey',
        localidad: 'Resistencia',
        office: '1438',
        level: 'Superior',
        entries: [
          {
            type: 'asignatura',
            subject: 'Didáctica General',
            year: '2',
            division: '1',
            hours: '4',
            revista: 'Titular',
            turno: 'Mañana',
            schedule: [2, 0, 2, 0, 0, 0, 0],
            djIntervals: [0, 2].map(day => ({ day, start: '08:00', end: '09:20' }))
          },
          {
            type: 'asignatura',
            subject: 'Pedagogía',
            year: '1',
            division: '2',
            hours: '3',
            revista: 'Interino',
            turno: 'Tarde',
            schedule: [0, 0, 0, 3, 0, 0, 0],
            djIntervals: [{ day: 3, start: '14:00', end: '16:00' }]
          },
          {
            type: 'asignatura',
            subject: 'Práctica Docente I',
            year: '1',
            division: '1',
            hours: '5',
            revista: 'Suplente',
            turno: 'Noche',
            schedule: [0, 5, 0, 0, 0, 0, 0],
            djIntervals: [{ day: 1, start: '18:30', end: '21:50' }]
          }
        ]
      });
      // Institución 2: Sólo Suplente (para probar parentesco con revisión en Secretaría)
      addInst({
        name: 'EES N.º 45',
        localidad: 'Fontana',
        office: '1510',
        level: 'Secundario',
        entries: [
          {
            type: 'asignatura',
            subject: 'Historia Regional',
            year: '4',
            division: '1',
            hours: '3',
            revista: 'Suplente',
            turno: 'Tarde',
            schedule: [0, 0, 3, 0, 0, 0, 0],
            djIntervals: [{ day: 2, start: '14:30', end: '16:30' }]
          }
        ]
      });
    });

    // Abrir Duelo desde el buscador de Mis trámites
    await page.locator('#adcTabTramites2').click();
    await page.locator('#adcTramitesNavMenu [data-adc-tramites-section=new]').click();
    const searchInput = page.locator('#adcMT2Search');
    await searchInput.fill('certificado de difunción');
    const dueloOption = page.locator('#adcMT2Suggestions').getByRole('option').filter({ hasText: 'Duelo' });
    assert.ok(await dueloOption.count() >= 1, 'El buscador reconoce "difunción" y orienta al motivo Duelo');
    await dueloOption.first().click();

    const dialog = page.locator('#adcTramites2 .mt2-dialog');
    assert.equal(await dialog.isVisible(), true);
    assert.equal(await dialog.locator('.mt2-progress').innerText(), 'Paso 1 de 4');

    // Caso A: Institución sólo Suplente + vínculo con revisión de Secretaría (Hermano)
    const schoolSelect = dialog.locator('#adcMT2DueloSchool');
    const relSelect = dialog.locator('#adcMT2DueloRelation');
    await schoolSelect.selectOption({ label: 'EES N.º 45' });
    await relSelect.selectOption('Hermano');
    await dialog.getByRole('button', { name: 'Continuar', exact: true }).click();
    assert.equal(await dialog.locator('.mt2-progress').innerText(), 'Paso 2 de 4');
    assert.match(await dialog.innerText(), /Vínculo sujeto a confirmación administrativa/);
    assert.match(await dialog.innerText(), /Confirmar con Secretaría/);
    assert.equal(await dialog.getByRole('button', { name: 'Continuar', exact: true }).isDisabled(), false, 'Permite preparar la documentación dejando el código de permiso a confirmar con Secretaría');

    // Volver al Paso 1 y verificar grupo de 2 días (Abuela) en EES N.º 45 (Suplente confirmado: Art. 343-E / Cód. 348)
    await dialog.getByRole('button', { name: 'Volver atrás', exact: true }).click();
    await relSelect.selectOption('Abuela');
    await dialog.getByRole('button', { name: 'Continuar', exact: true }).click();
    assert.match(await dialog.innerText(), /Situación Suplente: 2 días hábiles con goce de haberes/);
    assert.match(await dialog.innerText(), /Ley 647-E · Art\. 343-E \(Código de permiso 348\)/);

    // Volver al Paso 1 y elegir IES San Fernando Rey (Titular + Interino + Suplente) con Madre (8 días)
    await dialog.getByRole('button', { name: 'Volver atrás', exact: true }).click();
    await schoolSelect.selectOption({ label: 'IES San Fernando Rey' });
    await relSelect.selectOption('Madre');
    await dialog.getByRole('button', { name: 'Continuar', exact: true }).click();
    assert.equal(await dialog.locator('.mt2-progress').innerText(), 'Paso 2 de 4');
    const step2Text = await dialog.innerText();
    assert.match(step2Text, /Horas \/ cargos como Titular[\s\S]*8 días laborables · Con goce[\s\S]*Ley 647-E · Art\. 320-F \(Código de permiso 341\)/);
    assert.match(step2Text, /Horas \/ cargos como Interino[\s\S]*8 días laborables · Con goce[\s\S]*Ley 647-E · Art\. 334-E \(Código de permiso 344\)/);
    assert.match(step2Text, /Horas \/ cargos como Suplente[\s\S]*8 días hábiles · Con goce[\s\S]*Ley 647-E · Art\. 343-E \(Código de permiso 347\)/);
    await dialog.getByRole('button', { name: 'Continuar', exact: true }).click();

    // Paso 3: Período de 8 días hábiles/laborables (viernes 06/11/2026 -> martes 17/11/2026 saltando dos fines de semana)
    assert.equal(await dialog.locator('.mt2-progress').innerText(), 'Paso 3 de 4');
    await dialog.locator('#adcMT2DueloFrom').fill('2026-11-06');
    await dialog.locator('#adcMT2DueloFrom').dispatchEvent('change');
    assert.equal(await dialog.locator('#adcMT2DueloUntil').inputValue(), '2026-11-17', 'Calcula automáticamente 8 días hábiles saltando sábados y domingos');
    await dialog.getByRole('button', { name: 'Seguir', exact: true }).click();

    // Paso 4: Resumen resaltado, fecha de presentación automática (miércoles 18/11/2026, próxima obligación en IES) e "Ir a Trámite"
    assert.equal(await dialog.locator('.mt2-progress').innerText(), 'Paso 4 de 4');
    const summaryText = await dialog.locator('.mt2-illness-summary').innerText();
    assert.match(summaryText, /IES San Fernando Rey · Vínculo: Madre/);
    assert.match(summaryText, /Desde 06\/11\/2026 al 17\/11\/2026/);
    assert.equal(await dialog.getByRole('button', { name: 'Ir a Trámite', exact: true }).isVisible(), true);
    await dialog.getByRole('button', { name: 'Aceptar', exact: true }).click();

    // Verificar apertura del Paso 01: Nota Solicitud de Licencia de Duelo
    const noteSection = page.locator('#adcMT2DueloNote');
    await noteSection.waitFor({ state: 'visible' });
    await page.waitForFunction(() => document.querySelector('[data-duelo-note-paper] canvas')?.width > 0);

    // Verificar numeración y leyendas exactas de los 4 pasos y encabezado dorado en el panel lateral
    const headStyles = await page.locator('#dueloNoteTra01Mount > aside > div.mt2-tra01-head').evaluate(el => {
      const cs = getComputedStyle(el);
      const h3Color = getComputedStyle(el.querySelector('h3')).color;
      return {
        color: cs.color,
        bg: cs.backgroundColor,
        padding: cs.padding,
        radius: cs.borderRadius,
        h3Color
      };
    });
    assert.deepEqual(headStyles, {
      color: 'rgb(255, 255, 255)',
      bg: 'rgb(128, 91, 18)',
      padding: '8px 10px',
      radius: '8px',
      h3Color: 'rgb(255, 255, 255)'
    });
    const stepLabels = await page.locator('#dueloNoteTra01Mount .mt2-tra01-step-copy > strong').allInnerTexts();
    assert.deepEqual(stepLabels, [
      '01 - Nota Solicitud de Licencia de Duelo',
      '02 - DL-01 Solicitud de Licencia',
      '03 - DJ-02 Licencias Anteriores',
      '04 - Copia de "Certificado de Difunción"'
    ]);

    // Verificar apariencia, dimensiones (11.59 cm / 0.5 cm / 24.26 cm) y botón "Guardar y Volver a Mis Trámites Comenzados"
    await page.setViewportSize({ width: 1520, height: 1000 });
    const layoutMetrics = await page.evaluate(() => {
      window.dispatchEvent(new Event('resize'));
      const side = document.getElementById('dueloNoteTra01Mount').getBoundingClientRect();
      const main = document.querySelector('#adcMT2DueloNote > .mt2-duelo-note-main').getBoundingClientRect();
      const saveBtn = document.getElementById('adcStepSaveExit').getBoundingClientRect();
      const pxPerCm = 96 / 2.54;
      return {
        sideCm: side.width / pxPerCm,
        gapCm: (main.left - side.right) / pxPerCm,
        mainCm: main.width / pxPerCm,
        topDiffPx: Math.abs(side.top - main.top),
        saveRightDiffPx: Math.abs(saveBtn.right - main.right),
        saveAboveMain: saveBtn.bottom <= main.top + 4,
        saveText: document.getElementById('adcStepSaveExit').textContent.trim(),
        noOverflow: document.documentElement.scrollWidth <= window.innerWidth
      };
    });
    await page.setViewportSize({ width: 1440, height: 1000 });
    assert.equal(layoutMetrics.noOverflow, true);
    assert.ok(Math.abs(layoutMetrics.sideCm - 11.59) < 0.25, `Ancho lateral esperado ~11.59cm, obtenido ${layoutMetrics.sideCm.toFixed(2)}cm`);
    assert.ok(Math.abs(layoutMetrics.gapCm - 0.5) < 0.2, `Separación esperada ~0.5cm, obtenida ${layoutMetrics.gapCm.toFixed(2)}cm`);
    assert.ok(Math.abs(layoutMetrics.mainCm - 24.26) < 0.35, `Ancho principal esperado ~24.26cm, obtenido ${layoutMetrics.mainCm.toFixed(2)}cm`);
    assert.ok(layoutMetrics.topDiffPx <= 2, `Alineación superior esperada <=2px, obtenida ${layoutMetrics.topDiffPx}px`);
    assert.ok(layoutMetrics.saveRightDiffPx <= 4, `Botón Guardar alineado al margen derecho (${layoutMetrics.saveRightDiffPx}px)`);
    assert.equal(layoutMetrics.saveAboveMain, true);
    assert.equal(layoutMetrics.saveText, 'Guardar y Volver a Mis Trámites Comenzados');

    // Verificar texto sugerido de la nota con las 3 situaciones de revista, sin "Aclaración:" y alineaciones predeterminadas
    const initialNoteText = await page.locator('[data-duelo-note-textarea]').inputValue();
    assert.match(initialNoteText, /fallecimiento de familiar \(madre\)/i);
    assert.match(initialNoteText, /Titular \(Didáctica General[\s\S]*\), Interino \(Pedagogía[\s\S]*\) y Suplente \(Práctica Docente I[\s\S]*\)/);
    assert.match(initialNoteText, /Art\. 320 inc\. f\), Art\. 334 inc\. e\) y Art\. 343 inc\. e\)/);
    assert.match(initialNoteText, /Certificado de Defunción/);
    assert.doesNotMatch(initialNoteText, /Aclaraci[oó]n\s*:/i, 'Elimina la palabra "Aclaración:" del pie de firma');
    assert.match(initialNoteText, /Firma:\s*_+\nRODRÍGUEZ, MARÍA LAURA\nDNI N\.º: 31\.444\.555/);

    const defaultAligns = await page.evaluate(() => {
      const paras = [...document.querySelectorAll('#adcMT2DueloNote [data-duelo-note-rich] p')]
        .filter(p => p.textContent.trim().length > 0)
        .map(p => [p.textContent.trim().slice(0, 22), p.dataset.align]);
      return paras;
    });
    assert.deepEqual(defaultAligns, [
      ['RESISTENCIA, 18 de nov', 'right'],
      ['Al/A la Sr./Sra. Recto', 'left'],
      ['IES San Fernando Rey', 'left'],
      ['S / D', 'left'],
      ['Ref.: Solicitud de per', 'justify'],
      ['Tengo el agrado de dir', 'justify'],
      ['A tal efecto, acompaño', 'justify'],
      ['Sin otro particular, s', 'justify'],
      ['Firma: _______________', 'right'],
      ['RODRÍGUEZ, MARÍA LAURA', 'right'],
      ['DNI N.º: 31.444.555', 'right']
    ]);

    await page.locator('[data-duelo-note-editor] .adc-obligation-toggle').click();

    // Verificar los 3 botones de alineación en la esquina superior derecha sobre el editor
    const alignBtns = page.locator('[data-duelo-note-editor] [data-duelo-align]');
    assert.equal(await alignBtns.count(), 3);
    const toolbarMetrics = await page.evaluate(() => {
      const group = document.querySelector('#adcMT2DueloNote .mt2-duelo-note-align-group').getBoundingClientRect();
      const rich = document.querySelector('#adcMT2DueloNote [data-duelo-note-rich]').getBoundingClientRect();
      const modes = [...document.querySelectorAll('#adcMT2DueloNote [data-duelo-align]')].map(b => b.dataset.dueloAlign);
      return {
        modes,
        aboveRich: group.bottom <= rich.top + 8,
        rightAlignedDiff: Math.abs(group.right - rich.right)
      };
    });
    assert.deepEqual(toolbarMetrics.modes, ['left', 'justify', 'right']);
    assert.equal(toolbarMetrics.aboveRich, true, 'La barra de alineación está arriba del cuadro de edición');
    assert.ok(toolbarMetrics.rightAlignedDiff <= 4, `Los 3 botones están en la esquina superior derecha (diff=${toolbarMetrics.rightAlignedDiff}px)`);

    // Seleccionar parte del 1.º párrafo (fecha y lugar) y alinearlo a la derecha independientemente
    await page.evaluate(() => {
      const firstP = document.querySelector('#adcMT2DueloNote [data-duelo-note-rich] p');
      const textNode = firstP.firstChild;
      const range = document.createRange();
      range.setStart(textNode, 0);
      range.setEnd(textNode, Math.min(8, textNode.nodeValue.length));
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
    });
    await page.locator('[data-duelo-align="right"]').click();

    // Seleccionar parte del párrafo principal ("Tengo el agrado...") y justificarlo independientemente
    const bodyIdx = await page.evaluate(() => {
      const paras = [...document.querySelectorAll('#adcMT2DueloNote [data-duelo-note-rich] p')];
      const idx = paras.findIndex(p => /Tengo el agrado/i.test(p.textContent));
      const textNode = paras[idx].firstChild;
      const range = document.createRange();
      range.setStart(textNode, 6);
      range.setEnd(textNode, 24);
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
      return idx;
    });
    assert.ok(bodyIdx > 0);
    await page.locator('[data-duelo-align="justify"]').click();

    // Verificar que cada párrafo mantiene su propia alineación independiente en el editor
    const paragraphAlignments = await page.evaluate(idx => {
      const paras = [...document.querySelectorAll('#adcMT2DueloNote [data-duelo-note-rich] p')];
      return {
        firstAttr: paras[0].dataset.align,
        firstCss: getComputedStyle(paras[0]).textAlign,
        secondAttr: paras[2].dataset.align,
        secondCss: getComputedStyle(paras[2]).textAlign,
        bodyAttr: paras[idx].dataset.align,
        bodyCss: getComputedStyle(paras[idx]).textAlign
      };
    }, bodyIdx);
    assert.deepEqual(paragraphAlignments, {
      firstAttr: 'right',
      firstCss: 'right',
      secondAttr: 'left',
      secondCss: 'left',
      bodyAttr: 'justify',
      bodyCss: 'justify'
    });

    // Agregar una línea final desde el editor enriquecido y alinearla a la izquierda
    await page.evaluate(() => {
      const rich = document.querySelector('#adcMT2DueloNote [data-duelo-note-rich]');
      const p = document.createElement('p');
      p.dataset.align = 'left';
      p.textContent = 'Observación adicional: presento copia autenticada en Secretaría.';
      rich.append(p);
      rich.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await page.locator('[data-duelo-note-editor] .adc-obligation-primary').click();
    await page.waitForFunction(() => document.querySelector('[data-duelo-note-editor]')?.dataset.adcObligationCollapsed === 'true');

    // Verificar que el PDF de la nota refleja coordenadas X distintas (derecha > izquierda y palabras justificadas)
    const noteBytes = await page.evaluate(async () => Array.from(await adcDueloNote.buildPdf()));
    const noteStream = extractPdfStreamsText(noteBytes);
    const tmMatches = [...noteStream.matchAll(/1\s+0\s+0\s+1\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+Tm/g)];
    const xPositions = tmMatches.map(m => Number(m[1]));
    const yValues = [...new Set(tmMatches.map(m => Number(m[2]).toFixed(2)))].map(Number);
    const consecutiveLineDiffs = [];
    for (let i = 1; i < yValues.length; i++) consecutiveLineDiffs.push(Math.abs(yValues[i - 1] - yValues[i]));
    assert.ok(xPositions.some(x => Math.abs(x - 62) < 1), 'Incluye párrafos alineados al margen izquierdo (x=62)');
    assert.ok(xPositions.some(x => x > 220), 'Incluye párrafos alineados a la derecha / palabras distribuidas por justificación');
    assert.ok(consecutiveLineDiffs.some(dy => Math.abs(dy - 18) < 0.1), 'Aplica interlineado 1,5 (18 pt sobre fuente de 12 pt) en el PDF');

    // Avanzar al Paso 02 (DL-01 Solicitud de Licencia) con "Continuar al Siguiente Paso ›"
    await page.locator('[data-duelo-note-next]').click();
    await page.waitForFunction(() =>
      !document.getElementById('adcMT2DL01Workspace')?.hidden &&
      document.body.dataset.adcMt2Dl01Ready === 'true' &&
      document.querySelector('#adcMT2DL01Pages canvas')?.width > 0
    );
    assert.equal(await page.locator('#adcMT2DL01Title').innerText(), 'Duelo (Formulario DL-01)');
    assert.match(await page.locator('#adcMT2DL01Workspace .adc-long-source').innerText(), /Arts\. 320-F \(Tit\.\) \/ 334-E \(Int\.\) \/ 343-E \(Sup\.\)/);

    // Verificar contenido del PDF generado de DL-01 (códigos 341/320-F, 344/334-E, 347/343-E y descripción Duelo)
    const dl01Bytes = await page.evaluate(async () => Array.from(await adcMT2Documents.buildTra01DL01Pdf()));
    const dl01PdfText = extractPdfStreamsText(dl01Bytes);
    for (const expectedToken of ['341', '320-F', '344', '334-E', '347', '343-E', 'Duelo']) {
      assert.ok(dl01PdfText.includes(expectedToken), `El PDF de DL-01 incluye "${expectedToken}"`);
    }

    // Avanzar al Paso 03 (DJ-02 Licencias Anteriores) con "Continuar al Siguiente Paso ›"
    await page.locator('#adcMT2DL01Workspace [data-dl01-next-step]').click();
    await page.waitForFunction(() => !document.getElementById('dj02')?.classList.contains('hide'));
    assert.equal(await page.locator('#dj02').getAttribute('data-doc-tra01'), 'true');
    assert.equal(await page.locator('#dj02Presentada').inputValue(), 'IES San Fernando Rey');
    assert.equal(await page.locator('#adcDJ02FromSelector').isVisible(), false);
    const dj02NextBtn = page.locator('#dj02 [data-dj02-next-step]');
    assert.equal(await dj02NextBtn.isVisible(), true, 'DJ-02 muestra el botón "Continuar al Siguiente Paso ›"');

    // Avanzar al Paso 04 (Copia de "Certificado de Difunción") desde DJ-02
    await dj02NextBtn.click();
    const refDialog = page.locator('dialog.mt2-tra01-ref-dialog');
    await refDialog.waitFor({ state: 'visible' });
    assert.match(await refDialog.innerText(), /Copia de "Certificado de Difunción"/);
    assert.match(await refDialog.innerText(), /Registro Civil/);
    await refDialog.locator('[data-tra01-ref-close]').first().click();

    // Completar las tildes de los 4 pasos y verificar progreso al 100 %
    const checks = page.locator('#dj02Tra01Mount [data-tra01-step-toggle]');
    const checkCount = await checks.count();
    assert.equal(checkCount, 4);
    for (let i = 0; i < checkCount; i++) {
      if ((await checks.nth(i).getAttribute('aria-checked')) !== 'true') {
        await checks.nth(i).click();
      }
    }
    assert.equal(await page.locator('#dj02Tra01Mount [data-tra01-percent]').innerText(), '100 %');

    // Probar modal "Descargar/imprimir todo" y descarga de ZIP con los 3 PDFs del trámite Duelo
    await page.locator('#dj02Tra01Mount [data-tra01-download-all]').click();
    const bundleDialog = page.locator('dialog.mt2-tra01-bundle-dialog');
    await bundleDialog.waitFor({ state: 'visible' });
    const bundleText = await bundleDialog.innerText();
    assert.match(bundleText, /Nota Solicitud de Licencia de Duelo/);
    assert.match(bundleText, /DL-01 Solicitud de Licencia/);
    assert.match(bundleText, /DJ-02 Licencias Anteriores/);

    const [download] = await Promise.all([
      page.waitForEvent('download'),
      bundleDialog.locator('[data-bundle-zip]').click()
    ]);
    const zipPath = await download.path();
    const zipFiles = listZipFileNames(fs.readFileSync(zipPath));
    assert.deepEqual(zipFiles, [
      'Nota-solicitud-licencia-duelo.pdf',
      'DL-01_IES-San-Fernando-Rey.pdf',
      'DJ-02_declaracion-jurada-licencias.pdf'
    ]);
    await bundleDialog.locator('.mt2-tra01-bundle-close').click();

    // Probar "Guardar y Volver a Mis Trámites Comenzados" y reanudación intacta
    await page.locator('#adcStepSaveExit').click();
    const guidedTable = page.locator('#adcTramites2 .mt2-guided-table');
    await guidedTable.waitFor({ state: 'visible' });
    const dueloRow = guidedTable.locator('tbody tr').filter({ hasText: 'Duelo' }).first();
    assert.equal(await dueloRow.count(), 1);
    assert.match(await dueloRow.innerText(), /Documentación preparada/);
    await dueloRow.getByRole('button', { name: 'Continuar', exact: true }).click();

    await page.waitForFunction(() => !document.getElementById('dj02')?.classList.contains('hide') || !document.getElementById('adcMT2DueloNote')?.hidden);
    await page.locator('[data-tra01-step-open="nota-duelo"]:visible').click();
    await page.locator('#adcMT2DueloNote').waitFor({ state: 'visible' });
    assert.match(await page.locator('[data-duelo-note-textarea]').inputValue(), /Observación adicional: presento copia autenticada en Secretaría\./);
    const resumedAligns = await page.evaluate(idx => {
      const paras = [...document.querySelectorAll('#adcMT2DueloNote [data-duelo-note-rich] p')];
      return [paras[0]?.dataset.align, paras[2]?.dataset.align, paras[idx]?.dataset.align];
    }, bodyIdx);
    assert.deepEqual(resumedAligns, ['right', 'left', 'justify'], 'Conserva la alineación independiente de cada párrafo al reanudar');

    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
});
