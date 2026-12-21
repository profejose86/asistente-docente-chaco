const {test}=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),os=require('node:os');
const {chromium}=require(path.join(os.homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
test('DJ-02: fuentes 9–13 pt independientes del zoom y aviso accesible sin abreviar datos',{timeout:90000},async()=>{
 const server=require('../tools/dj02-tipografia-preview.cjs').createTypographyPreviewServer();await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route(/^https:\/\//,r=>r.abort());
  await page.goto(`http://127.0.0.1:${server.address().port}/adc/index.html?adc-preview=1&adc-inicio=1`);
  const preview=page.locator('#dj02Preview'),info=preview.locator('.dj02-fit-info');
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  await info.first().waitFor({state:'visible',timeout:5000});
  const sizes=()=>preview.locator('.dj02-person').evaluateAll(nodes=>nodes.filter(n=>n.textContent.trim()).map(n=>parseFloat(n.style.fontSize)));
  const before=await sizes();assert.ok(before.every(pt=>pt>=9&&pt<=13),JSON.stringify(before));
  const stored=await page.evaluate(()=>adcUserStorage.getItem('adc_dj02_v1'));
  const zoom=page.locator('#dj02 .adc-pdf-navigation input');
  for(const value of ['50','150']){
   await zoom.evaluate((el,value)=>{el.value=value;el.dispatchEvent(new Event('input',{bubbles:true}));},value);
   await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
   assert.deepEqual(await sizes(),before,'El zoom no reduce el tamaño tipográfico de los datos');
  }
  const message='Puede escribir ud. misma/o el dato utilizando abreviaciones debido a que el tamaño del espacio no es suficiente';
  await info.first().click();
  assert.equal(await page.locator('#adcDialogMessage').textContent(),message);
  await page.getByRole('button',{name:'Entendido',exact:true}).click();
  assert.equal(await page.evaluate(()=>adcUserStorage.getItem('adc_dj02_v1')),stored,'El aviso no modifica ni abrevia datos');
  const field=preview.locator('[data-field=disposicion]').first();
  await field.fill('X'.repeat(90));
  await page.waitForFunction(()=>document.querySelector('#dj02Preview [data-field=disposicion]')?.dataset.dj02FitOverflow==='true');
  assert.equal(await field.evaluate(n=>n.style.fontSize),'9pt');
  await field.fill('123');
  await page.waitForFunction(()=>!document.querySelector('#dj02Preview [data-field=disposicion]')?.dataset.dj02FitOverflow);
  assert.equal(await field.locator('..').locator('.dj02-fit-info').count(),0,'El aviso se retira al corregir');
  await page.emulateMedia({media:'print'});
  await page.evaluate(()=>document.body.classList.add('dj02-print-mode'));
  assert.equal(await info.first().isVisible(),false,'La información no aparece en la impresión');
  assert.ok(await preview.locator('.dj02-person').first().evaluate(n=>parseFloat(getComputedStyle(n).fontSize)>=12),'Impresión conserva como mínimo 9 pt');
  assert.deepEqual(errors,[]);
 }finally{await browser.close();server.closeAllConnections();await new Promise(r=>server.close(r));}
});
