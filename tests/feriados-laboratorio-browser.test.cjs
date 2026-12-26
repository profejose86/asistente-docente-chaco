const {test}=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),os=require('node:os'),fs=require('node:fs');
const {chromium}=require(path.join(os.homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
test('API-FER-01: Admin, decisiones, recarga, bloqueo de cuenta y responsive',{timeout:90000},async()=>{
 const server=require('../tools/motor01-preview.cjs').createMotor01Server();await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
  const context=await browser.newContext({viewport:{width:1440,height:900}}),page=await context.newPage();
  await page.route(/^https:\/\//,route=>route.abort());
  await page.route('**/assets/datos/ajustes-pagina.json',route=>route.fulfill({json:require('../assets/js/editor/ajustes-proyecto-datos.js').empty()}));
  const report={schemaVersion:1,checkedAt:'2026-12-26T10:00:00Z',years:[{year:2026,ok:true,events:[],snapshot:{source:'https://api.argentinadatos.com/v1/feriados/2026',checkedAt:'2026-12-26T10:00:00Z',records:[{date:'2026-12-25',name:'Navidad',originalCategory:'inamovible'}]}}]};
  await page.route('**/assets/datos/feriados-experimental.json',route=>route.fulfill({json:report}));
  await page.addInitScript(()=>document.addEventListener('DOMContentLoaded',()=>{
   window.ferFixtureUser={id:'admin',admin:true};window.adcUserStorage={...window.adcUserStorage,scope:()=>window.ferFixtureUser?.id};
   window.adcAuth={mode:'supabase',ready:Promise.resolve(),user:async()=>window.ferFixtureUser,isAdminUser:user=>user?.admin===true};
  },{once:true}));
  const url=`http://127.0.0.1:${server.address().port}/adc/index.html?adc-preview=1&adc-inicio=1`;
  async function open(){await page.evaluate(()=>dispatchEvent(new CustomEvent('adc:auth-changed',{detail:{event:'SIGNED_IN'}})));await page.locator('#adcAdminTrigger').click();await page.locator('#adcAdminFeriadosTab').click();await page.locator('.adc-fer-card').waitFor();}
  await page.goto(url);await open();
  const card=page.locator('.adc-fer-card'),status=page.locator('#adcAdminFeriados [role=status]');
  await card.getByRole('button',{name:'Aprobar',exact:true}).click();await assert.doesNotReject(()=>status.filter({hasText:/fuente oficial/}).waitFor());
  await card.locator('input[type=url]').fill('https://www.argentina.gob.ar/feriados');await card.locator('input[type=checkbox]').check();await card.getByRole('button',{name:'Aprobar',exact:true}).click();
  await card.locator('.adc-fer-state').filter({hasText:'Aprobado'}).waitFor();
  const beforeReload=await page.evaluate(()=>adcUserStorage.getItem('adc_feriados_lab_decisions_v1'));
  assert.ok(beforeReload,'La aprobación se escribió');
  await page.reload();await open();assert.equal(await page.evaluate(()=>adcUserStorage.getItem('adc_feriados_lab_decisions_v1')),beforeReload);
  await card.locator('.adc-fer-state').filter({hasText:'Aprobado'}).waitFor();
  await card.getByRole('button',{name:'Descartar',exact:true}).click();await card.locator('.adc-fer-state').filter({hasText:'Descartado'}).waitFor();
  await card.getByRole('button',{name:'Mantener pendiente',exact:true}).click();await card.locator('.adc-fer-state').filter({hasText:'Pendiente'}).waitFor();
  const saved=await page.evaluate(()=>JSON.parse(adcUserStorage.getItem('adc_feriados_lab_decisions_v1')));assert.equal(Object.values(saved.records)[0].history.length,2);
  const event={id:'a'.repeat(64),kind:'modificado',before:report.years[0].snapshot.records[0],after:{...report.years[0].snapshot.records[0],name:'Dato corregido'},source:report.years[0].snapshot.source,detectedAt:report.checkedAt};report.years[0].events.push(event);
  await page.getByRole('button',{name:'Volver a cargar',exact:true}).click();
  await page.locator('[data-adc-notif-dot]').waitFor({state:'visible'});
  await page.locator('#adcNotifBtn').click();await page.getByRole('button',{name:'Revisar feriados',exact:true}).click();
  assert.equal(await page.locator('#adcNotifPanel').isVisible(),false);
  const eventCard=page.locator('.adc-fer-card').last();await eventCard.getByRole('button',{name:'Descartar',exact:true}).click();await page.locator('[data-adc-notif-dot]').waitFor({state:'hidden'});
  await eventCard.getByRole('button',{name:'Mantener pendiente',exact:true}).click();await page.locator('[data-adc-notif-dot]').waitFor({state:'visible'});
  await page.getByRole('button',{name:'Volver a cargar',exact:true}).click();await page.locator('.adc-fer-card').nth(1).waitFor();assert.equal(await page.locator('.adc-notif-live-items section').count(),1);
  const downloading=page.waitForEvent('download');await page.getByRole('button',{name:'Exportar decisiones',exact:true}).click();const download=await downloading;const backup=fs.readFileSync(await download.path(),'utf8');
  await eventCard.getByRole('button',{name:'Descartar',exact:true}).click();await page.locator('[data-adc-notif-dot]').waitFor({state:'hidden'});
  await page.locator('#adcAdminFeriados input[type=file]').setInputFiles({name:'respaldo.json',mimeType:'application/json',buffer:Buffer.from(backup)});
  await page.getByRole('button',{name:'Restaurar decisiones',exact:true}).click();await status.filter({hasText:'Respaldo recuperado'}).waitFor();await page.locator('[data-adc-notif-dot]').waitFor({state:'visible'});
  const incompatible=JSON.parse(backup);incompatible.ownerId='otra-cuenta';await page.locator('#adcAdminFeriados input[type=file]').setInputFiles({name:'invalido.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(incompatible))});await status.filter({hasText:'no corresponde a esta cuenta'}).waitFor();
  for(const width of [1440,390]){await page.setViewportSize({width,height:900});await page.evaluate(()=>document.documentElement.dataset.theme='dark');assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);await page.screenshot({path:`output/feriados-admin-${width}.png`,fullPage:true});}
  await page.evaluate(()=>{window.ferFixtureUser={id:'teacher',admin:false};dispatchEvent(new Event('adc:account-locked'));dispatchEvent(new CustomEvent('adc:auth-changed',{detail:{event:'SIGNED_IN',userId:'teacher',isAdmin:false}}));});
  assert.equal(await page.locator('#adcAdminFeriados').isVisible(),false);assert.equal(await page.locator('#adcAdminFeriadosTab').isVisible(),false);assert.equal(await page.evaluate(()=>adcNavigation.go('admin-feriados')),false);
  assert.equal(await page.locator('.adc-notif-live-items section').count(),0);
 }finally{await browser.close();server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
});
