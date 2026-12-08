const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

test('DJ-01 conserva el autocompletado y elimina el panel duplicado de perfil', () => {
  const source = fs.readFileSync(path.resolve(__dirname, '../assets/js/tramites/dj01.js'), 'utf8');
  assert.doesNotMatch(source, /Datos de Mi perfil docente \(actualizados en vivo\)/);
  assert.doesNotMatch(source, /Actualizar en Mi perfil docente/);
  assert.match(source, /strip\.hidden\s*=\s*true/);
});

test('DJ-01 valida los datos obligatorios y conserva la acción originada', () => {
  const djSource = fs.readFileSync(path.resolve(__dirname, '../assets/js/tramites/dj01.js'), 'utf8');
  const casillerosSource = fs.readFileSync(path.resolve(__dirname, '../assets/js/tramites/dj01-casilleros.js'), 'utf8');
  assert.match(djSource, /Verificá esta información antes de continuar/);
  assert.match(djSource, /Podés ir a corregirlos o continuar con los datos actuales/);
  assert.match(djSource, /data-dj-validation-continue/);
  assert.match(djSource, /textContent\s*=\s*'Corregir'/);
  assert.match(djSource, /djValidationCallback/);
  assert.match(djSource, /DNI — Falta completar o verificar/);
  assert.match(djSource, /Clase — Información no disponible/);
  assert.match(djSource, /Presentada ante — Falta indicar la institución/);
  assert.match(casillerosSource, /window\.adcDJ01Validation\?\.run/);
  assert.match(casillerosSource, /window\.adcDJ01Validation\.run\(action/);
});
