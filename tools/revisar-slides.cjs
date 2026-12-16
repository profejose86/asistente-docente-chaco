// Consulta fuentes públicas; nunca sustituye datos ni interpreta una norma como aprobada.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const model=require('../assets/js/servicios/revision-slides.js');
const {download}=require('./revisar-calendario.cjs');
const root=path.resolve(__dirname,'..');
let snapshotFn=null;
const SITE='https://profejose86.github.io/asistente-docente-chaco/assets/datos/slides-revision.json';
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function text(html){return String(html).replace(/<(script|style|nav|header|footer)\b[^>]*>[\s\S]*?<\/\1>/gi,' ').replace(/<[^>]+>/g,' ').replace(/&#(\d+);/g,(_,n)=>String.fromCodePoint(Math.min(Number(n),0x10ffff))).replace(/&(?:nbsp|amp|quot|lt|gt);/g,s=>({'&nbsp;':' ','&amp;':'&','&quot;':'"','&lt;':'<','&gt;':'>'}[s])).replace(/\s+/g,' ').trim();}
function links(html,base){const found=new Map();for(const m of String(html).matchAll(/<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)){try{const u=new URL(m[1].replace(/&amp;/g,'&'),base);u.hash='';if(model.official(u.href)&&/noticia|novedad|comunicado|cronograma|pago|haberes|aguinaldo|refrigerio|resoluci|decreto|\.pdf|boletin|feriado|asueto/i.test(u.pathname))found.set(u.href,{url:u.href,title:text(m[2]).slice(0,300)});}catch{}}return [...found.values()];}
function facts(content){const result=[];const regex=/\b\d{1,2}\s+de\s+(?:enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre)(?:\s+de\s+\d{4})?|\$\s*[\d.,]+|\b\d{1,2}[:.]\d{2}\s*(?:h|horas)|\b(?:posterg\w*|cancel\w*|adelant\w*|suspend\w*|rectific\w*|reprogram\w*|deja\w* sin efecto)\b/gi;for(const m of content.matchAll(regex)){result.push({value:m[0],context:content.slice(Math.max(0,m.index-140),m.index+m[0].length+200)});if(result.length===30)break;}return result;}
async function getPublic(url){
 if(!model.official(url))throw Error('Fuente no autorizada');let last;
 for(let attempt=0;attempt<2;attempt++)try{
  const bytes=await download(url,2*1024*1024,{timeout:12000,check:value=>{if(!model.official(value))throw Error('Redirección fuera de fuentes oficiales');return new URL(value).href;}});return bytes.toString('utf8');
 }catch(error){last=error;}throw last;
}
function catalogue(now=new Date(),layout=null){
 const context={window:null,document:{addEventListener(){}},URL,TextEncoder,Intl,Event,dispatchEvent(){}};context.window=context;vm.createContext(context);
 for(const file of ['assets/datos/calendario-escolar-2026.js','assets/js/editor/ajustes-proyecto-datos.js','assets/js/servicios/revision-slides.js','assets/js/interfaz/inicio-dia.js'])vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),context);
 for(const op of layout?.pages?.pagina?.operations||[])if(op.kind==='homeSlides')context.adcInicioDay.setSlideSelection(op.card,JSON.parse(op.selection),JSON.parse(op.edits||'{}'),JSON.parse(op.reviews||'{}'));
 snapshotFn=context.adcInicioDay.verificationSnapshot;
 return JSON.parse(JSON.stringify(context.adcInicioDay.verificationItems(now)));
}
async function review({items=null,layout=JSON.parse(fs.readFileSync(path.join(root,'assets/datos/ajustes-pagina.json'),'utf8')),calendar=null,calendarData=null,previous=null,get=getPublic,now=new Date()}={}){
 if(!items)items=catalogue(now,layout);
 const report={schemaVersion:1,checkedAt:now.toISOString(),schedule:'Todos los días a las 07:00, 12:00 y 18:00 · Argentina',sources:{},records:[],discovery:{},history:[],errors:[]};
 const settings={holiday:{edits:{},reviews:{}},pay:{edits:{},reviews:{}}};
 for(const op of layout?.pages?.pagina?.operations||[])if(op.kind==='homeSlides'&&settings[op.card])settings[op.card]={edits:JSON.parse(op.edits||'{}'),reviews:JSON.parse(op.reviews||'{}')};
 const seen=new Set();items=items.map(row=>{seen.add(row.id);return {...row,item:{...row.item,...settings[row.card].edits[row.id],editorialSlideId:row.id,reviewCard:row.card}};});
 for(const card of ['holiday','pay'])for(const [id,edit] of Object.entries(settings[card].edits))if(!seen.has(id))items.push({id,card,item:{...edit,editorialSlideId:id,reviewCard:card},incomplete:true});
 const cache=new Map();let requests=0;
 async function source(url){
  if(cache.has(url))return cache.get(url);
  const task=(async()=>{
   const prior=previous?.sources?.[url];
   try{
    if(!model.official(url))throw Error('La fuente no pertenece al listado oficial autorizado');
    let content,hash,excerpt,format='html';
    if(/\.pdf(?:\?|$)/i.test(url)){
     const canonical=value=>{try{return new URL(value).href;}catch{return '';}};
     const known=calendarData?.sources?.find(row=>canonical(row.url)===canonical(url)),changed=calendar?.changed?.find(row=>canonical(row.url)===canonical(url));
     if(!known||!calendar?.checkedAt||Math.abs(now.getTime()-Date.parse(calendar.checkedAt))>3*3600000||calendar.errors?.some(e=>canonical(e.url)===canonical(url)))throw Error('El PDF no pudo comprobarse en la revisión vigente del calendario');
     hash=changed?.observed||known.sha256;format='pdf';excerpt='Documento PDF oficial. Abrí la fuente para cotejar las fechas, alcance y condiciones; el hash sólo acredita la versión del documento.';content='';
    }else{
     if(++requests>40)throw Error('Límite de consultas alcanzado; revisar cobertura');
     const html=await get(url);if(html.length<80||/captcha|access denied|just a moment/i.test(html.slice(0,1200)))throw Error('La fuente no devolvió contenido verificable');
     content=text(html.match(/<article\b[^>]*>([\s\S]*?)<\/article>/i)?.[1]||html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1]||html);
     if(content.length<50)throw Error('Contenido insuficiente para revisar');
     if(/\.json(?:\?|$)/i.test(url)){JSON.parse(html);format='json';}
     hash=await model.hash(content);excerpt=content.slice(0,9000);
     report.sources[url]={ok:true,hash,excerpt,format,facts:facts(content),links:links(html,url),checkedAt:report.checkedAt,lastSuccessfulAt:report.checkedAt};return report.sources[url];
    }
    return report.sources[url]={ok:true,hash,excerpt,format,facts:[],links:[],checkedAt:report.checkedAt,lastSuccessfulAt:report.checkedAt};
   }catch(error){report.errors.push({url,message:error.message});return report.sources[url]={ok:false,error:error.message,lastSuccessfulAt:prior?.lastSuccessfulAt||null,hash:prior?.hash||null};}
  })();cache.set(url,task);return task;
 }
 const news=Array.from({length:5},(_,n)=>'https://chaco.gob.ar/noticias'+(n?'?page='+(n+1):''));
 const year=now.getUTCFullYear(),feeds={
  holiday:[`https://www.argentina.gob.ar/sites/default/files/holidays-${year}-es.json`,`https://dirdocumentacion.educacion.chaco.gob.ar/calendario_escolar_${year}/`,...news],
  pay:[...news,'https://www.nbch.com.ar/']
 };
 // Concurrencia acotada; se consultan todas las fichas, seleccionadas u ocultas.
 for(const card of ['holiday','pay']){
  const checked=await Promise.all(feeds[card].map(source)),fallbacks=[];
  await Promise.all(checked.map(async(row,i)=>{
   if(row.ok||!feeds[card][i].startsWith('https://chaco.gob.ar/noticias'))return;
   const alternate=feeds[card][i].replace('https://chaco.gob.ar/','https://www.chaco.gov.ar/'),replacement=await source(alternate);
   fallbacks.push({requested:feeds[card][i],used:alternate,ok:replacement.ok});if(replacement.ok)checked[i]=replacement;
  }));
  const candidates=checked.flatMap(row=>row.links||[]).filter(row=>new RegExp(card==='pay'?'cobro|pago|refuerzo|aguinaldo|refrigerio|haberes|salario':'feriado|asueto|suspension|calendario|resoluci|rectific','i').test(norm(row.title+' '+row.url)));
  const unique=[...new Map(candidates.map(row=>[row.url,row])).values()].filter(row=>{const date=row.url.match(/(20\d{2}-\d{2}-\d{2})/)?.[1];return !date||Date.parse(date+'T12:00:00Z')>=now.getTime()-60*86400000;}).slice(0,12);
  const complete=checked.every((row,i)=>row.ok&&(!feeds[card][i].includes('/noticias')||row.links.some(link=>new URL(link.url).pathname.startsWith('/noticia-'))));
  report.discovery[card]={ok:complete,feeds:feeds[card],fallbacks,candidates:unique};
  for(let i=0;i<unique.length;i+=3)await Promise.all(unique.slice(i,i+3).map(async candidate=>{const result=await source(candidate.url);candidate.hash=result.hash;candidate.available=result.ok;}));
  if(unique.some(row=>!row.available))report.discovery[card].ok=false;
 }
 for(let i=0;i<items.length;i+=3)await Promise.all(items.slice(i,i+3).map(async row=>{
  if(!snapshotFn)catalogue(now);
  const s=await source(row.item.source),claims=JSON.parse(JSON.stringify(snapshotFn(row.card,row.item))),claimsHash=await model.hash(claims),approval=settings[row.card].reviews[row.id];
  const alerts=(report.discovery[row.card].candidates||[]).filter(c=>c.available).map(c=>({url:c.url,title:c.title,hash:c.hash}));
  if(row.card==='holiday'&&calendar&&(calendar.added?.length||calendar.changed?.length||calendar.removed?.length))alerts.push({url:calendarData?.sourcePage||'',title:'Se detectaron cambios en el calendario oficial',hash:await model.hash([calendar.added,calendar.changed,calendar.removed])});
  const record={id:row.id,card:row.card,claims,claimsHash,alerts,alertsHash:await model.hash(alerts.map(a=>[a.url,a.hash]).sort()),incomplete:!!row.incomplete,fields:Object.entries(claims).map(([key,value])=>({key,label:model.labels[key],value,status:'pending'}))};
  const state=model.state({report:{...report,records:[record]},item:row.item,approval,claimsHash,now:now.getTime()});
  Object.assign(record,state);if(row.incomplete){record.status='unconfirmed';record.message='No hay contexto público suficiente para corroborar este slide';}
  for(const field of record.fields)field.status=record.status==='verified'?'verified':'pending';
  record.lastVerifiedAt=record.status==='verified'?report.checkedAt:previous?.records?.find(old=>old.id===row.id&&old.claimsHash===claimsHash)?.lastVerifiedAt||null;
  report.records.push(record);
 }));
 const delta=report.records.filter(row=>{const old=previous?.records?.find(o=>o.id===row.id);return !old||old.status!==row.status||old.claimsHash!==row.claimsHash||previous?.sources?.[row.claims.source]?.hash!==report.sources[row.claims.source]?.hash;}).map(row=>({id:row.id,status:row.status,claims:row.claims,sourceHash:report.sources[row.claims.source]?.hash||null}));
 report.history=[...(previous?.history||[]),...(delta.length?[{at:report.checkedAt,changes:delta}]:[])].slice(-30);
 return report;
}
async function previousReport(){try{const response=await fetch(SITE,{signal:AbortSignal.timeout(12000)});if(!response.ok)return null;const raw=await response.text();if(raw.length>6e6)return null;const data=JSON.parse(raw);return data.schemaVersion===1?data:null;}catch{return null;}}
if(require.main===module)(async()=>{
 const destination=path.join(root,'dist/assets/datos/slides-revision.json');if(!fs.existsSync(path.dirname(destination)))throw Error('Prepará primero el artefacto de publicación');
 let calendar=null;try{calendar=JSON.parse(fs.readFileSync(path.join(root,'dist/assets/datos/calendario-revision-2026.json'),'utf8'));}catch{}
 const calendarData=JSON.parse(fs.readFileSync(path.join(root,'assets/datos/calendario-escolar-2026.js'),'utf8').split('window.adcSchoolCalendar2026=')[1].trim().replace(/;$/,''));
 const result=await review({calendar,calendarData,previous:await previousReport()});fs.writeFileSync(destination,JSON.stringify(result,null,2)+'\n');
 console.log(JSON.stringify({checkedAt:result.checkedAt,records:result.records.length,errors:result.errors.length}));
 if(process.env.GITHUB_STEP_SUMMARY)fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,`\n## Revisión de slides\n${result.records.length} fichas consultadas. ${result.errors.length} errores de fuentes. Los datos no corroborados no se anuncian como verificados.\n`);
})().catch(error=>{console.error(error.message);process.exitCode=1;});
module.exports={review,links,text,facts,catalogue,getPublic};
