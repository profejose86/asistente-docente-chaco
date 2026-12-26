// Adaptador de Inicio. La selección editorial usa el registro existente de Studio.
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
  for(const school of Array.isArray(schools)?schools:[]){
   const context={...school,locality:resolveSchoolLocality(school)};
   if(window.adcOLCalendarClosed?.(date,context,{strictLocation:true}))continue;
   const level=normText(school.level).replace('secundaria','secundario').replace('primaria','primario');
   // Sólo cierres explícitos del catálogo: no transformar efemérides o mesas en suspensiones.
   if((window.adcSchoolCalendar2026?.events||[]).some(event=>event.start<=date&&date<=(event.end||event.start)&&(event.level==='comun'||event.level===level)&&!(/sin suspensi[oó]n/i.test(event.label))&&(event.closed===true||/receso (?:escolar|de invierno)|suspensi[oó]n de (?:clases|actividades)/i.test(event.label))))continue;
   for(const entry of school.entries||[]){
    const periods=entry.djPeriods||[];
    if(periods.length&&!periods.some(p=>(!p.desde||p.desde<=date)&&(p.modo==='continua'||p.modo==='sin-termino'||!p.hasta||p.hasta>=date)))continue;
    const validTime=value=>typeof adcParseHHMM==='function'?adcParseHHMM(value)!==null:/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);
    const slots=(entry.djIntervals||[]).filter(slot=>Number(slot.day)===day&&validTime(slot.start)&&validTime(slot.end)&&slot.end>slot.start).map(slot=>({...slot})).sort((a,b)=>a.start.localeCompare(b.start));
    const merged=[];
    for(const slot of slots){const previous=merged.at(-1);if(previous&&slot.start<=previous.end)previous.end=previous.end>slot.end?previous.end:slot.end;else merged.push(slot);}
    for(const slot of merged){
     if(date===today&&slot.end<=time)continue;
     found.push({school,entry,date,start:slot.start,end:slot.end,inProgress:date===today&&slot.start<=time,covered:!!window.adcOLCalendarCoverage?.(date,school)});
    }
   }
  }
  if(found.length){found.sort((a,b)=>a.start.localeCompare(b.start));const first=found[0];return found.filter(x=>x.start<first.end&&x.end>first.start);}
 }
 return [];
}
function normText(value){
 return String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9\s]/g,' ').replace(/\s+/g,' ').trim();
}
const LOCALITY_ALIASES={
 'saenz pena':'presidencia roque saenz pena',
 'p r saenz pena':'presidencia roque saenz pena',
 'p r s pena':'presidencia roque saenz pena',
 'pde roque saenz pena':'presidencia roque saenz pena',
 'presidencia roque saenz pena':'presidencia roque saenz pena',
 'vilelas':'puerto vilelas',
 'puerto vilelas':'puerto vilelas',
 'san martin':'general jose de san martin',
 'gral san martin':'general jose de san martin',
 'general san martin':'general jose de san martin',
 'gral jose de san martin':'general jose de san martin',
 'general jose de san martin':'general jose de san martin',
 'castelli':'juan jose castelli',
 'juan jose castelli':'juan jose castelli',
 'tirol':'puerto tirol',
 'puerto tirol':'puerto tirol',
 'pinedo':'general pinedo',
 'gral pinedo':'general pinedo',
 'general pinedo':'general pinedo',
 'plaza':'presidencia de la plaza',
 'presidencia de la plaza':'presidencia de la plaza'
};
function normalizeLocalityKey(name){
 const key=normText(name);
 return LOCALITY_ALIASES[key]||key;
}
let schoolLookupCache=null;
function getSchoolLookup(){
 const data=window.adcEscuelasChaco;
 const registros=data?.registros;
 if(schoolLookupCache&&schoolLookupCache.registros===registros)return schoolLookupCache;
 const byCue=new Map(),byName=new Map();
 if(Array.isArray(registros)){
  for(const r of registros){
   const loc=String(r?.localidad||'').trim();
   if(!loc)continue;
   const cue=String(r.cue||'').replace(/\D/g,'');
   if(cue&&!byCue.has(cue))byCue.set(cue,loc);
   const n=normText(r.nombre);
   if(n&&!byName.has(n))byName.set(n,loc);
  }
 }
 schoolLookupCache={registros,byCue,byName};
 return schoolLookupCache;
}
function resolveSchoolLocality(school){
 if(!school||typeof school!=='object')return '';
 const direct=String(school.localidad||school.locality||'').trim();
 if(direct)return direct;
 const lookup=getSchoolLookup();
 const cue=String(school.cue||'').replace(/\D/g,'');
 if(cue&&lookup.byCue.has(cue))return lookup.byCue.get(cue);
 const nameKey=normText(school.name||school.nombre);
 if(nameKey&&lookup.byName.has(nameKey))return lookup.byName.get(nameKey);
 if(nameKey.includes('san fernando rey'))return 'Resistencia';
 return '';
}
const MECCYT_CALENDAR_URL='https://dirdocumentacion.educacion.chaco.gob.ar/calendario_escolar_2026/';
const MECCYT_RES_07_URL='https://dirdocumentacion.educacion.chaco.gob.ar/wp-content/uploads/2026/02/Res.-N-07-26-Calendario-Escolar-2026.pdf';
const CHACO_LOCALITY_EVENTS=[
 {locality:'Resistencia',mmdd:'02-02',title:'Día de la ciudad de Resistencia',typeLine:'Asueto administrativo y escolar en Resistencia',basis:'Res. 07/26 MECCyT (pág. 88) · Dtos. 678/82 y 1176/96'},
 {locality:'Resistencia',mmdd:'08-27',title:'San Fernando Rey · Patrono de Resistencia',typeLine:'Asueto administrativo y escolar en Resistencia',basis:'Res. 07/26 MECCyT (pág. 88) · Dtos. 1176/96 y 1292/02'},
 {locality:'Fontana',mmdd:'09-27',title:'Día de la ciudad de Fontana',typeLine:'Asueto local en Fontana (Aniversario)',basis:'Res. 07/26 MECCyT (pág. 88) · Dtos. 678/82 y 1176/96'},
 {locality:'Margarita Belén',mmdd:'05-09',title:'Día de la localidad de Margarita Belén',typeLine:'Asueto local en Margarita Belén (Aniversario)',basis:'Res. 07/26 MECCyT (pág. 88) · Dtos. 678/82 y 1176/96'},
 {locality:'Barranqueras',mmdd:'04-06',title:'Aniversario de Barranqueras',typeLine:'Asueto local en Barranqueras (Día del Pueblo)',basis:'Res. 07/26 MECCyT (pág. 88) · Dtos. 678/82 y 1176/96'},
 {locality:'Puerto Vilelas',mmdd:'06-10',title:'Aniversario de Puerto Vilelas',typeLine:'Asueto local en Puerto Vilelas',basis:'Res. 07/26 MECCyT (pág. 88) · Dtos. 678/82 y 1176/96'},
 {locality:'Puerto Tirol',mmdd:'08-06',title:'Aniversario de Puerto Tirol',typeLine:'Asueto local en Puerto Tirol',basis:'Res. 07/26 MECCyT (pág. 88) · Dtos. 678/82 y 1176/96'},
 {locality:'Presidencia Roque Sáenz Peña',mmdd:'03-01',title:'Día de la ciudad de Sáenz Peña',typeLine:'Asueto local en P. R. Sáenz Peña',basis:'Res. 07/26 MECCyT (pág. 88) · Dtos. 678/82 y 1176/96'},
 {locality:'Villa Ángela',mmdd:'05-24',title:'Día de la ciudad de Villa Ángela',typeLine:'Asueto local en Villa Ángela',basis:'Res. 07/26 MECCyT (pág. 88) · Dtos. 678/82 y 1176/96'},
 {locality:'Charata',mmdd:'10-04',title:'Día de la ciudad de Charata',typeLine:'Asueto local en Charata',basis:'Res. 07/26 MECCyT (pág. 88) · Dtos. 678/82 y 1176/96'},
 {locality:'Las Breñas',mmdd:'07-11',title:'Aniversario de Las Breñas',typeLine:'Asueto local en Las Breñas',basis:'Res. 07/26 MECCyT (pág. 88) · Dtos. 678/82 y 1176/96'},
 {locality:'Quitilipi',mmdd:'11-30',title:'Aniversario de Quitilipi',typeLine:'Asueto local en Quitilipi',basis:'Res. 07/26 MECCyT (pág. 88) · Dtos. 678/82 y 1176/96'},
 {locality:'Machagai',mmdd:'07-11',title:'Aniversario de Machagai',typeLine:'Asueto local en Machagai',basis:'Res. 07/26 MECCyT (pág. 88) · Dtos. 678/82 y 1176/96'},
 {locality:'Juan José Castelli',mmdd:'10-03',title:'Aniversario de Juan José Castelli',typeLine:'Asueto local en Juan José Castelli',basis:'Res. 07/26 MECCyT (pág. 88) · Dtos. 678/82 y 1176/96'},
 {locality:'General José de San Martín',mmdd:'04-29',title:'Aniversario de Gral. José de San Martín',typeLine:'Asueto local en Gral. José de San Martín',basis:'Res. 07/26 MECCyT (pág. 88) · Dtos. 678/82 y 1176/96'},
 {locality:'General Pinedo',mmdd:'05-25',title:'Aniversario de General Pinedo',typeLine:'Asueto local en General Pinedo',basis:'Res. 07/26 MECCyT (pág. 88) · Dtos. 678/82 y 1176/96'},
 {locality:'Tres Isletas',mmdd:'08-19',title:'Aniversario de Tres Isletas',typeLine:'Asueto local en Tres Isletas',basis:'Res. 07/26 MECCyT (pág. 88) · Dtos. 678/82 y 1176/96'},
 {locality:'Presidencia de la Plaza',mmdd:'07-11',title:'Aniversario de Presidencia de la Plaza',typeLine:'Asueto local en Presidencia de la Plaza',basis:'Res. 07/26 MECCyT (pág. 88) · Dtos. 678/82 y 1176/96'},
 {locality:'Villa Berthet',mmdd:'11-13',title:'Aniversario de Villa Berthet',typeLine:'Asueto local en Villa Berthet',basis:'Res. 07/26 MECCyT (pág. 88) · Dtos. 678/82 y 1176/96'},
 {locality:'Taco Pozo',mmdd:'03-18',title:'Aniversario de Taco Pozo',typeLine:'Asueto local en Taco Pozo',basis:'Res. 07/26 MECCyT (pág. 88) · Dtos. 678/82 y 1176/96'},
 {locality:'Santa Sylvina',mmdd:'12-18',title:'Aniversario de Santa Sylvina',typeLine:'Asueto local en Santa Sylvina',basis:'Res. 07/26 MECCyT (pág. 88) · Dtos. 678/82 y 1176/96'},
 {locality:'Hermoso Campo',mmdd:'09-20',title:'Aniversario de Hermoso Campo',typeLine:'Asueto local en Hermoso Campo',basis:'Res. 07/26 MECCyT (pág. 88) · Dtos. 678/82 y 1176/96'},
 {locality:'Pampa del Infierno',mmdd:'12-07',title:'Aniversario de Pampa del Infierno',typeLine:'Asueto local en Pampa del Infierno',basis:'Res. 07/26 MECCyT (pág. 88) · Dtos. 678/82 y 1176/96'},
 {locality:'Colonia Benítez',mmdd:'03-11',title:'Aniversario de Colonia Benítez',typeLine:'Asueto local en Colonia Benítez',basis:'Res. 07/26 MECCyT (pág. 88) · Dtos. 678/82 y 1176/96'},
 {locality:'Las Palmas',mmdd:'05-10',title:'Aniversario de Las Palmas',typeLine:'Asueto local en Las Palmas',basis:'Res. 07/26 MECCyT (pág. 88) · Dtos. 678/82 y 1176/96'},
 {locality:'La Leonesa',mmdd:'07-04',title:'Aniversario de La Leonesa',typeLine:'Asueto local en La Leonesa',basis:'Res. 07/26 MECCyT (pág. 88) · Dtos. 678/82 y 1176/96'},
 {locality:'Basail',mmdd:'12-08',title:'Aniversario de Basail',typeLine:'Asueto local en Basail',basis:'Res. 07/26 MECCyT (pág. 88) · Dtos. 678/82 y 1176/96'}
];
const STATIC_PROVINCIAL_EVENTS=[
 {mmdd:'12-13',title:'Día Provincial de la Memoria por la Verdad y la Justicia',typeLine:'Día no laborable provincial (Ley 3085-E)',basis:'Ley Provincial N° 3085-E · Provincia del Chaco'}
];
// Anuncio difundido el 15/12/2026. Alcance administrativo; decreto pendiente de cotejo.
const ANNOUNCED_ADMIN_EVENTS=['2026-12-24','2026-12-31'].map(start=>({
 kind:'asueto-administrativo',start,end:start,label:'Asueto administrativo provincial',typeLine:'Asueto administrativo · Administración Pública Provincial',
 detail:'Anuncio difundido el 15/12/2026. Decreto pendiente de cotejo oficial. Adhesión de otros organismos y aplicación escolar por confirmar.',
 source:'https://www.datachaco.com/655900-el-gobierno-del-chaco-decreto-asueto-administrativo-para-el-24-y-el-31-de-diciembre',sourceLabel:'Noticia del anuncio · DataChaco',scope:'Administración Pública Provincial del Chaco',flag:'chaco'
}));
const KIND_META={
 'asueto-administrativo':{priority:3,heading:'Próximo asueto administrativo',flag:'chaco'},
 'feriado-nacional':{priority:1,heading:'Próximo feriado',flag:'argentina'},
 'feriado-provincial':{priority:2,heading:'Próximo feriado',flag:'chaco'},
 'asueto-local':{priority:3,heading:'Día de la ciudad',flag:'chaco'},
 'asueto-institucional':{priority:4,heading:'Próximo asueto',flag:'chaco'},
 'dia-no-laborable':{priority:5,heading:'Próximo día no laborable',flag:'argentina'},
 'receso-invierno':{priority:6,heading:'Vacaciones de invierno',flag:'chaco'},
 'jornada':{priority:7,heading:'Jornada institucional',flag:'chaco'},
 'mesas':{priority:8,heading:'Período de mesas',flag:'chaco'}
};
const WEEKDAYS=['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'];
const MONTHS=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
function formatSpanishDate(iso){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(String(iso||'')))return String(iso||'');
 const d=new Date(iso+'T12:00:00Z');
 return WEEKDAYS[d.getUTCDay()]+' '+d.getUTCDate()+' de '+MONTHS[d.getUTCMonth()];
}
function formatShortDate(iso){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(String(iso||'')))return String(iso||'');
 const parts=iso.split('-');
 return Number(parts[2])+' de '+MONTHS[Number(parts[1])-1];
}
function levelLabel(lvl){
 const map={comun:'Todos los niveles',inicial:'Inicial',primario:'Primario',secundario:'Secundario',superior:'Superior'};
 return map[lvl]||lvl;
}
function extractNormRef(text,fallback){
 const m=String(text||'').match(/(Res(?:oluci[oó]n|\.)\s*N?[°º]?\s*\d+\/\d+|Ley\s+(?:Prov(?:incial|\.)\s*)?N?[°º]?\s*[\d.-]+(?:-[A-Z])?|Dto\.?\s*[\d/]+)/i);
 return m?m[1]:(fallback||'Calendario Escolar 2026 MECCyT');
}
function upcomingMilestones(schools=[],now=new Date()){
 const list=Array.isArray(schools)?schools:[];
 const today=clock.format(now).slice(0,10);
 const limit=plus(today,365);
 const years=[...new Set([Number(today.slice(0,4)),Number(limit.slice(0,4))])];
 const localitiesMap=new Map();
 const activeLevels=new Set();
 for(const s of list){
  const lvl=normText(s?.level);
  if(lvl)activeLevels.add(lvl==='primaria'?'primario':lvl==='secundaria'?'secundario':lvl);
  const loc=resolveSchoolLocality(s);
  if(!loc)continue;
  const key=normalizeLocalityKey(loc);
  if(!localitiesMap.has(key))localitiesMap.set(key,{name:loc,schools:[]});
  const schoolName=String(s?.name||'').trim();
  if(schoolName&&!localitiesMap.get(key).schools.includes(schoolName))localitiesMap.get(key).schools.push(schoolName);
 }
 const storedLevels=window.adcUserStorage?.getJSON?.('adc_calendar_levels_v1',null);
 if(Array.isArray(storedLevels)){
  for(const l of storedLevels){
   const n=normText(l);
   if(n)activeLevels.add(n==='primaria'?'primario':n==='secundaria'?'secundario':n);
  }
 }
 const items=ANNOUNCED_ADMIN_EVENTS.filter(item=>item.end>=today&&item.start<=limit).map(item=>({...item}));
 const officialData=window.adcSchoolCalendar2026;
 if(officialData&&Array.isArray(officialData.events)){
  const groupedReceso=new Map(),groupedJornadas=new Map(),groupedMesas=new Map();
  for(const e of officialData.events){
   if(!e||!e.start)continue;
   const end=e.end||e.start;
   if(end<today||e.start>limit)continue;
   const lbl=String(e.label||'').trim();
   const evtLvl=String(e.level||'comun').toLowerCase();
   const src=e.source||officialData.source||MECCYT_CALENDAR_URL;
   const ref=extractNormRef(lbl,'Res. 07/26 MECCyT');
   if(/receso de invierno/i.test(lbl)){
    const key=e.start+'|'+end;
    if(!groupedReceso.has(key))groupedReceso.set(key,{start:e.start,end,levels:new Set(),source:src,ref});
    groupedReceso.get(key).levels.add(evtLvl);
    continue;
   }
   if(evtLvl==='comun'&&/no laborable|con fines tur[ií]sticos/i.test(lbl)){
    const isTourist=/tur[ií]sticos/i.test(lbl);
    items.push({kind:'dia-no-laborable',start:e.start,end,label:lbl,typeLine:isTourist?'Día no laborable con fines turísticos':'Día no laborable',detail:ref+' · Calendario Escolar Chaco',flag:'argentina',source:src,scope:'Nacional'});
    continue;
   }
   if(evtLvl==='comun'&&(/feriado|navidad|a[ñn]o nuevo|viernes santo|carnaval|inmaculada|malvinas|revoluci[oó]n de mayo|belgrano|independencia|san mart[ií]n|soberan[ií]a|diversidad cultural|g[üu]emes|trabajador|memoria por la verdad/i.test(lbl))){
    items.push({kind:'feriado-nacional',start:e.start,end,label:lbl,typeLine:'Feriado nacional ('+lbl+')',detail:ref+' · Calendario Escolar MECCyT',flag:'argentina',source:src,scope:'Nacional'});
    continue;
   }
   if(activeLevels.size&&evtLvl!=='comun'&&!activeLevels.has(evtLvl))continue;
   if(/jornada institucional/i.test(lbl)){
    const noSusp=/sin suspensi[oó]n/i.test(lbl);
    const key=e.start+'|'+end+'|'+(noSusp?'1':'0');
    if(!groupedJornadas.has(key))groupedJornadas.set(key,{start:e.start,end,label:lbl,noSusp,levels:new Set(),source:src,ref});
    groupedJornadas.get(key).levels.add(evtLvl);
    continue;
   }
   if(/(?:\bmesas?\b|ex[aá]menes|previa|equivalencia|completar carrera)/i.test(lbl)){
    const key=e.start+'|'+end;
    if(!groupedMesas.has(key))groupedMesas.set(key,{start:e.start,end,label:lbl,levels:new Set(),source:src,ref});
    groupedMesas.get(key).levels.add(evtLvl);
   }
  }
  for(const r of groupedReceso.values()){
   const rangeTxt=r.end>r.start?'Del '+formatShortDate(r.start)+' al '+formatShortDate(r.end):formatShortDate(r.start);
   items.push({kind:'receso-invierno',start:r.start,end:r.end,label:'Inicio de vacaciones de invierno',typeLine:'Receso escolar de invierno ('+rangeTxt+')',detail:r.ref+' · Ministerio de Educación del Chaco',flag:'chaco',source:r.source,scope:'Provincia del Chaco'});
  }
  for(const j of groupedJornadas.values()){
   const lvls=[...j.levels].filter(l=>l!=='comun').map(levelLabel).join(', ')||'Todos los niveles';
   items.push({kind:'jornada',start:j.start,end:j.end,label:j.label,typeLine:j.noSusp?'Jornada institucional (sin suspensión)':'Jornada institucional',detail:lvls+' · '+j.ref,flag:'chaco',source:j.source,scope:'Provincia del Chaco'});
  }
  for(const m of groupedMesas.values()){
   const lvls=[...m.levels].filter(l=>l!=='comun').map(levelLabel).join(', ')||'Según nivel';
   const rangeTxt=m.end>m.start?' · Del '+formatShortDate(m.start)+' al '+formatShortDate(m.end):'';
   items.push({kind:'mesas',start:m.start,end:m.end,label:'Período de mesas de examen',typeLine:m.label+rangeTxt,detail:lvls+' · '+m.ref,flag:'chaco',source:m.source,scope:'Provincia del Chaco'});
  }
 }
 for(const year of years){
  for(const prov of STATIC_PROVINCIAL_EVENTS){
   const date=year+'-'+prov.mmdd;
   if(date<today||date>limit)continue;
   items.push({kind:'feriado-provincial',start:date,end:date,label:prov.title,typeLine:prov.typeLine,detail:prov.basis,flag:'chaco',source:MECCYT_CALENDAR_URL,scope:'Provincia del Chaco'});
  }
  for(const [locKey,info] of localitiesMap.entries()){
   for(const entry of CHACO_LOCALITY_EVENTS){
    if(normalizeLocalityKey(entry.locality)!==locKey)continue;
    const date=year+'-'+entry.mmdd;
    if(date<today||date>limit)continue;
    const schoolNote=info.schools.length?' · '+info.schools.join(', '):'';
    items.push({kind:'asueto-local',start:date,end:date,label:entry.title,typeLine:entry.typeLine+' ('+entry.locality+')',detail:entry.basis+schoolNote,flag:'chaco',locality:entry.locality,source:MECCYT_RES_07_URL,scope:'Localidad: '+entry.locality});
   }
  }
 }
 const seenLocal=new Set();
 const contexts=(list.length?list:[{name:'',localidad:'',level:''}]).map(s=>({...s,locality:s?.locality||resolveSchoolLocality(s)}));
 const pushCalendarEvent=(day,e)=>{
  const txt=(e.type||'')+' '+(e.label||'');
  if(!/feriado|asueto|no laborable|suspensi[oó]n|jornada|mesa|receso|vacaciones|bolet[ií]n|resoluci[oó]n/i.test(txt))return;
  const scope=String(e.scope||'');
  const dedupeKey=day+'|'+scope+'|'+normText(e.label);
  if(seenLocal.has(dedupeKey))return;
  seenLocal.add(dedupeKey);
  if(scope==='Nacional'&&items.some(it=>it.start===day&&(it.kind==='feriado-nacional'||it.kind==='dia-no-laborable')))return;
  let kind='asueto-institucional';
  if(/jornada/i.test(txt))kind='jornada';
  else if(/mesa|examen/i.test(txt))kind='mesas';
  else if(/receso|vacaciones/i.test(txt))kind='receso-invierno';
  else if(/no laborable/i.test(txt))kind='dia-no-laborable';
  else if(/feriado|bolet[ií]n|resoluci[oó]n/i.test(txt))kind=scope==='Nacional'?'feriado-nacional':'feriado-provincial';
  else if(scope.startsWith('Localidad:'))kind='asueto-local';
  const flag=scope==='Nacional'||kind==='feriado-nacional'?'argentina':'chaco';
  const kindInfo=KIND_META[kind];
  items.push({kind,start:day,end:day,label:e.label,typeLine:(e.type||'Evento oficial')+' ('+e.label+')',detail:(scope||'Chaco')+' · Calendario / Boletín',flag:flag||kindInfo.flag,source:e.source||MECCYT_CALENDAR_URL,scope});
 };
 if(window.adcRequestCalendarView?.eventsForInstitution){
  for(let n=0;n<=365;n++){
   const day=plus(today,n);
   if(day>limit)break;
   for(const school of contexts){
    for(const e of window.adcRequestCalendarView.eventsForInstitution(day,school,{strictLocation:true})||[])pushCalendarEvent(day,e);
   }
  }
 }
 let storedCalEvents=[];
 try{storedCalEvents=JSON.parse(window.adcUserStorage?.getItem?.('adc.calendar.v1')||'{}')?.events||[];}catch{}
 for(const e of Array.isArray(storedCalEvents)?storedCalEvents:[]){
  const day=String(e?.date||'').trim();
  if(!day||day<today||day>limit)continue;
  const scope=String(e.scope||'');
  let applies=scope==='Nacional'||scope==='Provincia del Chaco';
  if(!applies&&scope.includes(':')){
   const [kind,...parts]=scope.split(':');
   const val=normText(parts.join(':'));
   if(kind==='Localidad')applies=localitiesMap.has(normalizeLocalityKey(val));
   else if(kind==='Institución')applies=contexts.some(s=>normText(s.name)===val);
   else if(kind==='Nivel')applies=activeLevels.has(val);
  }
  if(applies)pushCalendarEvent(day,e);
 }
 items.sort((a,b)=>{
  const d=a.start.localeCompare(b.start);
  if(d!==0)return d;
  return (KIND_META[a.kind]?.priority||9)-(KIND_META[b.kind]?.priority||9);
 });
 return items;
}
function createFlagSvg(flagKind){
 const ns='http://www.w3.org/2000/svg';
 const svg=document.createElementNS(ns,'svg');
 svg.setAttribute('viewBox','0 0 88 64');
 svg.setAttribute('class','adc-holiday-flag adc-holiday-flag--'+flagKind);
 svg.setAttribute('aria-hidden','true');
 const defs=document.createElementNS(ns,'defs');
 const grad=document.createElementNS(ns,'linearGradient');
 grad.setAttribute('id',flagKind==='argentina'?'adcFlagShineAr':'adcFlagShineCh');
 grad.setAttribute('x1','0%');grad.setAttribute('y1','0%');grad.setAttribute('x2','100%');grad.setAttribute('y2','15%');
 for(const [off,col,op] of [['0%','#ffffff','0.15'],['45%','#ffffff','0'],['72%','#0f172a','0.12'],['100%','#ffffff','0.08']]){
  const st=document.createElementNS(ns,'stop');st.setAttribute('offset',off);st.setAttribute('stop-color',col);st.setAttribute('stop-opacity',op);grad.append(st);
 }
 defs.append(grad);svg.append(defs);
 const addPath=(d,fill)=>{const p=document.createElementNS(ns,'path');p.setAttribute('d',d);p.setAttribute('fill',fill);svg.append(p);};
 if(flagKind==='argentina'){
  addPath('M8,10 C28,2 56,18 82,8 L79,23 C54,32 26,17 5,25 Z','#5fb6e8');
  addPath('M5,25 C26,17 54,32 79,23 L76,38 C51,47 24,32 3,40 Z','#f8fbff');
  addPath('M3,40 C24,32 51,47 76,38 L73,53 C49,61 22,47 1,55 Z','#5fb6e8');
  const sun=document.createElementNS(ns,'circle');sun.setAttribute('cx','42');sun.setAttribute('cy','31');sun.setAttribute('r','4.5');sun.setAttribute('fill','#e3a81e');svg.append(sun);
 }else{
  addPath('M8,10 C28,2 56,18 82,8 L79,23 C54,32 26,17 5,25 Z','#4ca651');
  addPath('M5,25 C26,17 54,32 79,23 L76,38 C51,47 24,32 3,40 Z','#f8fbff');
  addPath('M3,40 C24,32 51,47 76,38 L73,53 C49,61 22,47 1,55 Z','#62b8ea');
  const emblem=document.createElementNS(ns,'circle');emblem.setAttribute('cx','42');emblem.setAttribute('cy','31');emblem.setAttribute('r','3.2');emblem.setAttribute('fill','#deb135');emblem.setAttribute('opacity','0.85');svg.append(emblem);
 }
 addPath('M8,10 C28,2 56,18 82,8 L73,53 C49,61 22,47 1,55 Z','url(#'+(flagKind==='argentina'?'adcFlagShineAr':'adcFlagShineCh')+')');
 return svg;
}
function createCalendarIconSvg(){
 const ns='http://www.w3.org/2000/svg';
 const svg=document.createElementNS(ns,'svg');
 svg.setAttribute('viewBox','0 0 24 24');
 svg.setAttribute('fill','none');
 svg.setAttribute('stroke','currentColor');
 svg.setAttribute('stroke-width','2.2');
 svg.setAttribute('stroke-linecap','round');
 svg.setAttribute('stroke-linejoin','round');
 for(const d of ['M8 3v3','M16 3v3','M3 9.5h18','M5 5.5h14a2 2 0 0 1 2 2v11.5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7.5a2 2 0 0 1 2-2Z']){
  const p=document.createElementNS(ns,'path');p.setAttribute('d',d);svg.append(p);
 }
 return svg;
}
function createPayIconSvg(){
 const ns='http://www.w3.org/2000/svg';
 const svg=document.createElementNS(ns,'svg');
 svg.setAttribute('viewBox','0 0 24 24');
 svg.setAttribute('fill','none');
 svg.setAttribute('stroke','currentColor');
 svg.setAttribute('stroke-width','2.2');
 svg.setAttribute('stroke-linecap','round');
 svg.setAttribute('stroke-linejoin','round');
 for(const d of ['M3 7.5A2.5 2.5 0 0 1 5.5 5h13A2.5 2.5 0 0 1 21 7.5v9a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 16.5Z','M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z','M6 9h.01','M18 15h.01']){
  const p=document.createElementNS(ns,'path');p.setAttribute('d',d);svg.append(p);
 }
 return svg;
}
const CHACO_GOB_URL='https://www.chaco.gob.ar/';
const NBCH_URL='https://www.nbch.com.ar/';
const KNOWN_CHACO_PAYMENTS=[
 {id:'bono-fin-2026',kind:'bonificacion',start:'2026-12-21',end:'2026-12-21',confirmed:true,priority:1,headline:'Lunes 21 de diciembre · $100.000',typeLine:'Bonificación · Refuerzo extraordinario (docentes activos)',detail:'Confirmado Gob. del Chaco (no remunerativo; pasivos $80.000) · Acreditación NBCH',source:CHACO_GOB_URL,sourceLabel:'Fuente oficial'},
 {id:'refrigerio-2026-12',kind:'bonificacion',start:'2026-12-18',end:'2026-12-30',confirmed:false,priority:2,calendarDate:'',headline:'2.ª quincena de diciembre · Refrigerio',typeLine:'Bonificación · Refrigerio mensual (Tarjeta Tuya Recargable)',detail:'Docentes activos (+20 % vigente desde nov.) · Acreditación vespertina NBCH (día a confirmar)',source:NBCH_URL,sourceLabel:'NBCH'},
 {id:'sac-2026-2',kind:'aguinaldo',start:'2026-12-18',end:'2026-12-23',confirmed:false,priority:3,calendarDate:'2026-12-18',headline:'Diciembre 2026 · Medio Aguinaldo (SAC)',typeLine:'Aguinaldo · 2.ª cuota Sueldo Anual Complementario',detail:'Docentes y activos provinciales · Ref. legal 18/12 (cronograma Ministerio de Hacienda)',source:CHACO_GOB_URL,sourceLabel:'Fuente oficial'},
 {id:'haberes-2026-12',kind:'salario',start:'2027-01-03',end:'2027-01-04',confirmed:true,priority:4,headline:'Domingo 3 de enero · Haberes',typeLine:'Salario · Sueldo docente de diciembre 2026',detail:'Activos desde las 21:00 h en cajeros NBCH (pasivos: sábado 2 de enero)',source:CHACO_GOB_URL,sourceLabel:'Fuente oficial'}
];
let customPayments=null;
function upcomingPayments(now=new Date()){
 const today=clock.format(now).slice(0,10);
 const limit=plus(today,180);
 const items=[];
 const base=Array.isArray(customPayments)&&customPayments.length?customPayments:KNOWN_CHACO_PAYMENTS;
 for(const p of base){
  if(!p||!p.start)continue;
  const end=p.end||p.start;
  if(end<today||p.start>limit)continue;
  items.push({...p,end,headline:p.confirmed===false?'Fecha pendiente de confirmación · '+(p.kind==='aguinaldo'?'Aguinaldo':p.kind==='salario'?'Haberes':'Bonificación / Refrigerio'):p.headline,calendarDate:p.confirmed?(p.calendarDate??p.start):'',flag:'chaco'});
 }
 let storedCalEvents=[];
 try{storedCalEvents=JSON.parse(window.adcUserStorage?.getItem?.('adc.calendar.v1')||'{}')?.events||[];}catch{}
 for(const e of Array.isArray(storedCalEvents)?storedCalEvents:[]){
  const day=String(e?.date||'').trim();
  if(!day||day<today||day>limit)continue;
  const txt=(e.type||'')+' '+(e.label||'');
  if(!/cobro|sueldo|haberes|salario|aguinaldo|\bsac\b|refrigerio|bonificaci[oó]n|bono/i.test(txt))continue;
  const kind=/aguinaldo|\bsac\b/i.test(txt)?'aguinaldo':/refrigerio|bonificaci[oó]n|bono/i.test(txt)?'bonificacion':'salario';
  const kindTitle=kind==='aguinaldo'?'Aguinaldo':kind==='bonificacion'?'Bonificación':'Salario';
  items.push({id:'cal-'+day+'-'+normText(e.label),kind,start:day,end:day,confirmed:true,priority:0,calendarDate:day,headline:formatSpanishDate(day),typeLine:kindTitle+' · '+(e.label||'Cronograma docente'),detail:(e.scope||'Provincia del Chaco')+' · Agenda docente',source:e.source||CHACO_GOB_URL,sourceLabel:'Fuente oficial',flag:'chaco'});
 }
 if(!items.length){
  const [yStr,mStr]=today.split('-');
  const y=Number(yStr),m=Number(mStr);
  const monthName=MONTHS[m-1]||'mes en curso';
  const nextMonth=m===12?1:m+1,nextYear=m===12?y+1:y;
  const nextMonthStart=`${nextYear}-${String(nextMonth).padStart(2,'0')}-03`;
  const refEnd=`${yStr}-${mStr}-28`;
  if(today<=refEnd){
   items.push({id:'auto-ref-'+yStr+mStr,kind:'bonificacion',start:`${yStr}-${mStr}-18`,end:refEnd,confirmed:false,priority:2,calendarDate:'',headline:'2.ª quincena de '+monthName+' · Refrigerio',typeLine:'Bonificación · Refrigerio mensual (Tarjeta Tuya Recargable)',detail:'Docentes activos · Acreditación vespertina NBCH (fecha según Ministerio de Hacienda)',source:NBCH_URL,sourceLabel:'NBCH',flag:'chaco'});
  }
  if((m===6||m===12)&&today<=`${yStr}-${mStr}-24`){
   items.push({id:'auto-sac-'+yStr+mStr,kind:'aguinaldo',start:`${yStr}-${mStr}-18`,end:`${yStr}-${mStr}-24`,confirmed:false,priority:3,calendarDate:`${yStr}-${mStr}-18`,headline:(m===6?'Junio ':'Diciembre ')+yStr+' · Medio Aguinaldo (SAC)',typeLine:'Aguinaldo · Sueldo Anual Complementario',detail:'Docentes y activos provinciales · Fecha oficial según Ministerio de Hacienda',source:CHACO_GOB_URL,sourceLabel:'Fuente oficial',flag:'chaco'});
  }
  items.push({id:'auto-sal-'+yStr+mStr,kind:'salario',start:nextMonthStart,end:plus(nextMonthStart,4),confirmed:false,priority:4,calendarDate:'',headline:'Fecha pendiente de confirmación · Haberes',typeLine:'Salario · Haberes docentes de '+monthName,detail:'Se requiere el cronograma oficial vigente del Ministerio de Hacienda.',source:CHACO_GOB_URL,sourceLabel:'Fuente oficial',flag:'chaco'});
 }
 items.sort((a,b)=>{
  const sameMonth=a.start.slice(0,7)===b.start.slice(0,7);
  if(sameMonth&&Boolean(a.confirmed)!==Boolean(b.confirmed))return a.confirmed?-1:1;
  const d=a.start.localeCompare(b.start);
  if(d!==0)return d;
  return (a.priority??5)-(b.priority??5);
 });
  return items.map(item=>item.confirmed===false?{...item,headline:'Fecha pendiente de confirmación · '+(item.kind==='aguinaldo'?'Aguinaldo':item.kind==='salario'?'Haberes':'Bonificación / Refrigerio'),calendarDate:''}:item);
}
const slideSelections={holiday:null,pay:null};
const slideEdits={holiday:{},pay:{}};
const slideReviews={holiday:{},pay:{}};
function slideId(card,item){
 if(/^slide-[a-f0-9]{16}$/.test(item.editorialSlideId||''))return item.editorialSlideId;
 const value=JSON.stringify(card==='pay'?[card,item.id||'',item.start,item.typeLine]:[card,item.kind,item.start,item.end,item.label,item.scope,item.locality||'']);
 let a=2166136261,b=5381;for(const c of value){a=Math.imul(a^c.charCodeAt(0),16777619);b=Math.imul(b,33)^c.charCodeAt(0);}
 return 'slide-'+[a,b].map(n=>(n>>>0).toString(16).padStart(8,'0')).join('');
}
function editorialItems(card,items,now=new Date()){
 const known=new Set(items.map(item=>slideId(card,item))),today=clock.format(now).slice(0,10),limit=plus(today,365),result=[...items];
 for(const [id,edit] of Object.entries(slideEdits[card])){
  if(known.has(id)||!edit.start||!edit.end||!edit.scope||edit.end<today||edit.start>limit)continue;
  const payKind=/aguinaldo|\bsac\b/i.test(edit.typeLine||'')?'aguinaldo':/salario|haberes|sueldo/i.test(edit.typeLine||'')?'salario':'informado';
  const item=card==='pay'
   ?{confirmed:true,calendarDate:edit.calendarDate!==undefined?edit.calendarDate:edit.start,detail:edit.detail||edit.scope||'',...edit,editorialSlideId:id,customEditorial:true,kind:payKind,label:edit.typeLine||edit.headline||'Cobro informado',flag:'chaco'}
   :{...edit,editorialSlideId:id,customEditorial:true,kind:'asueto-institucional',label:edit.typeLine||edit.headline||'Evento informado',flag:'chaco'};
  const index=result.findIndex(existing=>existing.start>item.start);if(index<0)result.push(item);else result.splice(index,0,item);
 }
 return result;
}
window.adcInicioDay={nextClasses,upcomingMilestones,upcomingPayments,resolveSchoolLocality,normalizeLocalityKey,slideId,
 verificationSnapshot(card,item){return window.adcSlideReview.snapshot({...item,headline:item.headline||formatSpanishDate(item.start),sourceLabel:item.sourceLabel||(card==='holiday'?'Resolución / Calendario':'Fuente oficial')});},
 verificationItems(now=new Date()){
  const contexts=CHACO_LOCALITY_EVENTS.map(item=>({localidad:item.locality})).concat(['Inicial','Primario','Secundario','Superior'].map(level=>({level})));
  return [['holiday',upcomingMilestones(contexts,now)],['pay',upcomingPayments(now)]].flatMap(([card,items])=>editorialItems(card,items,now).map(item=>({id:slideId(card,item),card,item:window.adcInicioDay.verificationSnapshot(card,item)})));
 },
 getSlideSelection:card=>slideSelections[card]===null?null:[...slideSelections[card]],
 getSlideEdits:card=>JSON.parse(JSON.stringify(slideEdits[card]||{})),
 getSlideReviews:card=>JSON.parse(JSON.stringify(slideReviews[card]||{})),
 setSlideSelection(card,selection,edits=slideEdits[card],reviews=slideReviews[card]){
  if(!Object.hasOwn(slideSelections,card))throw Error('Tarjeta de Inicio inválida.');
  const nextSelection=window.adcProjectLayoutData.slideSelection(JSON.stringify(selection)),nextEdits=window.adcProjectLayoutData.slideEdits(JSON.stringify(edits)),nextReviews=window.adcProjectLayoutData.slideReviews(JSON.stringify(reviews));
  slideSelections[card]=nextSelection;slideEdits[card]=nextEdits;slideReviews[card]=nextReviews;
  window.dispatchEvent(new Event('adc:home-slides'));
 }
};
document.addEventListener('DOMContentLoaded',()=>{
 const home=document.getElementById('adcInicio');if(!home)return;
 const header=document.querySelector('header.adc-start-header');
 const fitHome=()=>{const top=(header?.getBoundingClientRect().bottom||0)+16;home.style.setProperty('--adc-home-available',Math.max(510,innerHeight-top-102)+'px');};
 if(header)new ResizeObserver(fitHome).observe(header);window.addEventListener('resize',fitHome);fitHome();
 const gear=document.getElementById('adcDesignGear');if(gear){gear.setAttribute('aria-label','Ajustes');document.querySelector('.adc-start-tools').append(gear);}
 const node=(tag,text)=>{const e=document.createElement(tag);e.textContent=text;return e};
 let current=[],pendingField,milestones=[],holidayIndex=0,payments=[],payIndex=0,lastToday='',allMilestones=[],allPayments=[],slidesDialog=null;
 const selected=(card,item)=>slideSelections[card]===null||slideSelections[card].includes(slideId(card,item));
 const edited=(card,item)=>{const id=slideId(card,item);return {...item,...slideEdits[card][id],editorialSlideId:id};};
 let slidesLocked=false;
 const admin=()=>!slidesLocked&&Boolean(window.adcEditorAccess?.isAdmin?.());
 const profile=document.getElementById('profile');
 function revealPending(control){
  const parents=[];for(let p=control?.parentElement;p&&p!==profile;p=p.parentElement)parents.unshift(p);
  for(const p of parents){
   if(p.hidden&&p.dataset.instPanel&&typeof perfilToggleInstitucion==='function')perfilToggleInstitucion(Number(p.dataset.instPanel));
   else if(p.hidden&&p.dataset.cargoPanel&&typeof perfilToggleCargo==='function')perfilToggleCargo(p.dataset.cargoPanel);
   else if(p.hidden&&p.dataset.horariosPanel&&typeof perfilToggleHorarios==='function')perfilToggleHorarios(p.dataset.horariosPanel);
   else if(p.hidden)p.hidden=false;
   if(p.tagName==='DETAILS')p.open=true;
  }
 }
 const guide=window.adcGuidedValidation.createBlocking({root:profile,collect:()=>{
  if(!pendingField||pendingField.valid())return [];
  const control=pendingField.resolve();
  return control?[{key:'inicio',message:pendingField.message,controls:[control],reveal:()=>revealPending(control)}]:[];
 }});
 function missing(resolve,message='Completá este dato para personalizar Inicio.',valid){
  pendingField={resolve:typeof resolve==='function'?resolve:()=>resolve,message,valid:valid||(()=>Boolean((typeof resolve==='function'?resolve():resolve)?.value?.trim()))};
  if(window.tab('profile')===false)return;guide.check();
 }
 function openCalendar(date,school){if(window.tab('calendar')===false)return;window.adcCalendarSelect?.(date);const detail=node('p',school.name+' · '+date);detail.id='adcInicioCalendarContext';detail.dataset.institutionId=school.id||'';document.getElementById(detail.id)?.remove();document.getElementById('adcCalendar').prepend(detail);}
 home.querySelector('[data-day-profile-pending]').onclick=()=>missing(()=>document.getElementById('perfilNombres'),'Completá tu nombre para personalizar Inicio.');
 home.querySelector('[data-day-location-pending]').onclick=()=>{
  const school=current[0]?.school;
  missing(()=>document.querySelector(`[data-i="${CSS.escape(String(school?.id||''))}"][data-k="localidad"]`)||document.querySelector('#instituciones input'),'Completá la localidad de esta institución para consultar su pronóstico.',()=>Boolean(resolveSchoolLocality(school)));
 };
 const payDialog=home.querySelector('[data-day-pay-dialog]'),payTrigger=home.querySelector('[data-day-pay-open]');
 payTrigger.onclick=()=>{payDialog.showModal();payDialog.querySelector('[data-day-pay-close]').focus();refreshRotations();};
 const closePay=()=>{payDialog.close();payTrigger.focus({preventScroll:true});refreshRotations();};
 payDialog.querySelector('[data-day-pay-close]').onclick=closePay;
 payDialog.addEventListener('cancel',event=>{event.preventDefault();closePay();});
 const calIconHost=home.querySelector('.adc-day-holiday:not(.adc-day-pay) .adc-holiday-cal-icon');if(calIconHost&&!calIconHost.hasChildNodes())calIconHost.append(createCalendarIconSvg());
 const payIconHost=home.querySelector('[data-day-pay-icon]');if(payIconHost&&!payIconHost.hasChildNodes())payIconHost.append(createPayIconSvg());
 const titleText=home.querySelector('[data-day-holiday-title] span:last-child');
 const navHost=home.querySelector('[data-day-holiday-nav]');
 const payTitleText=home.querySelector('[data-day-pay-title] span:last-child');
 const payNavHost=home.querySelector('[data-day-pay-nav]');
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 function createRotation(card,host,target,count,advance){
  let timer=null,hovered=false,onScreen=true;
  const region=target.closest('.adc-day-panel'),pay=card==='pay';
  const prev=node('button','‹'),position=node('span',''),next=node('button','›');
  prev.type=next.type='button';
  prev.setAttribute('aria-label',pay?'Cobro anterior':'Evento anterior');next.setAttribute('aria-label',pay?'Siguiente cobro':'Siguiente evento');
  host.replaceChildren(prev,position,next);
  const active=()=>!slidesLocked&&!document.hidden&&!home.classList.contains('hide')&&!home.hidden&&onScreen&&count()>1&&!motion.matches&&!hovered;
  function stop(){clearTimeout(timer);timer=null;}
  function refresh(reset=false){
   if(reset||!active())stop();host.hidden=count()<2;
   position.textContent=((pay?payIndex:holidayIndex)+1)+'/'+count();
   target.setAttribute('aria-live',active()?'off':'polite');
   if(active()&&!timer)timer=setTimeout(()=>{
    timer=null;
    if(active()&&!document.querySelector('dialog[open]')&&document.getElementById('adcDesignGear')?.getAttribute('aria-expanded')!=='true'){
     advance(1);
     if(!motion.matches)target.animate?.([{opacity:.65},{opacity:1}],{duration:220,easing:'ease-out'});
    }
    refresh();
   },10000);
  }
  for(const [button,direction] of [[prev,-1],[next,1]])button.onclick=()=>{advance(direction);refresh(true);};
  region.addEventListener('pointerenter',event=>{if(event.pointerType==='mouse'){hovered=true;refresh(true);}});
  region.addEventListener('pointerleave',event=>{if(event.pointerType==='mouse'){hovered=false;refresh(true);}});
  motion.addEventListener('change',()=>refresh(true));
  new IntersectionObserver(entries=>{onScreen=entries[0].isIntersecting;refresh();},{threshold:.1}).observe(region);
  return {refresh,stop};
 }
 const rotations={
  pay:createRotation('pay',payNavHost,home.querySelector('[data-day-pay]'),()=>payments.length,direction=>{payIndex=(payIndex+direction+payments.length)%payments.length;renderPay();}),
  holiday:createRotation('holiday',navHost,home.querySelector('[data-day-holiday]'),()=>milestones.length,direction=>{holidayIndex=(holidayIndex+direction+milestones.length)%milestones.length;renderHoliday();})
 };
 const refreshRotations=()=>{rotations.pay.refresh();rotations.holiday.refresh();};
 let reviewReport=null,reviewRequest=0;
 const reviewLabels={verified:'Verificado',changed:'Cambio detectado',unconfirmed:'No confirmado',unavailable:'No se pudo verificar'};
 function paintReview(card,target,item){
  target.querySelector('.adc-slide-check')?.remove();target.querySelector('.adc-slide-monitor-warning')?.remove();if(!item)return;
  if(!window.adcSlideReview.fresh(reviewReport)||!reviewReport?.discovery?.[card]?.ok){
   const warning=node('p','La revisión de novedades no está disponible. Se conservan los datos cargados; puede haber anuncios recientes pendientes.');warning.className='adc-slide-monitor-warning';
   if(reviewReport?.checkedAt)warning.title='Último intento: '+new Date(reviewReport.checkedAt).toLocaleString('es-AR',{timeZone:'America/Argentina/Buenos_Aires'});
   target.append(warning);
  }
  const badge=node('small','No confirmado');badge.className='adc-slide-check';badge.dataset.reviewStatus='unconfirmed';target.prepend(badge);
  const report=reviewReport,id=slideId(card,item),snapshot=window.adcInicioDay.verificationSnapshot(card,item);
  badge.title=report?'Comprobando el respaldo de cada dato.':'Todavía no hay una revisión de fuentes disponible.';
  window.adcSlideReview.hash(snapshot).then(claimsHash=>{
   if(!badge.isConnected)return;
   const state=window.adcSlideReview.state({report,item:{...item,reviewCard:card,editorialSlideId:id},approval:slideReviews[card][id],claimsHash});
   badge.textContent=reviewLabels[state.status];badge.dataset.reviewStatus=state.status;
   const last=state.lastVerifiedAt||report?.records?.find(row=>row.id===id)?.lastVerifiedAt;
   badge.title=state.message+(last?' · Última verificación exitosa: '+new Date(last).toLocaleString('es-AR',{timeZone:'America/Argentina/Buenos_Aires'}):' · Sin verificación exitosa registrada');
   if(last)badge.textContent+=' · '+new Date(last).toLocaleString('es-AR',{timeZone:'America/Argentina/Buenos_Aires',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});
  }).catch(()=>{badge.textContent='No se pudo verificar';badge.dataset.reviewStatus='unavailable';});
 }
 async function loadReview(){
  const ticket=++reviewRequest;
  try{const response=await fetch(new URL('assets/datos/slides-revision.json',document.baseURI),{cache:'no-store'});if(!response.ok)throw Error('Revisión no disponible');const result=await response.json();if(result.schemaVersion!==1||!Array.isArray(result.records)||!result.sources)throw Error('Revisión incompatible');if(ticket!==reviewRequest||slidesLocked)return;reviewReport=result;}
  catch{if(ticket!==reviewRequest)return;reviewReport=null;}
  const pay=home.querySelector('[data-day-pay]'),holiday=home.querySelector('[data-day-holiday]');paintReview('pay',pay,payments[payIndex]);paintReview('holiday',holiday,milestones[holidayIndex]);window.dispatchEvent(new Event('adc:slide-review'));
 }
 window.adcInicioDay.refreshVerification=loadReview;
 function renderPay(){
  const target=home.querySelector('[data-day-pay]');if(!target)return;
  target.replaceChildren();
  const item=payments[payIndex];
  if(payTitleText)payTitleText.textContent='Próximo cobro';
  rotations.pay.refresh();
  if(!item){target.append(node('p','Sin próximos cobros informados en el cronograma vigente.'));return;}
  const dateEl=node('p',item.headline||formatSpanishDate(item.start));dateEl.className='adc-holiday-date';
  const typeEl=node('p',item.typeLine||'Cobro docente');typeEl.className='adc-holiday-type';
  const detailText=(item.detail||item.scope||'').replace(/^Confirmado\s*/i,'');
  const detailEl=node('p',detailText);detailEl.className='adc-holiday-detail';
  target.append(dateEl,typeEl);
  if(detailText)target.append(detailEl);
  if(item.calendarDate){
   const b=node('button','Ver en calendario');b.type='button';b.className='adc-holiday-btn';b.onclick=()=>openCalendar(item.calendarDate,{name:item.typeLine||'Cronograma docente Chaco'});
   target.append(b);
  }
  const link=node('a',item.sourceLabel||'Fuente oficial');link.className='adc-holiday-link';
  try{const url=new URL(item.source||CHACO_GOB_URL);if(url.protocol==='https:')link.href=url.href;}catch{}
  link.target='_blank';link.rel='noopener noreferrer';
  target.append(link,createFlagSvg('chaco'));
  paintReview('pay',target,item);
 }
 function renderHoliday(){
  const target=home.querySelector('[data-day-holiday]');
  target.replaceChildren();
  const item=milestones[holidayIndex];
  if(titleText)titleText.textContent=item?(KIND_META[item.kind]?.heading||'Próximo día no laborable'):'Próximo día no laborable';
  rotations.holiday.refresh();
  if(!item){target.append(node('p','Sin próximos eventos en el calendario disponible.'));return;}
  const dateEl=node('p',item.headline||formatSpanishDate(item.start));dateEl.className='adc-holiday-date';
  const typeEl=node('p',item.typeLine||item.label);typeEl.className='adc-holiday-type';
  const detailEl=node('p',item.detail||'');detailEl.className='adc-holiday-detail';
  const b=node('button','Ver en calendario');b.type='button';b.className='adc-holiday-btn';b.onclick=()=>openCalendar(item.start,current[0]?.school||{name:item.scope||'Calendario general'});
  const link=node('a',item.sourceLabel||'Resolución / Calendario');link.className='adc-holiday-link';
  try{const url=new URL(item.source||MECCYT_CALENDAR_URL);if(url.protocol==='https:')link.href=url.href;}catch{}
  link.target='_blank';link.rel='noopener noreferrer';
  target.append(dateEl,typeEl);
  if(item.detail)target.append(detailEl);
  if(item.kind==='asueto-administrativo'||/por confirmar|pendiente de cotejo/i.test(item.detail||''))target.append(node('p','Aplicación a confirmar'));
  if(/dirdocumentacion\.educacion\.chaco\.gob\.ar/.test(item.source||'')&&window.adcSchoolCalendar2026?.reviewedAt)target.append(node('small','Calendario revisado: '+window.adcSchoolCalendar2026.reviewedAt));
  target.append(b,link,createFlagSvg(item.flag||KIND_META[item.kind]?.flag||'chaco'));
  paintReview('holiday',target,item);
 }
 function refresh(){
  const schools=typeof inst==='undefined'?[]:inst;current=nextClasses(schools);const area=home.querySelector('[data-day-next]');area.replaceChildren();
  if(!current.length){
   const hasHours=schools.some(i=>(i.entries||[]).some(e=>e.djIntervals?.length));
   area.append(node('p',hasHours?'No hay una próxima clase dentro del calendario disponible (2026).':'Cargá tus horarios para ver tu próxima clase'));
   const b=node('button',hasHours?'Revisar vigencias y calendario':schools.length?'Completar horarios':'Agregar una institución');b.type='button';
   b.onclick=()=>{
    if(hasHours){window.tab('profile');return;}
    const hasEntries=schools.some(i=>i.entries?.length);
    if(!schools.length)missing(()=>document.querySelector('button[onclick^="addInst"]')||document.getElementById('perfilNombres'),'Agregá una institución y sus cargos para organizar tu jornada.',()=>typeof inst!=='undefined'&&inst.length>0);
    else missing(()=>document.querySelector('[data-horarios-panel] .adc-24-clock[data-clock-field="start"] [data-clock-hour]')||document.querySelector('#instituciones input'),hasEntries?'Completá el horario de inicio y finalización de tu cargo.':'Agregá un cargo o una asignatura con sus horarios.',()=>typeof inst!=='undefined'&&inst.some(i=>(i.entries||[]).some(e=>(e.djIntervals||[]).some(s=>s.start&&s.end))));
   };area.append(b);
  }
  if(current.length>1)area.append(node('strong','Coincidencia de horarios · '+current.length+' clases'));
  for(const c of current){const article=node('article','');const courseTxt=typeof djCourseOrdinal==='function'?djCourseOrdinal(c.entry.course)||'':c.entry.course||'';article.append(node('h3',c.school.name||'Institución sin nombre'),node('p',c.entry.subject||c.entry.cargoName||'Cargo sin indicar'));if(courseTxt)article.append(node('p',courseTxt));article.append(node('strong',(c.inProgress?'En curso · ':'')+formatSpanishDate(c.date)+' · '+c.start+' a '+c.end));if(!c.covered)article.append(node('p','Aplicación del calendario institucional a confirmar.'));const b=node('button','Ver detalle de la clase');b.type='button';b.onclick=()=>openCalendar(c.date,c.school);article.append(b);area.append(article);}
  home.querySelector('[data-day-location-pending]').hidden=!current.length||Boolean(resolveSchoolLocality(current[0].school));
  window.adcInicioDay.current=current;window.dispatchEvent(new CustomEvent('adc:inicio-class',{detail:current[0]?{...current[0],school:{...current[0].school,localidad:resolveSchoolLocality(current[0].school)}}:null}));
  const now=new Date(),today=clock.format(now).slice(0,10);
  allMilestones=editorialItems('holiday',upcomingMilestones(current[0]?[current[0].school]:schools,now),now);allPayments=editorialItems('pay',upcomingPayments(now),now);
  milestones=allMilestones.filter(item=>selected('holiday',item)).map(item=>edited('holiday',item));
  payments=allPayments.filter(item=>selected('pay',item)).map(item=>edited('pay',item));
  if(today!==lastToday||holidayIndex>=milestones.length)holidayIndex=0;
  if(today!==lastToday||payIndex>=payments.length)payIndex=0;
  lastToday=today;window.adcInicioDay.milestones=milestones;window.adcInicioDay.payments=payments;
  renderHoliday();
  renderPay();
 }
 home.querySelectorAll('[data-adc-start-target=tramites2]')[0].addEventListener('click',()=>document.querySelector('[data-mt2-view=new]')?.click());
 home.querySelectorAll('[data-adc-start-target=tramites2]')[1].addEventListener('click',()=>document.querySelector('[data-mt2-view=catalog]')?.click());
 home.querySelector('[data-day-drafts]').onclick=()=>{if(window.tab('tramites2')!==false)document.querySelector('[data-mt2-view="drafts"]')?.click();};
 for(const direction of ['prev','next'])home.querySelector('[data-news-'+direction+']').onclick=()=>home.querySelector('[data-day-news]').scrollBy({left:(direction==='prev'?-1:1)*340,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'});
 // Fuente futura: setNews([{title,source,date,description,url}]). Sólo enlaces https y sin duplicados.
 window.adcInicioDay.setNews=items=>{
  const track=home.querySelector('[data-day-news]'),seen=new Set();track.replaceChildren();
  for(const item of Array.isArray(items)?items:[]){
   if(!item||!String(item.title||'').trim())continue;
   let url;try{url=new URL(item.url);if(url.protocol!=='https:')continue;}catch{continue;}
   const canonical=new URL(url);canonical.hash='';for(const key of [...canonical.searchParams.keys()])if(/^utm_|^(fbclid|gclid)$/i.test(key))canonical.searchParams.delete(key);
   if(seen.has(canonical.href))continue;seen.add(canonical.href);
   const article=node('article',''),link=node('a',item.title);link.href=url.href;link.target='_blank';link.rel='noopener noreferrer';
   if(item.image){try{const imageUrl=new URL(item.image);if(imageUrl.protocol==='https:'){const image=document.createElement('img');image.src=imageUrl.href;image.alt=item.imageAlt||'';image.loading='lazy';image.referrerPolicy='no-referrer';article.append(image);}}catch{}}
   article.append(link,node('p',(item.source||'Fuente no informada')+' · '+(item.date||'Fecha no informada')),node('p',item.description||''));track.append(article);
  }
  const empty=!track.children.length;
  if(empty){const message=node('p','Todavía no hay publicaciones. Las novedades aparecerán acá.');message.className='adc-day-news-empty';track.append(message);}
  home.querySelector('[data-news-prev]').disabled=home.querySelector('[data-news-next]').disabled=empty;
 };
 window.adcInicioDay.setNews([]);
 window.adcInicioDay.setPayments=items=>{customPayments=Array.isArray(items)?items.filter(x=>x&&typeof x.start==='string'):null;payIndex=0;rotations.pay.stop();refresh();};
 home.querySelector('[data-day-news]').addEventListener('keydown',event=>{
  if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key)||event.target.closest('a,button'))return;
  event.preventDefault();const track=event.currentTarget;
  if(event.key==='Home'||event.key==='End')track.scrollTo({left:event.key==='Home'?0:track.scrollWidth,behavior:'instant'});
  else track.scrollBy({left:(event.key==='ArrowLeft'?-1:1)*340,behavior:motion.matches?'instant':'smooth'});
 });
 function openSlides(card,trigger){
  if(!admin())return;
  slidesDialog?.remove();
  const dialog=node('dialog','');slidesDialog=dialog;dialog.className='adc-slides-dialog';dialog.dataset.adcStudioUi='';dialog.setAttribute('aria-labelledby','adcSlidesTitle');
  const headBar=node('div','');headBar.className='adc-slides-head';
  const heading=node('h2',card==='pay'?'Slides de Próximo cobro':'Slides de Próximo feriado');heading.id='adcSlidesTitle';
  const closeTop=node('button','');closeTop.type='button';closeTop.className='adc-slides-close-x';closeTop.dataset.slidesCloseX='';closeTop.setAttribute('aria-label','Cerrar ventana');closeTop.title='Cerrar';
  const closeSvg=document.createElementNS('http://www.w3.org/2000/svg','svg');closeSvg.setAttribute('viewBox','0 0 24 24');closeSvg.setAttribute('fill','none');closeSvg.setAttribute('stroke','currentColor');closeSvg.setAttribute('stroke-width','2.8');closeSvg.setAttribute('stroke-linecap','round');closeSvg.setAttribute('aria-hidden','true');
  for(const d of ['M6 6l12 12','M18 6L6 18']){const p=document.createElementNS('http://www.w3.org/2000/svg','path');p.setAttribute('d',d);closeSvg.append(p);}
  closeTop.append(closeSvg);headBar.append(heading,closeTop);
  const intro=node('p','Tildá los slides que querés mostrar. Al guardar una selección, los slides nuevos quedan pendientes hasta que los elijas.');
  const list=node('fieldset',''),legend=node('legend','Slides disponibles');list.append(legend);
  const items=card==='pay'?allPayments:allMilestones,checks=[],editors=[],panels=[],pendingReviews=window.adcInicioDay.getSlideReviews(card);let automaticChosen=false;
  function reviewPanel(editor){
   const box=node('details',''),summary=node('summary','Corroborar datos y revisar novedades'),body=node('div','');box.className='adc-slide-review-panel';box.append(summary,body);
   const draw=()=>{
    if(!box.open)return;body.replaceChildren();const record=reviewReport?.records?.find(row=>row.id===editor.id);
    body.append(node('p',reviewReport?.checkedAt?'Último intento: '+new Date(reviewReport.checkedAt).toLocaleString('es-AR',{timeZone:'America/Argentina/Buenos_Aires'}):'Todavía no hay informe de fuentes.'));
    body.append(node('p','La revisión está programada a las 07:00, 12:00 y 18:00 de Argentina. La ejecución puede demorarse. Ningún cambio se publica sin tu revisión.'));
    const sourceSelect=node('select',''),options=[{url:editor.fields.source.value,title:'Fuente del slide'},...(reviewReport?.discovery?.[card]?.candidates||[])];
    const unique=[...new Map(options.filter(row=>window.adcSlideReview.official(row.url)).map(row=>[row.url,row])).values()];
    sourceSelect.setAttribute('aria-label','Fuente oficial para contrastar el slide');for(const row of unique){const option=node('option',row.title||row.url);option.value=row.url;sourceSelect.append(option);}body.append(sourceSelect);
    const evidence=node('div','');body.append(evidence);
    function showEvidence(){
     const source=reviewReport?.sources?.[sourceSelect.value];evidence.replaceChildren();
     const link=node('a','Abrir fuente oficial completa');if(sourceSelect.value)link.href=sourceSelect.value;link.target='_blank';link.rel='noopener noreferrer';evidence.append(link);
     evidence.append(node('p',source?.ok?'Fuente consultada correctamente. Eso no confirma por sí solo los datos del slide.':source?.error||'La fuente no está disponible en este informe.'));
     if(source?.excerpt){const extract=node('details','');extract.append(node('summary','Texto consultado'),node('pre',source.excerpt));evidence.append(extract);}
     if(source?.facts?.length){const ul=node('ul','');for(const fact of source.facts)ul.append(node('li',fact.context));evidence.append(node('strong','Fechas, importes y eventualidades detectados para revisar'),ul);}
     if(record){const compare=node('details','');compare.append(node('summary','Datos publicados → datos que vas a guardar'));for(const [key,field] of Object.entries(editor.fields))compare.append(node('p',window.adcSlideReview.labels[key]+': '+(record.claims[key]||'(vacío)')+' → '+field.value));for(const field of record.fields||[])if(!editor.fields[field.key])compare.append(node('p',field.label+': '+(field.value||'(sin dato)')));evidence.append(compare);}
    }
    sourceSelect.onchange=showEvidence;showEvidence();
    const confirmation=node('label',''),check=node('input','');check.type='checkbox';confirmation.append(check,document.createTextNode(' Revisé cada fecha, importe, destinatario y condición del slide en la fuente completa y en las novedades listadas.'));body.append(confirmation);
    const accept=node('button','Confirmar datos revisados'),discard=node('button','Descartar cambio y mantener advertencia');accept.type=discard.type='button';
    const result=node('p','');result.setAttribute('role','status');
    async function decision(value){
     try{
      if(!admin())throw Error('La sesión de administrador cambió.');
      const source=reviewReport?.sources?.[sourceSelect.value];
      if(!record||!window.adcSlideReview.fresh(reviewReport)||!source?.ok||!window.adcSlideReview.specific(sourceSelect.value))throw Error('Necesitás una fuente oficial específica consultada en un informe vigente.');
      if(value==='accepted'&&!check.checked)throw Error('Confirmá que revisaste los datos y las novedades.');
      if(value==='accepted'){editor.fields.source.value=sourceSelect.value;editor.original=false;}
      const candidate={...editor.item,...Object.fromEntries(Object.entries(editor.fields).map(([key,field])=>[key,field.value.trim()]))};
      pendingReviews[editor.id]={sourceHash:source.hash,claimsHash:await window.adcSlideReview.hash(window.adcInicioDay.verificationSnapshot(card,candidate)),alertsHash:record.alertsHash||await window.adcSlideReview.hash([]),at:new Date().toISOString(),decision:value};
      if(!admin()||!dialog.isConnected)return;
      saveSelection();result.textContent=value==='accepted'?'Revisión guardada como borrador. Publicá para compartirla. Si alguna consulta falló, el slide seguirá sin verificación completa.':'Decisión guardada; la advertencia se mantiene y los datos no se anuncian como verificados.';
     }catch(error){result.textContent=error.message;}
    }
    accept.onclick=()=>decision('accepted');discard.onclick=()=>decision('dismissed');body.append(accept,discard,result);
    if(reviewReport?.history?.length){const history=node('details','');history.append(node('summary','Historial reciente de esta ficha'));for(const entry of reviewReport.history.filter(entry=>entry.changes.some(change=>change.id===editor.id)).slice(-10)){const version=node('details',''),change=entry.changes.find(change=>change.id===editor.id);version.append(node('summary',entry.at+' · '+change.status),node('pre',JSON.stringify(change.claims,null,2)));history.append(version);}body.append(history);}
   };
   box.addEventListener('toggle',draw);editor.fields.source?.addEventListener('change',draw);panels.push(draw);return box;
  }
  function addEditor(item){
   const id=slideId(card,item),shown=edited(card,item),container=node('div','');container.className='adc-slide-editor';
   const row=node('label',''),check=node('input',''),copy=node('span','');row.className='adc-slide-option';check.type='checkbox';check.value=slideId(card,item);check.checked=selected(card,item);check.onchange=()=>{automaticChosen=false;};
   copy.append(node('strong',shown.headline||formatSpanishDate(item.start)),node('small',shown.typeLine||shown.label||''));row.append(check,copy);container.append(row);checks.push(check);
   const details=node('details',''),summary=node('summary','Editar información');details.className='adc-slide-edit-fields';details.append(summary);const fields={};
   const editableFields=[['headline',card==='pay'?'Fecha e importe visible':'Fecha o encabezado visible',200],['typeLine','Título / concepto',400],['detail','Información adicional',1000],['source','Enlace de la fuente (HTTPS)',2000],['sourceLabel','Texto del enlace',80]];
   if(card==='pay')editableFields.push(['calendarDate','Fecha en calendario (opcional)',10]);
   if(item.customEditorial)editableFields.push(['start','Fecha inicial',10],['end','Fin de vigencia',10],['scope','Alcance / destinatarios',160]);
   for(const [key,label,max] of editableFields){
    const wrap=node('label',label),field=node(key==='detail'?'textarea':'input','');field.dataset.slideField=key;field.maxLength=max;
    if(key!=='detail')field.type=['start','end','calendarDate'].includes(key)?'date':key==='source'?'url':'text';
    if(item.customEditorial&&['start','end','scope','source'].includes(key))field.required=true;
    field.value=shown[key]??(key==='headline'?formatSpanishDate(item.start):key==='sourceLabel'?(card==='holiday'?'Resolución / Calendario':'Fuente oficial'):'');
    wrap.append(field);details.append(wrap);fields[key]=field;
   }
   const original=node('button','Restaurar información original');original.type='button';
   const editor={id,item,fields,original:false};editors.push(editor);
   for(const field of Object.values(fields))field.addEventListener('input',()=>{editor.original=false;});
   original.onclick=()=>{editor.original=!item.customEditorial;for(const [key,field] of Object.entries(fields))field.value=item[key]??(key==='headline'?formatSpanishDate(item.start):key==='sourceLabel'?(card==='holiday'?'Resolución / Calendario':'Fuente oficial'):'');};
   details.append(node('small',item.customEditorial?'Novedad editorial: verificá la fecha, vigencia y destinatarios antes de publicar.':'Editás la información visible de esta tarjeta. El calendario y la fecha de vencimiento original del slide se conservan.'),original);container.append(details,reviewPanel(editor));list.append(container);
   return {container,check,details};
  }
  for(const item of items)addEditor(item);
  if(!items.length)list.append(node('p','No hay slides disponibles para este período y perfil.'));
  const status=node('p','Los cambios se guardan como borrador de Studio. Publicar incluye esta selección y los demás ajustes pendientes de Studio.');status.setAttribute('role','status');
  const proposal=node('form','');proposal.className='adc-slide-proposal';proposal.setAttribute('aria-label','Preparar una novedad');
  proposal.append(node('h3','Incorporar una novedad'));
  const candidatesLabel=node('label','Noticias oficiales detectadas'),candidates=node('select','');candidates.setAttribute('aria-label','Noticias oficiales detectadas');candidatesLabel.append(candidates);
  function drawCandidates(){const previous=candidates.value;candidates.replaceChildren(new Option('Seleccioná una noticia o ingresá su enlace',''));for(const row of reviewReport?.discovery?.[card]?.candidates||[])if(row.available&&window.adcSlideReview.specific(row.url))candidates.add(new Option(row.title,row.url));candidates.value=previous;}
  drawCandidates();panels.push(drawCandidates);
  const sourceLabel=node('label','Fuente oficial de la novedad'),source=node('input','');source.type='url';source.required=true;sourceLabel.append(source);
  const dateLabel=node('label','Fecha de la novedad'),date=node('input','');date.type='date';date.required=true;dateLabel.append(date);
  const amountLabel=node('label','Importe o monto (opcional)'),amount=node('input','');amount.type='text';amount.maxLength=80;amount.placeholder='Ej.: $100.000';amountLabel.append(amount);
  const conceptLabel=node('label','Concepto de la novedad'),concept=node('input','');concept.required=true;concept.maxLength=400;if(card==='pay')concept.placeholder='Ej.: Bonificación · Refrigerio mensual';conceptLabel.append(concept);
  const scopeLabel=node('label','Destinatarios / alcance de la novedad'),scope=node('input','');scope.required=true;scope.maxLength=160;if(card==='pay')scope.placeholder='Ej.: Docentes activos · Acreditación NBCH';scopeLabel.append(scope);
  candidates.onchange=()=>{
   if(!candidates.value)return;source.value=candidates.value;concept.value=candidates.selectedOptions[0].textContent.slice(0,400);
   if(card==='pay'&&!amount.value){
    const hit=(candidates.selectedOptions[0].textContent+' '+(reviewReport?.sources?.[candidates.value]?.facts?.map(f=>f.value).join(' ')||'')).match(/\$\s*[\d.,]+/);
    if(hit)amount.value=hit[0].replace(/\s+/g,'');
   }
  };
  const prepare=node('button','Preparar nuevo slide');prepare.type='submit';if(card==='pay')prepare.className='adc-slide-proposal-submit';
  const proposalStatus=node('p',card==='pay'?'La preparación no publica ni confirma cronogramas. Revisá fecha, importe, destinatarios y fuente oficial.':'La preparación no publica ni confirma requisitos. Revisá fechas, destinatarios y fuente.');proposalStatus.setAttribute('role','status');
  if(card==='pay')proposal.append(candidatesLabel,sourceLabel,dateLabel,amountLabel,conceptLabel,scopeLabel,prepare,proposalStatus);
  else proposal.append(candidatesLabel,sourceLabel,dateLabel,conceptLabel,scopeLabel,prepare,proposalStatus);
  proposal.onsubmit=event=>{
   event.preventDefault();if(!admin())return;
   if(!proposal.checkValidity()){proposal.reportValidity();return;}
   if(!window.adcSlideReview.specific(source.value)){proposalStatus.textContent='Ingresá el enlace específico de una noticia o documento oficial admitido.';source.focus();return;}
   const rawConcept=concept.value.trim(),rawScope=scope.value.trim(),rawAmount=card==='pay'?amount.value.trim():'';
   const payKind=/aguinaldo|\bsac\b/i.test(rawConcept)?'aguinaldo':/salario|haberes|sueldo/i.test(rawConcept)?'salario':'bonificacion';
   const id=card==='pay'
    ?slideId('pay',{id:source.value,start:date.value,typeLine:source.value+'|'+rawConcept+'|'+rawScope})
    :slideId('holiday',{id:source.value,kind:'asueto-institucional',start:date.value,end:date.value,label:source.value,typeLine:source.value,scope:rawScope});
   if(editors.some(editor=>editor.id===id)){proposalStatus.textContent='Esta noticia y fecha ya están preparadas. Revisá su editor en la lista.';return;}
   const headline=rawAmount?formatSpanishDate(date.value)+' · '+rawAmount:formatSpanishDate(date.value);
   const item=card==='pay'
    ?{editorialSlideId:id,customEditorial:true,confirmed:true,start:date.value,end:date.value,calendarDate:date.value,kind:payKind,label:rawConcept,headline,typeLine:rawConcept,detail:rawScope,source:source.value,sourceLabel:'Fuente oficial',scope:rawScope,flag:'chaco'}
    :{editorialSlideId:id,customEditorial:true,start:date.value,end:date.value,kind:'asueto-institucional',label:rawConcept,headline,typeLine:rawConcept,detail:'',source:source.value,sourceLabel:'Comunicado oficial',scope:rawScope,flag:'chaco'};
   const added=addEditor(item);added.check.checked=true;added.details.open=true;automaticChosen=false;added.container.scrollIntoView({block:'nearest'});proposalStatus.textContent='Novedad preparada. Revisá su información y guardá o publicá la selección cuando corresponda.';
  };
  const actions=node('div','');actions.className='adc-slides-actions';
  const cancel=node('button','Cerrar'),save=node('button','Guardar selección'),publish=node('button','Publicar selección'),auto=node('button','Mostrar todos automáticamente');
  for(const b of [cancel,save,publish,auto])b.type='button';publish.className='adc-slides-primary';
  const close=()=>{dialog.close();dialog.remove();slidesDialog=null;if(trigger.isConnected&&!trigger.hidden)trigger.focus();};
  cancel.onclick=close;closeTop.onclick=close;dialog.addEventListener('cancel',event=>{event.preventDefault();close();});
  function saveSelection(automatic=automaticChosen){
   if(!admin())throw Error('La sesión de administrador cambió.');
   const available=new Set(checks.map(check=>check.value)),previous=slideSelections[card]||[];
   const selection=automatic?null:[...new Set([...previous.filter(id=>!available.has(id)),...checks.filter(check=>check.checked).map(check=>check.value)])];
   const edits=window.adcInicioDay.getSlideEdits(card);
   for(const editor of editors){
    const patch={};
    for(const [key,field] of Object.entries(editor.fields)){
     const value=field.value.trim(),base=editor.item[key]??(key==='headline'?formatSpanishDate(editor.item.start):key==='sourceLabel'?(card==='holiday'?'Resolución / Calendario':'Fuente oficial'):'');
     if(!editor.original&&(editor.item.customEditorial||value!==base))patch[key]=value;
     if(editor.item.customEditorial&&!field.checkValidity()){field.reportValidity();field.focus();throw Error('Completá la fecha, vigencia, fuente y alcance de la novedad.');}
     if(key==='source'&&value&&!field.checkValidity()){field.reportValidity();field.focus();throw Error('Revisá el enlace de la fuente.');}
    }
    if(Object.keys(patch).length)edits[editor.id]=patch;else delete edits[editor.id];
   }
   window.adcProjectLayout.saveHomeSlides(card,selection,edits,pendingReviews);
   status.textContent='Selección guardada en este navegador. Falta publicar para que la vean los docentes.';
  }
  save.onclick=()=>{try{saveSelection();}catch(error){status.textContent=error.message;}};
  publish.onclick=()=>{try{saveSelection();close();window.adcProjectLayout.publishHomeSlides();}catch(error){status.textContent=error.message;}};
  auto.onclick=()=>{try{saveSelection(true);automaticChosen=true;for(const check of checks)check.checked=true;status.textContent='Modo automático guardado como borrador: se mostrarán todos los slides disponibles, incluidos los nuevos. Falta publicar.';}catch(error){status.textContent=error.message;}};
  const updatePanels=()=>panels.forEach(draw=>draw());window.addEventListener('adc:slide-review',updatePanels);dialog.addEventListener('close',()=>window.removeEventListener('adc:slide-review',updatePanels));
  actions.append(cancel,auto,save,publish);dialog.append(headBar,intro,proposal,list,status,actions);document.body.append(dialog);dialog.showModal();dialog.scrollTop=0;closeTop.focus({preventScroll:true});
 }
 const adminControls=[];
 for(const card of ['holiday','pay']){
  const title=home.querySelector('[data-day-'+card+'-title]'),control=node('button','☑ Slides');control.type='button';control.className='adc-slides-toggle';control.dataset.adcStudioUi='';control.dataset.slidesAdmin=card;control.hidden=true;control.setAttribute('aria-label',card==='pay'?'Elegir slides de Próximo cobro':'Elegir slides de Próximo feriado');control.setAttribute('aria-haspopup','dialog');control.onclick=()=>openSlides(card,control);title.after(control);adminControls.push(control);
 }
 function syncAdminControls(){for(const control of adminControls){control.hidden=!admin();const count=reviewReport?.records?.filter(row=>row.card===control.dataset.slidesAdmin&&['changed','unavailable'].includes(row.status)).length||0;control.textContent='☑ Slides'+(count?' · '+count+' avisos':'');}if(!admin()&&slidesDialog){slidesDialog.close();slidesDialog.remove();slidesDialog=null;}}
 window.addEventListener('adc:slide-review',syncAdminControls);
 window.addEventListener('adc:editor-admin',syncAdminControls);window.addEventListener('adc:account-locked',()=>{slidesLocked=true;for(const control of adminControls)control.hidden=true;slidesDialog?.close();slidesDialog?.remove();slidesDialog=null;});
 window.addEventListener('adc:home-slides',()=>{rotations.pay.stop();rotations.holiday.stop();refresh();});syncAdminControls();
 document.addEventListener('input',()=>queueMicrotask(()=>{guide.refresh();}));
 window.adcNavigation?.onNavigate(view=>{if(view==='inicio')refresh();else{guide.cancel();if(payDialog.open)payDialog.close();}refreshRotations();});
 document.addEventListener('change',event=>{if(event.target.closest('#profile,#adcCalendar'))queueMicrotask(refresh);});
 window.addEventListener('adc:account-locked',()=>{if(payDialog.open)payDialog.close();pendingField=null;});
 document.addEventListener('visibilitychange',refreshRotations);
 window.addEventListener('adc:account-locked',()=>{rotations.pay.stop();rotations.holiday.stop();});
 setInterval(loadReview,300000);loadReview();
 window.addEventListener('adc:user-storage',refresh);window.addEventListener('adc:account-locked',()=>{current=[];milestones=[];holidayIndex=0;payments=upcomingPayments(new Date());payIndex=0;window.adcInicioDay.current=[];window.adcInicioDay.milestones=[];window.adcInicioDay.payments=payments;home.querySelector('[data-day-next]').replaceChildren(node('p','Ingresá a tu cuenta para ver tus clases.'));home.querySelector('[data-day-holiday]').replaceChildren();if(navHost)navHost.hidden=true;renderPay();guide.cancel();});document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh();});setInterval(()=>{if(!home.classList.contains('hide'))refresh();},60000);refresh();
},{once:true});
})();
