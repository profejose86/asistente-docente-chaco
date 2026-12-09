const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const os = require('node:os');
const { chromium } = require(path.join(os.homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));

test('Perfil Docente: despliegue automático de Horarios de prestación, autocompletado 40\'/1h y recomendación de días', { timeout: 90000 }, async () => {
  const server = require('../tools/motor01-preview.cjs').createMotor01Server();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  const browser = await chromium.launch({ channel: 'chrome', headless: true });

  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 960 } });
    const page = await context.newPage();
    const errors = [];
    const dialogs = [];
    page.on('pageerror', err => errors.push(err.message));
    page.on('dialog', async dialog => {
      dialogs.push(dialog.message());
      await dialog.accept();
    });
    await context.route(/^https:\/\//, route => route.abort());
    await context.route('**/assets/datos/ajustes-pagina.json', route =>
      route.fulfill({ json: require('../assets/js/editor/ajustes-proyecto-datos.js').empty() })
    );

    await page.goto(`http://127.0.0.1:${port}/adc/index.html?adc-preview=1`);
    await page.waitForSelector('#tabP');
    await page.locator('#tabP').click();

    await page.evaluate(() => {
      inst = [];
      nextId = 1;
      addInst({ name: 'E.E.S. N° 83', level: 'Secundario', entries: [] });
    });

    // 1. Al agregar asignatura/cargo, Horarios de prestación aparece desplegado automáticamente
    await page.locator('#instituciones button:has-text("+ Agregar asignatura/cargo")').click();

    const firstScheduleToggle = page.locator('#instituciones [data-horarios-toggle]').first();
    const firstSchedulePanel = page.locator('#instituciones [data-horarios-panel]').first();
    assert.equal(await firstScheduleToggle.getAttribute('aria-expanded'), 'true', 'El acordeón de horarios nace expandido');
    assert.equal(await firstSchedulePanel.evaluate(el => el.hidden), false, 'El panel de horarios está visible');

    const uidAsig = await firstScheduleToggle.getAttribute('data-horarios-toggle');
    const addBtnAsig = page.locator(`[data-pa="${uidAsig}"]`);
    assert.equal(
      (await addBtnAsig.textContent()).trim(),
      "Agreguemos nuestra primer hora cátedra = 40'",
      'Etiqueta inicial para asignatura (hora cátedra = 40\')'
    );

    // 2. Declarar Lunes = 2 y Jueves = 2 en la asignatura
    const dayInputsAsig = page.locator(`[data-cargo-panel="${uidAsig}"] .daygrid input`);
    await dayInputsAsig.nth(0).fill('2');
    await dayInputsAsig.nth(0).dispatchEvent('change');
    await dayInputsAsig.nth(3).fill('2');
    await dayInputsAsig.nth(3).dispatchEvent('change');

    // Agregar primer intervalo de Lunes y completar hora de inicio 07:30 -> autocompleta 08:10
    await addBtnAsig.click();
    assert.equal((await addBtnAsig.textContent()).trim(), "Agregá 1h cátedra + (40')", 'Etiqueta posterior para sumar 1h cátedra');

    const row0 = page.locator(`[data-profile-schedule="${uidAsig}"] .dj-hours`).nth(0);
    assert.equal(await row0.locator('select[data-field="day"]').inputValue(), '0', 'Inicia en Lunes');
    await row0.locator('[data-clock-field="start"] [data-clock-hour]').selectOption('07');
    await row0.locator('[data-clock-field="start"] [data-clock-minute]').selectOption('30');

    assert.equal(await row0.locator('input[data-field="end"]').inputValue(), '08:10', 'Autocompleta 40 minutos en el segmento Hasta');
    assert.equal(await row0.locator('[data-clock-field="end"] [data-clock-hour]').inputValue(), '08');
    assert.equal(await row0.locator('[data-clock-field="end"] [data-clock-minute]').inputValue(), '10');

    // Presionar "Agregá 1h cátedra + (40')" -> toma 08:10 y carga 08:10 a 08:50 en Lunes
    await addBtnAsig.click();
    const row1 = page.locator(`[data-profile-schedule="${uidAsig}"] .dj-hours`).nth(1);
    assert.equal(await row1.locator('select[data-field="day"]').inputValue(), '0', 'Segunda hora sigue en Lunes');
    assert.equal(await row1.locator('input[data-field="start"]').inputValue(), '08:10');
    assert.equal(await row1.locator('input[data-field="end"]').inputValue(), '08:50');

    // Al completar las 2 horas del Lunes, recomienda automáticamente Jueves
    const recommendBanner = page.locator(`[data-profile-schedule="${uidAsig}"] [data-pday-recommend]`);
    assert.equal(await recommendBanner.evaluate(el => el.hidden), false, 'Muestra recomendación tras completar Lunes');
    assert.match(await recommendBanner.textContent(), /Completaste Lunes.*Jueves/i, 'Recomienda Jueves como siguiente día');

    // Al volver a presionar "Agregá 1h cátedra + (40')", pasa automáticamente a Jueves sin confirm bloqueante
    await addBtnAsig.click();
    assert.deepEqual(dialogs, [], 'No dispara diálogo de exceso al pasar de Lunes completo a Jueves pendiente');
    const row2 = page.locator(`[data-profile-schedule="${uidAsig}"] .dj-hours`).nth(2);
    assert.equal(await row2.locator('select[data-field="day"]').inputValue(), '3', 'Selecciona automáticamente Jueves (día 3)');
    assert.equal(await row2.locator('input[data-field="start"]').inputValue(), '');

    await row2.locator('[data-clock-field="start"] [data-clock-hour]').selectOption('10');
    await row2.locator('[data-clock-field="start"] [data-clock-minute]').selectOption('00');
    assert.equal(await row2.locator('input[data-field="end"]').inputValue(), '10:40');

    await addBtnAsig.click();
    const row3 = page.locator(`[data-profile-schedule="${uidAsig}"] .dj-hours`).nth(3);
    assert.equal(await row3.locator('select[data-field="day"]').inputValue(), '3');
    assert.equal(await row3.locator('input[data-field="start"]').inputValue(), '10:40');
    assert.equal(await row3.locator('input[data-field="end"]').inputValue(), '11:20');
    assert.equal(await recommendBanner.evaluate(el => el.hidden), true, 'Oculta la recomendación cuando todos los días declarados están completos');

    // 3. Agregar un Cargo (hora reloj = 1h / 60m) con Lunes = 2 y Jueves = 2
    await page.locator('#instituciones button:has-text("+ Agregar asignatura/cargo")').click();
    const cargoToggles = page.locator('#instituciones [data-horarios-toggle]');
    const secondToggle = cargoToggles.nth(1);
    const uidCargo = await secondToggle.getAttribute('data-horarios-toggle');
    assert.equal(await secondToggle.getAttribute('aria-expanded'), 'true', 'Segundo ítem también nace con horarios desplegados');

    await page.locator(`[data-cargo-panel="${uidCargo}"] select[data-k="type"]`).selectOption('cargo');
    assert.equal(
      await page.locator(`[data-horarios-panel="${uidCargo}"]`).evaluate(el => el.hidden),
      false,
      'Permanece desplegado al cambiar el tipo a Cargo'
    );

    const addBtnCargo = page.locator(`[data-pa="${uidCargo}"]`);
    assert.equal(
      (await addBtnCargo.textContent()).trim(),
      'Agreguemos nuestra primer hora reloj = 1h',
      'Etiqueta inicial para cargo (hora reloj = 1h)'
    );

    const dayInputsCargo = page.locator(`[data-cargo-panel="${uidCargo}"] .daygrid input`);
    await dayInputsCargo.nth(0).fill('2');
    await dayInputsCargo.nth(0).dispatchEvent('change');
    await dayInputsCargo.nth(3).fill('2');
    await dayInputsCargo.nth(3).dispatchEvent('change');

    await addBtnCargo.click();
    assert.equal((await addBtnCargo.textContent()).trim(), 'Agregá 1h reloj + (60m)', 'Etiqueta posterior para sumar 1h reloj (60m)');

    const cargoRow0 = page.locator(`[data-profile-schedule="${uidCargo}"] .dj-hours`).nth(0);
    await cargoRow0.locator('[data-clock-field="start"] [data-clock-hour]').selectOption('08');
    await cargoRow0.locator('[data-clock-field="start"] [data-clock-minute]').selectOption('00');
    assert.equal(await cargoRow0.locator('input[data-field="end"]').inputValue(), '09:00', 'Autocompleta 1 hora reloj (60m) en Hasta');

    await addBtnCargo.click();
    const cargoRow1 = page.locator(`[data-profile-schedule="${uidCargo}"] .dj-hours`).nth(1);
    assert.equal(await cargoRow1.locator('select[data-field="day"]').inputValue(), '0', 'Segunda hora reloj sigue en Lunes');
    assert.equal(await cargoRow1.locator('input[data-field="start"]').inputValue(), '09:00');
    assert.equal(await cargoRow1.locator('input[data-field="end"]').inputValue(), '10:00');

    const cargoBanner = page.locator(`[data-profile-schedule="${uidCargo}"] [data-pday-recommend]`);
    assert.equal(await cargoBanner.evaluate(el => el.hidden), false);
    assert.match(await cargoBanner.textContent(), /Completaste Lunes.*Jueves/i, 'Recomienda Jueves también para cargo');

    await addBtnCargo.click();
    const cargoRow2 = page.locator(`[data-profile-schedule="${uidCargo}"] .dj-hours`).nth(2);
    assert.equal(await cargoRow2.locator('select[data-field="day"]').inputValue(), '3', 'Avanza automáticamente a Jueves en cargo');

    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
});
