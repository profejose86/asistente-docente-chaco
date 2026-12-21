const {test}=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),os=require('node:os'),fs=require('node:fs');
const {chromium}=require(path.join(os.homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));

test('Prórroga por salud: seis pasos, nota editable, PDF, DJ-01/DJ-02 y recuperación histórica',{timeout:120000},async()=>{
 const server=require('../tools/motor01-preview.cjs').createMotor01Server();await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await require('./support/dialogos.cjs').autoDialogs(page);
  await page.route(/^https:\/\//,route=>route.abort());
  await page.goto(`http://127.0.0.1:${server.address().port}/adc/index.html?adc-preview=1&adc-inicio=1`);
  await page.evaluate(()=>{
   for(const [id,value] of Object.entries({perfilApellidos:'PRUEBA',perfilNombres:'ANA',dni:'30123456',sexo:'F',perfilLocalidad:'Resistencia'}))adcSetSharedField(id,value);
   inst=[];addInst({name:'Escuela de prueba',localidad:'Resistencia',office:'1438',level:'Secundario',entries:[{type:'asignatura',subject:'Historia',course:'1 1',revista:'Titular',turno:'Mañana',schedule:[2,0,0,0,0,0,0],djIntervals:[{day:0,start:'08:00',end:'09:20'}]}]});
   adcUserStorage.setItem('adc_v08',JSON.stringify(data()));
   adcTra01Panel.startManagement({id:'prorroga-regression',reason:'Prórroga de licencia por razones de salud',ol01Status:'CONDICIONAL',institutionId:inst[0].id,institutionName:inst[0].name,dl01:{institutionId:inst[0].id,desde:'2026-12-21',hasta:'2026-12-23',presentacion:'2026-12-21'},activeStep:'ol01'});
   // Simula la gestión histórica de tres pasos sin alterar sus identificadores.
   const db=JSON.parse(adcUserStorage.getItem('adc_tra01_gestiones_v1')),m=db.items['prorroga-regression'];
   m.steps=m.steps.filter(s=>['ol01','historia-clinica','dictamen-junta'].includes(s.id));
   Object.assign(m.steps.find(s=>s.id==='historia-clinica'),{state:'Confirmado por el docente',done:true});
   m.documents={conservado:{values:{texto:'Borrador histórico'}}};
   adcUserStorage.setItem('adc_tra01_gestiones_v1',JSON.stringify(db));
  });
  const profile=await page.evaluate(()=>JSON.stringify(inst));
  await page.evaluate(()=>adcTra01Panel.resumeManagement('prorroga-regression'));
  const panel=page.locator('#olTra01Mount [data-tra01-panel]');
  assert.deepEqual(await panel.locator('[data-tra01-step-id]').evaluateAll(nodes=>nodes.map(n=>n.dataset.tra01StepId)),['nota-pedido','ol01','dj01','dj02','historia-clinica','dictamen-junta']);
  const titles=await panel.locator('.mt2-tra01-step-copy>strong').allTextContents();
  assert.ok(titles.every((title,index)=>title.startsWith(String(index+1).padStart(2,'0')+' - ')),JSON.stringify(titles));
  assert.match(await panel.locator('[data-tra01-count]').textContent(),/1 de 6/);
  assert.equal(await panel.locator('[data-tra01-step-id="historia-clinica"]').getAttribute('data-tra01-done'),'true');
  await panel.locator('[data-tra01-step-open="nota-pedido"]').click();
  const note=page.locator('#adcTra01RefDialog'),text=note.locator('textarea');
  await text.waitFor({state:'visible'});
  assert.match(await text.inputValue(),/PRUEBA.*ANA|ANA.*PRUEBA/);
  await text.fill('Nota Pedido de Licencia\n\nTexto corregido y conservado para esta gestión.\nFirma: ANA PRUEBA');
  assert.match(await note.locator('[role=status]').textContent(),/guardada/);
  await note.getByRole('button',{name:'Continuar al Siguiente Paso >',exact:true}).click();
  assert.equal(await note.isVisible(),false);
  assert.equal(await page.locator('#adcOL').isVisible(),true);
  await panel.locator('[data-tra01-step-open="dj01"]').click();
  assert.equal(await page.locator('#dj').isVisible(),true);
  await page.locator('#djTra01Mount [data-tra01-step-open="dj02"]').click();
  assert.equal(await page.locator('#dj02').isVisible(),true);
  await page.locator('#dj02Tra01Mount [data-tra01-step-open="nota-pedido"]').click();
  assert.match(await text.inputValue(),/Texto corregido y conservado/);
  await note.getByRole('button',{name:'Continuar al Siguiente Paso >',exact:true}).click();
  await panel.locator('[data-tra01-download-all]').click();
  const downloadPromise=page.waitForEvent('download');
  await page.locator('[data-bundle-for="nota-pedido"][data-bundle-action="download"]').click();
  const download=await downloadPromise;assert.equal(download.suggestedFilename(),'Nota-pedido-de-licencia.pdf');
  const pdfText=await page.evaluate(async bytes=>{
   const pdfjs=await import(new URL('assets/vendor/pdfjs/pdf.min.mjs',location.href).href);
   pdfjs.GlobalWorkerOptions.workerSrc=new URL('assets/vendor/pdfjs/pdf.worker.min.mjs',location.href).href;
   const pdf=await pdfjs.getDocument({data:Uint8Array.from(bytes)}).promise;
   return (await(await pdf.getPage(1)).getTextContent()).items.map(item=>item.str).join(' ');
  },Array.from(fs.readFileSync(await download.path())));
  assert.match(pdfText,/Texto corregido y conservado para esta gestión/);
  await page.keyboard.press('Escape');
  const saved=await page.evaluate(()=>adcTra01Panel.getManagement('prorroga-regression'));
  assert.equal(saved.documents.conservado.values.texto,'Borrador histórico');
  assert.match(saved.documents.notaPedido.values.texto,/Texto corregido/);
  assert.equal(saved.steps.find(s=>s.id==='nota-pedido').done,false,'Descargar no marca preparado');
  assert.equal(await page.evaluate(()=>JSON.stringify(inst)),profile);
  await page.evaluate(()=>{
   adcTra01Panel.startManagement({id:'otra-prorroga',reason:'Prórroga de licencia por razones de salud',institutionId:inst[0].id,institutionName:inst[0].name});
   adcTra01Panel.openStepById('nota-pedido');
  });
  assert.doesNotMatch(await text.inputValue(),/Texto corregido y conservado/,'Una gestión nueva no recibe la nota de otra');
  await text.fill('Nota exclusiva de otra gestión.');
  await note.getByRole('button',{name:'Continuar al Siguiente Paso >',exact:true}).click();
  await page.evaluate(async()=>{await adcTra01Panel.resumeManagement('prorroga-regression');await adcTra01Panel.openStepById('nota-pedido');});
  assert.match(await text.inputValue(),/Texto corregido y conservado/,'Volver recupera sólo la nota de la gestión original');
  assert.doesNotMatch(await text.inputValue(),/Nota exclusiva de otra gestión/);
  await note.getByRole('button',{name:'Continuar al Siguiente Paso >',exact:true}).click();
  await page.reload();
  await page.evaluate(async()=>{await adcTra01Panel.resumeManagement('prorroga-regression');await adcTra01Panel.openStepById('nota-pedido');});
  assert.match(await text.inputValue(),/Texto corregido y conservado/,'La nota se recupera después de recargar');
  await page.setViewportSize({width:390,height:844});
  assert.ok(await note.evaluate(n=>n.getBoundingClientRect().width<=innerWidth),'Editor de nota dentro del ancho móvil');
  await page.evaluate(()=>window.dispatchEvent(new Event('adc:account-locked')));
  assert.equal(await note.isVisible(),false);
  assert.equal(await note.locator('textarea').count(),0,'Bloquear la cuenta retira el texto de la nota del DOM');
  assert.deepEqual(errors,[]);
 }finally{await browser.close();server.closeAllConnections();await new Promise(r=>server.close(r));}
});
