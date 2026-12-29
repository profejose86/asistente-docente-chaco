const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),crypto=require('node:crypto');
const {chromium}=require(path.join(os.homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
test('Fachada única: sin parámetro, adc-inicio=0 y adc-inicio=1 conservan la misma cabecera y los permisos',{timeout:90000},async()=>{
  const server=require('../tools/motor01-preview.cjs').createMotor01Server();
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{
    const page=await browser.newPage({viewport:{width:1440,height:1000},reducedMotion:'reduce'});
    await page.route(/^https:\/\//,route=>route.abort());
    await page.route('**/assets/datos/ajustes-pagina.json',route=>route.fulfill({json:require('../assets/js/editor/ajustes-proyecto-datos.js').empty()}));
    const base=`http://127.0.0.1:${server.address().port}/adc/index.html`;
    const profile=JSON.parse(fs.readFileSync(path.join(__dirname,'Perfiles/ADC_TEST_01_Inicial.json'),'utf8'));
    const expected=new Map();
    for(const query of ['?adc-preview=1','?adc-preview=1&adc-inicio=0','?adc-preview=1&adc-inicio=1']){
      await page.goto(base+query);await page.locator('.adc-start-header').waitFor();
      await page.evaluate(p=>applyData(p),profile);await page.locator('#tabP').click();
      const dataBefore=await page.evaluate(()=>JSON.stringify(data()));
      await page.locator('#adcTabInicio').click();await page.locator('#tabP').click();
      assert.equal(await page.evaluate(()=>JSON.stringify(data())),dataBefore,'Navegar conserva el perfil');
      for(const width of [1440,390])for(const theme of ['light','dark']){
        await page.setViewportSize({width,height:1000});
        if(await page.locator('html').getAttribute('data-theme')!==theme)await page.locator('#adcThemeSwitch').click();
        const state=await page.evaluate(()=>{
          const header=document.querySelector('body > header.adc-start-header'),box=header.getBoundingClientRect();
          const old=document.querySelector('body > .wrap > header.adc-theme-header');
          return {count:document.querySelectorAll('body > header.adc-start-header').length,shell:document.body.classList.contains('adc-inicio-shell'),oldHidden:!!old&&getComputedStyle(old).display==='none',navInside:header.contains(document.getElementById('tabP')),themeInside:header.contains(document.getElementById('adcThemeSwitch')),logo:header.querySelector('.adc-start-logo')?.getAttribute('src'),width:box.width,height:box.height,background:getComputedStyle(header).backgroundColor,theme:document.documentElement.dataset.theme,authMode:window.adcConfig.authMode,adminAuthorized:document.body.classList.contains('adc-activity-authorized')};
        });
        assert.equal(state.count,1);assert.equal(state.shell,true);assert.equal(state.oldHidden,true);
        assert.equal(state.navInside,true);assert.equal(state.themeInside,true);assert.equal(state.adminAuthorized,false);
        assert.equal(state.authMode,'demo');assert.equal(state.theme,theme);assert.equal(Math.round(state.width),width);
        const key=width+'/'+theme;
        if(expected.has(key))assert.deepEqual(state,expected.get(key),'La URL no habilita otra fachada');else expected.set(key,state);
      }
    }
    await page.goto(base);await page.waitForURL(/ADC_Ingreso_Editable\.html/);
    assert.match(page.url(),/ADC_Ingreso_Editable\.html/,'La fachada no elimina el requisito de acceso demo');
  }finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
});

test('Inicio: fachada vigente, navegación real, temas, perfil y borrador preservados',{timeout:90000},async()=>{
  const server=require('../tools/motor01-preview.cjs').createMotor01Server();await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const browser=await chromium.launch({channel:'chrome',headless:true}),output=fs.mkdtempSync(path.join(os.tmpdir(),'adc-inicio-'));
  try{
    const page=await browser.newPage({viewport:{width:1440,height:1000},reducedMotion:'reduce'}),errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.route(/^https:\/\//,r=>r.abort());
    await page.route('**/assets/datos/ajustes-pagina.json',r=>r.fulfill({json:require('../assets/js/editor/ajustes-proyecto-datos.js').empty()}));
    const base=`http://127.0.0.1:${server.address().port}/adc/index.html?adc-preview=1`;
    await page.goto(base);assert.equal(await page.locator('#adcInicio').isVisible(),true);assert.equal(await page.locator('#profile').isVisible(),false);
    const key='adc-official-form-incapacidad-draft-v1',draft=JSON.stringify({schemaVersion:2,values:{apellido:'Prueba inicio',nombres:'Ana',dni:'30123456'},marked:[]});
    await page.evaluate(([key,value])=>{localStorage.setItem(key,value);localStorage.setItem('adc-official-form-cf01-draft-v1','conservar')},[key,draft]);
    await page.goto(base+'&adc-inicio=1&adc-motor01=incapacidad');
    assert.equal(await page.locator('#adcInicio').isVisible(),true);assert.equal(await page.locator('#profile').isVisible(),false);
    assert.match(await page.locator('#adcInicioGreeting').innerText(),/Hola, docente/);
    assert.equal(await page.locator('#adcInicio .adc-start-card').count(),6);
    assert.equal(await page.locator('#adcTramitesToggle').isVisible(),false);
    assert.equal((await page.locator('#adcTabTramites2').innerText()).trim(),'Mis trámites');
    assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),draft);
    const initialTheme=await page.locator('html').getAttribute('data-theme');
    await page.locator('#adcThemeSwitch').focus();await page.keyboard.press('Space');await page.keyboard.press('Space');
    assert.equal(await page.locator('html').getAttribute('data-theme'),initialTheme);
    for(const width of [320,390,768,1024,1440]){
      await page.setViewportSize({width,height:1000});
      for(const theme of ['light','dark']){
        if(await page.locator('html').getAttribute('data-theme')!==theme)await page.locator('#adcThemeSwitch').click();
        assert.equal(await page.locator('html').getAttribute('data-theme'),theme);
        assert.equal((await page.locator('#adcThemeSwitch').innerText()).trim(),theme==='dark'?'Dark':'Light');
        assert.equal(await page.locator('#adcThemeSwitch').getAttribute('aria-checked'),String(theme==='dark'));
        assert.equal(await page.locator('#adcThemeSwitch .theme-medallion').isVisible(),true);
        assert.equal(await page.locator('#adcThemeSwitch').evaluate(el=>getComputedStyle(el).backgroundColor),theme==='dark'?'rgb(38, 53, 77)':'rgb(241, 245, 251)');
        assert.equal(await page.evaluate(()=>localStorage.getItem('adc-login-theme')),theme);
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,`Sin desborde a ${width}/${theme}`);
        assert.equal(Math.round((await page.locator('.adc-start-header').boundingBox()).width),width);
        const navButtons=await page.locator('.adc-start-header .adc-main-nav button:not([hidden])').evaluateAll(nodes=>nodes.map(el=>{const r=el.getBoundingClientRect();return {x:r.x,y:r.y,right:r.right,bottom:r.bottom}}));
        assert.equal(navButtons.length,4);
        for(let i=0;i<navButtons.length;i++)for(let j=i+1;j<navButtons.length;j++){
          const a=navButtons[i],b=navButtons[j];assert.equal(a.x<b.right&&b.x<a.right&&a.y<b.bottom&&b.y<a.bottom,false,'Pestañas sin superposición');
        }
        const cards=await page.locator('#adcInicio .adc-start-card').evaluateAll(nodes=>nodes.map(el=>{const r=el.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width}}));
        assert.equal(Math.round(cards[1].y),Math.round(cards[0].y));
        if([390,1440].includes(width))await page.screenshot({path:path.join(output,`inicio-${width}-${theme}.png`),fullPage:true});
      }
    }
    await page.setViewportSize({width:1440,height:1000});
    await page.locator('#adcInicio [data-adc-start-target=profile]').first().click();assert.equal(await page.locator('#profile').isVisible(),true);
    await page.locator('#perfilNombres').fill('Ana María');await page.locator('#adcTabInicio').click();assert.match(await page.locator('#adcInicioGreeting').innerText(),/Hola, Ana/);
    await page.locator('#adcInicio [data-adc-start-target=tramites2]').last().click();assert.equal(await page.locator('#adcTramites2').isVisible(),true);assert.equal(await page.locator('#adcTramitesMenu').isVisible(),false);assert.equal(await page.locator('#adcInicio').isVisible(),false);
    await page.evaluate(()=>window.tab('tramites'));assert.equal(await page.locator('#adcTramites2').isVisible(),true);assert.equal(await page.locator('#adcTramitesMenu').isVisible(),false);
    await page.locator('#adcTabInicio').click();await page.locator('#adcInicio [data-adc-start-target=calendar]').click();assert.equal(await page.locator('#adcCalendar').isVisible(),true);
    await page.locator('#adcTabTramites2').click();await page.locator('#adcTramitesNavMenu [data-adc-tramites-section=new]').click();assert.equal(await page.locator('#adcTramites2').isVisible(),true);assert.equal(await page.locator('#adcTramitesMenu').isVisible(),false);
    await page.locator('[data-adc-start-pilot]').click();assert.equal(await page.locator('#adcOfficialForm').getAttribute('data-adc-form-id'),'incapacidad');
    assert.equal(await page.locator('#adcTabTramites2').getAttribute('aria-current'),'page');
    assert.equal(await page.locator('[data-adc-field=apellido]').inputValue(),'Prueba inicio');
    await page.locator('.adc-mt2-document-back').click();assert.equal(await page.locator('#adcTramites2').isVisible(),true);
    await page.locator('[data-adc-start-pilot]').click();
    await page.evaluate(()=>{window.inicioStore=adcUserStorage;window.adcUserStorage={...adcUserStorage,setItem(){throw Error('Cuota simulada')}}});
    await page.locator('[data-adc-field=apellido]').fill('Cambio protegido');await page.locator('#adcTabInicio').click();
    assert.equal(await page.locator('#adcOfficialForm').isVisible(),true);assert.equal(await page.locator('#adcInicio').isVisible(),false);
    await page.evaluate(()=>window.adcUserStorage=inicioStore);await page.locator('#adcTabInicio').click();assert.equal(await page.locator('#adcInicio').isVisible(),true);
    assert.equal(JSON.parse(await page.evaluate(k=>localStorage.getItem(k),key)).values.apellido,'Cambio protegido');
    await page.locator('#adcProfileBtn').click();assert.equal(await page.locator('#adcProfileMenu').isVisible(),true);await page.keyboard.press('Escape');assert.equal(await page.locator('#adcProfileMenu').isVisible(),false);
    assert.equal(await page.evaluate(()=>localStorage.getItem('adc-official-form-cf01-draft-v1')),'conservar');
    assert.deepEqual(errors,[]);console.log('Capturas de Inicio: '+output);
    assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(__dirname,'../docs/prototipos/inicio-original.html'))).digest('hex'),'a4f69a00f74fbff8ac26ca5db14c0ee3a75a85cd20170e044b5e7e5dfbf72129');
  }finally{await browser.close();await new Promise(resolve=>server.close(resolve))}
});
