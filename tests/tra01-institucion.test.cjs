const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const os = require('node:os');
const { chromium } = require(path.join(os.homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));

test('Institución del recorrido: cancelar, solo DJ-01, toda la gestión y panel', { timeout: 90000 }, async () => {
  const server = require('../tools/motor01-preview.cjs').createMotor01Server();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const browser = await chromium.launch({ channel: 'chrome', headless: true });

  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
    const page = await context.newPage();
    page.setDefaultTimeout(15000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await context.route(/^https:\/\//, route => route.abort());
    await context.route('**/assets/datos/ajustes-pagina.json', route =>
      route.fulfill({ json: require('../assets/js/editor/ajustes-proyecto-datos.js').empty() })
    );

    const url = `http://127.0.0.1:${server.address().port}/adc/index.html?adc-preview=1&adc-inicio=1&adc-motor01=incapacidad`;
    await page.goto(url);
    await page.evaluate(() => {
      adcSetSharedField('perfilApellidos', 'PRUEBA');
      adcSetSharedField('perfilNombres', 'ANA');
      adcSetSharedField('dni', '30123456');
      $('sexo').value = 'F';
      inst = [];
      addInst({
        name: 'IES Elegida',
        office: '1438',
        level: 'Superior',
        entries: [{
          type: 'asignatura',
          subject: 'Matemática',
          year: '1',
          division: '1',
          revista: 'Titular',
          turno: 'Mañana',
          schedule: [2, 2, 2, 2, 2, 0, 0],
          djIntervals: [0, 1, 2, 3, 4].map(day => ({ day, start: '08:00', end: '10:00' }))
        }]
      });
    });

    await page.locator('#adcTabTramites2').click();
    await page.locator('#adcTramitesNavMenu [data-adc-tramites-section=new]').click();
    await page.locator('[data-mt2-frequent]').getByRole('button', { name: 'Enfermedad o lesión común', exact: true }).click();
    const dialog = page.locator('#adcTramites2 .mt2-dialog');
    await page.locator('#adcMT2IllnessSchool').selectOption({ label: 'IES Elegida' });
    await dialog.getByRole('button', { name: 'Continuar', exact: true }).click();
    await page.locator('#adcMT2IllnessFrom').fill('2026-12-01');
    await page.locator('#adcMT2IllnessUntil').fill('2026-12-04');
    await dialog.getByRole('button', { name: 'Seguir', exact: true }).click();
    await dialog.getByRole('button', { name: 'Aceptar', exact: true }).click();
    await page.waitForFunction(() => document.body.dataset.adcMt2Dl01Ready === 'true');


    await page.evaluate(()=>{const school=structuredClone(inst[0]);delete school.id;school.name='Escuela Segunda';addInst(school);});
    await page.locator('[data-tra01-step-open="dj01"]').first().click();
    await require('./support/dj01-profile-review.cjs').verifyProfileReview(page, '#djTra01Mount');
    const field=()=>page.locator('#djSheet2 [data-dj01-input="dj01-p2-presentada"]');
    const request=()=>page.evaluate(()=>{adcDJ01Casilleros.requestPresentedAtValue(inst[1].name,String(inst[1].id));});
    const modal=page.locator('#adcTra01InstitutionDialog');
    await request();await modal.locator('[data-institution-cancel]').click();
    assert.equal(await field().inputValue(),'IES Elegida');
    await field().fill('Otra institucion escrita a mano');await field().press('Tab');
    await modal.waitFor({state:'visible'});
    assert.equal(await modal.locator('[data-institution-all]').isDisabled(),true);
    for(const width of [390,1440]){
      await page.setViewportSize({width,height:900});
      const box=await modal.boundingBox();
      assert.ok(box.x>=0&&box.x+box.width<=width+1);
    }
    await page.keyboard.press('Escape');
    assert.equal(await field().inputValue(),'IES Elegida');
    await request();await modal.locator('[data-institution-only]').click();
    assert.equal(await field().inputValue(),'Escuela Segunda');
    assert.equal(await page.evaluate(()=>adcMT2Documents.getIllnessDraft().snapshot.institution.name),'IES Elegida');
    assert.match(await page.locator('#djTra01Mount').innerText(),/esta DJ-01/);
    await page.evaluate(()=>adcDJ01Casilleros.applyDraftField('dj01-p2-presentada','IES Elegida'));
    await request();await modal.locator('[data-institution-all]').click();
    await modal.waitFor({state:'detached'});
    assert.equal(await page.evaluate(()=>adcMT2Documents.getIllnessDraft().snapshot.institution.name),'Escuela Segunda');
    assert.equal(await field().inputValue(),'Escuela Segunda');
    assert.equal(await page.evaluate(()=>djSnapshotRows()[0].institution),'Escuela Segunda');
    await page.locator('#djTra01Mount [data-tra01-management]').getByRole('button',{name:'Cambiar',exact:true}).click();
    await modal.locator('select').selectOption({label:'IES Elegida'});
    await modal.locator('[data-institution-all]').click();await modal.waitFor({state:'detached'});
    assert.equal(await field().inputValue(),'IES Elegida');
    assert.deepEqual(errors,[]);
  }finally{await browser.close();server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
});
