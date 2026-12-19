const assert = require('node:assert/strict');

// Se ejecuta sobre el mismo visor real, abierto directamente o desde un recorrido.
async function verifyProfileReview(page, panelSelector = null) {
  const root = page.locator('#djPreview');
  const field = root.locator('[data-dj01-input="dj01-p1-r1-lunes"]');
  const profileBefore = await page.evaluate(() => JSON.stringify(inst));
  const panelBefore = panelSelector ? await page.locator(panelSelector).evaluate(el => el.innerHTML) : null;
  const original = await field.inputValue();
  await field.fill('06:00 a 06:40');
  assert.equal(await root.locator('.dj01-profile-time').count(), 1);
  assert.equal(await root.locator('.dj01-profile-row').count(), 11);
  assert.ok(await field.getAttribute('aria-describedby'));
  assert.match(await root.locator('[data-dj01-profile-review]').innerText(), /aviso.*en el formulario/);
  assert.equal(await root.locator('.dj01-profile-review-card').count(), 0, 'no hay tarjetas ni hoja de verificación');
  assert.equal(await page.evaluate(() => JSON.stringify(inst)), profileBefore, 'editar en el PDF no modifica el perfil');
  if (panelSelector) assert.equal(await page.locator(panelSelector).evaluate(el => el.innerHTML), panelBefore, 'las marcas no reconstruyen ni cambian el panel lateral');

  const popup = page.locator('.dj01-review-popup');
  await root.locator('.dj01-review-row-alert').first().click();
  await popup.locator('[data-dj01-review-action="accept"]').click();
  assert.equal(await root.locator('.dj01-profile-time').count(), 0);
  assert.equal(await field.inputValue(), '06:00 a 06:40', 'confirmar conserva la corrección');
  if (panelSelector) assert.equal(await page.locator(panelSelector).evaluate(el => el.innerHTML), panelBefore, 'confirmar no cambia pasos ni progreso');
  await root.locator('[data-dj01-review-action="open"]').click();
  await popup.locator('[data-dj01-review-action="reopen"]').click();
  assert.equal(await root.locator('.dj01-profile-time').count(), 1);

  await page.emulateMedia({ media: 'print' });
  assert.equal(await root.locator('[data-dj01-profile-review]').evaluate(el => getComputedStyle(el).display), 'none');
  assert.equal(await root.locator('.dj01-profile-time').evaluate(el => getComputedStyle(el).backgroundColor), 'rgba(0, 0, 0, 0)');
  await page.emulateMedia({ media: 'screen' });
  await root.locator('[data-dj01-review-action="open"]').click();
  await page.keyboard.press('Escape');
  assert.equal(await popup.isVisible(), false, 'Escape cierra sin cambiar datos');
  await root.locator('[data-dj01-review-action="open"]').click();
  await popup.locator('[data-dj01-review-action="edit"]').click();
  await popup.locator('[data-dj01-review-field]').fill(original);
  await popup.locator('button[type="submit"]').click();
  assert.equal(await root.locator('[data-dj01-input="dj01-p1-r1-lunes"]').inputValue(), original);
  assert.equal(await root.locator('.dj01-profile-time').count(), 0);
  assert.equal(await page.evaluate(() => JSON.stringify(inst)), profileBefore, 'restaurar tampoco modifica el perfil');

  // El acceso al perfil es explícito y permite regresar a la misma declaración.
  await root.locator('[data-dj01-input="dj01-p1-r1-lunes"]').fill('06:00 a 06:40');
  await root.locator('.dj01-review-row-alert').first().click();
  await popup.locator('[data-dj01-review-action="profile"]').click();
  assert.equal(await page.locator('#profile').isVisible(), true);
  await page.locator('[data-dj01-review-return]').click();
  await page.waitForSelector('#dj:not(.hide) [data-dj01-input="dj01-p1-r1-lunes"]');
  assert.equal(await root.locator('[data-dj01-input="dj01-p1-r1-lunes"]').inputValue(), '06:00 a 06:40', 'volver conserva lo escrito');
  if (panelSelector) assert.equal(await page.locator(panelSelector).isVisible(), true, 'el recorrido conserva su panel al volver');
  await root.locator('[data-dj01-review-action="open"]').click();
  await popup.locator('[data-dj01-review-action="restore"]').click();
}
module.exports = { verifyProfileReview };
