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
 const milestones=await page.evaluate(()=>{
  const reg=window.adcEscuelasChaco?.registros?.find(r=>r.cue&&r.localidad);
  const resolvedByCue=reg?adcInicioDay.resolveSchoolLocality({cue:reg.cue,name:''}):'';
  const schools=[
   {id:1,name:'Escuela Resistencia',localidad:'Resistencia',level:'Secundario'},
   {id:2,name:'Escuela Fontana',localidad:'Fontana',level:'Secundario'},
   {id:3,name:'Escuela Margarita',localidad:'Margarita Belén',level:'Secundario'}
  ];
  const febList=adcInicioDay.upcomingMilestones(schools,new Date('2026-02-01T12:00:00Z'));
  const mayList=adcInicioDay.upcomingMilestones(schools,new Date('2026-05-01T12:00:00Z'));
  window.adcUserStorage.setItem('adc.calendar.v1',JSON.stringify({events:[{id:'res-test',date:'2026-06-18',scope:'Provincia del Chaco',type:'Resolución MECCyT',label:'Res. 999/26 MECCyT · Asueto administrativo'}]}));
  const withBulletin=adcInicioDay.upcomingMilestones(schools,new Date('2026-06-16T12:00:00Z'));
  window.adcUserStorage.removeItem('adc.calendar.v1');
  return {
   expectedCueLoc:reg?.localidad||'',
   resolvedByCue,
   resFeb:febList.find(x=>x.start==='2026-02-02'&&x.kind==='asueto-local'),
   resAug:febList.find(x=>x.start==='2026-08-27'&&x.kind==='asueto-local'),
   fontana:febList.find(x=>x.start==='2026-09-27'&&x.kind==='asueto-local'),
   margarita:mayList.find(x=>x.start==='2026-05-09'&&x.kind==='asueto-local'),
   invierno:febList.find(x=>x.kind==='receso-invierno'),
   jornada:febList.find(x=>x.kind==='jornada'),
   mesas:febList.find(x=>x.kind==='mesas'),
   noLab:febList.find(x=>x.start==='2026-03-23'&&x.kind==='dia-no-laborable'),
   nacional:febList.find(x=>x.start==='2026-05-25'&&x.kind==='feriado-nacional'),
   provincial:febList.find(x=>x.start==='2026-12-13'&&x.kind==='feriado-provincial'),
   bulletin:withBulletin.find(x=>x.start==='2026-06-18')
  };
 });
 assert.equal(milestones.resolvedByCue,milestones.expectedCueLoc);
 assert.equal(milestones.resFeb?.flag,'chaco');
 assert.equal(milestones.resAug?.locality,'Resistencia');
 assert.equal(milestones.fontana?.flag,'chaco');
 assert.equal(milestones.margarita?.flag,'chaco');
 assert.equal(milestones.invierno?.start,'2026-07-20');
 assert.ok(milestones.jornada,'Debe detectar jornadas institucionales');
 assert.ok(milestones.mesas,'Debe detectar períodos de mesas');
 assert.equal(milestones.noLab?.flag,'argentina');
 assert.equal(milestones.nacional?.flag,'argentina');
 assert.equal(milestones.provincial?.flag,'chaco');
 assert.equal(milestones.bulletin?.flag,'chaco');
 assert.equal(await page.locator('.adc-day-holiday:not(.adc-day-pay) .adc-holiday-cal-icon svg').count(),1);
 assert.equal(await page.locator('[data-day-holiday] svg.adc-holiday-flag').count(),1);
 const firstDate=await page.locator('[data-day-holiday] .adc-holiday-date').innerText();
 assert.ok(firstDate.length>4);
 if(await page.locator('[data-day-holiday-nav] button').count()>=2){
  await page.getByRole('button',{name:'Siguiente evento',exact:true}).click();
  const secondCounter=await page.locator('[data-day-holiday-nav] span').innerText();
  assert.ok(secondCounter.startsWith('2/'));
 }
 assert.equal(await page.getByText('Para tu próxima clase').count(),0,'Se reemplazó Para tu próxima clase por Próximo cobro');
 assert.equal(await page.locator('[data-day-pay-title]').innerText(),'Próximo cobro');
 assert.equal(await page.locator('.adc-day-pay [data-day-pay-icon] svg').count(),1);
 assert.equal(await page.locator('[data-day-pay] svg.adc-holiday-flag').count(),1);
 const paySchedule=await page.evaluate(()=>adcInicioDay.upcomingPayments(new Date('2026-12-08T12:00:00Z')));
 assert.ok(paySchedule.some(p=>p.kind==='bonificacion'&&/100\.000/.test(p.headline)),'Incluye refuerzo de $100.000');
 assert.ok(paySchedule.some(p=>p.kind==='bonificacion'&&/Refrigerio/i.test(p.typeLine)),'Incluye Refrigerio Tuya Recargable');
 assert.ok(paySchedule.some(p=>p.kind==='aguinaldo'),'Incluye Aguinaldo (SAC)');
 assert.ok(paySchedule.some(p=>p.kind==='salario'),'Incluye Salario / Haberes');
 const futureSchedule=await page.evaluate(()=>adcInicioDay.upcomingPayments(new Date('2027-06-05T12:00:00Z')));
 assert.ok(futureSchedule.some(p=>p.kind==='bonificacion')&&futureSchedule.some(p=>p.kind==='aguinaldo')&&futureSchedule.some(p=>p.kind==='salario'),'Respaldo mensual automático para salario, bonificación y aguinaldo');
 if(await page.locator('[data-day-pay-nav] button').count()>=2){
  await page.getByRole('button',{name:'Siguiente cobro',exact:true}).click();
  assert.ok((await page.locator('[data-day-pay-nav] span').innerText()).startsWith('2/'));
 }
 await page.locator('[data-day-drafts]').click();assert.equal(await page.locator('#adcMT2ViewDrafts').isVisible(),true);await page.locator('#adcTabInicio').click();
 await page.evaluate(()=>adcInicioDay.setNews([{title:'Prueba',source:'Fuente',date:'2026-12-03',url:'https://example.com/noticia'},{title:'Duplicada',url:'https://example.com/noticia'},{title:'Insegura',url:'javascript:alert(1)'}]));assert.equal(await page.locator('[data-day-news] article').count(),1);
 await page.evaluate(()=>{
  if(typeof inst!=='undefined'&&Array.isArray(inst)){
   inst.splice(0,inst.length,{id:1,name:'IES "San Fernando Rey"',localidad:'Resistencia',level:'Superior',entries:[{subject:'Sociolingüística II',course:'5° 1.ª',djIntervals:[0,1,2,3,4,5,6].map(day=>({day,start:'23:00',end:'23:50'})),djPeriods:[]}]});
   window.dispatchEvent(new Event('adc:user-storage'));
  }
 });
 assert.match(await page.locator('[data-day-next]').innerText(),/IES "San Fernando Rey"/);
 for(const width of [320,390,768,1440]){await page.setViewportSize({width,height:1000});for(const theme of ['light','dark']){await page.evaluate(t=>document.documentElement.dataset.theme=t,theme);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);assert.equal(await page.locator('.adc-day-next').evaluate(el=>el.scrollHeight>el.clientHeight+1),false,`Tu próxima clase sin scrollbar en ${width}px ${theme}`);}}

 for(const [width,height] of [[1366,768],[1440,900],[1920,1080]]){await page.setViewportSize({width,height});for(const theme of ['light','dark']){await page.evaluate(t=>document.documentElement.dataset.theme=t,theme);await page.waitForTimeout(80);await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));const layout=await page.evaluate(()=>{const selector='.adc-start-welcome,.adc-day-next,.adc-day-shortcuts,.adc-day-news,.adc-day-sidebar>.adc-day-panel,.adc-day-sidebar>[data-day-weather]';const boxes=[...document.querySelectorAll('#adcInicio '+selector.split(',').join(',#adcInicio '))].map(n=>({name:n.className,rect:n.getBoundingClientRect().toJSON()}));const nextEl=document.querySelector('.adc-day-next');const nextBtn=nextEl.querySelector('article button');return {grid:document.querySelector('.adc-day-grid').getBoundingClientRect().toJSON(),boxes,sw:document.documentElement.scrollWidth,sh:document.documentElement.scrollHeight,quick:[...document.querySelectorAll('.adc-day-links>*')].map(n=>n.getBoundingClientRect().toJSON()),quickBox:document.querySelector('.adc-day-shortcuts').getBoundingClientRect().toJSON(),nextScroll:nextEl.scrollHeight-nextEl.clientHeight,nextBtnFits:nextBtn?nextBtn.getBoundingClientRect().bottom<=nextEl.getBoundingClientRect().bottom+1:true};});assert.ok(Math.abs(layout.grid.width-Math.min(width-32,36*96/2.54))<1,'Ancho de 36 cm adaptable');assert.ok(Math.abs(layout.grid.left-(width-layout.grid.width)/2)<1,'Inicio centrado');assert.ok(layout.grid.height<=20*96/2.54+1,'Alto maximo de 20 cm');if(height===1080)assert.ok(Math.abs(layout.grid.height-20*96/2.54)<1,'Alto de 20 cm');assert.ok(layout.sw<=width,width+' horizontal');assert.ok(layout.sh<=height+1,width+' vertical');assert.ok(layout.nextScroll<=1,`Tu próxima clase sin scroll interno en ${width}x${height}`);assert.equal(layout.nextBtnFits,true,`Botón Ver detalle de la clase visible en ${width}x${height}`);for(const a of layout.boxes){assert.ok(a.rect.left>=0&&a.rect.right<=width&&a.rect.bottom<=height,a.name);for(const b of layout.boxes)if(a!==b)assert.ok(!(a.rect.left<b.rect.right-1&&a.rect.right>b.rect.left+1&&a.rect.top<b.rect.bottom-1&&a.rect.bottom>b.rect.top+1),a.name+' overlaps '+b.name);}for(const r of layout.quick)assert.ok(r.bottom<=layout.quickBox.bottom+1,'Accesos visibles');}}
 assert.deepEqual(errors,[]);
 }finally{await browser.close();await new Promise(r=>server.close(r));}
});
