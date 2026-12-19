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
  assert.match(await root.locator('[data-dj01-profile-review]').innerText(), /diferencia.*para revisar/);
  assert.equal(await page.evaluate(() => JSON.stringify(inst)), profileBefore, 'editar en el PDF no modifica el perfil');
  if (panelSelector) assert.equal(await page.locator(panelSelector).evaluate(el => el.innerHTML), panelBefore, 'las marcas no reconstruyen ni cambian el panel lateral');

  await root.locator('[data-dj01-review-action="accept"]').first().click();
  assert.equal(await root.locator('.dj01-profile-time').count(), 0);
  assert.equal(await field.inputValue(), '06:00 a 06:40', 'confirmar conserva la corrección');
  if (panelSelector) assert.equal(await page.locator(panelSelector).evaluate(el => el.innerHTML), panelBefore, 'confirmar no cambia pasos ni progreso');
  await root.locator('[data-dj01-review-action="reopen"]').first().click();
  assert.equal(await root.locator('.dj01-profile-time').count(), 1);

  await page.emulateMedia({ media: 'print' });
  assert.equal(await root.locator('[data-dj01-profile-review]').evaluate(el => getComputedStyle(el).display), 'none');
  assert.equal(await root.locator('.dj01-profile-time').evaluate(el => getComputedStyle(el).backgroundColor), 'rgba(0, 0, 0, 0)');
  await page.emulateMedia({ media: 'screen' });
  await root.locator('[data-dj01-review-action="restore"]').first().click();
  assert.equal(await root.locator('[data-dj01-input="dj01-p1-r1-lunes"]').inputValue(), original);
  assert.equal(await root.locator('.dj01-profile-time').count(), 0);
  assert.equal(await page.evaluate(() => JSON.stringify(inst)), profileBefore, 'restaurar tampoco modifica el perfil');
}
module.exports = { verifyProfileReview };
