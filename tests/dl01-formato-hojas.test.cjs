const {test}=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),os=require('node:os');
const {chromium}=require(path.join(os.homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));

// Regla del DL-01: 1 o 2 materias → formato de 1 hoja; 3 o más → formato de 2 hojas (en todos los grupos de hasta 5).
test('DL-01: formato de 1 hoja con 1-2 materias y de 2 hojas desde 3 materias',{timeout:90000},async()=>{
  const server=require('../tools/motor01-preview.cjs').createMotor01Server();
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{
    const page=await browser.newPage({viewport:{width:1440,height:1000}});
    await page.route(/^https:\/\//,route=>route.abort());
    await page.route('**/assets/datos/ajustes-pagina.json',route=>route.fulfill({json:require('../assets/js/editor/ajustes-proyecto-datos.js').empty()}));
    await page.goto(`http://127.0.0.1:${server.address().port}/adc/index.html?adc-preview=1&adc-inicio=1&adc-motor01=incapacidad`);
    const pagesFor=n=>page.evaluate(async n=>{
      const entries=Array.from({length:n},(_,i)=>({type:'asignatura',subject:'Materia '+(i+1),year:'1',division:String(i+1),revista:'Titular',turno:'Mañana',schedule:[2,2,2,2,2,0,0]}));
      const institution={id:'1',name:'IES Elegida',office:'1438',level:'Superior',entries};
      const fields={nombre:'PRUEBA ANA',dni:'30123456',sexo:'F',desde:'2026-12-15',hasta:'2026-12-15',pago:'con',presentacion:'2026-12-16',disposicion:'',justifica:'si'};
      const rows=adcDL01Affected(institution,fields.desde,fields.hasta);
      const result=await adcDL01BuildPdf({fields,institution,rows,reason:'Inasistencias (justificada)'});
      const directory=new URL('assets/vendor/pdfjs/',location.href).href;
      const pdfjs=await import(directory+'pdf.min.mjs');pdfjs.GlobalWorkerOptions.workerSrc=directory+'pdf.worker.min.mjs';
      const pdf=await pdfjs.getDocument({data:result.pdf,isEvalSupported:false}).promise,footerPages=[];
      for(let index=1;index<=pdf.numPages;index++){
        const content=await(await pdf.getPage(index)).getTextContent();
        if(content.items.some(item=>item.str==='ANA PRUEBA'))footerPages.push(index);
      }
      const pages=pdf.numPages;await pdf.destroy();
      return {rows:rows.length,pages,footerPages};
    },n);
    const expected={1:1,2:1,3:2,4:2,5:2,6:4,7:4};
    for(const [n,pages] of Object.entries(expected)){
      const result=await pagesFor(Number(n));
      const footerPages=Number(n)<=2?[1]:Array.from({length:pages/2},(_,index)=>(index+1)*2);
      assert.deepEqual(result,{rows:Number(n),pages,footerPages},`${n} materia(s) → ${pages} página(s), aclaración en el pie correspondiente`);
    }
  }finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
});
