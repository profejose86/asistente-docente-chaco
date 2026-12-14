// Obligaciones fuera de clases: reutiliza las fechas del calendario por nivel.
(()=>{
 'use strict';
 const normalize=value=>String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const reasons=new Set(['inasistencias (justificada)','enfermedad o lesion comun','examenes','donacion de plasma sanguineo','matrimonio','estudio o perfeccionamiento docente','asuntos particulares']);
 const iso=value=>/^\d{4}-\d{2}-\d{2}$/.test(value||'')&&Number.isFinite(Date.parse(value+'T12:00:00Z'))&&new Date(value+'T12:00:00Z').toISOString().slice(0,10)===value;
 const plus=(value,n)=>new Date(Date.parse(value+'T12:00:00Z')+n*86400000).toISOString().slice(0,10);
 const contextKey=({fields,institution})=>JSON.stringify([String(institution?.id||''),institution?.level||'',fields.desde,fields.hasta]);
 const confirmed=snapshot=>snapshot.fields.periodoClasesContext===contextKey(snapshot)?snapshot.fields.periodoClases:'';
 function periods(institution){
  const calendar=window.adcSchoolCalendar2026,level=normalize(institution?.level);
  const id=/inicial/.test(level)?'inicial':/primari/.test(level)?'primario':/secundari/.test(level)?'secundario':/superior|terciari/.test(level)?'superior':null;
  if(!calendar||!id)return [];
  const events=calendar.events.filter(event=>event.level===id),find=pattern=>events.find(event=>pattern.test(normalize(event.label)));
  if(id==='inicial'){
   // Inicial tiene períodos propios, no dos cuatrimestres: se conserva su calendario.
   const start=find(/inicio del periodo lectivo/),end=find(/finalizacion de clases/),breakEvent=find(/receso de invierno/);
   return start&&end&&breakEvent?[[start.start,plus(breakEvent.start,-1)],[plus(breakEvent.end,1),end.end]]:[];
  }
  const first=find(/inicio del (primer|ler).*cuatrimestre/),firstEnd=find(/finalizacion del primer cuatrimestre/),second=find(/inicio del segundo cuatrimestre/),secondEnd=find(/finalizacion del segundo cuatrimestre|cierre del 20 cuatrimestre/);
  return first&&firstEnd&&second&&secondEnd?[[first.start,firstEnd.end],[second.start,secondEnd.end]]:[];
 }
 function assess({fields={},institution,reason}){
  if(!reasons.has(normalize(reason))||(normalize(reason)==='asuntos particulares'&&fields.pago!=='sin'))return {state:'irrelevant'};
  const from=fields.desde,until=fields.hasta;
  if(!iso(from)||!iso(until)||until<from)return {state:'unknown'};
  const ranges=periods(institution);
  if(!ranges.length||from.slice(0,4)!==String(window.adcSchoolCalendar2026?.year)||until.slice(0,4)!==from.slice(0,4))return {state:'unknown'};
  if((Date.parse(until)-Date.parse(from))/86400000>366)return {state:'unknown'};
  for(let day=from;day<=until;day=plus(day,1))if(!ranges.some(([start,end])=>start<=day&&day<=end))return {state:'outside',ranges};
  return {state:'inside',ranges};
 }
 function description(snapshot){
  const state=assess(snapshot).state,fields=snapshot.fields;
  const outside=state==='outside'||state==='unknown'&&confirmed(snapshot)==='fuera';
  return outside?String(fields.obligacion||'').trim():'';
 }
 function mount({host,snapshot,onApply}){
  host.querySelector(':scope > [data-adc-obligation]')?.remove();
  const result=assess(snapshot),fields=snapshot.fields,account=window.adcUserStorage?.scope?.();
  if(['inside','irrelevant'].includes(result.state))return {ready:true};
  const box=document.createElement('section');box.dataset.adcObligation='';box.className='adc-obligation';
  const title=document.createElement('h3');title.textContent='¿Qué tipo de obligación tenés?';
  const help=document.createElement('p');help.textContent=result.state==='outside'?'El período incluye fechas fuera de las clases de este nivel. Indicá la obligación que debías cumplir en esta institución.':'No hay cobertura suficiente del calendario para estas fechas o este nivel. Confirmá si corresponden al período de clases.';
  box.append(title,help);
  let confirmation=null;
  if(result.state==='unknown'){
   const label=document.createElement('label');label.textContent='Período de estas fechas';confirmation=document.createElement('select');confirmation.setAttribute('aria-label',label.textContent);
   for(const [value,text] of [['','Seleccioná una opción'],['clases','Dentro del período de clases'],['fuera','Fuera del período de clases']])confirmation.add(new Option(text,value));
   confirmation.value=confirmed(snapshot);label.append(confirmation);box.append(label);
  }
  const label=document.createElement('label');label.textContent='Obligación a consignar en el formulario';
  const input=document.createElement('textarea');input.rows=2;input.maxLength=160;input.value=fields.obligacion||'';input.placeholder='Ej.: Período de recuperatorio de diciembre o Mesas de examen de diciembre';input.setAttribute('aria-label',label.textContent);label.append(input);
  const note=document.createElement('p');note.className='small';note.textContent='Este texto se usará en el campo de la materia para todo este trámite. Tu Perfil Docente conserva las materias, años y divisiones originales.';
  const action=document.createElement('button');action.type='button';action.textContent='Aplicar al formulario';
  const status=document.createElement('p');status.setAttribute('role','status');
  const update=()=>{const outside=result.state==='outside'||confirmation?.value==='fuera';label.hidden=note.hidden=!outside;input.required=outside;action.disabled=Boolean(confirmation&&!confirmation.value)||outside&&!input.value.trim();};
  input.oninput=update;if(confirmation)confirmation.onchange=update;
  action.onclick=async()=>{if(account!==window.adcUserStorage?.scope?.())return false;const previous={...fields};fields.obligacion=input.value.trim();if(confirmation){fields.periodoClases=confirmation.value;fields.periodoClasesContext=contextKey(snapshot);}action.disabled=true;try{if(await onApply()===false)throw Error('No se confirmó la actualización del formulario.');return true;}catch(error){for(const key of Object.keys(fields))if(!Object.hasOwn(previous,key))delete fields[key];Object.assign(fields,previous);status.textContent='No se pudo guardar la obligación. '+error.message;update();return false;}};
  box._adcSaveObligation=async()=>{
   if(input.value.trim()===String(fields.obligacion||'').trim()&&(!confirmation||confirmation.value===confirmed(snapshot)))return true;
   if(action.disabled){status.textContent='Completá la obligación para guardar estos cambios antes de salir.';input.focus();return false;}
   return action.onclick();
  };
  box.append(label,note,action,status);const heading=host.querySelector(':scope > #adcMT2DL01Title');if(heading)heading.after(box);else if(host.hasAttribute('data-tra01-dl01-controls'))host.append(box);else host.prepend(box);update();
  const ready=result.state==='outside'?Boolean(description(snapshot)):confirmed(snapshot)==='clases'||confirmed(snapshot)==='fuera'&&Boolean(description(snapshot));
  return {ready};
 }
 async function savePending(){for(const box of document.querySelectorAll('[data-adc-obligation]'))if(box.getClientRects().length&&await box._adcSaveObligation?.()===false)return false;return true;}
 window.adcSchoolObligation=Object.freeze({periods,assess,description,mount,savePending});
})();
