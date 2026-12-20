const {test}=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),os=require('node:os');
const {chromium}=require(path.join(os.homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));

test('Enfermedad por largo tratamiento: Pruebas A, B, C, D y E, persistencia aislada y regresiones',{timeout:150000},async()=>{
 const server=require('../tools/motor01-preview.cjs').createMotor01Server();
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await require('./support/dialogos.cjs').autoDialogs(page);
  await page.route(/^https:\/\//,r=>r.abort());
  await page.goto(`http://127.0.0.1:${server.address().port}/adc/index.html?adc-preview=1&adc-inicio=1`);

  // Precargar Perfil Docente con instituciones, espacios curriculares, revista, horarios y vigencia
  await page.evaluate(()=>{
   adcSetSharedField('perfilApellidos','GÓMEZ');
   adcSetSharedField('perfilNombres','ANA');
   adcSetSharedField('dni','30123456');
   $('sexo').value='F';
   inst=[];
   addInst({
    name:'Escuela Uno',
    localidad:'Resistencia',
    office:'1438',
    level:'Secundario',
    entries:[{
     type:'asignatura',
     subject:'Matemática',
     course:'1 1',
     revista:'Titular',
     turno:'Mañana',
     schedule:[2,2,2,2,2,0,0],
     djPeriods:[{id:'p1',desde:'2024-03-01',hasta:'',modo:'continua'}],
     djIntervals:[{day:0,start:'08:00',end:'09:20'}]
    }]
   });
   addInst({
    name:'Escuela Dos',
    office:'1502',
    level:'Secundario',
    entries:[{
     type:'asignatura',
     subject:'Historia',
     course:'2 1',
     revista:'Suplente',
     turno:'Tarde',
     schedule:[0,3,0,3,0,0,0],
     djPeriods:[{id:'p2',desde:'2026-03-01',hasta:'2026-12-15',modo:'fecha'}]
    }]
   });
   adcUserStorage.setItem('adc_v08',JSON.stringify(data()));
  });
  const profileBefore=await page.evaluate(()=>({inst:JSON.stringify(inst),nombre:$('nombre').value,dni:$('dni').value}));

  // --- PRUEBA A: Primera solicitud (paso directo al visor DL-01 con panel lateral izquierdo) ---
  await page.locator('#adcTabTramites2').click();
  await page.locator('[data-mt2-reason-category="Licencias por razones de salud"]').click();
  await page.locator('[data-mt2-reason="Enfermedad de largo tratamiento"]').click();

  const main=page.locator('#adcLongTreatment'),side=page.locator('#adcLongTreatmentSide');
  const crumb=page.locator('body > .wrap > .adc-tramites-breadcrumbs');
  async function startRequest(kind,{schoolIndex=1,from='2026-03-02',until='',days='60'}={}){
   const choice=kind==='extension'?'Solicitar una Prórroga o Continuidad':'Solicitar la licencia por Primera Vez';
   await main.getByRole('button',{name:choice,exact:true}).click();
   await main.locator('#adcLongIntakeSchool').selectOption({index:schoolIndex});
   await main.getByRole('button',{name:'Continuar',exact:true}).click();
   if(days)await main.locator('#adcLongIntakeDays').fill(days);
   await main.locator('#adcLongIntakeFrom').fill(from);
   if(until)await main.locator('#adcLongIntakeUntil').fill(until);
   await main.getByRole('button',{name:'Continuar',exact:true}).click();
   assert.match(await main.innerText(),/Paso 4 de 4/);
   await main.getByRole('button',{name:'Continuar',exact:true}).click();
   assert.equal(await main.locator('#adcLongIntakeDelivery').isVisible(),true);
   await main.locator('#adcLongIntakeDelivery').fill('31/02/2026');
   await main.getByRole('button',{name:'Continuar',exact:true}).click();
   assert.equal(await main.locator('#adcLongIntakeDelivery').isVisible(),true);
   await main.locator('#adcLongIntakeDelivery').fill('02/03/2026');
   assert.equal(await main.locator('#adcLongIntakeDeliveryCalendar').inputValue(),'2026-03-02');
   assert.equal(await main.locator('#adcLongIntakeDelivery').evaluate(n=>getComputedStyle(n).fontSize),'14px');
   await main.locator('#adcLongIntakeDeliveryCalendar').fill('2026-03-03');
   await main.locator('#adcLongIntakeDeliveryCalendar').dispatchEvent('change');
   assert.equal(await main.locator('#adcLongIntakeDelivery').inputValue(),'03/03/2026');
   await main.getByRole('button',{name:'Continuar',exact:true}).click();
   assert.match(await main.innerText(),/Confirmá la información del Perfil Docente/);
   assert.match(await main.innerText(),/GÓMEZ.*ANA.*30\.?123\.?456/s);
   assert.match(await main.innerText(),/Escuela Uno.*Matemática.*10 hora\(s\) semanales/s);
   await main.getByRole('button',{name:'Confirmar y abrir DL-01',exact:true}).click();
  }
  assert.equal(await main.isVisible(),true);
  assert.equal(await side.isVisible(),false,'El panel lateral recién aparece al abrir DL-01');
  assert.match(await main.innerText(),/¿Qué necesitás realizar\?/);
  assert.doesNotMatch(await main.innerText(),/Consultar o continuar una solicitud iniciada/);
  await startRequest('first');

  assert.equal(await main.locator('#adcLongDL01Presentacion').inputValue(),'2026-03-03');
  // El flujo confirma institución, período y datos del Perfil Docente antes de abrir el visor DL-01
  assert.equal(await side.isVisible(),true);
  assert.equal(await side.locator('#adcLongTreatmentProgressTitle').textContent(),'Tu trámite paso a paso');
  assert.equal(await side.locator('[data-tra01-subtitle]').textContent(),'Enfermedad por largo tratamiento');
  assert.equal(await main.locator('h2').first().textContent(),'Enfermedad por Largo Tratamiento (FORMULARIO DL-01)');
  assert.doesNotMatch(await main.innerText(),/2 · Revisá instituciones, cargos y situación de revista/);
  assert.equal(await main.locator('input[type=file],textarea').count(),0);

  // Orden exacto de los 6 documentos en el panel lateral
  const stepIds=await side.locator('[data-tra01-step-id]').evaluateAll(nodes=>nodes.map(n=>n.dataset.tra01StepId));
  assert.deepEqual(stepIds,['dl01','ol01','dj01','note','certificate','dictamen']);
  assert.equal(await side.locator('[data-tra01-step-id=dl01]').getAttribute('data-tra01-active'),'true');

  // Esperar renderizado real del canvas oficial del DL-01
  await page.waitForFunction(()=>document.querySelectorAll('#adcLongTreatment .adc-long-dl01-page canvas').length>=1);
  assert.equal(await main.locator('.adc-long-pdf-overlay').count()>=3,true,'Overlays editables sobre la hoja oficial DL-01');

  // --- PRUEBA D: Precarga automática desde Perfil Docente sin mutarlo al editar en la gestión ---
  assert.equal(await main.locator('#adcLongDL01School option').count(),1,'La gestión queda acotada a la institución elegida');
  assert.equal(await main.locator('.adc-long-inst-group').count(),1,'Sólo muestra los cargos de la institución seleccionada');
  assert.match(await main.locator('.adc-long-personal-box summary').innerText(),/GÓMEZ.*ANA.*30\.?123\.?456/i);

  // La precarga de la gesti?n conserva el Perfil Docente.
  const profileAfterLocalEdit=await page.evaluate(()=>({inst:JSON.stringify(inst),nombre:$('nombre').value,dni:$('dni').value}));
  assert.deepEqual(profileAfterLocalEdit,profileBefore,'Las ediciones en la gestión no modifican el Perfil Docente');

  // --- PRUEBA C: Modificar datos en DL-01, navegar a OL-01, DJ-01, Nota, Certificado y Dictamen, actualizar breadcrumbs y conservar DL-01 ---
  await main.locator('#adcLongDL01Presentacion').fill('2026-03-02');
  await main.locator('#adcLongDL01Presentacion').dispatchEvent('change');
  await main.locator('#adcLongDL01Disposicion').fill('DISP-101/26');
  await main.locator('#adcLongDL01Disposicion').dispatchEvent('change');
  await page.waitForFunction(()=>document.querySelectorAll('#adcLongTreatment .adc-long-dl01-page canvas').length>=1);

  assert.match(await crumb.innerText(),/Mis trámites.*Trámite Nuevo.*Enfermedad por largo tratamiento.*DL-01/s);

  // Marcar DL-01 como Preparado y verificar indicador de avance
  await side.locator('[data-tra01-step-toggle=dl01]').click();
  assert.equal(await side.locator('[data-tra01-step-id=dl01]').getAttribute('data-tra01-state'),'Preparado');
  assert.equal(await side.locator('[role=progressbar]').getAttribute('aria-valuenow'),'1');
  assert.equal(await page.evaluate(()=>JSON.parse(adcUserStorage.getItem('adc_tra01_largo_v1')).items[0].submitted),false,'Preparado no equivale a Presentado');

  // Pasar a OL-01
  await page.evaluate(()=>{
   adcTra01Panel.startManagement({id:'layout-common',reason:'Enfermedad o lesión común',institutionId:inst[0].id,institutionName:inst[0].name});
   adcTra01Panel.setActiveForm('ol01');
  });
  await side.locator('[data-tra01-step-open=ol01]').click();
  assert.equal(await page.locator('#adcOL').isVisible(),true);
  assert.equal(await page.locator('#olTra01Mount').isVisible(),false,'Largo tratamiento no conserva el panel de otra gestión');
  assert.equal(await page.locator('#adcOL').getAttribute('data-ol-tra01'),null,'No anida otra distribución de dos columnas dentro del OL-01');
  const olLayout=await page.evaluate(()=>{
   const side=document.getElementById('adcLongTreatmentSide'),form=document.getElementById('adcOL');
   const a=side.getBoundingClientRect(),b=form.getBoundingClientRect();
   const sheet=document.getElementById('adcOLSheet').getBoundingClientRect();
   return {sideWidth:a.width,formWidth:b.width,gap:b.left-a.right,deltaY:sheet.top-a.top,position:getComputedStyle(side).position,overflow:getComputedStyle(side).overflowY};
  });
  assert.ok(Math.abs(olLayout.sideWidth-11.56*96/2.54)<1,JSON.stringify(olLayout));
  assert.ok(olLayout.formWidth>800&&olLayout.formWidth<=24.26*96/2.54+1,JSON.stringify(olLayout));
  assert.ok(Math.abs(olLayout.gap-.5*96/2.54)<1,JSON.stringify(olLayout));
  assert.ok(Math.abs(olLayout.deltaY)<1,JSON.stringify(olLayout));
  assert.equal(olLayout.position,'static');
  assert.equal(olLayout.overflow,'visible');
  await page.evaluate(()=>{
   const id=JSON.parse(adcUserStorage.getItem('adc_tra01_largo_v1')).current;
   adcLongTreatment.deactivate();
   adcTra01Panel.setActiveForm('ol01');
   adcLongTreatment.resumeManagement(id);
  });
  assert.equal(await page.locator('#olTra01Mount').isVisible(),false,'Retomar OL-01 también retira el panel de enfermedad común');
  assert.equal(await page.locator('#adcOL').getAttribute('data-ol-tra01'),null);
  async function assertOLCentered(){
   await page.waitForFunction(()=>{
    const viewport=document.querySelector('#adcOLSheet .adc-mt2-viewport'),paper=viewport.querySelector('.adc-ol-paper');
    const v=viewport.getBoundingClientRect(),p=paper.getBoundingClientRect();
    return Math.abs(p.left+p.width/2-(v.left+viewport.clientLeft+viewport.clientWidth/2))<2;
   },null,{timeout:5000});
  }
  await assertOLCentered();
  const olZoom=page.locator('#adcOLSheet .adc-pdf-navigation input[type=range]');
  for(const zoom of ['50','150']){
   await olZoom.evaluate((node,value)=>{node.value=value;node.dispatchEvent(new Event('input',{bubbles:true}));},zoom);
   await assertOLCentered();
  }
  await page.setViewportSize({width:390,height:844});
  await assertOLCentered();
  const mobileOL=await page.locator('#adcOL').boundingBox(),mobileSide=await side.boundingBox();
  assert.ok(mobileSide.y+mobileSide.height<=mobileOL.y+1,JSON.stringify({mobileSide,mobileOL,styles:await side.evaluate(n=>({order:getComputedStyle(n).order,margin:getComputedStyle(n).margin,display:getComputedStyle(n.parentElement).display}))}));
  assert.ok(mobileOL.width<=390,'OL-01 conserva el ancho disponible en móvil');
  await page.setViewportSize({width:1440,height:1000});
  await assertOLCentered();
  assert.equal(await page.locator('#adcOLQuery').isVisible(),false,'El recorrido ya confirmó el motivo');
  assert.equal(await page.locator('#adcOLFamilyStage').isVisible(),false);
  const olContext=await page.evaluate(()=>{
   const f=document.getElementById('adcOLForm').elements;
   return {reason:f.catalogReason.value,from:f.from.value,until:f.until.value,signDate:f.signDate.value,school:f.school.value};
  });
  assert.equal(olContext.reason,'Enfermedad de largo tratamiento');
  assert.equal(olContext.from,'2026-03-02');
  assert.equal(olContext.until,'2026-04-30');
  assert.equal(olContext.signDate,'2026-03-02');
  assert.ok(olContext.school);
  assert.equal(await side.isVisible(),true);
  assert.equal(await side.locator('[data-tra01-step-id=ol01]').getAttribute('data-tra01-active'),'true');
  assert.match(await crumb.innerText(),/Enfermedad por largo tratamiento.*OL-01/s);

  // Pasar a DJ-01 y verificar que recupera instituciones/cargos del Perfil Docente
  await side.locator('[data-tra01-step-open=dj01]').click();
  assert.equal(await page.locator('#dj').isVisible(),true);
  assert.equal(await page.locator('[data-dj01-input="dj01-p2-lugar"]').inputValue(),'Resistencia, Chaco');
  assert.match(await page.locator('[data-dj01-input="dj01-p2-fecha"]').inputValue(),/2 de marzo de 2026/);
  assert.equal(await side.isVisible(),true);
  assert.match(await page.locator('#dj').innerText(),/Escuela Uno/);
  assert.equal(await side.evaluate(node=>node.parentElement.id),'djTra01Mount');
  const compactToggle=page.locator('#djPresentedCompactToggle');
  if(await compactToggle.getAttribute('aria-expanded')==='true')await compactToggle.click();
  assert.equal(await page.locator('#djCargoList').isVisible(),false);
  assert.equal(await page.locator('#djPresentedAt').isVisible(),false);
  assert.equal(await page.locator('.dj-inst-heading').isVisible(),true);
  const compactRect=await page.locator('#djPresentedBox').boundingBox(),workflowRect=await side.boundingBox();
  assert.ok(workflowRect.y>=compactRect.y+compactRect.height-1,'Seguimiento debajo de la fila compacta');
  await compactToggle.click();
  assert.equal(await page.locator('#djCargoList').isVisible(),true);
  await compactToggle.click();
  assert.match(await crumb.innerText(),/Enfermedad por largo tratamiento.*DJ-01/s);

  // Pasar a Nota de solicitud de licencia, Certificado médico y Dictamen médico — SIE
  await page.evaluate(()=>{
   const showPreview=window.adcDL01ShowPreview;
   window.adcDL01ShowPreview=(frame,bytes,...args)=>{
    if(frame.title==='Impresión de nota de largo tratamiento')window.testNoteBytes=Array.from(bytes);
    return showPreview(frame,bytes,...args);
   };
  });
  await side.locator('[data-tra01-step-open=note]').click();
  assert.equal(await main.isVisible(),true);
  assert.match(await main.locator('.adc-long-note-preview').textContent(),/DL-01 — Disposición de Licencia.*OL-01 — Solicitud de Licencia.*DJ-01/s);
  await main.locator('[data-note-field="nombre"]').waitFor();
  assert.equal(await main.locator('[data-note-field="nombre"]').inputValue(),profileBefore.nombre);
  assert.equal(await main.locator('[data-note-field="fecha"]').inputValue(),'02 de marzo de 2026');
  assert.equal(await main.locator('[data-note-field="lugar"]').evaluate(n=>getComputedStyle(n).textAlign),'right');
  assert.equal(await main.locator('[data-note-field="fecha"]').evaluate(n=>getComputedStyle(n).textAlign),'left');
  assert.equal(await main.locator('[data-note-field="lugar"]').inputValue(),'Resistencia');
  const noteBox=await main.evaluate(root=>{
   const box=root.getBoundingClientRect(),content=root.querySelector('.adc-long-content').getBoundingClientRect();
   const css=getComputedStyle(root),bottom=(parseFloat(css.paddingBottom)||0)+(parseFloat(css.borderBottomWidth)||0)+(parseFloat(getComputedStyle(root.querySelector('.adc-long-content')).marginBottom)||0);
   return {extra:box.bottom-content.bottom-bottom,minHeight:css.minHeight,height:css.height,style:root.getAttribute('style')};
  });
  assert.equal(noteBox.minHeight,'0px');
  assert.ok(noteBox.extra>=0&&noteBox.extra<=20,'Sólo queda el espaciado normal de la tarjeta: '+JSON.stringify(noteBox));
  const noteActions=main.locator('.adc-long-viewer-toolbar');
  assert.deepEqual(await noteActions.locator('button').allTextContents(),['Copiar Texto de Nota','Continuar al Siguiente Paso >']);
  assert.equal(await noteActions.locator('a').count(),0);
  await main.locator('[data-note-field="profesional"]').fill('María López');
  await main.locator('[data-note-field="profesional"]').dispatchEvent('change');
  await page.waitForFunction(()=>document.querySelector('.adc-long-note-status')?.textContent.startsWith('Nota lista'));
  assert.equal(await main.locator('[data-note-field="profesional"]').inputValue(),'María López');
  const noteOutput=await page.evaluate(async()=>{
   const pdfjs=await import(new URL('assets/vendor/pdfjs/'+'pdf.min.mjs',location.href).href);
   pdfjs.GlobalWorkerOptions.workerSrc=new URL('assets/vendor/pdfjs/'+'pdf.worker.min.mjs',location.href).href;
   const bytes=new Uint8Array(window.testNoteBytes);
   const pdf=await pdfjs.getDocument({data:bytes.slice()}).promise;
   const pg=await pdf.getPage(1),canvas=document.createElement('canvas'),viewport=pg.getViewport({scale:1.5});
   canvas.width=viewport.width;canvas.height=viewport.height;
   await pg.render({canvasContext:canvas.getContext('2d'),viewport}).promise;
   return {text:(await pg.getTextContent()).items.map(item=>item.str).join(' '),png:canvas.toDataURL('image/png').split(',')[1],pdf:Array.from(bytes)};
  });
  assert.match(noteOutput.text,/María López/);
  assert.match(noteOutput.text,/Al Sr\/a Dir\.\/a de/);
  assert.match(noteOutput.text,/02 de marzo de 2026/);
  assert.match(noteOutput.text,/30.?123.?456/);
  assert.doesNotMatch(noteOutput.text,/32\.938\.226|José Miguel/);
  require('fs').mkdirSync('output/pdf',{recursive:true});
  require('fs').writeFileSync('output/nota-largo-tratamiento-completada.png',Buffer.from(noteOutput.png,'base64'));
  require('fs').writeFileSync('output/pdf/nota-largo-tratamiento-ejemplo.pdf',Buffer.from(noteOutput.pdf));
  assert.match(await crumb.innerText(),/Nota de solicitud de licencia/);

  await page.evaluate(()=>{inst[0].level='Superior';adcLongTreatment.openStep('note');});
  await main.locator('[data-note-field="fecha"]').waitFor();
  await main.locator('[data-note-field="fecha"]').fill('07 de diciembre de 2026');
  await main.locator('[data-note-field="fecha"]').dispatchEvent('change');
  await page.waitForFunction(()=>document.querySelector('.adc-long-note-status')?.textContent.startsWith('Nota lista'));
  const higherNote=await page.evaluate(async()=>{
   const pdfjs=await import(new URL('assets/vendor/pdfjs/'+'pdf.min.mjs',location.href).href);
   const pdf=await pdfjs.getDocument({data:new Uint8Array(window.testNoteBytes)}).promise;
   const pg=await pdf.getPage(1),canvas=document.createElement('canvas'),viewport=pg.getViewport({scale:1.5});
   canvas.width=viewport.width;canvas.height=viewport.height;await pg.render({canvasContext:canvas.getContext('2d'),viewport}).promise;
   return {text:(await pg.getTextContent()).items.map(x=>x.str).join(' '),png:canvas.toDataURL('image/png').split(',')[1]};
  });
  assert.match(higherNote.text,/Al Sr\/a Rector\/a de/);
  assert.match(higherNote.text,/07 de diciembre de 2026/);
  require('fs').writeFileSync('output/nota-largo-tratamiento-superior.png',Buffer.from(higherNote.png,'base64'));
  await page.evaluate(()=>{inst[0].level='Secundario';});

  await main.getByRole('button',{name:'Continuar al Siguiente Paso >',exact:true}).click();
  await side.locator('[data-tra01-step-open=note]').click();
  await main.locator('[data-note-field="profesional"]').waitFor();
  assert.equal(await main.locator('[data-note-field="profesional"]').inputValue(),'María López','Conserva las correcciones al volver a la nota');

  await side.locator('[data-tra01-step-open=certificate]').click();
  assert.match(await main.innerText(),/no solicita ni almacena archivos clínicos/i);
  const certificateImage=main.locator('.adc-long-certificate-example img');
  await certificateImage.waitFor();
  await certificateImage.evaluate(img=>img.decode());
  assert.equal(await certificateImage.isVisible(),true);
  assert.equal(await main.getByRole('button',{name:'Ver ilustración orientativa',exact:true}).count(),0);
  assert.equal(await main.evaluate(root=>{
   const notice=root.querySelector('.adc-long-privacy-note'),figure=root.querySelector('.adc-long-certificate-example'),source=root.querySelector('.adc-long-source');
   return Boolean(notice.compareDocumentPosition(figure)&Node.DOCUMENT_POSITION_FOLLOWING)&&Boolean(figure.compareDocumentPosition(source)&Node.DOCUMENT_POSITION_FOLLOWING);
  }),true,'El ejemplo aparece entre privacidad y fuente');
  assert.equal(await main.locator('input[type=file]').count(),0);
  assert.match(await crumb.innerText(),/Certificado médico/);

  await side.locator('[data-tra01-step-open=dictamen]').click();
  assert.match(await main.innerText(),/Sistema de Información Educativa \(SIE\)/);
  const dictamenFrame=main.locator('.adc-long-dictamen-example iframe');
  await page.waitForFunction(()=>document.querySelector('.adc-long-dictamen-example iframe')?.dataset.adcPreviewState==='ready');
  assert.equal(await dictamenFrame.isVisible(),true);
  assert.equal(await main.getByRole('button',{name:'Ver ilustración orientativa',exact:true}).count(),0);
  assert.equal(await main.evaluate(root=>{
   const checklist=root.querySelector('.adc-long-note-checklist'),example=root.querySelector('.adc-long-dictamen-example'),source=root.querySelector('.adc-long-source');
   return Boolean(checklist.compareDocumentPosition(example)&Node.DOCUMENT_POSITION_FOLLOWING)&&Boolean(example.compareDocumentPosition(source)&Node.DOCUMENT_POSITION_FOLLOWING);
  }),true,'El PDF se ubica entre los casilleros SIE y la fuente');
  const dictamenPng=await dictamenFrame.evaluate(frame=>frame.contentDocument.querySelector('canvas').toDataURL('image/png').split(',')[1]);
  require('fs').writeFileSync('output/dictamen-sie-ejemplo.png',Buffer.from(dictamenPng,'base64'));
  assert.match(await crumb.innerText(),/Dictamen médico — SIE/);

  // Regresar al DL-01 y comprobar que todos los cambios se conservaron
  await side.locator('[data-tra01-step-open=dl01]').click();
  assert.equal(await main.locator('#adcLongDL01Desde').inputValue(),'2026-03-02');
  assert.equal(await main.locator('#adcLongDL01Hasta').inputValue(),'2026-04-30');
  assert.equal(await main.locator('#adcLongDL01Presentacion').inputValue(),'2026-03-02');
  assert.equal(await main.locator('#adcLongDL01Disposicion').inputValue(),'DISP-101/26');
  assert.equal(await main.locator('#adcLongDL01Nombre').inputValue(),profileBefore.nombre);
  assert.equal(await main.locator('.adc-long-inst-group').first().locator('select[data-long-post-revista]').inputValue(),'Titular');

  const firstId=await page.evaluate(()=>JSON.parse(adcUserStorage.getItem('adc_tra01_largo_v1')).current);

  // --- PRUEBA B: Prórroga o continuidad (vinculación, preservación de origen, cambios en perfil y múltiples orígenes) ---
  await crumb.getByRole('button',{name:'Enfermedad por largo tratamiento',exact:true}).click();
  assert.equal(await side.isVisible(),false);
  assert.match(await main.innerText(),/¿Qué necesitás realizar\?/);

  // Simular un cambio posterior en el Perfil Docente antes de pedir la prórroga
  await page.evaluate(()=>{inst[0].entries[0].revista='Interino';});
  await startRequest('extension',{from:'2026-05-01'});

  // Con 1 gestión previa, vincula automáticamente y abre el nuevo DL-01 sin sobrescribir la primera
  assert.equal(await side.isVisible(),true);
  assert.match(await main.locator('.adc-long-extension-banner').innerText(),/Prórroga vinculada a gestión anterior.*02\/03\/2026 al 30\/04\/2026/);
  assert.equal(await side.locator('[data-tra01-step-id=dl01]').getAttribute('data-tra01-state'),'En preparación');
  assert.equal(await main.locator('#adcLongDL01Desde').evaluate(n=>n.closest('.adc-long-field').classList.contains('is-attention')),false,'Las fechas elegidas en el paso previo quedan confirmadas');
  assert.match(await main.locator('.adc-long-diff-alert').innerText(),/Cambio en Perfil Docente.*Matemática/);

  const dbAfterExt=await page.evaluate(()=>JSON.parse(adcUserStorage.getItem('adc_tra01_largo_v1')));
  assert.equal(dbAfterExt.items.length,2);
  const originItem=dbAfterExt.items.find(x=>x.id===firstId);
  const extItem=dbAfterExt.items.find(x=>x.id!==firstId);
  assert.equal(originItem.dl01.desde,'2026-03-02','La solicitud anterior permanece intacta');
  assert.equal(originItem.dl01.disposicion,'DISP-101/26');
  assert.equal(extItem.kind,'extension');
  assert.equal(extItem.originId,firstId);
  assert.ok(extItem.profileSnapshot?.capturedAt,'Guarda snapshot de referencia del perfil');
  assert.ok(extItem.updatedAt,'Guarda fecha de actualización');

  // Con más de una gestión para la institución, no se vincula un origen arbitrario.
  assert.equal(await side.getByRole('button',{name:'Cambiar o crear otra gestión',exact:true}).count(),0);
  await page.evaluate(()=>window.adcLongTreatment.open());
  await startRequest('extension',{from:'2026-07-01',until:'2027-08-04',days:'400'});
  const ambiguousExt=await page.evaluate(()=>JSON.parse(adcUserStorage.getItem('adc_tra01_largo_v1')).items.at(-1));
  assert.equal(ambiguousExt.originId,null);
  assert.equal(ambiguousExt.originPending,true);
  assert.equal(ambiguousExt.dl01.days,'400','El recorrido no impone el máximo de 366 días del flujo de enfermedad común');
  assert.equal(ambiguousExt.dl01.hasta,'2027-08-04','Los períodos largos pueden especificarse manualmente');
  await page.waitForFunction(()=>document.querySelectorAll('#adcLongTreatment .adc-long-dl01-page canvas').length>=1);
  assert.equal((await main.locator('.adc-long-sheet-status').innerText()).trim(),'','El DL-01 se renderiza también para períodos mayores a 366 días sin leyenda adicional');

  // Las gestiones guardadas siguen disponibles, sin ofrecer la opción de iniciar por «continuar».
  await page.evaluate(()=>window.adcLongTreatment.open());
  await main.getByRole('button',{name:'Cancelar recorrido'}).click();
  await main.getByRole('button',{name:'Retomar gestión',exact:true}).first().click();
  assert.equal(await side.isVisible(),true);

  // --- PRUEBA E: Light Mode, Dark Mode, escritorio (2 columnas) y móvil (panel compacto sin desborde) ---
  await page.setViewportSize({width:1440,height:1000});
  const [sideRect,mainRect]=await Promise.all([side.boundingBox(),main.boundingBox()]);
  assert.ok(sideRect.x+sideRect.width<=mainRect.x+2,'En escritorio el panel lateral va a la izquierda del visor');

  for(const width of [390,768,1440]){
   await page.setViewportSize({width,height:950});
   for(const theme of ['light','dark']){
    await page.evaluate(t=>document.documentElement.dataset.theme=t,theme);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,`Sin desborde horizontal en ${width}px (${theme})`);
    if(width===390){
     assert.equal(await side.locator('.mt2-tra01-panel').isVisible(),true,'En móvil el box de seguimiento permanece visible como en Enfermedad común');
     const [mobileSideRect,mobileMainRect]=await Promise.all([side.boundingBox(),main.boundingBox()]);
     assert.ok(mobileSideRect.y+mobileSideRect.height<=mobileMainRect.y+1,'En móvil el box aparece antes del formulario');
    }
   }
  }
  await page.setViewportSize({width:1440,height:1000});

  // Verificación de aislamiento, cuota simulada, prórroga sin origen, otros motivos y bloqueo de cuenta
  assert.equal(await page.evaluate(()=>adcUserStorage.syncable('adc_tra01_largo_v1')),false);
  const savedRaw=await page.evaluate(()=>adcUserStorage.getItem('adc_tra01_largo_v1'));
  await page.evaluate(()=>{window.origLongStore=adcUserStorage;window.adcUserStorage={...adcUserStorage,setItem(){throw Error('Cuota simulada');}};});
  await side.locator('[data-tra01-step-open=certificate]').click();
  assert.match(await main.locator('.adc-long-status').innerText(),/No se pudo guardar/);
  await page.evaluate(()=>window.adcUserStorage=origLongStore);
  assert.equal(await page.evaluate(()=>adcUserStorage.getItem('adc_tra01_largo_v1')),savedRaw);

  // Prórroga cuando no existe gestión previa
  await page.evaluate(()=>adcUserStorage.setItem('adc_tra01_largo_v1',JSON.stringify({version:1,current:'',items:[]})));
  await page.reload();
  await page.evaluate(()=>adcLongTreatment.open());
  await startRequest('extension');
  assert.equal(await side.isVisible(),true);
  assert.equal(await page.evaluate(()=>JSON.parse(adcUserStorage.getItem('adc_tra01_largo_v1')).items[0].originPending),true);

  // Otros motivos no se ven afectados
  await page.locator('[data-adc-tramites-section=new]').click();
  assert.equal(await side.isVisible(),false);
  await page.locator('[data-mt2-reason-category="Licencias por razones de salud"]').click();
  await page.locator('[data-mt2-reason="Tareas pasivas"]').click();
  assert.equal(await page.getByRole('dialog',{name:'Asistente de trámites'}).isVisible(),true);
  assert.equal(await side.isVisible(),false);
  await page.keyboard.press('Escape');

  // Bloqueo de cuenta limpia estado y vistas
  await page.evaluate(()=>{window.dispatchEvent(new Event('adc:account-locked'));});
  assert.equal(await side.isVisible(),false);
  assert.equal(await main.isVisible(),false);

  // Compatibilidad con registro histórico v1
  await page.reload();
  await page.evaluate(()=>{
   const legacy={id:'legacy-1',kind:'first',createdAt:'2026-01-15T10:00:00.000Z',posts:{},tasks:{certificate:{done:true}},submitted:false};
   adcUserStorage.setItem('adc_tra01_largo_v1',JSON.stringify({version:1,current:'legacy-1',items:[legacy]}));
   adcLongTreatment.open();
  });
  await main.getByRole('button',{name:'Cancelar recorrido'}).click();
  await main.getByRole('button',{name:'Retomar gestión',exact:true}).click();
  assert.equal(await side.isVisible(),true);
  assert.equal(await side.locator('[data-tra01-step-id=certificate]').getAttribute('data-tra01-state'),'Preparado');

  assert.deepEqual(errors,[]);
 }finally{
  await browser.close();
  server.closeAllConnections();
  await new Promise(r=>server.close(r));
 }
});

test('Largo tratamiento: ventana final con formularios para descargar o imprimir y ZIP',{timeout:240000},async()=>{
 const fs=require('node:fs'),zlib=require('node:zlib');
 const server=require('../tools/motor01-preview.cjs').createMotor01Server();
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
  const context=await browser.newContext({viewport:{width:1440,height:1000},acceptDownloads:true});
  const page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await require('./support/dialogos.cjs').autoDialogs(page);
  await page.route(/^https:\/\//,r=>r.abort());
  await page.goto(`http://127.0.0.1:${server.address().port}/adc/index.html?adc-preview=1&adc-inicio=1`);
  await page.evaluate(()=>{
   adcSetSharedField('perfilApellidos','GÓMEZ');adcSetSharedField('perfilNombres','ANA');adcSetSharedField('dni','30123456');$('sexo').value='F';
   if($('perfilDomicilio'))$('perfilDomicilio').value='Av. Alberdi 120';
   if($('perfilLocalidad'))$('perfilLocalidad').value='Resistencia';
   inst=[];
   addInst({name:'Escuela Uno',localidad:'Resistencia',office:'1438',level:'Secundario',entries:[{type:'asignatura',subject:'Matemática',course:'1 1',revista:'Titular',turno:'Mañana',schedule:[2,2,2,2,2,0,0],djIntervals:[{day:0,start:'08:00',end:'09:20'}]}]});
   addInst({name:'Escuela Dos',localidad:'Resistencia',office:'1502',level:'Secundario',entries:[{type:'asignatura',subject:'Historia',course:'2 1',revista:'Suplente',turno:'Tarde',schedule:[0,3,0,3,0,0,0],djIntervals:[{day:1,start:'14:00',end:'16:00'}]}]});
   adcUserStorage.setItem('adc_v08',JSON.stringify(data()));
  });
  await page.locator('#adcTabTramites2').click();
  await page.locator('[data-mt2-reason-category="Licencias por razones de salud"]').click();
  await page.locator('[data-mt2-reason="Enfermedad de largo tratamiento"]').click();
  const main=page.locator('#adcLongTreatment'),side=page.locator('#adcLongTreatmentSide'),dialog=page.locator('dialog.adc-long-final-dialog');

  // Completar asistente inicial de 4 pasos + confirmación
  await main.getByRole('button',{name:'Solicitar la licencia por Primera Vez',exact:true}).click();
  await main.locator('#adcLongIntakeSchool').selectOption({index:1});
  await main.getByRole('button',{name:'Continuar',exact:true}).click();
  await main.locator('#adcLongIntakeDays').fill('60');
  await main.locator('#adcLongIntakeFrom').fill('2026-03-02');
  await main.getByRole('button',{name:'Continuar',exact:true}).click();
  await main.locator('#adcLongIntakeDelivery').fill('02/03/2026');
  await main.getByRole('button',{name:'Continuar',exact:true}).click();
  await main.getByRole('button',{name:'Confirmar y abrir DL-01',exact:true}).click();

  await page.waitForFunction(()=>document.querySelectorAll('#adcLongTreatment .adc-long-dl01-page canvas').length>=1);
  assert.equal(await dialog.isVisible(),false,'La ventana final no aparece hasta completar el recorrido');
  assert.equal(await side.locator('.adc-long-final-launch').isVisible(),false);

  // Marcar todo el recorrido: al completar el último paso se abre la ventana final
  for(const id of ['dl01','ol01','dj01','note','certificate']){
   await side.locator(`[data-tra01-step-toggle=${id}]`).click();
   assert.equal(await dialog.isVisible(),false,'Todavía faltan documentos: '+id);
  }
  await side.locator('[data-tra01-step-toggle=dictamen]').click();
  assert.equal(await dialog.isVisible(),true,'Se abre la ventana final al completar el recorrido');
  assert.match(await dialog.innerText(),/Tu documentación está lista/);

  // Lista de formularios con los iconos alineados a la derecha y botón ZIP abajo
  const rows=dialog.locator('.adc-long-final-row');
  assert.equal(await rows.count(),6,'DL-01 de la institución seleccionada, OL-01, DJ-01, nota, certificado y dictamen');
  assert.equal(await dialog.locator('.adc-long-final-row[data-external=true]').count(),2);
  assert.equal(await dialog.locator('[data-final-action=download]').count(),4);
  assert.equal(await dialog.locator('[data-final-action=print]').count(),4);
  const firstRow=rows.first(),rowBox=await firstRow.boundingBox(),actionsBox=await firstRow.locator('.adc-long-final-actions').boundingBox();
  assert.ok(actionsBox.x>rowBox.x+rowBox.width/2,'Los iconos quedan en el lateral derecho');
  assert.ok(actionsBox.x+actionsBox.width<=rowBox.x+rowBox.width+1);
  const zipBtn=dialog.locator('[data-final-zip]'),zipBox=await zipBtn.boundingBox(),lastRowBox=await rows.last().boundingBox();
  assert.ok(zipBox.y>=lastRowBox.y+lastRowBox.height-1,'El ZIP queda debajo de toda la lista');
  assert.equal(await zipBtn.innerText(),'Descargar todo como ZIP');

  // Descarga individual de DL-01 y de la Nota (con plantilla oficial Nota-Largo-Tratamiento.pdf)
  const saveDownload=async download=>{const file=path.join(os.tmpdir(),'adc-final-'+Date.now()+'-'+download.suggestedFilename());await download.saveAs(file);return {name:download.suggestedFilename(),bytes:fs.readFileSync(file)};};
  let [download]=await Promise.all([page.waitForEvent('download'),dialog.locator('[data-final-for^="dl01:"][data-final-action=download]').first().click()]);
  let saved=await saveDownload(download);
  assert.equal(saved.name,'DL-01_Escuela-Uno.pdf');assert.equal(saved.bytes.subarray(0,4).toString(),'%PDF');
  [download]=await Promise.all([page.waitForEvent('download'),dialog.locator('[data-final-for=note][data-final-action=download]').click()]);
  saved=await saveDownload(download);
  assert.equal(saved.name,'Nota-solicitud-de-licencia.pdf');assert.equal(saved.bytes.subarray(0,4).toString(),'%PDF');

  // Imprimir uno a uno: prepara el PDF en un marco oculto y solicita la impresión
  await dialog.locator('[data-final-for=note][data-final-action=print]').click();
  await page.waitForFunction(()=>/Diálogo de impresión solicitado|No se pudo imprimir/.test(document.querySelector('[data-final-item=note] .adc-long-final-row-status')?.textContent||''));
  assert.match(await dialog.locator('[data-final-item=note] .adc-long-final-row-status').innerText(),/Diálogo de impresión solicitado/);

  // ZIP con todos los archivos generables
  [download]=await Promise.all([
   page.waitForEvent('download',{timeout:90000}),
   zipBtn.click(),
   (async()=>{
    const review=page.locator('.dj01-validation-backdrop:not([hidden])');
    await review.waitFor({state:'visible',timeout:90000});
    await review.locator('[data-dj-validation-continue]').click();
   })()
  ]);
  saved=await saveDownload(download);
  assert.match(saved.name,/^Licencia-largo-tratamiento_\d{4}-\d{2}-\d{2}\.zip$/);
  const zip=saved.bytes,view=new DataView(zip.buffer,zip.byteOffset,zip.byteLength);
  assert.equal(view.getUint32(zip.length-22,true),0x06054b50,'Fin de directorio ZIP válido');
  const total=view.getUint16(zip.length-22+10,true);let pos=view.getUint32(zip.length-22+16,true);const entries={};
  for(let i=0;i<total;i++){
   assert.equal(view.getUint32(pos,true),0x02014b50);
   const crc=view.getUint32(pos+16,true),size=view.getUint32(pos+24,true),nameLen=view.getUint16(pos+28,true),extra=view.getUint16(pos+30,true),comment=view.getUint16(pos+32,true),local=view.getUint32(pos+42,true);
   const name=zip.subarray(pos+46,pos+46+nameLen).toString();
   const dataStart=local+30+view.getUint16(local+26,true)+view.getUint16(local+28,true),data=zip.subarray(dataStart,dataStart+size);
   assert.equal(zlib.crc32(data),crc,'CRC de '+name);assert.equal(data.subarray(0,4).toString(),'%PDF',name);
   entries[name]=size;pos+=46+nameLen+extra+comment;
  }
  for(const name of ['DL-01_Escuela-Uno.pdf','Nota-solicitud-de-licencia.pdf'])assert.ok(entries[name]>500,'El ZIP incluye '+name);
  assert.ok(total>=2&&total<=4);
  const zipText=await dialog.locator('.adc-long-final-zip-status').innerText();
  assert.match(zipText,new RegExp('ZIP generado con '+total+' de 4 archivos'));
  if(total<4)assert.match(zipText,/No incluidos/,'Informa qué formularios no pudieron incluirse');
  assert.equal(await dialog.isVisible(),true,'La ventana se restituye después de recopilar los formularios');
  assert.equal(await page.evaluate(()=>adcNavigation.current()),'tramites2');

  // Responsive y temas
  for(const width of [390,1440])for(const theme of ['light','dark']){
   await page.setViewportSize({width,height:900});await page.evaluate(t=>document.documentElement.dataset.theme=t,theme);
   const box=await dialog.boundingBox();assert.ok(box.x>=0&&box.x+box.width<=width+1,`Ventana dentro de ${width}px`);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
   const r=await rows.first().boundingBox(),a=await rows.first().locator('.adc-long-final-actions').boundingBox();
   assert.ok(a.x+a.width<=r.x+r.width+1);
  }
  await page.setViewportSize({width:1440,height:1000});

  // Reabrir desde el panel; si se desmarca un paso, deja de ofrecerse
  await dialog.getByRole('button',{name:'Cerrar ventana'}).click();
  assert.equal(await dialog.isVisible(),false);
  await side.locator('.adc-long-final-launch').getByRole('button',{name:'Descargar o imprimir formularios'}).click();
  assert.equal(await dialog.isVisible(),true);
  await dialog.getByRole('button',{name:'Cerrar ventana'}).click();
  await side.locator('[data-tra01-step-toggle=certificate]').click();
  assert.equal(await side.locator('.adc-long-final-launch').isVisible(),false);
  assert.deepEqual(errors,[]);
 }finally{await browser.close();server.closeAllConnections();await new Promise(r=>server.close(r));}
});
