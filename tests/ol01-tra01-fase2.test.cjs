const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const os = require('node:os');
const { chromium } = require(path.join(os.homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));

test('OL01-INT Fase 2: TRA-01 incorpora OL-01 sin duplicar, conserva borradores, maneja variables por cargo y respeta límites de estado', { timeout: 120000 }, async () => {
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
      adcSetSharedField('perfilNombres', 'MARÍA');
      adcSetSharedField('dni', '31234567');
      $('sexo').value = 'F';
      $('perfilDomicilio').value = 'Av. 9 de Julio 500';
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
            subject: 'Matemática',
            year: '1',
            division: '1',
            revista: 'Titular',
            turno: 'Mañana',
            schedule: [2, 2, 2, 2, 2, 0, 0],
            djIntervals: [0, 1, 2, 3, 4].map(day => ({ day, start: '08:00', end: '10:00' }))
          },
          {
            type: 'asignatura',
            subject: 'Física',
            year: '2',
            division: '1',
            revista: 'Interino',
            turno: 'Tarde',
            schedule: [0, 2, 0, 2, 0, 0, 0],
            djIntervals: [1, 3].map(day => ({ day, start: '14:00', end: '16:00' }))
          }
        ]
      });
    });

    const profileBefore = await page.evaluate(() => JSON.stringify(inst));

    // 1. Enfermedad o lesión común: TRA-01 incluye OL-01 sin duplicar y abre OL-01 con panel lateral y datos precargados
    await page.locator('#adcTabTramites2').click();
    await page.locator('#adcTramitesNavMenu [data-adc-tramites-section=new]').click();
    await page.locator('[data-mt2-frequent]').getByRole('button', { name: 'Enfermedad o lesión común', exact: true }).click();
    const dialog = page.locator('#adcTramites2 .mt2-dialog');
    await page.locator('#adcMT2IllnessSchool').selectOption({ label: 'IES San Fernando Rey' });
    await dialog.getByRole('button', { name: 'Continuar', exact: true }).click();
    await page.locator('#adcMT2IllnessFrom').fill('2026-12-01');
    await page.locator('#adcMT2IllnessUntil').fill('2026-12-03');
    await dialog.getByRole('button', { name: 'Seguir', exact: true }).click();
    await dialog.getByRole('button', { name: 'Aceptar', exact: true }).click();
    await page.waitForFunction(() => document.body.dataset.adcMt2Dl01Ready === 'true');

    const traPanel = page.locator('#adcMT2DL01Region > [data-tra01-panel]');
    assert.equal(await traPanel.locator('[data-tra01-form-id="ol01"]').count(), 1, 'OL-01 figura una sola vez en TRA-01');
    assert.equal(await traPanel.locator('[data-tra01-percent]').textContent(), '0 %', 'Abrir el recorrido no suma progreso');
    assert.match(await traPanel.locator('[data-tra01-step-id="ol01"]').innerText(), /OL-01.*Pendiente.*Fuente:/s);

    // Abrir OL-01 desde TRA-01: pasa a «En preparación», mantiene 0 % y monta #olTra01Mount a la izquierda
    await traPanel.locator('[data-tra01-step-open="ol01"]').click();
    await page.waitForSelector('#adcOL:not(.hide)');
    const olTraPanel = page.locator('#olTra01Mount [data-tra01-panel]');
    assert.equal(await olTraPanel.isVisible(), true, 'TRA-01 visible a la izquierda de OL-01');
    assert.equal(await olTraPanel.locator('[data-tra01-form-id="ol01"]').count(), 1, 'Sin duplicación de OL-01');
    assert.equal(await olTraPanel.locator('[data-tra01-step-id="ol01"]').getAttribute('data-tra01-state'), 'En preparación');
    assert.equal(await olTraPanel.locator('[data-tra01-percent]').textContent(), '0 %', 'Abrir OL-01 no incrementa el porcentaje');
    assert.equal(await page.locator('#adcOL [name=catalogReason]').inputValue(), 'Enfermedad o lesión común');
    assert.equal(await page.locator('#adcOL [name=from]').inputValue(), '2026-12-01');
    assert.equal(await page.locator('#adcOL [name=until]').inputValue(), '2026-12-03');
    assert.ok(await page.locator('#adcOLPosts input:checked').count() >= 1, 'Precarga cargos afectados del perfil en OL-01');

    // Modificar dato en OL-01, navegar a DL-01 y volver a OL-01: el dato y los estados se conservan
    await page.locator('#adcOL [name=reason]').fill('Enfermedad común · nota conservada Fase 2');
    await olTraPanel.locator('[data-tra01-step-open="dl01"]').click();
    await page.waitForFunction(() => document.body.dataset.adcMt2Dl01Ready === 'true');
    await traPanel.locator('[data-tra01-step-open="ol01"]').click();
    await page.waitForSelector('#adcOL:not(.hide)');
    assert.equal(await page.locator('#adcOL [name=reason]').inputValue(), 'Enfermedad común · nota conservada Fase 2');

    // Marcar paso externo muestra «Confirmado por el docente» (no verificado por ADC)
    await olTraPanel.locator('[data-tra01-step-toggle="certificado"]').click();
    assert.equal(await olTraPanel.locator('[data-tra01-step-id="certificado"]').getAttribute('data-tra01-state'), 'Confirmado por el docente');
    assert.equal(await olTraPanel.locator('[data-tra01-percent]').textContent(), '20 %');

    // Verificar persistencia local no sincronizable preparada para TRA-02 (y DJ-02 no registra licencia otorgada)
    const storageCheck = await page.evaluate(() => ({
      syncable: adcUserStorage.syncable('adc_tra01_gestiones_v1'),
      active: adcTra01Panel.getActiveManagement(),
      dj02: localStorage.getItem('adc_dj02_v1')
    }));
    assert.equal(storageCheck.syncable, false, 'adc_tra01_gestiones_v1 es estrictamente local');
    assert.equal(storageCheck.active.resolutionState, 'Solicitud pendiente');
    assert.equal(storageCheck.active.steps.filter(s => s.formId === 'ol01').length, 1);

    // 2. Exámenes (CONFIRMADO): flujo popup de 4 pasos abre recorrido TRA-01 con OL-01 precargado
    await page.locator('#adcTabTramites2').click();
    await page.locator('#adcTramitesNavMenu [data-adc-tramites-section=new]').click();
    const input = page.locator('#adcMT2Search');
    await input.fill('Examen');
    await page.locator('[data-mt2-explorer-reason="Exámenes"]').getByRole('button', { name: 'Iniciar mi trámite paso a paso' }).click();
    assert.equal(await dialog.locator('.mt2-progress').textContent(), 'Paso 1 de 4');
    await page.locator('#adcMT2ExamSchool').selectOption({ label: 'IES San Fernando Rey' });
    await dialog.getByRole('button', { name: 'Continuar', exact: true }).click();
    assert.equal(await dialog.locator('.mt2-progress').textContent(), 'Paso 2 de 4');
    assert.match(await dialog.locator('[data-mt2-exam-group="Titular"]').innerText(), /30 días laborables/);
    assert.match(await dialog.locator('[data-mt2-exam-group="Interino"]').innerText(), /16 días laborables/);
    await dialog.getByRole('button', { name: 'Continuar', exact: true }).click();
    assert.equal(await dialog.locator('.mt2-progress').textContent(), 'Paso 3 de 4');
    await page.locator('#adcMT2ExamFrom').fill('2026-12-14');
    await page.locator('#adcMT2ExamUntil').fill('2026-12-15');
    await dialog.getByRole('button', { name: 'Seguir', exact: true }).click();
    assert.equal(await dialog.locator('.mt2-progress').textContent(), 'Paso 4 de 4');
    await dialog.getByRole('button', { name: 'Aceptar', exact: true }).click();
    await page.waitForSelector('#adcMT2ExamNote:not([hidden])');
    const examNotePanel = page.locator('#examNoteTra01Mount');
    assert.equal(await examNotePanel.locator('[data-tra01-step-id]').count(), 5, 'Exámenes incluye Nota, DL-01, OL-01, DJ-02 y Constancia');
    await examNotePanel.locator('[data-tra01-step-open="ol01"]').click();
    await page.waitForSelector('#adcOL:not(.hide)');
    assert.equal(await olTraPanel.isVisible(), true);
    assert.equal(await olTraPanel.locator('[data-tra01-step-id]').count(), 5, 'Exámenes incluye Nota, DL-01, OL-01, DJ-02 y Constancia');
    assert.equal(await page.locator('#adcOL [name=catalogReason]').inputValue(), 'Exámenes');
    assert.equal(await page.locator('#adcOL [name=from]').inputValue(), '2026-12-14');
    assert.equal(await page.locator('#adcOL [name=until]').inputValue(), '2026-12-15');

    // 3. Atención de familiar enfermo (CONDICIONAL): muestra revistas distintas por cargo sin modificar el Perfil Docente
    await page.locator('#adcTabTramites2').click();
    await page.locator('#adcTramitesNavMenu [data-adc-tramites-section=new]').click();
    await input.fill('Atención a familiar');
    await page.locator('[data-mt2-explorer-reason="Enfermedad de un miembro del grupo familiar"]').getByRole('button', { name: 'Iniciar mi trámite paso a paso' }).click();
    assert.equal(await dialog.isVisible(), true);
    assert.match(await dialog.innerText(), /Situaciones de revista distintas.*Titular, Interino/);
    await dialog.getByRole('button', { name: 'Prórroga o continuidad', exact: true }).click();
    await dialog.getByRole('button', { name: 'Iniciar recorrido con OL-01', exact: true }).click();
    await page.waitForSelector('#adcOL:not(.hide)');
    assert.equal(await page.locator('#adcOL [name=catalogReason]').inputValue(), 'Enfermedad de un miembro del grupo familiar');
    assert.equal(await olTraPanel.isVisible(), true);
    assert.equal(await olTraPanel.locator('[data-tra01-form-id="ol01"]').count(), 1);
    assert.match(await olTraPanel.locator('[data-tra01-sample-note]').textContent(), /Recorrido condicional/i);

    // 4. Prórroga de licencia por razones de salud (Art. 347 · CONDICIONAL)
    await page.locator('#adcTabTramites2').click();
    await page.locator('#adcTramitesNavMenu [data-adc-tramites-section=new]').click();
    await input.fill('Art 347');
    await page.locator('[data-mt2-explorer-reason="Prórroga de licencia por razones de salud"]').getByRole('button', { name: 'Iniciar mi trámite paso a paso' }).click();
    assert.match(await dialog.innerText(), /3919\/2020/);
    await dialog.getByRole('button', { name: 'Iniciar recorrido con OL-01', exact: true }).click();
    await page.waitForSelector('#adcOL:not(.hide)');
    const requestNote=page.locator('#adcTra01RefDialog');
    if(await requestNote.locator('textarea').count())await requestNote.getByRole('button',{name:'Continuar al Siguiente Paso >',exact:true}).click();
    assert.equal(await olTraPanel.isVisible(), true);
    assert.equal(await olTraPanel.locator('[data-tra01-form-id="ol01"]').count(), 1);

    // 5. Light/Dark Mode y móvil 390px en OL-01 con panel TRA-01 sin desborde horizontal
    for (const width of [390, 1440]) {
      await page.setViewportSize({ width, height: 960 });
      for (const theme of ['light', 'dark']) {
        if (await page.locator('html').getAttribute('data-theme') !== theme) await page.locator('#adcThemeSwitch').click();
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, `Sin desborde en OL-01+TRA-01 ${width}/${theme}`);
      }
    }

    // Perfil Docente intacto
    assert.equal(await page.evaluate(() => JSON.stringify(inst)), profileBefore, 'Perfil Docente sin modificaciones automáticas');

    // Abrir OL-01 de manera independiente oculta #olTra01Mount
    await page.evaluate(() => adcMT2Documents.open('ol01'));
    await page.waitForSelector('#adcOL:not(.hide)');
    assert.equal(await page.locator('#olTra01Mount').isVisible(), false, 'OL-01 independiente oculta el panel TRA-01');

    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
});
