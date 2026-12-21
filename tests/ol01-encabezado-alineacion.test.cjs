const {test}=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),os=require('node:os');
const {chromium}=require(path.join(os.homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
test('Enfermedad común: título OL-01 y alineación de formularios con el panel, con ajustes históricos',{timeout:90000},async()=>{
 const server=require('../tools/motor01-preview.cjs').createMotor01Server();await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await require('./support/dialogos.cjs').autoDialogs(page);await page.route(/^https:\/\//,r=>r.abort());
  await page.goto(`http://127.0.0.1:${server.address().port}/adc/index.html?adc-preview=1&adc-inicio=1`);
  await page.evaluate(()=>{
   for(const [id,value] of Object.entries({perfilApellidos:'PRUEBA',perfilNombres:'ANA',dni:'30123456',sexo:'F'}))adcSetSharedField(id,value);
   inst=[];addInst({name:'Escuela de prueba',office:'1438',level:'Secundario',entries:[{type:'asignatura',subject:'Historia',course:'1 1',revista:'Titular',turno:'Mañana',schedule:[2,2,2,2,2,0,0]}]});
  });
  await page.evaluate(()=>adcMT2Documents.openIllness({institutionId:inst[0].id,from:'2026-12-21',until:'2026-12-22',presentation:'2026-12-23'}));
  const settle=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(r)))));
  for(const width of [1440,1280,390]){
   await page.setViewportSize({width,height:1000});await settle();
   const layout=await page.evaluate(()=>{
    const side=document.querySelector('#adcMT2DL01Region>[data-tra01-panel]').getBoundingClientRect(),form=document.getElementById('adcMT2DL01Workspace').getBoundingClientRect();
    return {side:side.toJSON(),form:form.toJSON(),overflow:document.documentElement.scrollWidth>innerWidth};
   });
   assert.equal(layout.overflow,false,JSON.stringify(layout));
   if(width>900){assert.ok(Math.abs(layout.side.y-layout.form.y)<2,JSON.stringify(layout));assert.ok(Math.abs(layout.form.x-layout.side.right-.5*96/2.54)<2,JSON.stringify(layout));}
   else{assert.ok(Math.abs(layout.side.x-layout.form.x)<2,JSON.stringify(layout));assert.ok(layout.form.y-layout.side.bottom>=0&&layout.form.y-layout.side.bottom<40,JSON.stringify(layout));}
  }
  await page.setViewportSize({width:1440,height:1000});
  await page.evaluate(()=>adcTra01Panel.openStepById('ol01'));
  const heading=page.locator('#adcTra01OlNextTitle');
  assert.equal(await heading.textContent(),'Enfermedad o Lesión Común (Formulario OL-01)');
  for(const width of [1440,1280,390])for(const theme of ['light','dark']){
   await page.setViewportSize({width,height:1000});await page.evaluate(theme=>document.documentElement.dataset.theme=theme,theme);await settle();
   const layout=await page.evaluate(()=>{
    const title=document.getElementById('adcTra01OlNextTitle'),dl=document.getElementById('adcMT2DL01Title');
    const css=n=>({font:getComputedStyle(n).fontSize,weight:getComputedStyle(n).fontWeight,color:getComputedStyle(n).color});
    return {title:title.getBoundingClientRect().toJSON(),box:document.getElementById('olTra01NextBox').getBoundingClientRect().toJSON(),next:document.querySelector('#olTra01NextRow button').getBoundingClientRect().toJSON(),side:document.getElementById('olTra01Mount').getBoundingClientRect().toJSON(),sheet:document.getElementById('adcOLSheet').getBoundingClientRect().toJSON(),css:css(title),reference:css(dl),overflow:document.documentElement.scrollWidth>innerWidth};
   });
   assert.equal(await heading.isVisible(),true,JSON.stringify(layout));
   assert.deepEqual(layout.css,layout.reference);
   assert.equal(layout.overflow,false,JSON.stringify(layout));
   assert.ok(Math.abs(layout.box.x-layout.sheet.x)<2,JSON.stringify(layout));
   assert.ok(layout.title.x>layout.box.x&&layout.title.bottom<layout.box.bottom,'El título queda dentro del box');
   assert.ok(layout.next.y>=layout.box.bottom&&layout.next.bottom<=layout.sheet.y,JSON.stringify(layout));
   assert.ok(Math.abs(layout.next.right-layout.sheet.right)<2,'Botón alineado al margen derecho del formulario');
   if(width>960)assert.ok(Math.abs(layout.box.y-layout.side.y)<2,JSON.stringify(layout));
   else assert.ok(layout.box.y>=layout.side.bottom,JSON.stringify(layout));
   if(width===1440&&theme==='light'){
    await page.evaluate(()=>window.scrollTo(0,0));
    await page.screenshot({path:'output/ol01-alineacion-verificacion.png'});
   }
  }
  const nextButton=page.locator('#olTra01NextRow button');
  assert.equal(await page.locator('#adcOLApplyDate').isVisible(),false,'No se muestra Aplicar fecha sugerida en esta sección');
  await page.evaluate(()=>{
   document.querySelectorAll('#olTra01Mount [data-tra01-step-toggle][aria-checked="false"]').forEach(button=>button.click());
  });
  assert.equal(await nextButton.isVisible(),true,'Continuar sigue disponible con los pasos preparados');
  assert.equal(await nextButton.textContent(),'Continuar al Siguiente Paso›');
  await nextButton.click();
  assert.equal(await page.locator('#dj').isVisible(),true,'Continúa al DJ-01 del recorrido existente');
  assert.equal(await page.locator('#olTra01NextRow').isVisible(),false);
  await page.evaluate(()=>{
   adcTra01Panel.startManagement({id:'otra-ruta',reason:'Enfermedad de un miembro del grupo familiar',institutionId:inst[0].id,institutionName:inst[0].name});
   adcTra01Panel.openStepById('ol01');
  });
  assert.equal(await page.locator('#adcOL').getAttribute('data-ol-illness-heading'),null,'Los otros motivos mantienen su organización');
  assert.deepEqual(errors,[]);
 }finally{await browser.close();server.closeAllConnections();await new Promise(r=>server.close(r));}
});
