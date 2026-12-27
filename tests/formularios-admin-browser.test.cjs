const {test}=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),os=require('node:os');
const {chromium}=require(path.join(os.homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
test('ADM-LIC-01 fase 1: permisos, lista, búsqueda, teclado, temas y móvil',{timeout:90000},async()=>{
 const server=require('../tools/motor01-preview.cjs').createMotor01Server();await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.route(/^https:\/\//,r=>r.abort());
  await page.route('**/assets/datos/ajustes-pagina.json',r=>r.fulfill({json:require('../assets/js/editor/ajustes-proyecto-datos.js').empty()}));
  await page.addInitScript(()=>document.addEventListener('DOMContentLoaded',()=>{
   if(!window.adcUserStorage)return;
   window.formsFixtureUser={id:'11111111-1111-4111-8111-111111111111',email:'admin@example.test',app_metadata:{adc_role:'admin'}};
   window.adcAuth={mode:'supabase',ready:Promise.resolve(),user:async()=>window.formsFixtureUser,isAdminUser:u=>u?.app_metadata?.adc_role==='admin'&&u.email==='admin@example.test'};
   window.adcUserStorage.bind(window.formsFixtureUser.id);
   window.adcAuth.adminNotes={get:async(owner,id)=>JSON.parse(localStorage.getItem('fixture-remote:'+owner+':'+id)||'{"body":"","revision":0,"history":[]}'),put:async(owner,id,body,revision)=>{const key='fixture-remote:'+owner+':'+id,prior=JSON.parse(localStorage.getItem(key)||'{"revision":0}');if(prior.revision!==revision)throw Object.assign(new Error('Otra sesión modificó esta observación'),{code:'PT409'});const next={body,revision:revision+1,updatedAt:new Date().toISOString(),history:[]};localStorage.setItem(key,JSON.stringify(next));return next;}};
  },{once:true}));
  await page.goto(`http://127.0.0.1:${server.address().port}/adc/index.html?adc-preview=1&adc-inicio=1`);
  const root=page.locator('#adcAdminForms'),trigger=page.locator('#adcAdminTrigger'),entry=page.locator('#adcAdminFormsTab');
  await trigger.waitFor({state:'visible'});assert.equal(await page.evaluate(()=>adcNavigation.go('admin-forms')),false,'La ruta directa exige autorización previa');
  await trigger.press('ArrowUp');assert.equal(await entry.evaluate(e=>e===document.activeElement),true);await entry.press('Home');await page.keyboard.press('End');await page.keyboard.press('ArrowUp');assert.equal(await entry.evaluate(e=>e===document.activeElement),true);await entry.press('Enter');
  await root.waitFor({state:'visible'});assert.equal(await root.locator('tbody tr').count(),27);
  const ids=await root.locator('tbody tr').evaluateAll(rows=>rows.map(r=>r.dataset.adminLicense));assert.equal(new Set(ids).size,27);assert.equal(ids.includes('ADM-LIC-006'),false);assert.equal(ids.includes('ADM-LIC-029'),false);
  assert.deepEqual(await root.locator('tbody tr .adc-admin-launch').allTextContents(),Array.from({length:27},(_,i)=>String(i+1)));
  assert.equal(await root.getByRole('button',{name:'Ver gestión: Prórroga o continuidad de licencia médica',exact:true}).count(),0);
  assert.equal(await root.locator('[data-admin-license="ADM-LIC-007"] .adc-admin-launch').innerText(),'6');
  const search=root.getByLabel('Buscar motivo o código'),priority=root.getByLabel('Prioridad',{exact:true});
  await priority.selectOption('P1');assert.equal(await root.locator('tbody tr').count(),5);await priority.selectOption('P2');assert.equal(await root.locator('tbody tr').count(),6);await priority.selectOption('P3');assert.equal(await root.locator('tbody tr').count(),16);await priority.selectOption('');
  await search.fill('donacion');assert.equal(await root.locator('tbody tr').count(),3);await search.fill('ADM-LIC-001');assert.equal(await root.locator('tbody tr').count(),1);await search.fill('sin coincidencias');assert.equal(await root.locator('tbody tr').count(),0);await search.fill('');
  for(const typo of ['injustificada','injustificadas','inasistencias (injustificada)']){await search.fill(typo);assert.equal(await root.locator('[data-admin-license]').count(),1);assert.equal(await root.locator('[data-admin-license]').getAttribute('data-admin-license'),'ADM-LIC-028');assert.match(await root.locator('[data-admin-license]').innerText(),/Inasistencias \(justificadas\)/);}
  for(const alias of ['Prórroga de licencia médica','Continuidad de licencia médica','Extensión de licencia médica','Articulo 347','Art. 347','Art 347']){await search.fill(alias);assert.equal(await root.locator('[data-admin-license="ADM-LIC-007"]').count(),1,alias);}await search.fill('');
  assert.deepEqual(await root.locator('thead th').allTextContents(),['Orden','Prioridad','Motivo / gestión','Progreso']);
  assert.equal(await root.getByRole('button',{name:/Abrir detalle/}).count(),0);
  const firstRow=root.locator('[data-admin-license="ADM-LIC-001"]'),inline=root.locator('.adc-admin-expanded-row .adc-admin-forms-detail');
  assert.equal(await firstRow.locator('.adc-admin-progress-dot').count(),5);
  await priority.selectOption('P1');await search.fill('enfermedad');
  await firstRow.locator('td').nth(1).click();await inline.waitFor({state:'visible'});assert.equal(await page.getByRole('dialog').count(),0);
  await inline.getByLabel('Observaciones',{exact:true}).fill('Observación de prueba A');
  async function checkStableSession(host){
   await host.getByLabel('Observaciones',{exact:true}).focus();
   const stable=await page.evaluate(async()=>{
    const area=document.querySelector('#adcAdminFormsDetail textarea'),detail=document.getElementById('adcAdminFormsDetail');area.setSelectionRange(3,7);
    const selected=detail.querySelector('.adc-admin-route-steps [aria-pressed=true]');
    const before={x:scrollX,y:scrollY,text:area.value,focus:document.activeElement,selection:area.selectionStart,detailScroll:detail.scrollTop};
    for(const event of ['TOKEN_REFRESHED','SIGNED_IN','INITIAL_SESSION','USER_UPDATED','TOKEN_REFRESHED']){
     window.dispatchEvent(new CustomEvent('adc:auth-changed',{detail:{event,userId:formsFixtureUser.id,isAdmin:true}}));await new Promise(resolve=>setTimeout(resolve,0));
    }
    await adcAdminForms.open();
    return {sameDetail:detail===document.getElementById('adcAdminFormsDetail'),sameArea:area===document.querySelector('#adcAdminFormsDetail textarea'),sameFocus:before.focus===document.activeElement,sameSelection:before.selection===area.selectionStart,sameText:before.text===area.value,sameScroll:before.x===scrollX&&before.y===scrollY&&before.detailScroll===detail.scrollTop,sameStep:selected===detail.querySelector('.adc-admin-route-steps [aria-pressed=true]'),visible:!document.getElementById('adcAdminForms').hidden};
   });
   assert.ok(Object.values(stable).every(Boolean),JSON.stringify(stable));
  }
  await checkStableSession(inline);assert.equal(await priority.inputValue(),'P1');assert.equal(await search.inputValue(),'enfermedad');
  for(const width of [1440,390])for(const theme of ['light','dark']){await page.setViewportSize({width,height:1000});await page.evaluate(t=>document.documentElement.dataset.theme=t,theme);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);await page.screenshot({path:`output/admin-prueba-a-${width}-${theme}.png`});}
  await firstRow.locator('td').nth(1).click();assert.equal(await inline.count(),0);
  await firstRow.locator('.adc-admin-reason').press('Enter');await inline.waitFor({state:'visible'});await page.waitForFunction(()=>!document.querySelector('.adc-admin-expanded-row textarea')?.disabled);assert.equal(await inline.getByLabel('Observaciones',{exact:true}).inputValue(),'Observación de prueba A');
  await page.keyboard.press('Escape');assert.equal(await inline.count(),0);assert.equal(await firstRow.locator('.adc-admin-reason').evaluate(e=>e===document.activeElement),true);
  await priority.selectOption('');await search.fill('');
  await root.getByLabel('Prueba B · Ventana popup',{exact:true}).check();
  await firstRow.locator('td').nth(1).click();await page.getByRole('dialog').waitFor({state:'visible'});assert.equal(await inline.count(),0);await page.waitForFunction(()=>!document.querySelector('dialog.adc-admin-forms-detail textarea')?.disabled);assert.equal(await page.getByRole('dialog').getByLabel('Observaciones',{exact:true}).inputValue(),'Observación de prueba A');
  await checkStableSession(page.getByRole('dialog'));
  await page.screenshot({path:'output/admin-prueba-b-390-dark.png'});await page.keyboard.press('Escape');
  await page.setViewportSize({width:1440,height:1000});await page.evaluate(()=>document.documentElement.dataset.theme='light');
  const routes=[
   ['Enfermedad o lesión común',['DL-01','OL-01','DJ-01','Certificado médico','Dictamen realizado por SIE']],
   ['Enfermedad de largo tratamiento',['DL-01','OL-01','DJ-01','Nota de solicitud de licencia','Certificado médico','Dictamen médico — SIE']],
   ['Licencia por examen',['Nota','DL-01','OL-01','DJ-02','Constancia de examen firmada']],
   ['Duelo familiar',['Nota','DL-01','DJ-02','Copia de "Certificado de Difunción"']],
   ['Inasistencias (justificadas)',['DL-01']]
  ];
  for(const [name,codes] of routes){
   await root.getByRole('button',{name:`Ver gestión: ${name}`,exact:true}).click();const detail=page.getByRole('dialog');await detail.waitFor();
   assert.deepEqual(await detail.locator('.adc-admin-route-steps strong').allTextContents(),codes);
   assert.match(await detail.innerText(),/pendientes de verificar/);await detail.locator('.adc-admin-route-steps button').last().click();assert.match(await detail.locator('.adc-admin-route-info').innerText(),/Referencia registrada en ADC/);
   if(name==='Enfermedad de largo tratamiento'){await detail.getByLabel('Variante del recorrido').selectOption('extension');await detail.locator('.adc-admin-route-steps button').first().click();assert.match(await detail.locator('.adc-admin-route-info').innerText(),/prórroga/);}
   for(const width of [390,1440]){await page.setViewportSize({width,height:1000});assert.equal(await detail.evaluate(e=>e.scrollWidth<=e.clientWidth+1),true);await page.screenshot({path:`output/admin-recorrido-${codes.length}-${width}.png`});}
   await page.keyboard.press('Escape');assert.equal(await page.getByRole('dialog').count(),0);
  }
  for(const name of ['Matrimonio del docente','Nacimiento de hijo']){await root.getByRole('button',{name:`Ver gestión: ${name}`,exact:true}).click();assert.equal(await page.getByRole('dialog').locator('.adc-admin-route-steps').count(),0);assert.match(await page.getByRole('dialog').innerText(),/Recorrido pendiente de relevar/);await page.keyboard.press('Escape');}
  const firstEntry=root.getByRole('button',{name:'Ver gestión: Enfermedad o lesión común',exact:true});
  await firstEntry.click();await page.getByRole('dialog').getByLabel('Observaciones',{exact:true}).fill('Revisar el orden de los documentos');await page.getByRole('button',{name:'Guardar observaciones',exact:true}).click();await page.waitForFunction(()=>document.querySelector('[data-admin-note-status]')?.textContent.startsWith('Guardado y verificado'));await page.keyboard.press('Escape');await firstEntry.click();await page.waitForFunction(()=>document.querySelector('[data-admin-note-status]')?.textContent.startsWith('Observaciones recuperadas'));assert.equal(await page.getByRole('dialog').getByLabel('Observaciones',{exact:true}).inputValue(),'Revisar el orden de los documentos');await page.keyboard.press('Escape');
  await root.getByRole('button',{name:'Ver gestión: Inasistencias (justificadas)',exact:true}).click();assert.equal(await page.getByRole('dialog').getByLabel('Observaciones',{exact:true}).inputValue(),'');await page.keyboard.press('Escape');
  await page.evaluate(()=>{const original=adcTra01Panel;window.adcTra01Panel={...original,getDefinition(reason,kind){const steps=original.getDefinition(reason,kind);if(steps&&reason==='Enfermedad o lesión común')steps.push({id:'test-new',code:'Nuevo paso',label:'Prueba de actualización',kind:'form'});return steps;}};});
  await firstEntry.click();assert.equal(await page.getByRole('dialog').locator('.adc-admin-route-steps strong').last().innerText(),'Nuevo paso');await page.keyboard.press('Escape');
  await page.reload();await page.waitForFunction(()=>Boolean(window.adcAdminForms));await page.evaluate(()=>adcAdminForms.open());await root.getByLabel('Prueba B · Ventana popup',{exact:true}).check();await firstEntry.click();
  await page.waitForFunction(()=>document.querySelector('[data-admin-note-status]')?.textContent.startsWith('Observaciones recuperadas'));
  assert.equal(await page.getByRole('dialog').getByLabel('Observaciones',{exact:true}).inputValue(),'Revisar el orden de los documentos','Recupera las observaciones después de recargar');
  await page.getByRole('dialog').getByLabel('Observaciones',{exact:true}).fill('Nueva edición local');
  await page.evaluate(()=>{const key='fixture-remote:'+formsFixtureUser.id+':ADM-LIC-001';localStorage.setItem(key,JSON.stringify({body:'Cambio desde otro dispositivo',revision:2,history:[]}));});
  await page.getByRole('button',{name:'Guardar observaciones',exact:true}).click();await page.getByRole('button',{name:'Revisar versión remota',exact:true}).click();
  assert.equal(await page.getByRole('dialog').getByLabel('Observaciones',{exact:true}).inputValue(),'Nueva edición local');
  assert.equal(await page.getByRole('button',{name:'Guardar observaciones',exact:true}).isDisabled(),true);
  await page.getByRole('button',{name:'Revisé ambas versiones: conservar mi texto para guardar',exact:true}).click();
  await page.getByRole('button',{name:'Guardar observaciones',exact:true}).click();await page.waitForFunction(()=>document.querySelector('[data-admin-note-status]')?.textContent.startsWith('Guardado y verificado'));await page.keyboard.press('Escape');
  for(const width of [1440,390])for(const theme of ['light','dark']){await page.setViewportSize({width,height:1000});await page.evaluate(t=>document.documentElement.dataset.theme=t,theme);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);await page.screenshot({path:`output/formularios-admin-${width}-${theme}.png`,fullPage:true});}
  assert.equal(await root.locator('textarea,input[type=checkbox]').count(),0,'La edición corresponde a fase 2');
  assert.equal(await root.locator('[data-admin-workflow="ADM-LIC-008"]').isDisabled(),true,'No inventa un recorrido para Matrimonio');
  await page.evaluate(()=>{window.removeWorkflowGuard=adcNavigation.registerGuard(next=>next==='tramites2'?false:undefined);});
  await root.locator('[data-admin-workflow="ADM-LIC-001"]').click();await page.waitForFunction(()=>document.querySelector('#adcAdminForms [role=status]')?.textContent.startsWith('No se pudo abrir'));
  assert.equal(await root.isVisible(),true);await page.evaluate(()=>removeWorkflowGuard());
  const countBefore=await page.evaluate(()=>adcTra01Panel.listAllUnified().length);
  for(const id of ['ADM-LIC-001','ADM-LIC-002','ADM-LIC-004','ADM-LIC-028','ADM-LIC-003','ADM-LIC-007']){
   await root.locator(`[data-admin-workflow="${id}"]`).click();await page.waitForFunction(()=>adcNavigation.current()==='tramites2');
   assert.equal(await root.isVisible(),false);assert.equal(await page.locator('#adcTramites2').getAttribute('data-mt2-view'),'new');
   if(id==='ADM-LIC-002')await page.locator('#adcLongTreatment').waitFor({state:'visible'});
   else await page.locator('#adcTramites2 dialog.mt2-dialog').waitFor({state:'visible'});
   await page.keyboard.press('Escape');
   assert.equal(await page.evaluate(()=>adcTra01Panel.listAllUnified().length),countBefore,'Abrir el asistente no crea una gestión docente');
   await page.evaluate(()=>adcAdminForms.open());await root.waitFor({state:'visible'});
  }
  await page.evaluate(()=>{formsFixtureUser.app_metadata.adc_role='teacher';window.dispatchEvent(new CustomEvent('adc:auth-changed',{detail:{event:'TOKEN_REFRESHED',userId:formsFixtureUser.id,isAdmin:true}}));});
  await root.waitFor({state:'hidden'});await trigger.waitFor({state:'hidden'});assert.equal(await page.evaluate(()=>adcNavigation.go('admin-forms')),false,'Revalida los permisos reales, aunque el evento anuncie admin');
  await page.evaluate(()=>{formsFixtureUser.app_metadata.adc_role='admin';window.dispatchEvent(new CustomEvent('adc:auth-changed',{detail:{event:'SIGNED_IN',userId:formsFixtureUser.id,isAdmin:true}}));});await trigger.waitFor({state:'visible'});await page.evaluate(()=>adcAdminForms.open());await root.waitFor({state:'visible'});
  await page.evaluate(()=>{window.formsFixtureUser={id:'teacher',email:'teacher@example.test',app_metadata:{}};window.dispatchEvent(new Event('adc:account-locked'));window.dispatchEvent(new Event('adc:auth-changed'));});
  await trigger.waitFor({state:'hidden'});assert.equal(await root.isVisible(),false);assert.equal(await root.locator('tbody tr').count(),0);assert.equal(await page.evaluate(()=>adcAdminForms.open()),false);assert.equal(await page.evaluate(()=>adcNavigation.go('admin-forms')),false);
  // Un resultado de autorización iniciado por la cuenta anterior no debe abrir la vista.
  await page.evaluate(()=>{window.adcAuth.user=()=>new Promise(r=>window.resolveFormsAuth=r);window.pendingFormsOpen=adcAdminForms.open();});await page.waitForFunction(()=>typeof resolveFormsAuth==='function');
  await page.evaluate(()=>{window.dispatchEvent(new Event('adc:account-locked'));resolveFormsAuth({id:'admin',email:'admin@example.test',app_metadata:{adc_role:'admin'}});});assert.equal(await page.evaluate(()=>pendingFormsOpen),false);assert.equal(await root.isVisible(),false);
  assert.deepEqual(errors,[]);
 }finally{await browser.close();server.closeAllConnections();await new Promise(r=>server.close(r));}
});
