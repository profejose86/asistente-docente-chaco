const {test}=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),os=require('node:os'),fs=require('node:fs');
const {chromium}=require(path.join(os.homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
test('Clima: localidades, caché, errores, Light/Dark y móvil',{timeout:60000},async()=>{
 const server=require('../tools/motor01-preview.cjs').createMotor01Server();await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:1000}});let calls=0,fail=false;const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const payload={current:{time:'2026-12-03T10:00',temperature_2m:27,apparent_temperature:29,weather_code:3,wind_speed_10m:12},daily:{time:Array.from({length:7},(_,i)=>`2026-12-${String(i+3).padStart(2,'0')}`),weather_code:Array(7).fill(3),temperature_2m_min:Array(7).fill(19),temperature_2m_max:Array(7).fill(31),precipitation_probability_max:Array(7).fill(60)},hourly:{time:Array.from({length:24},(_,i)=>`2026-12-03T${String(i).padStart(2,'0')}:00`),temperature_2m:Array(24).fill(27),precipitation_probability:Array(24).fill(40)}};
  await page.route(/^https:\/\//,route=>route.abort());
  await page.route('https://api.open-meteo.com/**',route=>{calls++;const url=new URL(route.request().url());assert.equal(url.searchParams.get('timezone'),'America/Argentina/Buenos_Aires');return fail?route.fulfill({status:503,body:'offline'}):route.fulfill({json:payload});});
  await page.route('https://geocoding-api.open-meteo.com/**',route=>route.fulfill({json:{results:[{name:'Villa Ángela',country_code:'AR',admin1:'Provincia del Chaco',feature_code:'PPL',latitude:-27.573,longitude:-60.715},{name:'Aeropuerto',country_code:'AR',admin1:'Provincia del Chaco',feature_code:'AIRP',latitude:-27,longitude:-60},{name:'Otra provincia',country_code:'AR',admin1:'Santa Fe',latitude:-30,longitude:-60}]}}));
  await page.goto(`http://127.0.0.1:${server.address().port}/adc/index.html?adc-preview=1&adc-inicio=1`);
  const card=page.locator('#adcInicioClima');await card.locator('[data-weather-location] summary').click();await page.locator('#adcClimaSearch').fill('Villa Ángela');await card.locator('[data-weather-search] button').click();await card.getByRole('button',{name:'Villa Ángela',exact:true}).click();await page.waitForFunction(()=>document.querySelector('[data-weather-status]')?.textContent.includes('Última consulta'));
  assert.match(await card.innerText(),/27 °C/);assert.equal(calls,1);
  await page.locator('#adcTabInicio').click();assert.equal(calls,1);
  await card.locator('[data-weather-details] summary').click();assert.equal(await card.locator('[data-weather-days] p').count(),7);assert.equal(await card.locator('[data-weather-hours] p').count(),6);
  await card.locator('[data-weather-location] summary').click();await page.locator('#adcClimaSearch').fill('Villa Ángela');await card.locator('[data-weather-search] button').click();await card.getByRole('button',{name:'Villa Ángela',exact:true}).click();
  await page.waitForFunction(()=>document.querySelector('[data-weather-place]').textContent.includes('Villa Ángela')&&!document.querySelector('#adcInicioClima').hasAttribute('aria-busy'));
  assert.equal(await card.getByRole('button',{name:'Otra provincia'}).count(),0);assert.equal(calls,1);
  fail=true;await card.locator('[data-weather-refresh]').click();await page.waitForFunction(()=>document.querySelector('[data-weather-status]').textContent.includes('Datos desactualizados'));
  assert.match(await card.locator('[data-weather-current]').innerText(),/27 °C/);
  const output=fs.mkdtempSync(path.join(os.tmpdir(),'adc-clima-'));
  for(const width of [320,390,768,1440]){await page.setViewportSize({width,height:1000});for(const theme of ['light','dark']){await page.evaluate(t=>document.documentElement.dataset.theme=t,theme);assert.equal(await card.evaluate(el=>el.scrollWidth>el.clientWidth),false);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);if(width===390||width===1440)await page.screenshot({path:path.join(output,`clima-${width}-${theme}.png`),fullPage:true});}}
  console.log('Capturas clima: '+output);
  assert.deepEqual(errors,[]);
  await page.reload();await card.locator('[data-weather-location] summary').click();await page.locator('#adcClimaSearch').fill('Villa Ángela');await card.locator('[data-weather-search] button').click();await card.getByRole('button',{name:'Villa Ángela',exact:true}).click();await page.waitForFunction(()=>document.querySelector('[data-weather-status]')?.textContent.includes('No se pudo obtener'));assert.equal(await card.locator('[data-weather-current]').innerText(),'');assert.equal(await card.locator('[data-weather-details]').isVisible(),false);
 }finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
});
