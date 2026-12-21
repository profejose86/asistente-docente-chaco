// Selector dependiente Función → Cargo para las entradas de tipo «cargo» del perfil.
// El nivel se toma de la institución. Sólo completa cargoName y guarda la referencia
// interna cargoCatalogId; nunca escribe cargoCode ni reescribe textos ya guardados.
(()=>{
 const OTRO='__otro';
 const NIVELES={inicial:'inicial',primario:'primario',secundario:'secundario',superior:'superior',terciario:'superior'};
 const plain=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,' ').trim();
 const html=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
 const catalog=()=>window.adcCargosChaco&&Array.isArray(window.adcCargosChaco.cargos)?window.adcCargosChaco:null;
 const byId=(list,id)=>(list||[]).find(x=>x.id===id);

 function nivelInstitucion(level){return NIVELES[plain(level)]||null;}
 function activos(nivel){
  const c=catalog();if(!c)return [];
  return c.cargos.filter(x=>x.activo&&(!nivel||x.nivelesAplicables.includes(nivel)));
 }
 function funciones(nivel){
  const c=catalog();if(!c)return [];
  const usadas=new Set(activos(nivel).map(x=>x.funcion));
  return c.funciones.filter(f=>usadas.has(f.id)).sort((a,b)=>a.orden-b.orden);
 }
 function cargos(nivel,funcion){
  const c=catalog();if(!c)return [];
  const orden=new Map(c.modalidades.map((m,i)=>[m.id,i]));
  return activos(nivel).filter(x=>x.funcion===funcion).sort((a,b)=>
   (orden.get(a.modalidad)-orden.get(b.modalidad))||((a.ordenJerarquico??99)-(b.ordenJerarquico??99))||a.denominacion.localeCompare(b.denominacion,'es'));
 }
 function buscar(id){return byId(catalog()?.cargos,id)||null;}
 // Coincidencia sólo para preseleccionar en pantalla: no modifica el perfil.
 function coincidencia(nombre,nivel){
  const key=plain(nombre);if(!key)return null;
  const list=activos(nivel);
  return list.find(x=>plain(x.denominacion)===key)||list.find(x=>(x.alias||[]).some(a=>plain(a)===key))||null;
 }
 function estado(entry,nivel){
  const elegido=entry.cargoCatalogId?buscar(entry.cargoCatalogId):null;
  const cargo=elegido||coincidencia(entry.cargoName,nivel);
  if(cargo)return {funcion:cargo.funcion,cargo:cargo.id};
  return {funcion:'',cargo:String(entry.cargoName||'').trim()?OTRO:''};
 }
 function opcionesCargo(nivel,funcion,actual){
  const c=catalog();
  let out=funcion?'<option value="">Elegí el cargo</option>':'<option value="" disabled>Elegí primero la función</option>';
  if(funcion){
   const grupos=new Map();
   for(const x of cargos(nivel,funcion)){
    const modalidad=byId(c.modalidades,x.modalidad)?.nombre||x.modalidad;
    const etiqueta=nivel?modalidad:(x.nivelesAplicables.map(n=>byId(c.niveles,n)?.nombre||n).join(', ')+' · '+modalidad);
    if(!grupos.has(etiqueta))grupos.set(etiqueta,[]);
    grupos.get(etiqueta).push(x);
   }
   for(const [etiqueta,list] of grupos)out+=`<optgroup label="${html(etiqueta)}">${list.map(x=>`<option value="${html(x.id)}" ${x.id===actual?'selected':''}>${html(x.denominacion)}</option>`).join('')}</optgroup>`;
  }
  return out+`<option value="${OTRO}" ${actual===OTRO?'selected':''}>Otro / no está en la lista</option>`;
 }
 function render(institution,n,entry){
  if(!catalog()||entry.type!=='cargo')return '';
  const nivel=nivelInstitucion(institution.level),actual=estado(entry,nivel);
  const attrs=`data-cargo-i="${institution.id}" data-cargo-n="${n}"`;
  const ayuda=nivel?'':' title="Elegí el nivel de la institución para ver sólo sus cargos"';
  return `<label${ayuda}>Función<select ${attrs} data-cargo-part="funcion"><option value="">Elegí la función</option>${funciones(nivel).map(f=>`<option value="${html(f.id)}" ${f.id===actual.funcion?'selected':''}>${html(f.nombre)}</option>`).join('')}</select></label>`
   +`<label>Cargo<select ${attrs} data-cargo-part="cargo">${opcionesCargo(nivel,actual.funcion,actual.cargo)}</select></label>`;
 }
 function context(control){
  const list=typeof inst!=='undefined'?inst:[];
  const institution=list.find(x=>x.id===Number(control.dataset.cargoI||control.dataset.e));
  const n=Number(control.dataset.cargoN??control.dataset.n);
  return {institution,n,entry:institution?.entries?.[n]};
 }
 function sibling(control,selector){return control.closest('.fields')?.querySelector(selector)||null;}
 function bind(root){
  if(!catalog()||!root)return;
  root.querySelectorAll('select[data-cargo-part="funcion"]').forEach(select=>select.addEventListener('change',()=>{
   const {institution,entry}=context(select);if(!entry)return;
   const target=sibling(select,'select[data-cargo-part="cargo"]');if(!target)return;
   const nivel=nivelInstitucion(institution.level),actual=target.value;
   const conserva=actual===OTRO||cargos(nivel,select.value).some(x=>x.id===actual);
   target.innerHTML=opcionesCargo(nivel,select.value,conserva?actual:'');
  }));
  root.querySelectorAll('select[data-cargo-part="cargo"]').forEach(select=>select.addEventListener('change',()=>{
   const {entry}=context(select);if(!entry)return;
   const name=sibling(select,'input[data-k="cargoName"]');
   const cargo=buscar(select.value);
   if(cargo){
    entry.cargoCatalogId=cargo.id;entry.cargoName=cargo.denominacion;
    if(name)name.value=cargo.denominacion;
   }else{
    delete entry.cargoCatalogId;
    if(select.value===OTRO&&name){name.focus();name.select();}
   }
  }));
  // Si el docente reescribe el nombre a mano, deja de estar vinculado al catálogo.
  root.querySelectorAll('input[data-k="cargoName"]').forEach(input=>input.addEventListener('input',()=>{
   const {entry}=context(input);if(!entry?.cargoCatalogId)return;
   if(input.value===buscar(entry.cargoCatalogId)?.denominacion)return;
   delete entry.cargoCatalogId;
   const target=sibling(input,'select[data-cargo-part="cargo"]');
   if(target)target.value=input.value.trim()?OTRO:'';
  }));
 }
 window.adcCargoSelector={nivelInstitucion,funciones,cargos,buscar,coincidencia,estado,render,bind};
})();
