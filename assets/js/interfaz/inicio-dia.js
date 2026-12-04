// Adaptador de Inicio. No escribe perfil, borradores ni preferencias.
(()=>{
'use strict';
const clock=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Argentina/Buenos_Aires',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
const plus=(date,n)=>new Date(Date.parse(date+'T12:00:00Z')+n*86400000).toISOString().slice(0,10);
function nextClasses(schools,now=new Date()){
 const stamp=clock.format(now),today=stamp.slice(0,10),time=stamp.slice(11,16),found=[];
 // Calendario disponible de esta entrega: 2026. No extrapolar cierres a otros años.
 for(let n=0;n<366;n++){
  const date=plus(today,n);if(!date.startsWith('2026-'))break;
  const day=(new Date(date+'T12:00:00Z').getUTCDay()+6)%7;
  for(const school of schools){
   if(window.adcOLCalendarClosed?.(date,school))continue;
   for(const entry of school.entries||[]){
    const periods=entry.djPeriods||[];
    if(periods.length&&!periods.some(p=>(!p.desde||p.desde<=date)&&(p.modo==='continua'||!p.hasta||p.hasta>=date)))continue;
    for(const slot of entry.djIntervals||[]){
     if(Number(slot.day)!==day||!/^\d{2}:\d{2}$/.test(slot.start)||!/^\d{2}:\d{2}$/.test(slot.end)||slot.end<=slot.start||(date===today&&slot.end<=time))continue;
     found.push({school,entry,date,start:slot.start,end:slot.end,inProgress:date===today&&slot.start<=time,covered:!!window.adcOLCalendarCoverage?.(date,school)});
    }
   }
  }
  if(found.length){found.sort((a,b)=>a.start.localeCompare(b.start));const first=found[0];return found.filter(x=>x.start<first.end&&x.end>first.start);}
 }
 return [];
}
window.adcInicioDay={nextClasses};
document.addEventListener('DOMContentLoaded',()=>{
 const home=document.getElementById('adcInicio');if(!home)return;
 const header=document.querySelector('header.adc-start-header');
 const fitHome=()=>{const top=(header?.getBoundingClientRect().bottom||0)+16;home.style.setProperty('--adc-home-available',Math.max(510,innerHeight-top-102)+'px');};
 if(header)new ResizeObserver(fitHome).observe(header);window.addEventListener('resize',fitHome);fitHome();
 const gear=document.getElementById('adcDesignGear');if(gear){gear.setAttribute('aria-label','Ajustes');document.querySelector('.adc-start-tools').append(gear);}
 const node=(tag,text)=>{const e=document.createElement(tag);e.textContent=text;return e};
 let current=[],pendingField;
 const profile=document.getElementById('profile');
 const guide=window.adcGuidedValidation.createBlocking({root:profile,collect:()=>pendingField&&!pendingField.value.trim()?[{key:'inicio',message:'Completá este dato para personalizar Inicio.',controls:[pendingField],reveal:()=>{window.tab('profile');for(let p=pendingField.parentElement;p;p=p.parentElement){if(p.hidden)p.hidden=false;if(p.tagName==='DETAILS')p.open=true;}}}]:[]});
 function missing(field){pendingField=field;if(window.tab('profile')===false)return;guide.check();}
 function openCalendar(date,school){if(window.tab('calendar')===false)return;window.adcCalendarSelect?.(date);const detail=node('p',school.name+' · '+date);detail.id='adcInicioCalendarContext';document.getElementById(detail.id)?.remove();document.getElementById('adcCalendar').prepend(detail);}
 function refresh(){
  const schools=typeof inst==='undefined'?[]:inst;current=nextClasses(schools);const area=home.querySelector('[data-day-next]');area.replaceChildren();
  if(!current.length){area.append(node('p',schools.some(i=>(i.entries||[]).some(e=>e.djIntervals?.length))?'No hay una próxima clase dentro del calendario disponible (2026).':'Cargá tus horarios para ver tu próxima clase'));const b=node('button','Completar horarios');b.type='button';b.onclick=()=>missing(document.querySelector('[data-horarios-panel] select:not([disabled]),[data-horarios-panel] input:not([type=hidden]):not([disabled])')||document.querySelector('#instituciones input')||document.getElementById('perfilNombres'));area.append(b);}
  if(current.length>1)area.append(node('strong','Coincidencia de horarios · '+current.length+' clases'));
  for(const c of current){const article=node('article','');article.append(node('h3',c.school.name||'Institución sin nombre'),node('p',c.entry.subject||c.entry.cargoName||'Cargo sin indicar'),node('p',typeof djCourseOrdinal==='function'?djCourseOrdinal(c.entry.course)||'':c.entry.course||''),node('strong',(c.inProgress?'En curso · ':'')+c.date+' · '+c.start+' a '+c.end));if(!c.covered)article.append(node('p','Aplicación del calendario institucional a confirmar.'));const b=node('button','Ver detalle de la clase');b.onclick=()=>openCalendar(c.date,c.school);article.append(b);area.append(article);}
  window.adcInicioDay.current=current;window.dispatchEvent(new CustomEvent('adc:inicio-class',{detail:current[0]||null}));
  const target=home.querySelector('[data-day-holiday]');target.replaceChildren();const today=clock.format(new Date()).slice(0,10),data=window.adcSchoolCalendar2026,level=current[0]?.school.level?.toLowerCase();
  const local=[];for(let n=0;n<366;n++){const day=plus(today,n);if(!day.startsWith('2026-'))break;for(const e of window.adcRequestCalendarView?.eventsForInstitution(day,current[0]?.school)||[]){if(/feriado|asueto|no laborable|suspensi[oó]n/i.test(e.type+' '+e.label))local.push({...e,start:day,end:day,level:e.scope});}if(local.length)break;}
  const official=data?.events.filter(e=>e.end>=today&&(e.level==='comun'||e.level===level)&&/feriado|asueto|no laborable|suspensi[oó]n/i.test(e.label)).sort((a,b)=>a.start.localeCompare(b.start))[0];
  const event=[...local,...(official?[official]:[])].sort((a,b)=>a.start.localeCompare(b.start))[0];
  if(event){target.append(node('strong',event.label),node('p',event.start+' · '+(event.level==='comun'?'Calendario general':event.level)),node('p','Aplicación a confirmar · '+(event.type?'Evento del calendario existente; actualización no informada':'Revisado '+data.reviewedAt)));const link=node('a','Fuente oficial');try{const url=new URL(event.source);if(url.protocol==='https:')link.href=url.href;}catch{}link.target='_blank';link.rel='noopener noreferrer';target.append(link);const b=node('button','Ver en calendario');b.onclick=()=>openCalendar(event.start,current[0]?.school||{name:'Calendario general'});target.append(b);}else target.append(node('p','Sin próximos eventos en el calendario disponible.'));
 }
 home.querySelectorAll('[data-adc-start-target=tramites2]')[1].addEventListener('click',()=>document.querySelector('[data-mt2-view=catalog]')?.click());
 home.querySelector('[data-day-drafts]').onclick=()=>{if(window.tab('tramites2')!==false)document.querySelector('[data-mt2-view="drafts"]')?.click();};
 for(const direction of ['prev','next'])home.querySelector('[data-news-'+direction+']').onclick=()=>home.querySelector('[data-day-news]').scrollBy({left:(direction==='prev'?-1:1)*340,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'});
 // Fuente futura: setNews([{title,source,date,description,url}]). Sólo enlaces https y sin duplicados.
 window.adcInicioDay.setNews=items=>{const track=home.querySelector('[data-day-news]'),seen=new Set();track.replaceChildren();for(const item of items){let url;try{url=new URL(item.url);if(url.protocol!=='https:'||seen.has(url.href))continue;}catch{continue;}seen.add(url.href);const a=node('article',''),link=node('a',item.title);link.href=url.href;link.target='_blank';link.rel='noopener noreferrer';a.append(link,node('p',item.source+' · '+item.date),node('p',item.description||''));track.append(a);}if(!track.children.length)track.append(node('p','Todavía no hay publicaciones.'));};
 document.addEventListener('input',()=>queueMicrotask(()=>{guide.refresh();}));
 window.adcNavigation?.onNavigate(view=>{if(view==='inicio')refresh();else guide.cancel();});
 window.addEventListener('adc:user-storage',refresh);window.addEventListener('adc:account-locked',()=>{current=[];window.adcInicioDay.current=[];home.querySelector('[data-day-next]').replaceChildren(node('p','Ingresá a tu cuenta para ver tus clases.'));home.querySelector('[data-day-holiday]').replaceChildren();guide.cancel();});document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh();});setInterval(()=>{if(!home.classList.contains('hide'))refresh();},60000);refresh();
},{once:true});
})();
