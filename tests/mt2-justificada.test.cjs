const {test}=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),os=require('node:os');
const {chromium}=require(path.join(os.homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));

test('MT2 justificada: escuela, fecha única y presentación sin consultar revista',{timeout:90000},async()=>{
  const server=require('../tools/motor01-preview.cjs').createMotor01Server();
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{
    const page=await browser.newPage({viewport:{width:1440,height:1000}});
    await page.route(/^https:\/\//,route=>route.abort());
    await page.route('**/assets/datos/ajustes-pagina.json',route=>route.fulfill({json:require('../assets/js/editor/ajustes-proyecto-datos.js').empty()}));
    await page.goto(`http://127.0.0.1:${server.address().port}/adc/index.html?adc-preview=1&adc-inicio=1&adc-motor01=incapacidad`);
    await page.evaluate(()=>{
      adcSetSharedField('perfilApellidos','PRUEBA');
      adcSetSharedField('perfilNombres','ANA');
      adcSetSharedField('dni','30123456');
      inst=[];
      addInst({name:'IES Elegida',office:'1438',level:'Superior',entries:[{
        type:'asignatura',subject:'Matemática',year:'1',division:'1',revista:'Titular',
        turno:'Mañana',schedule:[2,2,2,2,2,0,0],
        djIntervals:[0,1,2,3,4].map(day=>({day,start:'08:00',end:'10:00'}))
      }]});
    });
    await page.locator('#adcTabTramites2').click();
    await page.locator('#adcTramitesNavMenu [data-adc-tramites-section=new]').click();
    await page.locator('#adcMT2Search').fill('inasistencias (injustificada)');
    assert.match(await page.locator('#adcMT2Suggestions').innerText(),/Inasistencias \(justificadas\)/);
    await page.locator('#adcMT2Suggestions').getByRole('option').filter({hasText:'Inasistencias'}).click();
    const dialog=page.locator('#adcTramites2 .mt2-dialog');
    assert.equal(await dialog.isVisible(),true);
    assert.match(await dialog.innerText(),/¿En qué institución vas a presentar\?/);
    assert.doesNotMatch(await dialog.innerText(),/situación de revista del cargo/);
    await page.locator('#adcMT2JustifiedSchool').selectOption({label:'IES Elegida'});
    await dialog.getByRole('button',{name:'Continuar',exact:true}).click();
    assert.match(await dialog.innerText(),/Paso 2 de 3/);
    assert.match(await dialog.innerText(),/Situación detectada automáticamente.*Titular/);
    assert.doesNotMatch(await dialog.innerText(),/¿Cuál es la situación de revista/);
    const date=page.locator('#adcMT2JustifiedDate');
    await date.fill('2026-12-06');
    assert.equal(await dialog.getByRole('button',{name:'Continuar',exact:true}).isDisabled(),true);
    assert.match(await dialog.innerText(),/sábado ni un domingo/);
    await date.fill('2026-12-01');
    assert.equal(await dialog.getByRole('button',{name:'Continuar',exact:true}).isDisabled(),false);
    await dialog.getByRole('button',{name:'Continuar',exact:true}).click();
    assert.match(await dialog.innerText(),/Paso 3 de 3/);
    assert.match(await dialog.innerText(),/Fecha de presentación/);
    assert.equal(await dialog.getByRole('button',{name:'Abrir DL-01',exact:true}).isDisabled(),true);
    // Fecha de presentación → se abre directamente el DL-01 precargado, con el panel «Mi trámite paso a paso».
    await page.locator('#adcMT2JustifiedPresentation').fill('2026-12-02');
    await dialog.getByRole('button',{name:'Abrir DL-01',exact:true}).click();
    const obligation=page.locator('[data-adc-obligation]:visible');
    assert.equal(await obligation.isVisible(),true,'Diciembre fuera de clases pide la obligación');
    await obligation.locator('textarea').fill('Período de recuperatorio de diciembre');
    await obligation.getByRole('button',{name:'Aplicar al formulario'}).click();
    await page.waitForSelector('#adcMT2DL01Pages canvas',{timeout:30000});
    assert.equal(await page.evaluate(()=>adcTra01Panel.getActiveManagement().documents.dl01Obligation.values.obligacion),'Período de recuperatorio de diciembre','La obligación se guarda dentro de la gestión');
    await page.evaluate(()=>adcMT2Documents.openTra01DL01({management:adcTra01Panel.getManagement(adcTra01Panel.getActiveManagement().id)}));
    await page.waitForSelector('#adcMT2DL01Pages canvas',{timeout:30000});
    assert.equal(await page.locator('[data-adc-obligation]:visible textarea').inputValue(),'Período de recuperatorio de diciembre','Retomar restaura la obligación');
    const originalProfile=await page.evaluate(()=>JSON.stringify(inst));
    const annualButton=obligation.getByRole('button',{name:'Cargar con mis asignaturas anuales',exact:true});
    assert.equal(await annualButton.isVisible(),true,'Justificada ofrece las asignaturas anuales');
    await annualButton.click();
    await page.waitForSelector('#adcMT2DL01Pages canvas',{timeout:30000});
    assert.equal(await page.evaluate(()=>adcTra01Panel.getActiveManagement().documents.dl01Obligation.values.obligacionModo),'anuales');
    const annualPdfText=await page.evaluate(async()=>{
      const base=new URL('assets/vendor/pdfjs/',location.href).href,pdfjs=await import(base+'pdf.min.mjs');pdfjs.GlobalWorkerOptions.workerSrc=base+'pdf.worker.min.mjs';
      const link=document.querySelector('#adcMT2DL01Workspace a[download]'),data=await(await fetch(link.href)).arrayBuffer(),pdf=await pdfjs.getDocument({data,isEvalSupported:false}).promise,words=[];
      for(let page=1;page<=pdf.numPages;page++)words.push(...(await(await pdf.getPage(page)).getTextContent()).items.map(item=>item.str));
      await pdf.destroy();return words.join(' ');
    });
    assert.match(annualPdfText,/Matemática/,'El PDF vuelve a cargar la materia del perfil');
    assert.doesNotMatch(annualPdfText,/Período de recuperatorio|---/,'El modo anual recupera los datos de curso y horas en lugar de los guiones');
    assert.equal(await page.evaluate(()=>JSON.stringify(inst)),originalProfile,'Cambiar de modo no modifica el Perfil Docente');
    await page.evaluate(()=>adcMT2Documents.openTra01DL01({management:adcTra01Panel.getManagement(adcTra01Panel.getActiveManagement().id)}));
    await page.waitForSelector('#adcMT2DL01Pages canvas',{timeout:30000});
    assert.match(await obligation.locator('.adc-obligation-summary').innerText(),/Asignaturas anuales/,'Retomar conserva el modo anual');
    await obligation.getByRole('button',{name:'Aplicar al formulario',exact:true}).click();
    await page.waitForSelector('#adcMT2DL01Pages canvas',{timeout:30000});
    assert.equal(await page.evaluate(()=>document.body.dataset.adcMt2Dl01Ready),'true');
    assert.equal(await page.evaluate(()=>document.getElementById('license').classList.contains('hide')),true,'No se muestra la pantalla de carga manual del DL-01');
    assert.match(await page.locator('#adcMT2DL01Title').innerText(),/DL-01/);
    assert.match(await page.locator('#adcMT2DL01Workspace').innerText(),/IES Elegida · Desde 01\/12\/2026 · Hasta 01\/12\/2026/);
    assert.equal(await page.locator('#adcTra01Presentacion, #adcTra01DL01Presentacion').first().inputValue(),'2026-12-02');
    const steps=await page.locator('[data-tra01-step-id]').evaluateAll(nodes=>nodes.map(n=>n.dataset.tra01StepId));
    assert.deepEqual([...new Set(steps)],['dl01'],'La justificada solo incluye el DL-01 (sin OL-01 ni DJ-02)');
    assert.equal(await page.locator('#adcMT2DL01Workspace').getByRole('button',{name:/Continuar a OL-01/}).count(),0);
    assert.equal(await page.locator('#adcMT2DL01Workspace').getByRole('link',{name:/Descargar DL-01/}).isVisible(),false);
    assert.match(await page.locator('#adcMT2DL01Workspace').innerText(),/no constituye licencia/);
  }finally{
    await browser.close();
    await new Promise(resolve=>server.close(resolve));
  }
});
