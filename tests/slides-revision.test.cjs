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

test('Asuetos 24/31: alcance administrativo, año único y selección conservada',()=>{
 const layout=contract.validate(JSON.parse(fs.readFileSync('assets/datos/ajustes-pagina.json','utf8'))),rows=catalogue(new Date('2026-12-15T12:00:00Z'),layout);
 const events=rows.filter(row=>row.card==='holiday'&&row.item.source.includes('datachaco.com/655900'));
 assert.deepEqual(events.map(row=>row.item.start),['2026-12-24','2026-12-31']);
 const selected=JSON.parse(layout.pages.pagina.operations.filter(op=>op.kind==='homeSlides'&&op.card==='holiday').at(-1).selection);
 for(const row of events){assert.ok(selected.includes(row.id));assert.match(row.item.scope,/Administración Pública/);assert.match(row.item.detail,/pendiente de cotejo/);assert.equal(model.official(row.item.source),false);}
 assert.equal(catalogue(new Date('2027-12-15T12:00:00Z')).some(row=>row.item.source.includes('datachaco.com/655900')),false);
});

test('Descubrimiento: usa el dominio oficial alternativo al fallar el principal',async()=>{
 const f=fixture(),alternate='https://www.chaco.gov.ar/noticia-asueto-2026-12-15';
 const result=await review({items:rows,layout:contract.empty(),now,get:async target=>{
  if(target.startsWith('https://chaco.gob.ar/noticias'))throw Error('Portal principal no disponible');
  if(target.startsWith('https://www.chaco.gov.ar/noticias'))return '<main>Noticias oficiales provinciales para informar a trabajadores y ciudadanos sobre las novedades administrativas.<a href="'+alternate+'">Asueto administrativo informado</a></main>';
  if(target.endsWith('.json'))return JSON.stringify({description:'Calendario oficial de feriados nacionales para todos los ciudadanos de la República Argentina',holidays:[]});
  return f.get(target);
 }});
 assert.equal(result.discovery.holiday.ok,true);assert.ok(result.discovery.holiday.fallbacks.every(row=>row.ok));assert.ok(result.discovery.holiday.candidates.some(row=>row.url===alternate));
 assert.equal(model.official('https://www.chaco.gov.ar.evil.test/'),false);
});

test('Nuevos slides editoriales conservan fecha, vigencia y alcance al cargar el proyecto',()=>{
 const layout=contract.empty(),custom='slide-1111111122222222',edit={headline:'Novedad',typeLine:'Asueto administrativo',detail:'Revisión pendiente',source:url,sourceLabel:'Comunicado oficial',start:'2026-12-20',end:'2026-12-20',scope:'Administración Pública Provincial'};
 layout.pages.pagina.targets['project:#adcInicio']={tag:'section',id:'adcInicio'};layout.pages.pagina.operations.push({kind:'homeSlides',target:'project:#adcInicio',card:'holiday',selection:JSON.stringify([custom]),edits:JSON.stringify({[custom]:edit})});
 contract.validate(layout);const row=catalogue(now,layout).find(row=>row.id===custom);assert.equal(row.item.start,edit.start);assert.equal(row.item.scope,edit.scope);
 assert.equal(catalogue(new Date('2026-12-21T12:00:00Z'),layout).some(row=>row.id===custom),false);
 for(const invalid of [{...edit,start:'2026-02-30'},{...edit,end:'2026-12-19'}])assert.throws(()=>contract.slideEdits(JSON.stringify({[custom]:invalid})));
});
