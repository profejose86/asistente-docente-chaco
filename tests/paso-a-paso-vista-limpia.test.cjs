const {test}=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),os=require('node:os');
const {chromium}=require(path.join(os.homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
test('Paso a paso: título, obligación, formulario sin ACC1 y regreso con guardado',{timeout:90000},async()=>{
 const server=require('../tools/motor01-preview.cjs').createMotor01Server();await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.route(/^https:\/\//,r=>r.abort());
  await page.goto(`http://127.0.0.1:${server.address().port}/adc/index.html?adc-preview=1&adc-inicio=1`);
  await page.evaluate(()=>{adcSetSharedField('perfilApellidos','PRUEBA');adcSetSharedField('perfilNombres','ANA');adcSetSharedField('dni','30123456');$('sexo').value='F';inst=[];addInst({name:'IES de prueba',office:'1438',level:'Superior',entries:[{type:'asignatura',subject:'Historia',year:'2',division:'1',revista:'Titular',turno:'Mañana',schedule:[2,2,2,2,2,0,0]}]});});
  await page.evaluate(()=>adcMT2Documents.openIllness({institutionId:inst[0].id,from:'2026-12-15',until:'2026-12-15',presentation:'2026-12-16'}));
  const title=page.locator('#adcMT2DL01Title'),box=page.locator('[data-adc-obligation]:visible'),exit=page.locator('#adcStepSaveExit');
  assert.equal(await title.innerText(),'Enfermedad o Lesión Común (Formulario DL-01)');
  assert.ok((await title.boundingBox()).y+(await title.boundingBox()).height<=(await box.boundingBox()).y);
  assert.equal(await page.locator('.adc-mt2-document-back').isVisible(),false);
  await box.locator('textarea').fill('Mesas de diciembre');
  // Guardar y volver también aplica una obligación editada que aún no se confirmó.
  await exit.click();await page.waitForFunction(()=>document.getElementById('adcTramites2').dataset.mt2View==='guided');
  assert.equal(await page.evaluate(()=>adcMotor01Drafts.load('dl01-mt2').state.snapshot.fields.obligacion),'Mesas de diciembre');
  assert.equal(await exit.isVisible(),false);
  await page.evaluate(()=>adcMT2Documents.openPendingIllness());await page.waitForSelector('#adcMT2DL01Pages canvas');
  for(const position of ['top','bottom'])assert.equal(await page.locator(`[data-dl01-acc1-${position}]`).isVisible(),false);
  assert.equal(await box.locator('textarea').inputValue(),'Mesas de diciembre');
  assert.equal(await exit.innerText(),'Guardar y Volver a Mis Trámites Comenzados');
  assert.equal(await page.locator('#adcMT2DL01Region .mt2-tra01-exit-btn').isVisible(),false);
  const coordinates=await exit.boundingBox(),formBox=await page.locator('#adcMT2DL01Workspace').boundingBox();
  assert.ok(coordinates.y+coordinates.height<=formBox.y+1&&formBox.y-(coordinates.y+coordinates.height)<=16,`Arriba de la caja del formulario (${JSON.stringify({coordinates,formBox})})`);
  assert.ok(Math.abs((coordinates.x+coordinates.width)-(formBox.x+formBox.width))<=2,`Alineado al margen derecho (${JSON.stringify({coordinates,formBox})})`);
  for(const width of [1440,390]){await page.setViewportSize({width,height:1000});await box.scrollIntoViewIfNeeded();assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);await page.screenshot({path:`output/paso-limpio-${width}.png`});}
  await page.setViewportSize({width:1440,height:1000});
  await page.evaluate(()=>adcTra01Panel.openStepById('dj01'));
  await page.waitForSelector('#dj:not(.hide)');
  assert.equal(await page.locator('#dj [data-dj01-acc1]').first().isVisible(),false);
  const djExit=await exit.boundingBox(),djBox=await page.locator('#dj > section').boundingBox();
  assert.ok(djExit.y+djExit.height<=djBox.y+1&&Math.abs((djExit.x+djExit.width)-(djBox.x+djBox.width))<=2,`DJ-01 alineado arriba a la derecha (${JSON.stringify({djExit,djBox})})`);
  await exit.click();await page.waitForFunction(()=>document.getElementById('adcTramites2').dataset.mt2View==='guided');
  assert.ok(await page.evaluate(()=>adcDJ01Drafts.list().length)>0,'El regreso guarda y verifica el borrador DJ-01');
  assert.deepEqual(errors,[]);
 }finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
});
