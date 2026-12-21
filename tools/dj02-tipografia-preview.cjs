// Demostración local de DJ-02 con datos ficticios en un origen independiente.
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const {createMotor01Server}=require('./motor01-preview.cjs');
function example(){
 window.addEventListener('load',()=>{
  document.title='Prueba local DJ-02 · Tipografía y aviso de espacio';
  for(const [id,value] of Object.entries({perfilApellidos:'Gómez',perfilNombres:'José Miguel',dni:'30123456',sexo:'M',perfilDomicilio:'Calle de ejemplo 123',perfilLocalidad:'Resistencia',perfilTitulo:'Profesor con especialización y formación complementaria en múltiples áreas educativas '.repeat(6),perfilOtorgado:'Instituto de ejemplo',perfilRegistro:'1234',perfilClase:'1980'}))adcSetSharedField(id,value);
  inst=[];addInst({name:'Escuela de ejemplo',localidad:'Resistencia',office:'1438',level:'Secundario',entries:[]});
  const fields=Object.fromEntries(dj02Fields.map(key=>[key,({Apellido:'Gómez',Nombre:'José Miguel',Dni:'30123456',Sexo:'M',Domicilio:'Calle de ejemplo 123',Localidad:'Resistencia',Titulo:'Profesor con especialización y formación complementaria en múltiples áreas educativas '.repeat(6),Otorgado:'Instituto de ejemplo',Registro:'1234',Clase:'1980',Antiguedad:'10 años',Presentada:'Escuela de ejemplo'})[key]||'']));
  adcUserStorage.setItem('adc_dj02_v1',JSON.stringify({fields,rows:[{articulo:'309',inciso:'B',motivo:'Licencia de ejemplo',desde:'2026-10-01',hasta:'2026-10-02',disposicion:'123/26',unidad:'Escuela de ejemplo'}]}));
  adcMT2Documents.open('dj02');
 },{once:true});
}
function createTypographyPreviewServer(){
 const demo=createMotor01Server().listeners('request')[0];
 return http.createServer((req,res)=>{
  const pathname=new URL(req.url,'http://localhost').pathname;
  if(pathname==='/adc/__dj02-tipografia.js'){
   res.setHeader('Content-Type','application/javascript; charset=utf-8');res.setHeader('Cache-Control','no-store');
   return res.end(`(${example.toString()})();`);
  }
  if(pathname==='/adc/index.html'){
   const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
   res.setHeader('Content-Type','text/html; charset=utf-8');res.setHeader('Cache-Control','no-store');
   return res.end(html.replace('</body>','<script src="__dj02-tipografia.js"></script></body>'));
  }
  demo(req,res);
 });
}
if(require.main===module)createTypographyPreviewServer().listen(8913,'127.0.0.1',()=>console.log('Prueba con datos ficticios: http://127.0.0.1:8913/adc/index.html?adc-preview=1&adc-inicio=1'));
module.exports={createTypographyPreviewServer};
