const {test}=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),os=require('node:os'),fs=require('node:fs');
const {chromium}=require(path.join(os.homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
test('Cuenta: menú fuera del overflow del encabezado, Light/Dark, móvil y cierres',{timeout:90000},async()=>{
 const server=require('../tools/motor01-preview.cjs').createMotor01Server();await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
  const page=await browser.newPage(),errors=[],output=fs.mkdtempSync(path.join(os.tmpdir(),'adc-cuenta-menu-'));
  page.on('pageerror',error=>errors.push(error.message));await page.route(/^https:\/\//,route=>route.abort());
  const base=`http://127.0.0.1:${server.address().port}/adc/`;
  await page.goto(base+'index.html?adc-preview=1&adc-inicio=1');
  const trigger=page.locator('#adcProfileBtn'),menu=page.locator('#adcProfileMenu');
  assert.equal(await menu.evaluate(node=>node.parentElement===document.body),true);
  for(const width of [280,320,390,768,1024,1440])for(const theme of ['light','dark']){
   await page.setViewportSize({width,height:900});await page.evaluate(theme=>document.documentElement.dataset.theme=theme,theme);
   const headerBefore=await page.locator('.adc-start-header').boundingBox(),avatarBefore=await trigger.boundingBox();
   await trigger.click();
   const box=await menu.boundingBox();assert.ok(box.x>=0&&box.x+box.width<=width&&box.y>=0&&box.y+box.height<=900,`${width}/${theme}: dentro del viewport`);
   assert.ok(box.y>=avatarBefore.y+avatarBefore.height,'Debajo del avatar');assert.ok(Math.abs(box.x+box.width-(avatarBefore.x+avatarBefore.width))<1,'Alineado a la derecha');
   assert.deepEqual(await page.locator('.adc-start-header').boundingBox(),headerBefore,'No cambia la altura ni la geometría del encabezado');
   assert.deepEqual(await trigger.boundingBox(),avatarBefore,'No cambia el avatar');
   assert.equal(await page.locator('.adc-start-masthead').evaluate(node=>node.scrollHeight>node.clientHeight+1),false,'El menú no genera scroll vertical dentro del encabezado');
   assert.equal(await menu.evaluate(node=>getComputedStyle(node).position),'fixed');
   assert.equal(await menu.evaluate(node=>getComputedStyle(node).font),'13px system-ui','Conserva la tipografía que heredaba de la cuenta');
   assert.equal(await page.locator('#adcLogoutBtn').evaluate(node=>getComputedStyle(node).padding),'8px 14px','Conserva el estilo original de las opciones');
   assert.ok(Number(await menu.evaluate(node=>getComputedStyle(node).zIndex))>1100);
   assert.equal(await menu.evaluate(node=>document.elementFromPoint(node.getBoundingClientRect().x+20,node.getBoundingClientRect().bottom-10)?.closest('#adcProfileMenu')===node),true,'El menú recibe clics por encima del contenido');
   assert.equal(await menu.evaluate(node=>getComputedStyle(node).backgroundColor),theme==='light'?'rgb(241, 245, 251)':'rgb(25, 46, 75)');
   if([390,1440].includes(width))await page.screenshot({path:path.join(output,`${width}-${theme}.png`)});
   await page.keyboard.press('Escape');assert.equal(await menu.isVisible(),false);assert.equal(await trigger.evaluate(node=>node===document.activeElement),true);
  }
  await page.setViewportSize({width:1440,height:900});await trigger.click();await page.locator('#adcInicioTitle').click();assert.equal(await menu.isVisible(),false,'Cierra con clic afuera');
  await trigger.focus();await page.keyboard.press('Enter');await page.keyboard.press('Tab');assert.equal(await page.locator('#adcLogoutBtn').evaluate(node=>node===document.activeElement),true,'Tab entra al menú trasladado');
  await page.keyboard.press('Shift+Tab');assert.equal(await trigger.evaluate(node=>node===document.activeElement),true);assert.equal(await menu.isVisible(),true);
  await page.evaluate(()=>window.scrollTo(0,80));await page.waitForTimeout(50);
  let anchor=await trigger.boundingBox(),box=await menu.boundingBox();assert.ok(Math.abs(box.x+box.width-anchor.x-anchor.width)<1);
  await page.setViewportSize({width:390,height:500});anchor=await trigger.boundingBox();box=await menu.boundingBox();assert.ok(box.x>=0&&box.x+box.width<=390&&box.y+box.height<=500,'Reubica al redimensionar abierto');
  await page.keyboard.press('Escape');
  // Misma función y los mismos nodos originales al crear la cuenta autenticada.
  await page.evaluate(()=>{
   document.getElementById('adcProfileBtn').remove();document.getElementById('adcProfileMenu').remove();
   const bar=document.getElementById('adcSessionBar'),sync=document.createElement('button'),logout=document.createElement('button');
   window.accountCalls=[];sync.textContent='Mis datos / sincronización';sync.onclick=()=>accountCalls.push('sync');logout.textContent='Cerrar sesión';logout.onclick=()=>accountCalls.push('logout');
   bar.append(sync,logout);window.originalAccountActions={sync,logout,syncHandler:sync.onclick,logoutHandler:logout.onclick};adcAccount.mount(bar,{email:'docente@example.test'});
  });
  await page.setViewportSize({width:390,height:240});await trigger.click();
  box=await menu.boundingBox();assert.ok(box.y>=0&&box.y+box.height<=240,'En poca altura el desplazamiento queda dentro del menú');
  await menu.evaluate(node=>{node.scrollTop=node.scrollHeight;node.dispatchEvent(new Event('scroll'))});
  assert.ok(await menu.evaluate(node=>node.scrollTop)>0,'Reubicar el menú no reinicia su desplazamiento');
  await page.setViewportSize({width:390,height:900});await page.keyboard.press('Escape');
  await trigger.click();await page.locator('#adcSyncBtn').click();assert.equal(await menu.isVisible(),false);
  await trigger.click();await page.locator('#adcLogoutBtn').click();assert.equal(await menu.isVisible(),false);
  assert.deepEqual(await page.evaluate(()=>accountCalls),['sync','logout']);
  assert.equal(await page.evaluate(()=>originalAccountActions.sync===document.getElementById('adcSyncBtn')&&originalAccountActions.syncHandler===originalAccountActions.sync.onclick&&originalAccountActions.logoutHandler===originalAccountActions.logout.onclick),true);
  await trigger.click();await page.locator('#adcLogoutBtn').focus();await page.keyboard.press('Tab');assert.equal(await menu.isVisible(),false,'Salir por teclado cierra el menú');
  assert.deepEqual(errors,[]);console.log('Capturas del menú de cuenta: '+output);
 }finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
});
