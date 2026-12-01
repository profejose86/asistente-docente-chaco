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
async function download(url,limit){
 const target=canonical(url);
 let response;
 try{response=await fetch(target,{signal:AbortSignal.timeout(45000),headers:{'User-Agent':'ADC-Calendario/1.0 (revision de fuentes publicas)'}});}
 catch(error){
  // curl usa el almacén de certificados del sistema y conserva la verificación HTTPS.
  const execFile=require('node:util').promisify(require('node:child_process').execFile);
  try{
   const {stdout}=await execFile(process.platform==='win32'?'curl.exe':'curl',['--fail','--silent','--show-error','--location','--proto','=https','--proto-redir','=https','--max-time','45','--max-filesize',String(limit),'--write-out','\n%{url_effective}',target],{encoding:'buffer',maxBuffer:limit+4096,timeout:50000});
   const split=stdout.lastIndexOf(10);if(split<0)throw Error('Respuesta incompleta de curl');canonical(stdout.subarray(split+1).toString('utf8'));
   const bytes=stdout.subarray(0,split);if(bytes.length>limit)throw Error('Documento demasiado grande');return bytes;
  }catch(fallback){throw Error(describeError(error)+'; curl: '+fallback.message);}
 }
 if(!response.ok)throw Error('HTTP '+response.status);
 canonical(response.url);
 if(Number(response.headers.get('content-length'))>limit)throw Error('Documento demasiado grande');
 const chunks=[];let size=0;
 for await(const chunk of response.body){size+=chunk.length;if(size>limit)throw Error('Documento demasiado grande');chunks.push(chunk);}
 return Buffer.concat(chunks);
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
module.exports={review,discover,canonical};
