'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('fs');
const path=require('path');
const vm=require('vm');
const {validate,run,sourceFile}=require('../tools/generar-catalogo-cargos.cjs');

const root=path.resolve(__dirname,'..');
const catalog=JSON.parse(fs.readFileSync(sourceFile,'utf8'));

function loadSelector(inst=[]){
  const sandbox={window:{},inst,console};
  vm.createContext(sandbox);
  vm.runInContext(fs.readFileSync(path.join(root,'assets/datos/cargos-chaco.js'),'utf8'),sandbox);
  vm.runInContext(fs.readFileSync(path.join(root,'assets/js/perfil/selector-cargos.js'),'utf8'),sandbox);
  return sandbox.window.adcCargoSelector;
}

test('el catálogo de cargos es válido y el .js generado está al día',()=>{
  assert.deepEqual(validate(catalog),[]);
  const log=console.log;console.log=()=>{};
  try{assert.equal(run(['--check']),0);}finally{console.log=log;}
});

test('la validación detecta duplicados, niveles no seleccionables y códigos sin verificar',()=>{
  const base=catalog.cargos[0];
  const broken={...catalog,cargos:[base,{...base},{...base,id:'x-1',nivelesAplicables:['transversal']},{...base,id:'x-2',codigoOficial:'123'}]};
  const errors=validate(broken).join('\n');
  assert.match(errors,/id duplicado/);
  assert.match(errors,/nivel aplicable no seleccionable transversal/);
  assert.match(errors,/codigoOficial sólo con estado verificado/);
});

test('ningún cargo tiene código oficial sin verificar',()=>{
  for(const cargo of catalog.cargos)if(cargo.estadoVerificacion!=='verificado')assert.equal(cargo.codigoOficial,null,cargo.id);
});

test('el selector toma el nivel de la institución y filtra función y cargo',()=>{
  const s=loadSelector();
  assert.equal(s.nivelInstitucion('Secundario'),'secundario');
  assert.equal(s.nivelInstitucion('Terciario'),'superior');
  assert.equal(s.nivelInstitucion('Otro'),null);
  const ids=s.cargos('primario','orientacion').map(x=>x.id);
  assert.ok(ids.includes('esp-psicopedagogo'),'Educación Especial aparece en Primario');
  assert.ok(!ids.includes('sec-asesor-pedagogico'));
  assert.ok(s.funciones('inicial').every(f=>s.cargos('inicial',f.id).length>0));
  assert.equal(s.cargos('secundario','apoyo').slice(0,2).map(x=>x.id).join(','),'sec-auxiliar-docente,sec-auxiliar-docente-principal');
});

test('el selector reconoce textos guardados sin modificarlos',()=>{
  const s=loadSelector();
  const entry={type:'cargo',cargoName:'preceptor'};
  assert.deepEqual({...s.estado(entry,'secundario')},{funcion:'apoyo',cargo:'sec-auxiliar-docente'});
  assert.equal(entry.cargoName,'preceptor');
  assert.equal(entry.cargoCatalogId,undefined);
  assert.equal(s.estado({type:'cargo',cargoName:'Cargo inventado'},'secundario').cargo,'__otro');
  assert.equal(s.render({id:1,level:'Secundario'},0,{type:'asignatura'}),'');
  assert.match(s.render({id:1,level:'Secundario'},0,{type:'cargo',cargoName:''}),/data-cargo-part="funcion"[\s\S]*Otro \/ no está en la lista/);
});

test('el perfil carga el catálogo y el selector antes de instituciones',()=>{
  const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
  const a=html.indexOf('assets/datos/cargos-chaco.js'),b=html.indexOf('assets/js/perfil/selector-cargos.js'),c=html.indexOf('assets/js/perfil/instituciones.js');
  assert.ok(a>0&&a<b&&b<c);
});
