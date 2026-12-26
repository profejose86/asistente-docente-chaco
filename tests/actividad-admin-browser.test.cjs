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
  const trigger=page.locator('#adcAdminTrigger'),menu=page.locator('#adcAdminMenu');
  const tab=page.locator('#adcAdminActivityTab');await trigger.waitFor({state:'visible'});
  assert.equal(await page.locator('.adc-main-nav #adcAdminActivityTab').count(),0);
  await trigger.click();assert.equal(await menu.isVisible(),true);
  await page.locator('#adcAdminSettings').focus();
  await page.evaluate(async()=>{for(const event of ['SIGNED_IN','TOKEN_REFRESHED','USER_UPDATED']){window.dispatchEvent(new CustomEvent('adc:auth-changed',{detail:{event,userId:activityFixtureUser.id,isAdmin:true}}));await new Promise(resolve=>setTimeout(resolve,0));}});
  assert.equal(await menu.isVisible(),true,'La renovación de la misma cuenta no cierra Admin');assert.equal(await page.locator('#adcAdminSettings').evaluate(e=>e===document.activeElement),true);
  assert.deepEqual(await menu.locator('button').allTextContents(),['⚙ Ajustes','Actividad de Usuarios','Formularios','Feriados nacionales · Laboratorio']);
  await page.keyboard.press('Escape');assert.equal(await menu.isVisible(),false);
  assert.equal(await trigger.getAttribute('aria-expanded'),'false');
  await trigger.press('ArrowDown');assert.equal(await page.locator('#adcAdminSettings').evaluate(node=>node===document.activeElement),true);
  await page.locator('#adcAdminSettings').press('ArrowDown');assert.equal(await tab.evaluate(node=>node===document.activeElement),true);
  await page.keyboard.press('Escape');
  await page.evaluate(()=>{window.adcEditorAccess={isAdmin:()=>true};document.getElementById('adcDesignGear').removeAttribute('data-adc-locked');});
  await trigger.click();await page.locator('#adcAdminSettings').click();
  await page.waitForFunction(()=>!document.getElementById('adcDesignPanel').hidden);
  assert.equal(await page.locator('#adcDesignGear').isVisible(),true,'La tuerquita original sigue disponible para mover Ajustes');
  await page.locator('#adcDesignGear').click();
  assert.equal(await page.locator('#adcDesignGear').isVisible(),false,'El acceso cerrado queda agrupado en Admin');
  await trigger.click();await tab.click();
  const panel=page.locator('#adcAdminActivity');await panel.locator('[data-activity-user]').selectOption('');
  await page.waitForFunction(()=>document.querySelector('[data-activity-content]')?.textContent.includes('Docente de prueba'));
  assert.match(await panel.innerText(),/Usuarios que ingresaron/);
  assert.match(await panel.locator('[data-activity-user]').innerText(),/Docente de prueba/);
  assert.match(await panel.locator('[data-activity-user]').innerText(),/Todos los usuarios/);
  assert.match(await panel.locator('[data-activity-content]').innerText(),/3 min/);
  assert.match(await panel.innerText(),/Descarga solicitada/);
  const preserved=await page.evaluate(async()=>{
   const content=document.querySelector('[data-activity-content]'),before=content.innerHTML;
   window.dispatchEvent(new CustomEvent('adc:auth-changed',{detail:{event:'TOKEN_REFRESHED',userId:activityFixtureUser.id,isAdmin:true}}));await new Promise(resolve=>setTimeout(resolve,0));
   return content===document.querySelector('[data-activity-content]')&&before===content.innerHTML&&!document.getElementById('adcAdminActivity').hidden;
  });assert.equal(preserved,true,'La revalidación no reconstruye la pantalla administrativa');
  await page.screenshot({path:path.join(__dirname,'../output/actividad-admin-desktop.png')});
  for(const width of [390,1440])for(const theme of ['light','dark']){
   await page.setViewportSize({width,height:900});await page.evaluate(value=>document.documentElement.dataset.theme=value,theme);
   assert.equal(await panel.evaluate(node=>node.scrollWidth<=node.clientWidth+1),true);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
   const [avatarBox,adminBox]=await Promise.all([page.locator('#adcProfileBtn').boundingBox(),trigger.boundingBox()]);
   assert.ok(adminBox.x>=avatarBox.x+avatarBox.width-1,'Admin a la derecha del avatar');
   assert.ok(width-adminBox.x-adminBox.width<=12,`Admin junto al margen derecho: ${JSON.stringify({width,adminBox})}`);
   await trigger.click();const menuBox=await menu.boundingBox();
   assert.ok(menuBox.x>=0&&menuBox.x+menuBox.width<=width+1);
   if(theme==='dark')await page.screenshot({path:path.join(__dirname,`../output/admin-menu-${width}.png`)});
   await page.keyboard.press('Escape');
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
