// API-FER-01: laboratorio local. No importa ni escribe módulos productivos.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),crypto=require('node:crypto');
const {download}=require('./revisar-calendario.cjs');
const root=path.resolve(__dirname,'..'),directory=path.join(root,'output/api-fer-01');
const hash=value=>crypto.createHash('sha256').update(JSON.stringify(value)).digest('hex');
const civil=value=>/^\d{4}-\d{2}-\d{2}$/.test(value)&&Number.isFinite(Date.parse(value+'T12:00:00Z'))&&new Date(value+'T12:00:00Z').toISOString().slice(0,10)===value;
const category=type=>type==='puente'?'dia-no-laborable-turistico':['inamovible','trasladable'].includes(type)?'feriado-nacional':'categoria-desconocida';
function normalize(raw,year){
 if(!Array.isArray(raw)||raw.length<10||raw.length>100)throw Error('Conjunto vacío, incompleto o excesivo; se conserva el anterior');
 const result=raw.map(row=>{
  if(!row||typeof row.fecha!=='string'||!civil(row.fecha)||!row.fecha.startsWith(year+'-')||typeof row.nombre!=='string'||!row.nombre.trim()||row.nombre.length>300||typeof row.tipo!=='string'||row.tipo.length>80)throw Error('Registro incompatible; se conserva el anterior');
  return {date:row.fecha,name:row.nombre.trim(),originalCategory:row.tipo,category:category(row.tipo)};
 }).sort((a,b)=>a.date.localeCompare(b.date)||a.name.localeCompare(b.name));
 if(new Set(result.map(row=>row.date+'|'+row.name)).size!==result.length)throw Error('Registros duplicados; se conserva el anterior');
 return result;
}
function differences(before,after){
 const pending=[],used=new Set();
 for(const old of before){
  let index=after.findIndex((row,i)=>!used.has(i)&&row.date===old.date&&row.name===old.name);
  if(index<0){const candidates=after.map((row,i)=>({row,i})).filter(({row,i})=>!used.has(i)&&row.date===old.date);if(candidates.length===1&&before.filter(row=>row.date===old.date).length===1)index=candidates[0].i;}
  if(index<0){pending.push({kind:'posible-retiro',before:old,after:null});continue;}
  used.add(index);if(hash(old)!==hash(after[index]))pending.push({kind:'modificado',before:old,after:after[index]});
 }
 after.forEach((row,i)=>{if(!used.has(i))pending.push({kind:'nuevo',before:null,after:row});});
 return pending.map(row=>({...row,id:hash(row)}));
}
function allowed(value){const url=new URL(value);if(url.protocol!=='https:'||url.hostname!=='api.argentinadatos.com'||url.username||url.password||!/^\/v1\/feriados\/20\d{2}$/.test(url.pathname)||url.search||url.hash)throw Error('Fuente no autorizada');return url.href;}
async function consult(year,{get=url=>download(url,128*1024,{check:allowed,timeout:12000}),now=new Date()}={}){
 const source=allowed('https://api.argentinadatos.com/v1/feriados/'+year),bytes=await get(source);
 const raw=JSON.parse(bytes.toString('utf8'));
 return {year,source,checkedAt:now.toISOString(),raw,records:normalize(raw,year)};
}
function update(previous,snapshot){
 const events=previous?.events||[],delta=previous?.snapshot?differences(previous.snapshot.records,snapshot.records):[];
 const known=new Set(events.map(row=>row.id));
 return {schemaVersion:1,snapshot,events:[...events,...delta.filter(row=>!known.has(row.id)).map(row=>({...row,detectedAt:snapshot.checkedAt,source:snapshot.source,status:'pendiente',territory:'Nacional según proveedor; aplicación a Chaco por verificar',provincialVerification:'pendiente'}))]};
}
function adcCopy(){
 const raw=fs.readFileSync(path.join(root,'assets/datos/calendario-escolar-2026.js'),'utf8');
 const data=JSON.parse(raw.slice(raw.indexOf('=')+1).trim().replace(/;$/,''));
 return {year:data.year,source:data.sourcePage,scope:'Copia parcial del catálogo escolar común; no representa todas las bases de ADC',events:data.events.filter(row=>row.level==='comun'&&row.category==='patria').map(row=>({date:row.start,end:row.end,name:row.label,source:row.source}))};
}
function atomic(file,value){
 if(fs.existsSync(file))fs.copyFileSync(file,file+'.bak');
 const temporary=file+'.'+crypto.randomUUID()+'.tmp';fs.writeFileSync(temporary,JSON.stringify(value,null,2)+'\n',{flag:'wx'});fs.renameSync(temporary,file);
}
async function run({get,now=new Date(),destination=directory}={}){
 fs.mkdirSync(destination,{recursive:true});
 const year=Number(new Intl.DateTimeFormat('en',{timeZone:'America/Argentina/Buenos_Aires',year:'numeric'}).format(now));
 const report={schemaVersion:1,checkedAt:now.toISOString(),mode:'experimental-local',years:[],adc:adcCopy()};
 for(const value of [year,year+1]){
  const file=path.join(destination,value+'.json');let previous=null;
  if(fs.existsSync(file)){
   previous=JSON.parse(fs.readFileSync(file,'utf8'));
   if(previous.schemaVersion!==1||previous.snapshot?.year!==value||!Array.isArray(previous.events))throw Error('Respaldo incompatible: recuperar copia antes de continuar');
   normalize(previous.snapshot.raw,value);
  }
  try{
   const snapshot=await consult(value,{get,now});
   if(previous&&snapshot.records.length<previous.snapshot.records.length*0.8)throw Error('Caída anómala de registros: respuesta en cuarentena, sin generar retiros');
   const state=update(previous,snapshot);atomic(file,state);
   report.years.push({year:value,ok:true,initial:!previous,...state});
  }catch(error){report.years.push({year:value,ok:false,error:error.message,snapshot:previous?.snapshot||null,events:previous?.events||[]});}
 }
 atomic(path.join(destination,'reporte.json'),report);return report;
}
const publicReport='https://profejose86.github.io/asistente-docente-chaco/assets/datos/feriados-experimental.json';
function validPrior(value){
 if(value?.schemaVersion!==1||!Array.isArray(value.years)||value.years.length>2||!Number.isFinite(Date.parse(value.checkedAt)))throw Error('Informe previo incompatible; no se reinicia el historial');
 for(const year of [...value.years,...(value.archivedYears||[])]){
  if(!Number.isInteger(year.year)||!Array.isArray(year.events)||year.events.length>500)throw Error('Historial incompatible');
  if(year.snapshot){
   const normalized=normalize(year.snapshot.raw,year.year);
   if(hash(normalized)!==hash(year.snapshot.records)||year.snapshot.source!==allowed('https://api.argentinadatos.com/v1/feriados/'+year.year))throw Error('Referencia previa inconsistente');
  }
  if(year.events.some(event=>!['nuevo','modificado','posible-retiro'].includes(event.kind)||event.id!==hash({kind:event.kind,before:event.before,after:event.after})))throw Error('Novedad previa inconsistente');
 }
 return value;
}
async function publishedPrevious(){
 const bytes=await download(publicReport,2*1024*1024,{timeout:12000,check:value=>{if(value!==publicReport)throw Error('Informe público fuera de ruta');return value;}});
 const value=JSON.parse(bytes.toString('utf8'));
 if(value.schemaVersion===1&&value.available===false)return null;
 return validPrior(value);
}
async function online({previous=null,get,now=new Date()}={}){
 if(previous)validPrior(previous);
 const argentinaDate=date=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Argentina/Buenos_Aires'}).format(new Date(date));
 const today=argentinaDate(now),year=Number(today.slice(0,4));
 // Un control diario; los fallos pueden reintentarse después de tres horas.
 if(previous&&argentinaDate(previous.checkedAt)===today&&previous.years.some(row=>row.year===year)&&
   (previous.years.every(row=>row.ok)||now-Date.parse(previous.checkedAt)<3*3600000))return previous;
 const report={schemaVersion:1,available:true,mode:'public-review-only',checkedAt:now.toISOString(),schedule:'Consulta diaria desde las 07:00 de Argentina; GitHub puede demorar el inicio',years:[],archivedYears:[],adc:adcCopy()};
 const oldYears=[...(previous?.years||[]),...(previous?.archivedYears||[])];
 for(const value of [year,year+1]){
  const prior=oldYears.find(row=>row.year===value);
  try{
   const snapshot=await consult(value,{get,now});
   if(prior?.snapshot&&snapshot.records.length<prior.snapshot.records.length*0.8)throw Error('Respuesta en cuarentena por caída anómala de registros');
   const state=update(prior,snapshot);
   if(state.events.length>500)throw Error('Historial requiere archivo administrativo antes de continuar');
   report.years.push({year:value,ok:true,initial:!prior?.snapshot,...state});
  }catch(error){report.years.push({year:value,ok:false,error:error.message,snapshot:prior?.snapshot||null,events:prior?.events||[]});}
 }
 report.archivedYears=oldYears.filter(row=>![year,year+1].includes(row.year));
 if(report.archivedYears.length>5)throw Error('Historial requiere respaldo y archivo; no se elimina automáticamente');
 return report;
}
async function publishReport(){
 // Si no se puede recuperar el historial público, se detiene la publicación: nunca arrancar de cero silenciosamente.
 const result=await online({previous:await publishedPrevious()});
 const destination=path.join(root,'dist/assets/datos/feriados-experimental.json');
 fs.mkdirSync(path.dirname(destination),{recursive:true});atomic(destination,result);
 console.log(JSON.stringify({checkedAt:result.checkedAt,years:result.years.map(row=>({year:row.year,ok:row.ok,pending:row.events.length}))}));
 if(process.env.GITHUB_STEP_SUMMARY)fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,'\n## API-FER-01\nInforme público de revisión generado. No modifica el calendario ni guarda decisiones administrativas.\n');
 return result;
}
const escape=value=>String(value??'—').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function render(report){
 const rows=report.years.map(year=>`<section><h2>${year.year}</h2><p>${year.ok?(year.initial?'Primera referencia guardada. No se anuncian altas sin un conjunto previo.':'Comparación completada.'):'No se pudo consultar: '+escape(year.error)}</p><p>Última consulta válida: ${escape(year.snapshot?.checkedAt)} · ${year.snapshot?.records.length||0} registros</p><h3>Novedades de la API pendientes</h3>${year.events.length?year.events.map(event=>`<article><strong>${escape(event.kind)}</strong><p>Anterior: ${escape(JSON.stringify(event.before))}</p><p>Nuevo: ${escape(JSON.stringify(event.after))}</p><p>Detección: ${escape(event.detectedAt)} · ${escape(event.source)}</p><p>${escape(event.territory)} · Verificación provincial: pendiente</p></article>`).join(''):'<p>Sin novedades registradas.</p>'}<details><summary>Comparar con la copia escolar ADC</summary><p>${escape(report.adc.scope)}. Las diferencias de denominación no prueban un cambio legal; la ausencia tampoco implica eliminación.</p>${(year.snapshot?.records||[]).map(row=>{const matches=report.adc.year===year.year?report.adc.events.filter(event=>event.date<=row.date&&row.date<=event.end):[];return `<article><strong>${escape(row.date)} · ${escape(row.name)}</strong><p>API: ${escape(row.originalCategory)} → ${escape(row.category)}</p><p>ADC: ${report.adc.year!==year.year?'Sin copia de este año':matches.length?matches.map(event=>escape(event.name)).join(' / '):'Sin coincidencia en esta copia parcial'}</p></article>`;}).join('')}</details></section>`).join('');
 return `<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>ADC · API-FER-01 experimental</title><style>:root{color-scheme:light dark;font-family:system-ui;background:light-dark(#eef3fa,#0a1525);color:light-dark(#142c4d,#e2ecfa)}body{max-width:1050px;margin:32px auto;padding:0 20px}h1{font-size:1.8rem}section,article,aside{border:1px solid light-dark(#cad7e8,#405675);border-radius:16px;padding:18px;margin:16px 0;background:light-dark(#fff,#13243a)}aside{border-left:5px solid #dc7223}article p{overflow-wrap:anywhere}summary{cursor:pointer;padding:12px;font-weight:700}a{color:light-dark(#2459a9,#99c1ff)}.kicker{color:light-dark(#28549b,#9ac2ff);font-weight:700}</style><p class="kicker">ADC · LABORATORIO LOCAL · API-FER-01</p><h1>Revisión de feriados nacionales</h1><aside>Modo candado: lectura experimental. No modifica el calendario, no publica y no registra aprobaciones. No es un panel administrativo autenticado. Disponible sólo en este equipo.</aside><p>Consulta: ${escape(report.checkedAt)} · Fuente: <a href="https://argentinadatos.com">ArgentinaDatos</a></p>${rows}<p>Para actualizar, ejecutar nuevamente la consulta local. Los cambios de fecha sin identificación inequívoca se muestran como posible retiro y alta para revisión.</p></html>`;
}
function createServer(report){return http.createServer((req,res)=>{
 if(req.headers.host!=='127.0.0.1:8941'){res.writeHead(403).end();return;}
 if(req.method!=='GET'||req.url!=='/'){res.writeHead(404).end();return;}
 res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'",'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'});res.end(render(report));
 });}
if(require.main===module)(async()=>{
 if(process.argv.includes('--publish-report')){await publishReport();}
 else if(process.argv.includes('--serve')){
  const report=JSON.parse(fs.readFileSync(path.join(directory,'reporte.json'),'utf8'));
  createServer(report).listen(8941,'127.0.0.1',()=>console.log('ADC API-FER-01: http://127.0.0.1:8941/'));
 }else{const report=await run();console.log(JSON.stringify(report.years.map(row=>({year:row.year,ok:row.ok,error:row.error,records:row.snapshot?.records.length,pending:row.events.length}))));if(report.years.some(row=>!row.ok))process.exitCode=1;}
})().catch(error=>{console.error(error.message);process.exitCode=1;});
module.exports={normalize,differences,allowed,consult,update,run,render,createServer,online,validPrior,publishedPrevious,publishReport};
