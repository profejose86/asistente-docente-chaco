// Revisa fuentes públicas. Nunca interpreta automáticamente cambios normativos ni modifica la agenda aprobada.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),host='dirdocumentacion.educacion.chaco.gob.ar';
const describeError=error=>[error.message,error.cause?.code||error.code,error.cause?.message].filter(Boolean).join(' · ');
const canonical=value=>{const url=new URL(value);if(url.protocol!=='https:'||url.hostname!==host||url.username||url.password)throw Error('Fuente fuera del dominio oficial');url.hash='';return url.href;};
function readData(){const source=fs.readFileSync(path.join(root,'assets/datos/calendario-escolar-2026.js'),'utf8');return JSON.parse(source.slice(source.indexOf('=')+1).trim().replace(/;$/,''));}
function discover(html,base){
 const urls=new Set();
 for(const match of html.matchAll(/\bhref\s*=\s*["']([^"']+)["']/gi)){
  try{const url=new URL(match[1].replace(/&amp;/g,'&'),base);if(/\.pdf$/i.test(url.pathname))urls.add(canonical(url.href));}catch{}
 }
 return [...urls].sort();
}
function parseCurl(raw,limit){
 let offset=0;
 for(let n=0;n<5;n++){
  const end=raw.indexOf(Buffer.from('\r\n\r\n'),offset);if(end<0||end-offset>65536)throw Error('Cabecera HTTPS incompleta');
  const header=raw.subarray(offset,end).toString('utf8'),status=Number(header.match(/^HTTP\/[\d.]+\s+(\d+)/i)?.[1]);
  if(!status)throw Error('Respuesta HTTPS incompatible');offset=end+4;
  if(status<200||/connection established/i.test(header.split('\r\n')[0]))continue;
  const bytes=raw.subarray(offset);if(bytes.length>limit)throw Error('Documento demasiado grande');
  return {status,location:header.match(/^location:\s*(.+)$/im)?.[1].trim(),bytes};
 }throw Error('Demasiadas cabeceras HTTPS');
}
async function systemRequest(target,limit,timeout){
 // Sin --location: cada salto se valida antes de consultarlo. TLS nunca se desactiva.
 const execFile=require('node:util').promisify(require('node:child_process').execFile);
 const {stdout}=await execFile(process.platform==='win32'?'curl.exe':'curl',['--fail','--silent','--show-error','--proto','=https','--max-time',String(timeout/1000),'--max-filesize',String(limit),'--dump-header','-',target],{encoding:'buffer',maxBuffer:limit+65536,timeout:timeout+2000});
 return parseCurl(stdout,limit);
}
async function download(url,limit,{check=canonical,timeout=45000,fetcher=global.fetch,fallback=systemRequest}={}){
 let target=check(url);
 for(let redirect=0;redirect<5;redirect++){
  target=check(target);let result;
  try{
   const response=await fetcher(target,{redirect:'manual',signal:AbortSignal.timeout(timeout),headers:{'User-Agent':'ADC-Fuentes/1.0'}});
   const location=response.headers.get('location');
   if([301,302,303,307,308].includes(response.status)){await response.body?.cancel();result={status:response.status,location};}
   else{
    if(!response.ok)throw Error('HTTP '+response.status);
    if(Number(response.headers.get('content-length'))>limit)throw Error('Documento demasiado grande');
    const chunks=[];let size=0;for await(const chunk of response.body){size+=chunk.length;if(size>limit)throw Error('Documento demasiado grande');chunks.push(chunk);}
    result={status:response.status,bytes:Buffer.concat(chunks)};
   }
  }catch(error){try{result=await fallback(target,limit,timeout);}catch(failure){throw Error(describeError(error)+'; sistema: '+failure.message);}}
  if([301,302,303,307,308].includes(result.status)){if(!result.location)throw Error('Redirección sin destino');target=check(new URL(result.location,target).href);continue;}
  if(result.status<200||result.status>=300)throw Error('HTTP '+result.status);
  if(!result.bytes||result.bytes.length>limit)throw Error('Documento demasiado grande o incompleto');return result.bytes;
 }throw Error('Demasiadas redirecciones');
}
async function review({data=readData(),index=JSON.parse(fs.readFileSync(path.join(root,'assets/datos/calendario-fuentes-2026.json'),'utf8').replace(/^\uFEFF/,'')),get=download,now=new Date()}={}){
 const report={schemaVersion:1,year:2026,checkedAt:now.toISOString(),schedule:'Todos los días a las 07:00 · Argentina',reviewedDataAt:data.reviewedAt,status:'ok',changed:[],added:[],removed:[],errors:[],checkedSources:0};
 try{
  const html=(await get(data.sourcePage,2*1024*1024)).toString('utf8'),actual=discover(html,data.sourcePage),known=index.knownPdfUrls.map(canonical);
  if(!actual.length)throw Error('No se encontraron PDF en el índice oficial');
  report.added=actual.filter(url=>!known.includes(url));report.removed=known.filter(url=>!actual.includes(url));
 }catch(error){report.errors.push({url:data.sourcePage,message:describeError(error)});}
 // Limita la concurrencia y revisa todos los documentos incorporados, incluso si falla el índice.
 for(let offset=0;offset<data.sources.length;offset+=3){
  await Promise.all(data.sources.slice(offset,offset+3).map(async source=>{
   try{const bytes=await get(source.url,40*1024*1024);if(!bytes.subarray(0,1024).includes(Buffer.from('%PDF-')))throw Error('La respuesta no es un PDF');
    const hash=crypto.createHash('sha256').update(bytes).digest('hex');report.checkedSources++;
    if(hash!==source.sha256)report.changed.push({url:source.url,expected:source.sha256,observed:hash});
   }catch(error){report.errors.push({url:source.url,message:describeError(error)});}
  }));
 }
 report.status=report.errors.length?'unavailable':report.changed.length||report.added.length||report.removed.length?'review-required':'ok';
 return report;
}
if(require.main===module){
 const output=process.argv[2];
 if(output!=='--publish-report'){console.error('Uso: node tools/revisar-calendario.cjs --publish-report');process.exitCode=1;}
 else review().then(report=>{
  const destination=path.join(root,'dist/assets/datos/calendario-revision-2026.json');
  if(!fs.existsSync(path.dirname(destination)))throw Error('Prepará primero el artefacto de publicación');
  fs.writeFileSync(destination,JSON.stringify(report,null,2)+'\n');
  const summary=`## Revisión del calendario escolar 2026\n\nEstado: ${report.status}. Documentos comprobados: ${report.checkedSources}. Cambiados: ${report.changed.length}. Nuevos: ${report.added.length}. Retirados: ${report.removed.length}. Errores: ${report.errors.length}.\n\nSe conserva la agenda comprobada del ${report.reviewedDataAt}. Los cambios requieren revisar las fuentes antes de incorporar fechas nuevas.\n`;
  if(process.env.GITHUB_STEP_SUMMARY)fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,summary);
  if(report.status!=='ok')console.log('::warning::La revisión del calendario requiere atención; se conserva la agenda comprobada.');
  console.log(JSON.stringify({status:report.status,checkedAt:report.checkedAt,checkedSources:report.checkedSources,changed:report.changed.length,added:report.added.length,removed:report.removed.length,errors:report.errors.length}));
 }).catch(error=>{console.error(error.message);process.exitCode=1;});
}
module.exports={review,discover,canonical,download,parseCurl};
