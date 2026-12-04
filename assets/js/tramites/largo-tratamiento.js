// TRA-01: exclusivamente largo tratamiento. Seguimiento declarado, sólo local por cuenta.
// No contiene diagnósticos, certificados, archivos clínicos ni integración con SIE.
(()=>{
 'use strict';
 const reason='Enfermedad de largo tratamiento',title='Enfermedad por largo tratamiento';
 const key='adc_tra01_largo_v1'; // adcUserStorage: sólo local; nunca syncable.
 const sources={
  manual:{label:'Instructivo Docente de Reconocimientos Médicos · págs. 4–8',url:'https://ele.chaco.gob.ar/pluginfile.php/1195572/mod_resource/content/2/Instructivo%20Docente%20Reconocimientos%20Medicos.pdf',note:'Consultado el 03/12/2026. Fecha de emisión y vigencia operativa por confirmar.'},
  catalog:{label:'Catálogo real de ADC',note:'Verifica disponibilidad y denominación, no obligatoriedad para esta licencia.'}
 };
 const requirements=[
  {id:'dl01',group:'A',formId:'dl01',workflowStep:true,label:'DL-01 · Licencias y permisos',rule:'Bloqueado · encuadre oficial pendiente de confirmar',source:'catalog',note:'Será el primer formulario del recorrido. La generación no está habilitada para Enfermedad de largo tratamiento hasta confirmar su motivo y código oficiales.'},
  {id:'note',group:'A',label:'Nota de solicitud de licencia',rule:'Pendiente de verificación',source:'catalog',note:'Sin generador específico en ADC. Confirmá si corresponde y preparala externamente sólo si te la solicitan.'},
  {id:'ol01',group:'A',formId:'ol01',label:'OL-01 · Solicitud de licencia',rule:'Pendiente de verificación',source:'catalog',note:'Confirmar exigencia en el circuito vigente.'},
  {id:'dj01',group:'A',formId:'dj01',label:'DJ-01 · Declaración jurada de cargos',rule:'Pendiente de verificación',source:'catalog',note:'Incluye cargos y horarios. No se modifica la plantilla ni el perfil.'},
  {id:'dj02',group:'A',formId:'dj02',label:'DJ-02 · Declaración jurada de licencias',rule:'Pendiente de verificación',source:'catalog',note:'Sólo antecedentes confirmados. Esta solicitud no se incorpora automáticamente.'},
  {id:'sr01',group:'A',formId:'sr01',label:'SR-01 · Reconocimiento médico',rule:'Pendiente de verificación',source:'catalog',note:'Confirmar si corresponde formulario en papel frente al circuito digital.'},
  {id:'certificate',group:'B',label:'Certificado médico actualizado',rule:'Obligatorio verificado en el instructivo consultado',source:'manual',note:'Página 8. Vigencia operativa por confirmar. Obtenelo y presentalo por el canal oficial; no lo adjuntes en ADC.',required:true},
  {id:'support',group:'B',label:'Antecedentes y estudios médicos pertinentes',rule:'Condicional',source:'manual',note:'Página 8: documentación que respalde la licencia. La lista concreta depende del caso y del requerimiento oficial. No se exige aquí una historia clínica completa.'},
  {id:'notify',group:'C',label:'Comunicar la necesidad a la institución',rule:'Procedimiento documentado',source:'manual',note:'Página 4: docente, por la vía institucional, en la primera hora de labor. Confirmar instrucciones vigentes.',required:true},
  {id:'request',group:'C',label:'Escuela: iniciar solicitud de reconocimiento médico',rule:'Procedimiento documentado',source:'manual',note:'Página 4: dirección, vicedirección o secretaría inicia en SIE. Confirmá con tu institución que la solicitud fue creada.',required:true},
  {id:'complete',group:'C',label:'Docente: completar y enviar su parte en SIE',rule:'Procedimiento documentado',source:'manual',note:'Página 5: verificar datos, domicilio y contacto; adjuntar documentación en SIE y enviar. ADC no realiza este envío.',required:true},
  {id:'review',group:'C',label:'Autoridad médica: evaluación y dictamen',rule:'Condicional',source:'manual',note:'Páginas 6–7: URM evalúa, observa, emite dictamen o deriva a junta médica cuando corresponda. Revisá las novedades en el canal oficial.'}
 ];
 const kinds={first:'Solicitar la licencia por primera vez',extension:'Solicitar una prórroga o continuidad',continue:'Consultar o continuar una solicitud iniciada'};
 document.addEventListener('DOMContentLoaded',()=>{
  const root=document.getElementById('adcTramites2'),wrap=document.querySelector('body > .wrap');
  if(!root||!window.adcTra01Panel)return;
  let db=null,active=false,opening=false,locked=false,readError=false,scope=null,panel=null,currentForm=null,dl01WarningTrigger=null;
  const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
  const btn=(text,run)=>{const n=el('button',text);n.type='button';n.onclick=run;return n;};
  const view=el('section',undefined,'adc-long-view');view.id='adcLongTreatment';view.hidden=true;
  const side=el('aside',undefined,'adc-long-side');side.id='adcLongTreatmentSide';side.hidden=true;
  const recent=el('section',undefined,'mt2-dl01-sidebar');recent.append(el('h3','Trámites realizados recientemente'));
  const recentList=el('div');recent.append(recentList);side.append(recent);
  const output=el('section',undefined,'mt2-dl01-sidebar');output.hidden=true;
  const dl01Warning=el('dialog',undefined,'adc-long-warning-dialog');
  dl01Warning.setAttribute('role','alertdialog');
  dl01Warning.setAttribute('aria-labelledby','adcLongDL01WarningTitle');
  dl01Warning.setAttribute('aria-describedby','adcLongDL01WarningMessage');
  const warningHeading=el('div',undefined,'mt2-dialog-heading');
  const warningTitle=el('h2','DL-01 pendiente de verificación');warningTitle.id='adcLongDL01WarningTitle';
  const warningClose=btn('×',()=>dl01Warning.close());warningClose.className='mt2-dialog-close';warningClose.setAttribute('aria-label','Cerrar aviso');
  warningHeading.append(warningTitle,warningClose);
  const warningBody=el('div',undefined,'mt2-question');
  const warningMessage=el('p','El encuadre oficial de DL-01 para Enfermedad de largo tratamiento aún no está confirmado en ADC. Para evitar generar un documento con un motivo incorrecto, no se abrirá el generador. Verificá el motivo y el código vigentes con tu institución o Reconocimientos Médicos.');warningMessage.id='adcLongDL01WarningMessage';
  warningBody.append(warningMessage);
  const warningFooter=el('div',undefined,'mt2-dialog-footer');
  const warningDismiss=btn('Entendido',()=>dl01Warning.close());warningDismiss.className='mt2-open';warningFooter.append(warningDismiss);
  dl01Warning.append(warningHeading,warningBody,warningFooter);
  dl01Warning.addEventListener('close',()=>{const trigger=dl01WarningTrigger;dl01WarningTrigger=null;trigger?.focus?.({preventScroll:true});});
  const status=el('p',undefined,'adc-long-status');status.setAttribute('role','status');status.setAttribute('aria-live','polite');
  const sideStatus=status.cloneNode();side.append(sideStatus);
  new MutationObserver(()=>{sideStatus.textContent=status.textContent;}).observe(status,{childList:true,characterData:true,subtree:true});
  const heading=el('h2',title);heading.tabIndex=-1;
  const intro=el('p','Vamos a ayudarte a organizar la documentación necesaria para solicitar esta licencia y realizar el seguimiento de tu trámite');
  const content=el('div');view.append(heading,intro,status,content);root.append(view,dl01Warning);wrap.append(side);
  const storage=()=>window.adcUserStorage;
  const current=()=>db?.items.find(item=>item.id===db.current);
  function valid(data){
   return data?.version===1&&typeof data.current==='string'&&Array.isArray(data.items)&&data.items.length<=100&&data.items.every(s=>typeof s.id==='string'&&Object.hasOwn(kinds,s.kind)&&s.tasks&&typeof s.tasks==='object'&&!Array.isArray(s.tasks)&&s.posts&&typeof s.posts==='object'&&!Array.isArray(s.posts)&&typeof s.createdAt==='string'&&Object.values(s.tasks).every(t=>t&&typeof t==='object'&&!Array.isArray(t)));
  }
  function load(){
   if(locked)return false;
   if(db&&scope===storage()?.scope?.())return true;
   try{
    if(!storage()||storage().syncable(key))throw Error('El seguimiento requiere almacenamiento local aislado.');
    scope=storage().scope?.();const raw=storage().getItem(key);db=raw===null?{version:1,current:'',items:[]}:JSON.parse(raw);
    if(!valid(db)||db.current&&!current())throw Error('El recorrido guardado tiene un formato incompatible. No se reemplazó.');
    readError=false;return true;
   }catch(error){db=null;readError=true;status.textContent='No se pudo leer el seguimiento. '+error.message;return false;}
  }
  function update(change){
   if(locked||readError||!load())return false;
   const before=structuredClone(db);
   try{change();const raw=JSON.stringify(db);storage().setItem(key,raw);if(storage().getItem(key)!==raw)throw Error('No se confirmó la escritura.');status.textContent='Seguimiento guardado sólo en este dispositivo y cuenta. No acredita presentación ni otorgamiento.';render();return true;}
   catch(error){db=before;status.textContent='No se pudo guardar. El estado anterior se conserva. '+error.message;render();return false;}
  }
  function newRecord(kind){
   return update(()=>{if(db.items.length>=100)throw Error('Se alcanzó el límite local de recorridos conservados.');const id=crypto.randomUUID();db.items.push({id,kind,workflowVersion:2,createdAt:new Date().toISOString(),posts:{},tasks:{},submitted:false});db.current=id;});
  }
  function task(id){return current()?.tasks[id]||{};}
  const included=r=>r.required||(r.workflowStep===true&&current()?.workflowVersion===2)||task(r.id).included===true;
  const done=r=>r.formId?task(r.id).prepared===true:task(r.id).done===true;
  const tasks=()=>requirements.filter(included);
  const postsReady=()=>{
   const schools=typeof inst==='undefined'?[]:inst;
   const available=new Set(schools.flatMap(i=>(i.entries||[]).map((e,n)=>String(i.id)+':'+(e.djUid||n))));
   const posts=Object.entries(current()?.posts||{}).filter(([,p])=>p.included);
   return posts.length>0&&posts.every(([id,p])=>available.has(id)&&['Titular','Interino','Suplente'].includes(p.revista));
  };
  const prepared=()=>Boolean(current()&&postsReady()&&tasks().every(done));
  function journeyStatus(){return current()?.submitted?'Pendiente de resolución (presentación declarada)':prepared()?'Preparación completada · sin presentación declarada':'En preparación';}
  function setTask(id,field,value){return update(()=>{const s=current();s.tasks[id]={...s.tasks[id],[field]:value};if(!prepared())s.submitted=false;});}
  function source(parent,id){const s=sources[id];const p=el('p',undefined,'adc-long-source');if(s.url){const a=el('a',s.label);a.href=s.url;a.target='_blank';a.rel='noopener noreferrer';p.append(a);}else p.append(s.label);p.append(' · '+s.note);parent.append(p);}
  function show(){
   const v=window.adcNavigation.current();const inDocs=active&&currentForm&&['ol01','dj','dj02','official'].includes(v);
   const inGuide=active&&v==='tramites2';
   view.hidden=!inGuide;root.classList.toggle('adc-long-open',inGuide);side.hidden=!(inGuide||inDocs);
   document.body.toggleAttribute('data-adc-long-active',inGuide||inDocs);output.hidden=!inDocs;
  }
  function returnToGuide(){if(window.adcNavigation.go('tramites2')===false)return false;currentForm=null;show();render();heading.focus();return true;}
  function showDL01Warning(trigger=document.activeElement){
   if(active&&currentForm){if(!returnToGuide())return;dl01WarningTrigger=heading;}
   else dl01WarningTrigger=trigger;
   if(!dl01Warning.open)dl01Warning.showModal();
   warningDismiss.focus({preventScroll:true});
  }
  function openForm(r){
   if(r.id==='dl01'){showDL01Warning();return;}
   if(!included(r)){status.textContent='Confirmá primero si tu institución solicitó este documento. Su obligatoriedad sigue pendiente de verificación.';return;}
   opening=true;
   try{if(!window.adcMT2Documents.open(r.formId,{reason,trigger:document.activeElement})){status.textContent='No se pudo abrir el formulario. Revisá los avisos del documento activo.';return;}currentForm=r;active=true;show();renderOutput();}
   finally{opening=false;}
  }
  function openTask(r){if(r.formId)openForm(r);else {if(returnToGuide())view.querySelector('[data-long-requirement="'+r.id+'"]')?.scrollIntoView({block:'center'});}}
  function confirmTask(r){
   if(r.id==='dl01'){showDL01Warning();return;}
   if(!done(r)&&!confirm(r.formId?'¿Confirmás que preparaste este documento? No acredita descarga, impresión ni presentación.':'¿Confirmás que completaste este paso externo? ADC no verifica su realización.'))return;
   setTask(r.id,r.formId?'prepared':'done',!done(r));
  }
  function renderOutput(){
   output.replaceChildren();if(!currentForm)return;const r=currentForm;
   output.append(el('h3',r.label),el('p','Las salidas pertenecen al formulario. La descarga o impresión no confirma entrega.'));
   for(const [label,pattern] of [['Imprimir ahora',/^Imprimir/i],['Descargar PDF',/Descargar.*PDF|Descargar.*Completado|Descargar.*OL-01/i]]){
    output.append(btn(label,()=>{const host={ol01:'#adcOL',dj01:'#dj',dj02:'#dj02',sr01:'#adcOfficialForm'}[r.id];const action=[...(document.querySelector(host)?.querySelectorAll('button,a')||[])].find(n=>pattern.test(n.textContent.trim())&&!n.disabled&&n.getClientRects().length);if(action)action.click();else statusOutput.textContent='Usá la vista previa y las acciones originales del formulario para generar esta salida. No se inició automáticamente.';}));
   }
   output.append(btn(done(r)?'Documento preparado ✓':'Confirmar documento preparado',()=>confirmTask(r)));
   for(const [field,label] of [['download','Confirmar descarga iniciada'],['print','Confirmar impresión solicitada']])output.append(btn(task(r.id)[field]?label+' ✓':label,()=>{if(confirm(label+' por tu declaración. No acredita entrega ni resultado físico.'))setTask(r.id,field,!task(r.id)[field]);}));
   output.append(btn('Continuar al siguiente documento',()=>{const next=tasks().find(x=>x.formId&&x.id!==r.id&&!done(x));if(next)openForm(next);else returnToGuide();}),btn('Volver al recorrido',returnToGuide));
   const statusOutput=el('p');statusOutput.setAttribute('role','status');output.append(statusOutput,el('p','PDF unificado: no disponible en este recorrido.'));
  }
  function renderPosts(host){
   const section=el('section');section.append(el('h3','2 · Revisá instituciones, cargos y situación de revista'),el('p','Se toma una copia de referencia del perfil. Los ajustes de esta gestión no modifican el perfil ni determinan derechos automáticamente.'));
   const schools=typeof inst==='undefined'?[]:inst;
   let count=0;
   for(const school of schools)for(const [index,entry] of (school.entries||[]).entries()){
    count++;const id=String(school.id)+':'+(entry.djUid||index),saved=current().posts[id];const row=el('div',undefined,'adc-long-post');
    const label=el('label'),check=el('input');check.type='checkbox';check.checked=saved?.included===true;
    label.append(check,' '+(school.name||'Institución sin nombre')+' · '+(entry.subject||entry.cargoName||'Cargo sin denominación')+' · '+(entry.course||''));
    const select=el('select');select.setAttribute('aria-label','Situación de revista para '+(school.name||'institución')+' · '+(entry.subject||entry.cargoName||'cargo'));
    select.append(new Option('A confirmar',''),...['Titular','Interino','Suplente'].map(x=>new Option(x,x)));select.value=saved?.revista??entry.revista??'';
    const save=()=>update(()=>{
     const s=current();s.posts[id]={included:check.checked,revista:select.value};s.submitted=false;
     for(const r of requirements.filter(r=>r.formId))if(s.tasks[r.id])s.tasks[r.id].prepared=false;
    });check.onchange=save;select.onchange=save;
    row.append(label,select);section.append(row);
   }
   if(!count)section.append(el('p','Faltan instituciones o cargos en Mi perfil docente.'),btn('Completar Mi perfil docente',()=>window.adcNavigation.go('profile')));
   section.append(el('p','Revisá todos los cargos. Una selección aquí no restringe por sí sola el alcance legal de una licencia por salud. Antigüedad y condiciones de designación requieren comprobación.'),el('p',postsReady()?'Cargos y revista revisados para esta gestión.':'Seleccioná al menos un cargo y confirmá su revista para completar la preparación.'));
   host.append(section);
  }
  function render(){
   content.replaceChildren();recentList.replaceChildren();
   if(!db)return;
   for(const item of [...db.items].reverse().slice(0,10))recentList.append(btn(kinds[item.kind]+' · '+new Date(item.createdAt).toLocaleDateString('es-AR')+(item.submitted?' · Pendiente de resolución':''),()=>{update(()=>{db.current=item.id;});active=true;returnToGuide();}));
   if(!db.items.length)recentList.append(el('p','Sin recorridos guardados para este motivo.'));
   const choose=el('section');choose.append(el('h3','1 · ¿Qué necesitás realizar?'));
   for(const [kind,label] of Object.entries(kinds))choose.append(btn(label,()=>{if(kind==='continue'&&current()){returnToGuide();return;}if(current()&&!confirm('¿Crear otra gestión conservando la anterior?'))return;newRecord(kind);}));
   choose.append(el('p','“Consultar o continuar” retoma el recorrido local seleccionado. Si no hay uno, permite registrar el seguimiento de una solicitud externa; ADC no la consulta.'));content.append(choose);
   const s=current();if(!s){side.querySelector('[data-tra01-panel]')?.setAttribute('hidden','');return;}
   if(s.kind==='extension')content.append(el('p','Continuidad no equivale automáticamente a prórroga del artículo 347. Confirmá el encuadre y la documentación aplicable con tu institución.'));
   content.append(el('p','Gestión: '+kinds[s.kind]+' · '+journeyStatus()));renderPosts(content);
   const docs=el('section');docs.append(el('h3','3 · Documentación y gestiones'),el('p','Los formularios candidatos no se presentan como obligatorios. Cada regla muestra su fuente y alcance. No subas documentación clínica a ADC.'));
   for(const [group,label] of Object.entries({A:'A · Formularios disponibles en ADC y nota candidata',B:'B · Documentación que obtenés externamente',C:'C · Gestiones fuera de ADC'})){
    const block=el('section');block.append(el('h4',label));
    for(const r of requirements.filter(x=>x.group===group)){
     const card=el('article',undefined,'adc-long-requirement');card.dataset.longRequirement=r.id;card.append(el('h4',r.label),el('strong',r.rule),el('p',r.note));source(card,r.source);
     if(!r.required&&!r.workflowStep){const label=el('label'),check=el('input');check.type='checkbox';check.checked=included(r);label.append(check,' '+(r.formId||r.id==='note'?'Mi institución me lo solicitó · incluir en mi preparación':'Me lo solicitaron para este caso · incluir en seguimiento'));check.onchange=()=>setTask(r.id,'included',check.checked);card.append(label);}
     if(r.id==='dl01')card.append(btn('Verificar encuadre oficial',()=>showDL01Warning()));
     else if(included(r)){if(r.formId)card.append(btn('Abrir '+r.label.split(' · ')[0],()=>openForm(r)));card.append(btn(done(r)?'Completado por declaración ✓':'Confirmar '+(r.formId?'documento preparado':'paso externo realizado'),()=>confirmTask(r)));}
     card.append(el('p',r.id==='dl01'?'Generación bloqueada hasta verificar el encuadre oficial':r.formId?[task(r.id).prepared?'Documento preparado':'Documento pendiente',task(r.id).download?'Descarga iniciada (declarada)':'',task(r.id).print?'Impresión solicitada (declarada)':''].filter(Boolean).join(' · '):done(r)?'Realizado por declaración':'Sin confirmación'));block.append(card);
    }
    docs.append(block);
   }
   content.append(docs);
   const follow=el('section');follow.append(el('h3','4 · Presentación y seguimiento'),el('p','Preparación completa no significa presentación ni licencia otorgada. La evaluación y resolución corresponden a la autoridad competente.'));
   const submit=btn(s.submitted?'Retirar declaración de presentación':'Declarar presentación y dejar pendiente de resolución',()=>{if(!s.submitted&&!confirm('¿Confirmás que presentaste la solicitud por el canal oficial? ADC sólo registra tu declaración; no verifica SIE ni el otorgamiento.'))return;update(()=>{current().submitted=!current().submitted;});});submit.disabled=!prepared()&&s.kind!=='continue'&&!s.submitted;follow.append(submit,el('p','NOT-01 y TRA-02: integración futura sin activar. No se registrará automáticamente esta solicitud como licencia confirmada en DJ-02.'),el('p','PDF unificado no disponible. “No corresponde” sólo se asignará cuando exista una justificación verificable; desmarcar un candidato no equivale a ese estado.'));content.append(follow);
   panel=window.adcTra01Panel.ensure({container:side,context:{title,period:kinds[s.kind]},titleId:'adcLongTreatmentProgressTitle',workflow:{
    notice:'Seguimiento declarado. Requisitos pendientes de verificación fuera del progreso hasta incluirlos. No acredita otorgamiento.',
    steps:()=>postsReady()?tasks().map(r=>({...r,kind:r.formId?'form':r.group==='B'?'external-doc':'external-step',note:r.id==='dl01'?'Bloqueado · verificar encuadre oficial':done(r)?'Completado por declaración':'Pendiente',done:done(r)})):[],
    status:journeyStatus,toggle:r=>{if(r.id==='posts'){returnToGuide();view.querySelector('.adc-long-post input')?.focus();}else confirmTask(r);},open:r=>{if(r.id==='posts'){returnToGuide();view.querySelector('.adc-long-post input')?.focus();}else openTask(r);}
   }});panel.hidden=!postsReady();side.append(sideStatus,output);renderOutput();show();
  }
  function deactivate(){active=false;currentForm=null;show();}
  window.adcLongTreatment=Object.freeze({open(){
   if(locked)return false;if(window.adcNavigation.go('tramites2')===false)return false;
   active=true;currentForm=null;window.adcTramiteNavigation?.reason(reason);show();if(load())render();heading.focus({preventScroll:true});return true;
  },deactivate});
  window.adcNavigation.onNavigate(v=>{if(!opening&&v!=='tramites2'&&!currentForm)active=false;show();});
  window.adcMT2Tabs?.onChange(()=>{if(!opening)deactivate();});
  document.addEventListener('click',event=>{if(active&&event.target.closest('[data-adc-tramites-section]'))deactivate();});
  window.addEventListener('adc:account-locked',()=>{locked=true;db=null;content.replaceChildren();recentList.replaceChildren();panel?.remove();deactivate();});
 });
})();
