const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),vm=require('node:vm');
const runtime=path.join(os.homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules');
const {chromium}=require(path.join(runtime,'playwright'));
const PDFLib=require(path.join(runtime,'pdf-lib'));
const school='Instituto de Educación Superior para la Formación Docente y Técnica de la Provincia del Chaco';
const cargo='Profesor de Formación Profesional en Administración y Gestión de Organizaciones Educativas';

test('OL-01: columnas con renglones, palabras largas y paginación sin recorte',async()=>{
 const source=fs.readFileSync(path.join(__dirname,'../assets/js/tramites/ol01.js'),'utf8');
 const context={pdfText:value=>String(value||''),PDFLib};vm.createContext(context);
 vm.runInContext(source.slice(source.indexOf('const adcOLPostTable='),source.indexOf('function adcOLDraw(')),context);
 const pdf=await PDFLib.PDFDocument.create(),font=await pdf.embedFont(PDFLib.StandardFonts.HelveticaBold);
 assert.equal(context.adcOLPostLayout('IES de prueba',Array.from({length:12},()=>({cargo:'Bedel',revista:'Titular'})),font).length,1,'Doce filas breves conservan una hoja');
 const entries=Array.from({length:12},(_,index)=>({cargo:cargo+' '+(index+1),revista:'Titular'}));
 entries[11].cargo='Cargo'+('M'.repeat(180));
 const pages=context.adcOLPostLayout(school,entries,font);assert.ok(pages.length>1);
 const rows=pages.flat();assert.equal(rows.length,12);
 for(const [index,row] of rows.entries()){
  assert.equal(row.cells[0].join('').replace(/\s/g,''),school.replace(/\s/g,''));
  assert.equal(row.cells[1].join('').replace(/\s/g,''),entries[index].cargo.replace(/\s/g,''));
  row.cells.forEach((lines,column)=>{for(const line of lines)assert.ok(font.widthOfTextAtSize(line,8)<=[141,126.5,92.5][column]+.01);});
 }
 for(const pageRows of pages){
  assert.ok(pageRows.reduce((sum,row)=>sum+row.height,0)<=176.401);
  const drawn=[];
  context.adcOLDrawPostTable({getHeight:()=>595.32,drawRectangle(){},drawLine(){},drawText:(text,options)=>drawn.push({text,...options})},font,pageRows);
  for(const item of drawn){assert.equal(item.size,8);assert.ok(item.x>=36&&item.x+font.widthOfTextAtSize(item.text,item.size)<=420.01);assert.ok(item.y>595.32-537&&item.y<595.32-360.6);}
 }
});

test('OL-01: texto completo en pantalla y PDF de tres columnas, con hojas de continuación',{timeout:90000},async()=>{
 const server=require('../tools/motor01-preview.cjs').createMotor01Server();await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.route(/^https:\/\//,route=>route.abort());
  await page.route('**/assets/datos/ajustes-pagina.json',route=>route.fulfill({json:require('../assets/js/editor/ajustes-proyecto-datos.js').empty()}));
  await page.goto(`http://127.0.0.1:${server.address().port}/adc/index.html?adc-preview=1&adc-inicio=1`);
  await page.evaluate(({school,cargo})=>{
   inst=[];addInst({name:school,localidad:'Resistencia',office:'1438',level:'Superior',entries:Array.from({length:3},(_,index)=>({type:'cargo',cargoName:cargo+' '+(index+1),revista:'Titular',turno:'Mañana',schedule:[2,0,0,0,0,0,0]}))});
   for(const [key,value] of Object.entries({perfilApellidos:'PRUEBA',perfilNombres:'ANA',dni:'30123456',sexo:'F',perfilDomicilio:'Calle de ejemplo 123',perfilLocalidad:'Resistencia'}))adcSetSharedField(key,value);
   adcMT2Documents.open('ol01');adcOLPick('Enfermedad o lesión común');adcOLFields.school.value=String(inst[0].id);adcOLPosts(adcOLFields.school.value);
   adcOLFields.from.value='2026-12-09';adcOLFields.until.value='2026-12-10';adcOLSyncRule();adcOLFields.signDate.value='2026-12-09';adcOLManualSign=true;
  },{school,cargo});
  for(const width of [390,1440]){
   await page.setViewportSize({width,height:1000});
   const cells=await page.locator('#adcOLPosts span').evaluateAll(nodes=>nodes.map(node=>({text:node.textContent,whiteSpace:getComputedStyle(node).whiteSpace,fit:node.scrollWidth<=node.clientWidth+1&&node.scrollHeight<=node.clientHeight+1})));
   assert.equal(cells.length,9);assert.ok(cells.every(cell=>cell.fit&&cell.whiteSpace==='normal'));
   assert.ok(cells[0].text.includes(school));
  }
  const output=path.join(__dirname,'../output');fs.mkdirSync(output,{recursive:true});
  async function generate(file){
   const before=await page.locator('#adcOLPreview iframe').evaluateAll(nodes=>nodes[0]?.src||null);
   await page.locator('[data-ol-action=preview]').first().click();
   await page.waitForFunction(old=>{const frame=document.querySelector('#adcOLPreview iframe');return frame?.src&&frame.src!==old;},before);
   const bytes=await page.locator('#adcOLPreview iframe').evaluate(async frame=>Array.from(new Uint8Array(await(await fetch(frame.src)).arrayBuffer())));
   fs.writeFileSync(path.join(output,file),Buffer.from(bytes));
   return PDFLib.PDFDocument.load(Uint8Array.from(bytes));
  }
  const sample=await generate('OL-01-columnas-ejemplo.pdf');assert.equal(sample.getPageCount(),1);
  await page.locator('#adcOLSheet').screenshot({path:path.join(output,'OL-01-columnas-pantalla.png')});
  await page.evaluate(cargo=>{
   const first=inst[0].entries[0];for(let index=3;index<12;index++)inst[0].entries.push({...structuredClone(first),djUid:'ol-col-'+index,cargoName:cargo+' '+(index+1)});
   adcOLPosts(String(inst[0].id));adcOLSyncRule();
  },cargo);
  const multiple=await generate('OL-01-columnas-12-cargos.pdf');assert.ok(multiple.getPageCount()>1);
  for(const page of multiple.getPages()){assert.equal(page.getWidth(),sample.getPage(0).getWidth());assert.equal(page.getHeight(),sample.getPage(0).getHeight());}
  assert.deepEqual(errors,[]);
 }finally{await browser.close();server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
});
