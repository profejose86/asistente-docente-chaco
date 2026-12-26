// API-FER-01: decisiones experimentales por cuenta y dispositivo, sin publicación.
(()=>{
 'use strict';
 const key='adc_feriados_lab_decisions_v1';
 const statuses={aprobado:'Aprobado para revisión posterior',descartado:'Descartado',pendiente:'Pendiente'};
 let root,content,status,button,owner=null,generation=0,authorization=0,report=null,request=0;
 const el=(tag,text)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n;};
 const identity=(year,row)=>JSON.stringify([year,row.date,row.name,row.originalCategory]);
 function clear(){generation++;request++;owner=null;report=null;window.adcNotifications?.set('api-fer-01',null);if(root){root.hidden=true;content.replaceChildren();status.textContent='';}if(button)button.hidden=true;}
 async function authorize(){
  const ticket=generation,request=++authorization,auth=window.adcAuth;
  try{
   if(auth?.mode!=='supabase'){clear();return false;}
   await auth.ready;const user=await auth.user();
   if(ticket!==generation||request!==authorization)return false;
   if(!user?.id||!auth.isAdminUser(user)||(owner&&owner!==user.id)){clear();return false;}
   const initial=owner!==user.id;owner=user.id;button.hidden=false;if(initial)refreshReport(false);return true;
  }catch{if(ticket===generation&&request===authorization)clear();return false;}
 }
 function read(){
  const raw=window.adcUserStorage.getItem(key);
  if(!raw)return {version:1,revision:0,records:{}};
  const value=JSON.parse(raw);
  return validateDecisions(value);
 }
 function official(value){const url=new URL(value);if(url.protocol!=='https:'||url.username||url.password||!(/(^|\.)argentina\.gob\.ar$|(^|\.)boletinoficial\.gob\.ar$|(^|\.)chaco\.gob\.ar$/.test(url.hostname)))throw Error('Fuente oficial incompatible');return url.href;}
 function validateDecisions(value){
  const stamp=s=>typeof s==='string'&&s.length<50&&Number.isFinite(Date.parse(s));
  if(value?.version!==1||!Number.isInteger(value.revision)||value.revision<0||!value.records||typeof value.records!=='object'||Array.isArray(value.records)||Object.keys(value.records).length>3000)throw Error('Respaldo de decisiones incompatible.');
  for(const [id,row] of Object.entries(value.records)){
   if(id.length>1200||['__proto__','constructor','prototype'].includes(id)||!row||!Object.hasOwn(statuses,row.status)||!stamp(row.at)||!Array.isArray(row.history)||row.history.length>50)throw Error('Decisión incompatible.');
   for(const entry of [row,...row.history]){if(!Object.hasOwn(statuses,entry.status)||!stamp(entry.at)||typeof entry.officialSource!=='string'||entry.officialSource.length>2000)throw Error('Historial incompatible.');if(entry.status==='aprobado')official(entry.officialSource);}
  }
  return value;
 }
 function validateReport(data){
  const stamp=s=>typeof s==='string'&&Number.isFinite(Date.parse(s));
  if(data?.schemaVersion!==1||!stamp(data.checkedAt)||!Array.isArray(data.years)||data.years.length>2)throw Error('Informe experimental incompatible.');
  const validRow=row=>row&&/^20\d{2}-\d{2}-\d{2}$/.test(row.date)&&typeof row.name==='string'&&row.name.length<=300&&typeof row.originalCategory==='string'&&row.originalCategory.length<=80;
  for(const year of data.years){
   if(!Number.isInteger(year.year)||!Array.isArray(year.events)||year.events.length>500)throw Error('Informe experimental incompatible.');
   if(year.snapshot&&(!stamp(year.snapshot.checkedAt)||year.snapshot.source!=='https://api.argentinadatos.com/v1/feriados/'+year.year||!Array.isArray(year.snapshot.records)||year.snapshot.records.length>100||!year.snapshot.records.every(validRow)))throw Error('Referencia incompatible.');
   if(year.events.some(e=>!e||!/^[a-f0-9]{64}$/.test(e.id)||!stamp(e.detectedAt)||!['nuevo','modificado','posible-retiro'].includes(e.kind)||(!e.before&&!e.after)||(e.before&&!validRow(e.before))||(e.after&&!validRow(e.after))))throw Error('Novedad incompatible.');
  }
  return data;
 }
 function notify(){
  if(!owner||!report)return;
  const decisions=read(),pending=report.years.flatMap(y=>y.events).filter(event=>!['aprobado','descartado'].includes(decisions.records['event:'+event.id]?.status));
  window.adcNotifications?.set('api-fer-01',pending.length?{title:'Feriados nacionales',message:'Se detectaron novedades en feriados nacionales. '+pending.length+' pendiente(s) de revisión en este navegador.',actionLabel:'Revisar feriados',onOpen:open}:null);
 }
 function render(){
  const decisions=read();content.replaceChildren();
  for(const year of report.years){
   const section=el('section'),title=el('h3',String(year.year));section.append(title);
   if(!year.ok)section.append(el('p','La última consulta falló. Se conserva la referencia anterior; no se interpreta como eliminación.'));
   const entries=(year.snapshot?.records||[]).map(row=>({id:identity(year.year,row),row,source:year.snapshot.source,detectedAt:year.snapshot.checkedAt,kind:'Dato de referencia'}));
   for(const event of year.events||[])entries.push({id:'event:'+event.id,row:event.after||event.before,source:event.source,detectedAt:event.detectedAt,kind:event.kind,event});
   for(const entry of entries){
    const card=el('article');card.className='adc-fer-card';const decision=decisions.records[entry.id];
    card.append(el('small',entry.kind),el('h4',entry.row.date+' · '+entry.row.name),el('p','Categoría del proveedor: '+entry.row.originalCategory),el('p','Alcance nacional según proveedor · Aplicación provincial y escolar pendiente de verificar.'));
    if(entry.event){card.append(el('p','Anterior: '+JSON.stringify(entry.event.before)),el('p','Nuevo: '+JSON.stringify(entry.event.after)));}
    const source=el('a','Abrir fuente consultada');
    try{const url=new URL(entry.source);if(url.protocol==='https:'&&url.hostname==='api.argentinadatos.com')source.href=url.href;}catch{}
    source.target='_blank';source.rel='noopener noreferrer';card.append(source,el('p','Consulta/detección: '+new Date(entry.detectedAt).toLocaleString('es-AR')));
    const state=el('p',statuses[decision?.status]||statuses.pendiente);state.className='adc-fer-state';card.append(state);
    const label=el('label','Fuente oficial cotejada (necesaria para aprobar)'),input=el('input');input.type='url';input.placeholder='https://www.argentina.gob.ar/…';input.value=decision?.officialSource||'';label.append(input);card.append(label);
    const confirmation=el('label'),check=el('input');check.type='checkbox';confirmation.append(check,document.createTextNode(' Cotejé fecha, denominación, categoría y alcance en la fuente oficial.'));card.append(confirmation);
    const actions=el('div');actions.className='adc-fer-actions';
    for(const [value,text] of [['aprobado','Aprobar'],['descartado','Descartar'],['pendiente','Mantener pendiente']]){
     const action=el('button',text);action.type='button';action.className=value==='aprobado'?'':'alt';
     action.onclick=async()=>{
      const uid=owner,ticket=generation;action.disabled=true;
      if(!await authorize()||ticket!==generation||uid!==owner)return;
      try{
       let officialSource='';
       if(value==='aprobado'){
        if(!check.checked)throw Error('Para aprobar, indicá una fuente oficial HTTPS y confirmá el cotejo.');
        officialSource=official(input.value);
       }
       const current=read();
       if(current.revision!==decisions.revision)throw Error('Las decisiones cambiaron en otra vista. Volvé a cargar el laboratorio antes de guardar.');
       const old=current.records[entry.id],record={status:value,officialSource,at:new Date().toISOString(),history:[...(old?.history||[]),...(old?[{status:old.status,at:old.at,officialSource:old.officialSource}]:[])].slice(-50)};
       current.records[entry.id]=record;current.revision++;
       if(window.adcUserStorage.scope?.()!==uid)throw Error('La cuenta cambió.');
       window.adcUserStorage.setItem(key,JSON.stringify(current));
       render();notify();status.textContent='Decisión guardada sólo en este navegador. El calendario no fue modificado.';
      }catch(error){status.textContent=error instanceof TypeError?'Ingresá una URL oficial válida y confirmá el cotejo.':error.message;action.disabled=false;}
     };actions.append(action);
    }
    card.append(actions);section.append(card);
   }
   content.append(section);
  }
 }
 async function open(){
  if(!await authorize())return;
  if(window.adcNavigation.go('admin-feriados')===false)return;
  root.hidden=false;content.replaceChildren();status.textContent='Cargando consulta experimental…';
  root.style.scrollMarginTop=((document.querySelector('.adc-start-header')?.getBoundingClientRect().height||0)+16)+'px';
  root.querySelector('h2').focus({preventScroll:true});root.scrollIntoView({block:'start'});
  await refreshReport(true);
 }
 async function refreshReport(paint){
  const ticket=generation,uid=owner,seq=++request;if(!uid)return;
  try{
   const response=await fetch(new URL('assets/datos/feriados-experimental.json',document.baseURI),{cache:'no-store'});
   if(!response.ok)throw Error('No se pudo cargar el informe. Conservamos la última referencia disponible en esta sesión.');
   const data=await response.json();
   if(data.available===false)throw Error('Informe aún no disponible. La próxima publicación incluirá la primera consulta.');
   validateReport(data);
   if(ticket!==generation||owner!==uid||seq!==request)return;
   report=data;if(paint)render();notify();
   const stale=Date.now()-Date.parse(data.checkedAt)>36*3600000,failed=data.years.some(y=>!y.ok);
   status.textContent=(stale?'Informe desactualizado. ':failed?'Hubo fallos de consulta; se conservan los datos anteriores. ':'')+'Consulta del '+new Date(data.checkedAt).toLocaleString('es-AR')+'. Guardado en este navegador; las decisiones no se sincronizan ni se publican.';
  }catch(error){if(ticket===generation&&seq===request){if(paint&&report)render();status.textContent=error.message;}}
 }
 document.addEventListener('DOMContentLoaded',()=>{
  const menu=document.getElementById('adcAdminMenu'),wrap=document.querySelector('body > .wrap');if(!menu||!wrap)return;
  button=el('button','Feriados nacionales · Laboratorio');button.type='button';button.id='adcAdminFeriadosTab';button.hidden=true;button.onclick=()=>{menu.hidden=true;document.getElementById('adcAdminTrigger').setAttribute('aria-expanded','false');open();};menu.append(button);
  root=el('section');root.id='adcAdminFeriados';root.hidden=true;root.className='card adc-activity-admin adc-fer-lab';root.setAttribute('aria-labelledby','adcFeriadosLabTitle');
  const title=el('h2','Feriados nacionales · Laboratorio');title.id='adcFeriadosLabTitle';title.tabIndex=-1;
  const notice=el('p','Modo experimental: aprobar guarda tu revisión local. No incorpora fechas al calendario ni publica cambios. Las referencias iniciales también pueden revisarse.');notice.className='adc-fer-notice';
  const reload=el('button','Volver a cargar');reload.type='button';reload.onclick=open;
  const backups=el('div');backups.className='adc-fer-actions';
  const exportButton=el('button','Exportar decisiones'),importButton=el('button','Recuperar respaldo'),file=el('input');
  exportButton.type=importButton.type='button';file.type='file';file.accept='.json,application/json';file.hidden=true;
  exportButton.onclick=async()=>{
   const uid=owner,ticket=generation;if(!await authorize()||ticket!==generation||uid!==owner)return;
   try{
    const backup={kind:'ADC-API-FER-01',version:1,ownerId:uid,exportedAt:new Date().toISOString(),decisions:read()},blob=new Blob([JSON.stringify(backup,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),link=el('a');
    link.href=url;link.download='ADC-feriados-decisiones.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);status.textContent='Respaldo exportado. Guardalo para recuperar tus decisiones en este u otro navegador de tu cuenta.';
   }catch(error){status.textContent=error.message;}
  };
  importButton.onclick=()=>{file.value='';file.click();};
  file.onchange=async()=>{
   const uid=owner,ticket=generation;if(!await authorize()||ticket!==generation||uid!==owner)return;
   try{
    const selected=file.files[0];if(!selected)return;if(selected.size>2*1024*1024)throw Error('El respaldo supera el tamaño permitido.');
    const backup=JSON.parse(await selected.text());
    if(backup.kind!=='ADC-API-FER-01'||backup.version!==1||backup.ownerId!==uid)throw Error('El respaldo no corresponde a esta cuenta o formato.');
    validateDecisions(backup.decisions);const current=read(),revision=current.revision;
    if(ticket!==generation||owner!==uid)return;
    const confirmed=await window.adcDialogs.confirm('Se restaurarán '+Object.keys(backup.decisions.records).length+' decisiones y se reemplazarán las decisiones de este navegador. Se conservará una copia del estado anterior. El calendario no cambiará.',{title:'Recuperar decisiones de feriados',acceptLabel:'Restaurar decisiones'});
    if(!confirmed||ticket!==generation||owner!==uid)return;
    if(!await authorize()||ticket!==generation||uid!==owner||window.adcUserStorage.scope?.()!==uid)return;
    if(read().revision!==revision)throw Error('Las decisiones cambiaron durante la recuperación. Volvé a intentarlo.');
    window.adcUserStorage.backup(key,JSON.stringify(current));
    window.adcUserStorage.setItem(key,JSON.stringify({...backup.decisions,revision:revision+1}));
    if(report)render();notify();status.textContent='Respaldo recuperado sólo en este navegador. El calendario no fue modificado.';
   }catch(error){if(ticket===generation)status.textContent='No se recuperó el respaldo: '+error.message;}
  };
  backups.append(exportButton,importButton,file);
  status=el('p');status.setAttribute('role','status');status.setAttribute('aria-live','polite');content=el('div');root.append(title,notice,reload,backups,status,content);wrap.append(root);
  window.adcNavigation.registerGuard(next=>next==='admin-feriados'&&!owner?false:undefined);
  window.adcNavigation.onNavigate(next=>{root.hidden=next!=='admin-feriados'||!owner;});
  window.addEventListener('adc:account-locked',clear);
  window.addEventListener('adc:auth-changed',event=>{const d=event.detail||{};if(d.event==='SIGNED_OUT'||d.isAdmin===false||(owner&&d.userId&&d.userId!==owner)){clear();return;}authorize();});
  window.addEventListener('adc:user-storage',event=>{if(owner&&event.detail?.key===key&&report)notify();});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&owner)refreshReport(!root.hidden);});
  setInterval(()=>{if(owner&&!document.hidden)refreshReport(!root.hidden);},5*60000);
  authorize();
 },{once:true});
})();
