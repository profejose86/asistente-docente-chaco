const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),vm=require('node:vm');
const {chromium}=require(path.join(os.homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
test('Niveles: preferencia local aislada entre cuentas y excluida de sincronización',()=>{
 const map=new Map(),localStorage={getItem:key=>map.get(key)||null,setItem:(key,value)=>map.set(key,value),removeItem:key=>map.delete(key)},sessionStorage={...localStorage,getItem:()=>null,setItem(){},removeItem(){}};
 const context={localStorage,sessionStorage,adcConfig:{authMode:'supabase'},dispatchEvent(){},CustomEvent:class{}};context.window=context;
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../assets/js/servicios/almacenamiento-usuario.js'),'utf8'),context);
 const store=context.adcUserStorage,key='adc_calendar_levels_v1';
 store.bind('11111111-1111-4111-8111-111111111111');store.setItem(key,JSON.stringify({levels:['inicial','superior'],institutional:false}));
 assert.equal(store.syncable(key),false);
 store.bind('22222222-2222-4222-8222-222222222222');assert.equal(store.getItem(key),null);
 store.bind('11111111-1111-4111-8111-111111111111');assert.deepEqual(JSON.parse(store.getItem(key)).levels,['inicial','superior']);
});
test('Calendarios por nivel: fechas civiles, fuentes y rectificaciones oficiales',()=>{
 const context={window:{}};vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../assets/datos/calendario-escolar-2026.js'),'utf8'),context);
 const data=context.window.adcSchoolCalendar2026;
 for(const level of data.levels)assert.ok(data.events.filter(event=>event.level===level.id).length>25);
 for(const event of data.events){assert.ok(event.end>=event.start);for(const day of [event.start,event.end])assert.equal(new Date(day+'T12:00:00Z').toISOString().slice(0,10),day);assert.match(event.source,/^https:\/\/dirdocumentacion\.educacion\.chaco\.gob\.ar\//);}
 const secondary=data.events.filter(event=>event.level==='secundario');
 assert.ok(secondary.some(event=>event.start==='2026-02-25'&&event.end==='2026-03-10'&&event.source.includes('945_')));
 assert.ok(secondary.some(event=>event.start==='2026-03-11'&&event.end==='2026-03-13'&&event.source.includes('1027_')));
 assert.ok(secondary.some(event=>event.start==='2026-11-27'&&/Cuatrimestre/.test(event.label)));
 assert.ok(secondary.some(event=>event.start==='2026-04-06'&&event.source.includes('01433')));
 assert.ok(data.pending.some(event=>event.reason.includes('16-10')));
});
test('Agenda: multiselección, meses, notas personales, persistencia y móvil',{timeout:60000},async()=>{
 const server=require('../tools/motor01-preview.cjs').createMotor01Server();await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.route(/^https:\/\//,route=>route.abort());
  await page.route('**/assets/datos/ajustes-pagina.json',route=>route.fulfill({json:require('../assets/js/editor/ajustes-proyecto-datos.js').empty()}));
  await page.goto(`http://127.0.0.1:${server.address().port}/adc/index.html?adc-preview=1&adc-inicio=1`);
  await page.evaluate(()=>{tab('calendar');adcCalendarSelect('2026-12-01')});
  const level=id=>page.locator(`[data-adc-calendar-level="${id}"]`),agenda=page.locator('#adcCalAgenda');
  assert.equal(await page.locator('[data-adc-calendar-level]').count(),4);
  assert.match(await page.locator('.adc-cal-level-notes').innerText(),/Elegí uno o varios niveles/);
  const note=agenda.locator('textarea').first();await note.fill('Nota personal conservada');
  const originalNote=await page.evaluate(()=>adcUserStorage.getItem('adc_calendar_2026_personal_v1'));
  await level('inicial').check();assert.match(await agenda.innerText(),/Nivel Inicial/);assert.doesNotMatch(await agenda.innerText(),/Nivel Primario ·/);
  await level('primario').check();assert.match(await agenda.innerText(),/Nivel Inicial/);assert.match(await agenda.innerText(),/Nivel Primario/);
  assert.equal(await note.inputValue(),'Nota personal conservada');
  assert.equal(await page.evaluate(()=>adcUserStorage.getItem('adc_calendar_2026_personal_v1')),originalNote);
  await level('inicial').uncheck();assert.doesNotMatch(await agenda.innerText(),/Nivel Inicial ·/);
  await page.evaluate(()=>adcCalendarSelect('2026-04-16'));await level('secundario').check();assert.match(await page.locator('.adc-cal-level-notes').innerText(),/16-10/);
  await page.reload();await page.evaluate(()=>tab('calendar'));assert.equal(await level('primario').isChecked(),true);assert.equal(await level('secundario').isChecked(),true);
  await page.evaluate(()=>adcOpenSchoolMonth(2026,11));await level('superior').check();assert.equal(await page.locator('#adcCalMonth').isVisible(),true);assert.match(await page.locator('#adcCalMonth').innerText(),/Nivel Superior/);
  await page.evaluate(()=>adcCalendarSelect('2026-12-01'));
  const output=fs.mkdtempSync(path.join(os.tmpdir(),'adc-calendario-niveles-'));await page.screenshot({path:path.join(output,'agenda-desktop.png'),fullPage:true});
  await page.setViewportSize({width:390,height:1000});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);await page.screenshot({path:path.join(output,'agenda-mobile.png'),fullPage:true});
  await page.evaluate(()=>window.dispatchEvent(new Event('adc:account-locked')));assert.equal(await page.locator('[data-adc-calendar-level]:checked').count(),0);
  assert.deepEqual(errors,[]);console.log('Capturas de Agenda: '+output);
 }finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
});
