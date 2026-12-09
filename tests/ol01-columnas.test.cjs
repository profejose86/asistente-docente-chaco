const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),vm=require('node:vm');
const runtime=path.join(os.homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules');
const {chromium}=require(path.join(runtime,'playwright'));
const PDFLib=require(path.join(runtime,'pdf-lib'));
const school='Instituto de Educación Superior para la Formación Docente y Técnica de la Provincia del Chaco';
const cargo='Profesor de Formación Profesional en Administración y Gestión de Organizaciones Educativas';

test('OL-01: columnas dinámicas ajustadas al contenido, renglones de 2+ líneas, palabras largas y paginación',async()=>{
 const source=fs.readFileSync(path.join(__dirname,'../assets/js/tramites/ol01.js'),'utf8');
 const context={pdfText:value=>String(value||''),PDFLib};vm.createContext(context);
 vm.runInContext(source.slice(source.indexOf('const adcOLPostTable='),source.indexOf("adcOLForm.addEventListener('submit'")),context);
 const pdf=await PDFLib.PDFDocument.create(),font=await pdf.embedFont(PDFLib.StandardFonts.HelveticaBold);

 // Abreviaciones solicitadas en Lugar y Descripción
 assert.equal(context.adcOLFormatPlace('Presidencia Roque Sáenz Peña'),'Pcia. R. Sáenz Peña');
 assert.equal(context.adcOLFormatPlace('General José de San Martín'),'Gral. San Martín');
 assert.equal(context.adcOLFormatPlace('Resistencia'),'Resistencia');
 assert.equal(context.adcOLFormatDescription('Enfermedad de largo tratamiento'),'Enf. de largo tratamiento');
 assert.equal(context.adcOLFormatDescription('Enfermedad de un miembro del grupo familiar'),'Enf. de un miembro del grupo familiar');

 assert.equal(context.adcOLPostLayout('IES de prueba',Array.from({length:12},()=>({cargo:'Bedel',revista:'Titular'})),font).length,1,'Doce filas breves conservan una hoja');

 // Ajuste dinámico de columnas para que escuela larga + cargo breve entren en 2 renglones
 const twoLinePages=context.adcOLPostLayout(school,[{cargo:'Bedel',revista:'Titular'}],font);
 assert.equal(twoLinePages.length,1);
 assert.ok(twoLinePages.widths[2]<70,'Situación de Revista se ajusta a Titular cediendo ancho a las demás columnas');
 assert.ok(twoLinePages.widths[0]>190,'Unidad Educativa se ensancha hacia la derecha cuando el cargo es breve');
 assert.ok(twoLinePages[0][0].cells[0].length<=2,'La institución extensa entra en 2 renglones al mover las líneas de columna');
 assert.ok(twoLinePages[0][0].height>14.7,'La fila se agranda moviendo su línea divisoria para alojar los 2 renglones');

 const entries=Array.from({length:12},(_,index)=>({cargo:cargo+' '+(index+1),revista:'Titular'}));
 entries[11].cargo='Cargo'+('M'.repeat(180));
 const pages=context.adcOLPostLayout(school,entries,font);assert.ok(pages.length>1);
 assert.equal(Math.round(pages.widths.reduce((a,b)=>a+b,0)),384);
 const rows=pages.flat();assert.equal(rows.length,12);
 for(const [index,row] of rows.entries()){
  assert.equal(row.cells[0].join('').replace(/\s/g,''),school.replace(/\s/g,''));
  assert.equal(row.cells[1].join('').replace(/\s/g,''),entries[index].cargo.replace(/\s/g,''));
  row.cells.forEach((lines,column)=>{for(const line of lines)assert.ok(font.widthOfTextAtSize(line,8)<=(row.widths[column]-8)+.01);});
 }
 for(const pageRows of pages){
  assert.ok(pageRows.reduce((sum,row)=>sum+row.height,0)<=176.401);
  const drawn=[],vLines=[];
  context.adcOLDrawPostTable({getHeight:()=>595.32,drawRectangle(){},drawLine:l=>vLines.push(l),drawText:(text,options)=>drawn.push({text,...options})},font,pageRows);
  for(const item of drawn){assert.equal(item.size,8);assert.ok(item.x>=36&&item.x+font.widthOfTextAtSize(item.text,item.size)<=420.01);assert.ok(item.y>595.32-537&&item.y<595.32-320.4);}
  // Verifica que las líneas verticales divisorias de columnas recorren cabecera y cuerpo de forma continua
  const colDividers=vLines.filter(l=>Math.abs(l.start.x-l.end.x)<0.01);
  assert.equal(colDividers.length,2);
  assert.equal(colDividers[0].start.x,36+pageRows.widths[0]);
 }
 // Verifica alineación a la derecha de Lugar en PDF
 const pdfTexts=[];
 context.adcOLDraw({getHeight:()=>595.32,drawRectangle(){},drawLine(){},drawText:(text,options)=>pdfTexts.push({text,...options})},font,{entries:[],cross:false,place:'Resistencia',signDate:'09/12/2026'});
 const placeItem=pdfTexts.find(item=>item.text==='Resistencia');
 assert.ok(placeItem,'Dibuja Lugar en el PDF');
 assert.ok(Math.abs((placeItem.x+font.widthOfTextAtSize(placeItem.text,placeItem.size))-(442.3+93.5))<0.05,'Lugar alineado a la derecha en PDF');
});

test('OL-01: Lugar 2,5 cm con abreviaciones, Artículo +3 mm, Enf. en Descripción y columnas dinámicas en pantalla y PDF',{timeout:90000},async()=>{
 const server=require('../tools/motor01-preview.cjs').createMotor01Server();await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.route(/^https:\/\//,route=>route.abort());
  await page.route('**/assets/datos/ajustes-pagina.json',route=>route.fulfill({json:require('../assets/js/editor/ajustes-proyecto-datos.js').empty()}));
  await page.goto(`http://127.0.0.1:${server.address().port}/adc/index.html?adc-preview=1&adc-inicio=1`);
  await page.evaluate(({school,cargo})=>{
   inst=[];
   addInst({name:school,localidad:'Presidencia Roque Sáenz Peña',office:'1438',level:'Superior',entries:Array.from({length:3},(_,index)=>({type:'cargo',cargoName:cargo+' '+(index+1),revista:'Titular',turno:'Mañana',schedule:[2,0,0,0,0,0,0]}))});
   addInst({name:'E.E.S. N° 99 General San Martín',localidad:'General José de San Martín',office:'1438',level:'Superior',entries:[{type:'cargo',cargoName:'Bedel',revista:'Interino',turno:'Tarde',schedule:[2,0,0,0,0,0,0]}]});
   for(const [key,value] of Object.entries({perfilApellidos:'PRUEBA',perfilNombres:'ANA',dni:'30123456',sexo:'F',perfilDomicilio:'Calle de ejemplo 123',perfilLocalidad:'Resistencia'}))adcSetSharedField(key,value);
   adcMT2Documents.open('ol01');
   adcOLPick('Enfermedad de largo tratamiento');
   adcOLRequestStage.value='initial';
   adcOLFields.school.value=String(inst[0].id);adcOLPosts(adcOLFields.school.value);
   adcOLFields.from.value='2026-12-09';adcOLFields.until.value='2026-12-10';adcOLSyncRule();adcOLFields.signDate.value='2026-12-09';adcOLManualSign=true;
  },{school,cargo});

  assert.equal(await page.locator('#adcOL [name=place]').inputValue(),'Pcia. R. Sáenz Peña','Abrevia localidad larga Presidencia Roque Sáenz Peña');
  assert.equal(await page.locator('#adcOL [name=description]').inputValue(),'Enf. de largo tratamiento','Abrevia Enfermedad por Enf. en Descripción');

  // Verificar segunda localidad larga
  await page.evaluate(()=>{adcOLFields.school.value=String(inst[1].id);adcOLPosts(adcOLFields.school.value);adcOLSyncRule();});
  assert.equal(await page.locator('#adcOL [name=place]').inputValue(),'Gral. San Martín','Abrevia localidad larga General José de San Martín');

  // Regresar a institución 1 con motivo confirmado para generar PDF directo
  await page.evaluate(()=>{
   adcOLPick('Enfermedad o lesión común');
   adcOLFields.school.value=String(inst[0].id);adcOLPosts(adcOLFields.school.value);
   adcOLFields.from.value='2026-12-09';adcOLFields.until.value='2026-12-10';adcOLSyncRule();adcOLFields.signDate.value='2026-12-09';adcOLManualSign=true;
  });

  // Verificar medidas de Lugar (~2,5 cm a base 840 px) y Artículo (+3 mm hacia la derecha)
  const layoutGeometry=await page.evaluate(()=>{
   const placeBox=document.querySelector('#adcOL [name=place]').parentElement;
   const artBox=document.querySelector('#adcOL [name=article]').parentElement;
   const headCells=[...document.querySelectorAll('#adcOLPosts .adc-ol-posts-head b')].map(n=>n.getBoundingClientRect().width);
   const rowCells=[...document.querySelectorAll('#adcOLPosts label:first-of-type span')].map(n=>n.getBoundingClientRect().width);
   return {
    placeLeft:placeBox.style.left,
    placeWidth:placeBox.style.width,
    artLeft:artBox.style.left,
    artWidth:artBox.style.width,
    headCells,
    rowCells
   };
  });
  assert.equal(parseFloat(layoutGeometry.placeLeft),52.5328);
  assert.equal(parseFloat(layoutGeometry.placeWidth),11.25);
  assert.equal(parseFloat(layoutGeometry.artLeft),66.3982);
  assert.equal(parseFloat(layoutGeometry.artWidth),5.7137);
  assert.equal(await page.locator('#adcOL [name=place]').evaluate(el=>getComputedStyle(el).textAlign),'right','Lugar alineado a la derecha en pantalla');
  assert.equal(layoutGeometry.headCells.length,3);
  layoutGeometry.headCells.forEach((hw,i)=>assert.ok(Math.abs(hw-layoutGeometry.rowCells[i])<1.5,'Las líneas de cabecera y filas coinciden'));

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
