const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { chromium } = require(path.join(os.homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));

test('Exámenes (popup de 4 pasos): institución, tarjeta por situación de revista, período/calendario y fecha de presentación', { timeout: 150000 }, async () => {
  const server = require('../tools/motor01-preview.cjs').createMotor01Server();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const browser = await chromium.launch({ channel: 'chrome', headless: true });

  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
    const page = await context.newPage();
    await page.clock.setFixedTime(new Date('2026-12-10T12:00:00-03:00'));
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
      adcSetSharedField('perfilApellidos', 'GÓMEZ');
      adcSetSharedField('perfilNombres', 'CARLOS');
      adcSetSharedField('dni', '30111222');
      $('sexo').value = 'M';
      $('perfilDomicilio').value = 'Sarmiento 250';
      $('perfilLocalidad').value = 'Resistencia';
      inst = [];
      // Escuela 1: Situación mixta (Titular + Interino + Suplente)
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
      // Escuela 2: Únicamente Suplente (no corresponde Exámenes)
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
            turno: 'Mañana',
            schedule: [0, 3, 0, 0, 0, 0, 0],
            djIntervals: [{ day: 1, start: '07:30', end: '09:30' }]
          }
        ]
      });
      // Escuela 3: Homogénea Interino
      addInst({
        name: 'EES N.º 83',
        localidad: 'Barranqueras',
        office: '1522',
        level: 'Secundario',
        entries: [
          {
            type: 'asignatura',
            subject: 'Filosofía',
            year: '5',
            division: '1',
            hours: '3',
            revista: 'Interino',
            turno: 'Tarde',
            schedule: [3, 0, 0, 0, 0, 0, 0],
            djIntervals: [{ day: 0, start: '13:30', end: '15:30' }]
          }
        ]
      });
    });

    const profileSnapshotBefore = await page.evaluate(() => JSON.stringify(inst));

    await page.locator('#adcTabTramites2').click();
    await page.locator('#adcTramitesNavMenu [data-adc-tramites-section=new]').click();
    await page.locator('[data-mt2-frequent]').getByRole('button', { name: 'Exámenes', exact: true }).click();

    const dialog = page.locator('#adcTramites2 .mt2-dialog');
    assert.equal(await dialog.isVisible(), true);
    assert.equal(await dialog.locator('.mt2-progress').textContent(), 'Paso 1 de 4');
    assert.match(await dialog.innerText(), /¿Para qué institución es esta gestión\?/);
    assert.equal(await dialog.getByRole('button', { name: 'Continuar', exact: true }).isDisabled(), true);

    // Caso A: Escuela con únicamente Suplente -> Paso 2 de 4 informa que no corresponde y no habilita Paso 3
    await page.locator('#adcMT2ExamSchool').selectOption({ label: 'EES N.º 45' });
    await dialog.getByRole('button', { name: 'Continuar', exact: true }).click();
    assert.equal(await dialog.locator('.mt2-progress').textContent(), 'Paso 2 de 4');
    assert.match(await dialog.locator('[data-mt2-exam-card]').innerText(), /No corresponde licencia por exámenes/);
    assert.match(await dialog.locator('[data-mt2-exam-group="Suplente"]').innerText(), /No corresponde[\s\S]*Historia Regional/);
    assert.equal(await dialog.getByRole('button', { name: 'Continuar', exact: true }).count(), 0);
    await dialog.getByRole('button', { name: 'Elegir otra institución', exact: true }).click();
    assert.equal(await dialog.locator('.mt2-progress').textContent(), 'Paso 1 de 4');

    // Caso B: Escuela homogénea Interino -> Paso 2 de 4 informa 16 días laborables por año
    await page.locator('#adcMT2ExamSchool').selectOption({ label: 'EES N.º 83' });
    await dialog.getByRole('button', { name: 'Continuar', exact: true }).click();
    assert.equal(await dialog.locator('.mt2-progress').textContent(), 'Paso 2 de 4');
    assert.match(await dialog.locator('[data-mt2-exam-card] h3').textContent(), /Situación Interino: Hasta 16 días laborables por año/);
    await dialog.getByRole('button', { name: 'Volver atrás', exact: true }).click();
    assert.equal(await dialog.locator('.mt2-progress').textContent(), 'Paso 1 de 4');

    // Caso C: Escuela con situación mixta (Titular + Interino + Suplente) -> Paso 2 de 4 detalla días por grupo y excluye Suplente
    await page.locator('#adcMT2ExamSchool').selectOption({ label: 'IES San Fernando Rey' });
    await dialog.getByRole('button', { name: 'Continuar', exact: true }).click();
    assert.equal(await dialog.locator('.mt2-progress').textContent(), 'Paso 2 de 4');
    const cardText = await dialog.locator('[data-mt2-exam-card]').innerText();
    assert.match(cardText, /varía tu situación de revista/);
    assert.match(await dialog.locator('[data-mt2-exam-group="Titular"]').innerText(), /Hasta 30 días laborables por año[\s\S]*Didáctica General/);
    assert.match(await dialog.locator('[data-mt2-exam-group="Interino"]').innerText(), /Hasta 16 días laborables por año[\s\S]*Pedagogía/);
    assert.match(await dialog.locator('[data-mt2-exam-group="Suplente"]').innerText(), /No corresponde[\s\S]*Práctica Docente I[\s\S]*excluyen automáticamente/);

    // Responsive 390px y 1440px en Light y Dark Mode durante la tarjeta del Paso 2 de 4
    for (const width of [390, 1440]) {
      await page.setViewportSize({ width, height: 960 });
      for (const theme of ['light', 'dark']) {
        if ((await page.locator('html').getAttribute('data-theme')) !== theme) {
          await page.locator('#adcThemeSwitch').evaluate(el => el.click());
        }
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, `Sin desborde en ${width}/${theme}`);
      }
    }
    if ((await page.locator('html').getAttribute('data-theme')) !== 'light') {
      await page.locator('#adcThemeSwitch').evaluate(el => el.click());
    }
    await page.setViewportSize({ width: 1440, height: 1000 });

    // Paso 3 de 4: Días indicados + Desde / Hasta manual y por calendario de Mi Agenda Escolar
    await dialog.getByRole('button', { name: 'Continuar', exact: true }).click();
    assert.equal(await dialog.locator('.mt2-progress').textContent(), 'Paso 3 de 4');
    await page.locator('#adcMT2ExamDays').fill('2');
    await page.locator('#adcMT2ExamFrom').fill('2026-12-14');
    await page.locator('#adcMT2ExamFrom').dispatchEvent('change');
    assert.equal(await page.locator('#adcMT2ExamUntil').inputValue(), '2026-12-15');

    // Abrir calendario de Mi Agenda Escolar y verificar interacción
    await dialog.getByRole('button', { name: 'Ver en Mi Agenda Escolar', exact: true }).click();
    const agenda = page.locator('#adcMT2ExamCalendar');
    assert.equal(await agenda.isVisible(), true);
    await agenda.getByRole('button', { name: 'Cerrar calendario', exact: true }).click();
    assert.equal(await agenda.isVisible(), false);

    // Volver atrás al Paso 2 de 4 y regresar al Paso 3 de 4 conservando los valores cargados
    await dialog.getByRole('button', { name: 'Volver atrás', exact: true }).click();
    assert.equal(await dialog.locator('.mt2-progress').textContent(), 'Paso 2 de 4');
    await dialog.getByRole('button', { name: 'Continuar', exact: true }).click();
    assert.equal(await dialog.locator('.mt2-progress').textContent(), 'Paso 3 de 4');
    assert.equal(await page.locator('#adcMT2ExamDays').inputValue(), '2');
    assert.equal(await page.locator('#adcMT2ExamFrom').inputValue(), '2026-12-14');
    assert.equal(await page.locator('#adcMT2ExamUntil').inputValue(), '2026-12-15');

    // Paso 4 de 4: Fecha de presentación automática y manual
    await dialog.getByRole('button', { name: 'Seguir', exact: true }).click();
    assert.equal(await dialog.locator('.mt2-progress').textContent(), 'Paso 4 de 4');
    assert.match(await dialog.locator('.mt2-illness-summary').innerText(), /2 día\(s\) indicados[\s\S]*Desde 14\/12\/2026 al 15\/12\/2026/);
    // Próxima obligación de Titular/Interino (lunes/miércoles/jueves) tras martes 15/12/2026 -> miércoles 16/12/2026 (excluyendo martes de Suplente)
    assert.equal(await page.locator('#adcMT2ExamPresentation p[data-date]').getAttribute('data-date'), '2026-12-16');

    // Ingresar fecha manual de presentación y abrir Nota de solicitud de licencia (paso 1 del recorrido)
    await page.locator('#adcMT2ExamPresentationManual').fill('2026-12-17');
    await dialog.getByRole('button', { name: 'Abrir Formulario', exact: true }).click();

    await page.waitForSelector('#adcMT2ExamNote:not([hidden])');
    const noteRegion = page.locator('#adcMT2ExamNote');
    const noteHeader = noteRegion.locator('[data-exam-note-header]');
    const headerText = await noteHeader.innerText();
    assert.match(headerText, /por triplicado/);
    assert.match(headerText, /48 horas/);
    assert.match(headerText, /miércoles 16 de diciembre|jueves 17 de diciembre/);

    const notePanel = page.locator('#examNoteTra01Mount');
    const stepIds = await notePanel.locator('[data-tra01-step-id]').evaluateAll(nodes => nodes.map(n => n.dataset.tra01StepId));
    assert.deepEqual(stepIds, ['nota-examen', 'dl01', 'ol01', 'dj02', 'constancia-examen']);
    assert.equal(await notePanel.locator('[data-tra01-active="true"]').getAttribute('data-tra01-step-id'), 'nota-examen');

    await page.waitForSelector('[data-exam-note-paper] canvas');
    assert.equal(await noteRegion.locator('[data-note-field="fecha"]').inputValue(), '17 de diciembre de 2026', 'La fecha de la nota coincide con la fecha de presentación del popup');
    assert.equal(await noteRegion.locator('[data-note-field="desde"]').inputValue(), 'lunes 14 de diciembre');
    assert.equal(await noteRegion.locator('[data-note-field="hasta"]').inputValue(), 'martes 15 de diciembre');
    assert.equal(await noteRegion.locator('[data-note-field="funcionesEn"]').inputValue(), 'IES San Fernando Rey');
    assert.equal(await noteRegion.locator('[data-note-field="articulo"]').inputValue(), 'Arts. 318 inc. h) y 333 inc. d)');

    // Alerta visible de campos faltantes en la vista previa y diálogo de alerta antes de descargar o imprimir
    const missingAlert = noteRegion.locator('[data-exam-note-missing]');
    assert.equal(await missingAlert.isVisible(), true);
    assert.match(await missingAlert.innerText(), /Faltan datos por cargar en la nota/);
    assert.match(await missingAlert.innerText(), /Autoridad destinataria/);

    const toolbarBtns = await noteRegion.locator('.mt2-exam-note-toolbar > *').evaluateAll(nodes => nodes.map(n => n.textContent.trim()));
    assert.deepEqual(toolbarBtns, ['Vista Previa', 'Descargar nota (PDF)', 'Imprimir Nota', 'Continuar siguiente paso']);
    await noteRegion.locator('[data-exam-note-print]:not([disabled])').waitFor({ state: 'attached' });
    assert.equal(await noteRegion.locator('[data-exam-note-preview]').isEnabled(), true);
    assert.equal(await noteRegion.locator('[data-exam-note-download]').isVisible(), false,'Las acciones de salida se retiran de la vista del recorrido');
    assert.equal(await noteRegion.locator('[data-exam-note-download]').isEnabled(), true);
    assert.equal(await noteRegion.locator('[data-exam-note-print]').isEnabled(), true);
    const nextBox = await noteRegion.locator('[data-exam-note-next]').boundingBox();
    const toolbarBox = await noteRegion.locator('.mt2-exam-note-toolbar').boundingBox();
    assert.ok(Math.abs((nextBox.x + nextBox.width) - (toolbarBox.x + toolbarBox.width)) <= 2, 'Continuar siguiente paso alineado a la derecha');

    await noteRegion.locator('[data-exam-note-preview]').evaluate(button=>button.click());
    const previewWarn = page.locator('dialog.adc-dialog');
    await previewWarn.waitFor({ state: 'visible' });
    await previewWarn.getByRole('button', { name: 'Ver vista previa igual', exact: true }).click();
    await page.locator('#adcExamNotePreviewModal').waitFor({ state: 'visible' });
    await page.locator('#adcExamNotePreviewModal [data-exam-preview-close]').first().click();

    await noteRegion.locator('[data-exam-note-print]').evaluate(button=>button.click());
    const missingDialog = page.locator('dialog.adc-dialog');
    await missingDialog.waitFor({ state: 'visible' });
    assert.match(await missingDialog.innerText(), /Faltan datos por cargar en la nota/);
    await missingDialog.getByRole('button', { name: 'Completar datos', exact: true }).click();
    await missingDialog.waitFor({ state: 'hidden' });

    // Ícono "i" azul en correspondiente a, selector parcial/final/desestimar y continuidad automática carrera1 -> carrera2
    const infoBtn = noteRegion.locator('[data-exam-note-info-btn]');
    await infoBtn.click();
    assert.equal(await noteRegion.locator('#adcExamNoteCareerInfoPop').isVisible(), true);
    assert.match(await noteRegion.locator('#adcExamNoteCareerInfoPop').innerText(), /Escribir materia a rendir, carrera o curso y el nombre de la institución\./);

    const examTypeSelect = noteRegion.locator('select[data-note-field="examenTipo"]');
    assert.equal(await examTypeSelect.inputValue(), 'parcial');
    await examTypeSelect.selectOption('final');
    await page.waitForTimeout(150);
    assert.equal(await noteRegion.locator('select[data-note-field="examenTipo"]').inputValue(), 'final');
    await noteRegion.locator('select[data-note-field="examenTipo"]').selectOption('__LINE__');
    await page.waitForTimeout(150);
    assert.equal(await noteRegion.locator('select[data-note-field="examenTipo"]').inputValue(), '__LINE__');

    await noteRegion.locator('[data-exam-note-print]:not([disabled])').waitFor({ state: 'attached' });
    await page.waitForTimeout(600);
    const careerInput = noteRegion.locator('[data-note-field="carrera1"]');
    await careerInput.click();
    await careerInput.pressSequentially('Profesorado para la Educación Secundaria en Matemática del IES San Fernando Rey');
    const c1Val = await noteRegion.locator('[data-note-field="carrera1"]').inputValue();
    const c2Val = await noteRegion.locator('[data-note-field="carrera2"]').inputValue();
    assert.ok(c1Val.length > 0 && c1Val.length < 65, `La primera línea conserva lo que entra en el renglón (${JSON.stringify({ c1Val, c2Val })})`);
    assert.ok(c2Val.includes('San Fernando Rey') || c2Val.includes('Matemática'), 'El excedente continúa automáticamente en el renglón inferior');
    await careerInput.fill('Profesorado en Historia');
    await careerInput.dispatchEvent('change');
    await page.waitForTimeout(150);

    // Capturas de la Nota a 390 y 1440 px en Light y Dark Mode sin desborde horizontal
    const shotsDir = fs.mkdtempSync(path.join(os.tmpdir(), 'adc-examenes-nota-'));
    console.log('Capturas Nota Exámenes:', shotsDir);
    for (const width of [390, 1440]) {
      await page.setViewportSize({ width, height: 960 });
      for (const theme of ['light', 'dark']) {
        if ((await page.locator('html').getAttribute('data-theme')) !== theme) {
          await page.locator('#adcThemeSwitch').evaluate(el => el.click());
        }
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, `Sin desborde nota ${width}/${theme}`);
        await page.screenshot({ path: path.join(shotsDir, `nota-${width}-${theme}.png`) });
      }
    }
    if ((await page.locator('html').getAttribute('data-theme')) !== 'light') {
      await page.locator('#adcThemeSwitch').evaluate(el => el.click());
    }
    await page.setViewportSize({ width: 1440, height: 1000 });

    // Pasar a OL-01 desde el panel lateral de la Nota y verificar precarga sin Suplente
    await notePanel.locator('[data-tra01-step-open="ol01"]').click();
    await page.waitForSelector('#adcOL:not(.hide)');
    assert.equal(await noteRegion.isVisible(), false, 'La Nota se oculta al navegar a OL-01');
    assert.equal(await page.locator('#adcOL [name=catalogReason]').inputValue(), 'Exámenes');
    assert.equal(await page.locator('#adcOL [name=from]').inputValue(), '2026-12-14');
    assert.equal(await page.locator('#adcOL [name=until]').inputValue(), '2026-12-15');
    assert.equal(await page.locator('#adcOL [name=signDate]').inputValue(), '2026-12-17');
    const checkedLabels = await page.locator('#adcOLPosts label:has(input:checked)').allInnerTexts();
    assert.equal(checkedLabels.length, 2);
    assert.equal(checkedLabels.some(t => t.includes('Práctica Docente I')), false, 'Suplente excluido automáticamente');

    // Volver a la Nota desde OL-01 conserva el dato cargado en carrera1
    await page.locator('#olTra01Mount [data-tra01-step-open="nota-examen"]').click();
    await page.waitForSelector('#adcMT2ExamNote:not([hidden])');
    await page.waitForSelector('[data-exam-note-paper] canvas');
    assert.equal(await noteRegion.locator('[data-note-field="carrera1"]').inputValue(), 'Profesorado en Historia');

    // Pasar a DL-01 desde el panel TRA-01 abre la vista calibrada estilo Largo Tratamiento con PDF precargado
    await notePanel.locator('[data-tra01-step-open="dl01"]').click();
    await page.waitForSelector('#adcMT2DL01Workspace:not([hidden])');
    const obligation=page.locator('[data-adc-obligation]:visible');
    assert.equal(await obligation.isVisible(),true,'Exámenes fuera de clases pide la obligación');
    await obligation.locator('textarea').fill('Mesas de examen de diciembre');
    await obligation.getByRole('button',{name:'Aplicar al formulario'}).click();
    await page.waitForSelector('#adcMT2DL01Pages canvas');
    assert.equal(await page.locator('dialog.adc-dialog[open]').count(), 0, 'Sin diálogo bloqueante al haber cargos Titulares/Interinos');
    assert.equal(await page.locator('#license').isVisible(), false, 'No abre la pantalla heredada #license');
    assert.equal(await page.locator('#adcMT2DL01Region [data-tra01-panel]').isVisible(), true);
    assert.equal(await page.locator('[data-tra01-dl01-field="presentacion"]').inputValue(), '2026-12-17');
    assert.match(await page.locator('#adcMT2DL01Workspace [data-tra01-dl01-controls]').innerText(), /IES San Fernando Rey.*14\/12\/2026.*15\/12\/2026/);
    const dl01NextBtn = page.locator('#adcMT2DL01Workspace [data-dl01-next-step]');
    assert.equal(await dl01NextBtn.isVisible(), true);
    assert.match(await dl01NextBtn.innerText(), /Continuar al Siguiente Paso/);
    const obBox = await obligation.boundingBox();
    const nxBox = await dl01NextBtn.boundingBox();
    const vwBox = await page.locator('#adcMT2DL01Workspace [data-tra01-dl01-viewer]').boundingBox();
    assert.ok(nxBox.y >= obBox.y + obBox.height - 2 && nxBox.y + nxBox.height <= vwBox.y + 2, 'Botón entre la tarjeta de obligación y el formulario');
    assert.ok(Math.abs((nxBox.x + nxBox.width) - (vwBox.x + vwBox.width)) <= 4, 'Botón alineado a la derecha');

    // Abrir DJ-02 desde DL-01 y verificar panel lateral visible + anchos parejos entre DL-01, OL-01 y DJ-02
    const dl01SideW = await page.locator('#adcMT2DL01Region [data-tra01-panel]').evaluate(el => Math.round(el.getBoundingClientRect().width));
    const dl01MainW = await page.locator('#adcMT2DL01Workspace').evaluate(el => Math.round(el.getBoundingClientRect().width));
    await page.locator('#adcMT2DL01Region [data-tra01-step-open="dj02"]').click();
    await page.waitForSelector('#dj02:not(.hide)');
    assert.equal(await page.locator('#dj02Tra01Mount [data-tra01-panel]').isVisible(), true);
    const dj02SideW = await page.locator('#dj02Tra01Mount [data-tra01-panel]').evaluate(el => Math.round(el.getBoundingClientRect().width));
    const dj02MainW = await page.locator('#dj02 > section').evaluate(el => Math.round(el.getBoundingClientRect().width));
    await page.locator('#dj02Tra01Mount [data-tra01-step-open="ol01"]').click();
    await page.waitForSelector('#adcOL:not(.hide)');
    const ol01SideW = await page.locator('#olTra01Mount [data-tra01-panel]').evaluate(el => Math.round(el.getBoundingClientRect().width));
    const ol01MainW = await page.locator('#adcOLSheet').evaluate(el => Math.round(el.getBoundingClientRect().width));
    assert.ok(Math.abs(dl01SideW - ol01SideW) <= 2 && Math.abs(dl01SideW - dj02SideW) <= 2, `Ancho lateral parejo: DL-01=${dl01SideW}, OL-01=${ol01SideW}, DJ-02=${dj02SideW}`);
    assert.ok(Math.abs(dl01MainW - ol01MainW) <= 2 && Math.abs(dl01MainW - dj02MainW) <= 2, `Ancho de formulario parejo: DL-01=${dl01MainW}, OL-01=${ol01MainW}, DJ-02=${dj02MainW}`);

    // Guardar y volver desde OL-01 regresa al hub de Trámites comenzados sin dejar la Nota abierta
    await page.locator('#adcStepSaveExit').click();
    await page.locator('#adcMT2ViewGuided').waitFor({ state: 'visible' });
    assert.equal(await noteRegion.isVisible(), false);

    // Perfil Docente permanece intacto
    assert.equal(await page.evaluate(() => JSON.stringify(inst)), profileSnapshotBefore);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
    server.close();
  }
});
