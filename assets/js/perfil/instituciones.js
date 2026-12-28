function turnoNormalizado(value){const v=norm(value).trim();return ({manana:'Mañana',matutino:'Mañana',tarde:'Tarde',vespertino:'Vespertino',noche:'Noche',nocturno:'Noche',otro:'Otro'})[v]||'';}
function adcSchoolDefaults(name){
 const key=norm(name).replace(/[."'“”‘’]/g,'').replace(/\s+/g,' ').trim();
 return /^(?:(?:ies|instituto de educacion superior) )?san fernando rey$/.test(key)
  ? {level:'Superior',office:'1438'} : null;
}
function addInst(d={}){const nuevoId=nextId;perfilInstitucionesAbiertas.add(nuevoId);inst.push({id:nextId++,name:d.name||'',...Object.fromEntries(['cue','direccion','telefono','correo','localidad','contactoFuente','contactoFecha','contactoNombre','contactoVerificar'].map(key=>[key,String(d[key]||'')])),office:d.office||'',level:d.level??'Secundario',...adcSchoolDefaults(d.name),entries:(d.entries||[]).map(e=>({...e,turno:turnoNormalizado(e.turno)||'Otro',schedule:Array.isArray(e.schedule)?e.schedule:[0,0,0,0,0,0,0],djUid:e.djUid||djUid(),djIntervals:Array.isArray(e.djIntervals)?e.djIntervals:[],djPeriods:Array.isArray(e.djPeriods)?e.djPeriods:[]}))});render()}
async function delInst(id){
 const root=inst,institution=inst.find(x=>x.id===id);if(!institution)return;
 const accepted=await window.adcDialogs.confirm('Se eliminarán esta institución y todas sus asignaturas, cargos y horarios. Podés recuperarlos con «Deshacer» durante 20 segundos.',{title:'¿Eliminar institución?',acceptLabel:'Eliminar institución',danger:true});
 if(!accepted||root!==inst)return;
 const n=inst.indexOf(institution);if(n<0)return;
 adcProfileUndo.remove(inst,n,'Institución eliminada',()=>$('instituciones'),()=>inst,render);
 window.adcProfileDraft?.save();
}
function addEntry(id){let i=inst.find(x=>x.id===id);let turnoPrevio=i.entries.length?turnoNormalizado(i.entries[i.entries.length-1].turno):'';const nuevoUid=djUid();perfilInstitucionesAbiertas.add(id);perfilCargosAbiertos.add(nuevoUid);perfilHorariosAbiertos.add(nuevoUid);i.entries.push({type:'asignatura',career:'',course:'',subject:'',cargoName:'',cargoCode:'',revista:'Interino',turno:turnoPrevio||'Otro',schedule:[0,0,0,0,0,0,0],djUid:nuevoUid,djIntervals:[],djPeriods:[]});render()}
function delEntry(id,n){const i=inst.find(x=>x.id===id);if(i)adcProfileUndo.remove(i.entries,n,'Asignatura / cargo eliminado',()=>$('entries-'+id),()=>inst.includes(i)?i.entries:null,render)}
function updI(id,key,v){let i=inst.find(x=>x.id===id);i[key]=v;if(key==='name')updateSelect();if(key==='level')render()}
function updE(id,n,key,v){let e=inst.find(x=>x.id===id)?.entries?.[n];if(!e)return;e[key]=key==='turno'?(turnoNormalizado(v)||'Otro'):v;if(key==='type'){perfilHorariosAbiertos.add(e.djUid);render();}}
function adcCourseSuffix(part,value){
 if(!/^\d+$/.test(value))return '';
 if(part==='year')return '°';
 return ({1:'ra',2:'da',3:'ra',4:'ta',5:'ta',6:'ta',7:'ma',8:'va',9:'na',10:'ma'})[Number(value)]||'ª';
}
function adcCourseInput(i,n,entry,part,label){
 const raw=(entry.adcCourseParts||splitCourse(entry.course))[part];
 const value=raw.replace(/^(\d+)(?:[ºª°]|\.?(?:ro|ra|er|da|ta|ma|va|na))$/i,'$1');
 const suffix=adcCourseSuffix(part,value);
 return `<label>${label}<span class="adc-course-number"><input data-course-part="${part}" data-e="${i.id}" data-n="${n}" value="${esc(value)}" inputmode="numeric" pattern="[0-9]*" placeholder="Solo número"><span class="adc-course-suffix" aria-hidden="true"><span>${esc(value)}</span><b>${suffix}</b></span></span></label>`;
}
function updCoursePart(id,n,part,value){
 const entry=inst.find(x=>x.id===id).entries[n];
 const course={...(entry.adcCourseParts||splitCourse(entry.course)),[part]:value.replace(/[^0-9]/g,'')};
 entry.adcCourseParts=course;
 entry.course=[course.year,course.division].filter(Boolean).join(' ');
}
function adcCourseInputChanged(input){
 const digits=input.value.replace(/[^0-9]/g,'');
 if(input.value!==digits)input.value=digits;
 const mirror=input.nextElementSibling;
 mirror.firstElementChild.textContent=digits;
 mirror.lastElementChild.textContent=adcCourseSuffix(input.dataset.coursePart,digits);
 updCoursePart(Number(input.dataset.e),Number(input.dataset.n),input.dataset.coursePart,digits);
}

function updD(id,n,d,v,input){
 const e=inst.find(x=>x.id===id).entries[n],quantity=adcProfileQuantity(v);
 // Se conserva lo pendiente/incorrecto como tal para permitir corregirlo.
 e.schedule[d]=quantity===null?String(v):quantity;
 const message=quantity===null?(String(v).trim()===''?'Completá la cantidad cuando termines de editar.':`Ingresá una cantidad válida de ${e.type==='cargo'?'días de prestación':'horas cátedra'} utilizando números enteros no negativos.`):'';
 if(input){
  input.setCustomValidity(message);input.setAttribute('aria-invalid',String(!!message));
  let notice=input.parentElement.querySelector('[data-quantity-error]');
  if(!notice){notice=document.createElement('span');notice.dataset.quantityError='';notice.className='small';notice.setAttribute('role','status');input.after(notice);}
  notice.textContent=message;
 }
 const el=$('total-'+id+'-'+n);
 if(el)el.textContent=adcProfileScheduleValid(e.schedule)?e.schedule.slice(0,5).reduce((a,b)=>a+Number(b),0)+(e.type==='cargo'?' días/indicadores por semana':' horas cátedra por semana'):'Cantidad pendiente de revisión';
 profileRefreshWarnings(e.djUid);
}
function codigoHorasNivel(level){const n=String(level||'').trim().toLowerCase();if(n==='secundario')return '111';if(n==='superior'||n==='terciario')return '166';return '';}

const perfilInstitucionesAbiertas=new Set();
const perfilCargosAbiertos=new Set();
const perfilHorariosAbiertos=new Set();
let perfilSeccionesInicializadas=false;
function perfilToggleInstitucion(id){
 const el=document.querySelector('[data-inst-panel="'+id+'"]');
 if(!el)return;
 const open=el.hidden;
 el.hidden=!open;
 const btn=document.querySelector('[data-inst-toggle="'+id+'"]');
 if(btn){btn.setAttribute('aria-expanded',String(open));btn.querySelector('[data-chevron]').textContent=open?'⌃':'⌄';}
 if(open)perfilInstitucionesAbiertas.add(id);else perfilInstitucionesAbiertas.delete(id);
}
function perfilToggleCargo(uid){
 const el=[...document.querySelectorAll('[data-cargo-panel]')].find(x=>x.dataset.cargoPanel===uid);
 if(!el)return;
 const open=el.hidden;el.hidden=!open;
 const btn=[...document.querySelectorAll('[data-cargo-toggle]')].find(x=>x.dataset.cargoToggle===uid);
 if(btn){btn.setAttribute('aria-expanded',String(open));btn.querySelector('[data-chevron]').textContent=open?'⌃':'⌄';}
 if(open)perfilCargosAbiertos.add(uid);else perfilCargosAbiertos.delete(uid);
}
function perfilActualizarResumenes(){
 for(const i of inst){
  const ib=document.querySelector('[data-inst-toggle="'+i.id+'"] .perfil-toggle-label');
  if(ib)ib.textContent=(i.name||'Institución')+' · '+i.entries.length+' cargo(s)';
  for(const e of i.entries){
   const cb=[...document.querySelectorAll('[data-cargo-toggle]')].find(n=>n.dataset.cargoToggle===e.djUid);
   if(!cb)continue;
   const label=cb.querySelector('.perfil-toggle-label');
   if(label)label.textContent=(e.type==='cargo'?(e.cargoName||'Cargo'):(e.subject||'Asignatura')+' · '+(djCourseOrdinal(e.course)||e.course||'Año/división sin indicar'))+' · '+adcProfileScheduleTotal(e.schedule,5)+' h';
  }
 }
}
// Update summaries after the original profile input handlers have processed edits.
document.addEventListener('input',event=>{
 if(event.target.closest('#instituciones'))queueMicrotask(perfilActualizarResumenes);
});
document.addEventListener('change',event=>{
 if(event.target.closest('#instituciones'))queueMicrotask(perfilActualizarResumenes);
});
function perfilToggleHorarios(uid){
 const panel=[...document.querySelectorAll('[data-horarios-panel]')].find(x=>x.dataset.horariosPanel===uid);
 const btn=[...document.querySelectorAll('[data-horarios-toggle]')].find(x=>x.dataset.horariosToggle===uid);
 if(!panel||!btn)return;
 const abierto=panel.hidden;
 panel.hidden=!abierto;
 btn.setAttribute('aria-expanded',String(abierto));
 btn.querySelector('[data-chevron]').textContent=abierto?'⌃':'⌄';
 if(abierto)perfilHorariosAbiertos.add(uid);else perfilHorariosAbiertos.delete(uid);
}
function perfilPrepararAcordeones(){
 const root=$('instituciones');if(!root)return;
 for(const div of [...root.children]){
  const heading=div.querySelector(':scope > h3');if(!heading)continue;
  const id=Number(div.querySelector('[data-i]')?.dataset.i);
  const i=inst.find(x=>x.id===id);if(!i)continue;
  const btn=document.createElement('button');
  btn.type='button';btn.className='alt perfil-toggle';btn.dataset.instToggle=String(id);
  btn.setAttribute('aria-expanded',String(perfilInstitucionesAbiertas.has(id)));
  btn.innerHTML='<span class="perfil-toggle-label"></span><span data-chevron>'+(perfilInstitucionesAbiertas.has(id)?'⌃':'⌄')+'</span>';
  btn.querySelector('.perfil-toggle-label').textContent=(i.name||heading.textContent)+' · '+i.entries.length+' cargo(s)';
  heading.replaceWith(btn);
  const panel=document.createElement('div');panel.dataset.instPanel=String(id);
  while(btn.nextSibling)panel.append(btn.nextSibling);
  div.append(panel);panel.hidden=!perfilInstitucionesAbiertas.has(id);
  const box=panel.querySelector('[id^="entries-"]');if(!box)continue;
  const cards=[...box.children].filter(n=>n.classList.contains('inst'));
  for(let n=0;n<cards.length;n++){
   const card=cards[n], e=i.entries[n];if(!e)continue;
   const uid=e.djUid;
   const title=card.querySelector(':scope > strong');if(!title)continue;
   const cb=document.createElement('button');cb.type='button';cb.className='alt perfil-toggle perfil-cargo-toggle';
   cb.dataset.cargoToggle=uid;
   cb.setAttribute('aria-expanded',String(perfilCargosAbiertos.has(uid)));
   cb.innerHTML='<span class="perfil-toggle-label"></span><span data-chevron>'+(perfilCargosAbiertos.has(uid)?'⌃':'⌄')+'</span>';
   cb.querySelector('.perfil-toggle-label').textContent=(e.type==='cargo'?(e.cargoName||'Cargo'):(e.subject||'Asignatura')+' · '+(e.course||'Año/división sin indicar'))+' · '+adcProfileScheduleTotal(e.schedule,5)+' h';
   title.replaceWith(cb);
   const body=document.createElement('div');body.dataset.cargoPanel=uid;
   while(cb.nextSibling)body.append(cb.nextSibling);
   card.append(body);body.hidden=!perfilCargosAbiertos.has(uid);
   // Tercer nivel: solo el bloque de intervalos, sin ocultar los datos editables del cargo.
   const extra=body.querySelector('[data-dj-extra]');
   if(extra){
     const horariosBtn=document.createElement('button');
     horariosBtn.type='button';horariosBtn.className='alt perfil-toggle perfil-horarios-toggle';
     horariosBtn.dataset.horariosToggle=uid;
     horariosBtn.setAttribute('aria-expanded',String(perfilHorariosAbiertos.has(uid)));
     horariosBtn.innerHTML='<span class="perfil-toggle-label">◷ Horarios de prestación (DJ-01)</span><span data-chevron>'+(perfilHorariosAbiertos.has(uid)?'⌃':'⌄')+'</span>';
     const horariosPanel=document.createElement('div');horariosPanel.dataset.horariosPanel=uid;
     extra.before(horariosBtn);extra.replaceWith(horariosPanel);horariosPanel.append(extra);
     horariosPanel.hidden=!perfilHorariosAbiertos.has(uid);
     horariosBtn.addEventListener('click',()=>perfilToggleHorarios(uid));
   }
   cb.addEventListener('click',()=>perfilToggleCargo(uid));
  }
  btn.addEventListener('click',()=>perfilToggleInstitucion(id));
 }
}
function render(){let root=$('instituciones');root.innerHTML='';inst.forEach((i,k)=>{let div=document.createElement('div');div.className='inst';div.innerHTML=`<h3>Institución ${k+1}</h3><div class="fields"><label>Nombre / número de institución<input data-i="${i.id}" data-k="name" value="${esc(i.name)}" placeholder="Ej.: EES Nº 83" list="adcKnownSchools"></label><label>Código de oficina (declarado por docente)<input data-i="${i.id}" data-k="office" value="${esc(i.office)}" placeholder="A verificar" ${adcSchoolDefaults(i.name)?'readonly':''}></label><label>Nivel / modalidad<select data-i="${i.id}" data-k="level" ${adcSchoolDefaults(i.name)?'disabled':''}><option value="">Elegí el nivel</option>${['Secundario','Superior','Primario','Otro'].map(x=>`<option ${x===i.level?'selected':''}>${x}</option>`).join('')}</select></label><label>Código de anexo<input disabled placeholder="Reservado para secretaría"></label></div><h3 style="margin-top:18px">Asignaturas y/o Cargos</h3><div id="entries-${i.id}"></div><div class="toolbar"><button class="alt" onclick="addEntry(${i.id})">+ Agregar asignatura/cargo</button><button class="danger" onclick="delInst(${i.id})">Eliminar institución</button></div>`;root.append(div);let box=div.querySelector('#entries-'+i.id);const esSuperiorTerciario=/superior|terciari/.test(norm(i.level).trim());i.entries.forEach((e,n)=>{let code=codigoHorasNivel(i.level);let el=document.createElement('div');el.className='inst';el.style.background='white';const revista=`<label>Situación de revista<input list="adcRevistaOptions" data-revista-i="${i.id}" data-revista-n="${n}" value="${esc(e.revista)}" placeholder="Escribí titular, ascenso o traslado"></label>`;const carrera=esSuperiorTerciario?`<label>Carrera<input data-e="${i.id}" data-n="${n}" data-k="career" value="${esc(e.career||'')}" placeholder="${e.type==='cargo'?'Solo para asignaturas':'Ej.: Profesorado en Historia'}" ${e.type==='cargo'?'disabled':''}></label>`:'';el.innerHTML=`<strong>Asignatura / cargo ${n+1}</strong><div class="fields${e.type==='asignatura'?' adc-subject-fields':''}"><label>Tipo de prestación<select data-e="${i.id}" data-n="${n}" data-k="type"><option value="asignatura" ${e.type==='asignatura'?'selected':''}>Asignatura · horas cátedra</option><option value="cargo" ${e.type==='cargo'?'selected':''}>Cargo (ej.: bedel)</option></select></label>${e.type==='asignatura'?`${revista}<label>Código de Cargo/Hs. (automático)<input readonly value="${code}" placeholder="Sin código automático para este nivel"></label>${carrera}<label>Asignatura<input data-e="${i.id}" data-n="${n}" data-k="subject" value="${esc(e.subject)}" placeholder="Ej.: Inglés / Fonética IV"></label>${adcCourseInput(i,n,e,'year','Año')}${adcCourseInput(i,n,e,'division','División / sección')}`:`${window.adcCargoSelector?window.adcCargoSelector.render(i,n,e):''}<label>Nombre del cargo<input data-e="${i.id}" data-n="${n}" data-k="cargoName" value="${esc(e.cargoName)}" placeholder="${window.adcCargoSelector?'Elegilo en Cargo o escribilo':'Ej.: Bedel'}"></label><label>Código de Cargo/Hs. (automático)<input readonly value="${code}" placeholder="Sin código automático para este nivel"></label>${carrera}`}${e.type==='asignatura'?'':revista}<label>Turno<select data-e="${i.id}" data-n="${n}" data-k="turno">${['Mañana','Tarde','Noche','Vespertino','Otro'].map(x=>`<option ${x===e.turno?'selected':''}>${x}</option>`).join('')}</select></label></div><div class="small" style="margin-top:12px">${e.type==='cargo'?'Días de prestación (1 = trabaja ese día; no se computan horas cátedra de cargos)':'Cantidad de horas cátedra por día (secundario: 40 minutos por hora)'}</div><div class="daygrid">${days.map((d,j)=>`<label>${d}<input type="number" min="0" step="1" inputmode="numeric" value="${esc(e.schedule[j]??'')}" oninput="updD(${i.id},${n},${j},this.value,this)" onchange="updD(${i.id},${n},${j},this.value,this)"></label>`).join('')}</div><div class="mini" id="total-${i.id}-${n}">${adcProfileScheduleTotal(e.schedule,5)} ${e.type==='cargo'?'días/indicadores por semana':'horas cátedra por semana'}</div><button class="danger" onclick="delEntry(${i.id},${n})">Quitar asignatura/cargo</button>`;box.append(el)})});root.querySelectorAll('[data-revista-i]').forEach(input=>input.addEventListener('change',()=>adcRevistaPick(input,Number(input.dataset.revistaI),Number(input.dataset.revistaN))));
root.querySelectorAll('[data-i]').forEach(x=>{
 if(x.dataset.k==='name'){
  x.addEventListener('change',()=>{
   const school=inst.find(i=>i.id===Number(x.dataset.i));
   const previous=adcSchoolDefaults(school.name), next=adcSchoolDefaults(x.value);
   school.name=x.value;
   if(next)Object.assign(school,next);
   else if(previous)Object.assign(school,{level:'',office:''});
   if(next||previous)render();else updateSelect();
  });
 }else x.addEventListener('input',()=>updI(Number(x.dataset.i),x.dataset.k,x.value));
});root.querySelectorAll('[data-course-part]').forEach(x=>x.addEventListener('input',()=>adcCourseInputChanged(x)));root.querySelectorAll('[data-e]:not([data-course-part])').forEach(x=>x.addEventListener('change',()=>updE(Number(x.dataset.e),Number(x.dataset.n),x.dataset.k,x.value)));root.querySelectorAll('[data-e]:not([data-course-part])').forEach(x=>x.addEventListener('input',()=>{if(x.tagName==='INPUT')updE(Number(x.dataset.e),Number(x.dataset.n),x.dataset.k,x.value)}));window.adcCargoSelector?.bind(root);updateSelect();djProfileExtras();perfilPrepararAcordeones();if(typeof adcSchoolContactsRender==='function')adcSchoolContactsRender();adcProfileUndo.mount()}
function updateSelect(){let s=$('escuelaSelect'),old=s.value;s.innerHTML='<option value="">Elegí una institución</option>'+inst.map(i=>`<option value="${i.id}">${esc(i.name||'Institución sin nombre')}</option>`).join('');if(inst.some(i=>String(i.id)===old))s.value=old}

// Antigüedad cronológica: meses completos desde la primera designación.

// Recuperaciones efímeras, sin nuevas claves ni copias completas del perfil.
const adcProfileUndo=(()=>{
 const pending=new Set(),orders=new WeakMap();
 function order(list){let slots=orders.get(list);if(!slots){slots=[...list];orders.set(list,slots);}for(const v of list)if(!slots.includes(v))slots.push(v);return slots;}
 function clear(item){clearTimeout(item.timer);item.node?.remove();pending.delete(item);if(!item.list.includes(item.value)){const slots=orders.get(item.list),at=slots?.indexOf(item.value);if(at>=0)slots.splice(at,1);}}
 function valid(item){return item.root===inst&&item.scope===(window.adcUserStorage?.scope?.()??null)&&item.current()===item.list&&!document.documentElement.classList.contains('adc-auth-pending');}
 function position(item){const slots=order(item.list),rank=slots.indexOf(item.value);return item.list.filter(v=>slots.indexOf(v)<rank).length;}
 function arm(item){clearTimeout(item.timer);if(!item.hover&&!item.focus){item.started=Date.now();item.timer=setTimeout(()=>clear(item),item.remaining);}}
 function pause(item,key,on){if(!item.hover&&!item.focus)item.remaining=Math.max(0,item.remaining-(Date.now()-item.started));item[key]=on;arm(item);}
 function mount(){for(const item of pending){
  if(!valid(item)){clear(item);continue;}const host=item.host();if(!host||item.node?.isConnected)continue;
  if(!item.hover&&!item.focus&&item.node)item.remaining=Math.max(0,item.remaining-(Date.now()-item.started));
  const node=document.createElement('div');item.node=node;node.className='adc-profile-undo';
  const label=document.createElement('span');label.setAttribute('role','status');label.textContent=item.message+'.';
  const undo=document.createElement('button');undo.type='button';undo.className='alt';undo.textContent='Deshacer';undo.setAttribute('aria-label','Deshacer: '+item.message.toLowerCase());
  const close=document.createElement('button');close.type='button';close.className='alt adc-profile-undo-close';close.textContent='×';close.setAttribute('aria-label','Cerrar aviso: '+item.message.toLowerCase());
  undo.onclick=()=>{if(!valid(item)){clear(item);return;}const at=position(item);item.list.splice(at,0,item.value);
   try{(globalThis.adcUserStorage||localStorage).setItem('adc_v08',JSON.stringify(data()));}catch(error){item.list.splice(at,1);label.textContent='No se pudo guardar. Intentá deshacer nuevamente.';return;}
   clear(item);item.refresh();item.host()?.querySelector('input,select,button')?.focus();
  };
  close.onclick=()=>clear(item);node.append(label,undo,close);
  node.onmouseenter=()=>pause(item,'hover',true);node.onmouseleave=()=>pause(item,'hover',false);
  node.addEventListener('focusin',()=>pause(item,'focus',true));node.addEventListener('focusout',e=>{if(!node.contains(e.relatedTarget))pause(item,'focus',false);});
  const children=[...host.children].filter(n=>host.matches('[data-profile-schedule]')?n.classList.contains('dj-hours'):n.classList.contains('inst'));
  host.insertBefore(node,children[position(item)]||host.querySelector('[data-pday-recommend]')||null);
  item.hover=false;item.focus=false;arm(item);
 }}
 function remove(list,index,message,host,current,refresh){if(!list[index])return;order(list);const value=list[index];list.splice(index,1);
  const item={list,value,message,host,current,refresh,root:inst,scope:window.adcUserStorage?.scope?.()??null,remaining:20000,started:Date.now()};
  pending.add(item);refresh();mount();
 }
 window.addEventListener('adc:account-locked',()=>{for(const item of pending)clear(item);});
 window.addEventListener('adc:user-storage',e=>{if(['bound','locked'].includes(e.detail?.type))for(const item of pending)clear(item);});
 return {remove,mount};
})();
