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
