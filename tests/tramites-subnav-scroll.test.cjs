const {test}=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),os=require('node:os');
const {chromium}=require(path.join(os.homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));

test('Mis trámites: la subnavegación se oculta bajo el encabezado y luego se desplaza el encabezado',{timeout:90000},async()=>{
  const server=require('../tools/motor01-preview.cjs').createMotor01Server();
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{
    // Con los ajustes visuales publicados (incluyen desplazamientos de Studio) y sin ellos.
    for(const [viewport,realSettings] of [[{width:1440,height:900},true],[{width:390,height:844},true],[{width:1440,height:900},false]]){
      const page=await browser.newPage({viewport});
      await page.route(/^https:\/\//,route=>route.abort());
      if(!realSettings)await page.route('**/assets/datos/ajustes-pagina.json',route=>route.fulfill({json:require('../assets/js/editor/ajustes-proyecto-datos.js').empty()}));
      await page.goto(`http://127.0.0.1:${server.address().port}/adc/index.html?adc-preview=1&adc-inicio=1`);
      await page.locator('#adcTabTramites2').click();
      await page.locator('#adcTramitesNavMenu [data-adc-tramites-section=catalog]').click();
      await page.evaluate(()=>{document.body.style.minHeight='4000px';});
      const metrics=async y=>{
        await page.evaluate(top=>window.scrollTo(0,top),y);
        await page.waitForTimeout(80);
        return page.evaluate(()=>{const h=document.querySelector('header.adc-start-header').getBoundingClientRect(),m=document.getElementById('adcTramitesNavMenu').getBoundingClientRect();return {hTop:h.top,hBottom:h.bottom,hHeight:h.height,mTop:m.top,mBottom:m.bottom,mHeight:m.height};});
      };
      const start=await metrics(0);
      assert.equal(start.hTop,0);
      assert.ok(Math.abs(start.mTop-start.hBottom)<=2,`Subnavegación inmediatamente debajo del encabezado (${JSON.stringify(start)})`);
      const crumbTop=await page.evaluate(()=>document.querySelector('body > .wrap > .adc-tramites-breadcrumbs').getBoundingClientRect().top);
      assert.ok(crumbTop>=start.mBottom-1,'El recorrido (breadcrumb) queda debajo de la subnavegación');
      const half=await metrics(Math.round(start.mHeight/2));
      assert.equal(half.hTop,0,'El encabezado permanece fijo mientras la subnavegación se oculta');
      assert.ok(half.mTop<half.hBottom,'La subnavegación pasa por debajo del encabezado');
      const partial=await metrics(Math.round(start.mHeight+start.hHeight/2));
      assert.ok(partial.hTop<0&&partial.hTop>-start.hHeight,`El encabezado se desplaza recién después (${JSON.stringify(partial)})`);
      const gone=await metrics(Math.round(start.mHeight+start.hHeight*2));
      assert.ok(gone.hBottom<=0,`El encabezado termina fuera de la vista (${JSON.stringify(gone)})`);
      const back=await metrics(0);
      assert.equal(back.hTop,0,'Al volver arriba se restablece el encabezado');
      await page.locator('#adcTabInicio').click();
      await page.evaluate(()=>window.scrollTo(0,600));await page.waitForTimeout(80);
      assert.equal(await page.evaluate(()=>document.querySelector('header.adc-start-header').style.transform),'','Fuera de Mis trámites no se altera el encabezado');
      await page.close();
    }
  }finally{await browser.close();server.close();}
});

test('Mis trámites: apilado en todas las subsolapas y adaptadores, incluida Justificada y OL-01 guiado',{timeout:180000},async()=>{
 const server=require('../tools/motor01-preview.cjs').createMotor01Server();await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
  for(const width of [1440,390]){
   const page=await browser.newPage({viewport:{width,height:1000}}),errors=[];page.on('pageerror',error=>errors.push(error.message));await page.route(/^https:\/\//,route=>route.abort());
   await page.goto(`http://127.0.0.1:${server.address().port}/adc/index.html?adc-preview=1&adc-inicio=1`);
   await page.evaluate(()=>{inst=[];addInst({name:'Escuela de prueba',office:'1438',level:'Secundario',entries:[{type:'asignatura',subject:'Historia',revista:'Titular',turno:'Mañana',schedule:[2,2,2,2,2,0,0],djIntervals:[0,1,2,3,4].map(day=>({day,start:'08:00',end:'10:00'}))}]});document.body.style.minHeight='5000px';});
   async function measure(y){await page.evaluate(top=>scrollTo(0,top),y);await page.waitForTimeout(180);return page.evaluate(()=>{const h=document.querySelector('body>header.adc-start-header').getBoundingClientRect(),m=document.getElementById('adcTramitesNavMenu').getBoundingClientRect();return {ht:h.top,hb:h.bottom,hh:h.height,mt:m.top,mb:m.bottom,mh:m.height,first:document.querySelector('body>.wrap').firstElementChild.id};});}
   async function check(label){
    const first=await measure(0);assert.equal(first.first,'adcTramitesNavMenu',label+' · subnav primero');assert.equal(first.ht,0,label+' · barra principal arriba');assert.ok(Math.abs(first.mt-first.hb)<2,label+' · sin espacio entre barras '+JSON.stringify(first));
    const half=await measure(first.mh/2);assert.equal(half.ht,0,label+' · primero se oculta subnav');assert.ok(half.mt<half.hb,label+' · subnav pasa debajo');
    const next=await measure(first.mh+first.hh/2);assert.ok(next.ht<0&&next.hb>0,label+' · luego se oculta topnav '+JSON.stringify(next));
    const end=await measure(first.mh+first.hh+35);assert.ok(end.hb<=0,label+' · barras fuera de vista '+JSON.stringify(end));
    await measure(0);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,label+' · ancho adaptable');
   }
   for(const section of ['new','guided','catalog','drafts']){await page.evaluate(section=>adcTramiteNavigation.navigate(section,{openAssistant:false}),section);await check(section+' '+width);}
   for(const form of ['dl01','dj01','dj02','ol01','sc01','bd02','dp01']){
    await page.evaluate(()=>adcTramiteNavigation.navigate('catalog',{openAssistant:false}));
    const opened=await page.evaluate(form=>adcMT2Documents.open(form,{reason:form==='dl01'?'Inasistencias (justificada)':null}),form);assert.equal(opened,true,'Apertura real de '+form);
    await check(form+' '+width);
   }
   await page.evaluate(()=>{
    adcTramiteNavigation.navigate('guided',{openAssistant:false});
    const m=adcTra01Panel.startManagement({id:'scroll-guided',reason:'Inasistencias (justificada)',institutionId:String(inst[0].id),institutionName:inst[0].name,activeStep:'ol01',dl01:{institutionId:String(inst[0].id),desde:'2026-12-17',hasta:'2026-12-17'}});
    adcMT2Documents.open('ol01',{reason:m.reason,fromTra01:true,management:m});
   });
   await check('OL-01 guiado '+width);
   assert.deepEqual(errors,[]);await page.close();
  }
 }finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
});
