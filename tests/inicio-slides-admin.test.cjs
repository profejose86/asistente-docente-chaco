const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),http=require('node:http');
const {chromium}=require(path.join(os.homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
const contract=require('../assets/js/editor/ajustes-proyecto-datos.js'),root=path.resolve(__dirname,'..');
const A='11111111-1111-4111-8111-111111111111',B='22222222-2222-4222-8222-222222222222';
test('Inicio: selección editorial sólo admin, borrador, publicación CAS y lectura docente',{timeout:120000},async()=>{
 const server=http.createServer((req,res)=>{const file=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);if(!file.startsWith(root+path.sep))return res.writeHead(403).end();fs.readFile(file,(error,data)=>{if(error)return res.writeHead(404).end();res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json'})[path.extname(file)]||'application/octet-stream');res.end(data)})});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const browser=await chromium.launch({channel:'chrome',headless:true});
 let published=contract.validate(JSON.parse(fs.readFileSync(path.join(root,'assets/datos/ajustes-pagina.json'),'utf8'))),sha='base',puts=0,reject=false,reviewFixture=null;const errors=[];
 published.pages.ingreso.operations.push({kind:'text',target:'project:#adcLoginTitle',html:'Ingreso preservado'});published.pages.ingreso.targets['project:#adcLoginTitle']={tag:'h1',id:'adcLoginTitle'};
 async function pageFor(role,email,{legacyDraft=false}={}){
  const id=role==='admin'?A:B,user={id,aud:'authenticated',role:'authenticated',email:email||(role==='admin'?'prof.josemiguelgomez@gmail.com':'tester@example.test'),app_metadata:role==='admin'?{adc_role:'admin'}:{},user_metadata:{}};
  const token=[Buffer.from('{"alg":"HS256"}').toString('base64url'),Buffer.from(JSON.stringify({sub:id,aud:'authenticated',exp:Math.floor(Date.now()/1000)+3600})).toString('base64url'),'test'].join('.');
  const context=await browser.newContext({viewport:{width:1440,height:1000}}),page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(15000);
  await context.route(/^https:\/\//,route=>route.abort());
  await page.addInitScript(({user,token})=>{if(!localStorage.getItem('fixture')){localStorage.setItem('fixture','1');localStorage.setItem('adc-supabase-auth',JSON.stringify({user,access_token:token,refresh_token:'test',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+3600,token_type:'bearer'}));}},{user,token});
  if(legacyDraft)await page.addInitScript(id=>{localStorage.setItem('adc-user-v1:'+id+':record:'+encodeURIComponent('adc-design-draft-v60'),JSON.stringify({format:1,value:JSON.stringify({schema:'adc-design-v50',operations:[]}),localRevision:1,baseRevision:0,dirty:true}));},id);
  await page.route('**/assets/datos/config-publica.js*',route=>route.fulfill({contentType:'text/javascript',body:'window.adcConfig='+JSON.stringify({authMode:'supabase',supabaseUrl:'https://slides-test.supabase.co',supabaseAnonKey:'sb_publishable_test',googleAuthEnabled:false})}));
  await page.route('**/assets/datos/ajustes-pagina.json*',route=>route.fulfill({json:published}));
  await page.route('**/assets/datos/slides-revision.json*',route=>route.fulfill({json:reviewFixture||{schemaVersion:1,checkedAt:null,records:[],sources:{},discovery:{}}}));
  await page.route('https://slides-test.supabase.co/**',route=>{const url=new URL(route.request().url());if(url.pathname.endsWith('/user'))return route.fulfill({json:user});if(url.pathname.endsWith('/adc_tester_profiles'))return route.fulfill({json:{id,display_name:''}});if(url.pathname.endsWith('/adc_user_records'))return route.fulfill({json:[]});return route.fulfill({json:false});});
  await page.route('https://api.github.com/repos/profejose86/asistente-docente-chaco/contents/assets/datos/ajustes-pagina.json*',route=>{
   if(route.request().method()==='GET')return route.fulfill({json:{sha,content:Buffer.from(JSON.stringify(published)).toString('base64')}});
   const body=route.request().postDataJSON();assert.equal(body.branch,'main');assert.equal(body.sha,sha);
   if(reject)return route.fulfill({status:409,json:{message:'Conflicto simulado'}});
   published=contract.validate(JSON.parse(Buffer.from(body.content,'base64').toString('utf8')));puts++;sha='revision-'+puts;return route.fulfill({json:{commit:{sha:'abcdef123456789'}}});
  });
  await page.goto(`http://127.0.0.1:${server.address().port}/index.html`);await page.waitForSelector('#adcSessionBar');await page.evaluate(()=>tab('inicio'));return page;
 }
 try{
  const pc=await pageFor('admin');await pc.locator('[data-slides-admin=pay]').waitFor({state:'visible'});
  assert.equal(await pc.evaluate(()=>adcStudioPolicy.locked(document.getElementById('adcInicio'))),true,'El diseño real conserva candados en Inicio');
  assert.equal(await pc.evaluate(()=>adcStudioPolicy.allows({kind:'style',target:'project:#adcInicio',x:1},adcProjectLayout.resolve)),false,'Los candados siguen bloqueando cambios estructurales');
  const initial=await pc.evaluate(()=>adcInicioDay.payments.length);assert.ok(initial>1);
  await pc.locator('[data-slides-admin=pay]').click();const dialog=pc.locator('.adc-slides-dialog');await dialog.locator('input[type=checkbox]').first().uncheck();await dialog.getByRole('button',{name:'Guardar selección',exact:true}).click();
  assert.equal(await pc.evaluate(()=>adcInicioDay.payments.length),initial-1);assert.equal(puts,0);await dialog.getByRole('button',{name:'Cerrar',exact:true}).click();
  await pc.evaluate(()=>document.querySelector('[data-act=undo]').click());assert.equal(await pc.evaluate(()=>adcInicioDay.payments.length),initial);
  await pc.evaluate(()=>document.querySelector('[data-act=redo]').click());assert.equal(await pc.evaluate(()=>adcInicioDay.payments.length),initial-1);
  await pc.locator('[data-slides-admin=pay]').click();await pc.keyboard.press('Escape');assert.equal(await pc.locator('.adc-slides-dialog').count(),0);assert.equal(await pc.locator('[data-slides-admin=pay]').evaluate(el=>el===document.activeElement),true);
   await pc.reload();await pc.waitForSelector('[data-slides-admin=pay]:not([hidden])');await pc.waitForFunction(n=>adcInicioDay.payments.length===n,initial-1);
  const before=await pageFor('teacher');assert.equal(await before.locator('[data-slides-admin]:visible').count(),0);assert.equal(await before.evaluate(()=>adcInicioDay.payments.length),initial);
  assert.equal(await before.evaluate(()=>{try{adcProjectLayout.saveHomeSlides('pay',[]);return false}catch{return true}}),true);
  await pc.locator('[data-slides-admin=holiday]').click();const holidayChecks=pc.locator('.adc-slides-dialog input[type=checkbox]');assert.ok(await holidayChecks.count()>1);
  const selectedHoliday=await holidayChecks.first().inputValue();for(const checkbox of await holidayChecks.all())await checkbox.uncheck();await holidayChecks.first().check();
  const holidayEditor=pc.locator('.adc-slide-editor').first();await holidayEditor.locator('.adc-slide-edit-fields > summary').click();await holidayEditor.locator('[data-slide-field=headline]').fill('Feriado editado por admin');await holidayEditor.locator('[data-slide-field=detail]').fill('Detalle manual <script>sin ejecutar</script>');await holidayEditor.locator('[data-slide-field=source]').fill('https://chaco.gob.ar/noticia-feriado-2026-12-12');
  await pc.locator('.adc-slides-dialog').getByRole('button',{name:'Guardar selección',exact:true}).click();assert.equal(await pc.evaluate(()=>adcInicioDay.milestones.length),1);await pc.locator('.adc-slides-dialog').getByRole('button',{name:'Cerrar',exact:true}).click();
  reviewFixture=await pc.evaluate(async()=>{const item=adcInicioDay.milestones[0],id=adcInicioDay.slideId('holiday',item),claims=adcInicioDay.verificationSnapshot('holiday',item);return {schemaVersion:1,checkedAt:new Date().toISOString(),sources:{[item.source]:{ok:true,hash:'a'.repeat(64),excerpt:'Documento oficial ficticio con información suficiente para cotejar el alcance, fechas y condiciones del feriado.',facts:[]}},records:[{id,card:'holiday',claims,claimsHash:await adcSlideReview.hash(claims),alerts:[],alertsHash:await adcSlideReview.hash([]),fields:Object.entries(claims).map(([key,value])=>({key,value,label:key}))}],discovery:{holiday:{ok:true,candidates:[]},pay:{ok:true,candidates:[]}},history:[]};});
  await pc.evaluate(()=>adcInicioDay.refreshVerification());await pc.locator('[data-slides-admin=holiday]').click();await pc.locator('.adc-slide-editor').first().locator('.adc-slide-review-panel > summary').click();
  await pc.getByLabel(/Revisé cada fecha, importe/).check();await pc.getByRole('button',{name:'Confirmar datos revisados',exact:true}).click();await pc.getByText(/Revisión guardada como borrador/).waitFor();await pc.getByRole('button',{name:'Cerrar',exact:true}).click();
  await pc.evaluate(id=>localStorage.setItem('adc-auth-github-token:'+id,'fixture-token'),A);
  await pc.locator('[data-slides-admin=pay]').click();const payEditor=pc.locator('.adc-slide-editor').nth(1);await payEditor.locator('.adc-slide-edit-fields > summary').click();await payEditor.locator('[data-slide-field=headline]').fill('Cobro corregido: $120.000');await pc.locator('.adc-slides-dialog').getByRole('button',{name:'Publicar selección',exact:true}).click();await pc.waitForFunction(()=>document.querySelector('[data-push-github]')?.dataset.saveState==='saved');
  assert.equal(puts,1);assert.equal(published.pages.ingreso.operations[0].html,'Ingreso preservado');assert.ok(published.pages.pagina.operations.some(op=>op.kind==='homeSlides'));
  assert.equal(JSON.stringify(published).includes('fixture-token'),false);
  await pc.locator('#adcDesignGear').click();
  const teacher=await pageFor('teacher');await teacher.waitForFunction(n=>adcInicioDay.payments.length===n,initial-1);assert.equal(await teacher.locator('[data-slides-admin]:visible').count(),0);
  assert.equal(await teacher.evaluate(()=>adcInicioDay.payments.some(item=>item.headline==='Cobro corregido: $120.000')),true);
  await teacher.waitForFunction(()=>adcInicioDay.milestones.length===1);assert.equal(await teacher.evaluate(()=>adcInicioDay.slideId('holiday',adcInicioDay.milestones[0])),selectedHoliday);
  assert.match(await teacher.locator('[data-day-holiday]').innerText(),/Feriado editado por admin/);assert.match(await teacher.locator('[data-day-holiday]').innerText(),/<script>sin ejecutar<\/script>/);assert.equal(await teacher.locator('[data-day-holiday] a').getAttribute('href'),'https://chaco.gob.ar/noticia-feriado-2026-12-12');
  await teacher.locator('[data-day-holiday] [data-review-status=verified]').waitFor();
  await teacher.reload();await teacher.waitForSelector('#adcSessionBar');await teacher.waitForFunction(()=>adcInicioDay.milestones.length===1);assert.match(await teacher.locator('[data-day-holiday]').innerText(),/Feriado editado por admin/);
  reviewFixture.sources['https://chaco.gob.ar/noticia-feriado-2026-12-12'].hash='b'.repeat(64);await teacher.evaluate(()=>adcInicioDay.refreshVerification());await teacher.locator('[data-day-holiday] [data-review-status=changed]').waitFor();
  const historical=await pageFor('teacher',undefined,{legacyDraft:true});await historical.waitForFunction(n=>adcInicioDay.payments.length===n,initial-1);
  // Empty selection is intentional; a later new slide does not bypass editorial approval.
  await pc.evaluate(()=>{adcProjectLayout.saveHomeSlides('pay',[]);adcInicioDay.setPayments([{id:'new-payment',start:'2026-12-20',headline:'Nuevo cobro'}]);});assert.equal(await pc.evaluate(()=>adcInicioDay.payments.length),0);
  await pc.locator('[data-slides-admin=holiday]').click();await pc.locator('.adc-slide-editor').first().locator('.adc-slide-edit-fields > summary').click();await pc.locator('.adc-slide-editor').first().getByRole('button',{name:'Restaurar información original'}).click();await pc.locator('.adc-slides-dialog').getByRole('button',{name:'Guardar selección',exact:true}).click();assert.notEqual(await pc.evaluate(()=>adcInicioDay.milestones[0].headline),'Feriado editado por admin');
  for(const checkbox of await pc.locator('.adc-slides-dialog input[type=checkbox]').all())await checkbox.uncheck();await pc.locator('.adc-slides-dialog').getByRole('button',{name:'Guardar selección',exact:true}).click();assert.equal(await pc.evaluate(()=>adcInicioDay.milestones.length),0);
  const proposal=pc.getByRole('form',{name:'Preparar una novedad'});
  await proposal.getByLabel('Fuente oficial de la novedad',{exact:true}).fill('https://www.chaco.gov.ar/noticia-prueba-2026-12-20');
  await proposal.getByLabel('Fecha de la novedad',{exact:true}).fill('2026-12-24');await proposal.getByLabel('Concepto de la novedad',{exact:true}).fill('Asueto de prueba');await proposal.getByLabel('Destinatarios / alcance de la novedad',{exact:true}).fill('Administración Pública Provincial');
  await proposal.getByRole('button',{name:'Preparar nuevo slide',exact:true}).click();assert.equal(await pc.evaluate(()=>adcInicioDay.milestones.length),0,'Preparar no cambia los slides publicados o seleccionados');
  const custom=pc.locator('.adc-slide-editor').last();assert.equal(await custom.locator('[data-slide-field=start]').inputValue(),'2026-12-24');
  await pc.locator('.adc-slides-dialog').getByRole('button',{name:'Guardar selección',exact:true}).click();assert.equal(await pc.evaluate(()=>adcInicioDay.milestones.length),1);assert.equal(puts,1,'La novedad sólo se guarda como borrador de Studio');
  assert.equal(await pc.evaluate(()=>adcInicioDay.milestones[0].scope),'Administración Pública Provincial');
  await pc.locator('.adc-slides-dialog').getByRole('button',{name:'Cerrar',exact:true}).click();
  await pc.locator('[data-slides-admin=pay]').click();
  const closeX=pc.locator('.adc-slides-dialog [data-slides-close-x]');
  assert.equal(await closeX.isVisible(),true,'Botón X rojo visible en la esquina superior derecha');
  const boxInfo=await pc.evaluate(()=>{const d=document.querySelector('.adc-slides-dialog').getBoundingClientRect(),b=document.querySelector('[data-slides-close-x]').getBoundingClientRect(),cs=getComputedStyle(document.querySelector('[data-slides-close-x]'));return {rightOffset:d.right-b.right,topOffset:b.top-d.top,bg:cs.backgroundColor};});
  assert.ok(boxInfo.rightOffset>=10&&boxInfo.rightOffset<=44&&boxInfo.topOffset>=6&&boxInfo.topOffset<=40,`Botón X ubicado arriba a la derecha (${JSON.stringify(boxInfo)})`);
  assert.equal(boxInfo.bg,'rgb(220, 38, 38)');
  await closeX.click();assert.equal(await pc.locator('.adc-slides-dialog').count(),0);assert.equal(await pc.locator('[data-slides-admin=pay]').evaluate(el=>el===document.activeElement),true);
  await pc.locator('[data-slides-admin=pay]').click();
  const payProposal=pc.getByRole('form',{name:'Preparar una novedad'});
  await payProposal.getByLabel('Fuente oficial de la novedad',{exact:true}).fill('https://www.chaco.gov.ar/noticia-cobro-refrigerio-2026-12-22');
  await payProposal.getByLabel('Fecha de la novedad',{exact:true}).fill('2026-12-22');
  await payProposal.getByLabel('Importe o monto (opcional)',{exact:true}).fill('$100.000');
  await payProposal.getByLabel('Concepto de la novedad',{exact:true}).fill('Bonificación · Refrigerio extraordinario');
  await payProposal.getByLabel('Destinatarios / alcance de la novedad',{exact:true}).fill('Docentes activos · Acreditación NBCH');
  await payProposal.getByRole('button',{name:'Preparar nuevo slide',exact:true}).click();
  const customPay=pc.locator('.adc-slide-editor').last();
  assert.match(await customPay.locator('[data-slide-field=headline]').inputValue(),/\$100\.000/);
  assert.equal(await customPay.locator('[data-slide-field=calendarDate]').inputValue(),'2026-12-22');
  assert.equal(await customPay.locator('.adc-slide-review-panel > summary').isVisible(),true);
  await pc.locator('.adc-slides-dialog').getByRole('button',{name:'Guardar selección',exact:true}).click();
  assert.equal(await pc.evaluate(()=>adcInicioDay.payments.some(p=>/\$100\.000/.test(p.headline)&&p.detail==='Docentes activos · Acreditación NBCH')),true);
  await pc.locator('.adc-slides-dialog').getByRole('button',{name:'Mostrar todos automáticamente',exact:true}).click();assert.equal(await pc.evaluate(()=>adcInicioDay.payments.length),2);
  reject=true;await pc.locator('.adc-slides-dialog').getByRole('button',{name:'Publicar selección',exact:true}).click();await pc.waitForFunction(()=>document.querySelector('[data-push-github]')?.dataset.saveState==='error');assert.equal(puts,1);
  await pc.locator('#adcDesignGear').click();await pc.locator('[data-slides-admin=pay]').click();await pc.locator('.adc-slide-editor').first().locator('.adc-slide-edit-fields > summary').click();fs.mkdirSync('output/inicio-slides',{recursive:true});await pc.screenshot({path:'output/inicio-slides/pay-desktop.png'});await pc.setViewportSize({width:390,height:844});for(const theme of ['light','dark']){await pc.evaluate(theme=>document.documentElement.dataset.theme=theme,theme);await pc.screenshot({path:`output/inicio-slides/${theme}.png`});}
  await pc.evaluate(()=>window.dispatchEvent(new CustomEvent('adc:auth-changed',{detail:{event:'SIGNED_OUT'}})));await pc.waitForFunction(()=>!document.querySelector('.adc-slides-dialog'));assert.equal(await pc.locator('[data-slides-admin]:visible').count(),0);
  const wrong=await pageFor('admin','otro@example.test');assert.equal(await wrong.locator('[data-slides-admin]:visible').count(),0);
  assert.deepEqual(errors,[]);
 }finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
});

test('Edición de slides: campos limitados, fuentes HTTPS y formato anterior compatible',()=>{
 const id='slide-0123456789abcdef';assert.deepEqual(contract.slideEdits(),{});
 const valid=JSON.stringify({[id]:{headline:'Cobro manual',detail:'<b>Texto literal</b>',source:'https://example.test/fuente'}});assert.equal(contract.slideEdits(valid)[id].headline,'Cobro manual');
 for(const bad of [{[id]:{source:'javascript:alert(1)'}},{[id]:{source:'http://example.test'}},{[id]:{source:'https://user:pass@example.test'}},{[id]:{detail:'x'.repeat(1001)}},{[id]:{id:'otro'}},{malformed:{headline:'X'}}])assert.throws(()=>contract.slideEdits(JSON.stringify(bad)));
});

test('Contrato de slides: listas acotadas, sin duplicados ni campos de publicación arbitrarios',()=>{
 const doc=contract.empty(),target='project:#adcInicio';doc.pages.pagina.targets[target]={tag:'section',id:'adcInicio'};
 const op={kind:'homeSlides',target,card:'pay',selection:'["slide-0123456789abcdef"]'};doc.pages.pagina.operations=[op];assert.equal(contract.validate(doc),doc);
 for(const selection of ['{}','["invalid"]','["slide-0123456789abcdef","slide-0123456789abcdef"]']){op.selection=selection;assert.throws(()=>contract.validate(doc));}
 op.selection='null';assert.doesNotThrow(()=>contract.validate(doc));op.card='other';assert.throws(()=>contract.validate(doc));
});

