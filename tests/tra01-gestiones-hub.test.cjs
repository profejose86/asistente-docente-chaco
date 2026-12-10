const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const os = require('node:os');
const fs = require('node:fs');
const { chromium } = require(path.join(os.homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));

test('TRA-01 Espacio «Mis trámites paso a paso»: reanudación, guardar y volver, lista ordenada, filtros, duplicados y deshacer', { timeout: 150000 }, async () => {
  const server = require('../tools/motor01-preview.cjs').createMotor01Server();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const browser = await chromium.launch({ channel: 'chrome', headless: true });

  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
    const page = await context.newPage();
    page.setDefaultTimeout(15000);
    const errors = [];
    page.on('pageerror', err => errors.push(err.message));
    await context.route(/^https:\/\//, route => route.abort());
    await context.route('**/assets/datos/ajustes-pagina.json', route =>
      route.fulfill({ json: require('../assets/js/editor/ajustes-proyecto-datos.js').empty() })
    );

    const url = `http://127.0.0.1:${server.address().port}/adc/index.html?adc-preview=1&adc-inicio=1&adc-motor01=incapacidad`;
    await page.goto(url);
    assert.equal(await page.evaluate(()=>adcUserStorage.syncable('adc_tra01_session_v1')),false);

    await page.evaluate(() => {
      adcSetSharedField('perfilApellidos', 'RUIZ');
      adcSetSharedField('perfilNombres', 'SOFÍA');
      adcSetSharedField('dni', '34555666');
      $('sexo').value = 'F';
      $('perfilDomicilio').value = 'Mitre 120';
      $('perfilLocalidad').value = 'Resistencia';
      inst = [];
      addInst({
        name: 'IES San Fernando Rey',
        localidad: 'Resistencia',
        office: '1438',
        level: 'Superior',
        entries: [{
          type: 'asignatura',
          subject: 'Biología',
          year: '1',
          division: '1',
          revista: 'Titular',
          turno: 'Mañana',
          schedule: [2, 2, 2, 2, 2, 0, 0],
          djIntervals: [0, 1, 2, 3, 4].map(day => ({ day, start: '08:00', end: '10:00' }))
        }]
      });
    });

    const openMenuSection = async section => {
      await page.locator('#adcTabTramites2').click();
      await page.locator(`#adcTramitesNavMenu [data-adc-tramites-section="${section}"]`).click();
    };

    // 1. Iniciar Enfermedad común, pasar a OL-01, editar un dato, salir a Perfil y Calendario, y volver a «Trámite paso a paso»
    await openMenuSection('new');
    await page.locator('[data-mt2-frequent]').getByRole('button', { name: 'Enfermedad o lesión común', exact: true }).click();
    const dialog = page.locator('#adcTramites2 .mt2-dialog');
    await page.locator('#adcMT2IllnessSchool').selectOption({ label: 'IES San Fernando Rey' });
    await dialog.getByRole('button', { name: 'Continuar', exact: true }).click();
    await page.locator('#adcMT2IllnessFrom').fill('2026-12-10');
    await page.locator('#adcMT2IllnessUntil').fill('2026-12-12');
    await dialog.getByRole('button', { name: 'Seguir', exact: true }).click();
    await dialog.getByRole('button', { name: 'Aceptar', exact: true }).click();
    await page.waitForFunction(() => document.body.dataset.adcMt2Dl01Ready === 'true');

    await page.locator('#adcMT2DL01Region > [data-tra01-panel] [data-tra01-step-open="ol01"]').click();
    await page.waitForSelector('#adcOL:not(.hide)');
    await page.locator('#adcOL [name=reason]').fill('Texto conservado al ir al Perfil');

    // Salir a Perfil y luego a Calendario
    await page.locator('#tabP').click();
    await page.waitForSelector('#profile:not(.hide)');
    await page.locator('#tabCalendar').click();
    await page.waitForSelector('#adcCalendar:not(.hide)');

    // Volver a Mis trámites -> Trámite paso a paso: debe reanudar directo en OL-01 con el texto conservado
    await openMenuSection('guided');
    await page.waitForSelector('#adcOL:not(.hide)');
    assert.equal(await page.locator('#adcOL [name=reason]').inputValue(), 'Texto conservado al ir al Perfil', 'Reanuda directo en OL-01 con correcciones intactas');

    // 2. Pulsar «Guardar y volver a mis gestiones» abre el hub con «Seguí donde quedaste» y «Guardado en este dispositivo»
    await page.locator('#olTra01Mount [data-tra01-save-exit]').click();
    const hub = page.locator('#adcMT2ViewGuided');
    await hub.waitFor({ state: 'visible' });
    assert.match(await hub.innerText(), /Guardado en este dispositivo/);
    assert.match(await hub.locator('[data-mt2-guided-hero]').innerText(), /Seguí donde quedaste.*Enfermedad o lesión común/is);
    assert.equal(await hub.locator('[data-mt2-guided-row]').count(), 1);

    // 3. Crear una segunda gestión (Exámenes), guardar y volver: queda arriba de todo por fecha de modificación
    await page.waitForTimeout(30);
    await openMenuSection('new');
    await page.locator('#adcMT2Search').fill('Examen');
    await page.locator('[data-mt2-explorer-reason="Exámenes"]').getByRole('button', { name: 'Iniciar mi trámite paso a paso' }).click();
    if (await dialog.getByRole('button', { name: 'Titular', exact: true }).isVisible()) {
      if(await dialog.getByRole('button', { name: 'Titular', exact: true }).isVisible())await dialog.getByRole('button', { name: 'Titular', exact: true }).click();
    }
    await dialog.getByRole('button', { name: 'Iniciar recorrido con OL-01', exact: true }).click();
    await page.waitForSelector('#adcOL:not(.hide)');
    await page.locator('#olTra01Mount [data-tra01-save-exit]').click();
    await hub.waitFor({ state: 'visible' });

    const rows = hub.locator('[data-mt2-guided-row]');
    assert.equal(await rows.count(), 2);
    assert.match(await rows.nth(0).innerText(), /Exámenes/, 'Lo más reciente aparece arriba de todo');
    assert.match(await rows.nth(1).innerText(), /Enfermedad o lesión común/);

    // 4. Prevención de duplicados: iniciar Exámenes en la misma escuela ofrece Continuar existente vs Crear nueva
    await openMenuSection('new');
    await page.locator('#adcMT2Search').fill('Examen');
    await page.locator('[data-mt2-explorer-reason="Exámenes"]').getByRole('button', { name: 'Iniciar mi trámite paso a paso' }).click();
    if (await dialog.getByRole('button', { name: 'Titular', exact: true }).isVisible()) {
      if(await dialog.getByRole('button', { name: 'Titular', exact: true }).isVisible())await dialog.getByRole('button', { name: 'Titular', exact: true }).click();
    }
    await dialog.getByRole('button', { name: 'Iniciar recorrido con OL-01', exact: true }).click();
    const dupDialog = page.locator('dialog.mt2-duplicate-dialog');
    await dupDialog.waitFor({ state: 'visible' });
    assert.match(await dupDialog.innerText(), /Ya tenés una gestión en curso/);
    await dupDialog.getByRole('button', { name: 'Continuar la gestión existente', exact: true }).click();
    await page.waitForSelector('#adcOL:not(.hide)');
    await page.locator('#olTra01Mount [data-tra01-save-exit]').click();
    await hub.waitFor({ state: 'visible' });
    assert.equal(await rows.count(), 2, 'Elegir continuar existente no crea duplicados');

    // 5. Marcar como finalizada, filtros Todas / En curso / Finalizadas y Reabrir
    await rows.nth(0).getByRole('button', { name: 'Marcar como finalizada', exact: true }).click();
    assert.match(await hub.locator('[data-mt2-guided-filter="all"]').textContent(), /Todas \(2\)/);
    assert.match(await hub.locator('[data-mt2-guided-filter="active"]').textContent(), /En curso \(1\)/);
    assert.match(await hub.locator('[data-mt2-guided-filter="finished"]').textContent(), /Finalizadas \(1\)/);

    await hub.locator('[data-mt2-guided-filter="finished"]').click();
    assert.equal(await rows.count(), 1);
    assert.match(await rows.nth(0).innerText(), /Exámenes.*Finalizada/s);
    assert.equal(await rows.nth(0).getByRole('button', { name: 'Revisar', exact: true }).count(), 1);

    await rows.nth(0).getByRole('button', { name: 'Reabrir', exact: true }).click();
    await hub.locator('[data-mt2-guided-filter="all"]').click();
    assert.match(await hub.locator('[data-mt2-guided-filter="active"]').textContent(), /En curso \(2\)/);

    // 6. Eliminar con confirmación ADC + Deshacer restaura la gestión
    await rows.nth(0).getByRole('button', { name: 'Eliminar', exact: true }).click();
    const confirm = page.locator('dialog.adc-dialog');
    await confirm.waitFor({ state: 'visible' });
    await confirm.getByRole('button', { name: 'Sí, eliminar', exact: true }).click();
    assert.equal(await rows.count(), 1, 'La gestión se elimina tras confirmar');
    const undoToast = hub.locator('.mt2-guided-undo-toast');
    await undoToast.waitFor({ state: 'visible' });
    await undoToast.getByRole('button', { name: 'Deshacer', exact: true }).click();
    assert.equal(await rows.count(), 2, 'Deshacer restaura la gestión eliminada');

    // 7. Responsive 390px y Light/Dark Mode sin desborde horizontal
    for (const width of [390, 1440]) {
      await page.setViewportSize({ width, height: 960 });
      for (const theme of ['light', 'dark']) {
        if (await page.locator('html').getAttribute('data-theme') !== theme) await page.locator('#adcThemeSwitch').click();
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, `Sin desborde hub ${width}/${theme}`);
      }
    }

    // Recargar recupera las gestiones y el borrador propio de OL-01.
    await page.evaluate(()=>adcUserStorage.setItem('adc_v08',JSON.stringify(data())));
    await page.reload();await openMenuSection('guided');
    await hub.waitFor({state:'visible'});assert.equal(await hub.locator('[data-mt2-guided-row]').count(),2);
    await hub.locator('[data-mt2-guided-row]').filter({hasText:'Enfermedad o lesión común'}).getByRole('button',{name:'Continuar',exact:true}).click();
    await page.waitForSelector('#adcOL:not(.hide)');
    assert.equal(await page.locator('#adcOL [name=reason]').inputValue(),'Texto conservado al ir al Perfil');
    await page.evaluate(()=>{window.originalHubStore=adcUserStorage;window.adcUserStorage={...adcUserStorage,setItem(key,value){if(key==='adc_tra01_gestiones_v1')throw Error('Cuota simulada');return originalHubStore.setItem(key,value)}}});
    await page.locator('#olTra01Mount [data-tra01-save-exit]').click();
    assert.equal(await page.locator('#adcOL').isVisible(),true);
    assert.match(await page.locator('#olTra01Mount [data-tra01-exit-status]').innerText(),/permanece abierta/);
    await page.evaluate(()=>window.adcUserStorage=originalHubStore);
    await page.locator('#olTra01Mount [data-tra01-save-exit]').click();await hub.waitFor({state:'visible'});
    fs.mkdirSync('output/gestiones-hub',{recursive:true});
    for(const width of [390,1440])for(const theme of ['light','dark']){
      await page.setViewportSize({width,height:1000});await page.evaluate(theme=>document.documentElement.dataset.theme=theme,theme);
      await page.screenshot({path:`output/gestiones-hub/${width}-${theme}.png`,fullPage:true});
    }
    // Dos registros históricos de Largo tratamiento: reanudar/finalizar actúa
    // sobre el seleccionado, sin cambiar ni finalizar el otro.
    await page.evaluate(()=>{
      const createdAt='2026-12-01T10:00:00.000Z';
      const items=['long-a','long-b'].map(id=>({id,kind:'first',createdAt,updatedAt:createdAt,tasks:{},posts:{},activeStep:id==='long-a'?'ol01':'dl01'}));
      adcUserStorage.setItem('adc_tra01_largo_v1',JSON.stringify({version:1,current:'long-b',items}));
    });
    await page.reload();
    assert.equal(await page.evaluate(()=>adcTra01Panel.resumeManagement('long-a','long')),true);
    assert.equal(await page.evaluate(()=>JSON.parse(adcUserStorage.getItem('adc_tra01_largo_v1')).current),'long-a');
    await page.waitForSelector('#adcOL:not(.hide)');await page.locator('#adcOL [name=reason]').fill('Largo A conservado');
    await page.locator('#tabP').click();await page.locator('#tabCalendar').click();await openMenuSection('guided');
    await page.waitForSelector('#adcOL:not(.hide)');assert.equal(await page.locator('#adcOL [name=reason]').inputValue(),'Largo A conservado');
    assert.equal(await page.evaluate(()=>adcTra01Panel.setManagementFinished('long-b',true,'long')),true);
    const longState=await page.evaluate(()=>JSON.parse(adcUserStorage.getItem('adc_tra01_largo_v1')));
    assert.equal(longState.current,'long-a');assert.equal(Boolean(longState.items.find(x=>x.id==='long-a').finished),false);
    assert.equal(longState.items.find(x=>x.id==='long-b').finished,true);
    await page.evaluate(()=>window.dispatchEvent(new Event('adc:account-locked')));
    assert.equal(await page.evaluate(()=>adcTra01Panel.getActiveManagement()),null);
    assert.equal(await page.evaluate(()=>adcTra01Panel.getActiveSession()),null);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
});
