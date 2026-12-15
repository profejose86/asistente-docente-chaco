const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const owner='11111111-1111-4111-8111-111111111111',reason='ADM-LIC-001';
function device(remote){
 let uid=owner,fail=false;const rows=new Map(),store={scope:()=>uid,getItem:key=>rows.get(key)||null,setItem:(key,value)=>{if(fail)throw Error('Sin espacio');rows.set(key,value);}};
 const c={window:{adcUserStorage:store,adcAuth:{adminNotes:remote}}};vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../assets/js/servicios/observaciones-admin.js'),'utf8'),c);
 return {api:c.window.adcAdminNotes,rows,set account(value){uid=value;},set fail(value){fail=value;}};
}
test('Observaciones: dos dispositivos, conflicto sin sobrescritura y recuperación del borrador',async()=>{
 let row={body:'',revision:0},offline=false;const remote={get:async()=>{if(offline)throw Error('Sin red');return structuredClone(row);},put:async(o,id,body,revision)=>{if(offline)throw Error('Sin red');if(row.revision!==revision)throw Error('Conflicto');return row={body,revision:revision+1,updatedAt:'2026-12-15T12:00:00Z'};}};
 const a=device(remote),b=device(remote);let na=(await a.api.load(owner,reason)).note,nb=(await b.api.load(owner,reason)).note;
 na={...na,body:'Texto A',pending:true};a.api.draft(owner,reason,na);await a.api.save(owner,reason,na);
 nb={...nb,body:'Texto B',pending:true};b.api.draft(owner,reason,nb);await assert.rejects(b.api.save(owner,reason,nb),/Conflicto/);assert.equal(b.api.read(owner,reason).body,'Texto B');assert.equal((await b.api.load(owner,reason)).conflict,true);
 const other=device(remote);assert.equal((await other.api.load(owner,reason)).note.body,'Texto A');
 offline=true;await assert.rejects(a.api.load(owner,reason),/Sin red/);assert.equal(a.api.read(owner,reason).body,'Texto A');
 a.fail=true;assert.throws(()=>a.api.draft(owner,reason,na),/Sin espacio/);a.account='otra';assert.throws(()=>a.api.read(owner,reason),/cuenta/);
});

test('Cerrar el detalle descarta una lectura tardía sin reemplazar observaciones nuevas',async()=>{
 let resolve;const remote={get:()=>new Promise(r=>resolve=r)},d=device(remote);let active=true;
 const loading=d.api.load(owner,reason,()=>active);active=false;
 d.api.draft(owner,reason,{body:'Edición desde el detalle nuevo',revision:0,pending:true});
 resolve({body:'',revision:0});await assert.rejects(loading,/vista cambió/);
 assert.equal(d.api.read(owner,reason).body,'Edición desde el detalle nuevo');
});
