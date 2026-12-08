const {test}=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path');
const os=require('node:os');
const {chromium}=require(path.join(os.homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));

test('DJ-01: continuar salidas incompletas y priorizar institución sin perder correcciones', {timeout:90000},async()=>{
 const server=require('../tools/motor01-preview.cjs').createMotor01Server();
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:1000}});
  await page.route(/^https:\/\//,route=>route.abort());
  await page.route('**/assets/datos/ajustes-pagina.json',route=>route.fulfill({json:require('../assets/js/editor/ajustes-proyecto-datos.js').empty()}));
  await page.goto(`http://127.0.0.1:${server.address().port}/adc/index.html?adc-preview=1&adc-inicio=1`);
  await page.evaluate(()=>{
   inst=[];
   for(const name of ['Escuela Primera','Escuela Elegida'])addInst({name,localidad:'Fontana',level:'Secundario',entries:[{type:'cargo',cargoName:'Preceptor',revista:'Titular',turno:'Mañana',schedule:[2,0,0,0,0,0,0]}]});
   adcMT2Documents.open('dj01');
   adcDJ01Casilleros.applyDraftField('dj01-p1-r1-cargo','Corrección primera');
   adcDJ01Casilleros.applyManagementContext({id:'gestion-1',dl01:{institutionId:inst[1].id}});
  });
  assert.equal(await page.locator('[data-dj01-input="dj01-p2-presentada"]').first().inputValue(),'Escuela Elegida');
  assert.deepEqual(await page.evaluate(()=>djSnapshotRows().map(row=>row.institution)),['Escuela Elegida','Escuela Primera']);
  assert.equal(await page.evaluate(()=>adcDJ01Casilleros.exportSnapshotState().values['dj01-p1-r2-cargo']),'Corrección primera');
  await page.evaluate(()=>{
   adcDJ01Casilleros.applyDraftField('dj01-p2-presentada','Corrección manual');
   adcDJ01Casilleros.applyManagementContext({id:'gestion-1',dl01:{institutionId:inst[1].id}});
  });
  assert.equal(await page.locator('[data-dj01-input="dj01-p2-presentada"]').first().inputValue(),'Corrección manual');
  const dialog=page.locator('.dj01-validation-backdrop');
  const action=name=>page.locator(`#dj [data-dj01-acc1-action="${name}"]`).first();
  await action('preview').click();
  await dialog.waitFor({state:'visible'});
  await dialog.locator('[data-dj-validation-cancel]').click();
  assert.equal(await page.locator('#djPdfPreview').isVisible(),false);
  await action('preview').click();
  await dialog.locator('[data-dj-validation-correct]').click();
  assert.equal(await dialog.isVisible(),false);
  await action('preview').click();
  await dialog.locator('[data-dj-validation-continue]').click();
  await page.locator('#djPdfPreview iframe').waitFor();
  await page.locator('[data-dj01-pdf-close]').click();
  await action('download').click();
  const download=page.waitForEvent('download');
  await dialog.locator('[data-dj-validation-continue]').click();
  assert.equal((await download).suggestedFilename(),'DJ-01-completado.pdf');
  await page.evaluate(()=>{window.printCalls=0;window.print=()=>window.printCalls++;});
  await action('print').click();
  await dialog.locator('[data-dj-validation-continue]').click();
  await page.locator('[data-dj01-confirm-action="accept"]').click();
  await page.waitForFunction(()=>window.printCalls===1);
 }finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
});
