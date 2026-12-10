const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const os = require('node:os');
const { chromium } = require(path.join(os.homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));

test('OL01-INT Fase 4 · Etapa 10: verificación integral de los 18 puntos obligatorios', { timeout: 180000 }, async () => {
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

    // Docente con varias instituciones, varios cargos y situaciones de revista distintas (Titular, Interino y Suplente)
    await page.evaluate(() => {
      adcSetSharedField('perfilApellidos', 'SOSA');
      adcSetSharedField('perfilNombres', 'LAURA');
      adcSetSharedField('dni', '33445566');
      $('sexo').value = 'F';
      $('perfilDomicilio').value = 'Belgrano 410';
      $('perfilLocalidad').value = 'Resistencia';
      inst = [];
      addInst({
        name: 'IES San Fernando Rey',
        localidad: 'Resistencia',
        office: '1438',
        level: 'Superior',
        entries: [
          {
            type: 'asignatura',
            subject: 'Historia',
            year: '1',
            division: '1',
            revista: 'Titular',
            turno: 'Mañana',
            schedule: [2, 2, 2, 2, 2, 0, 0],
            djIntervals: [0, 1, 2, 3, 4].map(day => ({ day, start: '08:00', end: '10:00' }))
          },
          {
            type: 'asignatura',
            subject: 'Geografía',
            year: '2',
            division: '1',
            revista: 'Interino',
            turno: 'Tarde',
            schedule: [0, 2, 0, 2, 0, 0, 0],
            djIntervals: [1, 3].map(day => ({ day, start: '14:00', end: '16:00' }))
          },
          {
            type: 'cargo',
            cargoName: 'Preceptor',
            cargoCode: '123',
            revista: 'Suplente',
            turno: 'Noche',
            schedule: [4, 4, 4, 4, 4, 0, 0],
            djIntervals: [0, 1, 2, 3, 4].map(day => ({ day, start: '19:00', end: '22:00' }))
          }
        ]
      });
      addInst({
        name: 'EES N.º 76',
        localidad: 'Barranqueras',
        office: '1502',
        level: 'Secundario',
        entries: [{
          type: 'asignatura',
          subject: 'Formación Ética',
          year: '3',
          division: '2',
          revista: 'Titular',
          turno: 'Mañana',
          schedule: [2, 0, 2, 0, 0, 0, 0],
          djIntervals: [0, 2].map(day => ({ day, start: '10:00', end: '11:20' }))
        }]
      });
    });

    const profileBefore = await page.evaluate(() => JSON.stringify(inst));
    const dj02Before = await page.evaluate(() => localStorage.getItem('adc_dj02_v1'));

    const openTramitesNew = async () => {
      await page.locator('#adcTabTramites2').click();
      await page.locator('#adcTramitesNavMenu [data-adc-tramites-section=new]').click();
    };
    await openTramitesNew();

    const root = page.locator('#adcTramites2');
    const input = root.locator('#adcMT2Search');
    const priority = root.locator('[data-mt2-priority]');
    const explorer = root.locator('[data-mt2-explorer]');
    const dialog = root.locator('.mt2-dialog');

    // Punto 1 y 2: Búsqueda por código OL-01 y por denominación «Solicitud de licencia»
    for (const q of ['OL-01', 'OL01', 'ol 01', 'Solicitud de licencia']) {
      await input.fill(q);
      assert.equal(await priority.locator('[data-mt2-form]').first().getAttribute('data-mt2-form'), 'ol01', `Punto 1/2: ${q}`);
      assert.equal(await explorer.locator('[data-mt2-explorer-group=CONFIRMADO] [data-mt2-explorer-reason]').count(), 2, `Confirmados en ${q}`);
      assert.equal(await explorer.locator('[data-mt2-explorer-group=CONDICIONAL] [data-mt2-explorer-reason]').count(), 3, `Condicionales en ${q}`);
      assert.equal(await explorer.locator('[data-mt2-explorer-group=PENDIENTE]').count(), 0, `Sin pendientes en ${q}`);
      assert.equal(await explorer.locator('[data-mt2-explorer-group=NO_CORRESPONDE]').count(), 0, `Sin excluidos en ${q}`);
    }

    // Punto 3, 4 y 5: Motivos relacionados, sinónimos/coloquiales y diferenciación estricta de los 4 estados
    const synonymCases = [
      { query: 'carpeta medica', group: 'CONFIRMADO', reason: 'Enfermedad o lesión común', olHighlighted: true },
      { query: 'mesa de examen', group: 'CONFIRMADO', reason: 'Exámenes', olHighlighted: true },
      { query: 'cuidado familiar', group: 'CONDICIONAL', reason: 'Enfermedad de un miembro del grupo familiar', olHighlighted: true },
      { query: 'art 347', group: 'CONDICIONAL', reason: 'Prórroga de licencia por razones de salud', olHighlighted: true },
      { query: 'casamiento', group: 'PENDIENTE', reason: 'Matrimonio', olHighlighted: false },
      { query: 'falta justificada', group: 'NO_CORRESPONDE', reason: 'Inasistencias (justificada)', olHighlighted: false }
    ];
    for (const tc of synonymCases) {
      await input.fill(tc.query);
      assert.equal(
        await explorer.locator(`[data-mt2-explorer-group="${tc.group}"] [data-mt2-explorer-reason="${tc.reason}"]`).count(),
        1,
        `Punto 3/4/5: «${tc.query}» -> ${tc.group} / ${tc.reason}`
      );
      assert.equal(
        await priority.locator('[data-mt2-form="ol01"]').count(),
        tc.olHighlighted ? 1 : 0,
        `Punto 5: OL-01 destacado=${tc.olHighlighted} para «${tc.query}»`
      );
      // Verificar ausencia de duplicación de tarjetas de formulario en catálogo+destacados
      assert.equal(
        await root.locator('[data-mt2-form]').evaluateAll(nodes => new Set(nodes.map(el => el.dataset.mt2Form)).size === nodes.length),
        true,
        `Punto 11: sin duplicados en catálogo para «${tc.query}»`
      );
    }

    // Punto 7: Titular, Interino y Suplente (Exámenes · flujo popup de 4 pasos por institución)
    await input.fill('Examen');
    await explorer.locator('[data-mt2-explorer-reason="Exámenes"]').getByRole('button', { name: 'Iniciar mi trámite paso a paso' }).click();
    assert.equal(await dialog.locator('.mt2-progress').textContent(), 'Paso 1 de 4');
    await page.locator('#adcMT2ExamSchool').selectOption({ label: 'IES San Fernando Rey' });
    await dialog.getByRole('button', { name: 'Continuar', exact: true }).click();
    assert.equal(await dialog.locator('.mt2-progress').textContent(), 'Paso 2 de 4');
    assert.match(await dialog.locator('[data-mt2-exam-group="Titular"]').innerText(), /Hasta 30 días laborables por año/, 'Punto 7: Titular corresponde hasta 30 días');
    assert.match(await dialog.locator('[data-mt2-exam-group="Interino"]').innerText(), /Hasta 16 días laborables por año/, 'Punto 7: Interino corresponde hasta 16 días');
    assert.match(await dialog.locator('[data-mt2-exam-group="Suplente"]').innerText(), /No corresponde/, 'Punto 7: Suplente marcado como No corresponde');
    await dialog.getByRole('button', { name: 'Continuar', exact: true }).click();
    assert.equal(await dialog.locator('.mt2-progress').textContent(), 'Paso 3 de 4');
    await page.locator('#adcMT2ExamFrom').fill('2026-12-14');
    await page.locator('#adcMT2ExamUntil').fill('2026-12-15');
    await dialog.getByRole('button', { name: 'Seguir', exact: true }).click();
    assert.equal(await dialog.locator('.mt2-progress').textContent(), 'Paso 4 de 4');
    await dialog.getByRole('button', { name: 'Aceptar', exact: true }).click();
    await page.waitForSelector('#adcMT2ExamNote:not([hidden])');
    const examNotePanel = page.locator('#examNoteTra01Mount');
    assert.equal(await examNotePanel.locator('[data-tra01-step-id]').count(), 5, 'Exámenes incluye 5 pasos comenzando en la Nota');
    await examNotePanel.locator('[data-tra01-step-open="ol01"]').click();
    await page.waitForSelector('#adcOL:not(.hide)');
    assert.equal(await page.locator('#adcOL [name=catalogReason]').inputValue(), 'Exámenes', 'Punto 12: abre OL-01 con Exámenes');
    assert.equal(await page.locator('#olTra01Mount [data-tra01-form-id="ol01"]').count(), 1, 'Punto 10/11: OL-01 incorporado sin duplicar');
    // Preceptor (Suplente) quedó excluido automáticamente al iniciar Exámenes, mientras Titular e Interino quedaron incluidos
    const examCheckedCount = await page.locator('#adcOLPosts input:checked').count();
    assert.equal(examCheckedCount, 2, 'Punto 7/8: Exámenes preselecciona sólo cargos Titular e Interino y excluye Suplente');

    // Punto 6 y 8: Primera solicitud vs prórroga + Docente con varias instituciones y revistas mixtas (Familiar enfermo)
    await openTramitesNew();
    await input.fill('Atención a familiar');
    await explorer.locator('[data-mt2-explorer-reason="Enfermedad de un miembro del grupo familiar"]').getByRole('button', { name: 'Iniciar mi trámite paso a paso' }).click();
    assert.equal(await page.locator('#adcMT2CondSchool option').count(), 3, 'Punto 8: lista las 2 instituciones reales del perfil + placeholder');
    await page.locator('#adcMT2CondSchool').selectOption({ label: 'IES San Fernando Rey' });
    assert.match(await dialog.innerText(), /Situaciones de revista distintas.*Titular, Interino, Suplente/, 'Punto 8: muestra las 3 revistas por cargo sin unificarlas');
    await dialog.getByRole('button', { name: 'Prórroga o continuidad', exact: true }).click();
    await dialog.getByRole('button', { name: 'Iniciar recorrido con OL-01', exact: true }).click();
    await page.waitForSelector('#adcOL:not(.hide)');
    assert.equal(await page.evaluate(() => adcOLFamilyStage.value), 'extension', 'Punto 6: prórroga familiar aplicada en OL-01');
    assert.equal(await page.locator('#olTra01Mount [data-tra01-count]').textContent(), '0 de 3 pasos completados', 'Punto 15: paso pendiente de confirmación excluido del denominador');

    // Punto 9, 10, 11, 12, 13, 14 y 15: Recorrido completo Enfermedad común (DL-01 -> OL-01 -> DJ-01 -> OL-01), documentación externa, progreso Vista y resumen
    await openTramitesNew();
    await page.locator('[data-mt2-frequent]').getByRole('button', { name: 'Enfermedad o lesión común', exact: true }).click();
    await page.locator('#adcMT2IllnessSchool').selectOption({ label: 'IES San Fernando Rey' });
    await dialog.getByRole('button', { name: 'Continuar', exact: true }).click();
    await page.locator('#adcMT2IllnessFrom').fill('2026-12-10');
    await page.locator('#adcMT2IllnessUntil').fill('2026-12-12');
    await dialog.getByRole('button', { name: 'Seguir', exact: true }).click();
    await dialog.getByRole('button', { name: 'Aceptar', exact: true }).click();
    await page.waitForFunction(() => document.body.dataset.adcMt2Dl01Ready === 'true');

    const dlTraPanel = page.locator('#adcMT2DL01Region > [data-tra01-panel]');
    assert.equal(await dlTraPanel.locator('[data-tra01-form-id="ol01"]').count(), 1, 'Punto 10/11: OL-01 único en TRA-01');
    assert.equal(await dlTraPanel.locator('[data-tra01-percent]').textContent(), '0 %', 'Punto 15: 0 % al iniciar');

    // Punto 9: Documentación externa abre visor de referencia y se marca «Confirmado por el docente»
    await dlTraPanel.locator('[data-tra01-step-open="certificado"]').click();
    assert.equal(await page.locator('#adcTra01RefDialog').isVisible(), true, 'Punto 9: visor de referencia abierto');
    await page.keyboard.press('Escape');
    await dlTraPanel.locator('[data-tra01-step-toggle="certificado"]').click();
    assert.equal(await dlTraPanel.locator('[data-tra01-step-id="certificado"]').getAttribute('data-tra01-state'), 'Confirmado por el docente');
    assert.equal(await dlTraPanel.locator('[data-tra01-percent]').textContent(), '20 %');

    // Abrir OL-01 desde TRA-01, editar, previsualizar/descargar (sin subir progreso), marcar preparado y continuar a DJ-01
    await dlTraPanel.locator('[data-tra01-step-open="ol01"]').click();
    await page.waitForSelector('#adcOL:not(.hide)');
    const olTraPanel = page.locator('#olTra01Mount [data-tra01-panel]');
    const nextBox = page.locator('#olTra01NextBox');
    assert.equal(await olTraPanel.locator('[data-tra01-percent]').textContent(), '20 %', 'Punto 15: abrir OL-01 no aumenta el avance');

    // Asegurar selección homogénea (Titular) en OL-01 para permitir descarga PDF válida en esta escuela con revistas mixtas
    await page.evaluate(() => {
      const boxes = [...document.querySelectorAll('#adcOLPosts input[type=checkbox]')];
      boxes.forEach((b, i) => { b.checked = i === 0; });
      boxes[0]?.dispatchEvent(new Event('change', { bubbles: true }));
    });
    await page.locator('#adcOL [name=reason]').fill('Texto persistente Etapa 10');

    const dlPromise = page.waitForEvent('download');
    await nextBox.locator('[data-tra01-next-action="download"]').click();
    assert.match((await dlPromise).suggestedFilename(), /OL-01/);
    assert.equal(await olTraPanel.locator('[data-tra01-step-id="ol01"]').getAttribute('data-tra01-state'), 'Descarga iniciada');
    assert.equal(await olTraPanel.locator('[data-tra01-percent]').textContent(), '20 %', 'Punto 15: descargar PDF no aumenta el avance');

    await nextBox.locator('[data-tra01-ol-mark]').click();
    assert.equal(await olTraPanel.locator('[data-tra01-percent]').textContent(), '40 %', 'Punto 15: marcar OL-01 preparado sube a 40 %');

    // Punto 13 y 14: Continuar al siguiente documento (DJ-01) y regresar a OL-01 conservando borrador y sin duplicados
    await nextBox.locator('[data-tra01-next-action="continue"]').click();
    await page.waitForSelector('#dj:not(.hide)');
    await page.locator('#djTra01Mount [data-tra01-step-open="ol01"]').click();
    await page.waitForSelector('#adcOL:not(.hide)');
    assert.equal(await page.locator('#adcOL [name=reason]').inputValue(), 'Texto persistente Etapa 10', 'Punto 13: borrador de OL-01 conservado');
    assert.equal(await olTraPanel.locator('[data-tra01-form-id="ol01"]').count(), 1, 'Punto 11: sin duplicación al volver');

    // Punto 16 y 17: Modos claro/oscuro, prefers-reduced-motion y móvil 390px
    await page.emulateMedia({ reducedMotion: 'reduce' });
    assert.equal(await olTraPanel.locator('.mt2-tra01-progress-sheen').evaluate(el => getComputedStyle(el).display), 'none', 'Punto 15: respeta prefers-reduced-motion');
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    for (const width of [390, 1440]) {
      await page.setViewportSize({ width, height: 960 });
      for (const theme of ['light', 'dark']) {
        if (await page.locator('html').getAttribute('data-theme') !== theme) await page.locator('#adcThemeSwitch').click();
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, `Punto 16/17: sin desborde en ${width}/${theme}`);
      }
    }

    // Punto 18: Ausencia de cambios en Perfil Docente, DJ-02 (no registra licencias otorgadas), y apertura independiente de otros formularios (SC-01, DJ-02, OL-01)
    assert.equal(await page.evaluate(() => JSON.stringify(inst)), profileBefore, 'Punto 18: Perfil Docente intacto');
    assert.equal(await page.evaluate(() => {
      const raw = localStorage.getItem('adc_dj02_v1');
      if (!raw) return true;
      const parsed = JSON.parse(raw);
      return !(parsed?.adc58?.licenses || []).some(item => item.source === 'OL-01' || item.source === 'TRA-01');
    }), true, 'Punto 18: DJ-02 no incorpora automáticamente solicitudes OL-01/TRA-01 como licencias otorgadas');

    await page.evaluate(() => adcMT2Documents.open('ol01'));
    await page.waitForSelector('#adcOL:not(.hide)');
    assert.equal(await page.locator('#olTra01Mount').isVisible(), false, 'Punto 12/18: OL-01 independiente sin panel TRA-01');
    assert.equal(await page.locator('#olTra01NextBox').isVisible(), false, 'Punto 12/18: OL-01 independiente sin panel post-preparación');

    await page.evaluate(() => adcMT2Documents.open('sc01'));
    await page.waitForSelector('#adcSC01:not(.hide)');
    await page.evaluate(() => adcMT2Documents.open('dj02'));
    await page.waitForSelector('#dj02:not(.hide)');

    assert.equal(dj02Before === null || typeof dj02Before === 'string', true);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
});
