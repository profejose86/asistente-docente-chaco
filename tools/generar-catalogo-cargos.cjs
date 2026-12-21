#!/usr/bin/env node
// Valida data/catalogos/cargos_chaco.json y genera assets/datos/cargos-chaco.js.
// Uso: node tools/generar-catalogo-cargos.cjs          (valida y escribe)
//      node tools/generar-catalogo-cargos.cjs --check  (valida y comprueba que el .js esté al día)
'use strict';
const fs=require('fs');
const path=require('path');

const root=path.resolve(__dirname,'..');
const sourceFile=path.join(root,'data/catalogos/cargos_chaco.json');
const outputFile=path.join(root,'assets/datos/cargos-chaco.js');
const REQUIRED=['id','denominacion','nivel','nivelesAplicables','modalidad','escalafon','funcion','codigoOficial','normativa','estadoVerificacion','activo'];
const ESTADOS=['verificado','parcial','pendiente'];

function validate(catalog){
  const errors=[];
  const ids=key=>new Set((catalog[key]||[]).map(x=>x.id));
  const niveles=ids('niveles'),modalidades=ids('modalidades'),funciones=ids('funciones'),escalafones=ids('escalafones');
  const seleccionables=new Set((catalog.niveles||[]).filter(n=>n.seleccionable!==false).map(n=>n.id));
  if(!Array.isArray(catalog.cargos)||!catalog.cargos.length)errors.push('cargos debe ser una lista no vacía');
  const seen=new Set();
  for(const cargo of catalog.cargos||[]){
    const id=cargo.id||'(sin id)';
    if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(String(cargo.id||'')))errors.push(id+': id inválido');
    if(seen.has(cargo.id))errors.push(id+': id duplicado');
    seen.add(cargo.id);
    for(const key of REQUIRED)if(!(key in cargo))errors.push(id+': falta '+key);
    if(!String(cargo.denominacion||'').trim())errors.push(id+': denominacion vacía');
    if(!niveles.has(cargo.nivel))errors.push(id+': nivel desconocido');
    if(!Array.isArray(cargo.nivelesAplicables)||!cargo.nivelesAplicables.length)errors.push(id+': nivelesAplicables vacío');
    else for(const n of cargo.nivelesAplicables)if(!seleccionables.has(n))errors.push(id+': nivel aplicable no seleccionable '+n);
    if(!modalidades.has(cargo.modalidad))errors.push(id+': modalidad desconocida');
    if(!funciones.has(cargo.funcion))errors.push(id+': funcion desconocida');
    if(cargo.escalafon!==null&&!escalafones.has(cargo.escalafon))errors.push(id+': escalafon desconocido');
    if(!ESTADOS.includes(cargo.estadoVerificacion))errors.push(id+': estadoVerificacion inválido');
    if(typeof cargo.activo!=='boolean')errors.push(id+': activo debe ser booleano');
    if(cargo.codigoOficial!==null&&cargo.estadoVerificacion!=='verificado')errors.push(id+': codigoOficial sólo con estado verificado');
    if(cargo.estadoVerificacion==='verificado'&&!cargo.normativa)errors.push(id+': verificado sin normativa');
  }
  return errors;
}

function render(catalog){
  return '// Generado desde data/catalogos/cargos_chaco.json con node tools/generar-catalogo-cargos.cjs. No editar manualmente.\n'
    +'window.adcCargosChaco = '+JSON.stringify(catalog)+';\n';
}

function run(argv=process.argv.slice(2)){
  const catalog=JSON.parse(fs.readFileSync(sourceFile,'utf8'));
  const errors=validate(catalog);
  if(errors.length){console.error('Catálogo de cargos inválido:\n- '+errors.join('\n- '));return 1;}
  const expected=render(catalog);
  if(argv.includes('--check')){
    const current=fs.existsSync(outputFile)?fs.readFileSync(outputFile,'utf8'):'';
    if(current.replace(/\r\n/g,'\n')!==expected){console.error('assets/datos/cargos-chaco.js no está al día. Ejecutá: node tools/generar-catalogo-cargos.cjs');return 1;}
    console.log('Catálogo de cargos válido y sincronizado ('+catalog.cargos.length+' cargos).');
    return 0;
  }
  fs.writeFileSync(outputFile,expected);
  console.log('Generado assets/datos/cargos-chaco.js ('+catalog.cargos.length+' cargos).');
  return 0;
}

if(require.main===module)process.exitCode=run();
module.exports={validate,render,run,sourceFile,outputFile};
