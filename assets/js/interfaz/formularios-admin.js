// ADM-LIC-01 · Tablero administrativo y observaciones privadas por motivo.
(()=>{
 'use strict';
 const names=[
  'Enfermedad o lesión común','Enfermedad de largo tratamiento','Atención de familiar enfermo','Licencia por examen','Maternidad / gravidez',
  'Prórroga o continuidad de licencia médica','Procedimiento excepcional por salud, artículo 347','Matrimonio del docente','Duelo familiar','Nacimiento de hijo','Asuntos particulares','Adopción',
  'Estudio o perfeccionamiento','Concurso de oposición','Donación de sangre','Citación judicial','Violencia de género','Violencia laboral','Representación gremial','Representación mutual','Fuerza mayor o grave asunto de familia','Controles médicos preventivos','Lactancia','Natalicio del docente','Donación de órganos','Donación de plasma','Otros permisos o inasistencias previstos en el régimen docente'
 ];
 names.push('Inasistencias (justificadas)');
 const records=names.map((name,i)=>Object.freeze({id:`ADM-LIC-${String(i+1).padStart(3,'0')}`,order:i+1,priority:i<5?'P1':i<12?'P2':'P3',name}));
 const routeNames={'Atención de familiar enfermo':'Enfermedad de un miembro del grupo familiar','Licencia por examen':'Exámenes','Procedimiento excepcional por salud, artículo 347':'Prórroga de licencia por razones de salud','Inasistencias (justificadas)':'Inasistencias (justificada)'};
 const normalize=value=>String(value).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const node=(tag,text,className)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(className)n.className=className;return n;};
 let root,content,status,search,priority,owner=null,generation=0,authorizationRequest=0,dialog,detailMode='inline',returnDetailFocus=true;
 const observations=new Map();
 function closeDetail(focus=true){if(!dialog)return;returnDetailFocus=focus;const host=dialog;if(host.tagName==='DIALOG')host.close();host.dispatchEvent(new Event('close'));}
 function clear(){generation++;owner=null;observations.clear();closeDetail(false);if(root){root.hidden=true;content.replaceChildren();search.value='';priority.value='';status.textContent='';}document.getElementById('adcAdminFormsTab')?.removeAttribute('aria-current');}
 async function authorize(){
  const ticket=generation,request=++authorizationRequest,auth=window.adcAuth;
  try{
   if(auth?.mode!=='supabase'){clear();return false;}
   await auth.ready;const user=await auth.user();if(ticket!==generation||request!==authorizationRequest)return false;
   if(!user?.id||!auth.isAdminUser(user)||(owner&&owner!==user.id)){clear();return false;}
   owner=user.id;return true;
  }catch{if(ticket===generation&&request===authorizationRequest)clear();return false;}
 }
 function routeView(record){
  const section=node('section',undefined,'adc-admin-route');section.append(node('h3','Mi trámite paso a paso'));
  const reason=routeNames[record.name]||record.name,route=window.adcAdminRouteInventory?.get?.(reason);
  if(!route){section.append(node('p','Recorrido pendiente de relevar. Formularios, documentación y orden por verificar.'));if(record.order===6)section.append(node('p','Variante o continuidad: falta identificar el procedimiento principal. No se asocia automáticamente al artículo 347.'));return section;}
  section.append(node('p','Recorrido implementado en ADC · La asociación y vigencia documental requieren revisión administrativa. Los pasos no indican avance del desarrollo ni presentación del docente.'));
  section.append(node('p','Orden tomado del recorrido actual de ADC. Seleccioná un paso para consultar su detalle.','adc-admin-route-origin'));
  const variants=node('div'),selectLabel=node('label','Variante del recorrido'),select=node('select');select.setAttribute('aria-label','Variante del recorrido');
  select.add(new Option('Primera solicitud','first'));
  if(['Enfermedad de largo tratamiento','Enfermedad de un miembro del grupo familiar','Prórroga de licencia por razones de salud'].includes(reason))select.add(new Option('Prórroga / continuidad','extension'));
  selectLabel.append(select);if(select.options.length>1)section.append(selectLabel);section.append(variants);
  function paint(){
   variants.replaceChildren();const steps=route.variants[select.value],list=node('ol',undefined,'adc-admin-route-steps'),info=node('div',undefined,'adc-admin-route-info');info.setAttribute('aria-live','polite');
   function show(step,button){
    for(const item of list.querySelectorAll('button'))item.setAttribute('aria-pressed',String(item===button));
    const kind=step.kind==='form'?'Formulario ADC':step.kind==='external-step'?'Gestión externa':'Documentación externa';
    info.replaceChildren(node('h4',step.label),node('p',kind),node('p',step.note),node('p',`Referencia registrada en ADC: ${step.source||'Pendiente de relevar'}`),node('p',step.normativePending?'Aplicación condicional · requisito pendiente de verificar.':'Verificación administrativa de requisitos: pendiente.'));
   }
   steps.forEach((step,i)=>{const item=node('li'),button=node('button',undefined,'alt');button.type='button';button.setAttribute('aria-pressed','false');button.append(node('span',String(i+1),'adc-admin-route-number'),node('strong',step.code||step.label),node('small',step.label),node('small',step.kind==='form'?'Formulario ADC':step.kind==='external-step'?'Gestión externa':'Documento externo'));button.onclick=()=>show(step,button);item.append(button);list.append(item);});
   variants.append(list,info);if(steps.length)show(steps[0],list.querySelector('button'));
  }select.onchange=paint;paint();return section;
 }
 function detail(record,trigger){
  if(!owner)return;
  if(dialog?.dataset.reasonId===record.id){closeDetail();return;}
  closeDetail(false);returnDetailFocus=true;
  const inline=detailMode==='inline',originRow=trigger.closest('tr');
  dialog=node(inline?'section':'dialog',undefined,'adc-admin-forms-detail');dialog.dataset.reasonId=record.id;dialog.id='adcAdminFormsDetail';dialog.setAttribute('aria-labelledby','adcAdminFormsDetailTitle');if(inline)dialog.setAttribute('role','region');
  const title=node('h2',record.name);title.id='adcAdminFormsDetailTitle';title.tabIndex=-1;
  const close=node('button',inline?'Cerrar despliegue':'Cerrar');close.type='button';close.onclick=()=>closeDetail();
  const notesLabel=node('label','Observaciones'),notes=node('textarea');notes.rows=5;notes.maxLength=20000;notes.value=observations.get(record.id)||'';notes.setAttribute('aria-describedby','adcAdminObservationHelp');notesLabel.append(notes);
  const notesHelp=node('p','El borrador se conserva en este navegador. Guardá las observaciones para recuperarlas con tu cuenta en otros dispositivos. No incluyas datos médicos personales.');notesHelp.id='adcAdminObservationHelp';
  const noteStatus=node('p','Consultando observaciones…');noteStatus.setAttribute('role','status');noteStatus.dataset.adminNoteStatus='';
  const save=node('button','Guardar observaciones');save.type='button';save.disabled=true;
  const review=node('button','Revisar versión remota','alt');review.type='button';review.hidden=true;
  const history=node('details'),historyTitle=node('summary','Versiones anteriores');history.append(historyTitle);
  const account=owner,ticket=generation,host=dialog,current=()=>account===owner&&ticket===generation&&host.isConnected;
  let note={body:notes.value,revision:0,pending:true},ready=false;
  const message=error=>['PGRST202','42883','42P01'].includes(error?.code)?'El guardado administrativo está pendiente de habilitación. El borrador local se conserva.':String(error?.message||'No se pudo confirmar el guardado.');
  function showHistory(remote){history.replaceChildren(historyTitle);for(const previous of remote.history||[]){const item=node('details'),heading=node('summary',`Revisión ${previous.revision} · ${new Date(previous.updatedAt).toLocaleString('es-AR')}`),text=node('pre',previous.body);item.append(heading,text);history.append(item);}history.hidden=!remote.history?.length;}
  notes.disabled=true;
  async function load(){
   try{const loaded=await window.adcAdminNotes.load(account,record.id,current);if(!current())return;
    note=loaded.note;notes.value=note.body;observations.set(record.id,note.body);ready=true;notes.disabled=false;save.disabled=loaded.conflict||!note.pending;review.hidden=!loaded.conflict;
    noteStatus.textContent=loaded.conflict?'Otra sesión modificó estas observaciones. Revisá ambas versiones antes de guardar.':note.pending?'Borrador local pendiente de guardar en tu cuenta.':`Observaciones recuperadas de tu cuenta · Revisión ${note.revision}`;showHistory(loaded.remote);
   }catch(error){if(!current())return;try{note=window.adcAdminNotes.read(account,record.id)||note;notes.value=note.body;notes.disabled=false;}catch{}noteStatus.textContent=message(error);review.hidden=false;}
  }
  notes.oninput=()=>{if(!current())return;observations.set(record.id,notes.value);note={...note,body:notes.value,pending:true};try{window.adcAdminNotes.draft(account,record.id,note);noteStatus.textContent='Borrador conservado en este navegador. Guardá para sincronizar con tu cuenta.';save.disabled=!ready||!review.hidden;}catch(error){save.disabled=true;noteStatus.textContent=message(error);}};
  save.onclick=async()=>{if(!current()||!ready)return;save.disabled=true;notes.disabled=true;review.hidden=true;
   try{const saved=await window.adcAdminNotes.save(account,record.id,note);if(!current())return;note=saved;noteStatus.textContent=`Guardado y verificado en tu cuenta · ${new Date(note.updatedAt).toLocaleString('es-AR')}`;}
   catch(error){if(!current())return;noteStatus.textContent=message(error);review.hidden=false;}
   finally{if(current()){notes.disabled=false;save.disabled=!review.hidden||!note.pending;}}
  };
  review.onclick=async()=>{
   review.disabled=true;ready=false;save.disabled=true;try{const remote=await window.adcAuth.adminNotes.get(account,record.id);if(!current())return;
    const comparison=node('section'),remoteText=node('pre',remote.body),keep=node('button','Revisé ambas versiones: conservar mi texto para guardar');keep.type='button';
    comparison.append(node('h4',`Versión remota · Revisión ${remote.revision}`),remoteText,keep);review.after(comparison);review.hidden=true;
    keep.onclick=()=>{if(!current())return;note={...note,body:notes.value,revision:remote.revision,pending:true};try{window.adcAdminNotes.draft(account,record.id,note);ready=true;save.disabled=false;comparison.remove();noteStatus.textContent='Revisión comparada. Podés combinar el texto y pulsar Guardar observaciones.';}catch(error){noteStatus.textContent=message(error);}};
    showHistory(remote);
   }catch(error){if(current())noteStatus.textContent=message(error);}finally{review.disabled=false;}
  };
  dialog.append(title,node('p',`${record.id} · ${record.priority} · Pendiente`),node('p','Categoría legal y referencia normativa: pendientes de verificar.'),routeView(record),notesLabel,notesHelp,noteStatus,save,review,history,close);
  let expandedRow;
  dialog.addEventListener('close',()=>{host.remove();expandedRow?.remove();trigger.setAttribute('aria-expanded','false');originRow?.classList.remove('is-expanded');if(dialog===host)dialog=null;if(returnDetailFocus&&!root.hidden&&trigger.isConnected)trigger.focus();},{once:true});
  trigger.setAttribute('aria-expanded','true');originRow?.classList.add('is-expanded');
  if(inline){expandedRow=node('tr',undefined,'adc-admin-expanded-row');const cell=node('td');cell.colSpan=4;cell.append(host);expandedRow.append(cell);originRow.after(expandedRow);title.style.scrollMarginTop=((document.querySelector('.adc-start-header')?.offsetHeight||0)+16)+'px';title.focus({preventScroll:true});title.scrollIntoView({block:'nearest'});host.onkeydown=event=>{if(event.key==='Escape'){event.preventDefault();closeDetail();}};}
  else{document.body.append(dialog);dialog.showModal();close.focus();}
  load();
 }
 function progressView(record){
  const route=window.adcAdminRouteInventory?.get?.(routeNames[record.name]||record.name),steps=route?.variants.first||[],box=node('div',undefined,'adc-admin-progress');
  box.setAttribute('role','img');box.setAttribute('aria-label',steps.length?`${steps.length} pasos en el recorrido; avance pendiente de evaluar`:'Recorrido pendiente de relevar');
  const scale=node('div',undefined,'adc-admin-progress-scale'),track=node('div',undefined,'adc-admin-progress-track');
  steps.forEach((step,i)=>{const point=node('span',undefined,'adc-admin-progress-point');point.title=`Paso ${i+1}: ${step.label} · Pendiente de evaluación`;point.append(node('span',undefined,'adc-admin-progress-dot'),node('span',String(i+1),'adc-admin-progress-index'));track.append(point);});
  if(!steps.length)track.classList.add('is-empty');scale.append(node('span','0%'),track,node('span','100%'));box.append(scale,node('small',steps.length?`${steps.length} pasos · Avance por evaluar`:'Recorrido pendiente de relevar'));return box;
 }
 async function openWorkflow(record,button){
  if(!owner||button.disabled)return;
  const uid=owner,ticket=generation,reason=routeNames[record.name]||record.name;button.disabled=true;
  try{
   const user=await window.adcAuth.user();if(ticket!==generation||owner!==uid)return;
   if(user?.id!==uid||!window.adcAuth.isAdminUser(user)){clear();return;}
   if(!window.adcAdminRouteInventory?.get?.(reason)||!window.adcMT2Tabs?.startReason?.(reason,button))status.textContent='No se pudo abrir el recorrido. Revisá los avisos de guardado o la sesión activa e intentá nuevamente.';
  }catch(error){if(ticket===generation&&owner===uid)status.textContent=`No se pudo abrir el recorrido: ${error.message}`;}
  finally{if(ticket===generation&&owner===uid&&button.isConnected)button.disabled=false;}
 }
 function render(){
  if(!owner)return;closeDetail(false);content.replaceChildren();
  const query=normalize(search.value.trim()),rows=records.filter(r=>{const aliases=window.adcOL01ExplorerCatalog?.resolve?.(routeNames[r.name]||r.name)?.searchAliases||[];return (!priority.value||r.priority===priority.value)&&normalize([r.name,r.id,...aliases].join(' ')).includes(query);});
  status.textContent=`${rows.length} de ${records.length} gestiones`;
  if(!rows.length){content.append(node('p','No hay gestiones que coincidan con la búsqueda.'));return;}
  const table=node('table'),caption=node('caption','Prioridades operativas propuestas · Lista inicial'),head=node('thead'),header=node('tr');
  const labels=['Orden','Prioridad','Motivo / gestión','Progreso'];
  for(const label of labels){const th=node('th',label);th.scope='col';header.append(th);}head.append(header);table.append(caption,head);
  const body=node('tbody');
  for(const record of rows){const tr=node('tr');tr.dataset.adminLicense=record.id;
   const open=node('button',record.name,'adc-admin-reason');open.type='button';open.setAttribute('aria-label',`Ver gestión: ${record.name}`);open.setAttribute('aria-expanded','false');open.setAttribute('aria-controls','adcAdminFormsDetail');open.onclick=()=>detail(record,open);
   const launch=node('button',String(record.order),'adc-admin-launch');launch.type='button';launch.dataset.adminWorkflow=record.id;
   launch.disabled=!window.adcAdminRouteInventory?.get?.(routeNames[record.name]||record.name);launch.title=launch.disabled?'Recorrido pendiente de relevar':'Ir a Mi trámite paso a paso';launch.setAttribute('aria-label',`${launch.title}: ${record.name}`);launch.onclick=()=>openWorkflow(record,launch);
   [record.order,record.priority,record.name,''].forEach((value,i)=>{const cell=node('td');cell.dataset.label=labels[i];if(i===0)cell.append(launch);else if(i===1)cell.append(node('span',value,`adc-admin-priority ${record.priority.toLowerCase()}`));else if(i===2)cell.append(open);else if(i===3)cell.append(progressView(record));else cell.textContent=value;tr.append(cell);});
   tr.onclick=event=>{if(event.target.closest('button,a,input,textarea,select,summary'))return;if(event.target.closest('td')===tr.firstElementChild){if(!launch.disabled)launch.click();return;}open.click();};body.append(tr);
  }table.append(body);content.append(table);
 }
 document.addEventListener('DOMContentLoaded',()=>{
  const wrap=document.querySelector('body > .wrap'),nav=window.adcNavigation;if(!wrap||!nav)return;
  root=node('section',undefined,'card adc-admin-forms');root.id='adcAdminForms';root.hidden=true;root.dataset.adcStudioUi='';root.setAttribute('aria-labelledby','adcAdminFormsTitle');
  const title=node('h2','Formularios');title.id='adcAdminFormsTitle';title.tabIndex=-1;
  root.append(title,node('p','Control de desarrollo de licencias · ADM-LIC-01','adc-admin-forms-subtitle'),node('p','Planificación interna del desarrollo de ADC. Prioridades operativas propuestas; no representan una estadística oficial de frecuencia.'),node('p','Consultá los recorridos actuales y guardá las observaciones en tu cuenta para continuar desde otros dispositivos.'));
  const summary=node('div',undefined,'adc-activity-grid adc-admin-forms-summary');
  for(const [label,value] of [['Total de gestiones',String(records.length)],['Pendientes',String(records.length)],['En desarrollo','0'],['En pruebas','0'],['Finalizadas','0'],['Progreso general','0 %']]){const card=node('article',undefined,'adc-activity-card');card.append(node('h3',label),node('strong',value));summary.append(card);}root.append(summary);
  const resume=node('section',undefined,'adc-activity-card');resume.append(node('h3','Continuar donde quedé'),node('p','Todavía no hay actividad registrada.'));root.append(resume);
  const filters=node('div',undefined,'adc-activity-filters'),searchLabel=node('label','Buscar motivo o código');search=node('input');search.type='search';search.placeholder='Motivo o código interno';searchLabel.append(search);
  const priorityLabel=node('label','Prioridad');priority=node('select');priority.setAttribute('aria-label','Prioridad');for(const [value,label] of [['','Todas las prioridades'],['P1','P1 · Alta'],['P2','P2 · Media'],['P3','P3 · Posterior']])priority.add(new Option(label,value));priorityLabel.append(priority);filters.append(searchLabel,priorityLabel);root.append(filters);
  const modes=node('fieldset',undefined,'adc-admin-detail-modes');modes.append(node('legend','Al presionar una fila'));
  for(const [value,text] of [['inline','Prueba A · Desplegar debajo de la fila'],['popup','Prueba B · Ventana popup']]){const label=node('label'),radio=node('input');radio.type='radio';radio.name='adcAdminDetailMode';radio.value=value;radio.checked=detailMode===value;radio.onchange=()=>{if(radio.checked){closeDetail(false);detailMode=value;}};label.append(radio,node('span',text));modes.append(label);}root.append(modes,node('p','Presioná el número para ir al recorrido en Trámite Nuevo. El resto de la fila abre el detalle administrativo.','adc-admin-progress-legend'),node('p','Los círculos representan los pasos del recorrido. Naranja: avance pendiente de evaluación.','adc-admin-progress-legend'));
  status=node('p');status.setAttribute('role','status');status.setAttribute('aria-live','polite');content=node('div',undefined,'adc-admin-forms-table');root.append(status,content);wrap.append(root);
  search.oninput=render;priority.onchange=render;
  nav.registerGuard(next=>next==='admin-forms'&&!owner?false:undefined);
  nav.onNavigate(next=>{const show=next==='admin-forms'&&Boolean(owner);root.hidden=!show;const button=document.getElementById('adcAdminFormsTab');if(show){render();button?.setAttribute('aria-current','page');root.style.scrollMarginTop=((document.querySelector('.adc-start-header')?.getBoundingClientRect().height||0)+16)+'px';root.scrollIntoView({block:'start'});title.focus({preventScroll:true});}else{button?.removeAttribute('aria-current');closeDetail(false);}});
  window.addEventListener('adc:account-locked',clear);
  window.addEventListener('adc:auth-changed',event=>{
   const detail=event.detail||{};
   if(detail.event==='SIGNED_OUT'||detail.isAdmin===false||(owner&&'userId' in detail&&detail.userId!==owner)){clear();return;}
   if(owner)authorize();
  });
  window.adcAdminForms=Object.freeze({async open(){if(!await authorize())return false;if(nav.current()==='admin-forms'&&!root.hidden)return true;return nav.go('admin-forms');}});
 },{once:true});
})();
