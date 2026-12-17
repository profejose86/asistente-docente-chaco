const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),http=require('node:http');
const {chromium}=require(path.join(os.homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
const root=path.resolve(__dirname,'..'),A='11111111-1111-4111-8111-111111111111',B='22222222-2222-4222-8222-222222222222';
const user=id=>({id,aud:'authenticated',role:'authenticated',email:(id===A?'pc':'otra')+'@example.test',app_metadata:{},user_metadata:{}});
const session=id=>({access_token:[Buffer.from('{"alg":"HS256"}').toString('base64url'),Buffer.from(JSON.stringify({sub:id,aud:'authenticated',exp:Math.floor(Date.now()/1000)+3600})).toString('base64url'),'test'].join('.'),refresh_token:'fixture',expires_at:Math.floor(Date.now()/1000)+3600,expires_in:3600,token_type:'bearer',user:user(id)});

test('Gestiones en Chrome: autorización ampliada, PC/celular, estados reales y revisión sin hidratar el formulario activo',{timeout:150000},async()=>{
 const server=http.createServer((req,res)=>{const file=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);if(!file.startsWith(root+path.sep))return res.writeHead(403).end();fs.readFile(file,(error,data)=>{if(error)return res.writeHead(404).end();res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json'})[path.extname(file)]||'application/octet-stream');res.end(data)})});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const browser=await chromium.launch({channel:'chrome',headless:true});
 const rows=new Map(),errors=[];let offline=false;
 const profile=JSON.stringify({nombre:'PRUEBA, ANA',apellidos:'PRUEBA',nombres:'ANA',dni:'30123456',sexo:'F',perfilDJ:{domicilio:'Calle ficticia 120',localidad:'Resistencia'},inst:[{id:1,name:'Escuela de prueba',level:'Secundario',office:'1438',entries:[{type:'asignatura',subject:'Historia',course:'1 1',revista:'Titular',turno:'Mañana',schedule:[2,0,0,0,0],djUid:'curso-prueba',djIntervals:[{day:0,start:'08:00',end:'09:20'}],djPeriods:[]}]}]});
 async function pageFor(id,{width=1440,seed={}}={}){
  const context=await browser.newContext({viewport:{width,height:1000}}),page=await context.newPage();page.setDefaultTimeout(20000);page.on('pageerror',e=>errors.push(e.message));
  await context.route(/^https:\/\//,r=>r.abort());
  await page.addInitScript(({seed,s})=>{if(!localStorage.getItem('sync-fixture')){for(const [key,value] of Object.entries(seed))localStorage.setItem(key,value);localStorage.setItem('adc-supabase-auth',JSON.stringify(s));localStorage.setItem('sync-fixture','true')}},{seed,s:session(id)});
  await page.route('**/assets/datos/config-publica.js*',r=>r.fulfill({contentType:'text/javascript',body:'window.adcConfig='+JSON.stringify({authMode:'supabase',supabaseUrl:'https://adc-gestiones-test.supabase.co',supabaseAnonKey:'sb_publishable_test',googleAuthEnabled:false})}));
  await page.route('**/assets/datos/ajustes-pagina.json*',r=>r.fulfill({json:require('../assets/js/editor/ajustes-proyecto-datos.js').empty()}));
  await page.route('https://adc-gestiones-test.supabase.co/**',async route=>{
   const req=route.request(),url=new URL(req.url());let owner;try{owner=JSON.parse(Buffer.from(req.headers().authorization.split(' ')[1].split('.')[1],'base64url')).sub}catch{}
   const json=(body,status=200)=>route.fulfill({status,contentType:'application/json',json:body});
   if(url.pathname.endsWith('/user'))return json(user(owner));if(url.pathname.endsWith('/logout'))return route.fulfill({status:204});
   if(url.pathname==='/rest/v1/adc_tester_profiles')return json({id:owner,display_name:'',created_at:'2026-01-01',updated_at:'2026-01-01'});
   if(offline)return json({message:'Sin conexión simulada'},503);
   if(url.pathname==='/rest/v1/adc_user_records'){assert.equal(url.searchParams.get('owner_id'),'eq.'+owner);return json([...rows.values()].filter(row=>row.owner_id===owner));}
   if(url.pathname==='/rest/v1/rpc/adc_sync_put'){
    const body=req.postDataJSON(),key=owner+'/'+body.p_key,prior=rows.get(key);if((prior?.revision||0)!==body.p_expected_revision)return json({code:'40001',message:'ADC_SYNC_CONFLICT'},409);
    const row={owner_id:owner,record_key:body.p_key,schema_version:1,revision:(prior?.revision||0)+1,payload:{raw:body.p_raw},deleted:body.p_raw===null};rows.set(key,row);return json(row);
   }
   return json({message:'Ruta de fixture no implementada'},500);
  });
  await page.goto(`http://127.0.0.1:${server.address().port}/index.html`);await page.waitForSelector('#adcSessionBar');return page;
 }
 async function hub(page){await page.evaluate(()=>{tab('tramites2');adcMT2Tabs.select('guided')});await page.locator('#adcMT2ViewGuided').waitFor({state:'visible'});}
 async function authorize(page,label){await page.evaluate(()=>adcSyncUI.open());await page.locator('#adcSyncConsent').check();await page.getByRole('button',{name:label,exact:true}).click();await page.waitForFunction(()=>adcSyncUI.engine.state().status==='saved');await page.evaluate(()=>{const p=document.getElementById('adcSyncPanel');if(p)p.open=false;});}
 try{
  const pc=await pageFor(A,{seed:{'adc-auth-local-owner':A,adc_v08:profile,['adc-user-v1:'+A+':sync-meta']:JSON.stringify({legacyStaged:true,consent:{version:1}})}});
  await pc.evaluate(()=>{adcTra01Panel.startManagement({id:'gestion-compartida',reason:'Exámenes',activeStep:'ol01',institutionId:'1',institutionName:'Escuela de prueba',dl01:{institutionId:'1',desde:'2026-12-10',hasta:'2026-12-12'}})});
  await pc.evaluate(()=>adcSyncUI.engine.run());const key=await pc.evaluate(()=>adcUserStorage.managementKey('tra01','gestion-compartida'));
  assert.equal(rows.has(A+'/'+key),false);await hub(pc);assert.match(await pc.locator('#adcMT2ViewGuided [data-gestion-sync]').first().innerText(),/Guardado en este dispositivo/);
  await authorize(pc,'Autorizar la sincronización de mis gestiones');assert.ok(rows.has(A+'/'+key));
  await pc.evaluate(()=>adcTra01Panel.resumeManagement('gestion-compartida'));await pc.locator('#adcOL [name=reason]').fill('Corrección hecha en la PC');
  await pc.locator('#adcStepSaveExit').click();await pc.waitForFunction(()=>adcSyncUI.engine.state().status==='saved');
  assert.match(await pc.locator('#adcMT2ViewGuided [data-gestion-sync-id="gestion-compartida"]').first().innerText(),/Sincronizado con tu cuenta/);

  const phone=await pageFor(A,{width:390});await hub(phone);assert.equal(await phone.locator('[data-mt2-guided-row]').count(),1);
  await phone.locator('[data-mt2-guided-row]').getByRole('button',{name:'Continuar',exact:true}).click();
  await phone.locator('#adcOL:not(.hide)').waitFor();assert.equal(await phone.locator('#adcOL [name=reason]').inputValue(),'Corrección hecha en la PC');
  await phone.locator('#adcStepSaveExit').click();
  await authorize(phone,'Autorizar e importar los datos compatibles');
  await phone.locator('[data-mt2-guided-row]').getByRole('button',{name:'Continuar',exact:true}).click();await phone.locator('#adcOL [name=reason]').fill('Corrección hecha en el celular');
  await phone.waitForFunction(()=>adcSyncUI.engine.state().status==='saved');
  await pc.evaluate(()=>adcSyncUI.engine.run());assert.equal(await pc.locator('#adcOL [name=reason]').inputValue(),'Corrección hecha en la PC');
  assert.match(await pc.locator('#adcMT2ViewGuided [data-gestion-sync-id="gestion-compartida"]').first().innerText(),/versiones para revisar/);
  await pc.evaluate(()=>adcSyncUI.engine.resolve('adc-ol01-draft-tra01:gestion-compartida','remote'));await pc.reload();await pc.waitForSelector('#adcSessionBar');
  await pc.evaluate(()=>adcTra01Panel.resumeManagement('gestion-compartida'));assert.equal(await pc.locator('#adcOL [name=reason]').inputValue(),'Corrección hecha en el celular');

  offline=true;await phone.locator('#adcOL [name=reason]').fill('Edición local sin conexión');await phone.evaluate(()=>adcSyncUI.engine.run());assert.equal(await phone.evaluate(()=>adcSyncUI.engine.state().status),'error');
  await phone.locator('#adcStepSaveExit').click();await phone.evaluate(()=>adcSyncUI.engine.run());assert.match(await phone.locator('#adcMT2ViewGuided [data-gestion-sync]').first().innerText(),/copia local conservada/);
  offline=false;await phone.evaluate(()=>adcSyncUI.engine.run());await phone.waitForFunction(()=>adcSyncUI.engine.state().status==='saved');
  fs.mkdirSync('output/gestiones-sync',{recursive:true});for(const theme of ['light','dark']){await phone.evaluate(theme=>document.documentElement.dataset.theme=theme,theme);await phone.screenshot({path:`output/gestiones-sync/celular-${theme}.png`,fullPage:true});}
  const other=await pageFor(B);await hub(other);assert.equal(await other.locator('[data-mt2-guided-row]').count(),0);assert.equal(await other.evaluate(()=>adcUserStorage.getItem('adc_tra01_session_v1')),null);
  assert.deepEqual(errors,[]);
 }finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
});
