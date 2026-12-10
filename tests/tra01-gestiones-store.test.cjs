const {test}=require('node:test');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
function fixture(){
 const values=new Map(),listeners=new Map();let scope='cuenta-a',fail=false;
 const store={getItem:key=>values.get(key)??null,setItem(key,value){if(fail)throw Error('Cuota simulada');values.set(key,value)},removeItem(key){if(fail)throw Error('Cuota simulada');values.delete(key)},scope:()=>scope};
 const window={adcUserStorage:store,adcNavigation:{onNavigate(){},current:()=>''},adcMT2Documents:{open:()=>true},
  addEventListener(name,fn){if(!listeners.has(name))listeners.set(name,[]);listeners.get(name).push(fn)},dispatchEvent(event){for(const fn of listeners.get(event.type)||[])fn(event)}};
 const document={getElementById:()=>null,addEventListener(){}};
 const context=vm.createContext({window,document,localStorage:store,structuredClone,Event,Date,console});
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../assets/js/tramites/tra01-recorrido.js'),'utf8'),context);
 return {api:window.adcTra01Panel,window,store,values,fail:value=>fail=value,scope:value=>scope=value,lock:()=>window.dispatchEvent(new Event('adc:account-locked'))};
}
test('Gestiones: un formato incompatible conserva el original y bloquea sobrescrituras',()=>{
 const f=fixture(),raw='{"version":9,"items":[]}';f.values.set('adc_tra01_gestiones_v1',raw);
 assert.equal(f.api.listAllUnified().length,0);assert.match(f.api.getStorageError(),/originales se conservan/);
 assert.throws(()=>f.api.startManagement({id:'nueva',reason:'Exámenes'}),/originales se conservan/);
 assert.equal(f.store.getItem('adc_tra01_gestiones_v1'),raw);
});
test('Gestiones: fallos al finalizar, salir y eliminar no anuncian éxito ni pierden la sesión',()=>{
 const f=fixture();f.api.startManagement({id:'a',reason:'Exámenes'});f.fail(true);
 assert.equal(f.api.setManagementFinished('a',true),false);assert.equal(f.api.getActiveManagement().status,'active');
 const status={textContent:''};assert.equal(f.api.saveAndExitToHub(status),false);assert.match(status.textContent,/permanece abierta/);
 assert.equal(f.api.getActiveSession().open,true);assert.equal(f.api.deleteManagement('a'),null);assert.ok(f.api.getManagement('a'));
});
test('Gestiones: Deshacer conserva identidad y no cruza cuentas; bloquear limpia el modelo',()=>{
 const f=fixture();f.api.startManagement({id:'a',reason:'Exámenes'});
 const backup=f.api.deleteManagement('a');assert.equal(f.api.getManagement('a'),null);
 assert.equal(f.api.restoreManagement(backup),true);assert.equal(f.api.getManagement('a').id,'a');
 const second=f.api.deleteManagement('a');f.scope('cuenta-b');assert.equal(f.api.restoreManagement(second),false);
 f.lock();assert.equal(f.api.getActiveManagement(),null);assert.equal(f.api.getActiveSession(),null);
 assert.throws(()=>f.api.startManagement({id:'b'}),/cuenta cambió/);
});
test('Gestiones: revisar un paso existente conserva la fecha de modificación',async()=>{
 const f=fixture();f.api.startManagement({id:'a',reason:'Exámenes'});
 const db=JSON.parse(f.store.getItem('adc_tra01_gestiones_v1'));db.items.a.updatedAt='2026-12-01T12:00:00.000Z';
 db.items.a.steps.forEach(step=>{if(step.kind==='form')step.state='En preparación'});
 f.store.setItem('adc_tra01_gestiones_v1',JSON.stringify(db));
 await f.api.resumeManagement('a');assert.equal(f.api.getManagement('a').updatedAt,'2026-12-01T12:00:00.000Z');
});
test('Gestiones: una guarda que cancela la salida conserva la sesión abierta',()=>{
 const f=fixture();f.api.startManagement({id:'a',reason:'Exámenes'});
 f.window.adcTramiteNavigation={navigate:()=>false};const status={textContent:''};
 assert.equal(f.api.saveAndExitToHub(status),false);assert.equal(f.api.getActiveSession().open,true);
 assert.match(status.textContent,/salida fue cancelada/);
});
