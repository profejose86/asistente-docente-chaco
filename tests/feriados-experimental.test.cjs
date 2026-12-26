const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const api=require('../tools/feriados-experimental.cjs');
const raw=()=>Array.from({length:16},(_,i)=>({fecha:'2026-01-'+String(i+1).padStart(2,'0'),tipo:'inamovible',nombre:'Evento '+i}));
test('API-FER-01 valida fechas, año, duplicados, categorías y dominios',()=>{
 const data=raw();assert.equal(api.normalize(data,2026).length,16);
 for(const invalid of [[],[...data,data[0]],data.map((r,i)=>i?r:{...r,fecha:'2026-02-30'}),data.map(r=>({...r,fecha:r.fecha.replace('2026','2027')}))])assert.throws(()=>api.normalize(invalid,2026));
 assert.equal(api.normalize(data.map(r=>({...r,tipo:'puente'})),2026)[0].category,'dia-no-laborable-turistico');
 assert.equal(api.normalize(data.map(r=>({...r,tipo:'otro'})),2026)[0].category,'categoria-desconocida');
 for(const url of ['http://api.argentinadatos.com/v1/feriados/2026','https://evil.test/v1/feriados/2026','https://api.argentinadatos.com/v1/feriados/2026?token=a'])assert.throws(()=>api.allowed(url));
});
test('API-FER-01 primera referencia, cambios, orden independiente y deduplicación',()=>{
 const records=api.normalize(raw(),2026),snapshot={records,checkedAt:'2026-12-26T10:00:00Z',source:'API'};
 const first=api.update(null,snapshot);assert.equal(first.events.length,0);
 assert.equal(api.differences(records,[...records].reverse()).length,0);
 const edited=records.map((r,i)=>i?r:{...r,name:'Corregido',originalCategory:'puente',category:'dia-no-laborable-turistico'});
 const changed=api.update(first,{...snapshot,records:edited});assert.equal(changed.events[0].kind,'modificado');
 assert.equal(changed.events[0].status,'pendiente');
 assert.equal(api.update(changed,{...snapshot,records:edited}).events.length,1);
 const delta=api.differences(records,[...records.slice(1),{...records[0],date:'2026-02-01'}]);assert.deepEqual(delta.map(r=>r.kind),['posible-retiro','nuevo']);
});
test('API-FER-01 conserva último válido ante fallos y caída anómala; respaldo recuperable',async()=>{
 const destination=fs.mkdtempSync(path.join(os.tmpdir(),'adc-fer-'));
 try{
  const now=new Date('2026-12-26T10:00:00Z');
  const get=async url=>Buffer.from(JSON.stringify(raw().map(r=>({...r,fecha:r.fecha.replace('2026',url.slice(-4))}))));
  await api.run({destination,now,get});
  const file=path.join(destination,'2026.json'),before=fs.readFileSync(file,'utf8');
  const failed=await api.run({destination,now,get:async()=>{throw Error('HTTP 429');}});assert.equal(failed.years[0].ok,false);assert.equal(fs.readFileSync(file,'utf8'),before);
  await api.run({destination,now,get});assert.equal(fs.readFileSync(file+'.bak','utf8'),before);
  const quarantined=await api.run({destination,now,get:async url=>Buffer.from(JSON.stringify(JSON.parse((await get(url)).toString()).slice(0,10)))});
  assert.equal(quarantined.years[0].ok,false);assert.match(quarantined.years[0].error,/cuarentena/);assert.equal(fs.readFileSync(file,'utf8'),before);
  const html=api.render({...failed,checkedAt:'<script>bad</script>'});assert.ok(!html.includes('<script>'));assert.ok(html.includes('&lt;script&gt;'));assert.ok(!html.includes('<button'));
 }finally{fs.rmSync(destination,{recursive:true,force:true});}
});
