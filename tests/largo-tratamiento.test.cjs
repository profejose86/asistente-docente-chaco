const {test}=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),os=require('node:os');
const {chromium}=require(path.join(os.homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
test('TRA-01 largo: motivo aislado, cargos mixtos, fuentes, persistencia, salida y seguimiento sin datos clínicos',{timeout:120000},async()=>{
 const server=require('../tools/motor01-preview.cjs').createMotor01Server();await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());await page.route(/^https:\/\//,r=>r.abort());
  await page.goto(`http://127.0.0.1:${server.address().port}/adc/index.html?adc-preview=1&adc-inicio=1`);
  await page.evaluate(()=>{addInst({name:'Escuela Uno',entries:[{subject:'Matemática',revista:'Titular',course:'1 1'}]});addInst({name:'Escuela Dos',entries:[{subject:'Historia',revista:'Suplente',course:'2 1'}]});});
  const before=await page.evaluate(()=>JSON.stringify(inst));
  const dj02Before=await page.evaluate(()=>adcUserStorage.getItem('adc_dj02_v1'));
  await page.locator('#adcTabTramites2').click();await page.locator('[data-mt2-reason-category]').first().click();await page.locator('[data-mt2-reason="Enfermedad de largo tratamiento"]').click();
  const main=page.locator('#adcLongTreatment'),side=page.locator('#adcLongTreatmentSide');assert.equal(await main.isVisible(),true);
  await main.getByRole('button',{name:'Solicitar la licencia por primera vez',exact:true}).click();assert.equal(await side.locator('[role=progressbar]').getAttribute('aria-valuenow'),'0');
  assert.equal(await main.locator('input[type=file],textarea').count(),0);
  assert.match(await main.locator('[data-long-requirement=certificate]').innerText(),/Obligatorio verificado.*vigencia|Obligatorio verificado.*Vigencia/s);
  assert.match(await main.locator('[data-long-requirement=ol01]').innerText(),/Pendiente de verificación/);
  assert.equal(await page.evaluate(()=>adcUserStorage.syncable('adc_tra01_largo_v1')),false);
  const rows=main.locator('.adc-long-post');assert.equal(await rows.count(),2);
  await rows.nth(0).locator('input').check();await rows.nth(1).locator('input').check();await rows.nth(1).locator('select').selectOption('Interino');
  assert.equal(await rows.nth(0).locator('select').inputValue(),'Titular');assert.equal(await rows.nth(1).locator('select').inputValue(),'Interino');assert.equal(await page.evaluate(()=>JSON.stringify(inst)),before);
  const ol=main.locator('[data-long-requirement=ol01]');await ol.locator('input').check();await ol.getByRole('button',{name:'Abrir OL-01',exact:true}).click();assert.equal(await page.locator('#adcOL').isVisible(),true);assert.equal(await side.isVisible(),true);
  await side.getByRole('button',{name:'Confirmar documento preparado',exact:true}).click();
  let data=await page.evaluate(()=>JSON.parse(adcUserStorage.getItem('adc_tra01_largo_v1')));assert.equal(data.items[0].tasks.ol01.prepared,true);assert.equal(data.items[0].tasks.ol01.download,undefined);assert.equal(data.items[0].submitted,false);
  await side.getByRole('button',{name:'Continuar al siguiente documento',exact:true}).click();assert.equal(await main.isVisible(),true);
  for(const id of ['certificate','notify','request','complete'])await main.locator(`[data-long-requirement=${id}]`).getByRole('button',{name:'Confirmar paso externo realizado',exact:true}).click();
  assert.match(await main.innerText(),/Preparación completada/);
  await main.getByRole('button',{name:'Declarar presentación y dejar pendiente de resolución',exact:true}).click();assert.match(await side.innerText(),/Pendiente de resolución/);
  const saved=await page.evaluate(()=>adcUserStorage.getItem('adc_tra01_largo_v1'));assert.equal(JSON.parse(saved).items[0].submitted,true);
  assert.equal(await page.evaluate(()=>adcUserStorage.getItem('adc_dj02_v1')),dj02Before);
  for(const width of [390,768,1440]){await page.setViewportSize({width,height:1000});for(const theme of ['light','dark']){await page.evaluate(t=>document.documentElement.dataset.theme=t,theme);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);if(width!==768)await page.screenshot({path:path.join(os.tmpdir(),`adc-largo-${width}-${theme}.png`),fullPage:true});}}
  await page.evaluate(()=>{window.originalLongStore=adcUserStorage;window.adcUserStorage={...adcUserStorage,setItem(){throw Error('Cuota simulada');}};});
  await main.getByRole('button',{name:'Retirar declaración de presentación',exact:true}).click();assert.match(await main.locator('[role=status]').innerText(),/No se pudo guardar/);
  await page.evaluate(()=>window.adcUserStorage=originalLongStore);assert.equal(await page.evaluate(()=>adcUserStorage.getItem('adc_tra01_largo_v1')),saved);
  await page.reload();await page.evaluate(()=>adcLongTreatment.open());await main.getByRole('button',{name:'Consultar o continuar una solicitud iniciada',exact:true}).click();assert.match(await main.innerText(),/Pendiente de resolución/);
  await page.locator('[data-adc-tramites-section=new]').click();assert.equal(await main.isVisible(),false);
  await page.locator('[data-mt2-reason-category]').first().click();await page.locator('[data-mt2-reason="Tareas pasivas"]').click();assert.equal(await page.locator('.mt2-dialog').isVisible(),true);assert.equal(await side.isVisible(),false);
  await page.keyboard.press('Escape');await page.evaluate(()=>{window.dispatchEvent(new Event('adc:account-locked'));});assert.equal(await side.isVisible(),false);assert.equal(await main.locator('.adc-long-post').count(),0);
  await page.reload();await page.evaluate(()=>adcUserStorage.setItem('adc_tra01_largo_v1','copia incompatible'));await page.reload();await page.evaluate(()=>adcLongTreatment.open());assert.match(await main.locator('[role=status]').innerText(),/No se pudo leer/);assert.equal(await page.evaluate(()=>adcUserStorage.getItem('adc_tra01_largo_v1')),'copia incompatible');
  await page.evaluate(()=>adcUserStorage.setItem('adc_tra01_largo_v1',JSON.stringify({version:1,current:'',items:[]})));await page.reload();await page.evaluate(()=>adcLongTreatment.open());await main.getByRole('button',{name:'Consultar o continuar una solicitud iniciada',exact:true}).click();await main.getByRole('button',{name:'Declarar presentación y dejar pendiente de resolución',exact:true}).click();assert.match(await side.innerText(),/Pendiente de resolución/);assert.equal(await side.locator('[role=progressbar]').getAttribute('aria-valuenow'),'0');
  assert.deepEqual(errors,[]);
 }finally{await browser.close();server.closeAllConnections();await new Promise(r=>server.close(r));}
});
