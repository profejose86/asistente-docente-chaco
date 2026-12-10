const {test}=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),os=require('node:os');
const {chromium}=require(path.join(os.homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
test('Inicio: slides elegidos cada 10 s, sin botón de pausa, hover y reanudación automática',{timeout:90000},async()=>{
 const server=require('../tools/motor01-preview.cjs').createMotor01Server();await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.route(/^https:\/\//,r=>r.abort());
  const now=new Date('2026-12-10T12:00:00Z');await page.clock.install({time:now});await page.clock.pauseAt(now);
  await page.goto(`http://127.0.0.1:${server.address().port}/adc/index.html?adc-preview=1&adc-inicio=1`);await page.locator('[data-day-pay-nav]').waitFor({state:'visible'});await page.clock.runFor(20);
  await page.evaluate(()=>{
   adcInicioDay.setPayments([1,2,3].map(n=>({id:'test-'+n,start:'2026-12-'+(14+n),headline:'Cobro '+n,typeLine:'Prueba '+n,confirmed:true})));
   const pay=adcInicioDay.payments;adcInicioDay.setSlideSelection('pay',[pay[0],pay[2]].map(item=>adcInicioDay.slideId('pay',item)));
   adcInicioDay.setSlideSelection('holiday',adcInicioDay.milestones.slice(0,2).map(item=>adcInicioDay.slideId('holiday',item)));
  });
  const nav=page.locator('[data-day-pay-nav]'),holiday=page.locator('[data-day-holiday-nav]'),content=page.locator('[data-day-pay]'),position=()=>nav.locator('span').innerText();
  assert.equal(await nav.locator('button').count(),2);assert.equal(await holiday.locator('button').count(),2);assert.equal(await page.getByRole('button',{name:/Pausar rotación|Reanudar rotación/}).count(),0);
  assert.equal(await position(),'1/2');assert.equal(await content.getAttribute('aria-live'),'off');
  await page.clock.runFor(9999);assert.equal(await position(),'1/2');await page.clock.runFor(1);assert.equal(await position(),'2/2');assert.equal(await holiday.locator('span').innerText(),'2/2');assert.match(await content.innerText(),/Cobro 3/);
  await page.clock.runFor(10000);assert.equal(await position(),'1/2');assert.equal((await content.innerText()).includes('Cobro 2'),false);
  await content.hover();await page.clock.runFor(30000);assert.equal(await position(),'1/2');await page.locator('#adcInicioTitle').hover();await page.clock.runFor(9999);assert.equal(await position(),'1/2');await page.clock.runFor(1);assert.equal(await position(),'2/2');
  const next=nav.getByRole('button',{name:'Siguiente cobro'});await next.click();assert.equal(await position(),'1/2');assert.equal(await next.evaluate(el=>el===document.activeElement),true);
  await page.locator('#adcInicioTitle').hover();await page.clock.runFor(10000);assert.equal(await position(),'2/2');assert.equal(await next.evaluate(el=>el===document.activeElement),true);
  await page.evaluate(()=>tab('profile'));await page.clock.runFor(30000);assert.equal(await position(),'2/2');await page.evaluate(()=>tab('inicio'));await page.clock.runFor(9999);assert.equal(await position(),'2/2');await page.clock.runFor(1);assert.equal(await position(),'1/2');
  await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});document.dispatchEvent(new Event('visibilitychange'));});await page.clock.runFor(30000);assert.equal(await position(),'1/2');
  await page.evaluate(()=>{delete document.hidden;document.dispatchEvent(new Event('visibilitychange'));});await page.clock.runFor(10000);assert.equal(await position(),'2/2');
  await page.emulateMedia({reducedMotion:'reduce'});await page.clock.runFor(30000);assert.equal(await position(),'2/2');await next.click();assert.equal(await position(),'1/2');
  await page.emulateMedia({reducedMotion:'no-preference'});await page.locator('#adcInicioTitle').hover();await page.clock.runFor(10000);assert.equal(await position(),'2/2');
  await page.evaluate(()=>adcInicioDay.setSlideSelection('pay',[]));assert.equal(await nav.isVisible(),false);await page.clock.runFor(20000);assert.match(await content.innerText(),/Sin próximos cobros/);
  await page.evaluate(()=>{adcInicioDay.setSlideSelection('pay',null);adcInicioDay.setPayments([{id:'only',start:'2026-12-15',headline:'Único cobro'}]);});assert.equal(await nav.isVisible(),false);await page.clock.runFor(20000);assert.match(await content.innerText(),/Único cobro/);
  await page.evaluate(()=>window.dispatchEvent(new Event('adc:account-locked')));await page.clock.runFor(20000);assert.deepEqual(errors,[]);
 }finally{await browser.close();await new Promise(r=>server.close(r));}
});
