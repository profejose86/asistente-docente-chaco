const {test}=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),os=require('node:os');
const {chromium}=require(path.join(os.homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
const {clickGear,clickTool}=require('./support/ajustes.cjs');
test('TIJ-01 conserva la geometría, rechaza diagonales y cajas demasiado pequeñas',()=>{
 const window={addEventListener(){}};
 require('node:vm').runInNewContext(require('node:fs').readFileSync(path.join(__dirname,'../assets/js/editor/tijera.js'),'utf8'),{window,document:{}});
 const cut=window.adcEditorTijera.computeCutPlan,boxes=[{id:'a',page:1,x:0,y:0,w:100,h:100,label:'Caja',value:'Contenido original'}];
 const horizontal=cut({pageWidth:400,pageHeight:200,pointA:{x:5,y:50},pointB:{x:95,y:50},boxes});
 assert.equal(horizontal.valid,true);assert.equal(horizontal.nextBoxes.length,2);assert.equal(horizontal.nextBoxes[0].value,'Contenido original');assert.equal(horizontal.nextBoxes[1].value,'');
 assert.equal(cut({pageWidth:400,pageHeight:200,pointA:{x:10,y:10},pointB:{x:90,y:90},boxes}).reason,'diagonal');
 assert.equal(cut({pageWidth:400,pageHeight:200,pointA:{x:5,y:2},pointB:{x:95,y:2},boxes}).reason,'too-small');
});
for(const screen of ['index.html?adc-preview=1','ADC_Ingreso_Editable.html'])test('TIJ-01 en Ajustes y tablero arrastrable: '+screen,{timeout:90000},async()=>{
 const server=require('../tools/motor01-preview.cjs').createMotor01Server();await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1600,height:1200}}),errors=[];page.on('pageerror',e=>errors.push(e.message));await require('./support/dialogos.cjs').autoDialogs(page);await page.route(/^https:\/\//,r=>r.abort());await page.route('**/assets/datos/ajustes-pagina.json',r=>r.fulfill({json:require('../assets/js/editor/ajustes-proyecto-datos.js').empty()}));
  await page.addInitScript(()=>document.addEventListener('DOMContentLoaded',()=>{const host=document.getElementById('profile')||document.getElementById('adcLoginCanvas');const section=document.createElement('section');section.id='studioTijFixture';Object.assign(section.style,{position:'fixed',left:'650px',top:'400px',width:'550px',height:'350px',zIndex:0,background:'#fff'});host.append(section);},{once:true}));
  await page.goto(`http://127.0.0.1:${server.address().port}/adc/${screen}`);await clickGear(page);
  const panel=page.locator('#adcDesignPanel'),grip=panel.getByRole('button',{name:'Mover tablero de herramientas',exact:true});
  const start=await panel.boundingBox(),handle=await grip.boundingBox();await page.mouse.move(handle.x+30,handle.y+15);await page.mouse.down();await page.mouse.move(handle.x+30+40-start.x,handle.y+15+40-start.y,{steps:8});await page.mouse.up();
  assert.ok(Math.abs((await panel.boundingBox()).x-40)<2);const placed=await panel.boundingBox();await page.locator('#adcDesignGear').click();await page.locator('#adcDesignGear').click();assert.ok(Math.abs((await panel.boundingBox()).x-placed.x)<2);
  await clickTool(page,'[data-act=box]');await page.mouse.move(700,450);await page.mouse.down();await page.mouse.move(960,610,{steps:6});await page.mouse.up();
  const original=page.locator('.adc-design-created.adc-design-section').last();await original.waitFor();const text=await original.innerText();
  await clickTool(page,'[data-act=split]');assert.equal(await page.evaluate(()=>adcEditorTijera.isActive()),true);
  const r=await original.boundingBox();
  const drag=async(y,endX=r.x+r.width-12)=>{await page.mouse.move(r.x+12,y);await page.mouse.down();await page.mouse.move(endX,y,{steps:6});};
  await drag(r.y+r.height/2);await page.keyboard.press('Escape');await page.mouse.up();assert.equal(await page.locator('.adc-studio-split').count(),0);assert.equal(await page.locator('.adc-tijera-guide').count(),0);
  await drag(r.y+r.height/2,r.x+r.width+30);await page.mouse.up();assert.equal(await page.locator('.adc-studio-split').count(),0);
  await drag(r.y+r.height/2);await original.evaluate(n=>n.releasePointerCapture(1));await page.mouse.up();assert.equal(await page.locator('.adc-studio-split').count(),0);
  const textRect=await original.evaluate(n=>{const range=document.createRange();range.selectNodeContents(n);const b=range.getBoundingClientRect();return {y:b.y,height:b.height};});
  await drag(textRect.y+textRect.height/2);await page.mouse.up();assert.equal(await page.locator('.adc-studio-split').count(),0);
  await page.mouse.move(r.x+12,r.y+r.height/2);await page.mouse.down();await page.mouse.move(r.x+r.width-12,r.y+r.height/2,{steps:8});assert.equal(await page.locator('.adc-studio-split').count(),0);assert.equal(await page.locator('.adc-tijera-guide line').getAttribute('stroke'),'#f58220');await page.mouse.up();
  assert.equal(await page.locator('.adc-studio-split').count(),1,await panel.locator('[data-status]').innerText());assert.equal(await page.locator('.adc-studio-split > *').count(),2);assert.match(await page.locator('.adc-studio-split').innerText(),new RegExp(text));
  await clickTool(page,'[data-act=undo]');assert.equal(await page.locator('.adc-studio-split').count(),0);await clickTool(page,'[data-act=redo]');assert.equal(await page.locator('.adc-studio-split').count(),1);
  // Each piece keeps its geometry when the empty part is removed with the existing tool.
  const parts=page.locator('.adc-studio-split > *'),kept=await parts.first().boundingBox(),blank=await parts.last().boundingBox();
  await clickTool(page,'[data-act=erase]');await page.mouse.move(blank.x+20,blank.y+20);await page.mouse.down();await page.waitForTimeout(700);await page.mouse.up();assert.equal(await parts.count(),1);assert.deepEqual(await parts.first().boundingBox(),kept);await clickTool(page,'[data-act=undo]');assert.equal(await parts.count(),2);
  await clickTool(page,'[data-act=save]');await page.reload();await clickGear(page);assert.equal(await page.locator('.adc-studio-split').count(),1);assert.ok(Math.abs((await panel.boundingBox()).x-placed.x)<2);
  await page.setViewportSize({width:390,height:800});const fit=await panel.boundingBox();assert.ok(fit.x>=0&&fit.x+fit.width<=391);await grip.focus();await page.keyboard.press('Home');assert.ok((await panel.boundingBox()).x<10);
  assert.deepEqual(errors,[]);
 }finally{await browser.close();server.closeAllConnections();await new Promise(r=>server.close(r));}
});
test('VPI no ofrece TIJ-01 ni capas de casilleros sintéticos',{timeout:60000},async()=>{
 const server=require('../tools/motor01-preview.cjs').createMotor01Server();await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({channel:'chrome',headless:true});try{const page=await browser.newPage();await page.route(/^https:\/\//,r=>r.abort());await page.goto(`http://127.0.0.1:${server.address().port}/adc/index.html?adc-preview=1&adc-inicio=1`);await page.locator('#adcTabTramites2').click();await page.locator('[data-adc-tramites-section=catalog]').click();await page.locator('[data-vpi-doc=dp01]').click();await page.waitForFunction(()=>adcMotor01Maestro.getDiagnostics()?.activeId==='dp01');assert.equal(await page.locator('[data-vpi-tijera-toggle],.tij-box-layer').count(),0);assert.equal(await page.evaluate(()=>typeof adcMotor01Tijera),'undefined');assert.equal(await page.evaluate(()=>typeof adcEditorTijera?.computeCutPlan),'function');}finally{await browser.close();server.closeAllConnections();await new Promise(r=>server.close(r));}
});
