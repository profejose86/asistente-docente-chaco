const {test}=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),os=require('node:os'),fs=require('node:fs');
const {chromium}=require(path.join(os.homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
const fixture=require('./support/inicio-v60.cjs');

test('Inicio V60: alcance por institución, pronóstico horario, guía, accesos y distribución',{timeout:120000},async()=>{
 const server=require('../tools/motor01-preview.cjs').createMotor01Server();await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try {
  const page=await browser.newPage({viewport:{width:1440,height:1000}});page.setDefaultTimeout(12000);
  const requests=await fixture.prepare(page),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>localStorage.setItem('adc.calendar.v1',JSON.stringify({version:1,events:[{date:'2026-12-18',scope:'Localidad:Resistencia',label:'Suspensión registrada de prueba',closed:true}]})));
  await require('./support/dialogos.cjs').autoDialogs(page);
  await page.goto(`http://127.0.0.1:${server.address().port}/adc/index.html?adc-preview=1&adc-inicio=1`);
  assert.match(await page.locator('#adcInicioGreeting').innerText(),/docente/);
  assert.equal(requests.calls,0,'no consulta una ubicación supuesta ni pide geolocalización');
  await page.locator('[data-day-profile-pending]').click();
  assert.equal(await page.locator('#profile').isVisible(),true);
  assert.equal(await page.locator('#perfilNombres').evaluate(el=>el.classList.contains('adc-pending-field')),true);
  await page.locator('#perfilNombres').fill('Ana');
  await page.locator('#adcTabInicio').click();
  await page.evaluate(fixture.seed);
  await page.waitForFunction(()=>document.querySelector('[data-day-advice]').textContent.includes('paraguas'));
  assert.match(await page.locator('[data-day-next]').innerText(),/08:00 a 09:20/,'agrupa intervalos contiguos del mismo cargo');
  assert.match(await page.locator('[data-weather-place]').innerText(),/Resistencia/);
  assert.match(await page.locator('[data-day-advice]').innerText(),/Resistencia/);
  assert.match(await page.locator('[data-day-advice]').innerText(),/72 %/);
  const count=requests.calls;await page.locator('#adcTabInicio').click();assert.equal(requests.calls,count,'reutiliza caché reciente');
  const calculations=await page.evaluate(()=>{
    const base={subject:'Prueba',djIntervals:[{day:3,start:'08:00',end:'09:00'}],djPeriods:[{desde:'2026-01-01',modo:'continua'}]};
    const a={id:'a',name:'Escuela A',localidad:'Resistencia',level:'Secundario',entries:[base]},b={...a,id:'b',name:'Escuela B',localidad:'Fontana'};
    document.getElementById('adcCalendarLocality').value='Resistencia';
    const friday=school=>({...school,entries:[{...base,djIntervals:[{day:4,start:'08:00',end:'09:00'}]}]});
    const scoped=adcInicioDay.nextClasses([friday(a),friday(b)],new Date('2026-12-18T10:30:00Z'));
    const unknown=adcInicioDay.nextClasses([friday({...b,localidad:''})],new Date('2026-12-18T10:30:00Z'));
    return {scoped:scoped.map(x=>x.school.id),unknown:unknown[0]?.date,ongoing:adcInicioDay.nextClasses([a],new Date('2026-12-17T11:20:00Z'))[0]?.inProgress,
      tomorrow:adcInicioDay.nextClasses([a],new Date('2026-12-17T13:00:00Z'))[0]?.date,overlap:adcInicioDay.nextClasses([a,{...b,entries:[{...base,djIntervals:[{day:3,start:'08:30',end:'09:30'}]}]}],new Date('2026-12-17T10:30:00Z')).length,
      expired:adcInicioDay.nextClasses([{...a,entries:[{...base,djPeriods:[{desde:'2026-01-01',hasta:'2026-12-01',modo:'fecha'}]}]}],new Date('2026-12-17T10:30:00Z')).length};
  });
  assert.deepEqual(calculations.scoped,['b']);assert.equal(calculations.unknown,'2026-12-18');assert.equal(calculations.ongoing,true);assert.equal(calculations.tomorrow,'2026-12-24');assert.equal(calculations.overlap,2);assert.equal(calculations.expired,0);
  const hourly=await page.evaluate(()=>{
   const c={date:'2026-12-17',start:'08:15',end:'09:00',school:{name:'Escuela A',localidad:'Resistencia'}};
   const data={hourly:{time:['2026-12-17T08:00','2026-12-17T09:00'],precipitation_probability:[0,90],temperature_2m:[20,20]}};
   return {outside:adcInicioWeather.recommend(data,c),missing:adcInicioWeather.recommend({hourly:{time:[]}},c),partial:adcInicioWeather.recommend(data,{...c,end:'10:20'}),nullRain:adcInicioWeather.recommend({hourly:{...data.hourly,precipitation_probability:[null,null]}},c)};
  });
  assert.match(hourly.outside,/menor al 50/,'no usa la lluvia de una hora posterior al final de clase');assert.match(hourly.missing,/no cubre/);assert.match(hourly.partial,/parcial/);assert.match(hourly.nullRain,/Faltan datos/);
  await page.clock.setFixedTime(new Date('2026-12-17T12:31:00Z'));
  requests.fail=true;await page.evaluate(()=>adcInicioWeather.refresh());
  await page.waitForFunction(()=>document.querySelector('[data-day-advice]').textContent.includes('desactualizado'));
  assert.match(await page.locator('[data-day-advice]').innerText(),/desactualizado/);requests.fail=false;await page.clock.setFixedTime(new Date(fixture.NOW));await page.evaluate(()=>adcInicioWeather.refresh());
  await page.locator('[data-day-next] button').first().click();assert.equal(await page.locator('#adcCalendar').isVisible(),true);assert.match(await page.locator('#adcInicioCalendarContext').innerText(),/2026-12-17/);assert.ok(await page.locator('#adcInicioCalendarContext').getAttribute('data-institution-id'));
  await page.locator('#adcTabInicio').click();
  assert.equal(await page.locator('.adc-day-sidebar>.adc-day-pay').isVisible(),true,'Próximo cobro permanece como tarjeta independiente en la columna derecha');
  assert.equal(await page.locator('[data-day-pay-dialog]').count(),0);
  const holidayBeforePay=await page.locator('[data-day-holiday]').innerText();
  if(await page.locator('[data-day-pay-nav] button').count()>=2){await page.getByRole('button',{name:'Siguiente cobro',exact:true}).click();assert.equal(await page.locator('[data-day-holiday]').innerText(),holidayBeforePay,'Cambiar el slide de cobro no cambia el de feriado');}
  await page.evaluate(()=>adcInicioDay.setNews([null,{title:'Muestra editorial',source:'Fixture local',date:'2026-12-17',description:'Publicación ficticia para verificar el componente.',url:'https://example.com/noticia'},{title:'Duplicada',url:'https://example.com/noticia?utm_source=prueba'},{title:'No admitida',url:'javascript:alert(1)'}]));
  assert.equal(await page.locator('[data-day-news] article').count(),1);await page.locator('[data-day-news]').focus();await page.keyboard.press('ArrowRight');
  const output=process.env.ADC_INICIO_V60_SHOTS;if(output)fs.mkdirSync(output,{recursive:true});
  for(const width of [320,390,768,1024,1440])for(const theme of ['light','dark']){
   await page.setViewportSize({width,height:1000});if(await page.locator('html').getAttribute('data-theme')!==theme)await page.locator('#adcThemeSwitch').click();await page.evaluate(()=>{document.activeElement?.blur();window.scrollTo(0,0);});
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,`sin desborde ${width}/${theme}`);
   const boxes=await page.evaluate(()=>Object.fromEntries(['welcome','next','shortcuts','sidebar','news'].map(name=>{const el=document.querySelector(name==='welcome'?'.adc-start-welcome':'.adc-day-'+name);return [name,el.getBoundingClientRect().toJSON()];})));
   const holiday=await page.locator('.adc-day-agenda>.adc-day-holiday').boundingBox();
   assert.ok(Math.abs(holiday.x-boxes.next.left)<2,'Feriado/Asueto queda alineado con Tu próxima clase');
   assert.ok(Math.abs(holiday.width-boxes.next.width)<2,'Ambas tarjetas ocupan el mismo ancho');
   assert.ok(holiday.y>=boxes.next.bottom&&holiday.y-boxes.next.bottom<=21,'Feriado/Asueto queda inmediatamente debajo');
   const pay=await page.locator('.adc-day-sidebar>.adc-day-pay').boundingBox(),advice=await page.locator('.adc-day-sidebar>.adc-day-advice').boundingBox();
   assert.ok(pay.y>=advice.y+advice.height,'Cobro queda debajo de Para tu próxima clase');assert.ok(Math.abs(pay.x-advice.x)<2);assert.ok(Math.abs(pay.width-advice.width)<2);
   if(width>=1100){assert.ok(boxes.welcome.right<=boxes.sidebar.left);assert.ok(Math.abs(boxes.welcome.top-boxes.sidebar.top)<2);assert.ok(boxes.next.left<boxes.shortcuts.left);assert.ok(boxes.news.top>=boxes.sidebar.bottom-1);const usable=boxes.next.width+boxes.shortcuts.width+boxes.sidebar.width;assert.ok(Math.abs(boxes.next.width/usable-.32)<.02);assert.ok(Math.abs(boxes.shortcuts.width/usable-.40)<.02);}
   else if(width<=760){assert.ok(boxes.next.top>=boxes.welcome.bottom-1);assert.ok(boxes.shortcuts.top>=holiday.y+holiday.height-1);assert.ok(boxes.sidebar.top>=boxes.shortcuts.bottom-1);}
   if(output&&[390,1440].includes(width)){await page.evaluate(()=>window.scrollTo(0,0));await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));await page.screenshot({path:path.join(output,`inicio-v60-${width}-${theme}.png`),fullPage:true});}
  }
  await page.evaluate(()=>adcInicioDay.setNews([]));assert.equal(await page.locator('[data-day-news] article').count(),0);assert.equal(await page.locator('[data-news-next]').isDisabled(),true);
  assert.deepEqual(errors,[]);
 }finally{await browser.close();server.closeAllConnections();await new Promise(r=>server.close(r));}
});
