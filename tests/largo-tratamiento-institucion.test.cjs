const {test}=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),os=require('node:os');
const {chromium}=require(path.join(os.homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));

test('Largo tratamiento: cambio de institucion desde DJ-01',{timeout:150000},async()=>{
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

  await page.evaluate(()=>adcLongTreatment.open());
  const main=page.locator('#adcLongTreatment');
  await main.getByRole('button',{name:'Solicitar la licencia por Primera Vez',exact:true}).click();
  await main.locator('#adcLongIntakeSchool').selectOption({index:1});
  await main.getByRole('button',{name:'Continuar',exact:true}).click();
  await main.locator('#adcLongIntakeDays').fill('60');
  await main.locator('#adcLongIntakeFrom').fill('2026-03-02');
  await main.getByRole('button',{name:'Continuar',exact:true}).click();
  await main.getByRole('button',{name:'Continuar',exact:true}).click();
  await main.locator('#adcLongIntakeDelivery').fill('02/03/2026');
  await main.getByRole('button',{name:'Continuar',exact:true}).click();
  await main.getByRole('button',{name:'Confirmar y abrir DL-01',exact:true}).click();
  await page.locator('#adcLongTreatmentSide [data-tra01-step-open=dj01]').click();
  await require('./support/dj01-profile-review.cjs').verifyProfileReview(page, '#adcLongTreatmentSide');
  const field=()=>page.locator('#djSheet2 [data-dj01-input="dj01-p2-presentada"]');
  await field().fill('Escuela Dos');await field().press('Tab');
  const modal=page.locator('#adcTra01InstitutionDialog');
  await modal.waitFor({state:'visible'});
  await modal.locator('[data-institution-cancel]').click();
  assert.equal(await field().inputValue(),'Escuela Uno');
  await field().fill('Escuela Dos');await field().press('Tab');
  await modal.locator('[data-institution-all]').click();await modal.waitFor({state:'detached'});
  assert.equal(await field().inputValue(),'Escuela Dos');
  assert.equal(await page.evaluate(()=>djSnapshotRows()[0].institution),'Escuela Dos');
  assert.match(await page.locator('#adcLongTreatmentSide [data-tra01-management]').innerText(),/Escuela Dos/);
  assert.match(await page.locator('#adcLongTreatmentSide [data-tra01-list]').innerText(),/En preparaci/);
  assert.deepEqual(errors,[]);
 }finally{await browser.close();server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
});
