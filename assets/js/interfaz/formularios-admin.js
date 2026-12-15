// ADM-LIC-01 · Fase 1: inventario operativo de consulta, sin persistencia.
(()=>{
 'use strict';
 const names=[
  'Enfermedad o lesión común','Enfermedad de largo tratamiento','Atención de familiar enfermo','Licencia por examen','Maternidad / gravidez',
  'Prórroga o continuidad de licencia médica','Procedimiento excepcional por salud, artículo 347','Matrimonio del docente','Duelo familiar','Nacimiento de hijo','Asuntos particulares','Adopción',
  'Estudio o perfeccionamiento','Concurso de oposición','Donación de sangre','Citación judicial','Violencia de género','Violencia laboral','Representación gremial','Representación mutual','Fuerza mayor o grave asunto de familia','Controles médicos preventivos','Lactancia','Natalicio del docente','Donación de órganos','Donación de plasma','Otros permisos o inasistencias previstos en el régimen docente'
 ];
 names.push('Inasistencias (justificada)','Inasistencias (injustificada)');
 const records=names.map((name,i)=>Object.freeze({id:`ADM-LIC-${String(i+1).padStart(3,'0')}`,order:i+1,priority:i<5?'P1':i<12?'P2':'P3',name}));
 const routeNames={'Atención de familiar enfermo':'Enfermedad de un miembro del grupo familiar','Licencia por examen':'Exámenes','Procedimiento excepcional por salud, artículo 347':'Prórroga de licencia por razones de salud'};
 const normalize=value=>String(value).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const node=(tag,text,className)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(className)n.className=className;return n;};
 let root,content,status,search,priority,owner=null,generation=0,dialog;
 const observations=new Map();
 function clear(){generation++;owner=null;observations.clear();if(root){root.hidden=true;content.replaceChildren();search.value='';priority.value='';status.textContent='';}if(dialog){const previous=dialog;dialog=null;previous.close();previous.remove();}document.getElementById('adcAdminFormsTab')?.removeAttribute('aria-current');}
 async function authorize(){
  const previousOwner=owner,previousNotes=new Map(observations);clear();const ticket=generation,auth=window.adcAuth;
  try{if(auth?.mode!=='supabase')return false;await auth.ready;const user=await auth.user();if(ticket!==generation||!user?.id||!auth.isAdminUser(user))return false;owner=user.id;if(previousOwner===owner)for(const [key,value] of previousNotes)observations.set(key,value);return true;}catch{return false;}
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
  dialog=node('dialog',undefined,'adc-admin-forms-detail');dialog.setAttribute('aria-labelledby','adcAdminFormsDetailTitle');
  const title=node('h2',record.name);title.id='adcAdminFormsDetailTitle';
  const close=node('button','Cerrar');close.type='button';close.onclick=()=>dialog.close();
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
   try{const loaded=await window.adcAdminNotes.load(account,record.id);if(!current())return;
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
  dialog.addEventListener('close',()=>{host.remove();if(dialog===host)dialog=null;if(!root.hidden){const row=trigger.closest('tr');if(row?.children[8])row.children[8].textContent=observations.get(record.id)?'Con observaciones':'Sin notas';trigger.focus();}},{once:true});document.body.append(dialog);dialog.showModal();close.focus();load();
 }
 function render(){
  if(!owner)return;content.replaceChildren();
  const query=normalize(search.value.trim()),rows=records.filter(r=>(!priority.value||r.priority===priority.value)&&normalize(`${r.name} ${r.id}`).includes(query));
  status.textContent=`${rows.length} de ${records.length} gestiones`;
  if(!rows.length){content.append(node('p','No hay gestiones que coincidan con la búsqueda.'));return;}
  const table=node('table'),caption=node('caption','Prioridades operativas propuestas · Lista inicial'),head=node('thead'),header=node('tr');
  const labels=['Orden','Prioridad','Motivo / gestión','Categoría legal','Referencia normativa','Estado','Progreso','Última modificación','Notas','Detalle'];
  for(const label of labels){const th=node('th',label);th.scope='col';header.append(th);}head.append(header);table.append(caption,head);
  const body=node('tbody');
  for(const record of rows){const tr=node('tr');tr.dataset.adminLicense=record.id;
   const values=[record.order,record.priority,record.name,'Por verificar','Por verificar','Pendiente','0 %','Sin actividad',observations.get(record.id)?'Con observaciones':'Sin notas'];
   values.forEach((value,i)=>{const cell=node('td');cell.dataset.label=labels[i];if(i===1)cell.append(node('span',value,`adc-admin-priority ${record.priority.toLowerCase()}`));else cell.textContent=value;tr.append(cell);});
   const cell=node('td');cell.dataset.label='Detalle';const open=node('button','Abrir detalle','alt');open.type='button';open.setAttribute('aria-label',`Abrir detalle: ${record.name}`);open.onclick=()=>detail(record,open);cell.append(open);tr.append(cell);body.append(tr);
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
  status=node('p');status.setAttribute('role','status');status.setAttribute('aria-live','polite');content=node('div',undefined,'adc-admin-forms-table');root.append(status,content);wrap.append(root);
  search.oninput=render;priority.onchange=render;
  nav.registerGuard(next=>next==='admin-forms'&&!owner?false:undefined);
  nav.onNavigate(next=>{const show=next==='admin-forms'&&Boolean(owner);root.hidden=!show;const button=document.getElementById('adcAdminFormsTab');if(show){render();button?.setAttribute('aria-current','page');root.style.scrollMarginTop=((document.querySelector('.adc-start-header')?.getBoundingClientRect().height||0)+16)+'px';root.scrollIntoView({block:'start'});title.focus({preventScroll:true});}else{button?.removeAttribute('aria-current');if(dialog)dialog.close();}});
  window.addEventListener('adc:account-locked',clear);window.addEventListener('adc:auth-changed',clear);
  window.adcAdminForms=Object.freeze({async open(){if(!await authorize())return false;return nav.go('admin-forms');}});
 },{once:true});
})();
