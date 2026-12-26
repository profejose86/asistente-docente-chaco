// Obligaciones fuera de clases: reutiliza las fechas del calendario por nivel.
(()=>{
 'use strict';
 const normalize=value=>String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const reasons=new Set(['inasistencias (justificada)','enfermedad o lesion comun','examenes','donacion de plasma sanguineo','matrimonio','estudio o perfeccionamiento docente','asuntos particulares']);
 const iso=value=>/^\d{4}-\d{2}-\d{2}$/.test(value||'')&&Number.isFinite(Date.parse(value+'T12:00:00Z'))&&new Date(value+'T12:00:00Z').toISOString().slice(0,10)===value;
 const plus=(value,n)=>new Date(Date.parse(value+'T12:00:00Z')+n*86400000).toISOString().slice(0,10);
 const contextKey=({fields,institution})=>JSON.stringify([String(institution?.id||''),institution?.level||'',fields.desde,fields.hasta]);
 const confirmed=snapshot=>snapshot.fields.periodoClasesContext===contextKey(snapshot)?snapshot.fields.periodoClases:'';
 const suggestedTags=['Instancia de Examen Recuperatorio','Mesas Exámenes','Marzo','Diciembre'];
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
  if(fields.obligacionModo==='anuales')return '';
  const outside=state==='outside'||state==='unknown'&&confirmed(snapshot)==='fuera';
  return outside?String(fields.obligacion||'').trim():'';
 }
 function mount({host,snapshot,onApply,allowAnnualAssignments=false}){
  host.querySelector(':scope > [data-adc-obligation]')?.remove();
  const result=assess(snapshot),fields=snapshot.fields,account=window.adcUserStorage?.scope?.();
  if(['inside','irrelevant'].includes(result.state))return {ready:true};
  const annual=fields.obligacionModo==='anuales';
  const ready=annual?true:(result.state==='outside'?Boolean(description(snapshot)):confirmed(snapshot)==='clases'||confirmed(snapshot)==='fuera'&&Boolean(description(snapshot)));
  const box=document.createElement('section');box.dataset.adcObligation='';box.className='adc-obligation';
  const head=document.createElement('button');head.type='button';head.className='adc-obligation-toggle';head.setAttribute('aria-expanded',String(!ready));
  const title=document.createElement('h3');
  const titleBase=document.createElement('span');titleBase.textContent='¿Qué tipo de obligación tenés?';
  const summary=document.createElement('span');summary.className='adc-obligation-summary';
  const summaryText=()=>{
   if(fields.obligacionModo==='anuales')return ' — Asignaturas anuales';
   if(result.state==='unknown'&&confirmed(snapshot)==='clases')return ' — Dentro del período de clases';
   const txt=String(fields.obligacion||'').trim();
   return txt?` — ${txt}`:'';
  };
  summary.textContent=summaryText();
  title.append(titleBase,summary);
  const caret=document.createElement('span');caret.className='adc-obligation-caret';caret.setAttribute('aria-hidden','true');caret.textContent='⌄';
  head.append(title,caret);
  const body=document.createElement('div');body.className='adc-obligation-body';body.hidden=ready;
  const setCollapsed=collapsed=>{
   body.hidden=collapsed;
   box.dataset.adcObligationCollapsed=collapsed?'true':'false';
   head.setAttribute('aria-expanded',String(!collapsed));
  };
  setCollapsed(ready);
  head.onclick=()=>setCollapsed(!body.hidden);
  const help=document.createElement('p');help.textContent=result.state==='outside'?'El período incluye fechas fuera de las clases de este nivel. Indicá la obligación que debías cumplir en esta institución.':'No hay cobertura suficiente del calendario para estas fechas o este nivel. Confirmá si corresponden al período de clases.';
  body.append(help);
  let confirmation=null;
  if(result.state==='unknown'){
   const label=document.createElement('label');label.textContent='Período de estas fechas';confirmation=document.createElement('select');confirmation.setAttribute('aria-label',label.textContent);
   for(const [value,text] of [['','Seleccioná una opción'],['clases','Dentro del período de clases'],['fuera','Fuera del período de clases']])confirmation.add(new Option(text,value));
   confirmation.value=confirmed(snapshot);label.append(confirmation);body.append(label);
  }
  const label=document.createElement('label');label.textContent='Obligación a consignar en el formulario';
  const input=document.createElement('textarea');input.rows=2;input.maxLength=160;input.value=fields.obligacion||'';input.placeholder='Ej.: Período de recuperatorio de diciembre o Mesas de examen de diciembre';input.setAttribute('aria-label',label.textContent);
  let tags=Array.isArray(fields.obligacionEtiquetas)?fields.obligacionEtiquetas.filter(tag=>suggestedTags.includes(tag)):[];
  tags=[...new Set(tags)];
  const prefix=tags.join(' '),savedText=String(fields.obligacion||'').trim();
  if(prefix&&(savedText===prefix||savedText.startsWith(prefix+' ')))input.value=savedText.slice(prefix.length).trimStart();
  else tags=[];
  const editor=document.createElement('div');editor.className='adc-obligation-editor';
  const selectedTags=document.createElement('div');selectedTags.className='adc-obligation-selected-tags';selectedTags.setAttribute('role','list');selectedTags.setAttribute('aria-label','Etiquetas de la obligación');
  editor.append(selectedTags,input);label.append(editor);
  const choices=document.createElement('div');choices.className='adc-obligation-tag-choices';
  const choicesTitle=document.createElement('p');choicesTitle.textContent='Agregá etiquetas para armar la obligación';
  const choicesRow=document.createElement('div');choicesRow.className='adc-obligation-tag-options';
  const hint=document.createElement('p');hint.className='small';hint.textContent='Arrastrá las etiquetas para ordenarlas. Con teclado: enfocá una y usá Alt + ← o →. Podés agregar texto libre debajo.';
  choices.append(choicesTitle,choicesRow,hint);
  const editorValue=()=>[...tags,input.value.trim()].filter(Boolean).join(' ');
  let draggedTag=null;
  const note=document.createElement('p');note.className='small';note.textContent='Este texto se usará en una sola caja del formulario DL-01 de 1 hoja (las demás cajas se anulan con una cruz). Tu Perfil Docente conserva las materias, años y divisiones originales.';
  const actions=document.createElement('div');actions.className='adc-obligation-actions';
  const action=document.createElement('button');action.type='button';action.className='adc-obligation-primary';action.textContent='Aplicar al formulario';
  const annualAction=document.createElement('button');annualAction.type='button';annualAction.className='adc-obligation-secondary';annualAction.textContent='Cargar con mis asignaturas anuales';
  annualAction.hidden=!((allowAnnualAssignments||['enfermedad o lesion comun','inasistencias (justificada)'].includes(normalize(snapshot.reason)))&&(result.state==='outside'||result.state==='unknown'));
  actions.append(action,annualAction);
  const status=document.createElement('p');status.setAttribute('role','status');
  const update=()=>{const outside=result.state==='outside'||confirmation?.value==='fuera';label.hidden=choices.hidden=note.hidden=!outside;input.required=outside&&fields.obligacionModo!=='anuales'&&!tags.length;action.disabled=Boolean(confirmation&&!confirmation.value)||outside&&!editorValue()||editorValue().length>160;};
  function renderTags(focusTag=null){
   selectedTags.replaceChildren();selectedTags.hidden=!tags.length;
   const reserved=tags.join(' ').length+(tags.length?1:0);input.maxLength=Math.max(0,160-reserved);
   for(const tag of tags){
    const chip=document.createElement('span');chip.className='adc-obligation-tag';chip.dataset.obligationTag=tag;chip.draggable=true;chip.tabIndex=0;chip.setAttribute('role','listitem');chip.setAttribute('aria-label',tag+'. Alt y flechas para cambiar el orden.');
    const grip=document.createElement('span');grip.className='adc-obligation-tag-grip';grip.textContent='⠿';grip.setAttribute('aria-hidden','true');
    const text=document.createElement('span');text.textContent=tag;
    const remove=document.createElement('button');remove.type='button';remove.className='adc-obligation-secondary adc-obligation-tag-remove';remove.textContent='×';remove.setAttribute('aria-label','Quitar etiqueta '+tag);
    remove.onclick=event=>{event.preventDefault();tags=tags.filter(value=>value!==tag);status.textContent='Etiqueta quitada: '+tag;renderTags(tags[0]);if(!tags.length)input.focus();};
    chip.append(grip,text,remove);
    chip.addEventListener('keydown',event=>{
     if(event.target!==chip||!event.altKey||!['ArrowLeft','ArrowRight'].includes(event.key))return;
     event.preventDefault();const from=tags.indexOf(tag),to=from+(event.key==='ArrowLeft'?-1:1);
     if(to<0||to>=tags.length)return;tags.splice(from,1);tags.splice(to,0,tag);status.textContent='Etiqueta movida: '+tag;renderTags(tag);
    });
    chip.addEventListener('dragstart',event=>{if(event.target.closest('button')){event.preventDefault();return;}draggedTag=tag;event.dataTransfer.effectAllowed='move';event.dataTransfer.setData('text/plain',tag);chip.classList.add('is-dragging');});
    chip.addEventListener('dragover',event=>{if(!draggedTag)return;event.preventDefault();event.stopPropagation();event.dataTransfer.dropEffect='move';const rect=chip.getBoundingClientRect();chip.dataset.dropSide=event.clientX<rect.left+rect.width/2?'before':'after';});
    chip.addEventListener('dragleave',()=>delete chip.dataset.dropSide);
    chip.addEventListener('drop',event=>{
     if(!draggedTag)return;event.preventDefault();event.stopPropagation();const from=tags.indexOf(draggedTag),rect=chip.getBoundingClientRect();let to=tags.indexOf(tag)+(event.clientX>=rect.left+rect.width/2?1:0);
     if(from<to)to--;const moving=tags.splice(from,1)[0];tags.splice(to,0,moving);draggedTag=null;status.textContent='Etiqueta movida: '+moving;renderTags(moving);
    });
    chip.addEventListener('dragend',()=>{draggedTag=null;for(const item of selectedTags.children){item.classList.remove('is-dragging');delete item.dataset.dropSide;}});
    selectedTags.append(chip);
   }
   for(const button of choicesRow.children){const added=tags.includes(button.dataset.obligationTagChoice);button.disabled=added;button.setAttribute('aria-pressed',String(added));}
   update();if(focusTag)[...selectedTags.children].find(chip=>chip.dataset.obligationTag===focusTag)?.focus();
  }
  editor.addEventListener('dragover',event=>{if(draggedTag){event.preventDefault();event.dataTransfer.dropEffect='move';}});
  editor.addEventListener('drop',event=>{if(!draggedTag)return;event.preventDefault();const moving=draggedTag;tags=tags.filter(tag=>tag!==moving);tags.push(moving);draggedTag=null;status.textContent='Etiqueta movida: '+moving;renderTags(moving);});
  for(const tag of suggestedTags){
   const button=document.createElement('button');button.type='button';button.className='adc-obligation-secondary adc-obligation-tag-add';button.dataset.obligationTagChoice=tag;button.setAttribute('aria-label','Agregar etiqueta '+tag);
   const plus=document.createElement('span');plus.className='adc-obligation-tag-plus';plus.textContent='+';plus.setAttribute('aria-hidden','true');button.append(plus,document.createTextNode(tag));
   button.onclick=()=>{const next=[...tags,tag,input.value.trim()].filter(Boolean).join(' ');if(next.length>160){status.textContent='La obligación admite hasta 160 caracteres. Acortá el texto para agregar esta etiqueta.';return;}if(tags.includes(tag))return;tags.push(tag);status.textContent='Etiqueta agregada: '+tag;renderTags();input.focus();};
   choicesRow.append(button);
  }
  input.oninput=update;if(confirmation)confirmation.onchange=update;
  const applyMode=async mode=>{
   if(account!==window.adcUserStorage?.scope?.())return false;
   const previous={...fields};
   fields.obligacionModo=mode;
   fields.obligacion=editorValue();
   fields.obligacionEtiquetas=tags.slice();
   if(confirmation){fields.periodoClases=mode==='anuales'?(confirmation.value||'fuera'):confirmation.value;fields.periodoClasesContext=contextKey(snapshot);}
   action.disabled=true;annualAction.disabled=true;
   try{
    if(await onApply()===false)throw Error('No se confirmó la actualización del formulario.');
    summary.textContent=summaryText();
    setCollapsed(true);
    return true;
   }catch(error){
    for(const key of Object.keys(fields))if(!Object.hasOwn(previous,key))delete fields[key];
    Object.assign(fields,previous);
    status.textContent='No se pudo guardar la obligación. '+error.message;
    annualAction.disabled=false;
    update();
    return false;
   }
  };
  action.onclick=()=>applyMode('obligacion');
  annualAction.onclick=()=>applyMode('anuales');
  box._adcSaveObligation=async()=>{
   if(editorValue()===String(fields.obligacion||'').trim()&&JSON.stringify(tags)===JSON.stringify(fields.obligacionEtiquetas||[])&&(!confirmation||confirmation.value===confirmed(snapshot)))return true;
   if(action.disabled){
    if(fields.obligacionModo==='anuales'&&!editorValue())return true;
    setCollapsed(false);
    status.textContent='Completá la obligación para guardar estos cambios antes de salir.';input.focus();return false;
   }
   return action.onclick();
  };
  body.append(label,choices,note);
  box.append(head,body,actions,status);const heading=host.querySelector(':scope > #adcMT2DL01Title');if(heading)heading.after(box);else if(host.hasAttribute('data-tra01-dl01-controls'))host.append(box);else host.prepend(box);renderTags();
  return {ready};
 }
 async function savePending(){for(const box of document.querySelectorAll('[data-adc-obligation]'))if(box.getClientRects().length&&await box._adcSaveObligation?.()===false)return false;return true;}
 window.adcSchoolObligation=Object.freeze({periods,assess,description,mount,savePending});
})();
