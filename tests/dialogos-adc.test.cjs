const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {chromium}=require(path.join(os.homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));

test('Los módulos propios usan el servicio ADC sin llamadas a diálogos nativos',()=>{
 const root=path.resolve(__dirname,'../assets/js');
 function inspect(directory){for(const entry of fs.readdirSync(directory,{withFileTypes:true})){
  const file=path.join(directory,entry.name);if(entry.isDirectory()){inspect(file);continue;}
  if(!entry.name.endsWith('.js')||entry.name==='supabase-runtime.js')continue;
  assert.doesNotMatch(fs.readFileSync(file,'utf8'),/(?<![\w.])(?:window\.)?(?:alert|confirm|prompt)\s*\(/,path.relative(root,file));
 }}inspect(root);
});

test('Diálogos ADC: cancelar, confirmar, teclado, cola, cuenta y perfil',{timeout:90000},async()=>{
 const server=require('../tools/motor01-preview.cjs').createMotor01Server();await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[],native=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>{native.push(d.message());d.dismiss()});
  await page.route(/^https:\/\//,r=>r.abort());
  await page.route('**/assets/datos/ajustes-pagina.json',r=>r.fulfill({json:require('../assets/js/editor/ajustes-proyecto-datos.js').empty()}));
  const base=`http://127.0.0.1:${server.address().port}/adc/`;
  await page.goto(base+'index.html?adc-preview=1');await page.locator('#tabP').click();
  await page.evaluate(()=>{inst=[];nextId=1;addInst({name:'Escuela de prueba'});addEntry(1);inst[0].entries[0].subject='Historia';render()});
  const original=await page.evaluate(()=>JSON.stringify(inst));
  const remove=page.locator('button[onclick="delInst(1)"]'),dialog=page.locator('.adc-dialog');
  await remove.click();assert.equal(await page.evaluate(()=>JSON.stringify(inst)),original);
  assert.equal(await dialog.getByRole('heading').innerText(),'¿Eliminar institución?');
  assert.equal(await page.evaluate(()=>document.activeElement.textContent),'Cancelar');
  await page.keyboard.press('Shift+Tab');assert.equal(await page.evaluate(()=>document.activeElement.textContent),'Eliminar institución');
  await page.keyboard.press('Tab');assert.equal(await page.evaluate(()=>document.activeElement.textContent),'Cancelar');
  await page.keyboard.press('Escape');assert.equal(await dialog.count(),0);assert.equal(await page.evaluate(()=>JSON.stringify(inst)),original);
  assert.equal(await remove.evaluate(n=>n===document.activeElement),true);
  await remove.click();await dialog.getByRole('button',{name:'Eliminar institución',exact:true}).click();
  assert.equal(await page.evaluate(()=>inst.length),0);await page.locator('.adc-profile-undo').getByRole('button',{name:/Deshacer/}).click();
  assert.equal(await page.evaluate(()=>JSON.stringify(inst)),original);
  await page.evaluate(()=>{inst[0].entries[0].schedule=[1,0,0,0,0];inst[0].entries[0].djIntervals=[{day:0,start:'08:00',end:'08:40'}];render()});
  await page.locator('[data-pa]').click();await dialog.getByRole('button',{name:'Revisar horas',exact:true}).click();
  assert.equal(await page.evaluate(()=>inst[0].entries[0].djIntervals.length),1);
  await page.locator('[data-pa]').click();await dialog.getByRole('button',{name:'Agregar otro intervalo',exact:true}).click();
  assert.equal(await page.evaluate(()=>inst[0].entries[0].djIntervals.length),2);
  await page.evaluate(()=>{window.dialogResult='pending';adcDialogs.prompt('Texto <img src=x onerror=alert(1)>','Inicial').then(v=>window.dialogResult=v)});
  assert.equal(await dialog.locator('img').count(),0);await dialog.locator('input').fill('Dato corregido');await page.keyboard.press('Enter');
  assert.equal(await page.evaluate(()=>window.dialogResult),'Dato corregido');
  await page.evaluate(()=>{window.dialogResult='pending';adcDialogs.prompt('Dato opcional').then(v=>window.dialogResult=v)});await page.keyboard.press('Escape');assert.equal(await page.evaluate(()=>window.dialogResult),null);
  await page.evaluate(()=>{adcDialogs.alert('Primero');adcDialogs.alert('Segundo')});assert.equal(await dialog.locator('.adc-dialog-message').innerText(),'Primero');await dialog.getByRole('button',{name:'Entendido'}).click();assert.equal(await dialog.locator('.adc-dialog-message').innerText(),'Segundo');await dialog.getByRole('button',{name:'Entendido'}).click();
  await page.evaluate(()=>{window.dialogResult='pending';adcDialogs.confirm('Acción pendiente').then(v=>window.dialogResult=v);adcDialogs.alert('Otro aviso');window.dispatchEvent(new Event('adc:account-locked'))});
  assert.equal(await dialog.count(),0);assert.equal(await page.evaluate(()=>window.dialogResult),false);
  await page.reload();await page.locator('#tabP').click();await page.evaluate(()=>{inst=[];nextId=1;addInst({name:'Escuela de prueba'});addEntry(1)});
  fs.mkdirSync('output/dialogos-adc',{recursive:true});
  for(const width of [1440,390])for(const theme of ['light','dark']){
   await page.setViewportSize({width,height:1000});await page.evaluate(t=>document.documentElement.dataset.theme=t,theme);
   await remove.click();const box=await dialog.boundingBox();assert.ok(box.x>=0&&box.x+box.width<=width);
   await page.screenshot({path:`output/dialogos-adc/${width}-${theme}.png`});await dialog.getByRole('button',{name:'Cancelar',exact:true}).click();
  }
  // La pantalla de acceso comparte el mismo servicio sin registrar nodos en Studio.
  await page.goto(base+'ADC_Ingreso_Editable.html');await page.evaluate(()=>{adcDialogs.alert('Aviso de prueba')}); // No esperar la decisión en evaluate.
  assert.equal(await dialog.count(),1);await dialog.getByRole('button',{name:'Entendido'}).click();
  assert.deepEqual(native,[]);assert.deepEqual(errors,[]);
 }finally{await browser.close();await new Promise(r=>server.close(r));}
});
