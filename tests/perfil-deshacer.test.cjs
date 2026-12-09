const {test}=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path'),os=require('node:os'),fs=require('node:fs');
const {chromium}=require(path.join(os.homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
test('Perfil: deshacer independiente, orden, horarios, expiración y cuenta',{timeout:90000},async()=>{
 const server=require('../tools/motor01-preview.cjs').createMotor01Server();await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
 const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
 await page.route(/^https:\/\//,r=>r.abort());
 await page.route('**/assets/datos/ajustes-pagina.json',r=>r.fulfill({json:require('../assets/js/editor/ajustes-proyecto-datos.js').empty()}));
 await page.goto(`http://127.0.0.1:${server.address().port}/adc/index.html?adc-preview=1`);await page.locator('#tabP').click();
 await page.evaluate(()=>{inst=[];nextId=1;addInst({name:'Escuela de prueba'});for(let n=0;n<3;n++){addEntry(1);inst[0].entries[n].subject=['Inglés','Historia','Geografía'][n];}inst[0].entries[0].djIntervals=[{day:0,start:'07:30',end:'08:10'},{day:1,start:'09:00',end:'09:40'}];render();});
 const original=await page.evaluate(()=>JSON.stringify(inst));
 await page.evaluate(()=>{delEntry(1,0);delEntry(1,0);});
 assert.equal(await page.locator('.adc-profile-undo').count(),2);
 await page.locator('.adc-profile-undo button').filter({hasText:'Deshacer'}).last().click();
 await page.locator('.adc-profile-undo button').filter({hasText:'Deshacer'}).click();
 assert.equal(await page.evaluate(()=>JSON.stringify(inst)),original);
 const uid=await page.evaluate(()=>inst[0].entries[0].djUid);
 await page.locator(`[data-pr="${uid}"]`).first().click();
 assert.equal(await page.locator(`[data-profile-schedule="${uid}"] .adc-profile-undo`).count(),1);
 await page.locator('.adc-profile-undo button').filter({hasText:'Deshacer'}).click();
 assert.equal(await page.evaluate(()=>JSON.stringify(inst)),original);
 await page.locator('button[onclick="delInst(1)"]').click();
 await page.locator('.adc-dialog button[type="submit"]').click();
 assert.equal(await page.locator('.adc-profile-undo').count(),1);
 await page.locator('.adc-profile-undo button').filter({hasText:'Deshacer'}).click();
 assert.equal(await page.evaluate(()=>JSON.stringify(inst)),original);
 assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('adc_v08')).inst),JSON.parse(original));
 // Reloj controlado: pausa por foco y cursor, y vencimiento tras salir.
 await page.clock.install();await page.evaluate(()=>delEntry(1,1));
 const undo=page.locator('.adc-profile-undo button').filter({hasText:'Deshacer'});await undo.focus();await page.clock.fastForward(21000);assert.equal(await undo.count(),1);
 await page.locator('#tabP').focus();await page.locator('#tabP').hover();await page.clock.fastForward(21000);assert.equal(await page.locator('.adc-profile-undo').count(),0);
 await page.evaluate(()=>delEntry(1,0));await page.locator('.adc-profile-undo').hover();await page.clock.fastForward(21000);assert.equal(await page.locator('.adc-profile-undo').count(),1);
 await page.locator('#tabP').hover();await page.clock.fastForward(21000);assert.equal(await page.locator('.adc-profile-undo').count(),0);
 await page.evaluate(()=>delEntry(1,0));await page.evaluate(()=>window.dispatchEvent(new Event('adc:account-locked')));assert.equal(await page.locator('.adc-profile-undo').count(),0);
 await page.clock.resume();await page.reload();await page.locator('#tabP').click();
 await page.evaluate(()=>{inst=[];nextId=1;addInst({name:'Escuela de prueba'});addEntry(1);profileIntervalAdd(inst[0].entries[0].djUid);profileIntervalRemove(inst[0].entries[0].djUid,0);});
 fs.mkdirSync('output/perfil-deshacer',{recursive:true});
 for(const width of [1440,390])for(const theme of ['light','dark']){await page.setViewportSize({width,height:1000});await page.evaluate(t=>document.documentElement.dataset.theme=t,theme);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);await page.locator('[data-pa]').scrollIntoViewIfNeeded();await page.screenshot({path:`output/perfil-deshacer/${width}-${theme}.png`});}
 assert.deepEqual(errors,[]);
 }finally{await browser.close();await new Promise(r=>server.close(r));}
});
