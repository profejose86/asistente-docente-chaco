// API-FER-01: decisiones experimentales por cuenta y dispositivo, sin publicación.
(()=>{
 'use strict';
 const key='adc_feriados_lab_decisions_v1';
 const statuses={aprobado:'Aprobado para revisión posterior',descartado:'Descartado',pendiente:'Pendiente'};
 let root,content,status,button,owner=null,generation=0,authorization=0,report=null;
 const el=(tag,text)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n;};
 const identity=(year,row)=>JSON.stringify([year,row.date,row.name,row.originalCategory]);
 function clear(){generation++;owner=null;report=null;if(root){root.hidden=true;content.replaceChildren();status.textContent='';}if(button)button.hidden=true;}
 async function authorize(){
  const ticket=generation,request=++authorization,auth=window.adcAuth;
  try{
   if(auth?.mode!=='supabase'){clear();return false;}
   await auth.ready;const user=await auth.user();
   if(ticket!==generation||request!==authorization)return false;
   if(!user?.id||!auth.isAdminUser(user)||(owner&&owner!==user.id)){clear();return false;}
   owner=user.id;button.hidden=false;return true;
  }catch{if(ticket===generation&&request===authorization)clear();return false;}
 }
 function read(){
  const raw=window.adcUserStorage.getItem(key);
  if(!raw)return {version:1,revision:0,records:{}};
  const value=JSON.parse(raw);
  if(value.version!==1||!Number.isInteger(value.revision)||!value.records||typeof value.records!=='object'||Array.isArray(value.records))throw Error('Las decisiones locales no se pudieron leer. Conservá el respaldo antes de continuar.');
  return value;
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
        const url=new URL(input.value);
        if(!check.checked||url.protocol!=='https:'||url.username||url.password||!(/(^|\.)argentina\.gob\.ar$|(^|\.)boletinoficial\.gob\.ar$|(^|\.)chaco\.gob\.ar$/.test(url.hostname)))throw Error('Para aprobar, indicá una fuente oficial HTTPS y confirmá el cotejo.');
        officialSource=url.href;
       }
       const current=read();
       if(current.revision!==decisions.revision)throw Error('Las decisiones cambiaron en otra vista. Volvé a cargar el laboratorio antes de guardar.');
       const old=current.records[entry.id],record={status:value,officialSource,at:new Date().toISOString(),history:[...(old?.history||[]),...(old?[{status:old.status,at:old.at,officialSource:old.officialSource}]:[])].slice(-50)};
       current.records[entry.id]=record;current.revision++;
       if(window.adcUserStorage.scope?.()!==uid)throw Error('La cuenta cambió.');
       window.adcUserStorage.setItem(key,JSON.stringify(current));
       render();status.textContent='Decisión guardada sólo en este navegador. El calendario no fue modificado.';
      }catch(error){status.textContent=error instanceof TypeError?'Ingresá una URL oficial válida y confirmá el cotejo.':error.message;action.disabled=false;}
     };actions.append(action);
    }
    card.append(actions);section.append(card);
   }
   content.append(section);
  }
 }
 async function open(){
  if(!await authorize())return;const ticket=generation,uid=owner;
  if(window.adcNavigation.go('admin-feriados')===false)return;
  root.hidden=false;content.replaceChildren();status.textContent='Cargando consulta experimental…';
  root.style.scrollMarginTop=((document.querySelector('.adc-start-header')?.getBoundingClientRect().height||0)+16)+'px';
  root.querySelector('h2').focus({preventScroll:true});root.scrollIntoView({block:'start'});
  try{
   const response=await fetch(new URL('assets/datos/feriados-experimental.json',document.baseURI),{cache:'no-store'});
   if(!response.ok)throw Error('La consulta local aún no está disponible en esta vista. Abrí la vista previa del laboratorio.');
   const data=await response.json();
   if(data.available===false)throw Error('Informe experimental no habilitado en esta vista. Usá la vista previa local; la automatización aún no está conectada.');
   if(data.schemaVersion!==1||!Array.isArray(data.years)||data.years.length>2||data.years.some(y=>!Array.isArray(y.events)||y.events.length>500||(y.snapshot&&!Array.isArray(y.snapshot.records))))throw Error('Informe experimental incompatible.');
   if(ticket!==generation||owner!==uid)return;
   report=data;render();status.textContent='Consulta del '+new Date(data.checkedAt).toLocaleString('es-AR')+'. Las decisiones no se sincronizan ni se publican.';
  }catch(error){if(ticket===generation)status.textContent=error.message;}
 }
 document.addEventListener('DOMContentLoaded',()=>{
  const menu=document.getElementById('adcAdminMenu'),wrap=document.querySelector('body > .wrap');if(!menu||!wrap)return;
  button=el('button','Feriados nacionales · Laboratorio');button.type='button';button.id='adcAdminFeriadosTab';button.hidden=true;button.onclick=()=>{menu.hidden=true;document.getElementById('adcAdminTrigger').setAttribute('aria-expanded','false');open();};menu.append(button);
  root=el('section');root.id='adcAdminFeriados';root.hidden=true;root.className='card adc-activity-admin adc-fer-lab';root.setAttribute('aria-labelledby','adcFeriadosLabTitle');
  const title=el('h2','Feriados nacionales · Laboratorio');title.id='adcFeriadosLabTitle';title.tabIndex=-1;
  const notice=el('p','Modo experimental: aprobar guarda tu revisión local. No incorpora fechas al calendario ni publica cambios. Las referencias iniciales también pueden revisarse.');notice.className='adc-fer-notice';
  const reload=el('button','Volver a cargar');reload.type='button';reload.onclick=open;
  status=el('p');status.setAttribute('role','status');status.setAttribute('aria-live','polite');content=el('div');root.append(title,notice,reload,status,content);wrap.append(root);
  window.adcNavigation.registerGuard(next=>next==='admin-feriados'&&!owner?false:undefined);
  window.adcNavigation.onNavigate(next=>{root.hidden=next!=='admin-feriados'||!owner;});
  window.addEventListener('adc:account-locked',clear);
  window.addEventListener('adc:auth-changed',event=>{const d=event.detail||{};if(d.event==='SIGNED_OUT'||d.isAdmin===false||(owner&&d.userId&&d.userId!==owner)){clear();return;}authorize();});
  authorize();
 },{once:true});
})();
