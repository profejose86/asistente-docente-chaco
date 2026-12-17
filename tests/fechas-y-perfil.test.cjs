const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const os = require('node:os');
const { chromium } = require(path.join(os.homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
const adcDates = require('../assets/js/core/fechas.js');
const { createMotor01Server } = require('../tools/motor01-preview.cjs');

test('adcDates.parse normaliza formatos externos a dd/mm/yyyy e ISO', () => {
  for (const input of [
    '11/12/2026',
    '11-12-2026',
    '11.12.2026',
    '11-dic-2026',
    '11/dic/2026',
    '11-DIC-2026',
    '11 de diciembre de 2026',
    '2026-12-11'
  ]) {
    const parsed = adcDates.parse(input);
    assert.ok(parsed, `Debe parsear: ${input}`);
    assert.equal(parsed.display, '11/12/2026');
    assert.equal(parsed.iso, '2026-12-11');
  }
  assert.equal(adcDates.parse('30/02/2026'), null);
  assert.equal(adcDates.parse('11-mesinvalido-2026'), null);
});

test('Pegado de fechas externas y actualización de Mi Perfil Docente desde formulario oficial', { timeout: 90000 }, async () => {
  const server = createMotor01Server();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const browser = await chromium.launch({ channel: 'chrome', headless: true });

  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
    const errors = [];
    page.on('pageerror', err => errors.push(err.message));
    await page.route(/^https:\/\//, route => route.abort());

    await page.goto(`http://127.0.0.1:${server.address().port}/adc/index.html?adc-preview=1`);

    // 1. Pegar "11-dic-1990" en Fecha de nacimiento (texto dd/mm/aaaa) -> "11/12/1990"
    await page.evaluate(() => {
      const birth = document.getElementById('perfilNacimiento');
      const dt = new DataTransfer();
      dt.setData('text/plain', '11-dic-1990');
      birth.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }));
    });
    assert.equal(await page.locator('#perfilNacimiento').inputValue(), '11/12/1990');
    assert.equal(await page.locator('#perfilClase').inputValue(), '1990');

    // 2. Pegar "11/dic/2026" y "11-12-2026" en <input type="date"> (#desde, #hasta) -> "2026-12-11"
    await page.evaluate(() => {
      const pasteInto = (id, text) => {
        const el = document.getElementById(id);
        const dt = new DataTransfer();
        dt.setData('text/plain', text);
        el.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }));
      };
      pasteInto('desde', '11/dic/2026');
      pasteInto('hasta', '11-12-2026');
    });
    assert.equal(await page.locator('#desde').inputValue(), '2026-12-11');
    assert.equal(await page.locator('#hasta').inputValue(), '2026-12-11');

    // 3. Abrir un formulario oficial, editar Domicilio y actualizar "Mi Perfil Docente" directo desde el formulario
    await page.evaluate(() => {
      document.getElementById('perfilDomicilio').value = 'Av. Sarmiento 100';
      window.adcOfficialForms.open('sr01');
    });
    const domSelector = '[data-adc-field="domicilio"]';
    await page.waitForSelector(domSelector);
    await page.locator(domSelector).fill('Av. 9 de Julio 450');

    const updateBtn = page.locator('[data-adc-profile-conflicts] button', { hasText: 'Actualizar en Mi perfil docente' });
    await updateBtn.waitFor({ state: 'visible' });
    await updateBtn.click();

    assert.equal(await page.locator('#perfilDomicilio').inputValue(), 'Av. 9 de Julio 450');
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
});
