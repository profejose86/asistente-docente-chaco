const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const A='11111111-1111-4111-8111-111111111111',B='22222222-2222-4222-8222-222222222222';
const TRA='adc_tra01_gestiones_v1',LONG='adc_tra01_largo_v1',SESSION='adc_tra01_session_v1';
class Storage{
 constructor(seed={}){for(const [key,value] of Object.entries(seed))this.setItem(key,value)}
 getItem(key){return Object.hasOwn(this,key)?this[key]:null}
 setItem(key,value){Object.defineProperty(this,key,{value:String(value),enumerable:true,writable:true,configurable:true})}
 removeItem(key){delete this[key]}
}
function device(seed={},id=A){
 const localStorage=new Storage(seed),sessionStorage=new Storage({'adc-account-context':id});
 const c={localStorage,sessionStorage,adcConfig:{authMode:'supabase'},TextEncoder,crypto:require('node:crypto').webcrypto,CustomEvent:class{constructor(type,{detail}){this.type=type;this.detail=detail}},dispatchEvent(){}};c.window=c;vm.createContext(c);
 for(const file of ['almacenamiento-usuario','sincronizacion-usuario'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../assets/js/servicios/'+file+'.js'),'utf8'),c);
 c.adcUserStorage.bind(id);return {store:c.adcUserStorage,sync:remote=>c.adcUserSync.create({store:c.adcUserStorage,remote}),localStorage};
}
function server(){
 const rows=new Map();let writes=0,offline=false;
 return {rows,get writes(){return writes},set offline(value){offline=value},async list(owner){if(offline)throw Error('Sin red');return structuredClone([...rows.values()].filter(row=>row.owner_id===owner))},
  async put(owner,key,raw,revision){if(offline)throw Error('Sin red');const previous=rows.get(owner+'/'+key);if((previous?.revision||0)!==revision)throw Object.assign(Error('ADC_SYNC_CONFLICT'),{code:'40001'});writes++;const row={owner_id:owner,record_key:key,schema_version:1,revision:revision+1,payload:{raw},deleted:raw===null};rows.set(owner+'/'+key,row);return structuredClone(row)}};
}
const management=id=>({id,reason:'Exámenes',institutionName:'Escuela Uno',steps:[{id:'nota',kind:'form',state:'En preparación',done:false}],activeStep:'nota-examen',documents:{notaExamen:{values:{observaciones:'Corrección '+id}}},updatedAt:'2026-12-10T10:00:00.000Z'});
function write(store,...items){store.setItem(TRA,JSON.stringify({version:1,activeId:items[0]?.id||null,items:Object.fromEntries(items.map(item=>[item.id,item]))}));}
const read=store=>JSON.parse(store.getItem(TRA));

test('Gestiones: autorización anterior no sube nuevas categorías; las claves experimentales, editor y tokens siguen locales',async()=>{
 const cloud=server(),d=device(),key=d.store.managementKey('tra01','uno');write(d.store,management('uno'));
 for(const key of ['adc-motor01-exp-draft-v1:dl01-mt2','adc-design-draft-v60'])d.store.setItem(key,'{"dato":"local"}');
 for(const key of ['adc-auth-github-token:uid','adc_theme'])d.localStorage.setItem(key,'local');
 d.store.metadataSet({consent:{version:1}});const sync=d.sync(cloud);await sync.prepare(A);assert.equal(cloud.writes,0);assert.equal(sync.statusFor([key]),'local');
 await sync.enable();assert.equal(sync.statusFor([key]),'saved');assert.ok(cloud.rows.has(A+'/'+key));
 assert.equal(d.store.syncable(TRA),false);assert.equal(d.store.syncable(LONG),false);assert.equal(d.store.syncable(SESSION),true);
 assert.equal([...cloud.rows.keys()].some(key=>/experimental|exp-draft|design|token|adc_theme/.test(key)),false);
});
test('Gestiones: segundo dispositivo recupera registro, último paso, nota, OL-01 y correcciones DJ-01',async()=>{
 const cloud=server(),d1=device(),record=management('uno');record.illnessSnapshot={fields:{desde:'2026-12-10',hasta:'2026-12-12'},reason:'Enfermedad o lesión común'};write(d1.store,record);
 d1.store.setItem(LONG,JSON.stringify({version:1,current:'largo',items:[{id:'largo',kind:'first',createdAt:'2026-12-10',tasks:{},posts:{},dl01:{desde:'2026-12-01'},documents:{note:{values:{director:'Nombre corregido'}}}}]}));
 d1.store.setItem(SESSION,JSON.stringify({version:1,source:'tra01',id:'uno',step:'ol01',open:true}));
 d1.store.setItem('adc-ol01-draft-tra01:uno','{"values":{"reason":"Motivo corregido"}}');d1.store.setItem('adc_dj01_casilleros_v1','{"values":{"celda":"Dato corregido"}}');
 const sync=d1.sync(cloud);await sync.prepare(A);await sync.enable();assert.equal(sync.state().status,'saved');
 const d2=device(),replica=d2.sync(cloud);const result=await replica.prepare(A);assert.equal(result.changed,true);
 assert.equal(JSON.stringify(read(d2.store).items.uno),JSON.stringify(record));assert.equal(JSON.parse(d2.store.getItem(SESSION)).step,'ol01');
 assert.equal(JSON.parse(d2.store.getItem(LONG)).items[0].documents.note.values.director,'Nombre corregido');
 assert.equal(JSON.parse(d2.store.getItem('adc-ol01-draft-tra01:uno')).values.reason,'Motivo corregido');assert.equal(JSON.parse(d2.store.getItem('adc_dj01_casilleros_v1')).values.celda,'Dato corregido');
 assert.equal(d2.store.metadata().consent,undefined);assert.equal(replica.statusFor([d2.store.managementKey('tra01','uno')]),'local');
});
test('Gestiones: editar registros distintos no reemplaza toda la lista; cambios remotos se revisan antes de hidratar una sesión activa',async()=>{
 const cloud=server(),d1=device();let d2=device();write(d1.store,management('a'),management('b'));const s1=d1.sync(cloud);
 await s1.prepare(A);await s1.enable();await d2.sync(cloud).prepare(A);
 // La aplicación recarga los modelos después de hidratar durante el ingreso.
 d2=device(d2.localStorage);const s2=d2.sync(cloud);await s2.prepare(A);await s2.enable();
 const one=read(d1.store),two=read(d2.store);one.items.a.documents.notaExamen.values.observaciones='Desde PC';two.items.b.documents.notaExamen.values.observaciones='Desde celular';
 write(d1.store,...Object.values(one.items));write(d2.store,...Object.values(two.items));await s1.run();await s2.run();
 const ka=d1.store.managementKey('tra01','a'),kb=d1.store.managementKey('tra01','b');
 assert.equal(JSON.parse(cloud.rows.get(A+'/'+ka).payload.raw).documents.notaExamen.values.observaciones,'Desde PC');assert.equal(JSON.parse(cloud.rows.get(A+'/'+kb).payload.raw).documents.notaExamen.values.observaciones,'Desde celular');
 assert.equal(read(d2.store).items.a.documents.notaExamen.values.observaciones,'Corrección a');assert.ok(s2.state().conflicts.some(item=>item.key===ka));assert.equal(s2.statusFor([kb]),'saved');
});
test('Gestiones: un conflicto del mismo registro requiere decisión y conserva el respaldo; nunca fuerza CAS',async()=>{
 const cloud=server(),d1=device();let d2=device();write(d1.store,management('a'));const s1=d1.sync(cloud);await s1.prepare(A);await s1.enable();await d2.sync(cloud).prepare(A);
 d2=device(d2.localStorage);const s2=d2.sync(cloud);await s2.prepare(A);await s2.enable();
 for(const [d,text] of [[d1,'PC'],[d2,'Celular']]){const record=read(d.store).items.a;record.period=text;write(d.store,record);}
 await s2.run();await s1.run();const key=d1.store.managementKey('tra01','a');assert.equal(s1.statusFor([key]),'conflict');assert.equal(read(d1.store).items.a.period,'PC');
 s1.resolve(key,'local');await s1.run();assert.equal(JSON.parse(cloud.rows.get(A+'/'+key).payload.raw).period,'PC');assert.equal(cloud.rows.get(A+'/'+key).revision,3);assert.ok(Object.keys(d1.localStorage).some(key=>key.includes(':backup:')));
});
test('Gestiones: sin red se mantiene el outbox; la eliminación llega como tombstone al otro dispositivo',async()=>{
 const cloud=server(),d1=device(),d2=device();write(d1.store,management('a'));const s1=d1.sync(cloud),s2=d2.sync(cloud);await s1.prepare(A);cloud.offline=true;await s1.enable();assert.equal(s1.state().status,'error');assert.equal(read(d1.store).items.a.id,'a');
 cloud.offline=false;await s1.run();await s2.prepare(A);write(d1.store);await s1.run();await s2.prepare(A);assert.deepEqual(Object.keys(read(d2.store).items),[]);assert.equal(cloud.rows.get(A+'/'+d1.store.managementKey('tra01','a')).deleted,true);
});
test('Gestiones: una proyección interrumpida por cuota no envía copias parciales; reintentar conserva todos los originales',async()=>{
 const cloud=server(),d=device();write(d.store,management('a'),management('b'));const original=d.store.getItem(TRA),set=d.localStorage.setItem;
 d.localStorage.setItem=function(key,value){if(key.endsWith(encodeURIComponent(d.store.managementKey('tra01','b'))))throw Error('Cuota simulada');return set.call(this,key,value)};
 const sync=d.sync(cloud);await sync.prepare(A);await sync.enable();assert.equal(sync.state().status,'error');assert.equal(cloud.writes,0);assert.equal(d.store.getItem(TRA),original);
 d.localStorage.setItem=set;await sync.run();assert.equal(sync.state().status,'saved');assert.equal(cloud.writes,2);assert.equal(d.store.getItem(TRA),original);
});
test('Gestiones: cuentas aisladas y datos de formato desconocido se conservan sin subir',async()=>{
 const cloud=server(),d=device();d.store.setItem(TRA,'{"version":9,"items":{}}');const sync=d.sync(cloud);await sync.prepare(A);await sync.enable();assert.equal(cloud.writes,0);assert.equal(d.store.getItem(TRA),'{"version":9,"items":{}}');
 d.store.bind(B);assert.equal(d.store.getItem(TRA),null);await sync.prepare(B);assert.equal(d.store.getItem(SESSION),null);
});
