'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),os=require('node:os');
const {chromium}=require(path.join(os.homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));

test('Enfermedad común: abre con grilla sin intervalos horarios, nivel Primario/Otro, sólo intervalos DJ-01 y tarjeta Iniciar un trámite',{timeout:90000},async()=>{
  const server=require('../tools/motor01-preview.cjs').createMotor01Server();
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{
    const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[];
    await page.clock.setFixedTime(new Date('2026-10-01T12:00:00-03:00'));
    page.on('pageerror',e=>errors.push(e.message));
    await page.route(/^https:\/\//,r=>r.abort());
    await page.goto(`http://127.0.0.1:${server.address().port}/adc/index.html?adc-preview=1&adc-inicio=1`);

    await page.evaluate(()=>{
      adcSetSharedField('perfilApellidos','GOMEZ');
      adcSetSharedField('perfilNombres','JOSE');
      adcSetSharedField('dni','30123456');
      $('sexo').value='M';
      inst=[];
      // 1) Nivel Primario con cargo y sólo días de prestación en schedule (sin djIntervals)
      addInst({name:'EEP Nº 1',office:'200',level:'Primario',entries:[
        {type:'cargo',cargoName:'Maestro de grado',cargoCatalogId:'pri-maestro-grado',revista:'Titular',turno:'Mañana',schedule:[1,1,1,1,1,0,0],djIntervals:[]}
      ]});
      // 2) Nivel Secundario con sólo intervalos DJ-01 y schedule en 0
      addInst({name:'EES Nº 83',office:'100',level:'Secundario',entries:[
        {type:'asignatura',subject:'Lengua',course:'2 1',revista:'Interino',turno:'Tarde',schedule:[0,0,0,0,0,0,0],djIntervals:[{day:0,start:'14:00',end:'15:20'},{day:2,start:'14:00',end:'15:20'}]}
      ]});
    });

    // Desde Inicio: cambiar antes a Catálogo, volver a Inicio y comprobar que «Iniciar un trámite» abre Trámite Nuevo
    await page.locator('#adcInicio [data-adc-start-target="tramites2"]').nth(1).click();
    assert.equal(await page.evaluate(()=>document.getElementById('adcTramites2').dataset.mt2View),'catalog');
    await page.locator('#adcTabInicio').click();
    await page.locator('#adcInicio [data-adc-start-target="tramites2"]').first().click();
    assert.equal(await page.evaluate(()=>document.getElementById('adcTramites2').dataset.mt2View),'new');

    // Caso 1: Primario con cargo sin djIntervals -> calcula fecha de presentación y abre DL-01
    await page.locator('[data-mt2-frequent]').getByRole('button',{name:'Enfermedad o lesión común',exact:true}).click();
    const dialog=page.locator('#adcTramites2 .mt2-dialog');
    await page.locator('#adcMT2IllnessSchool').selectOption({label:'EEP Nº 1'});
    await dialog.getByRole('button',{name:'Continuar',exact:true}).click();
    await page.locator('#adcMT2IllnessFrom').fill('2026-10-05');
    await page.locator('#adcMT2IllnessUntil').fill('2026-10-07');
    await dialog.getByRole('button',{name:'Seguir',exact:true}).click();
    assert.equal(await dialog.getByRole('button',{name:'Aceptar',exact:true}).isDisabled(),false);
    assert.equal(await dialog.getByRole('button',{name:'Ir a Trámite',exact:true}).isDisabled(),false);
    await dialog.getByRole('button',{name:'Ir a Trámite',exact:true}).click();
    await page.waitForFunction(()=>document.body.dataset.adcMt2Dl01Ready==='true');
    assert.equal(await dialog.isVisible(),false);
    assert.equal(await page.locator('#adcMT2DL01Pages canvas').count(),1);

    // Volver a Trámite Nuevo
    await page.locator('#adcStepSaveExit').click();
    await page.waitForFunction(()=>document.getElementById('adcTramites2').dataset.mt2View==='guided');
    await page.locator('#adcTramitesNavMenu [data-adc-tramites-section="new"]').click();

    // Caso 2: Secundario con sólo djIntervals y schedule en 0 -> detecta actividad y abre DL-01
    await page.locator('[data-mt2-frequent]').getByRole('button',{name:'Enfermedad o lesión común',exact:true}).click();
    await page.locator('#adcMT2IllnessSchool').selectOption({label:'EES Nº 83'});
    await dialog.getByRole('button',{name:'Continuar',exact:true}).click();
    await page.locator('#adcMT2IllnessFrom').fill('2026-10-05');
    await page.locator('#adcMT2IllnessUntil').fill('2026-10-07');
    await dialog.getByRole('button',{name:'Seguir',exact:true}).click();
    await dialog.getByRole('button',{name:'Aceptar',exact:true}).click();
    await page.waitForFunction(()=>document.body.dataset.adcMt2Dl01Ready==='true');
    assert.equal(await dialog.isVisible(),false);
    assert.equal(await page.locator('#adcMT2DL01Pages canvas').count(),1);
    assert.match(await page.locator('[data-mt2-dl01-context]').innerText(),/EES Nº 83/);

    assert.deepEqual(errors,[]);
  }finally{
    await browser.close();
    server.close();
  }
});
