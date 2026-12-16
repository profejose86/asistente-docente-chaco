// Modelo de revisión compartido por Inicio y la tarea de publicación.
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.adcSlideReview=api;})(typeof window==='object'?window:globalThis,()=>{
 const hosts=new Set(['chaco.gob.ar','www.chaco.gob.ar','chaco.gov.ar','www.chaco.gov.ar','dirdocumentacion.educacion.chaco.gob.ar','www.argentina.gob.ar','argentina.gob.ar','www.nbch.com.ar','nbch.com.ar']);
 const fields=['headline','typeLine','detail','source','sourceLabel','start','end','calendarDate','scope'];
 const labels={headline:'Encabezado / importe',typeLine:'Concepto y destinatarios',detail:'Detalle / horario / condiciones',source:'Fuente',sourceLabel:'Texto del enlace',start:'Fecha inicial',end:'Vigencia',calendarDate:'Fecha del calendario',scope:'Alcance'};
 function official(value){try{const u=new URL(value);return u.protocol==='https:'&&hosts.has(u.hostname)&&!u.username&&!u.password&&!u.port;}catch{return false;}}
 function specific(value){try{const u=new URL(value);return official(value)&&u.pathname.replace(/\/+$/,'').length>1&&!['/noticias','/prensa'].includes(u.pathname);}catch{return false;}}
 function snapshot(item){return Object.fromEntries(fields.map(key=>[key,String(item[key]??'')]));}
 async function hash(value){const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(typeof value==='string'?value:JSON.stringify(value)));return [...new Uint8Array(bytes)].map(n=>n.toString(16).padStart(2,'0')).join('');}
 const fresh=(report,now=Date.now())=>Boolean(report?.schemaVersion===1&&report.checkedAt&&Number.isFinite(Date.parse(report.checkedAt))&&now-Date.parse(report.checkedAt)>=-300000&&now-Date.parse(report.checkedAt)<30*3600000);
 function state({report,item,approval,claimsHash,now=Date.now()}){
  const source=report?.sources?.[item.source],record=report?.records?.find(row=>row.id===item.editorialSlideId);
  if(!fresh(report,now))return {status:'unavailable',message:'Verificación no disponible o vencida'};
  if(!official(item.source)||!specific(item.source))return {status:'unconfirmed',message:'Falta una fuente oficial específica'};
  if(!source?.ok)return {status:'unavailable',message:'No se pudo consultar la fuente'};
  if(!report.discovery?.[item.reviewCard]?.ok)return {status:'unavailable',message:'No se pudo completar la búsqueda de novedades'};
  if(!record||record.incomplete)return {status:'unconfirmed',message:'Slide sin contexto público suficiente para corroborar'};
  if(String(item.scope||'').startsWith('Localidad:')&&!report.discovery?.localities?.[item.scope]?.ok)return {status:'unconfirmed',message:'Falta corroborar las novedades municipales de esta localidad'};
  if(approval?.decision==='accepted'&&approval.sourceHash===source.hash&&approval.claimsHash===claimsHash){
   if(record.alertsHash&&approval.alertsHash!==record.alertsHash)return {status:'changed',message:'Hay novedades oficiales para revisar'};
   return {status:'verified',message:'Datos revisados · fuente sin cambios',lastVerifiedAt:report.checkedAt};
  }
  if(approval&&approval.sourceHash!==source.hash)return {status:'changed',message:'La fuente cambió: revisar datos'};
  if(approval?.claimsHash&&approval.claimsHash!==claimsHash)return {status:'changed',message:'Edición manual pendiente de corroborar'};
  return {status:'unconfirmed',message:'Datos pendientes de revisión'};
 }
 return Object.freeze({official,specific,snapshot,hash,fresh,state,fields,labels});
});
