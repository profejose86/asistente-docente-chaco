const {test}=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),os=require('node:os');
const {chromium}=require(path.join(os.homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));

test('OL-01 del recorrido: motivo, inicial y prorroga precargados, salidas y alertas centradas',{timeout:150000},async()=>{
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


  await page.evaluate(()=>{
   adcSetSharedField('perfilDomicilio','Calle de ejemplo 123');adcSetSharedField('perfilLocalidad','Resistencia');
   window.managementFixture={id:'ol-initial',kind:'first',dl01:{institutionId:inst[0].id,desde:'2026-03-02',hasta:'2026-03-12',presentacion:'2026-03-02',pago:'con'},posts:{p:{included:true,schoolId:inst[0].id,uid:inst[0].entries[0].djUid||'0'}}};
   adcMT2Documents.open('ol01',{reason:'Enfermedad de largo tratamiento',fromTra01:true,management:window.managementFixture});
  });
  const state=()=>page.evaluate(()=>({reason:adcOLFields.catalogReason.value,stage:adcOLRequestStage.value,law:adcOLFields.law.value,pending:adcOLPending().map(item=>item.message)}));
  assert.equal((await state()).reason,'Enfermedad de largo tratamiento');
  assert.equal((await state()).stage,'initial');assert.equal((await state()).law,'121');assert.deepEqual((await state()).pending,[]);
  for(const action of ['preview','download','print']){
   const download=action==='download'?page.waitForEvent('download'):null;
   await page.locator('[data-ol-action='+action+']').first().click();
   if(download)assert.match((await download).suggestedFilename(),/OL-01/);
   await page.waitForSelector('#adcOLPreview iframe');
   assert.equal(await page.locator('.adc-pending-card[open]').count(),0);
  }
  await page.evaluate(()=>{
   const next=structuredClone(window.managementFixture);next.id='ol-extension';next.kind='extension';next.dl01.pago='medio';
   adcMT2Documents.open('ol01',{reason:'Enfermedad de largo tratamiento',fromTra01:true,management:next});
  });
  assert.equal((await state()).stage,'extension');assert.equal((await state()).law,'122');assert.deepEqual((await state()).pending,[]);
  await page.locator('#adcOL [name=reason]').fill('Correccion manual conservada');
  await page.evaluate(()=>{const next=structuredClone(window.managementFixture);next.id='ol-extension';next.kind='extension';next.dl01.pago='medio';adcOLStartFromManagement(next,'Enfermedad de largo tratamiento');});
  assert.equal(await page.locator('#adcOL [name=reason]').inputValue(),'Correccion manual conservada');
  await page.locator('#adcOL [name=teacherSurname]').fill('');
  await page.locator('[data-ol-action=download]').first().click();
  const alert=page.locator('.adc-pending-card[open]');await alert.waitFor();
  for(const width of [390,1440]){
   await page.setViewportSize({width,height:900});
   const box=await alert.boundingBox();
   assert.ok(Math.abs(box.x+box.width/2-width/2)<3);
   assert.ok(Math.abs(box.y+box.height/2-450)<3);
   assert.equal(await alert.getByRole('button',{name:'Ir a corregir',exact:true}).isVisible(),true);
   assert.equal(await alert.getByRole('button',{name:'Cancelar',exact:true}).isVisible(),true);
   await page.screenshot({path:path.join(__dirname,`../output/ol01-aviso-${width}.png`)});
  }
  await alert.getByRole('button',{name:'Ir a corregir',exact:true}).click();
  assert.equal(await page.evaluate(()=>document.activeElement.name),'teacherSurname');
  assert.equal(await page.locator('.adc-pending-card[open]').count(),0);
  await page.locator('#adcOL [name=teacherSurname]').fill('GOMEZ');
  await page.evaluate(()=>{window.savedPDFLib=window.PDFLib;window.PDFLib=null;});
  await page.locator('[data-ol-action=preview]').first().click();
  await page.locator('.adc-pending-card[open]').getByRole('button',{name:'Reintentar',exact:true}).waitFor();
  await page.locator('.adc-pending-card[open]').getByRole('button',{name:'Cancelar',exact:true}).click();
  await page.evaluate(()=>{window.PDFLib=window.savedPDFLib;});
  await page.evaluate(()=>{
   const next=structuredClone(window.managementFixture);next.id='illness:fixture';
   adcMT2Documents.open('ol01',{fromTra01:true,management:next});
  });
  assert.equal((await state()).reason,'Enfermedad o lesión común','La entrada de Enfermedad común también recupera el motivo de su gestión');
  // La aplicabilidad pendiente permite continuar sólo la salida elegida.
  await page.evaluate(()=>{
   adcOLStart(false);adcOLPick('Enfermedad de largo tratamiento');
   adcOLFields.school.value=String(inst[0].id);adcOLPosts(adcOLFields.school.value);
   adcOLFields.from.value='2026-03-02';adcOLFields.until.value='2026-03-12';adcOLRequestStage.value='initial';adcOLSyncRule();
   adcOLFields.place.value='Resistencia';adcOLFields.signDate.value='2026-03-02';adcOLManualSign=true;
  });
  assert.deepEqual((await state()).pending,[]);
  await page.locator('[data-ol-action=preview]').first().click();
  const warning=page.locator('.adc-pending-card[open]');
  await warning.getByRole('button',{name:'Seguir de todos modos',exact:true}).waitFor();
  await warning.getByRole('button',{name:'Cancelar',exact:true}).click();
  assert.equal(await page.locator('#adcOLPreview iframe').count(),0);
  for(const action of ['preview','download','print']){
   await page.locator('[data-ol-action='+action+']').first().click();
   await warning.getByRole('button',{name:'Seguir de todos modos',exact:true}).waitFor();
   const download=action==='download'?page.waitForEvent('download'):null;
   await warning.getByRole('button',{name:'Seguir de todos modos',exact:true}).click();
   if(download)assert.match((await download).suggestedFilename(),/OL-01/);
   await page.waitForSelector('#adcOLPreview iframe');
   assert.equal(await page.locator('.adc-pending-card[open]').count(),0);
  }
  await page.locator('#adcOL [name=from]').fill('');
  await page.locator('[data-ol-action=download]').first().click();
  await warning.getByRole('button',{name:'Ir a corregir',exact:true}).waitFor();
  assert.equal(await warning.getByRole('button',{name:'Seguir de todos modos',exact:true}).count(),0,'La advertencia no omite otros datos faltantes');
  await warning.getByRole('button',{name:'Cancelar',exact:true}).click();
  assert.deepEqual(errors,[]);
 }finally{await browser.close();server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
});
