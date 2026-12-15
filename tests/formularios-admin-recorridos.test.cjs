const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
test('Admin consulta definiciones actuales sin guardar copias obsoletas',()=>{
 let steps=[{id:'dl01',code:'DL-01',note:'Original'}];const sandbox={window:{adcTra01Panel:{getDefinition:reason=>reason==='Prueba'?steps:null}}};
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../assets/js/interfaz/formularios-admin-recorridos.js'),'utf8'),sandbox);
 const api=sandbox.window.adcAdminRouteInventory;assert.equal(api.get('Desconocido'),null);assert.equal(api.get('Prueba').variants.first.length,1);
 steps.push({id:'nuevo',code:'Nuevo'});assert.equal(api.get('Prueba').variants.first.length,2);
 api.get('Prueba').variants.first[0].note='Editado';assert.equal(steps[0].note,'Original');
});
