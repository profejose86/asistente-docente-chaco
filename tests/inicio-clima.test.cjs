const {test}=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),os=require('node:os'),fs=require('node:fs');
const {chromium}=require(path.join(os.homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
test('Clima: localidades, caché, errores, Light/Dark y móvil',{timeout:60000},async()=>{
 const server=require('../tools/motor01-preview.cjs').createMotor01Server();await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:1000}});let calls=0,fail=false;const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.addInitScript(()=>{const native=window.setInterval.bind(window);window.setInterval=(callback,delay,...args)=>{if(delay===60*60*1000){window.__adcWeatherInterval=delay;window.__adcWeatherRefresh=callback;}return native(callback,delay,...args);};});
  const payload={current:{time:'2026-12-03T10:00',temperature_2m:27,apparent_temperature:29,weather_code:3,wind_speed_10m:12},daily:{time:Array.from({length:8},(_,i)=>`2026-12-${String(i+2).padStart(2,'0')}`),weather_code:Array(8).fill(3),temperature_2m_min:Array(8).fill(19),temperature_2m_max:Array(8).fill(31),precipitation_probability_max:Array(8).fill(60)},hourly:{time:Array.from({length:24},(_,i)=>`2026-12-03T${String(i).padStart(2,'0')}:00`),temperature_2m:Array(24).fill(27),precipitation_probability:Array(24).fill(40)}};
  await page.route(/^https:\/\//,route=>route.abort());
  await page.route('https://api.open-meteo.com/**',route=>{calls++;const url=new URL(route.request().url());assert.equal(url.searchParams.get('timezone'),'America/Argentina/Buenos_Aires');assert.equal(url.searchParams.get('past_days'),'1');return fail?route.fulfill({status:503,body:'offline'}):route.fulfill({json:payload});});
  await page.route('https://geocoding-api.open-meteo.com/**',route=>route.fulfill({json:{results:[{name:'Villa Ángela',country_code:'AR',admin1:'Provincia del Chaco',feature_code:'PPL',latitude:-27.573,longitude:-60.715},{name:'Aeropuerto',country_code:'AR',admin1:'Provincia del Chaco',feature_code:'AIRP',latitude:-27,longitude:-60},{name:'Otra provincia',country_code:'AR',admin1:'Santa Fe',latitude:-30,longitude:-60}]}}));
  await page.goto(`http://127.0.0.1:${server.address().port}/adc/index.html?adc-preview=1&adc-inicio=1`);
  const card=page.locator('#adcInicioClima');assert.equal(await card.locator('[data-weather-refresh]').count(),1,'El ícono permite actualizar manualmente');assert.match(await card.locator('.adc-weather-caption').innerText(),/60 minutos/);assert.equal(await page.evaluate(()=>window.__adcWeatherInterval),60*60*1000,'Temporizador automático de una hora');await card.locator('[data-weather-location] summary').click();await page.locator('#adcClimaSearch').fill('Villa Ángela');await card.locator('[data-weather-search] button').click();await card.getByRole('button',{name:'Villa Ángela',exact:true}).click();await page.waitForFunction(()=>document.querySelector('[data-weather-status]')?.textContent.includes('Última consulta'));
  assert.match(await card.innerText(),/27 °C/);assert.equal(calls,1);
  await card.getByRole('button',{name:'Actualizar el pronóstico'}).click();assert.equal(calls,2,'El ícono fuerza una consulta actualizada');await page.waitForFunction(()=>!document.querySelector('#adcInicioClima').hasAttribute('aria-busy'));
  assert.equal(await card.locator('.adc-weather-stage').isVisible(),true,'Escenario animado visible');
  assert.equal(await card.locator('[data-weather-scene-pick]').count(),0,'No aparecen controles Actual, Sol, Nubes, Lluvia ni Tormenta');
  assert.equal(await card.getAttribute('data-weather-scene'),'cloudy');
  assert.equal(await card.locator('[data-weather-hero-emoji]').innerText(),'☁️');
  await page.emulateMedia({reducedMotion:'reduce'});
  await card.locator('[data-weather-orb]').click();
  assert.equal(await card.locator('.adc-weather-stage').evaluate(el=>el.classList.contains('is-gust')),true);
  await page.locator('#adcTabInicio').click();assert.equal(calls,2);
  assert.equal(await card.locator('[data-weather-days] p').count(),8);assert.equal(await card.locator('[data-weather-days]').innerText().then(text=>text.includes('Ayer')&&text.includes('Hoy')),true);assert.equal(await card.locator('[data-weather-hours]').isVisible(),false,'Las próximas horas quedan plegadas en un detalle secundario');
  await card.locator('[data-weather-hours-details] summary').click();assert.equal(await card.locator('[data-weather-hours] p').count(),6);assert.equal(await card.locator('[data-weather-hours]').isVisible(),true);
  const hoursFit=await card.evaluate(el=>{const p=el.querySelector('.adc-weather-hours-popup').getBoundingClientRect();return p.top>=0&&p.bottom<=innerHeight+1&&p.left>=0&&p.right<=innerWidth+1;});
  assert.equal(hoursFit,true,'Popup de próximas horas contenido en el viewport, sin recortar resultados');
  await card.locator('[data-weather-hours] p').first().click();
  assert.equal(await card.locator('[data-weather-hours] p').first().evaluate(el=>el.classList.contains('is-selected')),true);
  assert.equal(await card.locator('.adc-sky-cloud.c1').evaluate(el=>getComputedStyle(el).animationName),'none');
  await card.locator('[data-weather-hours-close]').click();
  assert.equal(await card.locator('[data-weather-hours]').isVisible(),false);
  await page.emulateMedia({reducedMotion:'no-preference'});
  // Ubicación a la izquierda y Elegir otra localidad a la derecha en la misma fila + buscador con alias chaqueños
  const sideBySide=await card.evaluate(el=>{const a=el.querySelector('[data-weather-place]').getBoundingClientRect(),b=el.querySelector('[data-weather-location]>summary').getBoundingClientRect();return Math.abs((a.top+a.bottom)/2-(b.top+b.bottom)/2)<=8&&a.left<b.left&&a.right<=b.left+2;});
  assert.equal(sideBySide,true,'Ubicación a la izquierda y Elegir otra localidad a la derecha en la misma línea');
  await card.locator('[data-weather-location] summary').click();
  await page.locator('#adcClimaSearch').fill('Sáenz Peña');await card.locator('[data-weather-search] button').click();
  assert.equal(await card.getByRole('button',{name:/Presidencia Roque Sáenz Peña/}).isVisible(),true,'Encuentra localidades chaqueñas por nombre coloquial');
  await page.locator('#adcClimaSearch').fill('Villa Ángela');await card.locator('[data-weather-search] button').click();await card.getByRole('button',{name:'Villa Ángela',exact:true}).click();
  await page.waitForFunction(()=>document.querySelector('[data-weather-place]').textContent.includes('Villa Ángela')&&!document.querySelector('#adcInicioClima').hasAttribute('aria-busy'));
  assert.equal(await card.getByRole('button',{name:'Otra provincia'}).count(),0);assert.equal(calls,2);
  // 2 slides (Hoy · 1/2 y Semana · 2/2): navegación manual, rotación cada 5s, pausa al pasar el mouse y sin recorte vertical
  await page.mouse.move(10,10);
  assert.equal((await card.locator('[data-weather-slide-pos]').innerText()).trim(),'Hoy · 1/2');
  assert.equal(await card.locator('[data-weather-slide="today"]').isVisible(),true);
  assert.equal(await card.locator('[data-weather-slide="week"]').isVisible(),false);
  for(const [vw,vh] of [[1366,768],[1440,900]]){
   await page.setViewportSize({width:vw,height:vh});
   assert.equal(await card.evaluate(el=>el.scrollHeight>el.clientHeight+2),false,`Slide Hoy completo sin recorte en ${vw}x${vh}`);
   await card.locator('[data-weather-next]').click();
   assert.equal((await card.locator('[data-weather-slide-pos]').innerText()).trim(),'Semana · 2/2');
   assert.equal(await card.locator('[data-weather-slide="week"]').isVisible(),true);
   assert.equal(await card.evaluate(el=>el.scrollHeight>el.clientHeight+2),false,`Slide Semana completo sin recorte en ${vw}x${vh}`);
   await card.locator('[data-weather-prev]').click();
   assert.equal((await card.locator('[data-weather-slide-pos]').innerText()).trim(),'Hoy · 1/2');
  }
  await page.setViewportSize({width:1440,height:1000});
  // Slide 2 (Semana) dura 5 s y se detiene con mouse hover; Slide 1 (Hoy) dura 10 s
  await card.locator('[data-weather-next]').click();
  assert.equal((await card.locator('[data-weather-slide-pos]').innerText()).trim(),'Semana · 2/2');
  const weekGap=await card.evaluate(()=>{const days=document.querySelector('[data-weather-days]').getBoundingClientRect(),foot=document.querySelector('.adc-weather-foot').getBoundingClientRect();return foot.top-days.bottom;});
  assert.ok(weekGap>=4&&weekGap<=15,`Pronóstico semanal llega ~2 mm antes del pie (${weekGap}px)`);
  await card.hover();
  await page.waitForTimeout(5400);
  assert.equal((await card.locator('[data-weather-slide-pos]').innerText()).trim(),'Semana · 2/2','Se detiene al pasar el mouse por encima');
  await page.mouse.move(10,10);
  await page.waitForFunction(()=>document.querySelector('[data-weather-slide-pos]')?.textContent.trim()==='Hoy · 1/2',{timeout:6500});
  await page.waitForTimeout(5500);
  assert.equal((await card.locator('[data-weather-slide-pos]').innerText()).trim(),'Hoy · 1/2','El primer slide (Hoy) sigue visible a los 5.5 s porque dura 10 s');
  await page.waitForFunction(()=>document.querySelector('[data-weather-slide-pos]')?.textContent.trim()==='Semana · 2/2',{timeout:6000});
  await card.locator('[data-weather-prev]').click();
  assert.equal((await card.locator('[data-weather-slide-pos]').innerText()).trim(),'Hoy · 1/2');
  fail=true;await page.evaluate(()=>{const now=Date.now;Date.now=()=>now()+60*60*1000+1000;window.__adcWeatherRefresh();});await page.waitForFunction(()=>document.querySelector('[data-weather-status]').textContent.includes('Datos desactualizados'));
  assert.match(await card.locator('[data-weather-current]').innerText(),/27 °C/);
  const output=fs.mkdtempSync(path.join(os.tmpdir(),'adc-clima-'));
  for(const width of [320,390,768,1440]){await page.setViewportSize({width,height:1000});for(const theme of ['light','dark']){await page.evaluate(t=>document.documentElement.dataset.theme=t,theme);assert.equal(await card.evaluate(el=>el.scrollWidth>el.clientWidth),false,`Desborde en tarjeta ${width}px ${theme}`);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,`Desborde de página ${width}px ${theme}`);if(width===390||width===1440)await page.screenshot({path:path.join(output,`clima-${width}-${theme}.png`),fullPage:true});}}
  console.log('Capturas clima: '+output);
  assert.deepEqual(errors,[]);
  await page.reload();await card.locator('[data-weather-location] summary').click();await page.locator('#adcClimaSearch').fill('Villa Ángela');await card.locator('[data-weather-search] button').click();await card.getByRole('button',{name:'Villa Ángela',exact:true}).click();await page.waitForFunction(()=>document.querySelector('[data-weather-status]')?.textContent.includes('No se pudo obtener'));assert.equal(await card.locator('[data-weather-current]').innerText(),'');assert.equal(await card.locator('[data-weather-details]').isVisible(),false);
 }finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
});

test('Clima: prioriza la localidad escolar y sólo usa el dispositivo por elección explícita',{timeout:60000},async()=>{
 const server=require('../tools/motor01-preview.cjs').createMotor01Server();await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
  const context=await browser.newContext({viewport:{width:1280,height:900},permissions:['geolocation'],geolocation:{latitude:-27.45,longitude:-58.98}});
  const page=await context.newPage();const forecasts=[];
  const payload={current:{time:'2026-12-03T10:00',temperature_2m:27,apparent_temperature:29,weather_code:3,wind_speed_10m:12},daily:{time:['2026-12-03'],weather_code:[3],temperature_2m_min:[19],temperature_2m_max:[31],precipitation_probability_max:[20]},hourly:{time:['2026-12-03T10:00'],temperature_2m:[27],precipitation_probability:[20]}};
  await page.route('https://api.open-meteo.com/**',route=>{const url=new URL(route.request().url());forecasts.push({latitude:url.searchParams.get('latitude'),longitude:url.searchParams.get('longitude')});return route.fulfill({json:payload});});
  await page.route('https://geocoding-api.open-meteo.com/**',route=>route.fulfill({json:{results:[{name:'Resistencia',country_code:'AR',admin1:'Provincia del Chaco',feature_code:'PPL',latitude:-27.46,longitude:-58.98}]}}));
  await page.goto(`http://127.0.0.1:${server.address().port}/adc/index.html?adc-preview=1&adc-inicio=1`);
  const card=page.locator('#adcInicioClima');
  assert.equal(forecasts.length,0,'Sin clase no inventa ubicación ni consulta el dispositivo');
  await card.locator('[data-weather-location] summary').click();
  await card.locator('[data-weather-use-device]').click();
  await page.waitForFunction(()=>document.querySelector('[data-weather-place]')?.textContent.includes('Ubicación de este dispositivo'));
  assert.equal(forecasts[0]?.latitude,'-27.45','Consulta el dispositivo tras elegir esa opción');
  await page.evaluate(()=>window.dispatchEvent(new CustomEvent('adc:inicio-class',{detail:{school:{id:'school-weather',name:'Escuela de prueba',localidad:'Resistencia'},date:'2026-12-03',start:'10:00',end:'11:00'}})));
  await page.waitForFunction(()=>document.querySelector('[data-weather-place]')?.textContent.includes('Resistencia, Chaco'));
  assert.equal(forecasts.at(-1)?.latitude,'-27.46','Con clase próxima, prioriza la localidad de la institución');
  await page.evaluate(()=>window.dispatchEvent(new CustomEvent('adc:inicio-class',{detail:null})));
  await page.waitForFunction(()=>document.querySelector('[data-weather-place]')?.textContent.includes('Ubicación pendiente'));
  assert.match(await card.innerText(),/Elegí una localidad/,'Sin contexto ofrece completar la localidad');
 }finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
});
