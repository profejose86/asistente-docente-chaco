const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),crypto=require('node:crypto');
const {chromium}=require(path.join(os.homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
const folder=path.join(__dirname,'Perfiles');
const files=fs.readdirSync(folder).filter(name=>name.endsWith('.json')).sort();
const profiles=files.map(name=>JSON.parse(fs.readFileSync(path.join(folder,name),'utf8')));
const hashes=()=>files.map(name=>crypto.createHash('sha256').update(fs.readFileSync(path.join(folder,name))).digest('hex'));

test('Etapa 1: F01–F04, importación atómica, diez perfiles y carga manual',{timeout:180000},async t=>{
 const beforeHashes=hashes();
 const server=require('../tools/motor01-preview.cjs').createMotor01Server();
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const browser=await chromium.launch({executablePath:process.env.ADC_CHROME_PATH||(process.platform==='win32'?'C:/Program Files/Google/Chrome/Application/chrome.exe':undefined),headless:true});
 try{
  const context=await browser.newContext();
  await context.route(/^https?:\/\/(?!127\.0\.0\.1:)/,route=>route.abort());
  const page=await context.newPage();
  await page.goto(`http://127.0.0.1:${server.address().port}/adc/index.html?adc-preview=1`);
  await page.waitForFunction(()=>typeof validateProfileBackup==='function'&&typeof djReviewPending==='function');
  await page.evaluate(()=>{window.testNotices=[];window.adcDialogs.alert=async message=>{testNotices.push(message);};});
  async function importProfile(profile){
   return page.evaluate(async profile=>{
    const prior=JSON.stringify(data()),store=localStorage.getItem('adc_v08'),count=testNotices.length;
    importJSONFile({target:{files:[new File([JSON.stringify(profile)],'fixture.json',{type:'application/json'})]}});
    await new Promise((resolve,reject)=>{let tries=0;const timer=setInterval(()=>{if(testNotices.length>count){clearInterval(timer);resolve();}else if(++tries>100){clearInterval(timer);reject(Error('FileReader sin resultado'));}},10);});
    return {notice:testNotices.at(-1),unchanged:prior===JSON.stringify(data()),storeUnchanged:store===localStorage.getItem('adc_v08')};
   },profile);
  }
  for(let n=0;n<profiles.length;n++)await t.test(`P${String(n+1).padStart(2,'0')}: importar, exportar, PDF y horarios`,async()=>{
   assert.match((await importProfile(profiles[n])).notice,/Respaldo importado/);
   const result=await page.evaluate(async()=>{
    const original=structuredClone(inst),backup=data();validateProfileBackup(backup);
    const create=URL.createObjectURL,click=HTMLAnchorElement.prototype.click;let blob;
    URL.createObjectURL=value=>{blob=value;return create(value);};HTMLAnchorElement.prototype.click=function(){};
    try{exportJSON();}finally{URL.createObjectURL=create;HTMLAnchorElement.prototype.click=click;}
    const exported=JSON.parse(await blob.text());validateProfileBackup(exported);applyData(exported);
    djChosen={};djRender();
    const rows=djSnapshotRows();
    const pdf=await adcDJ01Casilleros.buildPdf(djBuildLiveSnapshot());
    return {same:JSON.stringify(original)===JSON.stringify(inst),numeric:rows.every(r=>Number.isFinite(r.hours)),pdfBytes:pdf.length,count:rows.length,schedules:inst.flatMap(i=>i.entries.map(e=>e.schedule))};
   });
   assert.equal(result.same,true);assert.equal(result.numeric,true);assert.ok(result.pdfBytes>1000);
   assert.equal(result.count,profiles[n].inst.reduce((sum,i)=>sum+i.entries.length,0));
   assert.deepEqual(result.schedules,profiles[n].inst.flatMap(i=>i.entries.map(e=>e.schedule)));
  });
  await t.test('F01: P02/P03/P06 después de la baja y extremos/múltiples períodos',async()=>{
   for(const [index,institution,day] of [[1,1,'2026-12-22'],[2,0,'2026-12-21'],[5,1,'2026-12-17']]){
    const result=await page.evaluate(({profile,institution,day})=>{
     const i=profile.inst[institution],finished=i.entries.filter(e=>e.djPeriods.some(p=>p.hasta&&p.hasta<day));
     return {finished:finished.map(e=>e.djUid),selected:adcDL01Affected(i,day,day).map(x=>x.e.djUid)};
    },{profile:profiles[index],institution,day});
    assert.ok(result.finished.length);assert.ok(result.finished.every(uid=>!result.selected.includes(uid)));
   }
   const result=await page.evaluate(()=>{
    const e={schedule:[1,1,1,1,1,0,0],djPeriods:[{desde:'2026-09-14',hasta:'2026-09-15',modo:'fecha'},{desde:'2026-09-17',hasta:'',modo:'sin-termino'}]};
    const i={entries:[e]};const rows=adcDL01Affected(i,'2026-09-14','2026-09-18');
    const missing=adcDL01Affected({entries:[{...e,djPeriods:[]}]},'2026-09-14','2026-09-14');
    return {hours:rows[0].h,days:rows[0].dates.length,review:adcDL01NeedsReview(missing[0]),gap:adcDL01Employment(e,'2026-09-16'),before:adcDL01Employment(e,'2026-09-11'),keys:Object.keys(rows[0])};
   });
   assert.deepEqual(result,{hours:4,days:4,review:true,gap:'fuera',before:'fuera',keys:['e','h','dates']});
  });
  for(const [name,mutate] of [
   ['F02 texto',p=>p.inst[0].entries[0].schedule[0]='abc'],
   ['F02 negativo',p=>p.inst[0].entries[0].schedule[0]=-1],
   ['F02 fracción',p=>p.inst[0].entries[0].schedule[0]=1.5],
   ['F02 incompleto',p=>p.inst[0].entries[0].schedule.pop()],
   ['F03 invertido',p=>Object.assign(p.inst[0].entries[0].djPeriods[0],{desde:'2013-03-01',hasta:'2010-01-01',modo:'fecha'})],
   ['F03 fecha inexistente',p=>p.inst[0].entries[0].djPeriods[0].desde='2026-02-30'],
   ['F04 misma institución',p=>p.inst[0].entries.push(structuredClone(p.inst[0].entries[0]))],
   ['F04 entre instituciones',p=>p.inst.push(structuredClone(p.inst[0]))]
  ])await t.test(`${name}: rechazo antes de reemplazar el perfil`,async()=>{
   const p=structuredClone(profiles[0]);mutate(p);const result=await importProfile(p);
   assert.equal(result.unchanged,true);assert.equal(result.storeUnchanged,true);
   assert.match(result.notice,/Institución 1|Institución 2/);assert.doesNotMatch(result.notice,/Respaldo importado/);
  });
  await t.test('F02: NaN, infinito, null y booleanos rechazados en memoria',async()=>{
   assert.equal(await page.evaluate(profile=>{
    for(const value of [NaN,Infinity,-Infinity,null,true,undefined]){
     const p=structuredClone(profile);p.inst[0].entries[0].schedule[0]=value;
     try{validateProfileBackup(p);return false;}catch{}
    }return true;
   },profiles[0]),true);
  });
  await t.test('F04: selección independiente y protección de identificaciones históricas ambiguas',async()=>{
   await importProfile(profiles[1]);
   const result=await page.evaluate(()=>{
    djChosen={};const entries=djEntries(),a=entries[0].key,b=entries[1].key;
    djSelect(a,false);const independent=!djSelected(entries[0])&&djSelected(entries[1]);djSelect(a,true);
    entries[1].e.djUid=a;const before=JSON.stringify(djChosen);djSelect(a,false);
    return {independent,unchanged:before===JSON.stringify(djChosen)};
   });assert.deepEqual(result,{independent:true,unchanged:true});
  });
  for(const width of [1440,390])await t.test(`Carga manual y borrador: ${width}px`,async()=>{
   await page.setViewportSize({width,height:960});await importProfile(profiles[0]);
   await page.evaluate(()=>{tab('profile');perfilInstitucionesAbiertas.add(inst[0].id);perfilCargosAbiertos.add(inst[0].entries[0].djUid);render();});
   const field=page.locator('#instituciones .daygrid input').first();
   await field.fill('-2');assert.equal(await field.getAttribute('aria-invalid'),'true');assert.equal(await field.inputValue(),'-2');
   await field.fill('');assert.match(await field.locator('..').innerText(),/Completá/);
   assert.equal(await page.evaluate(()=>djSnapshotRows()[0].hours),null);
   await field.fill('2');assert.equal(await field.getAttribute('aria-invalid'),'false');
   assert.equal(await field.getAttribute('inputmode'),'numeric');assert.equal(await field.getAttribute('max'),null);
   await page.evaluate(()=>{tab('dj');djCompactInstitutionsOpen=true;djAccordionOpen.add(String(inst[0].id));djCourseAccordionOpen.add(inst[0].entries[0].djUid);djRender();});
   await page.locator('[data-dj-period][data-field="modo"]').first().selectOption('fecha');
   const until=page.locator('[data-dj-period][data-field="hasta"]').first();
   await until.fill('01/01/2010');await until.press('Tab');
   const result=await page.evaluate(async()=>{
    const e=inst[0].entries[0],uid=e.djUid;djChosen={};
    const pending=djReviewPending().some(x=>x.blocking),ready=adcDeclarationState().ready;
    let pdfBlocked=false;try{await adcDJ01Casilleros.buildPdf(djBuildLiveSnapshot());}catch{pdfBlocked=true;}
    await djValidateAction('pdf',()=>{throw Error('No debe continuar');});
    const continueDisabled=document.querySelector('[data-dj-validation-continue]').disabled;djCancelValidation();
    const saved=data();localStorage.setItem('adc_v08',JSON.stringify(saved));applyData(JSON.parse(localStorage.getItem('adc_v08')));
    const kept=inst[0].entries[0].djPeriods[0].hasta==='2010-01-01';
    djSetPeriod(inst[0].entries[0].djUid,'hasta','2026-12-31');
    return {pending,ready,pdfBlocked,continueDisabled,kept,corrected:!djReviewPending().some(x=>x.blocking),hours:djSnapshotRows()[0].hours};
   });
   assert.deepEqual(result,{pending:true,ready:false,pdfBlocked:true,continueDisabled:true,kept:true,corrected:true,hours:6});
   await page.reload();await page.waitForFunction(()=>typeof applyData==='function');
   assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('adc_v08')).inst[0].entries[0].djPeriods[0].hasta),'2026-12-31');
   await page.evaluate(()=>{window.testNotices=[];window.adcDialogs.alert=async message=>testNotices.push(message);});
  });
  assert.deepEqual(hashes(),beforeHashes,'los JSON originales no se modifican');
 }finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
});
