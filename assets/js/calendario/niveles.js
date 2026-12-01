// Preferencias locales por cuenta; los calendarios oficiales no se guardan como datos personales.
(()=>{
 'use strict';
 const data=window.adcSchoolCalendar2026;if(!data)return;
 const key='adc_calendar_levels_v1',allowed=new Set(data.levels.map(level=>level.id));
 const storage=()=>window.adcUserStorage||localStorage;
 let selected=new Set(),institutional=false;
 try{const saved=JSON.parse(storage().getItem(key)||'null');if(Array.isArray(saved?.levels)){selected=new Set(saved.levels.filter(id=>allowed.has(id)));institutional=saved.institutional===true;}}catch{}
 const name=id=>id==='comun'?'Calendario general':data.levels.find(level=>level.id===id)?.label||id;
 function eventsFor(date){
  const official=data.events.filter(event=>(selected.has(event.level)||(selected.size&&event.level==='comun'))&&event.start<=date&&date<=event.end)
   .map(event=>[event.start,event.end,`${name(event.level)} · ${event.label}`,event.category,event]);
  if(institutional&&selected.has('superior'))official.push(...adcCalEvents.filter(([start,end])=>start<=date&&date<=end).map(event=>[event[0],event[1],'IES San Fernando Rey · '+event[2],event[3]]));
  return official;
 }
 let notes,status,sourceLinks;
 function renderNotes(date){
  if(!notes)return;
  notes.replaceChildren();
  if(!selected.size){notes.textContent='Elegí uno o varios niveles para ver sus actividades. Tus notas personales se conservan.';return;}
  if(!date.startsWith('2026-')){notes.textContent='Los calendarios seleccionados corresponden a 2026.';return;}
  const pending=data.pending.filter(event=>selected.has(event.level)&&event.month===Number(date.slice(5,7)));
  if(!pending.length)return;
  const heading=document.createElement('strong');heading.textContent='Actividades del mes sin fecha diaria confirmada';notes.append(heading);
  const list=document.createElement('ul');
  for(const event of pending){const li=document.createElement('li'),link=document.createElement('a');li.append(`${name(event.level)} · ${event.label} `);link.textContent=event.reason;link.href=event.source+'#page='+event.page;link.target='_blank';link.rel='noopener';li.append(link);list.append(li);}
  notes.append(list);
 }
 window.adcCalendarLevels=Object.freeze({eventsFor,renderNotes});
 document.addEventListener('DOMContentLoaded',()=>{
  const root=document.getElementById('adcCalendar');if(!root)return;
  const fieldset=document.createElement('fieldset'),legend=document.createElement('legend');fieldset.className='adc-cal-levels';legend.textContent='¿Qué niveles querés ver en tu agenda?';fieldset.append(legend);
  const controls=document.createElement('div');controls.className='adc-cal-level-choices';
  const inputs=[];
  for(const level of data.levels){const label=document.createElement('label'),input=document.createElement('input');input.type='checkbox';input.value=level.id;input.checked=selected.has(level.id);input.dataset.adcCalendarLevel=level.id;label.append(input,level.label);controls.append(label);inputs.push(input);}
  fieldset.append(controls);
  const extra=document.createElement('details'),extraTitle=document.createElement('summary'),extraLabel=document.createElement('label'),extraInput=document.createElement('input');extraTitle.textContent='Calendario institucional conservado';extraInput.type='checkbox';extraInput.checked=institutional;extraLabel.append(extraInput,'Incluir también las actividades del IES San Fernando Rey al elegir Nivel Superior');extra.append(extraTitle,extraLabel);fieldset.append(extra);
  status=document.createElement('p');status.className='small';status.setAttribute('role','status');fieldset.append(status);
  sourceLinks=document.createElement('p');sourceLinks.className='small adc-cal-level-sources';fieldset.append(sourceLinks);
  root.querySelector('.adc-cal-legend').before(fieldset);
  root.querySelector('.adc-cal-kicker').textContent='Agenda docente · Calendarios por nivel';
  const source=root.querySelector('.adc-cal-source');source.replaceChildren();const sourceLink=document.createElement('a');sourceLink.href=data.sourcePage;sourceLink.target='_blank';sourceLink.rel='noopener';sourceLink.textContent='Fuente: Calendario Escolar 2026 · Educación del Chaco';source.append(sourceLink,document.createElement('br'),'Datos revisados el '+data.reviewedAt.split('-').reverse().join('/')+'. Incluye resoluciones 945/26, 1027/26 y 1433/26.');
  notes=document.createElement('aside');notes.className='adc-cal-level-notes';notes.setAttribute('aria-live','polite');source.before(notes);
  const reviewStatus=document.createElement('p');reviewStatus.className='small';reviewStatus.setAttribute('role','status');reviewStatus.textContent='Revisión automática diaria: 07:00, hora de Argentina.';source.after(reviewStatus);
  fetch(new URL('assets/datos/calendario-revision-2026.json',document.baseURI),{cache:'no-store'}).then(response=>{if(!response.ok)throw Error('Estado no disponible');return response.json()}).then(report=>{
   if(report.year!==2026||!report.checkedAt)return;
   const checked=new Date(report.checkedAt);if(!Number.isFinite(checked.getTime()))return;
   const label=new Intl.DateTimeFormat('es-AR',{dateStyle:'short',timeStyle:'short',timeZone:'America/Argentina/Buenos_Aires'}).format(checked);
   const message=report.status==='ok'?'Sin cambios en las fuentes supervisadas.':report.status==='review-required'?'Hay cambios en las fuentes oficiales pendientes de incorporar; se conserva la agenda comprobada.':'No se pudieron comprobar todas las fuentes; se conserva la agenda comprobada.';
   reviewStatus.textContent='Última revisión automática: '+label+' (Argentina). '+message+(Date.now()-checked.getTime()>36*60*60*1000?' La última comprobación tiene más de 36 horas.':'');
  }).catch(()=>{reviewStatus.textContent='Revisión diaria: 07:00, hora de Argentina. No se pudo consultar el estado de la última revisión.';});
  function paint(){
   const focused=document.activeElement;
   sourceLinks.replaceChildren();
   for(const level of data.levels.filter(level=>selected.has(level.id))){const link=document.createElement('a');link.href=level.url;link.textContent='PDF oficial · '+level.label;link.target='_blank';link.rel='noopener';sourceLinks.append(link);}
   const hadMonth=!document.getElementById('adcCalMonth').hidden,month=Number(adcCalSelected.slice(5,7))-1;
   document.getElementById('adcCalYear').replaceChildren();document.getElementById('adcCalYear').inert=false;document.getElementById('adcCalMonth').hidden=true;
   adcCalendarOpen();if(hadMonth)document.querySelectorAll('#adcCalYear .adc-cal-month-name')[month]?.click();renderNotes(adcCalSelected);
   if(focused?.isConnected&&root.contains(focused))focused.focus({preventScroll:true});
  }
  function change(){
   selected=new Set(inputs.filter(input=>input.checked).map(input=>input.value));institutional=extraInput.checked;
   try{storage().setItem(key,JSON.stringify({levels:[...selected],institutional}));status.textContent='Selección guardada en este navegador para tu cuenta.';}catch{status.textContent='No se pudo guardar la selección. Se aplica mientras esta página esté abierta.';}
   paint();
  }
  for(const input of [...inputs,extraInput])input.addEventListener('change',change);
  window.addEventListener('adc:account-locked',()=>{selected.clear();institutional=false;inputs.forEach(input=>input.checked=false);extraInput.checked=false;paint();});
  paint();
 },{once:true});
})();
