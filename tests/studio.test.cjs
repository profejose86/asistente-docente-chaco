const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),http=require('node:http');
const {chromium}=require(path.join(os.homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
const contract=require('../assets/js/editor/ajustes-proyecto-datos.js'),root=path.resolve(__dirname,'..');
async function withPage(run){
 const server=http.createServer((req,res)=>{
  if(require('./support/demo-config.cjs').serve(req,res))return;
  const file=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);
  fs.readFile(file,(error,data)=>{if(error)return res.writeHead(404).end();res.setHeader('Content-Type',({'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json'})[path.extname(file)]||'application/octet-stream');res.end(data);});
 });await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{const page=await browser.newPage({viewport:{width:1500,height:1100}});page.setDefaultTimeout(12000);const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.route('**/assets/datos/ajustes-pagina.json',r=>r.fulfill({json:contract.empty()}));await run(page,'http://127.0.0.1:'+server.address().port);assert.deepEqual(errors,[]);}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
}
for(const screen of ['ADC_Ingreso_Editable.html','index.html?adc-preview=1'])test('Studio: arrastrar bordes completos, reducir, cancelar y deshacer: '+screen,()=>withPage(async(page,base)=>{
 await page.goto(base+'/'+screen);await require('./support/ajustes.cjs').clickGear(page);
 await page.evaluate(()=>{const box=document.createElement('div');box.id='studioEdgeTest';box.className='adc-design-created adc-design-section';box.textContent='Caja';Object.assign(box.style,{position:'fixed',left:'850px',top:'650px',width:'240px',height:'180px',background:'#fff'});(document.getElementById('adcLoginCanvas')||document.getElementById('profile')).append(box);});
 const node=page.locator('#studioEdgeTest');await page.keyboard.down('Alt');
 for(const side of ['e','s','w','n']){
  const before=await node.boundingBox();await page.mouse.move(before.x+before.width/2,before.y+before.height/2);await page.waitForTimeout(80);
  const x=before.x+(['e','w'].includes(side)?(side==='e'?before.width:0):before.width*.27),y=before.y+(['n','s'].includes(side)?(side==='s'?before.height:0):before.height*.27);
  await page.mouse.move(x,y);assert.equal(await page.evaluate(({x,y})=>document.elementFromPoint(x,y)?.dataset.studioEdge,{x,y}),side);
  const dx=side==='e'?30:side==='w'?-30:0,dy=side==='s'?30:side==='n'?-30:0;
  await page.mouse.down();await page.mouse.move(x+dx,y+dy,{steps:5});await page.mouse.up();
  const after=await node.boundingBox();assert.ok(Math.abs(after.width-before.width-(['e','w'].includes(side)?30:0))<2);assert.ok(Math.abs(after.height-before.height-(['n','s'].includes(side)?30:0))<2);
  if(side==='w')assert.ok(Math.abs(after.x-before.x+30)<2);if(side==='n')assert.ok(Math.abs(after.y-before.y+30)<2);
  await page.locator('[data-act=undo]').click();assert.deepEqual(await node.boundingBox(),before);
 }
 const before=await node.boundingBox(),x=before.x+before.width,y=before.y+before.height*.3;
 await page.mouse.move(before.x+50,before.y+50);await page.waitForTimeout(80);await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x-35,y,{steps:5});await page.keyboard.press('Escape');await page.mouse.up();assert.deepEqual(await node.boundingBox(),before);
 await page.mouse.move(before.x+50,before.y+50);await page.waitForTimeout(80);await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x-35,y,{steps:5});await page.mouse.up();assert.ok(Math.abs((await node.boundingBox()).width-before.width+35)<2);
 await page.keyboard.up('Alt');
}));
test('Studio: pestañas, edición directa, inspector cm, duplicación, historial, presets, colores y simulador seguro',()=>withPage(async(page,base)=>{
 await page.goto(base+'/ADC_Ingreso_Editable.html');await require('./support/ajustes.cjs').clickGear(page);
 assert.equal(await page.locator('[role=tab]').count(),5);assert.equal(await page.locator('[data-commit-local]').isVisible(),true);
 assert.equal(await page.locator('[data-element-action=add-box]').count(),0);assert.equal(await page.locator('#adcDesignPanel button:not([title])').count(),0);
 await page.getByLabel('Panel',{exact:true}).selectOption('horizontal');assert.ok((await page.locator('#adcDesignPanel').boundingBox()).width>800);await page.getByLabel('Panel',{exact:true}).selectOption('vertical');
 await page.evaluate(()=>{const b=document.createElement('button');b.id='studioTest';b.type='button';b.textContent='Bloque de prueba';Object.assign(b.style,{position:'fixed',left:'800px',top:'720px',width:'180px',height:'60px'});document.getElementById('adcLoginCanvas').append(b);});
 const node=page.locator('#studioTest');await page.mouse.move(860,750);await page.waitForSelector('#adcStudioHover:not([hidden])');assert.equal(await page.locator('[data-studio-grip]').count(),8);
 await page.mouse.down();await page.mouse.move(900,770,{steps:5});await page.mouse.up();let box=await node.boundingBox();assert.ok(box.x>825);assert.equal(await page.locator('#adcStudioInspector').isVisible(),true);
 await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.waitForTimeout(60);const edge=page.locator('[data-studio-grip=e]');await edge.hover();await page.mouse.down();await page.mouse.move(box.x+box.width+45,box.y+box.height/2,{steps:5});await page.mouse.up();box=await node.boundingBox();assert.ok(box.width>210);
 await page.keyboard.press('ArrowRight');await page.keyboard.press('Control+d');assert.equal(await page.locator('button').filter({hasText:'Bloque de prueba'}).count(),2);
 await page.keyboard.press('Delete');assert.equal(await page.locator('[data-adc-design-hidden]').count(),1);await page.locator('[data-act=undo]').click();assert.equal(await page.locator('[data-adc-design-hidden]').count(),0);
 await page.locator('.adc-studio-history summary').click();const count=await page.locator('[data-history-count]').count();assert.ok(count>1);await page.locator('[data-history-count]').first().click();await page.locator('[data-act=redo]').click();
 await page.getByRole('tab',{name:'Plantillas',exact:true}).click();await page.getByRole('button',{name:'Aviso al docente',exact:true}).click();assert.equal(await page.locator('.adc-preset-alert').count(),1);
 await page.getByRole('tab',{name:'Proyecto / Borradores',exact:true}).click();await page.locator('[data-studio-theme=primary]').fill('#345678');await page.getByRole('button',{name:'Aplicar colores',exact:true}).click();assert.equal(await page.evaluate(()=>document.documentElement.style.getPropertyValue('--adc-brand-primary')),'#345678');
 const download=page.waitForEvent('download');await page.locator('[data-project-export]').click();const saved=contract.validate(JSON.parse(fs.readFileSync(await(await download).path(),'utf8')));assert.ok(saved.pages.ingreso.operations.some(op=>op.kind==='theme'));
 await page.evaluate(()=>{const canvas=document.createElement('canvas');canvas.width=4;canvas.height=4;canvas.getContext('2d').fillRect(0,0,4,4);document.getElementById('adcLoginCanvas').append(canvas);});
 await page.locator('#adcLoginPassword').fill('NO-DEBE-SALIR-EN-PREVIEW');await page.getByLabel('Vista',{exact:true}).selectOption('phone');await page.waitForSelector('.adc-studio-device iframe');
 const frame=page.frameLocator('.adc-studio-device iframe');assert.equal(await frame.locator('#adcDesignPanel').count(),0);assert.equal(await frame.locator('#adcLoginPassword').inputValue(),'');assert.equal(await frame.locator('body').evaluate(()=>innerWidth),390);assert.equal(await frame.locator('canvas').count(),0);assert.match(await frame.locator('img[alt="Vista del documento"]').getAttribute('src'),/^data:image\/png/);await page.getByRole('button',{name:'Cerrar vista',exact:true}).click();
}));
test('Studio: reglas movibles/redimensionables, marcas cada 1 cm, lectura móvil en cm, guías guardables y snapping sin grilla con Alt',()=>withPage(async(page,base)=>{
 await page.goto(base+'/ADC_Ingreso_Editable.html');await require('./support/ajustes.cjs').clickGear(page);
 const ruler=page.locator('.adc-studio-ruler.x'),initial=await ruler.boundingBox();
 // Marcas estáticas cada 1 cm en ambas reglas
 assert.deepEqual(await ruler.locator('[data-ruler-cm]').allTextContents().then(items=>items.slice(0,3)),['0 cm','1 cm','2 cm']);
 assert.deepEqual(await page.locator('.adc-studio-ruler.y [data-ruler-cm]').allTextContents().then(items=>items.slice(0,3)),['0 cm','1 cm','2 cm']);
 const [cm0,cm1]=await Promise.all([ruler.locator('[data-ruler-cm="0"]').boundingBox(),ruler.locator('[data-ruler-cm="1"]').boundingBox()]);
 assert.ok(Math.abs((cm1.x-cm0.x)-(96/2.54))<2,'Separación estática de 1 cm entre marcas');
 const measureX=ruler.locator('[data-ruler-measure="x"]');
 const initialMeasureText=await measureX.textContent();
 assert.match(initialMeasureText,/^\d+\.\d{2} cm$/);
 const grip=page.locator('.adc-studio-ruler.x [data-ruler-move]');await grip.hover();await page.mouse.down();await page.mouse.move(initial.x-12+20,initial.y+12+25,{steps:4});
 assert.equal(await measureX.evaluate(el=>el.classList.contains('is-moving')),true);
 assert.match(await measureX.textContent(),/cm · X \d+\.\d{2} cm$/);
 await page.mouse.up();let moved=await ruler.boundingBox();assert.ok(moved.x>initial.x+10);assert.ok(moved.y>initial.y+15);
 const resize=page.locator('.adc-studio-ruler.x [data-ruler-resize]');const resizeBox=await resize.boundingBox();const beforeEndBox=await measureX.boundingBox();await resize.hover();await page.mouse.down();await page.mouse.move(resizeBox.x+resizeBox.width/2+40,resizeBox.y+12,{steps:4});
 const movingEndBox=await measureX.boundingBox();
 assert.ok(movingEndBox.x>beforeEndBox.x+20,'La lectura en cm se desplaza con el final de la medición');
 assert.notEqual(await measureX.textContent(),initialMeasureText,'La lectura en cm se actualiza en movimiento');
 await page.mouse.up();assert.ok((await ruler.boundingBox()).width>moved.width+30);
 const beforeCancel=await ruler.boundingBox();await grip.hover();await page.mouse.down();await page.mouse.move(beforeCancel.x+70,beforeCancel.y+45,{steps:3});await page.keyboard.press('Escape');await page.mouse.up();assert.deepEqual(await ruler.boundingBox(),beforeCancel);
 const vertical=await page.locator('.adc-studio-ruler.y').boundingBox();await page.mouse.move(vertical.x+12,vertical.y+80);await page.mouse.down();await page.mouse.move(800,400,{steps:5});
 assert.equal(await page.locator('.adc-studio-guide-preview').isVisible(),true);
 assert.match(await page.locator('[data-ruler-guide-measure]').textContent(),/cm \(X \d+\.\d{2} cm\)$/);
 await page.mouse.up();assert.equal(await page.locator('.adc-studio-guide').count(),1);
 assert.equal(await page.locator('[data-ruler-guide-measure]').isVisible(),false);
 await page.evaluate(()=>{const b=document.createElement('button');b.id='snapTest';b.textContent='Imán';Object.assign(b.style,{position:'fixed',left:'650px',top:'700px',width:'120px',height:'40px'});document.getElementById('adcLoginCanvas').append(b);});
 await page.mouse.move(680,720);await page.mouse.down();await page.mouse.move(825,720,{steps:4});await page.mouse.up();assert.ok(Math.abs((await page.locator('#snapTest').boundingBox()).x-800)<2);
 await page.keyboard.down('Alt');await page.mouse.move(830,720);await page.mouse.down();await page.mouse.move(833,720,{steps:3});await page.mouse.up();await page.keyboard.up('Alt');assert.ok((await page.locator('#snapTest').boundingBox()).x>801);
 await page.getByRole('tab',{name:'Proyecto / Borradores',exact:true}).click();const download=page.waitForEvent('download').catch(async error=>{throw Error('Exportacion: '+await page.locator('[data-status]').textContent());});await page.locator('[data-project-export]').click();const data=JSON.parse(fs.readFileSync(await(await download).path(),'utf8'));assert.ok(data.pages.ingreso.operations.some(op=>op.kind==='studioGuide'));
}));
test('Studio: campos oficiales y contenedores anclados; notas y presets siguen permitidos',()=>withPage(async(page,base)=>{
 await page.goto(base+'/index.html?adc-preview=1');await require('./support/ajustes.cjs').clickGear(page);
 await page.evaluate(()=>{document.getElementById('license').classList.remove('hide');const box=document.createElement('div');box.id='officialLocked';Object.assign(box.style,{position:'fixed',left:'850px',top:'300px',width:'250px',height:'100px',background:'#fff'});box.innerHTML='<label>Dato obligatorio<input id="officialRequired" name="obligatorio" required value="Conservar"></label>';document.getElementById('license').append(box);});
 const before=await page.locator('#officialLocked').boundingBox();await page.mouse.move(900,380);await page.mouse.down();await page.mouse.move(1000,430,{steps:5});await page.mouse.up();assert.deepEqual(await page.locator('#officialLocked').boundingBox(),before);await page.keyboard.press('Delete');assert.equal(await page.locator('#officialRequired').inputValue(),'Conservar');assert.equal(await page.locator('#officialRequired').getAttribute('required'),'');
 assert.equal(await page.evaluate(()=>adcStudioPolicy.allows({kind:'text',target:'test'},()=>document.getElementById('officialLocked'))),false);
 for(const id of ['dj','dj02','license'])assert.equal(await page.evaluate(id=>{const node=document.createElement('input');node.required=true;document.getElementById(id).append(node);const anchored=adcStudioPolicy.anchored(node);node.remove();return anchored;},id),true);
 await page.getByRole('tab',{name:'Plantillas',exact:true}).click();await page.getByRole('button',{name:'Aviso al docente',exact:true}).click();assert.ok(await page.locator('.adc-preset-alert').count());
}));
test('Studio online: cinco clics revelan el panel sólo en esa pestaña, sin acceso al puente local',()=>withPage(async(page,base)=>{
 const local=[];page.on('request',request=>{if(request.url().includes('localhost:3005'))local.push(request.url());});
 await page.route('https://adc-online.example/**',async route=>{const response=await fetch(base+new URL(route.request().url()).pathname);await route.fulfill({status:response.status,headers:{'Content-Type':response.headers.get('content-type')},body:Buffer.from(await response.arrayBuffer())});});
 await page.goto('https://adc-online.example/ADC_Ingreso_Editable.html');assert.equal(await page.locator('html').getAttribute('data-adc-local-editor'),null);
 for(let i=0;i<4;i++)await page.locator('#adcDesignGear').click();assert.notEqual(await page.locator('#adcDesignGear').getAttribute('data-adc-locked'),null);
 await page.locator('#adcDesignGear').click();await require('./support/ajustes.cjs').clickGear(page);assert.equal(await page.getByRole('tab',{name:'Plantillas',exact:true}).isVisible(),true);assert.equal(await page.locator('[data-commit-local]').count(),0);assert.equal(await page.locator('[data-studio-local-disabled]').isDisabled(),true);assert.deepEqual(local,[]);
}));

for(const screen of ['ADC_Ingreso_Editable.html','index.html?adc-preview=1'])test('Studio: Aceptar aplica medidas juntas, valida y permite deshacer: '+screen,()=>withPage(async(page,base)=>{
 await page.goto(base+'/'+screen);await require('./support/ajustes.cjs').clickGear(page);
 await page.evaluate(()=>{const box=document.createElement('div');box.id='measureTest';box.className='adc-design-created adc-design-section';box.textContent='Medidas';Object.assign(box.style,{position:'fixed',left:'850px',top:'650px',width:'240px',height:'180px',background:'#fff'});(document.getElementById('adcLoginCanvas')||document.getElementById('profile')).append(box);});
 await page.getByLabel('Unidades',{exact:true}).selectOption('px');const node=page.locator('#measureTest');await node.click();const before=await node.boundingBox();
 const fields=k=>page.getByLabel('Inspector '+k,{exact:true}),accept=page.locator('[data-studio-accept-measures]');
 for(const [key,value] of Object.entries({x:800,y:600,width:280,height:200})){await fields(key).click();await page.keyboard.type(String(value));assert.equal(await fields(key).inputValue(),String(value));}
 await fields('x').blur();await page.evaluate(()=>window.dispatchEvent(new Event('resize')));assert.deepEqual(await node.boundingBox(),before);assert.equal(await fields('x').inputValue(),'800');
 await accept.click();let r=await node.boundingBox();for(const [key,value] of Object.entries({x:800,y:600,width:280,height:200}))assert.ok(Math.abs(r[key]-value)<1,key);
 await page.locator('[data-act=undo]').click();assert.deepEqual(await node.boundingBox(),before);await page.locator('[data-act=redo]').click();assert.ok(Math.abs((await node.boundingBox()).width-280)<1);await node.click();
 await fields('width').fill('');await fields('x').fill('700');const valid=await node.boundingBox();await accept.click();assert.deepEqual(await node.boundingBox(),valid);
 await fields('width').fill('-10');await accept.click();assert.deepEqual(await node.boundingBox(),valid);
 await page.getByLabel('Unidades',{exact:true}).click();await page.getByLabel('Unidades',{exact:true}).selectOption('cm');await fields('width').click();await page.keyboard.type('7,62');assert.equal(await fields('width').inputValue(),'7,62');await accept.click();assert.ok(Math.abs((await node.boundingBox()).width-288)<1);
 await page.locator('[data-studio-lock]').click();assert.equal(await accept.isDisabled(),true);assert.equal(await fields('width').isDisabled(),true);assert.match(await page.locator('[data-studio-measure-help]').innerText(),/Desbloquear/);await page.locator('[data-studio-lock]').click();assert.equal(await fields('width').isEnabled(),true);await fields('width').click();await page.keyboard.type('8.00');await accept.click();assert.ok(Math.abs((await node.boundingBox()).width-8*96/2.54)<1);
}));
