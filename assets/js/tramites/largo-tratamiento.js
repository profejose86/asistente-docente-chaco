// TRA-01: exclusivamente Enfermedad por largo tratamiento.
// Abre directamente el visor editable oficial del DL-01 con panel lateral «Tu trámite paso a paso».
// Almacenamiento local aislado por cuenta (adc_tra01_largo_v1); sin datos clínicos ni carga de archivos.
(()=>{
 'use strict';
 const reason='Enfermedad de largo tratamiento',title='Enfermedad por largo tratamiento';
 const key='adc_tra01_largo_v1'; // adcUserStorage: sólo local; nunca syncable.
 const STATES=['Pendiente','En preparación','Preparado','Requiere revisión','No corresponde'];
 const sources={
  manual:{label:'Instructivo Docente de Reconocimientos Médicos · págs. 4–8',url:'https://ele.chaco.gob.ar/pluginfile.php/1195572/mod_resource/content/2/Instructivo%20Docente%20Reconocimientos%20Medicos.pdf',note:'Consultado el 03/12/2026. Fecha de emisión y vigencia operativa por confirmar.'},
  nomenclador:{label:'Nomenclador de referencia en ADC (códigos 121–128 · arts. 309-B 2, 331-B, 340-B)',note:'Relevamiento interno pendiente de validación normativa integral.'},
  catalog:{label:'Catálogo real de ADC',note:'Relevamiento sujeto a validación normativa integral.'}
 };
 const DOCUMENTS=[
  {id:'dl01',code:'DL-01',shortTitle:'Disposición de Licencia',label:'DL-01 — Disposición de Licencia',formId:'dl01',kind:'form',source:'nomenclador',allowNotApplicable:false,
   firstNote:'Formulario oficial integrado con precarga automática del Perfil Docente.',
   extensionNote:'Nueva disposición para el período de prórroga; actualizá fechas y haberes.'},
  {id:'ol01',code:'OL-01',shortTitle:'Solicitud de Licencia',label:'OL-01 — Solicitud de Licencia',formId:'ol01',kind:'form',source:'catalog',allowNotApplicable:false,
   firstNote:'Solicitud de licencia en visor oficial de ADC (confirmar exigencia institucional).',
   extensionNote:'Solicitud de continuidad o prórroga en visor oficial de ADC.'},
  {id:'dj01',code:'DJ-01',shortTitle:'Declaración Jurada de Cargos y Horarios',label:'DJ-01 — Declaración Jurada de Cargos y Horarios',formId:'dj01',kind:'form',source:'catalog',allowNotApplicable:false,
   firstNote:'Recupera automáticamente cargos y horarios del Perfil Docente.',
   extensionNote:'Declaración jurada con cargos y horarios vigentes del Perfil Docente.'},
  {id:'note',code:'Nota de solicitud de licencia',shortTitle:'Detalle de documentación presentada',label:'Nota de solicitud de licencia',formId:null,kind:'external-doc',source:'catalog',allowNotApplicable:false,
   firstNote:'Detalla toda la documentación presentada ante la institución.',
   extensionNote:'Detalla la documentación presentada para la prórroga y referencia la gestión previa.'},
  {id:'certificate',code:'Certificado médico',shortTitle:'Constancia médica externa',label:'Certificado médico',formId:null,kind:'external-doc',source:'manual',allowNotApplicable:false,
   firstNote:'Página 8 del instructivo. Se presenta por canal oficial; no se adjunta en ADC.',
   extensionNote:'Certificado médico actualizado para continuidad. No se adjunta en ADC.',
   refTitle:'Certificado médico · Ilustración genérica de referencia'},
  {id:'dictamen',code:'Dictamen médico — SIE',shortTitle:'Evaluación médica oficial en SIE',label:'Dictamen médico — SIE',formId:null,kind:'external-step',source:'manual',allowNotApplicable:false,
   firstNote:'Páginas 4–7: gestión en SIE y evaluación por URM / Junta Médica.',
   extensionNote:'Páginas 4–7: gestión en SIE y dictamen médico para prórroga / continuidad.',
   refTitle:'Dictamen médico en SIE · Ilustración genérica de referencia'}
 ];
 const SIE_STEPS=[
  {id:'notify',label:'Comunicar la necesidad de licencia a la institución (pág. 4)'},
  {id:'request',label:'Confirmar que la escuela inició la solicitud de reconocimiento médico en SIE (pág. 4)'},
  {id:'complete',label:'Completar datos administrativos y enviar la parte docente en SIE (pág. 5)'},
  {id:'urm',label:'Consultar evaluación o dictamen emitido por URM / Junta Médica en SIE (págs. 6–7)'}
 ];
 const kinds={
  first:'Solicitar licencia por primera vez',
  extension:'Solicitar una prórroga o continuidad',
  continue:'Consultar o continuar una solicitud iniciada'
 };
 function profilePersonal(){
  const val=id=>String(document.getElementById(id)?.value||'').trim();
  const apellidos=val('perfilApellidos'),nombres=val('perfilNombres');
  const full=val('nombre')||[apellidos,nombres].filter(Boolean).join(' ');
  return {nombre:full,apellidos,nombres,dni:val('dni'),sexo:val('sexo')};
 }
 function profileSchools(){
  const raw=typeof inst==='undefined'||!Array.isArray(inst)?[]:inst;
  return raw.map(s=>({
   id:String(s.id),
   name:String(s.name||'').trim(),
   cue:String(s.cue||'').trim(),
   office:String(s.office||'').trim(),
   level:String(s.level||'Secundario').trim(),
   localidad:String(s.localidad||s.locality||'').trim(),
   entries:(s.entries||[]).map((e,idx)=>{
    const uid=String(e.djUid||idx);
    const keyId=String(s.id)+':'+uid;
    const schedule=Array.isArray(e.schedule)?e.schedule.map(n=>Number(n)||0):[0,0,0,0,0,0,0];
    const weeklyHours=schedule.slice(0,5).reduce((a,b)=>a+b,0);
    const firstPeriod=Array.isArray(e.djPeriods)&&e.djPeriods[0]?e.djPeriods[0]:null;
    return {
     keyId,
     uid,
     index:idx,
     type:e.type==='cargo'?'cargo':'asignatura',
     subject:String(e.subject||'').trim(),
     cargoName:String(e.cargoName||'').trim(),
     cargoCode:String(e.cargoCode||'').trim(),
     course:String(e.course||'').trim(),
     year:String(e.year||'').trim(),
     division:String(e.division||'').trim(),
     adcCourseParts:e.adcCourseParts?structuredClone(e.adcCourseParts):undefined,
     revista:String(e.revista||'').trim(),
     turno:typeof turnoNormalizado==='function'?turnoNormalizado(e.turno)||String(e.turno||''):String(e.turno||''),
     schedule,
     weeklyHours,
     vigenciaDesde:String(firstPeriod?.desde||'').trim(),
     vigenciaHasta:String(firstPeriod?.hasta||'').trim(),
     vigenciaModo:String(firstPeriod?.modo||'').trim()
    };
   })
  }));
 }
 function buildInitialPosts(schools,originPosts=null){
  const out={};
  for(const school of schools){
   for(const entry of school.entries){
    const prev=originPosts?.[entry.keyId];
    out[entry.keyId]={
     included:prev?Boolean(prev.included):true,
     schoolId:school.id,
     schoolName:school.name,
     uid:entry.uid,
     type:entry.type,
     subject:entry.subject,
     cargoName:entry.cargoName,
     cargoCode:entry.cargoCode,
     course:entry.course,
     weeklyHours:entry.weeklyHours,
     revista:prev?.revista||entry.revista||'',
     turno:prev?.turno||(entry.turno&&entry.turno!=='Otro'?entry.turno:''),
     vigenciaDesde:prev?.vigenciaDesde||entry.vigenciaDesde||'',
     vigenciaHasta:prev?.vigenciaHasta||entry.vigenciaHasta||'',
     vigenciaModo:prev?.vigenciaModo||entry.vigenciaModo||''
    };
   }
  }
  if(originPosts){
   for(const [k,v] of Object.entries(originPosts)){
    if(!out[k]&&v&&typeof v==='object')out[k]={...structuredClone(v)};
   }
  }
  return out;
 }
 function buildInitialDocs(kind){
  const now=new Date().toISOString(),docs={};
  for(const d of DOCUMENTS){
   let state='Pendiente';
   if(d.id==='dl01')state=kind==='extension'?'Requiere revisión':'En preparación';
   docs[d.id]={state,updatedAt:now,includedInNote:true,sieChecks:{}};
  }
  return docs;
 }
 function syncTasksFromDocs(record){
  record.tasks=record.tasks&&typeof record.tasks==='object'&&!Array.isArray(record.tasks)?record.tasks:{};
  for(const d of DOCUMENTS){
   const doc=record.documents?.[d.id];
   if(!doc)continue;
   const prev=record.tasks[d.id]||{};
   const isPrep=doc.state==='Preparado';
   record.tasks[d.id]={...prev,included:doc.state!=='No corresponde',...(d.formId?{prepared:isPrep}:{done:isPrep}),state:doc.state};
  }
 }
 function ensureHydrated(record){
  if(!record||typeof record!=='object')return record;
  const schools=profilePersonal();
  const profList=profileSchools();
  const dl01=record.dl01&&typeof record.dl01==='object'?record.dl01:{
   institutionId:profList.find(s=>s.entries.length)?.id||profList[0]?.id||'',
   desde:'',hasta:'',pago:'con',presentacion:'',disposicion:'',
   nombre:schools.nombre,apellidos:schools.apellidos,nombres:schools.nombres,dni:schools.dni,sexo:schools.sexo||'F',
   datesConfirmedForExtension:record.kind!=='extension'
  };
  let documents=record.documents&&typeof record.documents==='object'?record.documents:null;
  if(!documents){
   documents={};
   for(const d of DOCUMENTS){
    const legacyTask=record.tasks?.[d.id]||record.tasks?.[d.id==='dictamen'?'review':d.id];
    const done=Boolean(d.formId?legacyTask?.prepared:legacyTask?.done);
    documents[d.id]={state:done?'Preparado':d.id==='dl01'?'En preparación':'Pendiente',updatedAt:record.updatedAt||record.createdAt,includedInNote:true,sieChecks:{}};
   }
  }
  return {...record,dl01,documents,activeStep:record.activeStep||'dl01'};
 }
 function validDateStr(s){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(String(s||'')))return false;
  const [y,m,d]=s.split('-').map(Number),v=new Date(y,m-1,d,12);
  return v.getFullYear()===y&&v.getMonth()===m-1&&v.getDate()===d;
 }
 function fmtIso(s){return validDateStr(s)?s.split('-').reverse().join('/'):'—';}

 document.addEventListener('DOMContentLoaded',()=>{
  const root=document.getElementById('adcTramites2'),wrap=document.querySelector('body > .wrap');
  if(!root||!window.adcTra01Panel)return;
  let db=null,active=false,opening=false,locked=false,readError=false,scope=null;
  let screenMode='chooser';
  let intakeFlow=null,intakeDismissed=false;
  let currentExternalForm=null; // 'ol01' | 'dj01' | null
  let panel=null,dl01RenderSeq=0,dl01BlobUrl=null;
  let noteRenderSeq=0,noteBlobUrl=null;

  const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
  const btn=(text,run,cls='')=>{const n=el('button',text,cls);n.type='button';n.onclick=run;return n;};

  const view=el('section',undefined,'adc-long-view');view.id='adcLongTreatment';view.hidden=true;
  const side=el('aside',undefined,'adc-long-side');side.id='adcLongTreatmentSide';side.hidden=true;

  const sideBody=el('div',undefined,'adc-long-side-body');
  const sideContextActions=el('section',undefined,'mt2-dl01-sidebar adc-long-doc-actions');sideContextActions.hidden=true;
  const sideSwitchBtn=btn('Cambiar o crear otra gestión',()=>showChooser(),'adc-long-switch-btn alt');
  side.append(sideBody);

  const status=el('p',undefined,'adc-long-status');status.setAttribute('role','status');status.setAttribute('aria-live','polite');
  const heading=el('h2',title);heading.tabIndex=-1;
  const content=el('div',undefined,'adc-long-content');
  const printFrame=el('iframe');printFrame.hidden=true;printFrame.title='Vista de impresión DL-01 · Largo tratamiento';
  view.append(heading,status,content,printFrame);
  root.append(view);
  wrap.append(side);

  const storage=()=>window.adcUserStorage;
  const current=()=>db?.items.find(item=>item.id===db.current)||null;
  const currentHydrated=()=>{const c=current();return c?ensureHydrated(c):null;};

  function valid(data){
   return data?.version===1&&typeof data.current==='string'&&Array.isArray(data.items)&&data.items.length<=100&&data.items.every(s=>
    typeof s.id==='string'&&Object.hasOwn(kinds,s.kind)&&s.tasks&&typeof s.tasks==='object'&&!Array.isArray(s.tasks)&&s.posts&&typeof s.posts==='object'&&!Array.isArray(s.posts)&&typeof s.createdAt==='string'&&Object.values(s.tasks).every(t=>t&&typeof t==='object'&&!Array.isArray(t))
   );
  }
  function load(){
   if(locked)return false;
   if(db&&scope===storage()?.scope?.())return true;
   try{
    if(!storage()||storage().syncable(key))throw Error('El seguimiento requiere almacenamiento local aislado.');
    scope=storage().scope?.();
    const raw=storage().getItem(key);
    db=raw===null?{version:1,current:'',items:[]}:JSON.parse(raw);
    if(!valid(db)||(db.current&&!current()))throw Error('El recorrido guardado tiene un formato incompatible. No se reemplazó.');
    readError=false;return true;
   }catch(error){
    db=null;readError=true;status.textContent='No se pudo leer el seguimiento. '+error.message;return false;
   }
  }
  function update(change,{silentRender=false,statusMsg='',touch=true}={}){
   if(locked||readError||!load())return false;
   const before=structuredClone(db);
   try{
    change();
    const cur=current();
    if(cur&&cur.workflowVersion===3){
     if(touch)cur.updatedAt=new Date().toISOString();
     syncTasksFromDocs(cur);
    }
    const raw=JSON.stringify(db);
    storage().setItem(key,raw);
    if(storage().getItem(key)!==raw)throw Error('No se confirmó la escritura.');
    if(statusMsg)status.textContent=statusMsg;
    else status.textContent='';
    if(!silentRender)render();
    else renderSidebar();
    return true;
   }catch(error){
    db=before;
    status.textContent='No se pudo guardar. El estado anterior se conserva. '+error.message;
    if(!silentRender)render();
    return false;
   }
  }

  function ensureUpgradedCurrent(s){
   if(s.workflowVersion===3)return s;
   const h=ensureHydrated(s);
   s.workflowVersion=3;
   s.dl01=h.dl01;
   s.documents=h.documents;
   s.activeStep=h.activeStep;
   s.originId=s.originId??null;
   s.originPending=Boolean(s.originPending);
   if(!s.profileSnapshot){
    s.profileSnapshot={capturedAt:s.createdAt,personal:profilePersonal(),institutions:profileSchools()};
   }
   syncTasksFromDocs(s);
   return s;
  }

  function candidateOrigins(){
   if(!db?.items?.length)return [];
   const myDni=String(profilePersonal().dni||'').replace(/\D/g,'');
   return db.items.filter(it=>{
    const itDni=String(it.dl01?.dni||it.profileSnapshot?.personal?.dni||'').replace(/\D/g,'');
    if(myDni&&itDni&&myDni!==itDni)return false;
    return true;
   });
  }

  function createManagement(kind,{originId=null,originPending=false,intake=null,profile=null}={}){
   const personal=profile?.personal||profilePersonal();
   const schools=profile?.institutions||profileSchools();
   const origin=originId?db?.items.find(x=>x.id===originId):null;
   const originHydrated=origin?ensureHydrated(origin):null;
   const selectedSchool=schools.find(s=>s.id===String(intake?.institutionId||''))||null;
   const sourcePosts=originHydrated?.posts||null;
   const matchingOriginPosts=selectedSchool&&sourcePosts
    ?Object.fromEntries(Object.entries(sourcePosts).filter(([,post])=>post.schoolId===selectedSchool.id))
    :sourcePosts;
   const posts=buildInitialPosts(selectedSchool?[selectedSchool]:schools,matchingOriginPosts);
   const defaultSchoolId=selectedSchool?.id||(
    originHydrated?.dl01?.institutionId&&schools.some(s=>s.id===String(originHydrated.dl01.institutionId))
    ?String(originHydrated.dl01.institutionId)
    :(schools.find(s=>s.entries.length)?.id||schools[0]?.id||originHydrated?.dl01?.institutionId||''));
   const now=new Date().toISOString();
   const docs=buildInitialDocs(kind);
   const dl01={
    institutionId:defaultSchoolId,
    desde:intake?.desde||'',
    hasta:intake?.hasta||'',
    days:intake?.days||'',
    pago:originHydrated?.dl01?.pago||'con',
    presentacion:intake?.presentacion||'',
    disposicion:'',
    nombre:personal.nombre||originHydrated?.dl01?.nombre||'',
    apellidos:personal.apellidos||originHydrated?.dl01?.apellidos||'',
    nombres:personal.nombres||originHydrated?.dl01?.nombres||'',
    dni:personal.dni||originHydrated?.dl01?.dni||'',
    sexo:personal.sexo||originHydrated?.dl01?.sexo||'F',
    originDesde:originHydrated?.dl01?.desde||'',
    originHasta:originHydrated?.dl01?.hasta||'',
    datesConfirmedForExtension:kind!=='extension'||Boolean(intake),
    pagoReviewedForExtension:kind!=='extension'
   };
   const ok=update(()=>{
    if(db.items.length>=100)throw Error('Se alcanzó el límite local de 100 gestiones conservadas.');
    const id=crypto.randomUUID();
    const record={
     id,
     kind,
     workflowVersion:3,
     originId:originId||null,
     originPending:Boolean(originPending),
     createdAt:now,
     updatedAt:now,
     activeStep:'dl01',
     dl01,
     posts,
     documents:docs,
     tasks:{},
     submitted:false,
     profileSnapshot:{capturedAt:now,personal,institutions:schools}
    };
    syncTasksFromDocs(record);
    db.items.push(record);
    db.current=id;
   },{silentRender:true,statusMsg:'Gestión creada localmente en este dispositivo. Datos precargados desde tu Perfil Docente.'});
   if(ok){
    screenMode='workspace';
    currentExternalForm=null;
    openStep('dl01');
   }
  }

  function detectProfileDiffs(record){
   const diffs=[];
   const liveSchools=profileSchools();
   const liveEntries=new Map();
   for(const s of liveSchools)for(const e of s.entries)liveEntries.set(e.keyId,{school:s,entry:e});
   for(const [k,p] of Object.entries(record.posts||{})){
    if(!p?.included)continue;
    const live=liveEntries.get(k);
    if(!live){
     diffs.push(`El cargo «${p.subject||p.cargoName||'Cargo'}» (${p.schoolName||'Institución'}) ya no figura igual en el Perfil Docente actual.`);
     continue;
    }
    if(live.entry.revista&&p.revista&&live.entry.revista!==p.revista){
     diffs.push(`Cambio en Perfil Docente para «${live.entry.subject||live.entry.cargoName}»: revista en perfil es ${live.entry.revista} (en esta gestión: ${p.revista}).`);
    }
    if(live.entry.turno&&p.turno&&live.entry.turno!==p.turno){
     diffs.push(`Cambio de turno en Perfil Docente para «${live.entry.subject||live.entry.cargoName}»: ${live.entry.turno} (en esta gestión: ${p.turno}).`);
    }
   }
   for(const [k,{school,entry}] of liveEntries.entries()){
    if(!record.posts?.[k]){
     diffs.push(`Nuevo cargo detectado en Perfil Docente: «${entry.subject||entry.cargoName||'Cargo'}» en ${school.name||'Institución'}.`);
    }
   }
   return diffs;
  }

  function computeDL01Issues(record){
   const issues=[];
   const d=record.dl01||{};
   const dniDigits=String(d.dni||'').replace(/\D/g,'');
   if(!String(d.nombre||'').trim())issues.push({field:'nombre',msg:'Falta apellido y nombre del docente.'});
   if(dniDigits.length<7||dniDigits.length>8)issues.push({field:'dni',msg:'Ingresá un DNI válido (7 u 8 dígitos).'});
   if(!validDateStr(d.desde))issues.push({field:'desde',msg:record.kind==='extension'?'Indicá la fecha de inicio de la prórroga.':'Indicá la fecha Desde de la licencia.'});
   if(!validDateStr(d.hasta))issues.push({field:'hasta',msg:record.kind==='extension'?'Indicá la fecha de finalización de la prórroga.':'Indicá la fecha Hasta de la licencia.'});
   else if(validDateStr(d.desde)&&d.hasta<d.desde)issues.push({field:'hasta',msg:'La fecha Hasta no puede ser anterior a Desde.'});
   if(d.pago==='sin')issues.push({field:'pago',msg:'Sin goce de haberes no posee código asignado para largo tratamiento en el nomenclador de referencia (121–128 corresponden a 100% o 50%).'});
   const activePosts=Object.entries(record.posts||{}).filter(([,p])=>p?.included);
   if(!activePosts.length)issues.push({field:'posts',msg:'Seleccioná al menos un cargo o espacio curricular afectado.'});
   for(const [k,p] of activePosts){
    const label=(p.subject||p.cargoName||'Cargo')+' ('+(p.schoolName||'Institución')+')';
    if(!['Titular','Interino','Suplente'].includes(p.revista))issues.push({field:'post:'+k+':revista',msg:`Falta situación de revista en ${label}.`});
    if(p.type!=='cargo'&&(!p.turno||p.turno==='Otro'))issues.push({field:'post:'+k+':turno',msg:`Revisá el turno en ${label}.`});
    if(validDateStr(p.vigenciaHasta)&&validDateStr(d.desde)&&p.vigenciaHasta<d.desde){
     issues.push({field:'post:'+k+':vigencia',msg:`Vigencia registrada hasta ${fmtIso(p.vigenciaHasta)} anterior al inicio (${fmtIso(d.desde)}) en ${label}.`});
    }
   }
   return issues;
  }

  function hoursForRange(schedule,from,until){
   if(!validDateStr(from)||!validDateStr(until)||until<from)return null;
   const [fy,fm,fd]=from.split('-').map(Number),[ty,tm,td]=until.split('-').map(Number);
   const start=Date.UTC(fy,fm-1,fd),end=Date.UTC(ty,tm-1,td);
   const days=Math.floor((end-start)/86400000)+1;
   if(days<1)return null;
   const weekCount=Math.floor(days/7),remaining=days%7;
   let total=schedule.slice(0,5).reduce((sum,hours)=>sum+(Number(hours)||0),0)*weekCount;
   const firstWeekday=(new Date(start).getUTCDay()+6)%7;
   for(let offset=0;offset<remaining;offset++){
    const weekday=(firstWeekday+offset)%7;
    if(weekday<5)total+=Number(schedule[weekday])||0;
   }
   return total;
  }

  function effectiveDocState(record,docDef){
   const stored=record.documents?.[docDef.id]?.state||'Pendiente';
   if(stored==='No corresponde'&&docDef.allowNotApplicable)return 'No corresponde';
   if(stored==='Preparado')return 'Preparado';
   if(docDef.id==='dl01'){
    const issues=computeDL01Issues(record);
    if(record.kind==='extension'&&(!validDateStr(record.dl01?.desde)||!validDateStr(record.dl01?.hasta)))return 'Requiere revisión';
    if(issues.some(x=>x.field==='nombre'||x.field==='dni'||x.field.startsWith('post:')))return 'Requiere revisión';
   }
   return STATES.includes(stored)&&stored!=='No corresponde'?stored:'Pendiente';
  }

  function syncBreadcrumbs(){
   if(!active){
    delete document.body.dataset.adcLongDocCode;
    delete document.body.dataset.adcLongDocDesc;
    return;
   }
   document.body.dataset.adcMt2Reason=reason;
   if(screenMode==='workspace'){
    const cur=currentHydrated();
    const doc=DOCUMENTS.find(d=>d.id===(cur?.activeStep||'dl01'));
    if(doc){
     document.body.dataset.adcLongDocCode=doc.code;
     document.body.dataset.adcLongDocDesc=doc.shortTitle;
     return;
    }
   }
   delete document.body.dataset.adcLongDocCode;
   delete document.body.dataset.adcLongDocDesc;
  }

  function show(){
   const v=window.adcNavigation.current();
   const inExternalDoc=active&&screenMode==='workspace'&&currentExternalForm&&['ol01','dj'].includes(v);
   const inInternal=active&&v==='tramites2';
   const showSide=active&&screenMode==='workspace'&&(inInternal||inExternalDoc)&&Boolean(current());
   view.hidden=!inInternal;
   root.classList.toggle('adc-long-open',inInternal);
   side.hidden=!showSide;
   sideContextActions.hidden=!inExternalDoc;
   document.body.toggleAttribute('data-adc-long-active',showSide);
   const inDJ=showSide&&inExternalDoc&&currentExternalForm==='dj01';
   document.body.toggleAttribute('data-adc-long-dj',inDJ);
   if(typeof djSyncTra01SideMode==='function')djSyncTra01SideMode();
   const djMount=document.getElementById('djTra01Mount');
   if(inDJ&&djMount){
    djMount.querySelectorAll(':scope > .mt2-tra01-panel').forEach(node=>node.remove());
    djMount.append(side);
   }else if(side.parentElement!==wrap)wrap.append(side);
   document.body.toggleAttribute('data-adc-long-chooser',inInternal&&screenMode!=='workspace');
   syncBreadcrumbs();
  }

  function showChooser(){
   if(currentExternalForm){
    if(window.adcNavigation.go('tramites2')===false)return false;
    currentExternalForm=null;
   }
   screenMode='chooser';
   intakeFlow={step:1,kind:'',institutionId:'',days:'',desde:'',hasta:''};
   intakeDismissed=false;
   active=true;
   show();
   render();
   heading.focus({preventScroll:true});
   return true;
  }

  function openStep(stepId){
   const cur=current();
   if(!cur)return showChooser();
   const docDef=DOCUMENTS.find(d=>d.id===stepId)||DOCUMENTS[0];
   if(docDef.formId==='ol01'||docDef.formId==='dj01'){
    opening=true;
    try{
     const ok=window.adcMT2Documents.open(docDef.formId,{reason,trigger:document.activeElement,fromTra01:true,management:currentHydrated()});
     if(!ok){
      status.textContent='No se pudo abrir '+docDef.code+'. Verificá si hay cambios pendientes en el formulario activo.';
      return false;
     }
     currentExternalForm=docDef.formId;
     screenMode='workspace';
     active=true;
     update(()=>{
      const s=ensureUpgradedCurrent(current());
      s.activeStep=docDef.id;
      if(!s.documents[docDef.id]||s.documents[docDef.id].state==='Pendiente'){
       s.documents[docDef.id]={...(s.documents[docDef.id]||{}),state:'En preparación',updatedAt:new Date().toISOString()};
      }
     },{silentRender:true});
     renderExternalDocActions(docDef);
     renderSidebar();
     window.adcTra01Panel?.setActiveSession?.({source:'long',id:cur.id,step:docDef.id,open:true});
     show();
     return true;
    }finally{opening=false;}
   }
   if(currentExternalForm||window.adcNavigation.current()!=='tramites2'){
    opening=true;
    try{
     if(window.adcNavigation.go('tramites2')===false)return false;
    }finally{opening=false;}
    currentExternalForm=null;
   }
   screenMode='workspace';
   active=true;
   update(()=>{
    const s=ensureUpgradedCurrent(current());
    s.activeStep=docDef.id;
    if(docDef.id==='dl01'&&(!s.documents.dl01||s.documents.dl01.state==='Pendiente')){
     s.documents.dl01={...(s.documents.dl01||{}),state:'En preparación',updatedAt:new Date().toISOString()};
    }
   },{silentRender:true});
   window.adcTra01Panel?.setActiveSession?.({source:'long',id:cur.id,step:docDef.id,open:true});
   show();
   render();
   return true;
  }

  function setDocumentState(docId,nextState){
   const was=allPrepared(currentHydrated());
   const ok=setDocumentStateCore(docId,nextState);
   if(ok&&!was&&nextState==='Preparado'&&allPrepared(currentHydrated()))openFinal(document.activeElement);
   return ok;
  }
  function setDocumentStateCore(docId,nextState){
   const docDef=DOCUMENTS.find(d=>d.id===docId);
   if(!docDef||!STATES.includes(nextState))return false;
   if(nextState==='No corresponde'&&!docDef.allowNotApplicable){
    status.textContent='«No corresponde» sólo se habilita cuando una regla normativa verificada admite esa excepción.';
    return false;
   }
   return update(()=>{
    const s=ensureUpgradedCurrent(current());
    s.documents[docId]={...(s.documents[docId]||{}),state:nextState,updatedAt:new Date().toISOString()};
    if(nextState!=='Preparado')s.submitted=false;
   },{statusMsg:`Estado de ${docDef.code} actualizado a «${nextState}» (control local; no equivale a presentado ni aprobado).`});
  }

  function togglePrepared(step){
   const s=currentHydrated();if(!s)return;
   const docDef=DOCUMENTS.find(d=>d.id===step.id);if(!docDef)return;
   const curState=effectiveDocState(s,docDef);
   if(curState==='Preparado'){
    setDocumentState(docDef.id,'En preparación');
    return;
   }
   if(docDef.id==='dl01'){
    const issues=computeDL01Issues(s);
    if(issues.length){
     openStep('dl01');
     status.textContent='Completá o revisá los datos señalados en DL-01 antes de marcarlo como Preparado: '+issues[0].msg;
     return;
    }
   }
   setDocumentState(docDef.id,'Preparado');
  }

  function renderExternalDocActions(docDef){
   sideContextActions.replaceChildren();
   const s=currentHydrated();if(!s||!docDef)return;
   const curState=effectiveDocState(s,docDef);
   sideContextActions.append(
    el('h4',docDef.code+' · Estado en la gestión'),
    el('p','«Preparado» indica que revisaste el documento para tu legajo; no equivale a «Presentado» ni «Aprobado».')
   );
   const stateSelect=el('select');
   stateSelect.setAttribute('aria-label','Estado del documento '+docDef.code);
   for(const st of STATES.filter(x=>x!=='No corresponde'||docDef.allowNotApplicable)){
    stateSelect.append(new Option(st,st));
   }
   stateSelect.value=curState;
   stateSelect.onchange=()=>setDocumentState(docDef.id,stateSelect.value);
   sideContextActions.append(stateSelect);
   const backDl01=btn('Volver al visor DL-01',()=>openStep('dl01'),'alt');
   sideContextActions.append(backDl01);
  }

  function renderSidebar(){
   const s=currentHydrated();
   if(!s){if(panel)panel.hidden=true;return;}
   if(active&&screenMode==='workspace'){
    const sess=window.adcTra01Panel?.getActiveSession?.();
    const curStep=currentExternalForm||s.activeStep||'dl01';
    if(!sess||!sess.open||sess.source!=='long'||sess.id!==s.id||sess.step!==curStep){
     window.adcTra01Panel?.setActiveSession?.({source:'long',id:s.id,step:curStep,open:true});
    }
   }
   const origin=s.originId?db?.items.find(x=>x.id===s.originId):null;
   const periodLabel=s.kind==='extension'
    ?(origin?`Prórroga vinculada (${new Date(origin.createdAt).toLocaleDateString('es-AR')})`:s.originPending?'Prórroga · origen pendiente':'Prórroga')
    :'Primera solicitud';
   panel=window.adcTra01Panel.ensure({
    container:sideBody,
    context:{title:periodLabel,period:validDateStr(s.dl01?.desde)&&validDateStr(s.dl01?.hasta)?`${fmtIso(s.dl01.desde)} al ${fmtIso(s.dl01.hasta)}`:''},
    titleId:'adcLongTreatmentProgressTitle',
    workflow:{
     heading:'Tu trámite paso a paso',
     subtitle:'Enfermedad por largo tratamiento',
     notice:'Relevamiento de ADC pendiente de validación normativa integral. «Preparado» no equivale a «Presentado» ni a «Aprobado».',
     bundle:{
      title:()=>'Enfermedad por largo tratamiento',
      zipBase:()=>'Licencia-largo-tratamiento',
      items:()=>{
       const cur=currentHydrated();if(!cur)return [];
       const stateOf=id=>effectiveDocState(cur,DOCUMENTS.find(d=>d.id===id));
       return finalItems(cur).filter(i=>!i.external).map(it=>({
        id:it.id,
        kind:it.kind,
        schoolId:it.schoolId,
        label:it.label,
        file:it.file,
        ready:stateOf(it.kind)==='Preparado'
       }));
      },
      buildBytes:async(item,{withModalClosed})=>{
       const cur=currentHydrated();if(!cur)throw Error('No hay una gestión activa.');
       if(item.kind==='ol01'||item.kind==='dj01')return withModalClosed(()=>withViewsFree(()=>pdfBytesFor(item,cur)));
       return pdfBytesFor(item,cur);
      }
     },
     saveAndExit:statusEl=>{
      if(!window.adcTra01Panel.saveOpenDocument()){if(statusEl)statusEl.textContent='No se pudo guardar el documento. Conservá la pantalla abierta.';return false;}
      const ok=update(()=>{ensureUpgradedCurrent(current());},{silentRender:true});
      if(!ok){
       if(statusEl)statusEl.textContent='No se pudo confirmar el guardado en este dispositivo. La gestión permanece abierta.';
       return false;
      }
      if(!window.adcTra01Panel.clearOpenSession()){if(statusEl)statusEl.textContent='No se pudo guardar el cierre. Conservá la pantalla abierta.';return false;}
      deactivate();
      if(window.adcTramiteNavigation?.navigate)window.adcTramiteNavigation.navigate('guided',{openAssistant:false});
      else {window.tab?.('tramites2');window.adcMT2Tabs?.select?.('guided');}
      return true;
     },
     institution:{
      key:()=>current()?.id,
      name:()=>profileSchools().find(school=>school.id===String(currentHydrated()?.dl01?.institutionId))?.name||'Sin institución',
      documents:['DL-01','OL-01','DJ-01','Nota de solicitud de licencia'],
      mismatch:()=>currentHydrated()?.documents?.dj01?.institutionMismatch||'',
      note:name=>{if(!update(()=>{current().documents.dj01.institutionMismatch=name;},{silentRender:true}))throw Error('No se pudo guardar la elección.');renderSidebar();},
      change:async id=>{
       const school=profileSchools().find(school=>school.id===String(id)&&school.entries.length);
       if(!school)throw Error('Elegí una institución con cargos en Mi perfil docente.');
       const ok=update(()=>{
        const cur=ensureUpgradedCurrent(current());cur.dl01.institutionId=id;cur.submitted=false;
        const posts=buildInitialPosts([school]);
        for(const post of Object.values(cur.posts))if(String(post.schoolId)!==String(id))post.included=false;
        for(const [key,post] of Object.entries(posts))if(!cur.posts[key])cur.posts[key]=post;
        for(const docId of ['dl01','ol01','dj01','note'])if(cur.documents[docId]&&cur.documents[docId].state!=='No corresponde')cur.documents[docId].state='Requiere revisión';
        cur.documents.dj01.institutionMismatch='';
       },{silentRender:true});
       if(!ok)throw Error('No se pudo guardar la nueva institución.');
       window.adcDJ01Casilleros?.applyManagementContext?.(currentHydrated());
       renderSidebar();
       if(!currentExternalForm)render();
      }
     },
     activeId:()=>currentExternalForm||(currentHydrated()?.activeStep||'dl01'),
     steps:()=>{
      const cur=currentHydrated();if(!cur)return [];
      return DOCUMENTS.map(d=>{
       const st=effectiveDocState(cur,d);
       return {
        id:d.id,
        label:d.label,
        formId:d.formId,
        kind:d.kind,
        state:st,
        done:st==='Preparado',
        note:cur.kind==='extension'?d.extensionNote:d.firstNote,
        actionHint:d.formId?'Abrir visor':'Abrir detalle'
       };
      });
     },
     applicableSteps:steps=>steps.filter(x=>x.state!=='No corresponde'),
     countLabel:(completed,total)=>`${completed} de ${total} documentos aplicables preparados`,
     status:()=>{
      const cur=currentHydrated();if(!cur)return 'En preparación';
      if(cur.submitted)return 'Presentación declarada · pendiente de resolución';
      const applicable=DOCUMENTS.map(d=>effectiveDocState(cur,d)).filter(st=>st!=='No corresponde');
      if(applicable.length&&applicable.every(st=>st==='Preparado'))return 'Documentación preparada (sin presentar)';
      if(applicable.some(st=>st==='Requiere revisión'))return 'Requiere revisión';
      return 'En preparación';
     },
     tone:(completed,total)=>{
      const cur=currentHydrated();
      if(cur&&total>0&&completed===total)return 'complete';
      return 'attention';
     },
     toggle:step=>togglePrepared(step),
     open:step=>{
      openStep(step.id);
     }
    }
   });
   panel.hidden=false;
   if(finalSection.previousElementSibling!==panel)panel.after(finalSection);
   finalSection.hidden=!allPrepared(s);
   if(sideContextActions.parentElement!==sideBody)sideBody.append(sideContextActions);
   if(sideSwitchBtn.parentElement!==sideBody)sideBody.append(sideSwitchBtn);
   if(currentExternalForm){
    const docDef=DOCUMENTS.find(d=>d.formId===currentExternalForm);
    if(docDef)renderExternalDocActions(docDef);
   }
  }

  function buildDL01SnapshotForPdf(s,schoolIdOverride){
   const d=s.dl01||{};
   const liveSchools=profileSchools();
   const selectedSchoolId=String(schoolIdOverride??(d.institutionId||liveSchools[0]?.id||''));
   const liveSchool=liveSchools.find(x=>x.id===selectedSchoolId);
   const postsForSchool=Object.entries(s.posts||{}).filter(([k,p])=>p?.included&&(String(p.schoolId)===selectedSchoolId||(!liveSchool&&k.startsWith(selectedSchoolId+':'))));
   const fallbackPosts=postsForSchool.length?postsForSchool:Object.entries(s.posts||{}).filter(([,p])=>p?.included);
   const schoolObj=liveSchool||{
    id:selectedSchoolId||'1',
    name:fallbackPosts[0]?.[1]?.schoolName||'Institución educativa',
    office:'',
    level:'Secundario',
    entries:[]
   };
   const hasValidRange=validDateStr(d.desde)&&validDateStr(d.hasta)&&d.hasta>=d.desde;
   const rows=[];
   for(const [k,p] of fallbackPosts){
    const liveEntry=liveSchool?.entries.find(e=>e.keyId===k);
    const schedule=liveEntry?.schedule||[0,0,0,0,0,0,0];
    const syntheticEntry={
     type:p.type||'asignatura',
     subject:p.subject||liveEntry?.subject||'',
     cargoName:p.cargoName||liveEntry?.cargoName||'',
     cargoCode:p.cargoCode||liveEntry?.cargoCode||'',
     course:p.course||liveEntry?.course||'',
     year:liveEntry?.year||'',
     division:liveEntry?.division||'',
     adcCourseParts:liveEntry?.adcCourseParts,
     revista:p.revista||liveEntry?.revista||'',
     turno:p.turno||liveEntry?.turno||'',
     schedule
    };
    let h=p.weeklyHours||liveEntry?.weeklyHours||'';
    if(hasValidRange&&schedule.some(n=>n>0))h=hoursForRange(schedule,d.desde,d.hasta)??h;
    rows.push({e:syntheticEntry,h:h||''});
   }
   const fields={
    nombre:d.nombre||'',
    dni:d.dni||'',
    sexo:d.sexo||'F',
    desde:validDateStr(d.desde)?d.desde:'',
    hasta:validDateStr(d.hasta)?d.hasta:'',
    pago:d.pago||'con',
    presentacion:validDateStr(d.presentacion)?d.presentacion:'',
    disposicion:d.disposicion||'',
    justifica:''
   };
   return {fields,institution:schoolObj,rows,reason};
  }

  async function paintDL01OfficialSheet(s,pagesHost,sheetStatus,downloadLink,printBtn){
   const seq=++dl01RenderSeq;
   if(typeof adcDL01BuildPdf!=='function'||typeof window.adcDL01ShowPreview!=='function'||!window.PDFLib){
    sheetStatus.textContent='No se pudo inicializar el motor PDF oficial del DL-01.';
    return;
   }
   sheetStatus.textContent='Actualizando formulario oficial DL-01…';
   try{
    const snap=buildDL01SnapshotForPdf(s);
    const result=await adcDL01BuildPdf(snap);
    if(seq!==dl01RenderSeq||!pagesHost.isConnected)return;
    if(dl01BlobUrl){URL.revokeObjectURL(dl01BlobUrl);dl01BlobUrl=null;}
    dl01BlobUrl=URL.createObjectURL(new Blob([result.pdf],{type:'application/pdf'}));
    downloadLink.href=dl01BlobUrl;
    downloadLink.download=`DL-01-largo-tratamiento-${s.id.slice(0,8)}.pdf`;
    downloadLink.hidden=false;
    const ready=await window.adcDL01ShowPreview(printFrame,result.pdf,seq,printBtn,sheetStatus,{isCurrent:()=>seq===dl01RenderSeq&&pagesHost.isConnected});
    if(seq!==dl01RenderSeq||!pagesHost.isConnected)return;
    pagesHost.replaceChildren();
    if(ready){
     const canvases=[...printFrame.contentDocument.querySelectorAll('canvas')];
     for(const [index,source] of canvases.entries()){
      const pageWrap=el('div',undefined,'mt2-dl01-page adc-long-dl01-page');
      pageWrap.dataset.pageIndex=String(index);
      const canvas=document.createElement('canvas');
      canvas.width=source.width;canvas.height=source.height;
      canvas.style.width=source.style.width;canvas.style.height=source.style.height;
      canvas.setAttribute('role','img');
      canvas.setAttribute('aria-label',`DL-01 · página ${index+1} de ${result.pagesGenerated}`);
      canvas.getContext('2d').drawImage(source,0,0);
      pageWrap.append(canvas);
      pagesHost.append(pageWrap);
     }
     attachDL01Overlays(s,snap,pagesHost);
     const issues=computeDL01Issues(s);
     sheetStatus.textContent=issues.length
      ?'Vista del formulario oficial DL-01 actualizada. Completá los campos señalados arriba antes de presentar.'
      :'DL-01 oficial listo con tus datos precargados. Revisá antes de descargar o imprimir.';
    }
   }catch(err){
    if(seq===dl01RenderSeq)sheetStatus.textContent='No se pudo renderizar la vista previa del DL-01: '+err.message;
   }
  }

  function attachDL01Overlays(s,snap,pagesHost){
   const schools=profileSchools();
   const addOverlay=(pageIndex,{left,top,width,label,type,value,options,onChange})=>{
    const wrapper=pagesHost.querySelector(`[data-page-index="${pageIndex}"]`);
    if(!wrapper)return;
    const input=document.createElement(type==='select'?'select':'input');
    input.className='mt2-dl01-editor-overlay adc-long-pdf-overlay';
    input.setAttribute('aria-label',label+' (en hoja)');
    input.style.left=`${left/612*100}%`;
    input.style.top=`${top/1008.12*100}%`;
    input.style.width=`${width/612*100}%`;
    if(type==='select'){
     for(const opt of options)input.add(new Option(opt.label,opt.value));
     input.value=String(value||'');
    }else{
     input.type='date';input.lang='es-AR';input.value=value||'';
    }
    input.onchange=()=>onChange(input.value);
    wrapper.append(input);
   };
   const totalRows=Math.max(1,snap.rows.length);
   let pageIdx=0;
   for(let start=0;start<totalRows;start+=5){
    const batch=snap.rows.slice(start,start+5),two=snap.rows.length>2;
    if(schools.length>1){
     addOverlay(pageIdx,{
      left:two?143.8:129.1,top:two?238.2:243.8,width:two?212:167.8,
      label:'Unidad Educativa',type:'select',value:s.dl01.institutionId,
      options:schools.map(sc=>({value:sc.id,label:sc.name||'Institución sin nombre'})),
      onChange:val=>updateDL01Field('institutionId',val)
     });
    }
    const firstSlotY=two?292.5:295;
    addOverlay(pageIdx,{
     left:two?204.4:176.6,top:firstSlotY+(two?158.9:142.5),width:two?119.8:99,
     label:'Desde',type:'date',value:s.dl01.desde,
     onChange:val=>updateDL01Field('desde',val)
    });
    addOverlay(pageIdx,{
     left:two?377.2:319.9,top:firstSlotY+(two?158.1:142.5),width:two?119.8:99,
     label:'Hasta',type:'date',value:s.dl01.hasta,
     onChange:val=>updateDL01Field('hasta',val)
    });
    const lastPageOfBatch=pageIdx+(two?1:0);
    addOverlay(lastPageOfBatch,{
     left:two?77.5:75.3,top:two?815.5:782.8,width:two?119.9:74.6,
     label:'Fecha de presentación',type:'date',value:s.dl01.presentacion,
     onChange:val=>updateDL01Field('presentacion',val)
    });
    pageIdx+=two?2:1;
   }
  }

  function updateDL01Field(field,value){
   update(()=>{
    const s=ensureUpgradedCurrent(current());
    s.dl01[field]=value;
    if(field==='desde'||field==='hasta')s.dl01.datesConfirmedForExtension=Boolean(validDateStr(s.dl01.desde)&&validDateStr(s.dl01.hasta));
    if(field==='pago')s.dl01.pagoReviewedForExtension=true;
    if(s.documents.dl01?.state==='Pendiente'||s.documents.dl01?.state==='Requiere revisión'){
     const rem=computeDL01Issues(s);
     s.documents.dl01.state=rem.length?'En preparación':'En preparación';
    }
    if(s.documents.dl01?.state==='Preparado'&&computeDL01Issues(s).length){
     s.documents.dl01.state='Requiere revisión';
     s.submitted=false;
    }
   });
  }

  function renderDL01Editor(host,s){
   const d=s.dl01||{};
   const issues=computeDL01Issues(s);
   const issueFor=f=>issues.find(x=>x.field===f)?.msg||'';
   const curState=effectiveDocState(s,DOCUMENTS[0]);

   const headBar=el('div',undefined,'adc-long-doc-head');
   const titleWrap=el('div');
   const docH3=el('h3','DL-01 — Disposición de Licencia');
   const subtitleP=el('p',s.kind==='extension'?'Nueva versión de trabajo para prórroga o continuidad · Formulario oficial calibrado':'Formulario oficial calibrado · Datos precargados desde tu Perfil Docente','adc-long-doc-sub');
   titleWrap.append(docH3,subtitleP);

   const stateBox=el('div',undefined,'adc-long-state-control');
   const stateLbl=el('label','Estado del documento');
   const stateSel=el('select');stateSel.dataset.longDocStateSelect='dl01';
   for(const st of STATES.filter(x=>x!=='No corresponde'))stateSel.append(new Option(st,st));
   stateSel.value=curState;
   stateSel.onchange=()=>{
    if(stateSel.value==='Preparado'&&issues.length){
     status.textContent='Antes de marcar DL-01 como Preparado, revisá: '+issues[0].msg;
     stateSel.value=curState;
     return;
    }
    setDocumentState('dl01',stateSel.value);
   };
   stateLbl.append(stateSel);
   stateBox.append(stateLbl);
   headBar.append(titleWrap,stateBox);
   host.append(headBar);

   if(s.kind==='extension'){
    const origin=s.originId?db?.items.find(x=>x.id===s.originId):null;
    const extBanner=el('div',undefined,'adc-long-extension-banner');
    if(origin){
     const oH=ensureHydrated(origin);
     const prevRange=validDateStr(oH.dl01?.desde)&&validDateStr(oH.dl01?.hasta)?` (${fmtIso(oH.dl01.desde)} al ${fmtIso(oH.dl01.hasta)})`:'';
     extBanner.append(el('strong',`Prórroga vinculada a gestión anterior del ${new Date(origin.createdAt).toLocaleDateString('es-AR')}${prevRange}. `));
     extBanner.append('La solicitud anterior permanece intacta. Actualizá las nuevas fechas del período, fecha de presentación y verificá el porcentaje de haberes.');
    }else{
     extBanner.append(el('strong','Gestión de prórroga sin antecedente local vinculado (vinculación pendiente). '));
     extBanner.append('Completá el nuevo período y revisá los cargos afectados.');
    }
    host.append(extBanner);
   }

   const profileDiffs=detectProfileDiffs(s);
   if(profileDiffs.length){
    const diffBox=el('div',undefined,'adc-long-diff-alert');
    diffBox.append(el('strong','Cambios detectados respecto del Perfil Docente actual:'));
    const ul=el('ul');
    for(const msg of profileDiffs)ul.append(el('li',msg));
    const syncBtn=btn('Actualizar cargos desde Perfil Docente para esta gestión',()=>{
     update(()=>{
      const cur=ensureUpgradedCurrent(current());
      cur.posts=buildInitialPosts(profileSchools(),null);
      if(cur.documents.dl01?.state==='Preparado')cur.documents.dl01.state='Requiere revisión';
     },{statusMsg:'Cargos sincronizados desde el Perfil Docente actual para esta gestión.'});
    },'alt');
    diffBox.append(ul,syncBtn);
    host.append(diffBox);
   }

   // Barra compacta de campos del DL-01
   const controlsCard=el('section',undefined,'adc-long-dl01-controls');
   const grid=el('div',undefined,'adc-long-fields-grid');
   const postSchoolIds=new Set(Object.values(s.posts||{}).map(post=>String(post.schoolId||'')).filter(Boolean));
   const schools=profileSchools().filter(school=>postSchoolIds.size!==1||postSchoolIds.has(school.id));
   const schoolOptions=schools.length?schools.map(sc=>({id:sc.id,name:sc.name||'Institución sin nombre'})):[];
   for(const [,p] of Object.entries(s.posts||{})){
    if(p?.schoolId&&!schoolOptions.some(o=>o.id===String(p.schoolId))){
     schoolOptions.push({id:String(p.schoolId),name:p.schoolName||'Institución de la gestión'});
    }
   }

   // Unidad educativa
   const schoolWrap=el('div',undefined,'adc-long-field');
   const schoolLbl=el('label','Unidad Educativa');schoolLbl.htmlFor='adcLongDL01School';
   const schoolSel=el('select');schoolSel.id='adcLongDL01School';schoolSel.dataset.longDl01Field='institutionId';
   if(!schoolOptions.length)schoolSel.add(new Option('Sin instituciones cargadas',''));
   for(const opt of schoolOptions)schoolSel.add(new Option(opt.name,opt.id));
   if(d.institutionId)schoolSel.value=String(d.institutionId);
   schoolSel.onchange=()=>updateDL01Field('institutionId',schoolSel.value);
   schoolWrap.append(schoolLbl,schoolSel);
   grid.append(schoolWrap);

   // Desde
   const needsDateHighlight=s.kind==='extension'&&(!validDateStr(d.desde)||!validDateStr(d.hasta));
   const desdeWrap=el('div',undefined,'adc-long-field'+(issueFor('desde')||needsDateHighlight?' is-attention':''));
   const desdeLbl=el('label','Desde (inicio del período)');desdeLbl.htmlFor='adcLongDL01Desde';
   const desdeInp=el('input');desdeInp.type='date';desdeInp.id='adcLongDL01Desde';desdeInp.dataset.longDl01Field='desde';desdeInp.value=d.desde||'';
   desdeInp.onchange=()=>updateDL01Field('desde',desdeInp.value);
   desdeWrap.append(desdeLbl,desdeInp);
   if(issueFor('desde'))desdeWrap.append(el('small',issueFor('desde'),'adc-long-field-alert'));
   grid.append(desdeWrap);

   // Hasta
   const hastaWrap=el('div',undefined,'adc-long-field'+(issueFor('hasta')||needsDateHighlight?' is-attention':''));
   const hastaLbl=el('label','Hasta (inclusive)');hastaLbl.htmlFor='adcLongDL01Hasta';
   const hastaInp=el('input');hastaInp.type='date';hastaInp.id='adcLongDL01Hasta';hastaInp.dataset.longDl01Field='hasta';hastaInp.value=d.hasta||'';
   hastaInp.onchange=()=>updateDL01Field('hasta',hastaInp.value);
   hastaWrap.append(hastaLbl,hastaInp);
   if(issueFor('hasta'))hastaWrap.append(el('small',issueFor('hasta'),'adc-long-field-alert'));
   grid.append(hastaWrap);

   // Conservar IDs y valores históricos, sin repetir los datos ya confirmados en el recorrido.
   schoolWrap.hidden=true;
   desdeWrap.hidden=true;
   hastaWrap.hidden=true;

   // Forma de pago / haberes
   const pagoWrap=el('div',undefined,'adc-long-field'+(issueFor('pago')||(s.kind==='extension'&&!d.pagoReviewedForExtension)?' is-attention':''));
   const pagoLbl=el('label','Haberes (encuadre)');pagoLbl.htmlFor='adcLongDL01Pago';
   const pagoSel=el('select');pagoSel.id='adcLongDL01Pago';pagoSel.dataset.longDl01Field='pago';
   pagoSel.add(new Option('Con goce de haberes (100%)','con'));
   pagoSel.add(new Option('Con 50% de haberes','medio'));
   pagoSel.add(new Option('Sin goce de haberes','sin'));
   pagoSel.value=d.pago||'con';
   pagoSel.onchange=()=>updateDL01Field('pago',pagoSel.value);
   pagoWrap.append(pagoLbl,pagoSel);
   if(s.kind==='extension'&&!d.pagoReviewedForExtension)pagoWrap.append(el('small','Verificá si en esta prórroga corresponde 100% o 50% de haberes.','adc-long-field-hint'));
   if(issueFor('pago'))pagoWrap.append(el('small',issueFor('pago'),'adc-long-field-alert'));
   grid.append(pagoWrap);

   // Fecha de presentación
   const presWrap=el('div',undefined,'adc-long-field'+(s.kind==='extension'&&!validDateStr(d.presentacion)?' is-attention':''));
   const presLbl=el('label','Fecha de presentación');presLbl.htmlFor='adcLongDL01Presentacion';
   const presInp=el('input');presInp.type='date';presInp.id='adcLongDL01Presentacion';presInp.dataset.longDl01Field='presentacion';presInp.value=d.presentacion||'';
   presInp.onchange=()=>updateDL01Field('presentacion',presInp.value);
   presWrap.append(presLbl,presInp);
   if(s.kind==='extension'&&!validDateStr(d.presentacion))presWrap.append(el('small','Actualizá la fecha de entrega para esta prórroga.','adc-long-field-hint'));
   grid.append(presWrap);

   // Disposición
   const dispWrap=el('div',undefined,'adc-long-field');
   const dispLbl=el('label','N.º de disposición (si consta)');dispLbl.htmlFor='adcLongDL01Disposicion';
   const dispInp=el('input');dispInp.type='text';dispInp.id='adcLongDL01Disposicion';dispInp.dataset.longDl01Field='disposicion';dispInp.placeholder='Dejar en blanco si aún no fue asignado';dispInp.value=d.disposicion||'';
   dispInp.onchange=()=>updateDL01Field('disposicion',dispInp.value.trim());
   dispWrap.append(dispLbl,dispInp);
   grid.append(dispWrap);

   controlsCard.append(grid);

   // Datos personales precargados + corrección local sin mutar Perfil Docente
   const personalHasIssue=Boolean(issueFor('nombre')||issueFor('dni'));
   const personalDetails=el('details',undefined,'adc-long-personal-box'+(personalHasIssue?' is-attention':''));
   personalDetails.hidden=true;
   if(personalHasIssue)personalDetails.open=true;
   const personalSum=el('summary');
   personalSum.textContent=`Docente: ${d.nombre||'Sin nombre'} · DNI ${d.dni||'sin cargar'}`+(personalHasIssue?' — Completar o corregir para esta gestión':' · Corregir sólo para esta gestión');
   const personalGrid=el('div',undefined,'adc-long-fields-grid');
   const nameWrap=el('div',undefined,'adc-long-field');
   const nameLbl=el('label','Apellido y nombres (en esta gestión)');nameLbl.htmlFor='adcLongDL01Nombre';
   const nameInp=el('input');nameInp.type='text';nameInp.id='adcLongDL01Nombre';nameInp.dataset.longDl01Field='nombre';nameInp.value=d.nombre||'';
   nameInp.onchange=()=>updateDL01Field('nombre',nameInp.value.trim());
   nameWrap.append(nameLbl,nameInp);
   if(issueFor('nombre'))nameWrap.append(el('small',issueFor('nombre'),'adc-long-field-alert'));

   const dniWrap=el('div',undefined,'adc-long-field');
   const dniLbl=el('label','DNI (en esta gestión)');dniLbl.htmlFor='adcLongDL01Dni';
   const dniInp=el('input');dniInp.type='text';dniInp.inputMode='numeric';dniInp.id='adcLongDL01Dni';dniInp.dataset.longDl01Field='dni';dniInp.value=d.dni||'';
   dniInp.onchange=()=>updateDL01Field('dni',dniInp.value.trim());
   dniWrap.append(dniLbl,dniInp);
   if(issueFor('dni'))dniWrap.append(el('small',issueFor('dni'),'adc-long-field-alert'));

   const sexoWrap=el('div',undefined,'adc-long-field');
   const sexoLbl=el('label','Sexo en formulario');sexoLbl.htmlFor='adcLongDL01Sexo';
   const sexoSel=el('select');sexoSel.id='adcLongDL01Sexo';sexoSel.dataset.longDl01Field='sexo';
   sexoSel.add(new Option('Femenino (F)','F'));sexoSel.add(new Option('Masculino (M)','M'));
   sexoSel.value=d.sexo||'F';
   sexoSel.onchange=()=>updateDL01Field('sexo',sexoSel.value);
   sexoWrap.append(sexoLbl,sexoSel);

   const personalNote=el('p','Los ajustes en este bloque se aplican únicamente a esta gestión y no modifican tu Perfil Docente.','adc-long-hint');
   personalGrid.append(nameWrap,dniWrap,sexoWrap);
   personalDetails.append(personalSum,personalGrid,personalNote);
   controlsCard.append(personalDetails);

   // Agrupación compacta y desplegable de cargos por institución dentro del visor
   const cargosWrapper=el('div',undefined,'adc-long-inst-groups');
   cargosWrapper.hidden=true;
   const groupedBySchool=new Map();
   for(const sc of schoolOptions)groupedBySchool.set(sc.id,{id:sc.id,name:sc.name,items:[]});
   for(const [k,p] of Object.entries(s.posts||{})){
    const sid=String(p.schoolId||k.split(':')[0]||'');
    if(!groupedBySchool.has(sid))groupedBySchool.set(sid,{id:sid,name:p.schoolName||'Institución',items:[]});
    groupedBySchool.get(sid).items.push([k,p]);
   }
   if(!groupedBySchool.size||![...groupedBySchool.values()].some(g=>g.items.length)){
    const emptyPosts=el('div',undefined,'adc-long-empty-posts');
    emptyPosts.append(
     el('p','No hay instituciones ni cargos registrados aún en tu Perfil Docente.'),
     btn('Ir a Mi perfil docente',()=>window.adcNavigation.go('profile'),'alt')
    );
    cargosWrapper.append(emptyPosts);
   }else{
    for(const grp of groupedBySchool.values()){
     const groupHasIssue=grp.items.some(([k])=>issues.some(iss=>iss.field.startsWith('post:'+k+':')));
     const includedCount=grp.items.filter(([,p])=>p.included).length;
     const details=el('details',undefined,'adc-long-inst-group'+(String(d.institutionId)===grp.id?' is-current-school':''));
     if(groupHasIssue||!includedCount)details.open=true;
     const sum=el('summary');
     sum.append(
      el('strong',grp.name||'Institución sin nombre'),
      el('span',`${includedCount} de ${grp.items.length} cargo(s) afectado(s)`+(groupHasIssue?' · Requiere revisión':''),'adc-long-inst-badge')
     );
     details.append(sum);
     const listDiv=el('div',undefined,'adc-long-inst-cargos');
     for(const [k,p] of grp.items){
      const row=el('div',undefined,'adc-long-post');
      row.dataset.longPostKey=k;
      const topRow=el('div',undefined,'adc-long-post-main');
      const chkLabel=el('label',undefined,'adc-long-post-check');
      const chk=el('input');chk.type='checkbox';chk.checked=Boolean(p.included);
      chk.onchange=()=>update(()=>{
       const cur=ensureUpgradedCurrent(current());
       cur.posts[k].included=chk.checked;
       if(cur.documents.dl01?.state==='Preparado')cur.documents.dl01.state='En preparación';
      });
      const titleParts=[
       p.type==='cargo'?(p.cargoName||'Cargo sin denominación'):(p.subject||'Asignatura sin nombre'),
       p.course?`Curso ${p.course}`:'',
       p.type==='cargo'?'Cargo':(p.weeklyHours?`${p.weeklyHours} hs cátedra/sem.`:'')
      ].filter(Boolean).join(' · ');
      chkLabel.append(chk,el('span',titleParts));

      const inlineControls=el('div',undefined,'adc-long-post-controls');
      const revSel=el('select');
      revSel.setAttribute('aria-label',`Situación de revista para ${p.subject||p.cargoName||'cargo'}`);
      revSel.dataset.longPostRevista=k;
      revSel.append(new Option('Revista pendiente',''),...['Titular','Interino','Suplente'].map(r=>new Option(r,r)));
      revSel.value=p.revista||'';
      revSel.onchange=()=>update(()=>{
       const cur=ensureUpgradedCurrent(current());
       cur.posts[k].revista=revSel.value;
       if(cur.documents.dl01?.state==='Preparado')cur.documents.dl01.state='En preparación';
      });

      const turnoSel=el('select');
      turnoSel.setAttribute('aria-label',`Turno para ${p.subject||p.cargoName||'cargo'}`);
      turnoSel.dataset.longPostTurno=k;
      turnoSel.append(new Option('Turno pendiente',''),...['Mañana','Tarde','Vespertino','Noche'].map(t=>new Option(t,t)));
      turnoSel.value=['Mañana','Tarde','Vespertino','Noche'].includes(p.turno)?p.turno:'';
      turnoSel.onchange=()=>update(()=>{
       const cur=ensureUpgradedCurrent(current());
       cur.posts[k].turno=turnoSel.value;
      });

      inlineControls.append(revSel,turnoSel);
      topRow.append(chkLabel,inlineControls);
      row.append(topRow);

      if(p.vigenciaDesde||p.vigenciaHasta||p.vigenciaModo){
       const vigTxt=`Designación / vigencia: ${p.vigenciaDesde?fmtIso(p.vigenciaDesde):'inicio s/d'} — ${p.vigenciaModo==='continua'?'Continua':p.vigenciaHasta?fmtIso(p.vigenciaHasta):'sin fecha tope'}`;
       row.append(el('small',vigTxt,'adc-long-post-vigencia'));
      }
      for(const suffix of ['revista','turno','vigencia']){
       const msg=issueFor('post:'+k+':'+suffix);
       if(msg)row.append(el('small',msg,'adc-long-field-alert'));
      }
      listDiv.append(row);
     }
     details.append(listDiv);
     cargosWrapper.append(details);
    }
   }
   controlsCard.append(cargosWrapper);
   host.append(controlsCard);

   // Barra de acciones y lienzo oficial del DL-01
   const viewerCard=el('section',undefined,'adc-long-viewer-card');
   const actionRow=el('div',undefined,'adc-long-viewer-toolbar');
   const downloadLink=el('a','Descargar DL-01 (PDF)','adc-long-download-btn');downloadLink.hidden=true;
   const printBtn=btn('Imprimir DL-01',()=>{},'alt');printBtn.disabled=true;
   const markReadyBtn=btn(curState==='Preparado'?'DL-01 marcado como Preparado ✓':'Marcar DL-01 como Preparado',()=>{
    if(curState==='Preparado'){setDocumentState('dl01','En preparación');return;}
    if(issues.length){status.textContent='Completá los datos pendientes antes de marcar DL-01 como Preparado: '+issues[0].msg;return;}
    setDocumentState('dl01','Preparado');
   },curState==='Preparado'?'is-prepared':'');
   const nextOl01Btn=btn('Continuar a OL-01 →',()=>openStep('ol01'),'alt');
   actionRow.append(downloadLink,printBtn,markReadyBtn,nextOl01Btn);

   const sheetStatus=el('p',undefined,'adc-long-sheet-status');sheetStatus.setAttribute('role','status');
   const pagesScroll=el('div',undefined,'adc-long-pages-scroll');
   const pagesHost=el('div',undefined,'mt2-dl01-pages adc-long-dl01-pages');
   pagesScroll.append(pagesHost);
   const normFoot=el('p','Encuadre de referencia aplicado en hoja: Nomenclador ADC (códigos 121–128 · arts. 309-B 2, 331-B, 340-B). Sujeto a validación normativa integral; «Preparado» no equivale a presentado ni aprobado.','adc-long-source');
   viewerCard.append(actionRow,sheetStatus,pagesScroll,normFoot);
   host.append(viewerCard);

   paintDL01OfficialSheet(s,pagesHost,sheetStatus,downloadLink,printBtn);
  }

  function buildNoteText(s){
   const d=s.dl01||{};
   const schools=profileSchools();
   const schoolName=schools.find(x=>x.id===String(d.institutionId))?.name||Object.values(s.posts||{})[0]?.schoolName||'[Institución educativa]';
   const includedDocs=DOCUMENTS.filter(doc=>doc.id!=='note'&&effectiveDocState(s,doc)!=='No corresponde'&&(s.documents?.[doc.id]?.includedInNote!==false));
   const cargosLines=Object.values(s.posts||{}).filter(p=>p?.included&&(String(p.schoolId)===String(d.institutionId)||!d.institutionId))
    .map(p=>`- ${p.type==='cargo'?(p.cargoName||'Cargo'):(p.subject||'Espacio curricular')}${p.course?' ('+p.course+')':''} — ${p.revista||'Revista a confirmar'}`);
   return [
    `Lugar y fecha: ${validDateStr(d.presentacion)?fmtIso(d.presentacion):'[Completar fecha]'}`,
    `A la Dirección de ${schoolName}:`,
    '',
    `Quien suscribe, ${d.nombre||'[Apellido y Nombres]'}, DNI N.º ${d.dni||'[DNI]'}, se dirige a usted a fin de elevar la documentación correspondiente a la solicitud de ${s.kind==='extension'?'prórroga / continuidad de ':''}licencia por Enfermedad por largo tratamiento, por el período comprendido desde ${validDateStr(d.desde)?fmtIso(d.desde):'[Desde]'} hasta ${validDateStr(d.hasta)?fmtIso(d.hasta):'[Hasta]'} inclusive.`,
    '',
    'Cargos / espacios curriculares alcanzados:',
    ...(cargosLines.length?cargosLines:['- [Verificar cargos afectados en DL-01]']),
    '',
    'Detalle de toda la documentación presentada:',
    ...includedDocs.map(doc=>`- ${doc.label} (${effectiveDocState(s,doc)})`),
    '',
    'Sin otro particular, saludo atentamente.',
    '',
    `Firma y aclaración: ${d.nombre||''}`
   ].join('\n');
  }

  function renderNoteWorkspace(host,s){
   const docDef=DOCUMENTS.find(d=>d.id==='note');
   const curState=effectiveDocState(s,docDef);
   const card=el('section',undefined,'adc-long-external-card');
   const headBar=el('div',undefined,'adc-long-doc-head');
   const left=el('div');
   left.append(el('h3',docDef.label),el('p','Nota con la plantilla aportada · Datos precargados del perfil y de esta gestión','adc-long-doc-sub'));
   const stateSel=el('select');stateSel.setAttribute('aria-label','Estado de Nota de solicitud de licencia');
   for(const st of STATES.filter(x=>x!=='No corresponde'))stateSel.append(new Option(st,st));
   stateSel.value=curState;stateSel.onchange=()=>setDocumentState('note',stateSel.value);
   headBar.append(left,stateSel);
   card.append(headBar);

   card.append(el('p','Revisá las cajas sobre la nota. Podés corregirlas para esta gestión antes de descargar o imprimir. La firma se realiza en papel.'));

   const pre=el('pre',buildNoteText(s),'adc-long-note-preview');
   pre.setAttribute('aria-label','Modelo de nota administrativa con detalle de documentación');
   const actions=el('div',undefined,'adc-long-viewer-toolbar');
   const copyBtn=btn('Copiar texto de la nota',async()=>{
    try{
     await navigator.clipboard.writeText(buildNoteText(s));
     status.textContent='Texto de referencia copiado al portapapeles.';
    }catch{
     status.textContent='Seleccioná el cuadro de texto manualmente para copiarlo.';
    }
    if(effectiveDocState(s,docDef)==='Pendiente')setDocumentState('note','En preparación');
   });
   const prepBtn=btn(curState==='Preparado'?'Nota marcada como Preparada ✓':'Marcar Nota como Preparada',()=>setDocumentState('note',curState==='Preparado'?'En preparación':'Preparado'),curState==='Preparado'?'is-prepared':'');
   const nextBtn=btn('Continuar a Certificado médico →',()=>openStep('certificate'),'alt');
   actions.append(copyBtn,prepBtn,nextBtn);
   const textReference=el('details');textReference.append(el('summary','Ver referencia de texto de la gestión'),pre);
   card.append(actions);
   const download=el('a','Descargar nota (PDF)','adc-long-download-btn');download.hidden=true;
   const print=btn('Imprimir nota',()=>{},'alt');print.disabled=true;
   actions.prepend(download,print);
   const noteStatus=el('p',undefined,'adc-long-note-status');noteStatus.setAttribute('role','status');
   const viewport=el('div',undefined,'adc-long-note-viewport');
   const paper=el('div',undefined,'adc-long-note-paper');viewport.append(paper);
   const frame=el('iframe');frame.hidden=true;frame.title='Impresión de nota de largo tratamiento';
   card.append(noteStatus,viewport,frame,textReference);
   host.append(card);
   paintNote(s,paper,frame,noteStatus,download,print);
  }

  function noteFields(s){
   const d=s.dl01||{},school=profileSchools().find(x=>x.id===String(d.institutionId));
   const posts=Object.values(s.posts||{}).filter(p=>p.included&&String(p.schoolId)===String(d.institutionId));
   const rev=[...new Set(posts.map(p=>p.revista).filter(Boolean))];
   const articles=[...new Set(posts.map(p=>typeof mapping==='function'?mapping(p,reason,d.pago)[1]:'').filter(Boolean))];
   const parts=iso=>validDateStr(iso)?iso.split('-'):['','',''];
   const [fy,fm,fd]=parts(d.desde),[ty,tm,td]=parts(d.hasta);
   const month=n=>n?new Date(2000,Number(n)-1,1).toLocaleDateString('es-AR',{month:'long'}):'';
   const longDate=iso=>validDateStr(iso)?`${iso.slice(8)} de ${month(iso.slice(5,7))} de ${iso.slice(0,4)}`:'';
   const defaults={lugar:school?.localidad||'',fecha:longDate(d.presentacion),destinatario:school?.name||'',profesional:'',nombre:d.nombre||'',dni:d.dni||'',articulo:articles.join(' / '),revista:rev.join(' / '),desdeDia:fd?String(Number(fd)):'',desdeMes:month(fm),hastaDia:td?String(Number(td)):'',hastaMes:month(tm),anio:fy===ty?fy:[fy,ty].filter(Boolean).join(' / '),aclaracion:d.nombre||'',firmaDni:d.dni||''};
   const boxes=[
    ['lugar','Lugar',280,98,125],['fecha','Fecha de entrega',417,98,106],
    ['destinatario','Institución destinataria',190,138.6,330],['profesional','Nombre del directivo (si consta)',126,168,153],
    ['nombre','Apellido y nombres',388,242,132],['dni','DNI',110,263,64],
    ['articulo','Artículo según el encuadre del trámite',132,304,36],['revista','Situación de revista',445,304,54],
    ['desdeDia','Día de inicio',246,325,24],['desdeMes','Mes de inicio',288,325,63],
    ['hastaDia','Día de finalización',370,325,23],['hastaMes','Mes de finalización',413,325,60],
    ['anio','Año del período',85,346,38],['aclaracion','Aclaración de firma',374-30*72/25.4,671,147+30*72/25.4],['firmaDni','DNI de firma',455,687,67]
   ];
   return boxes.map(([path,label,x,top,width])=>{
    let value=Object.hasOwn(s.documents?.note?.values||{},path)?String(s.documents.note.values[path]):defaults[path];
    if(path==='fecha'&&/^\d{2}\/\d{2}\/\d{4}$/.test(value))value=longDate(value.split('/').reverse().join('-'))||value;
    if(path==='destinatario'&&value===`Dirección de ${school?.name}`)value=school.name;
    return {path,label,x,top,width,height:14,textAlign:['lugar','aclaracion'].includes(path)?'right':'left',value};
   });
  }

  async function paintNote(s,paper,frame,noteStatus,download,print){
   const seq=++noteRenderSeq;
   noteStatus.textContent='Preparando nota con tus datos…';
   try{
    const fields=noteFields(s),{PDFDocument,StandardFonts,rgb}=window.PDFLib;
    const response=await fetch('assets/formularios/Nota-Largo-Tratamiento.pdf');
    if(!response.ok)throw Error('No se pudo cargar la plantilla de la nota.');
    const pdf=await PDFDocument.load(await response.arrayBuffer());
    const font=await pdf.embedFont(StandardFonts.Helvetica),page=pdf.getPage(0);
    const school=profileSchools().find(x=>x.id===String(s.dl01?.institutionId));
    const higher=/superior|terciario/i.test(school?.level||'');
    const heading=higher?'Al Sr/a Rector/a de':/secundario/i.test(school?.level||'')?'Al Sr/a Dir./a de':'Al Sr/a';
    page.drawRectangle({x:84, y:842.04-136-18,width:438,height:18,color:rgb(1,1,1)});
    page.drawText(heading,{x:84.984,y:693.58,size:12,font,color:rgb(0,0,0)});
    const layout=window.adcPdfOverlay.layout({template:{pages:[{width:595.56,height:842.04}],typography:{fontSize:11,minFontSize:7},fields:Object.fromEntries(fields.map(f=>[f.path,f]))},fields,values:Object.fromEntries(fields.map(f=>[f.path,f.value])),marked:new Set(),presented:(_,value)=>value,font});
    for(const f of fields)page.drawRectangle({x:f.x,y:842.04-f.top-f.height,width:f.width,height:f.height,color:rgb(1,1,1)});
    for(const command of layout.pages[0])if(command.kind==='text')page.drawText(command.text,{x:command.x,y:command.y,size:command.size,font,color:rgb(0,0,0)});
    const bytes=await pdf.save();
    const currentNote=()=>seq===noteRenderSeq&&paper.isConnected&&active&&current()?.id===s.id&&current()?.activeStep==='note';
    if(!currentNote())return;
    if(noteBlobUrl)URL.revokeObjectURL(noteBlobUrl);
    noteBlobUrl=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}));
    download.href=noteBlobUrl;download.download='Nota-largo-tratamiento.pdf';download.hidden=false;
    const ready=await window.adcDL01ShowPreview(frame,bytes,seq,print,noteStatus,{isCurrent:currentNote});
    if(!currentNote()||!ready)return;
    const source=frame.contentDocument.querySelector('canvas');
    const canvas=document.createElement('canvas');canvas.width=source.width;canvas.height=source.height;canvas.getContext('2d').drawImage(source,0,0);canvas.setAttribute('aria-label','Nota de solicitud de licencia completada');
    paper.replaceChildren(canvas);
    for(const f of layout.fields){
     const field=fields.find(x=>x.path===f.field.path),input=el('input');input.type='text';input.value=field.value;
     input.dataset.noteField=field.path;input.setAttribute('aria-label',field.label+' (en nota)');
     Object.assign(input.style,{left:`${field.x/595.56*100}%`,top:`${field.top/842.04*100}%`,width:`${field.width/595.56*100}%`,height:`${field.height/842.04*100}%`,fontSize:`${f.size/595.56*100}cqw`,textAlign:field.textAlign});
     input.onchange=()=>update(()=>{const cur=ensureUpgradedCurrent(current());cur.documents.note.values={...(cur.documents.note.values||{}),[field.path]:input.value};cur.documents.note.state='En preparación';});
     paper.append(input);
    }
    if(layout.errors.length){print.disabled=true;download.hidden=true;noteStatus.textContent=layout.errors.join(' ');}
    else noteStatus.textContent='Nota lista para revisar, descargar e imprimir. Completá el nombre del directivo si corresponde y firmá en papel.';
   }catch(error){if(seq===noteRenderSeq&&paper.isConnected)noteStatus.textContent='No se pudo preparar la nota: '+error.message;}
  }

  function renderExternalDocWorkspace(host,s,docDef){
   const curState=effectiveDocState(s,docDef);
   const card=el('section',undefined,'adc-long-external-card');
   const headBar=el('div',undefined,'adc-long-doc-head');
   const left=el('div');
   left.append(el('h3',docDef.label),el('p',docDef.id==='certificate'?'Documentación médica externa · No adjuntar ni transcribir diagnósticos en ADC':'Circuito externo en plataforma oficial SIE · Reconocimientos Médicos','adc-long-doc-sub'));
   const stateSel=el('select');stateSel.setAttribute('aria-label','Estado de '+docDef.label);
   for(const st of STATES.filter(x=>x!=='No corresponde'))stateSel.append(new Option(st,st));
   stateSel.value=curState;stateSel.onchange=()=>setDocumentState(docDef.id,stateSel.value);
   headBar.append(left,stateSel);
   card.append(headBar);

   if(docDef.id==='certificate'){
    card.append(
     el('p','Según el Instructivo Docente de Reconocimientos Médicos (página 8), el certificado médico actualizado se gestiona con tu profesional tratante y se presenta exclusivamente por el canal oficial (SIE / institución según corresponda).'),
     el('p','Por resguardo de datos sensibles, ADC no solicita ni almacena archivos clínicos, estudios ni diagnósticos.','adc-long-privacy-note')
    );
   }else{
    card.append(
     el('p','El dictamen médico se tramita fuera de ADC a través del Sistema de Información Educativa (SIE) y la Unidad de Reconocimientos Médicos (URM) o Junta Médica (páginas 4 a 7 del Instructivo consultado). Podés llevar el control personal de cada instancia externa aquí:')
    );
    const sieBox=el('fieldset',undefined,'adc-long-note-checklist');
    sieBox.append(el('legend','Seguimiento personal del circuito SIE / URM'));
    const checks=s.documents?.dictamen?.sieChecks||{};
    for(const st of SIE_STEPS){
     const lbl=el('label');
     const chk=el('input');chk.type='checkbox';chk.checked=Boolean(checks[st.id]);
     chk.onchange=()=>update(()=>{
      const cur=ensureUpgradedCurrent(current());
      const prevChecks=cur.documents.dictamen?.sieChecks||{};
      cur.documents.dictamen={...(cur.documents.dictamen||{}),sieChecks:{...prevChecks,[st.id]:chk.checked}};
      if(cur.documents.dictamen.state==='Pendiente'&&chk.checked)cur.documents.dictamen.state='En preparación';
     });
     lbl.append(chk,' '+st.label);
     sieBox.append(lbl);
    }
    card.append(sieBox);
   }

   if(docDef.id==='certificate'){
    const illustration=el('figure',undefined,'adc-long-certificate-example');
    illustration.append(el('figcaption','Certificado médico actualizado · Ilustración orientativa'));
    const image=el('img');
    image.src='assets/img/ADC_certificado_medico_muestra.jpg';
    image.alt='Ejemplo ilustrativo de certificado médico actualizado con datos ficticios.';
    image.decoding='async';
    illustration.append(image);
    card.append(illustration);
   }

   const srcInfo=sources.manual;
   const srcP=el('p',undefined,'adc-long-source');
   const srcLink=el('a',srcInfo.label);srcLink.href=srcInfo.url;srcLink.target='_blank';srcLink.rel='noopener noreferrer';
   srcP.append('Fuente: ',srcLink,' · '+srcInfo.note);
   card.append(srcP);

   const actions=el('div',undefined,'adc-long-viewer-toolbar');
   const prepBtn=btn(curState==='Preparado'?'Marcado como Preparado ✓':'Marcar como Preparado',()=>setDocumentState(docDef.id,curState==='Preparado'?'En preparación':'Preparado'),curState==='Preparado'?'is-prepared':'');
   const backDl01Btn=btn('Ir al visor DL-01',()=>openStep('dl01'),'alt');
   actions.append(prepBtn,backDl01Btn);
   card.append(actions);
   host.append(card);
   if(docDef.id==='dictamen'){
    const example=el('figure',undefined,'adc-long-dictamen-example');
    const caption=el('figcaption','Dictamen médico — SIE · Ejemplo anonimizado');
    const frame=el('iframe');frame.title='Ejemplo anonimizado de dictamen médico — SIE';
    const message=el('p',undefined,'adc-long-dictamen-status');message.setAttribute('role','status');
    const unusedPrint=btn('Imprimir ejemplo',()=>{});unusedPrint.hidden=true;
    example.append(caption,message,frame);
    srcP.before(example);
    (async()=>{
     try{
      const response=await fetch('assets/formularios/SR-01-Ejemplo-ADC-Anonimizado.pdf');
      if(!response.ok)throw Error('No se pudo cargar el PDF de ejemplo.');
      const bytes=new Uint8Array(await response.arrayBuffer());
      const isCurrent=()=>frame.isConnected&&active&&current()?.id===s.id&&current()?.activeStep==='dictamen';
      if(!isCurrent())return;
      const ready=await window.adcDL01ShowPreview(frame,bytes,1,unusedPrint,message,{isCurrent});
      if(!ready||!isCurrent())return;
      frame.contentDocument.title=frame.title;
      frame.contentDocument.querySelectorAll('canvas').forEach((canvas,index)=>canvas.setAttribute('aria-label',`Dictamen médico de ejemplo · página ${index+1}`));
      message.textContent='Ejemplo ilustrativo anonimizado. No corresponde al dictamen de esta gestión.';
     }catch(error){if(frame.isConnected)message.textContent='No se pudo mostrar el ejemplo: '+error.message;}
    })();
   }
  }

  function renderIntakeWizard(host){
   const dialog=el('dialog',undefined,'mt2-dialog adc-long-intake-dialog');
   const schools=profileSchools().filter(s=>s.entries.length);
   host.append(dialog);
   const closeDialog=()=>{
    if(dialog.open)dialog.close();
    intakeDismissed=true;
    render();
   };
   function renderStep(){
    dialog.replaceChildren();
    const header=el('div',undefined,'mt2-dialog-heading');
    const titleText=intakeFlow.step===1?'¿Qué necesitás realizar?':intakeFlow.step===2?'¿En qué institución vas a presentar?':intakeFlow.step===3?'Días indicados':intakeFlow.step===4?'¿Qué día vas a entregar la documentación?':'Confirmá la información del Perfil Docente';
    const titleNode=el('h2',titleText);
    const closeButton=btn('×',closeDialog,'mt2-dialog-close');
    closeButton.setAttribute('aria-label','Cancelar recorrido');
    header.append(titleNode,closeButton);
    const body=el('div');
    body.append(el('p',intakeFlow.step<=4?`Paso ${intakeFlow.step} de 4`:'Revisión previa','mt2-muted'));

    if(intakeFlow.step===1){
     body.append(el('p','Elegí cómo vas a iniciar el trámite.'));
     const choices=el('div',undefined,'adc-long-chooser-actions');
     choices.append(
      btn('Solicitar la licencia por Primera Vez',()=>{intakeFlow.kind='first';intakeFlow.step=2;renderStep();},'adc-long-primary-choice'),
      btn('Solicitar una Prórroga o Continuidad',()=>{intakeFlow.kind='extension';intakeFlow.step=2;renderStep();},'adc-long-secondary-choice')
     );
     body.append(choices);
    }else if(intakeFlow.step===2){
     body.append(el('p','Seleccioná la institución cuyos cargos y horas se incluirán en la declaración.'));
     const schoolSelect=el('select');schoolSelect.id='adcLongIntakeSchool';schoolSelect.required=true;
     schoolSelect.append(new Option('Seleccioná una institución',''));
     for(const school of schools)schoolSelect.append(new Option(`${school.name||'Institución sin nombre'} · ${school.entries.length} cargo(s) / espacio(s)`,school.id));
     schoolSelect.value=intakeFlow.institutionId;
     const label=el('label','Institución');label.htmlFor=schoolSelect.id;label.append(schoolSelect);
     body.append(label);
     if(!schools.length)body.append(el('p','No hay instituciones con cargos o espacios curriculares en Mi Perfil Docente. Revisá ese perfil antes de continuar.','adc-long-field-alert'));
     const footer=el('div',undefined,'mt2-dialog-footer');
     footer.append(
      btn('Volver',()=>{intakeFlow.step=1;renderStep();},'mt2-secondary'),
      btn('Continuar',()=>{
       if(!schoolSelect.reportValidity())return;
       intakeFlow.institutionId=schoolSelect.value;intakeFlow.step=3;renderStep();
      },'mt2-open')
     );
     dialog.append(header,body,footer);
     return;
    }else if(intakeFlow.step===3){
     const school=schools.find(s=>s.id===intakeFlow.institutionId);
     const calendar=window.adcRequestCalendarView;
     const rawSchool=typeof inst==='undefined'||!Array.isArray(inst)?null:inst.find(s=>String(s.id)===intakeFlow.institutionId);
     body.append(el('p',`Indicá la duración y el período correspondiente a ${school?.name||'la institución seleccionada'}.`));
     const daysLabel=el('label','Días indicados (opcional)');
     const days=el('input');days.type='number';days.min='1';days.step='1';days.id='adcLongIntakeDays';days.value=intakeFlow.days||'';
     daysLabel.htmlFor=days.id;daysLabel.append(days);
     const dates=el('div',undefined,'mt2-license-dates');
     const fromLabel=el('label','Desde'),untilLabel=el('label','Hasta');
     const from=el('input');from.type='date';from.id='adcLongIntakeFrom';from.required=true;from.value=intakeFlow.desde||'';
     const until=el('input');until.type='date';until.id='adcLongIntakeUntil';until.required=true;until.value=intakeFlow.hasta||'';
     fromLabel.htmlFor=from.id;fromLabel.append(from);untilLabel.htmlFor=until.id;untilLabel.append(until);
     dates.append(fromLabel,untilLabel);
     const estimate=el('p',undefined,'mt2-muted');estimate.setAttribute('role','status');
     body.append(daysLabel,dates,estimate);
     if(calendar){
      const toggle=btn('Ver en Mi Agenda Escolar','mt2-secondary');
      const panel=el('dialog',undefined,'mt2-agenda-picker');panel.setAttribute('aria-label','Calendario de Agenda Escolar');
      const calendarHead=el('div',undefined,'mt2-agenda-heading');
      const year=el('input');year.type='number';year.min='1900';year.max='2100';year.value=String(Number((intakeFlow.desde||'').slice(0,4))||new Date().getFullYear());year.setAttribute('aria-label','Año del calendario');
      calendarHead.append(el('strong','Calendario escolar'),year);
      const targets=el('div',undefined,'mt2-agenda-targets'),pickFrom=btn('Marcar Desde','mt2-secondary'),pickUntil=btn('Marcar Hasta','mt2-secondary');
      targets.append(pickFrom,pickUntil);
      const hint=el('p',undefined,'mt2-muted'),months=el('div',undefined,'mt2-agenda-months');
      const coverage=el('p',undefined,'mt2-muted'),legend=el('p',undefined,'mt2-agenda-legend');
      legend.innerHTML='<span class="adc-holiday">Feriado</span> · <span class="adc-closure">Asueto / cierre</span> · <span class="adc-school-event">Evento escolar</span>';
      const closeCalendar=btn('Cerrar calendario','mt2-secondary');
      panel.append(calendarHead,targets,hint,months,coverage,legend,closeCalendar);
      body.append(toggle,panel);
      let month=null,target='from',manualUntil=Boolean(intakeFlow.hasta),lastEstimate='';
      function renderCalendar(){
       const y=Number(year.value);if(!year.checkValidity()||!y)return;
       calendar.render(months,y,month,{from:from.value,until:until.value,selectedDay:target==='from'?from.value:until.value,pickEnd:false,years:Array.from({length:201},(_,i)=>1900+i),institution:rawSchool,scoped:true,schoolLink:false});
       coverage.textContent=calendar.status(y,rawSchool);
       hint.textContent=target==='from'?'Elegí Desde en el calendario.':'Elegí Hasta en el calendario.';
       pickUntil.disabled=!from.value;
      }
      function estimateUntil(){
       const dayCount=days.value?Number(days.value):0;
       const suggested=dayCount>0&&dayCount<=366?calendar.estimateCorridos(from.value,dayCount)||'':'';
       if(suggested&&(!manualUntil||until.value===lastEstimate)){until.value=suggested;lastEstimate=suggested;manualUntil=false;}
       else if(!suggested&&!manualUntil&&until.value===lastEstimate){until.value='';lastEstimate='';}
       until.min=from.value;
       estimate.textContent=suggested?`Hasta estimado: ${fmtIso(suggested)} · ${days.value} día(s) corridos, contando Desde. Podés ajustarlo manualmente.`:dayCount>366?'Para duraciones mayores, indicá Desde y Hasta manualmente; la estimación del calendario compartido llega hasta 366 días.':'Ingresá los días indicados para estimar Hasta, o elegí ambas fechas manualmente.';
       renderCalendar();
      }
      from.addEventListener('change',()=>{if(until.value&&until.value<from.value){until.value='';manualUntil=false;}estimateUntil();});
      until.addEventListener('input',()=>{manualUntil=true;renderCalendar();});
      days.addEventListener('input',estimateUntil);
      from.addEventListener('focus',()=>{target='from';renderCalendar();});
      until.addEventListener('focus',()=>{target='until';renderCalendar();});
      pickFrom.onclick=()=>{target='from';renderCalendar();};
      pickUntil.onclick=()=>{target='until';renderCalendar();};
      toggle.onclick=()=>{month=null;if(from.value)year.value=from.value.slice(0,4);renderCalendar();if(!panel.open)panel.showModal();months.querySelector('button')?.focus();};
      closeCalendar.onclick=()=>{panel.close();toggle.focus();};
      year.onchange=()=>{month=null;renderCalendar();};
      months.onclick=event=>{
       const control=event.target.closest('button');if(!control)return;
       const action=control.dataset.monthAction,iso=control.dataset.date;
       if(action!==undefined){
        if(action==='back')month=null;
        else if(action==='prev'||action==='next'){const value=new Date(Date.UTC(Number(year.value),month+(action==='next'?1:-1),1));year.value=String(value.getUTCFullYear());month=value.getUTCMonth();}
        else month=Number(action);
        renderCalendar();return;
       }
       if(!iso)return;
       if(target==='until'&&iso<from.value){hint.textContent='Hasta debe ser igual o posterior a Desde.';return;}
       if(target==='from'){from.value=iso;if(until.value&&until.value<iso){until.value='';manualUntil=false;}estimateUntil();target='until';}
       else{until.value=iso;manualUntil=true;renderCalendar();}
      };
      estimateUntil();
     }else{
      estimate.textContent='Ingresá días para estimar Hasta, o completá ambas fechas manualmente.';
      from.addEventListener('change',()=>{until.min=from.value;});
     }
     const footer=el('div',undefined,'mt2-dialog-footer');
     footer.append(
      btn('Volver',()=>{intakeFlow.step=2;renderStep();},'mt2-secondary'),
      btn('Continuar',()=>{
       if(days.value&&!days.checkValidity()){days.reportValidity();return;}
       if(!from.reportValidity()||!until.reportValidity())return;
       if(!validDateStr(from.value)||!validDateStr(until.value)||until.value<from.value){
        until.setCustomValidity('Hasta debe ser una fecha válida igual o posterior a Desde.');until.reportValidity();until.setCustomValidity('');return;
       }
       intakeFlow.days=days.value;intakeFlow.desde=from.value;intakeFlow.hasta=until.value;
       intakeFlow.step=4;renderStep();
      },'mt2-open')
     );
     dialog.append(header,body,footer);
     return;
    }else if(intakeFlow.step===4){
     body.append(el('p','Ingresá la fecha de entrega o elegila en el calendario.'));
     const label=el('p','Fecha de entrega de documentación','adc-long-delivery-title');
     const row=el('div',undefined,'adc-long-delivery-date');
     const manual=el('input');manual.type='text';manual.id='adcLongIntakeDelivery';manual.placeholder='dd/mm/aaaa';manual.inputMode='numeric';manual.maxLength=10;manual.required=true;
     manual.value=validDateStr(intakeFlow.presentacion)?fmtIso(intakeFlow.presentacion):'';
     const manualLabel=el('label','Escribe directamente');manualLabel.htmlFor=manual.id;
     const calendar=el('input');calendar.type='date';calendar.id='adcLongIntakeDeliveryCalendar';calendar.setAttribute('aria-label','Elegir fecha de entrega en el calendario');calendar.value=intakeFlow.presentacion||'';
     const calendarLabel=el('label','O selecciona del calendario');calendarLabel.htmlFor=calendar.id;
     const readDate=()=>{
      const parsed=window.adcDates?.parse?window.adcDates.parse(manual.value):null;
      if(parsed)return validDateStr(parsed.iso)?parsed.iso:'';
      const match=manual.value.trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
      const iso=match?`${match[3]}-${match[2]}-${match[1]}`:'';
      return validDateStr(iso)?iso:'';
     };
     manual.addEventListener('input',()=>{manual.setCustomValidity('');calendar.value=readDate();intakeFlow.presentacion=calendar.value;});
     calendar.addEventListener('change',()=>{manual.value=calendar.value?fmtIso(calendar.value):'';manual.setCustomValidity('');intakeFlow.presentacion=calendar.value;});
     row.append(manualLabel,manual,calendarLabel,calendar);body.append(label,row);
     const footer=el('div',undefined,'mt2-dialog-footer');
     footer.append(
      btn('Volver',()=>{intakeFlow.step=3;renderStep();},'mt2-secondary'),
      btn('Continuar',()=>{
       const iso=readDate();
       manual.setCustomValidity(iso?'':'Ingresá una fecha válida con formato dd/mm/aaaa.');
       if(!manual.reportValidity())return;
       intakeFlow.presentacion=iso;intakeFlow.step=5;renderStep();
      },'mt2-open')
     );
     dialog.append(header,body,footer);return;
    }else{
     const profile={personal:profilePersonal(),institutions:profileSchools()};
     const school=profile.institutions.find(s=>s.id===intakeFlow.institutionId);
     const personal=profile.personal,identity=el('dl');
     for(const [label,value] of [
      ['Apellido y nombres',[personal.apellidos,personal.nombres].filter(Boolean).join(', ')||personal.nombre||'Sin completar'],
      ['Fecha de entrega',fmtIso(intakeFlow.presentacion)],
      ['DNI',personal.dni||'Sin completar'],
      ['Sexo',personal.sexo||'Sin completar']
     ]){
      const line=el('div'),dt=el('dt',label),dd=el('dd',value);line.append(dt,dd);identity.append(line);
     }
     body.append(identity,el('h3','Institución y cargos que se precargarán'));
     if(school){
      body.append(el('p',`${school.name}${school.office?` · Oficina ${school.office}`:''}${school.cue?` · CUE ${school.cue}`:''} · ${school.level}${school.localidad?` · ${school.localidad}`:''}`));
      const entries=el('ul');
      for(const entry of school.entries){
       const role=entry.type==='cargo'?entry.cargoName||'Cargo':entry.subject||'Espacio curricular';
       const details=[entry.course,entry.revista,entry.turno].filter(Boolean).join(' · ');
       entries.append(el('li',[role,details,`${entry.weeklyHours} hora(s) semanales`].filter(Boolean).join(' — ')));
      }
      body.append(entries);
     }else body.append(el('p','La institución seleccionada ya no figura en Mi Perfil Docente. Volvé a seleccionarla antes de continuar.','adc-long-field-alert'));
     body.append(el('p','La gestión guardará esta información como referencia. Las ediciones posteriores del DL-01 no modificarán Mi Perfil Docente ni declaraciones anteriores.','adc-long-hint'));
     if(intakeFlow.kind==='extension')body.append(el('p','La prórroga se vinculará automáticamente solo si hay una única gestión previa para esta institución; en otro caso, la referencia quedará pendiente de revisión.','adc-long-hint'));
     intakeFlow.reviewProfile=profile;
    }

    const footer=el('div',undefined,'mt2-dialog-footer');
    if(intakeFlow.step===1){
     footer.append(btn('Cancelar',closeDialog,'mt2-secondary'));
    }else if(intakeFlow.step===5){
     footer.append(
      btn('Volver',()=>{intakeFlow.step=4;renderStep();},'mt2-secondary'),
      btn('Confirmar y abrir DL-01',()=>{
       const selected=intakeFlow.reviewProfile?.institutions.find(s=>s.id===intakeFlow.institutionId);
       if(!selected?.entries.length){intakeFlow.step=2;renderStep();return;}
       const matches=intakeFlow.kind==='extension'?candidateOrigins().filter(item=>{
        const origin=ensureHydrated(item);
        return String(origin.dl01?.institutionId||'')===selected.id;
       }):[];
       const linked=matches.length===1?matches[0]:null;
       dialog.close();intakeDismissed=true;
       createManagement(intakeFlow.kind,{
        originId:linked?.id||null,
        originPending:intakeFlow.kind==='extension'&&!linked,
        intake:{institutionId:selected.id,days:intakeFlow.days,desde:intakeFlow.desde,hasta:intakeFlow.hasta,presentacion:intakeFlow.presentacion},
        profile:intakeFlow.reviewProfile
       });
      },'mt2-open')
     );
    }
    dialog.append(header,body,footer);
   }
   dialog.addEventListener('cancel',event=>{event.preventDefault();closeDialog();});
   dialog.addEventListener('click',event=>{
    if(event.target!==dialog)return;
    const rect=dialog.getBoundingClientRect();
    if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)closeDialog();
   });
   renderStep();
   dialog.showModal();
  }

  function renderChooser(host){
   const chooseSec=el('section',undefined,'adc-long-chooser-card');
   chooseSec.append(
    el('h3','Antes de completar el DL-01'),
    el('p','Indicá el tipo de solicitud, la institución y el período. Después podrás revisar los datos del Perfil Docente que se precargarán.')
   );
   chooseSec.append(btn('Iniciar solicitud',()=>{intakeDismissed=false;render();}));
   host.append(chooseSec);

   if(db?.items?.length){
    const savedSec=el('section',undefined,'adc-long-saved-card');
    savedSec.append(el('h3','Solicitudes guardadas en este dispositivo'));
    const list=el('div',undefined,'adc-long-saved-list');
    for(const item of [...db.items].reverse().slice(0,10)){
     const h=ensureHydrated(item);
     const range=validDateStr(h.dl01?.desde)&&validDateStr(h.dl01?.hasta)?`${fmtIso(h.dl01.desde)} al ${fmtIso(h.dl01.hasta)}`:'Período pendiente';
     const prepCount=DOCUMENTS.filter(d=>effectiveDocState(h,d)==='Preparado').length;
     const row=el('div',undefined,'adc-long-saved-row');
     const desc=el('div');
     const kindLabel=item.kind==='extension'?'Prórroga / continuidad':item.kind==='continue'?'Solicitud en curso':'Primera solicitud';
     desc.append(
      el('strong',`${kindLabel} · ${range}`),
      el('small',`Actualizada ${new Date(item.updatedAt||item.createdAt).toLocaleDateString('es-AR')} · ${prepCount}/${DOCUMENTS.length} preparados`)
     );
     const resumeBtn=btn('Retomar gestión',()=>{
      update(()=>{db.current=item.id;ensureUpgradedCurrent(item);},{silentRender:true});
      screenMode='workspace';
      openStep(h.activeStep||'dl01');
     },'alt');
     row.append(desc,resumeBtn);
     list.append(row);
    }
    savedSec.append(list);
    host.append(savedSec);
   }

   if(intakeDismissed)return;
   intakeFlow=intakeFlow||{step:1,kind:'',institutionId:'',days:'',desde:'',hasta:''};
   renderIntakeWizard(host);
  }

  function render(){
   content.replaceChildren();
   if(!db)return;
   if(screenMode!=='workspace'||!current()){
    renderChooser(content);
    show();
    return;
   }
   const s=currentHydrated();
   const activeId=s.activeStep||'dl01';
   const docDef=DOCUMENTS.find(d=>d.id===activeId)||DOCUMENTS[0];
   if(docDef.id==='dl01')renderDL01Editor(content,s);
   else if(docDef.id==='note')renderNoteWorkspace(content,s);
   else if(!docDef.formId)renderExternalDocWorkspace(content,s,docDef);
   renderSidebar();
   show();
  }

  // ===== Entrega final: ventana con los formularios para descargar o imprimir, y ZIP =====
  const SVG_ATTR='viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"';
  const SVG_DL=`<svg ${SVG_ATTR}><path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/></svg>`;
  const SVG_PR=`<svg ${SVG_ATTR}><path d="M6 8V3h12v5M6 17H3V8h18v9h-3M6 14h12v7H6Z"/></svg>`;
  const finalDialog=el('dialog',undefined,'adc-long-final-dialog');
  finalDialog.setAttribute('aria-labelledby','adcLongFinalTitle');
  const finalBody=el('div',undefined,'adc-long-final-body');
  finalDialog.append(finalBody);document.body.append(finalDialog);
  let finalBusy=false,finalTrigger=null,suppressNextClose=false;
  finalDialog.addEventListener('close',()=>{if(suppressNextClose){suppressNextClose=false;return;}const t=finalTrigger;finalTrigger=null;t?.focus?.({preventScroll:true});});
  const finalSection=el('section',undefined,'mt2-dl01-sidebar adc-long-final-launch');finalSection.hidden=true;
  const finalLaunchBtn=btn('Descargar o imprimir formularios',()=>openFinal(finalLaunchBtn));
  finalSection.append(el('h4','Entrega final'),el('p','Toda la documentación aplicable está preparada. Descargá o imprimí cada formulario, o bajalos juntos en un ZIP.'),finalLaunchBtn);
  function allPrepared(s){
   if(!s)return false;
   const applicable=DOCUMENTS.map(d=>effectiveDocState(s,d)).filter(st=>st!=='No corresponde');
   return applicable.length>0&&applicable.every(st=>st==='Preparado');
  }
  const slug=t=>String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^A-Za-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,48)||'documento';
  function finalItems(s){
   const items=[],bySchool=new Map();
   for(const p of Object.values(s.posts||{})){if(p?.included){const id=String(p.schoolId||'');if(!bySchool.has(id))bySchool.set(id,p.schoolName||'');}}
   if(!bySchool.size)bySchool.set(String(s.dl01?.institutionId||''),'');
   for(const [schoolId,name] of bySchool)items.push({id:'dl01:'+schoolId,kind:'dl01',schoolId,label:'DL-01 — Disposición de Licencia'+(name?' · '+name:''),file:'DL-01_'+slug(name||'licencia')+'.pdf',note:'Formulario oficial con tus datos precargados.'});
   const stateOf=id=>effectiveDocState(s,DOCUMENTS.find(d=>d.id===id));
   if(stateOf('ol01')!=='No corresponde')items.push({id:'ol01',kind:'ol01',label:'OL-01 — Solicitud de Licencia',file:'OL-01_solicitud-de-licencia.pdf',note:'Se genera desde el formulario OL-01 completado en ADC.'});
   if(stateOf('dj01')!=='No corresponde')items.push({id:'dj01',kind:'dj01',label:'DJ-01 — Declaración Jurada de Cargos y Horarios',file:'DJ-01_cargos-y-horarios.pdf',note:'Se genera desde el DJ-01 con los cargos y horarios del Perfil Docente.'});
   if(stateOf('note')!=='No corresponde')items.push({id:'note',kind:'note',label:'Nota de solicitud de licencia',file:'Nota-solicitud-de-licencia.pdf',note:'Modelo administrativo con el detalle de la documentación presentada.'});
   if(stateOf('certificate')!=='No corresponde')items.push({id:'certificate',external:true,label:'Certificado médico',note:'Lo gestionás con tu médico y se presenta por el canal oficial. ADC no genera ni almacena este archivo.'});
   if(stateOf('dictamen')!=='No corresponde')items.push({id:'dictamen',external:true,label:'Dictamen médico — SIE',note:'Se tramita en SIE / URM. ADC no genera ni almacena este archivo.'});
   return items;
  }
  const wait=ms=>new Promise(r=>setTimeout(r,ms));
  async function poll(get,timeout=9000){const t=Date.now();for(;;){const v=get();if(v)return v;if(Date.now()-t>timeout)return null;await wait(150);}}
  async function buildNotePdf(s){
   const {PDFDocument,StandardFonts,rgb}=window.PDFLib;
   try{
    const fields=noteFields(s);
    const response=await fetch('assets/formularios/Nota-Largo-Tratamiento.pdf');
    if(response.ok&&window.adcPdfOverlay?.layout){
     const pdf=await PDFDocument.load(await response.arrayBuffer());
     const font=await pdf.embedFont(StandardFonts.Helvetica),page=pdf.getPage(0);
     const school=profileSchools().find(x=>x.id===String(s.dl01?.institutionId));
     const higher=/superior|terciario/i.test(school?.level||'');
     const heading=higher?'Al Sr/a Rector/a de':/secundario/i.test(school?.level||'')?'Al Sr/a Dir./a de':'Al Sr/a';
     page.drawRectangle({x:84,y:842.04-136-18,width:438,height:18,color:rgb(1,1,1)});
     page.drawText(heading,{x:84.984,y:693.58,size:12,font,color:rgb(0,0,0)});
     const layout=window.adcPdfOverlay.layout({template:{pages:[{width:595.56,height:842.04}],typography:{fontSize:11,minFontSize:7},fields:Object.fromEntries(fields.map(f=>[f.path,f]))},fields,values:Object.fromEntries(fields.map(f=>[f.path,f.value])),marked:new Set(),presented:(_,value)=>value,font});
     for(const f of fields)page.drawRectangle({x:f.x,y:842.04-f.top-f.height,width:f.width,height:f.height,color:rgb(1,1,1)});
     for(const command of layout.pages[0])if(command.kind==='text')page.drawText(command.text,{x:command.x,y:command.y,size:command.size,font,color:rgb(0,0,0)});
     return pdf.save();
    }
   }catch{}
   const pdf=await PDFDocument.create(),font=await pdf.embedFont(StandardFonts.Helvetica),bold=await pdf.embedFont(StandardFonts.HelveticaBold);
   const W=595.28,H=841.89,margin=56,size=11,lead=16,maxWidth=W-margin*2;
   const clean=t=>String(t).replace(/[^\x20-\x7E\xA0-\xFF]/g,'');
   let page=pdf.addPage([W,H]),y=H-margin;
   page.drawText('Nota de solicitud de licencia',{x:margin,y,size:14,font:bold,color:rgb(0.08,0.3,0.61)});y-=lead*2;
   for(const raw of buildNoteText(s).split('\n')){
    const words=clean(raw).split(/\s+/).filter(Boolean);let line='';const lines=[];
    for(const w of words){const test=line?line+' '+w:w;if(font.widthOfTextAtSize(test,size)>maxWidth&&line){lines.push(line);line=w;}else line=test;}
    lines.push(line);
    for(const l of lines){if(y<margin){page=pdf.addPage([W,H]);y=H-margin;}if(l)page.drawText(l,{x:margin,y,size,font,color:rgb(0,0,0)});y-=lead;}
   }
   return pdf.save();
  }
  let correctingDJ01=false;
  async function captureFormPdf(formId,s){
   const docDef=DOCUMENTS.find(d=>d.formId===formId);
   opening=true;
   try{
    if(!window.adcMT2Documents.open(formId,{reason,trigger:null,fromTra01:true,management:s}))throw Error('no se pudo abrir '+docDef.code+' (hay cambios pendientes en el formulario activo).');
    currentExternalForm=formId;
    let href;
    if(formId==='ol01'){
     const sel='#adcOLPreview a[download]',before=document.querySelector(sel)?.href||'',statusEl=document.getElementById('adcOLStatus'),beforeMsg=statusEl?.textContent||'',trigger=document.querySelector('#adcOL button[data-ol-action=preview]');
     if(!trigger)throw Error('OL-01 no está disponible.');
     trigger.click();
     const outcome=await poll(()=>{
      const a=document.querySelector(sel);
      if(a&&a.href&&a.href!==before)return {ok:true,href:a.href};
      const guided=document.querySelector('#adcOL .adc-blocking-guide:not([hidden]),#adcOL [data-guided-blocking]:not([hidden])');
      if(guided)return {ok:false,msg:'OL-01 tiene campos obligatorios pendientes en su visor.'};
      const curMsg=(statusEl?.textContent||'').trim();
      if(curMsg&&curMsg!==beforeMsg&&!/preparando|lista/i.test(curMsg))return {ok:false,msg:curMsg};
      return null;
     },6000);
     if(!outcome?.ok)throw Error(outcome?.msg||'OL-01 requiere datos pendientes. Revisá el formulario.');
     href=outcome.href;
    }else{
     const decision=await window.adcDJ01Validation.confirm('download');
     correctingDJ01=decision==='correct';
     if(decision!==true)throw Error('Se canceló la salida de DJ-01 para revisar el formulario.');
     return await window.adcDJ01Casilleros.buildPdf();
    }
    return new Uint8Array(await (await fetch(href)).arrayBuffer());
   }finally{
    document.querySelector('.dj01-validation-backdrop:not([hidden]) [data-dj-validation-cancel]')?.click();
    opening=false;
   }
  }
  async function pdfBytesFor(item,s){
   if(item.kind==='dl01'){const result=await adcDL01BuildPdf(buildDL01SnapshotForPdf(s,item.schoolId));return result.pdf;}
   if(item.kind==='note')return buildNotePdf(s);
   return captureFormPdf(item.kind,s);
  }
  async function restoreWorkspace(){
   opening=true;
   try{if(window.adcNavigation.current()!=='tramites2')window.adcNavigation.go('tramites2');}finally{opening=false;}
   currentExternalForm=null;screenMode='workspace';active=true;
   const s=current();
   if(s&&['ol01','dj01'].includes(s.activeStep))update(()=>{ensureUpgradedCurrent(current()).activeStep='dl01';},{silentRender:true});
   render();show();
  }
  async function withViewsFree(fn){
   correctingDJ01=false;
   const reopen=finalDialog.open;
   if(reopen){suppressNextClose=true;finalDialog.close();}
   try{return await fn();}
   finally{if(!correctingDJ01){await restoreWorkspace();if(reopen&&!finalDialog.open)finalDialog.showModal();}}
  }
  function triggerDownload(bytes,name,type='application/pdf'){
   const url=URL.createObjectURL(new Blob([bytes],{type})),a=document.createElement('a');
   a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
  }
  async function printBytes(bytes){
   const frame=el('iframe');
   frame.className='adc-long-print-frame';frame.title='Impresión de documento';frame.setAttribute('aria-hidden','true');
   document.body.append(frame);
   const dummyBtn=el('button'),dummyStatus=el('p'),token={};
   try{
    if(typeof window.adcDL01ShowPreview==='function'){
     const ok=await window.adcDL01ShowPreview(frame,bytes,token,dummyBtn,dummyStatus,{isCurrent:()=>frame.isConnected});
     if(!ok)throw Error(dummyStatus.textContent||'No se pudo preparar la vista de impresión.');
     dummyBtn.click();
     if(/No se pudo iniciar/i.test(dummyStatus.textContent||''))throw Error(dummyStatus.textContent);
    }else{
     const url=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}));
     await new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>reject(Error('Tiempo agotado al cargar el PDF.')),8000);
      frame.onload=()=>{clearTimeout(timer);try{frame.contentWindow.focus();frame.contentWindow.print();resolve();}catch(e){reject(e);}};
      frame.src=url;
     });
     setTimeout(()=>URL.revokeObjectURL(url),60000);
    }
   }finally{
    setTimeout(()=>frame.remove(),60000);
   }
  }
  function setFinalDisabled(value){for(const b of finalDialog.querySelectorAll('[data-final-action],[data-final-zip]'))b.disabled=value;}
  async function runItemAction(item,action,rowStatus){
   if(finalBusy)return;
   finalBusy=true;setFinalDisabled(true);rowStatus.textContent=action==='print'?'Preparando impresión…':'Preparando archivo…';
   try{
    const s=currentHydrated(),run=()=>pdfBytesFor(item,s);
    const bytes=item.kind==='ol01'||item.kind==='dj01'?await withViewsFree(run):await run();
    if(action==='download'){triggerDownload(bytes,item.file);rowStatus.textContent='Descarga iniciada · '+item.file;}
    else{await printBytes(bytes);rowStatus.textContent='Diálogo de impresión solicitado.';}
   }catch(error){rowStatus.textContent='No se pudo '+(action==='print'?'imprimir':'descargar')+': '+error.message;}
   finally{finalBusy=false;setFinalDisabled(false);}
  }
  async function runZip(zipStatus){
   if(finalBusy)return;
   finalBusy=true;setFinalDisabled(true);
   const s=currentHydrated(),items=finalItems(s).filter(i=>!i.external),files=[],omitted=[];
   try{
    for(const it of items.filter(i=>i.kind==='dl01'||i.kind==='note')){zipStatus.textContent='Preparando '+it.file+'…';try{files.push({name:it.file,data:await pdfBytesFor(it,s)});}catch(error){omitted.push(it.label+' ('+error.message+')');}}
    const forms=items.filter(i=>i.kind==='ol01'||i.kind==='dj01');
    if(forms.length){
     zipStatus.textContent='Recopilando OL-01 y DJ-01 desde sus formularios…';
     await withViewsFree(async()=>{for(const it of forms){try{files.push({name:it.file,data:await pdfBytesFor(it,s)});}catch(error){omitted.push(it.label+': '+error.message);}}});
    }
    if(!files.length)throw Error('no se pudo generar ningún archivo.');
    const order=items.map(i=>i.file);files.sort((a,b)=>order.indexOf(a.name)-order.indexOf(b.name));
    triggerDownload(window.adcZipStore.build(files),'Licencia-largo-tratamiento_'+new Date().toISOString().slice(0,10)+'.zip','application/zip');
    zipStatus.textContent='ZIP generado con '+files.length+' de '+items.length+' archivos.'+(omitted.length?' No incluidos: '+omitted.join(' · '):'');
   }catch(error){zipStatus.textContent='No se pudo generar el ZIP: '+error.message;}
   finally{finalBusy=false;setFinalDisabled(false);}
  }
  function openFinal(trigger=document.activeElement){
   const s=currentHydrated();if(!s)return false;
   finalTrigger=trigger;finalBody.replaceChildren();
   const head=el('div',undefined,'adc-long-final-head'),titleBox=el('div'),h=el('h2','Tu documentación está lista');h.id='adcLongFinalTitle';
   titleBox.append(h,el('p','Descargá o imprimí cada formulario, uno a uno, o bajalos todos juntos en un ZIP. «Preparado» no equivale a presentado ni aprobado.'));
   const close=btn('×',()=>finalDialog.close(),'adc-long-final-close');close.setAttribute('aria-label','Cerrar ventana');
   head.append(titleBox,close);
   const list=el('ul',undefined,'adc-long-final-list');
   for(const item of finalItems(s)){
    const li=el('li',undefined,'adc-long-final-row'),info=el('div',undefined,'adc-long-final-info'),rowStatus=el('small',undefined,'adc-long-final-row-status');
    li.dataset.finalItem=item.id;rowStatus.setAttribute('role','status');
    info.append(el('strong',item.label),el('small',item.note),rowStatus);li.append(info);
    if(item.external){li.dataset.external='true';li.append(el('span','Gestión externa','adc-long-final-tag'));}
    else{
     const actions=el('div',undefined,'adc-long-final-actions');
     for(const [action,svg,label] of [['download',SVG_DL,'Descargar'],['print',SVG_PR,'Imprimir']]){
      const b=el('button');b.type='button';b.innerHTML=svg;b.dataset.finalAction=action;b.dataset.finalFor=item.id;b.title=label;b.setAttribute('aria-label',label+' '+item.label);
      b.onclick=()=>runItemAction(item,action,rowStatus);actions.append(b);
     }
     li.append(actions);
    }
    list.append(li);
   }
   const zipStatus=el('p',undefined,'adc-long-final-zip-status');zipStatus.setAttribute('role','status');zipStatus.setAttribute('aria-live','polite');
   const zipBtn=btn('Descargar todo como ZIP',()=>runZip(zipStatus),'adc-long-final-zip');zipBtn.dataset.finalZip='';
   const foot=el('div',undefined,'adc-long-final-foot');foot.append(zipBtn,zipStatus);
   finalBody.append(head,list,foot);
   if(!finalDialog.open)finalDialog.showModal();
   return true;
  }
  function deactivate(){
   active=false;
   currentExternalForm=null;
   if(dl01BlobUrl){URL.revokeObjectURL(dl01BlobUrl);dl01BlobUrl=null;}
   noteRenderSeq++;
   if(noteBlobUrl){URL.revokeObjectURL(noteBlobUrl);noteBlobUrl=null;}
   show();
  }

  window.adcLongTreatment=Object.freeze({
   // Consulta de definiciones, independiente de la gestión activa.
   getDefinition(requestKind='first'){
    return DOCUMENTS.map(item=>structuredClone({...item,source:[sources[item.source]?.label,sources[item.source]?.note].filter(Boolean).join(' · '),note:requestKind==='extension'?item.extensionNote:item.firstNote}));
   },
   open(){
    if(locked)return false;
    if(window.adcNavigation.go('tramites2')===false)return false;
    active=true;
    currentExternalForm=null;
    screenMode='chooser';
    intakeFlow={step:1,kind:'',institutionId:'',days:'',desde:'',hasta:''};
    intakeDismissed=false;
    window.adcTramiteNavigation?.reason(reason);
    if(load())render();
    show();
    heading.focus({preventScroll:true});
    return true;
   },
   listManagements(){
    if(locked||!load()||!db?.items?.length)return [];
    const schools=profileSchools();
    return db.items.map(raw=>{
     const s=ensureHydrated(raw);
     const applicable=DOCUMENTS.filter(d=>effectiveDocState(s,d)!=='No corresponde');
     const completed=applicable.filter(d=>effectiveDocState(s,d)==='Preparado').length;
     const total=applicable.length;
     const percent=total?Math.round((completed/total)*100):0;
     const schoolName=schools.find(sc=>sc.id===String(s.dl01?.institutionId))?.name||'Sin institución';
     const period=validDateStr(s.dl01?.desde)&&validDateStr(s.dl01?.hasta)?`${fmtIso(s.dl01.desde)} al ${fmtIso(s.dl01.hasta)}`:'';
     const stepDef=DOCUMENTS.find(d=>d.id===s.activeStep)||DOCUMENTS[0];
     return {
      id:s.id,
      source:'long',
      reason,
      title:`${title}${period?` · ${period}`:s.kind==='extension'?' · Prórroga':''}`,
      institutionId:String(s.dl01?.institutionId||''),
      institutionName:schoolName,
      period,
      requestKind:s.kind||'first',
      activeStep:s.activeStep||'dl01',
      activeStepLabel:stepDef.code||stepDef.label,
      completedSteps:completed,
      totalSteps:total,
      percent,
      status:s.finished?'finished':'active',
      preparationState:total&&completed===total?'Documentación preparada':'En preparación',
      updatedAt:s.updatedAt||s.createdAt||new Date(0).toISOString()
     };
    });
   },
   resumeManagement(id){
    if(locked||!load())return false;
    const target=db?.items?.find(x=>x.id===id);
    if(!target)return false;
    const ok=update(()=>{db.current=target.id;ensureUpgradedCurrent(current());},{silentRender:true,touch:false});
    if(!ok)return false;
    const step=ensureHydrated(current()).activeStep||'dl01';
    active=true;
    screenMode='workspace';
    window.adcTramiteNavigation?.reason(reason);
    if(step==='ol01'||step==='dj01'){
     return openStep(step);
    }
    if(window.adcNavigation.go('tramites2')===false)return false;
    currentExternalForm=null;
    window.adcTra01Panel?.setActiveSession?.({source:'long',id:target.id,step,open:true});
    render();
    show();
    return true;
   },
   setFinished(id,finished){
    if(locked||!load())return false;
    const target=db?.items?.find(x=>x.id===id);
    if(!target)return false;
    return update(()=>{
     target.finished=Boolean(finished);
     target.finishedAt=target.finished?new Date().toISOString():null;
     target.updatedAt=new Date().toISOString();
    },{silentRender:true,touch:false});
   },
   deleteManagement(id){
    if(locked||!load())return null;
    const idx=db?.items?.findIndex(x=>x.id===id)??-1;
    if(idx<0)return null;
    const backup=structuredClone(db.items[idx]);
    const before=structuredClone(db);
    try{
     db.items.splice(idx,1);
     if(db.current===id)db.current=db.items[0]?.id||'';
     const raw=JSON.stringify(db);
     (window.adcUserStorage||localStorage).setItem(key,raw);
     if((window.adcUserStorage||localStorage).getItem(key)!==raw)throw Error('No se confirmó el guardado.');
     if(active&&!current())deactivate();
     return backup;
    }catch{
     db=before;
     return null;
    }
   },
   restoreManagement(record){
    if(locked||!record?.id||!load())return false;
    const before=structuredClone(db);
    try{
     if(!db.items.some(x=>x.id===record.id))db.items.unshift(structuredClone(record));
     const raw=JSON.stringify(db);
     (window.adcUserStorage||localStorage).setItem(key,raw);
     if((window.adcUserStorage||localStorage).getItem(key)!==raw)throw Error('No se confirmó el guardado.');
     return true;
    }catch{
     db=before;
     return false;
    }
   },
   showChooser,
   openStep,
   deactivate
  });

  window.adcNavigation.onNavigate(v=>{
   if(opening)return;
   if(active&&currentExternalForm&&v==='tramites2'){
    currentExternalForm=null;
    if(current()){
     const s=ensureHydrated(current());
     if(s.activeStep==='ol01'||s.activeStep==='dj01'){
      update(()=>{ensureUpgradedCurrent(current()).activeStep='dl01';},{silentRender:true});
     }
     screenMode='workspace';
     render();
    }
    show();
    return;
   }
   if(v!=='tramites2'&&!currentExternalForm)active=false;
   show();
  });
  window.adcMT2Tabs?.onChange(()=>{if(!opening)deactivate();});
  document.addEventListener('click',event=>{
   const btn=event.target.closest('[data-adc-tramites-section]');
   if(!active||!btn)return;
   if(btn.dataset.adcTramitesSection==='guided'&&window.adcTra01Panel?.getActiveSession?.()?.source==='long'&&window.adcTra01Panel?.getActiveSession?.()?.open)return;
   deactivate();
  });
  window.addEventListener('adc:account-locked',()=>{
   if(finalDialog.open){suppressNextClose=true;finalDialog.close();}
   finalSection.hidden=true;
   locked=true;db=null;content.replaceChildren();panel?.remove();panel=null;deactivate();
  });
 });
})();
