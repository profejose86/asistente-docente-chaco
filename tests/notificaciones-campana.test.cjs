const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const os = require('node:os');
const { chromium } = require(path.join(os.homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));

test('NOT-01 Etapa 1: campanita Lucide entre tema y avatar, panel Notificaciones, cierre, claro/oscuro, móvil y teclado', { timeout: 60000 }, async () => {
  const server = require('../tools/motor01-preview.cjs').createMotor01Server();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const browser = await chromium.launch({ channel: 'chrome', headless: true });

  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    page.setDefaultTimeout(15000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await context.route(/^https:\/\//, route => route.abort());
    await context.route('**/assets/datos/ajustes-pagina.json', route =>
      route.fulfill({ json: require('../assets/js/editor/ajustes-proyecto-datos.js').empty() })
    );

    const url = `http://127.0.0.1:${server.address().port}/adc/index.html?adc-preview=1&adc-inicio=1`;
    await page.goto(url);

    // Simular barra de avatar (#adcSessionBar) si no se monta en modo preview local
    await page.evaluate(() => {
      if (!document.getElementById('adcSessionBar')) {
        const bar = document.createElement('div');
        bar.id = 'adcSessionBar';
        bar.className = 'adc-account';
        bar.innerHTML = '<button type="button" id="adcProfileBtn"><span class="adc-avatar">A</span></button>';
        document.body.append(bar);
      }
    });
    await page.waitForFunction(() => document.getElementById('adcSessionBar')?.parentElement?.classList.contains('adc-start-tools'));

    const themeBtn = page.locator('#adcThemeSwitch');
    const bellBtn = page.locator('#adcNotifBtn');
    const sessionBar = page.locator('#adcSessionBar');
    const panel = page.locator('#adcNotifPanel');
    const dot = bellBtn.locator('[data-adc-notif-dot]');

    // Ubicación entre selector de tema y avatar + área táctil + atributos accesibles + sin contador ficticio
    assert.equal(await bellBtn.isVisible(), true);
    assert.equal(await bellBtn.getAttribute('aria-label'), 'Notificaciones');
    assert.equal(await bellBtn.getAttribute('aria-haspopup'), 'dialog');
    assert.equal(await bellBtn.getAttribute('aria-expanded'), 'false');
    assert.equal(await bellBtn.getAttribute('aria-controls'), 'adcNotifPanel');
    assert.equal(await bellBtn.locator('svg').count(), 1, 'Ícono SVG Lucide bell presente');
    assert.equal(await dot.isVisible(), false, 'Indicador naranja oculto sin notificaciones reales');
    assert.equal((await bellBtn.innerText()).trim(), '', 'No muestra contador numérico ficticio');

    const [themeBox, bellBox, avatarBox] = await Promise.all([
      themeBtn.boundingBox(),
      bellBtn.boundingBox(),
      sessionBar.boundingBox()
    ]);
    assert.ok(bellBox.width >= 44 && bellBox.height >= 44, `Área táctil mínima 44x44 (${bellBox.width}x${bellBox.height})`);
    assert.ok(themeBox.x + themeBox.width <= bellBox.x + 2, 'Campana a la derecha del selector de tema');
    assert.ok(bellBox.x + bellBox.width <= avatarBox.x + 2, 'Campana a la izquierda del avatar');

    // Apertura con clic + contenido requerido
    assert.equal(await panel.isVisible(), false);
    await bellBtn.click();
    assert.equal(await panel.isVisible(), true);
    assert.equal(await bellBtn.getAttribute('aria-expanded'), 'true');
    assert.equal(await panel.locator('#adcNotifTitle').textContent(), 'Notificaciones');
    assert.equal(await panel.locator('[data-adc-notif-empty]').textContent(), 'No tenés notificaciones por el momento');
    const categories = await panel.locator('.adc-notif-category h3').allTextContents();
    assert.deepEqual(categories, [
      'Seguimiento de trámites',
      'Recordatorios del calendario escolar',
      'Cumpleaños y fechas personales'
    ]);

    // Cierre al volver a pulsar la campana
    await bellBtn.click();
    assert.equal(await panel.isVisible(), false);
    assert.equal(await bellBtn.getAttribute('aria-expanded'), 'false');

    // Cierre al hacer clic fuera
    await bellBtn.click();
    assert.equal(await panel.isVisible(), true);
    await page.locator('#adcInicioTitle').click();
    assert.equal(await panel.isVisible(), false);

    // Apertura con teclado (Enter) y cierre con Escape devolviendo foco a la campana
    await bellBtn.focus();
    await page.keyboard.press('Enter');
    assert.equal(await panel.isVisible(), true);
    await page.keyboard.press('Escape');
    assert.equal(await panel.isVisible(), false);
    assert.equal(await page.evaluate(() => document.activeElement?.id), 'adcNotifBtn', 'Escape devuelve el foco a la campana');

    // Modo claro vs modo oscuro
    await bellBtn.click();
    const lightBg = await panel.evaluate(el => getComputedStyle(el).backgroundColor);
    await themeBtn.click();
    await bellBtn.click();
    const darkBg = await panel.evaluate(el => getComputedStyle(el).backgroundColor);
    assert.notEqual(darkBg, lightBg, 'El panel adapta su fondo entre modo claro y modo oscuro');

    // Responsividad en móvil 390px sin desborde horizontal
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(80);
    const mobilePanelBox = await panel.boundingBox();
    assert.ok(mobilePanelBox.x >= 0 && mobilePanelBox.x + mobilePanelBox.width <= 390, `Panel dentro del viewport móvil (${JSON.stringify(mobilePanelBox)})`);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'Sin desborde horizontal en 390px');
    await page.keyboard.press('Escape');
    assert.equal(await panel.isVisible(), false);

    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
});
