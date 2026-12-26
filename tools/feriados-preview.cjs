// Vista local autenticada: sólo expone el informe público experimental, sin escrituras HTTP.
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const {createServer}=require('./dev-server.cjs');
function createPreview(){
 const app=createServer(),handler=app.listeners('request')[0];
 return http.createServer((req,res)=>{
  const url=new URL(req.url,'http://127.0.0.1');
  if(url.pathname==='/assets/datos/feriados-experimental.json'){
   if(req.method!=='GET')return res.writeHead(405).end();
   const file=path.resolve(__dirname,'../output/api-fer-01/reporte.json');
   fs.readFile(file,(error,data)=>{if(error)return res.writeHead(404).end();res.writeHead(200,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(data);});return;
  }
  handler(req,res);
 });
}
if(require.main===module)createPreview().listen(8942,'127.0.0.1',()=>console.log('ADC con laboratorio: http://127.0.0.1:8942/index.html'));
module.exports={createPreview};
