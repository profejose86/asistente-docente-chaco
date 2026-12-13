const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const {review,links,facts,getPublic,catalogue}=require('../tools/revisar-slides.cjs'),model=require('../assets/js/servicios/revision-slides.js'),contract=require('../assets/js/editor/ajustes-proyecto-datos.js');
const id='slide-0123456789abcdef',url='https://chaco.gob.ar/noticia-cronograma-2026-12-12',next='https://chaco.gob.ar/noticia-postergacion-2026-12-13',now=new Date('2026-12-13T10:00:00Z');
const item={headline:'18 de diciembre · $100.000',typeLine:'Haberes de docentes activos',detail:'Desde las 21:00 horas',source:url,start:'2026-12-18',end:'2026-12-18'};
const rows=[{id,card:'pay',item}];
function fixture(){let changed=false,offline=false,novel=false;return {get changed(){return changed},set changed(v){changed=v},set offline(v){offline=v},set novel(v){novel=v},async get(target){if(offline&&target===url)throw Error('Falla simulada');if(target===url)return '<article>Comunicado oficial: se acreditan haberes de docentes activos el '+(changed?'22':'18')+' de diciembre de 2026 por $100.000 desde las 21:00 horas. Fuente para revisión integral de destinatarios y condiciones.</article>';if(target===next)return '<article>Se posterga el pago hasta el 22 de diciembre de 2026. Afecta a los docentes activos del cronograma informado anteriormente.</article>';return '<main>Portal oficial: comunicados y novedades de la administración provincial para todos los ciudadanos y trabajadores.<a href="/noticia-general-2026-12-12">Comunicado general</a>'+(novel?'<a href="'+next+'">Postergación del pago</a>':'')+'</main>';}};}
async function initial(f=fixture()){return review({items:rows,layout:contract.empty(),get:f.get,now});}
function approvalLayout(report){const layout=contract.empty();layout.pages.pagina.targets['project:#adcInicio']={tag:'section',id:'adcInicio'};layout.pages.pagina.operations.push({kind:'homeSlides',target:'project:#adcInicio',card:'pay',selection:'[]',reviews:JSON.stringify({[id]:{sourceHash:report.sources[url].hash,claimsHash:report.records[0].claimsHash,alertsHash:report.records[0].alertsHash,at:now.toISOString(),decision:'accepted'}})});return contract.validate(layout);}

test('Revisión: consultar una página no confirma los datos; una revisión explícita vincula todos los campos y mantiene ocultos',async()=>{
 const f=fixture(),first=await initial(f);assert.equal(first.records[0].status,'unconfirmed');assert.ok(first.records[0].fields.length>=8);assert.equal(first.records[0].lastVerifiedAt,null);
 const approved=await review({items:rows,layout:approvalLayout(first),get:f.get,now,previous:first});assert.equal(approved.records.length,1,'Revisa incluso la selección vacía');assert.equal(approved.records[0].status,'verified');assert.equal(approved.records[0].lastVerifiedAt,now.toISOString());assert.ok(approved.records[0].fields.every(field=>field.status==='verified'));
});
test('Revisión: cambio de texto, postergación nueva y edición manual invalidan la corroboración sin sobrescribir datos',async()=>{
 const f=fixture(),first=await initial(f),layout=approvalLayout(first);f.changed=true;
 const changed=await review({items:rows,layout,get:f.get,now,previous:first});assert.equal(changed.records[0].status,'changed');assert.equal(changed.records[0].claims.headline,item.headline);assert.ok(changed.sources[url].facts.some(fact=>fact.value.includes('22 de diciembre')));
 f.changed=false;f.novel=true;const newer=await review({items:rows,layout,get:f.get,now,previous:first});assert.equal(newer.records[0].status,'changed');assert.equal(newer.records[0].alerts[0].url,next);
 f.novel=false;layout.pages.pagina.operations[0].edits=JSON.stringify({[id]:{detail:'Hora editada sin cotejar'}});const manual=await review({items:rows,layout,get:f.get,now,previous:first});assert.equal(manual.records[0].status,'changed');
});
test('Revisión: fallas y antigüedad no actualizan la última comprobación exitosa',async()=>{
 const f=fixture(),first=await initial(f),layout=approvalLayout(first),good=await review({items:rows,layout,get:f.get,now});f.offline=true;
 const later=new Date(now.getTime()+86400000),bad=await review({items:rows,layout,get:f.get,now:later,previous:good});assert.equal(bad.records[0].status,'unavailable');assert.equal(bad.records[0].lastVerifiedAt,good.checkedAt);assert.equal(bad.sources[url].lastSuccessfulAt,good.checkedAt);assert.ok(bad.history.length>=1);
 assert.equal(model.state({report:good,item:{...item,reviewCard:'pay',editorialSlideId:id},now:later.getTime()+7*3600000}).status,'unavailable');
});
test('Fuentes: sólo oficiales, descubrimiento de noticias nuevas y extracción como propuesta, nunca aprobación',async()=>{
 assert.equal(model.official('https://chaco.gob.ar.evil.test/'),false);assert.equal(model.official('http://chaco.gob.ar/'),false);assert.equal(model.official('https://user:pass@chaco.gob.ar/'),false);
 let touched=false;const result=await review({items:[{id,card:'pay',item:{...item,source:'http://127.0.0.1/private'}}],layout:contract.empty(),now,get:async target=>{if(target.includes('127.0.0.1'))touched=true;return '<main>Contenido oficial suficientemente extenso para revisar el servicio y las consultas de fuentes institucionales.</main>';}});assert.equal(touched,false);assert.notEqual(result.records[0].status,'verified');
 assert.equal(links('<a href="/noticia-nueva">Pago</a><a href="https://evil.test/noticia">Pago</a>',url).length,1);assert.ok(facts('Se cancela el pago de $100.000 el 18 de diciembre a las 21:00 horas.').length>=3);
});
test('Fuentes: las redirecciones no pueden salir de la lista autorizada y los fallos se reintentan',async()=>{
 const original=global.fetch;let calls=0;try{global.fetch=async()=>{calls++;return {status:302,headers:new Headers({location:'http://127.0.0.1/private'})};};await assert.rejects(getPublic(url),/Redirección/);assert.equal(calls,2);}finally{global.fetch=original;}
});
test('Cobertura: catálogo público completo, programación de Argentina y aprobación validada',()=>{
 const items=catalogue(now);assert.ok(items.some(row=>row.card==='pay'));assert.ok(items.some(row=>row.card==='holiday'));assert.ok(items.length>10);
 const workflow=fs.readFileSync('.github/workflows/pages.yml','utf8');assert.match(workflow,/0 10,15,21 \* \* \*/);assert.match(workflow,/node tools\/revisar-slides.cjs/);
 assert.throws(()=>contract.slideReviews(JSON.stringify({[id]:{decision:'accepted',sourceHash:'fake'}})));
});
