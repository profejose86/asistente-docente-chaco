const {test}=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),os=require('node:os');
const {chromium}=require(path.join(os.homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
test('Inicio nuevo: cálculo, coincidencias, vigencia, cierres, noticias, navegación y responsive',async()=>{
 const server=require('../tools/motor01-preview.cjs').createMotor01Server();await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({channel:'chrome',headless:true});
 try{const page=await browser.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.route(/^https:\/\//,r=>r.abort());await page.goto(`http://127.0.0.1:${server.address().port}/adc/index.html?adc-preview=1&adc-inicio=1`);assert.equal(await page.locator('#adcInicioTitle').innerText(),'Mi día docente');
 const result=await page.evaluate(()=>{
  const entry={subject:'Matemática',djIntervals:[{day:3,start:'10:00',end:'11:00'}],djPeriods:[]},a={id:1,name:'Escuela A',entries:[entry]},b={id:2,name:'Escuela B',entries:[{...entry,djIntervals:[{day:3,start:'10:30',end:'11:30'}]}]};
  const next=(schools,time)=>adcInicioDay.nextClasses(schools,new Date(time));
  return {today:next([a],'2026-12-03T12:00:00Z')[0],ongoing:next([a],'2026-12-03T13:30:00Z')[0].inProgress,other:next([a],'2026-12-03T15:00:00Z')[0].date,overlap:next([a,b],'2026-12-03T12:00:00Z').length,expired:next([{...a,entries:[{...entry,djPeriods:[{desde:'2026-01-01',hasta:'2026-12-01',modo:'fecha'}]}]}],'2026-12-03T12:00:00Z').length};
 });assert.equal(result.today.date,'2026-12-03');assert.equal(result.ongoing,true);assert.equal(result.other,'2026-12-10');assert.equal(result.overlap,2);assert.equal(result.expired,0);
 await page.locator('[data-day-drafts]').click();assert.equal(await page.locator('#adcMT2ViewDrafts').isVisible(),true);await page.locator('#adcTabInicio').click();
 await page.evaluate(()=>adcInicioDay.setNews([{title:'Prueba',source:'Fuente',date:'2026-12-03',url:'https://example.com/noticia'},{title:'Duplicada',url:'https://example.com/noticia'},{title:'Insegura',url:'javascript:alert(1)'}]));assert.equal(await page.locator('[data-day-news] article').count(),1);
 for(const width of [320,390,768,1440]){await page.setViewportSize({width,height:1000});for(const theme of ['light','dark']){await page.evaluate(t=>document.documentElement.dataset.theme=t,theme);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);}}
 assert.deepEqual(errors,[]);
 }finally{await browser.close();await new Promise(r=>server.close(r));}
});
