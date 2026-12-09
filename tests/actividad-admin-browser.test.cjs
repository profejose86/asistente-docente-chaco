const {test}=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),os=require('node:os');
const {chromium}=require(path.join(os.homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));

test('Actividad admin: tarjetas, responsive, autorización y descarte de respuestas de otra cuenta',{timeout:90000},async()=>{
 const server=require('../tools/motor01-preview.cjs').createMotor01Server();await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
  const context=await browser.newContext({viewport:{width:1440,height:1000}}),page=await context.newPage();
  await page.route(/^https:\/\//,route=>route.abort());
  await page.route('**/assets/datos/ajustes-pagina.json',route=>route.fulfill({json:require('../assets/js/editor/ajustes-proyecto-datos.js').empty()}));
  await page.addInitScript(()=>{
   document.addEventListener('DOMContentLoaded',()=>{
    window.activityFixtureUser={id:'admin',email:'admin@example.test',admin:true};
    window.activityWrites=[];
    const user=()=>Promise.resolve(window.activityFixtureUser);
    window.adcUserStorage.scope=()=>window.activityFixtureUser?.id;
    window.adcAuth={mode:'supabase',ready:Promise.resolve(),user,isAdminUser:u=>u?.admin===true,activity:{
     enabled:async()=>true,
     write:async(...args)=>window.activityWrites.push(args),
     report:async()=>{
      if(window.waitForActivity)return new Promise(resolve=>window.resolveActivity=resolve);
      return {generated_at:'2026-12-09T15:00:00Z',enabled:true,users:[{owner_id:'teacher',email:'docente@example.test',display_name:'Docente de prueba',accesses:2,active_seconds:180,online:true,last_seen:'2026-12-09T14:59:00Z'}],events:[{owner_id:'teacher',email:'docente@example.test',action:'download_requested',target:'dj',occurred_at:'2026-12-09T14:58:00Z'}],totals:{download_requested:1}};
     }
    }};
   },{once:true});
  });
  await page.goto(`http://127.0.0.1:${server.address().port}/adc/index.html?adc-preview=1&adc-inicio=1`);
  // La fachada de demostración mantiene autenticación independiente; el fixture sólo prueba el panel.
  await page.evaluate(()=>window.dispatchEvent(new CustomEvent('adc:auth-changed',{detail:{event:'SIGNED_IN'}})));
  const tab=page.locator('#adcAdminActivityTab');await tab.waitFor({state:'visible'});await tab.click();
  const panel=page.locator('#adcAdminActivity');await panel.locator('[data-activity-user]').selectOption('');
  await page.waitForFunction(()=>document.querySelector('[data-activity-content]')?.textContent.includes('Docente de prueba'));
  assert.match(await panel.innerText(),/Usuarios que ingresaron/);
  assert.match(await panel.locator('[data-activity-user]').innerText(),/Docente de prueba/);
  assert.match(await panel.locator('[data-activity-user]').innerText(),/Todos los usuarios/);
  assert.match(await panel.locator('[data-activity-content]').innerText(),/3 min/);
  assert.match(await panel.innerText(),/Descarga solicitada/);
  await page.screenshot({path:path.join(__dirname,'../output/actividad-admin-desktop.png')});
  for(const width of [390,1440])for(const theme of ['light','dark']){
   await page.setViewportSize({width,height:900});await page.evaluate(value=>document.documentElement.dataset.theme=value,theme);
   assert.equal(await panel.evaluate(node=>node.scrollWidth<=node.clientWidth+1),true);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
   if(width===390&&theme==='dark')await page.screenshot({path:path.join(__dirname,'../output/actividad-admin-mobile.png')});
  }
  await page.evaluate(()=>{window.waitForActivity=true;});
  await panel.locator('[data-activity-refresh]').click();
  await page.waitForFunction(()=>typeof window.resolveActivity==='function');
  await page.evaluate(()=>{window.activityFixtureUser={id:'other',admin:false};window.dispatchEvent(new Event('adc:account-locked'));window.resolveActivity({users:[{email:'no-debe-aparecer@example.test'}]});});
  assert.equal(await tab.isVisible(),false);assert.equal(await panel.isVisible(),false);
  assert.doesNotMatch(await panel.innerText(),/no-debe-aparecer/);
  assert.equal(await page.evaluate(()=>adcNavigation.go('admin-activity')),false);
 }finally{await browser.close();server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
});
