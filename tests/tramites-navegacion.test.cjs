const {test}=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),os=require('node:os'),fs=require('node:fs');
const {chromium}=require(path.join(os.homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
test('Mis trámites: menú, jerarquía real, guardas, borradores y adaptación',{timeout:120000},async()=>{
 const server=require('../tools/motor01-preview.cjs').createMotor01Server();await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
  const page=await browser.newPage(),errors=[],output=fs.mkdtempSync(path.join(os.tmpdir(),'adc-tramites-nav-'));
  page.on('pageerror',error=>errors.push(error.message));await page.route(/^https:\/\//,route=>route.abort());
  await page.goto(`http://127.0.0.1:${server.address().port}/adc/index.html?adc-preview=1&adc-inicio=1&adc-motor01=incapacidad`);
  const trigger=page.locator('#adcTabTramites2'),menu=page.locator('#adcTramitesNavMenu'),crumb=page.locator('body > .wrap > .adc-tramites-breadcrumbs');
  const select=async id=>{await trigger.click();await menu.locator(`[data-adc-tramites-section=${id}]`).click()};
  for(const width of [280,390,768,1024,1440])for(const theme of ['light','dark']){
   await page.setViewportSize({width,height:900});await page.evaluate(theme=>document.documentElement.dataset.theme=theme,theme);
   await trigger.click();assert.equal(await menu.isVisible(),true);assert.equal(await menu.evaluate(el=>el.parentElement===document.querySelector('body > .wrap')),true);
   assert.equal(await menu.getByRole('button').count(),4);
   await page.locator('#adcTramites2Title').click();assert.equal(await menu.isVisible(),true);
   await page.keyboard.press('Escape');assert.equal(await menu.isVisible(),true);
   assert.equal(await crumb.evaluate(el=>getComputedStyle(el).fontSize),'12px');
   const boxes=await Promise.all([menu.boundingBox(),crumb.boundingBox(),page.locator('.adc-start-header').boundingBox()]);assert.ok(boxes[0].y>=boxes[2].y+boxes[2].height-1);assert.ok(boxes[1].y>=boxes[0].y+boxes[0].height-1);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
   if([390,1440].includes(width))await page.screenshot({path:path.join(output,`subtabs-${width}-${theme}.png`)});
  }
  await page.setViewportSize({width:1440,height:1000});await trigger.focus();await page.keyboard.press('ArrowDown');assert.equal(await menu.getByRole('button').first().evaluate(el=>el===document.activeElement),true);
  await page.keyboard.press('ArrowRight');await page.keyboard.press('ArrowRight');await page.keyboard.press('Enter');assert.equal(await page.locator('#adcTramites2').getAttribute('data-mt2-view'),'catalog');assert.equal(await menu.isVisible(),true);
  await page.locator('#adcTabInicio').click();assert.equal(await menu.isVisible(),false);await trigger.click();assert.equal(await menu.isVisible(),true);
  assert.match(await menu.locator('[data-adc-tramites-section=guided]').innerText(),/Trámites comenzados.*Seguí gestionando el trámite que ya empezaste/s);
  await select('guided');assert.equal(await page.locator('.mt2-dialog').isVisible(),true);assert.match(await page.locator('.mt2-dialog .adc-tramites-breadcrumbs').innerText(),/Trámites comenzados/);
  await page.locator('#adcMT2GuidedReason').selectOption({label:'Duelo'});await page.locator('.mt2-dialog').getByRole('button',{name:'Comenzar',exact:true}).click();assert.match(await page.locator('.mt2-dialog').innerText(),/Paso 1 de 4/);await page.locator('.mt2-dialog-close').click();
  await select('new');assert.equal(await page.locator('.mt2-view-tabs').isVisible(),false);assert.match(await crumb.innerText(),/Mis trámites.*Trámite Nuevo/s);
  for(const width of [390,1440]){await page.setViewportSize({width,height:1000});await page.screenshot({path:path.join(output,`tramite-nuevo-${width}.png`),fullPage:true});}await page.setViewportSize({width:1440,height:1000});
  await page.locator('[data-mt2-reason-category="Licencias por razones de salud"]').click();assert.match(await crumb.innerText(),/Licencias por razones de salud/);
  await page.locator('.mt2-category-reasons [data-mt2-reason="Enfermedad o lesión común"]').click();
  const dialog=page.locator('.mt2-dialog'),modalCrumb=dialog.locator('.adc-tramites-breadcrumbs');assert.match(await modalCrumb.innerText(),/Trámite Nuevo.*Licencias por razones de salud.*Enfermedad o lesión común/s);
  await modalCrumb.getByRole('button',{name:'Licencias por razones de salud',exact:true}).click();assert.equal(await dialog.isVisible(),false);assert.ok(await page.locator('.mt2-category-reasons button').count()>1);
  await select('catalog');await page.locator('[data-vpi-doc=dp01]').click();await page.waitForFunction(()=>adcMotor01Maestro.getDiagnostics()?.activeId==='dp01');assert.match(await crumb.innerText(),/Catálogo de Formularios.*DP-01.*Disposición de alta/s);
  await page.evaluate(()=>{window.rejectTrail=adcNavigation.registerGuard(next=>next!=='tramites2')});
  await crumb.getByRole('button',{name:'Catálogo de Formularios',exact:true}).click();assert.equal(await page.evaluate(()=>adcMotor01Maestro.getDiagnostics()?.activeId),'dp01','La guarda impide abandonar el documento');assert.match(await crumb.innerText(),/DP-01/);
  await page.evaluate(()=>rejectTrail());await crumb.getByRole('button',{name:'Catálogo de Formularios',exact:true}).click();await page.waitForFunction(()=>!adcMotor01Maestro.getDiagnostics()?.activeId);assert.doesNotMatch(await crumb.innerText(),/DP-01/);
  await page.evaluate(()=>adcUserStorage.setItem('adc-sc01-borrador-v1',JSON.stringify({motivo:'DATOS QUE SE CONSERVAN',_adcDraft:{savedAt:'2026-12-01T10:00:00.000Z'}})));
  await select('drafts');assert.match(await crumb.innerText(),/Mis Borradores/);await page.locator('[data-mt2-draft-id=sc01]').getByRole('button',{name:'Recuperar y seguir'}).click();assert.match(await crumb.innerText(),/Mis Borradores.*SC-01/s);
  const field=page.locator('#adcSC01Sheet [name=motivo]');assert.equal(await field.inputValue(),'DATOS QUE SE CONSERVAN');await field.fill('EDICIÓN CONSERVADA');
  const saved=await page.evaluate(()=>adcUserStorage.getItem('adc-sc01-borrador-v1'));
  await crumb.getByRole('button',{name:'Mis Borradores',exact:true}).click();assert.equal(await page.evaluate(()=>adcUserStorage.getItem('adc-sc01-borrador-v1')),saved,'Las migas no borran ni reescriben el borrador');
  await page.locator('[data-mt2-draft-id=sc01]').getByRole('button',{name:'Recuperar y seguir'}).click();assert.equal(await field.inputValue(),'EDICIÓN CONSERVADA');
  for(const width of [390,1440]){await page.setViewportSize({width,height:900});for(const theme of ['light','dark']){await page.evaluate(theme=>document.documentElement.dataset.theme=theme,theme);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);await page.screenshot({path:path.join(output,`breadcrumb-${width}-${theme}.png`)});}}
  await select('new');await page.locator('[data-adc-start-pilot]').click();
  await page.evaluate(()=>{window.navOriginalStore=adcUserStorage;window.adcUserStorage={...adcUserStorage,setItem(){throw Error('Cuota simulada')}}});
  await page.locator('[data-adc-field=apellido]').fill('CAMBIO PROTEGIDO');await select('catalog');
  assert.equal(await page.locator('#adcOfficialForm').isVisible(),true);assert.equal(await page.locator('[data-adc-field=apellido]').inputValue(),'CAMBIO PROTEGIDO','El menú respeta la guarda real ante un fallo de guardado');
  assert.equal(await page.locator('#adcTramites2').isVisible(),false);
  await page.evaluate(()=>window.adcUserStorage=navOriginalStore);await crumb.getByRole('button',{name:'Trámite Nuevo',exact:true}).click();assert.equal(await page.locator('#adcTramites2').isVisible(),true);
  assert.deepEqual(errors,[]);console.log('Capturas de navegación jerárquica: '+output);
 }finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
});
