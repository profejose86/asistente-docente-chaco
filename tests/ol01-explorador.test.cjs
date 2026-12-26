const {test}=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),os=require('node:os');
const {chromium}=require(path.join(os.homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));

test('OL01-INT Fase 1: Explorador de requisitos clasifica OL-01 sin marcar pendientes como obligatorios',{timeout:120000},async()=>{
  const server=require('../tools/motor01-preview.cjs').createMotor01Server();
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{
    const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[];
    page.on('pageerror',err=>errors.push(err.message));
    await page.route(/^https:\/\//,r=>r.abort());
    await page.route('**/assets/datos/ajustes-pagina.json',r=>r.fulfill({json:require('../assets/js/editor/ajustes-proyecto-datos.js').empty()}));
    await page.goto(`http://127.0.0.1:${server.address().port}/adc/index.html?adc-preview=1&adc-inicio=1&adc-motor01=incapacidad`);

    await page.locator('#adcTabTramites2').click();
    await page.locator('#adcTramitesNavMenu [data-adc-tramites-section=new]').click();

    const root=page.locator('#adcTramites2');
    const input=root.locator('#adcMT2Search');
    const priority=root.locator('[data-mt2-priority]');
    const explorer=root.locator('[data-mt2-explorer]');

    // Sin búsqueda, el explorador permanece oculto.
    assert.equal(await explorer.isVisible(),false);

    // 1. Búsqueda por código OL-01 y por denominación «Solicitud de licencia»
    for(const term of ['OL-01','OL01','Solicitud de licencia']){
      await input.fill(term);
      assert.equal(await priority.locator('[data-mt2-form]').first().getAttribute('data-mt2-form'),'ol01',term);
      assert.equal(await explorer.isVisible(),true,term);
      assert.equal(await explorer.locator('[data-mt2-explorer-group=CONFIRMADO] [data-mt2-explorer-reason]').count(),2,term);
      assert.equal(await explorer.locator('[data-mt2-explorer-group=CONDICIONAL] [data-mt2-explorer-reason]').count(),3,term);
      assert.equal(await explorer.locator('[data-mt2-explorer-group=PENDIENTE]').count(),0,term);
      assert.equal(await explorer.locator('[data-mt2-explorer-group=NO_CORRESPONDE]').count(),0,term);
    }

    // 2. Búsqueda por «Enfermedad»: diferencia confirmado, condicional y pendiente
    await input.fill('Enfermedad');
    assert.equal(await priority.locator('[data-mt2-form=dl01]').count(),1);
    assert.equal(await priority.locator('[data-mt2-form=ol01]').count(),1);
    assert.equal(await explorer.locator('[data-mt2-explorer-group=CONFIRMADO] [data-mt2-explorer-reason="Enfermedad o lesión común"]').count(),1);
    assert.equal(await explorer.locator('[data-mt2-explorer-group=CONDICIONAL] [data-mt2-explorer-reason="Enfermedad de largo tratamiento"]').count(),1);
    assert.equal(await explorer.locator('[data-mt2-explorer-group=CONDICIONAL] [data-mt2-explorer-reason="Enfermedad de un miembro del grupo familiar"]').count(),1);
    assert.equal(await explorer.locator('[data-mt2-explorer-group=PENDIENTE] [data-mt2-explorer-reason="Accidente de trabajo"]').count(),1);

    // 3. Búsqueda por «Examen»: Exámenes (CONFIRMADO) vs PSA (PENDIENTE)
    await input.fill('Examen');
    assert.equal(await priority.locator('[data-mt2-form=ol01]').count(),1);
    const examCard=explorer.locator('[data-mt2-explorer-group=CONFIRMADO] [data-mt2-explorer-reason="Exámenes"]');
    assert.equal(await examCard.count(),1);
    assert.match(await examCard.innerText(),/Ley 647-E/);
    assert.match(await examCard.innerText(),/OL-01/);
    assert.match(await examCard.innerText(),/Titulares e Interinos/);
    const psaCard=explorer.locator('[data-mt2-explorer-group=PENDIENTE] [data-mt2-explorer-reason="Examen de antígeno prostático específico (PSA)"]');
    assert.equal(await psaCard.count(),1);
    assert.equal(await psaCard.getByRole('button',{name:'Abrir OL-01'}).count(),0);

    // 4. Búsqueda por «Atención a familiar» y «Art 347» (CONDICIONAL)
    await input.fill('Atención a familiar');
    assert.equal(await priority.locator('[data-mt2-form=ol01]').count(),1);
    const familyCard=explorer.locator('[data-mt2-explorer-group=CONDICIONAL] [data-mt2-explorer-reason="Enfermedad de un miembro del grupo familiar"]');
    assert.equal(await familyCard.count(),1);
    assert.match(await familyCard.innerText(),/Formulario condicional/);
    assert.equal(await familyCard.getByRole('button',{name:'Abrir OL-01'}).count(),1);

    for(const alias of ['Prórroga de licencia médica','Continuidad de licencia médica','Extensión de licencia médica','Articulo 347','Art. 347','Art 347']){
      await input.fill(alias);
      assert.equal(await root.locator('#adcMT2Suggestions button').first().locator('span').innerText(),'Prórroga de licencia por razones de salud',alias);
      const art347Card=explorer.locator('[data-mt2-explorer-group=CONDICIONAL] [data-mt2-explorer-reason="Prórroga de licencia por razones de salud"]');
      assert.equal(await art347Card.count(),1,alias);
      assert.match(await art347Card.innerText(),/3919\/2020/,alias);
    }

    // 5. Búsqueda por «Matrimonio» (PENDIENTE): NO destaca OL-01 ni lo presenta como obligatorio
    await input.fill('Matrimonio');
    assert.equal(await priority.locator('[data-mt2-form=ol01]').count(),0);
    assert.equal(await explorer.locator('[data-mt2-explorer-group=CONFIRMADO]').count(),0);
    assert.equal(await explorer.locator('[data-mt2-explorer-group=CONDICIONAL]').count(),0);
    const marriageCard=explorer.locator('[data-mt2-explorer-group=PENDIENTE] [data-mt2-explorer-reason="Matrimonio"]');
    assert.equal(await marriageCard.count(),1);
    assert.match(await marriageCard.innerText(),/Pendiente de verificación/);
    assert.match(await marriageCard.innerText(),/Sin formulario confirmado automáticamente/);
    assert.equal(await marriageCard.getByRole('button',{name:'Abrir OL-01'}).count(),0);

    // 6. Búsqueda por «Inasistencia» (NO_CORRESPONDE): otros formularios (DL-01), sin OL-01
    await input.fill('Inasistencia');
    assert.equal(await priority.locator('[data-mt2-form=ol01]').count(),0);
    assert.equal(await priority.locator('[data-mt2-form=dl01]').count(),1);
    const absenceCard=explorer.locator('[data-mt2-explorer-group=NO_CORRESPONDE] [data-mt2-explorer-reason="Inasistencias (justificada)"]');
    assert.equal(await absenceCard.count(),1);
    assert.match(await absenceCard.innerText(),/DL-01/);
    assert.equal(await absenceCard.getByRole('button',{name:'Abrir OL-01'}).count(),0);

    // 7. Acción «Iniciar mi trámite paso a paso» abre el recorrido correspondiente
    await input.fill('Examen');
    await explorer.locator('[data-mt2-explorer-reason="Exámenes"]').getByRole('button',{name:'Iniciar mi trámite paso a paso'}).click();
    assert.equal(await root.locator('.mt2-dialog').isVisible(),true);
    await page.keyboard.press('Escape');
    assert.equal(await root.locator('.mt2-dialog').isVisible(),false);

    // 8. Responsive y modos claro/oscuro sin desborde horizontal
    await input.fill('Enfermedad');
    for(const width of [390,1440]){
      await page.setViewportSize({width,height:960});
      for(const theme of ['light','dark']){
        if(await page.locator('html').getAttribute('data-theme')!==theme)await page.locator('#adcThemeSwitch').click();
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,`Sin desborde en ${width}/${theme}`);
      }
    }

    assert.deepEqual(errors,[]);
  }finally{
    await browser.close();
    await new Promise(resolve=>server.close(resolve));
  }
});
