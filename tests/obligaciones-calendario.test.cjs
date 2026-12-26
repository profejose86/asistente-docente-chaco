const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),os=require('node:os');
const {chromium}=require(path.join(os.homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
test('Obligaciones: períodos por nivel, extremos incluidos, períodos mixtos y cobertura desconocida',()=>{
 const context={window:{}};vm.createContext(context);
 for(const file of ['assets/datos/calendario-escolar-2026.js','assets/js/calendario/obligaciones.js'])vm.runInContext(fs.readFileSync(file,'utf8'),context);
 const api=context.window.adcSchoolObligation;
 const check=(level,from,until=from)=>api.assess({reason:'Enfermedad o lesión común',institution:{level},fields:{desde:from,hasta:until}}).state;
 for(const [level,dates] of [['Primario',['2026-03-02','2026-07-17','2026-08-03','2026-11-30']],['Secundario',['2026-03-16','2026-07-17','2026-08-03','2026-11-27']],['Terciario',['2026-04-06','2026-07-17','2026-08-24','2026-11-30']]]){
  for(const date of dates)assert.equal(check(level,date),'inside',level+' '+date);
  assert.equal(check(level,'2026-12-15'),'outside');assert.equal(check(level,'2026-07-20'),'outside');
 }
 for(const date of ['2026-03-03','2026-07-17','2026-08-03','2026-11-30'])assert.equal(check('Inicial',date),'inside');
 assert.equal(check('Inicial','2026-07-20'),'outside');
 assert.equal(check('Superior','2026-11-30','2026-12-02'),'outside');
 assert.equal(check('Superior','2027-05-01'),'unknown');assert.equal(check('Otro','2026-05-01'),'unknown');
 assert.equal(api.assess({reason:'Duelo',fields:{}}).state,'irrelevant');
 for(const reason of ['Inasistencias (justificada)','Enfermedad o lesión común','Exámenes','Donación de plasma sanguíneo','Matrimonio','Estudio o perfeccionamiento docente','Asuntos particulares']){
  const snapshot={reason,institution:{level:'Superior'},fields:{desde:'2026-12-15',hasta:'2026-12-15',pago:'sin',obligacion:'Mesas de diciembre'}};
  assert.equal(api.description(snapshot),'Mesas de diciembre',reason);
  snapshot.fields.desde=snapshot.fields.hasta='2026-05-12';assert.equal(api.description(snapshot),'',reason+' dentro de clases');
 }
});
test('Obligaciones DL-01: pregunta fuera de clases, PDF, persistencia, perfil intacto y precarga habitual',{timeout:90000},async()=>{
 const server=require('../tools/motor01-preview.cjs').createMotor01Server();await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.route(/^https:\/\//,r=>r.abort());
  await page.goto(`http://127.0.0.1:${server.address().port}/adc/index.html?adc-preview=1&adc-inicio=1`);
  await page.evaluate(()=>{adcSetSharedField('perfilApellidos','PRUEBA');adcSetSharedField('perfilNombres','ANA');adcSetSharedField('dni','30123456');$('sexo').value='F';inst=[];addInst({name:'IES de prueba',office:'1438',level:'Superior',entries:[{type:'asignatura',subject:'Historia',year:'2',division:'1',revista:'Titular',turno:'Mañana',schedule:[2,2,2,2,2,0,0]}]});});
  const profile=await page.evaluate(()=>JSON.stringify(inst));
  await page.evaluate(()=>adcMT2Documents.openIllness({institutionId:inst[0].id,from:'2026-12-15',until:'2026-12-15',presentation:'2026-12-16'}));
  const box=page.locator('[data-adc-obligation]:visible');assert.equal(await box.count(),1);assert.equal(await page.locator('#adcMT2DL01Workspace a[download]').isVisible(),false);
  await box.locator('textarea').fill('Período de mesas de diciembre');await box.getByRole('button',{name:'Aplicar al formulario'}).click();
  await page.waitForSelector('#adcMT2DL01Pages canvas');
  assert.equal(await box.getAttribute('data-adc-obligation-collapsed'),'true','La ventana se repliega al aplicar el motivo');
  assert.match(await box.locator('.adc-obligation-toggle').innerText(),/¿Qué tipo de obligación tenés\?.*Período de mesas de diciembre/);
  assert.equal(await box.locator('textarea').isVisible(),false);
  await box.locator('.adc-obligation-toggle').click();
  assert.equal(await box.getAttribute('data-adc-obligation-collapsed'),'false');
  assert.equal(await box.locator('textarea').isVisible(),true);
  await box.locator('.adc-obligation-toggle').click();
  assert.equal(await box.getAttribute('data-adc-obligation-collapsed'),'true');
  const nextStepBtn=page.locator('#adcMT2DL01Workspace [data-dl01-next-step]');
  assert.equal(await nextStepBtn.isVisible(),true);
  assert.match(await nextStepBtn.innerText(),/Continuar al Siguiente Paso/);
  const text=()=>page.evaluate(async()=>{const base=new URL('assets/vendor/pdfjs/',location.href).href,pdfjs=await import(base+'pdf.min.mjs');pdfjs.GlobalWorkerOptions.workerSrc=base+'pdf.worker.min.mjs';const data=await(await fetch(document.querySelector('#adcMT2DL01Workspace a[download]').href)).arrayBuffer(),pdf=await pdfjs.getDocument({data,isEvalSupported:false}).promise,words=[];for(let i=1;i<=pdf.numPages;i++)words.push(...(await(await pdf.getPage(i)).getTextContent()).items.map(item=>item.str));await pdf.destroy();return words.join(' ');});
  assert.match(await text(),/Período de mesas de diciembre/);assert.doesNotMatch(await text(),/Historia/);
  assert.equal((await text()).match(/---/g)?.length,3,'Fuera de clases: Año, División y Hs. Cátedras muestran tres guiones');
  await box.getByRole('button',{name:'Cargar con mis asignaturas anuales'}).click();
  await page.waitForFunction(()=>document.querySelector('#adcMT2DL01Workspace [data-adc-obligation]')?.getAttribute('data-adc-obligation-collapsed')==='true');
  assert.match(await box.locator('.adc-obligation-toggle').innerText(),/Asignaturas anuales/);
  assert.match(await text(),/Historia/,'Cargar con mis asignaturas anuales restaura las materias del perfil');
  assert.equal((await text()).match(/---/g)?.length||0,0);
  await box.getByRole('button',{name:'Aplicar al formulario'}).click();
  await page.waitForSelector('#adcMT2DL01Pages canvas');
  const layouts=await page.evaluate(async()=>{
    const snapshot=structuredClone(adcMotor01Drafts.load('dl01-mt2').state.snapshot);
    snapshot.rows=Array.from({length:3},()=>structuredClone(snapshot.rows[0]));
    const base=new URL('assets/vendor/pdfjs/',location.href).href,pdfjs=await import(base+'pdf.min.mjs');pdfjs.GlobalWorkerOptions.workerSrc=base+'pdf.worker.min.mjs';
    async function inspect(){
      const result=await adcDL01BuildPdf(snapshot),pdf=await pdfjs.getDocument({data:result.pdf,isEvalSupported:false}).promise;let dashes=0;
      for(let index=1;index<=pdf.numPages;index++)dashes+=(await(await pdf.getPage(index)).getTextContent()).items.filter(item=>item.str==='---').length;
      const pages=pdf.numPages;await pdf.destroy();return {pages,dashes};
    }
    const obligation=await inspect();
    snapshot.fields.obligacionModo='anuales';
    return {obligation,annual:await inspect()};
  });
  assert.deepEqual(layouts.obligation,{pages:1,dashes:3},'La obligación usa una sola caja en una hoja, aun con tres asignaturas');
  assert.deepEqual(layouts.annual,{pages:2,dashes:0},'Las tres asignaturas anuales conservan dos hojas y sus datos originales');
  assert.equal(await page.evaluate(()=>JSON.stringify(inst)),profile);
  for(const width of [1440,390]){await page.setViewportSize({width,height:950});for(const theme of ['light','dark']){await page.evaluate(theme=>document.documentElement.dataset.theme=theme,theme);await box.scrollIntoViewIfNeeded();assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);await page.screenshot({path:`output/obligacion-${width}-${theme}.png`});}}
  await page.reload();await page.evaluate(profile=>{inst=JSON.parse(profile);adcSetSharedField('perfilApellidos','PRUEBA');adcSetSharedField('perfilNombres','ANA');adcSetSharedField('dni','30123456');$('sexo').value='F';},profile);await page.evaluate(()=>adcMT2Documents.openPendingIllness());await page.waitForSelector('#adcMT2DL01Pages canvas');
  assert.equal(await box.locator('textarea').inputValue(),'Período de mesas de diciembre');assert.match(await text(),/Período de mesas de diciembre/);
  await page.evaluate(()=>adcMT2Documents.openIllness({institutionId:inst[0].id,from:'2026-09-15',until:'2026-09-15',presentation:'2026-09-16'}));await page.waitForSelector('#adcMT2DL01Pages canvas');
  assert.equal(await box.count(),0);assert.match(await text(),/Historia/);assert.doesNotMatch(await text(),/Período de mesas/);
  assert.equal((await text()).match(/---/g)?.length||0,0,'Durante las clases se conservan los valores del perfil');
  assert.equal(await page.evaluate(()=>JSON.stringify(inst)),profile);
  await page.evaluate(()=>adcMT2Documents.openIllness({institutionId:inst[0].id,from:'2027-05-04',until:'2027-05-04',presentation:'2027-05-05'}));
  assert.equal(await box.isVisible(),true);assert.match(await box.innerText(),/No hay cobertura suficiente/);
  assert.equal(await page.locator('#adcMT2DL01Workspace a[download]').isVisible(),false);
  await box.locator('select').selectOption('clases');assert.equal(await box.locator('textarea').isVisible(),false);
  await box.getByRole('button',{name:'Aplicar al formulario'}).click();await page.waitForSelector('#adcMT2DL01Pages canvas');assert.match(await text(),/Historia/);
  await nextStepBtn.click();
  await page.waitForSelector('#adcOL:not(.hide)');
  assert.deepEqual(errors,[]);
 }finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
});
