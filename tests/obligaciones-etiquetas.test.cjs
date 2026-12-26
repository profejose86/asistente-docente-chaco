const {test}=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),os=require('node:os');
const {chromium}=require(path.join(os.homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));

test('Etiquetas de obligación: sumar, quitar, arrastrar, teclado, límite, PDF y reanudación en ambos DL-01',{timeout:120000},async()=>{
 const server=require('../tools/motor01-preview.cjs').createMotor01Server();await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
  for(const reason of ['Enfermedad o lesión común','Inasistencias (justificada)']){
   const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[];page.on('pageerror',error=>errors.push(error.message));await page.route(/^https:\/\//,route=>route.abort());
   await page.goto(`http://127.0.0.1:${server.address().port}/adc/index.html?adc-preview=1&adc-inicio=1`);
   await page.evaluate(()=>{adcSetSharedField('perfilApellidos','PRUEBA');adcSetSharedField('perfilNombres','ANA');adcSetSharedField('dni','30123456');$('sexo').value='F';inst=[];addInst({name:'IES de prueba',office:'1438',level:'Superior',entries:[{type:'asignatura',subject:'Historia',year:'2',division:'1',revista:'Titular',turno:'Mañana',schedule:[2,2,2,2,2,0,0]}]});});
   const profile=await page.evaluate(()=>JSON.stringify(inst));
   await page.evaluate(async reason=>{
    if(reason==='Enfermedad o lesión común')return adcMT2Documents.openIllness({institutionId:inst[0].id,from:'2026-12-15',until:'2026-12-15',presentation:'2026-12-16'});
    const m=adcTra01Panel.startManagement({id:'etiquetas-justificada',reason,institutionId:String(inst[0].id),institutionName:inst[0].name,activeStep:'dl01',dl01:{institutionId:inst[0].id,desde:'2026-12-15',hasta:'2026-12-15',presentacion:'2026-12-16',pago:'con'}});
    return adcMT2Documents.openTra01DL01({management:m});
   },reason);
   const box=page.locator('[data-adc-obligation]:visible'),input=box.locator('textarea'),selected=box.locator('[data-obligation-tag]');
   const values=()=>selected.evaluateAll(nodes=>nodes.map(node=>node.dataset.obligationTag));
   const add=tag=>box.getByRole('button',{name:'Agregar etiqueta '+tag,exact:true}).click();
   await add('Instancia de Examen Recuperatorio');await add('Diciembre');
   assert.deepEqual(await values(),['Instancia de Examen Recuperatorio','Diciembre']);
   assert.equal(await box.getByRole('button',{name:'Agregar etiqueta Diciembre',exact:true}).isDisabled(),true,'No duplica una etiqueta');
   await box.locator('[data-obligation-tag="Diciembre"]').dragTo(box.locator('[data-obligation-tag="Instancia de Examen Recuperatorio"]'),{targetPosition:{x:4,y:10}});
   assert.deepEqual(await values(),['Diciembre','Instancia de Examen Recuperatorio'],'El arrastre cambia el orden');
   await box.locator('[data-obligation-tag="Diciembre"]').dragTo(input);
   assert.deepEqual(await values(),['Instancia de Examen Recuperatorio','Diciembre']);assert.equal(await input.inputValue(),'','Soltar en el espacio libre mueve la etiqueta al final sin duplicarla como texto');
   await box.getByRole('button',{name:'Quitar etiqueta Diciembre',exact:true}).click();assert.deepEqual(await values(),['Instancia de Examen Recuperatorio']);
   await add('Marzo');await box.locator('[data-obligation-tag="Marzo"]').focus();await page.keyboard.press('Alt+ArrowLeft');
   assert.deepEqual(await values(),['Marzo','Instancia de Examen Recuperatorio'],'Se puede ordenar sin arrastrar');
   await box.getByRole('button',{name:'Quitar etiqueta Marzo',exact:true}).click();
   await box.getByRole('button',{name:'Quitar etiqueta Instancia de Examen Recuperatorio',exact:true}).click();
   await input.fill('a'.repeat(160));await add('Diciembre');assert.equal(await selected.count(),0);assert.equal((await input.inputValue()).length,160,'El límite no recorta texto existente');assert.match(await box.locator('[role=status]').innerText(),/160 caracteres/);
   await input.fill('Turno tarde');await add('Instancia de Examen Recuperatorio');await add('Diciembre');
   for(const width of [1440,390])for(const theme of ['light','dark']){
    await page.setViewportSize({width,height:1000});await page.evaluate(theme=>document.documentElement.dataset.theme=theme,theme);await box.scrollIntoViewIfNeeded();assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
    await page.screenshot({path:`output/etiquetas-${reason==='Enfermedad o lesión común'?'enfermedad':'justificada'}-${width}-${theme}.png`});
   }
   // El regreso debe guardar también etiquetas/texto todavía no aplicados.
   await page.setViewportSize({width:1440,height:1000});await page.evaluate(()=>window.scrollTo(0,450));await page.locator('#adcStepSaveExit').click();
   await page.waitForFunction(()=>document.getElementById('adcTramites2').dataset.mt2View==='guided');
   const id=await page.evaluate(()=>adcTra01Panel.getActiveManagement().id);
   await page.reload();await page.evaluate(profile=>{inst=JSON.parse(profile);adcSetSharedField('perfilApellidos','PRUEBA');adcSetSharedField('perfilNombres','ANA');adcSetSharedField('dni','30123456');$('sexo').value='F';},profile);
   assert.equal(await page.evaluate(id=>adcTra01Panel.resumeManagement(id),id),true);await page.waitForSelector('#adcMT2DL01Pages canvas');
   await box.locator('.adc-obligation-toggle').click();
   assert.deepEqual(await values(),['Instancia de Examen Recuperatorio','Diciembre']);assert.equal(await input.inputValue(),'Turno tarde');
   const text=await page.evaluate(async()=>{
    const base=new URL('assets/vendor/pdfjs/',location.href).href,pdfjs=await import(base+'pdf.min.mjs');pdfjs.GlobalWorkerOptions.workerSrc=base+'pdf.worker.min.mjs';
    const link=document.querySelector('#adcMT2DL01Workspace a[download]'),data=await(await fetch(link.href)).arrayBuffer(),pdf=await pdfjs.getDocument({data,isEvalSupported:false}).promise,words=[];
    for(let i=1;i<=pdf.numPages;i++)words.push(...(await(await pdf.getPage(i)).getTextContent()).items.map(item=>item.str));await pdf.destroy();return words.join(' ');
   });
   assert.match(text,/Instancia de Examen Recuperatorio Diciembre Turno tarde/);assert.equal(await page.evaluate(()=>JSON.stringify(inst)),profile);assert.deepEqual(errors,[]);await page.close();
  }
 }finally{await browser.close();server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
});
