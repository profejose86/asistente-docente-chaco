// Navegación de presentación: delega aperturas, borradores y guardas en los módulos existentes.
(()=>{
 document.addEventListener('DOMContentLoaded',()=>{
  const root=document.getElementById('adcTramites2'),trigger=document.getElementById('adcTabTramites2'),tabs=window.adcMT2Tabs,nav=window.adcNavigation;
  if(!root||!trigger||!tabs||!nav)return;
  // Subsolapas persistentes; la navegación y sus guardas siguen siendo compartidas.
  root.querySelector('.mt2-view-tabs').hidden=true;
  const sections={new:'Trámite Nuevo',guided:'Trámites comenzados',catalog:'Catálogo de Formularios',drafts:'Mis Borradores'};
  const subtitles={guided:'Seguí gestionando el trámite que ya empezaste'};
  const node=(tag,text)=>{const el=document.createElement(tag);if(text!==undefined)el.textContent=text;return el;};
  const svg=path=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
  const icons={new:svg('<path d="M14 3H6v18h12V7zM14 3v4h4M9 14h6m-3-3v6"/>'),catalog:svg('<path d="M8 3h9l4 4v13H8zM17 3v4h4M4 7H2v15h14"/>'),drafts:svg('<path d="M3 6h7l2 3h9v11H3z"/>')};
  const chevron=svg('<path d="m9 5 7 7-7 7"/>');
  const menu=node('nav');menu.id='adcTramitesNavMenu';menu.className='adc-tramites-menu';menu.hidden=true;menu.setAttribute('aria-label','Mis trámites');
  const options=[];
  for(const [id,label] of Object.entries(sections)){
   const option=node('button');option.type='button';option.dataset.adcTramitesSection=id;option.innerHTML=icons[id]||icons.new;
   if(subtitles[id]){
    const copy=node('span');copy.className='adc-tramites-tab-copy';
    copy.append(node('span',label));
    const sub=node('small',subtitles[id]);sub.className='adc-tramites-tab-sub';
    copy.append(sub);option.append(copy);
   }else option.append(node('span',label));
   option.onclick=()=>{if(!navigate(id))option.focus()};menu.append(option);options.push(option);
  }
  const wrap=document.querySelector('body > .wrap');
  trigger.removeAttribute('aria-haspopup');trigger.removeAttribute('aria-expanded');trigger.setAttribute('aria-controls',menu.id);
  let context={origin:root.dataset.mt2View||'new',category:null,reason:null,form:null,draft:null},queued=false,signature='',hadDocument=false;
  const breadcrumb=node('nav');breadcrumb.className='adc-tramites-breadcrumbs';breadcrumb.setAttribute('aria-label','Ubicación en Mis trámites');wrap.prepend(menu,breadcrumb);
  const stepExit=node('button','Guardar y Volver a Mis Trámites Comenzados');stepExit.type='button';stepExit.id='adcStepSaveExit';stepExit.hidden=true;breadcrumb.after(stepExit);
  const visibleStepPanel=()=>[...document.querySelectorAll('[data-tra01-panel]')].find(panel=>panel.getClientRects().length&&!panel.closest('[hidden]'));
  stepExit.onclick=async()=>{
   stepExit.disabled=true;
   try{if(await window.adcSchoolObligation?.savePending?.()===false||await window.adcDueloNote?.savePending?.()===false)return;
    const panel=visibleStepPanel(),action=panel?.querySelector('[data-tra01-save-exit]');
    if(action){action.click();const status=panel.querySelector('[data-tra01-exit-status]');if(status?.textContent){status.scrollIntoView({block:'center'});status.tabIndex=-1;status.focus();}}
   }finally{stepExit.disabled=false;}
  };
  const modalBreadcrumb=node('nav');modalBreadcrumb.className=breadcrumb.className;modalBreadcrumb.setAttribute('aria-label','Ubicación del asistente de trámites');
  trigger.addEventListener('click',()=>{
   if(window.adcTra01Panel?.hasOpenSession?.()){navigate('guided',{openAssistant:true});return;}
   navigate(context.origin,{openAssistant:false});
  });
  trigger.addEventListener('keydown',event=>{if(event.key==='ArrowDown'){event.preventDefault();if(navigate(context.origin,{openAssistant:false}))options.find(option=>option.dataset.adcTramitesSection===context.origin)?.focus();}});
  menu.addEventListener('keydown',event=>{
   if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
   event.preventDefault();const index=options.indexOf(document.activeElement);
   const next=event.key==='Home'?0:event.key==='End'?options.length-1:(index+(event.key==='ArrowRight'?1:-1)+options.length)%options.length;
   options[next].focus();
  });
  function navigate(section,{category=null,openAssistant=true}={}){
   if(!sections[section])return false;
   // El adaptador de la gestión aplica sus guardas y restaura el documento.
   // Navegar primero al catálogo cambiaría el último paso de Largo tratamiento.
   if(section==='guided'&&openAssistant&&window.adcTra01Panel?.hasOpenSession?.()){
    context={origin:'guided',category:null,reason:null,form:null,draft:null};schedule();
    Promise.resolve(window.adcTra01Panel.resumeOpenSession()).then(ok=>{if(ok===false)throw Error('No se pudo recuperar la gestión.');}).catch(error=>{tabs.select('guided');const status=root.querySelector('.mt2-guided-status');if(status)status.textContent=error.message;});
    return true;
   }
   // Las guardas deciden antes de cerrar visores o cambiar la sección.
   if(nav.go('tramites2')===false)return false;
   if(document.body.dataset.adcMt2Dl01Ready){const back=document.querySelector('.adc-mt2-document-back:not([hidden])');back?.click();}
   if(section==='catalog'&&window.adcMotor01Maestro?.getDiagnostics?.()?.activeId)window.adcMotor01Maestro.close();
   const dialog=root.querySelector('dialog.mt2-dialog');if(dialog?.open)dialog.close();
   tabs.select(section);tabs.category?.(category);
   context={origin:section,category,reason:null,form:null,draft:null};schedule();
   if(section==='guided'&&openAssistant&&!tabs.hasGestiones?.())tabs.guided(options.find(option=>option.dataset.adcTramitesSection==='guided'));
   else document.getElementById('adcTramites2Title')?.focus({preventScroll:true});return true;
  }
  function formRecord(){
   const id=document.body.dataset.adcMt2Document||window.adcMotor01Maestro?.getDiagnostics?.()?.activeId||context.form;
   const records=window.adcMT2Documents.records(),view=nav.current();
   return records.find(record=>record.id===id)||window.adcMotor01Registry?.byId?.(id)||records.find(record=>record.view===view&&view!=='tramites2')||(view==='official'?records.find(record=>record.id===document.getElementById('adcOfficialForm')?.dataset.adcFormId):null);
  }
  function entries(){
   const section=context.origin,reason=document.body.dataset.adcMt2Reason||context.reason;
   const record=formRecord(),reasonData=tramites.find(item=>item[0]===reason);
   const list=[{key:'root',label:'Mis trámites',action:()=>navigate('new')},{key:section,label:sections[section],action:()=>navigate(section)}];
   if(['new','guided'].includes(section)&&(reasonData||context.category)){const category=reasonData?.[1]||context.category;list.push({key:'category:'+category,label:category,action:()=>navigate(section,{category})});}
   if(reasonData&&section!=='drafts')list.push({key:'reason:'+reasonData[0],label:reasonData[0]==='Enfermedad de largo tratamiento'?'Enfermedad por largo tratamiento':reasonData[3],action:()=>{if(reasonData[0]==='Enfermedad de largo tratamiento'&&window.adcLongTreatment?.showChooser){window.adcLongTreatment.showChooser();return;}if(!navigate(section,{category:reasonData[1]}))return;const dialog=root.querySelector('.mt2-dialog');if(dialog?.querySelector('.mt2-question')?.childElementCount&&context.reason===reasonData[0]){if(!dialog.open)dialog.showModal();schedule();return;}tabs.startReason?.(reasonData[0]);}});
   const longDocCode=document.body.dataset.adcLongDocCode,longDocDesc=document.body.dataset.adcLongDocDesc;
   if(longDocCode)list.push({key:'longdoc:'+longDocCode,label:longDocCode,description:longDocDesc||undefined});
   else if(context.draft)list.push({key:'draft:'+context.draft.id,label:record?.displayCode||record?.code||context.draft.title,description:record?.officialName||record?.title});
   else if(record)list.push({key:'form:'+record.id,label:record.displayCode||record.code||record.title,description:record.officialName||record.title});
   return list;
  }
  function paint(target,list){
   const ol=node('ol');
   list.forEach((entry,index)=>{const li=node('li'),current=index===list.length-1;if(index){const separator=node('span');separator.className='adc-tramites-separator';separator.innerHTML=chevron;li.append(separator);}
    const item=node(current?'span':'button');if(!current){item.type='button';item.onclick=entry.action||(()=>navigate(context.origin));}else item.setAttribute('aria-current','page');
    item.title=[entry.label,entry.description].filter(Boolean).join(' · ');item.append(node('span',entry.label));if(entry.description)item.append(node('small',entry.description));li.append(item);ol.append(li);
   });target.replaceChildren(ol);
  }
  function render(){
   queued=false;const view=nav.current(),visible=view==='tramites2'||Boolean(document.body.dataset.adcMt2Document)||['official','dj','dj02','ol01','sc01','bd02','license'].includes(view);
   const dialog=root.querySelector('dialog.mt2-dialog'),hasDocument=Boolean(document.body.hasAttribute('data-adc-long-active')||document.body.dataset.adcMt2Document||window.adcMotor01Maestro?.getDiagnostics?.()?.activeId||['official','dj','dj02','ol01','sc01','bd02','license'].includes(view));
   if(hadDocument&&!hasDocument&&!dialog?.open){context.form=null;context.reason=null;context.draft=null;}hadDocument=hasDocument;
   document.body.toggleAttribute('data-adc-tramites-navigation',visible);
   const stepDocument=visible&&Boolean(visibleStepPanel());
   document.body.toggleAttribute('data-adc-step-document',stepDocument);stepExit.hidden=!stepDocument;
   if(stepDocument)for(const action of document.querySelectorAll('.adc-long-viewer-toolbar :is(button,a),.mt2-exam-note-toolbar :is(button,a)')){
    if(action.closest('#adcLongTreatment'))continue;
    if(/^(imprimir|descargar|vista previa|ver vista preliminar|guardar cambios|limpiar formulario)/i.test(action.textContent.trim()))action.setAttribute('data-adc-step-action','');
   }
   // Algunos adaptadores anteponen «Volver» al abrir un documento. Las dos barras
   // de navegación conservan siempre el primer lugar antes de ese contenido.
   if(visible&&(wrap.firstElementChild!==menu||menu.nextElementSibling!==breadcrumb))wrap.prepend(menu,breadcrumb);
   if(breadcrumb.nextElementSibling!==stepExit)breadcrumb.after(stepExit);
   menu.hidden=!visible;breadcrumb.hidden=!visible;const list=entries();
   const next=JSON.stringify([visible,Boolean(dialog?.open),list.map(entry=>[entry.key,entry.label,entry.description])]);
   if(signature!==next){signature=next;paint(breadcrumb,list);if(dialog?.open){dialog.prepend(modalBreadcrumb);paint(modalBreadcrumb,list);}else modalBreadcrumb.remove();}
   for(const option of options){const active=visible&&option.dataset.adcTramitesSection===context.origin;if(active)option.setAttribute('aria-current','page');else option.removeAttribute('aria-current');}
   positionStepExit();requestStepExit();
  }
  let spacedBox=null,spacedSide=null,observedBox=null,stepExitFrame=0;
  function clearStepExitSpace(except=null,exceptSide=null){
   if(spacedBox&&spacedBox!==except){spacedBox.style.marginTop='';delete spacedBox.dataset.adcStepExitSpace;delete spacedBox.dataset.adcStepExitBaseMargin;spacedBox=null;}
   if(spacedSide&&spacedSide!==exceptSide){spacedSide.style.marginTop='';delete spacedSide.dataset.adcStepExitSpace;delete spacedSide.dataset.adcStepExitBaseMargin;spacedSide=null;}
  }
  function activeStepFormTarget(){
   const shown=el=>Boolean(el&&!el.hidden&&!el.closest('.hide,[hidden]')&&el.getClientRects().length);
   const dueloMain=document.querySelector('#adcMT2DueloNote > .mt2-duelo-note-main');
   if(shown(dueloMain))return {spaceEl:dueloMain,topEl:dueloMain,rightEl:dueloMain};
   const exam=document.getElementById('adcMT2ExamNote');
   if(shown(exam))return {spaceEl:exam,topEl:exam,rightEl:exam};
   const dl01=document.getElementById('adcMT2DL01Workspace');
   if(shown(dl01))return {spaceEl:dl01,topEl:dl01,rightEl:dl01};
   const longView=document.getElementById('adcLongTreatment');
   if(shown(longView))return {spaceEl:longView,topEl:longView,rightEl:longView};
   const ol=document.getElementById('adcOL');
   if(shown(ol)){
    const sections=[...ol.querySelectorAll(':scope > section')].filter(shown);
    const sheet=document.getElementById('adcOLSheet');
    if(sections.length){
     const topEl=sections.reduce((best,cur)=>cur.getBoundingClientRect().top<best.getBoundingClientRect().top?cur:best);
     return {spaceEl:ol,topEl,rightEl:shown(sheet)?sheet:topEl};
    }
   }
   for(const sel of ['#dj02 > section','#dj > section','#license > section','#adcOfficialForm']){
    const el=document.querySelector(sel);
    if(shown(el))return {spaceEl:el,topEl:el,rightEl:el};
   }
   return null;
  }
  const boxResize=new ResizeObserver(()=>requestStepExit());
  function positionStepExit(){
   stepExitFrame=0;
   if(stepExit.hidden){clearStepExitSpace();if(observedBox){boxResize.unobserve(observedBox);observedBox=null;}return;}
   const target=activeStepFormTarget();
   if(!target){clearStepExitSpace();return;}
   if(observedBox!==target.rightEl){if(observedBox)boxResize.unobserve(observedBox);observedBox=target.rightEl;boxResize.observe(observedBox);}
   const panel=visibleStepPanel();
   // En OL-01 móvil el lateral de largo tratamiento está encima del formulario;
   // alinearlo verticalmente con éste realimentaría los márgenes de ambos.
   const stackedLongOL=target.spaceEl.id==='adcOL'&&document.body.hasAttribute('data-adc-long-active')&&matchMedia('(max-width:900px)').matches;
   const stackedDL01=target.spaceEl.id==='adcMT2DL01Workspace'&&matchMedia('(max-width:900px)').matches;
   const sideEl=panel&&!stackedLongOL&&!stackedDL01&&!target.spaceEl.contains(panel)&&!panel.contains(target.spaceEl)
    ?(panel.closest('#adcLongTreatmentSide,#olTra01Mount,#examNoteTra01Mount,#dueloNoteTra01Mount,#licenseTra01Mount,#dj02Tra01Mount,#djTra01Mount')||panel)
    :null;
   clearStepExitSpace(target.spaceEl,sideEl);
   let rightRect=target.rightEl.getBoundingClientRect();
   const maxW=Math.max(180,Math.floor(Math.min(rightRect.width,document.documentElement.clientWidth-16)));
   if(stepExit.style.maxWidth!==maxW+'px')stepExit.style.maxWidth=maxW+'px';
   const btnRect=stepExit.getBoundingClientRect(),gap=8,slot=Math.ceil(btnRect.height)+gap;
   let topRect=target.topEl.getBoundingClientRect();
   const currentExtra=parseFloat(target.spaceEl.dataset.adcStepExitSpace||'0')||0;
   if(!target.spaceEl.dataset.adcStepExitBaseMargin)target.spaceEl.dataset.adcStepExitBaseMargin=String((parseFloat(getComputedStyle(target.spaceEl).marginTop)||0)-currentExtra);
   const baseMargin=parseFloat(target.spaceEl.dataset.adcStepExitBaseMargin)||0;
   const baseTop=topRect.top-currentExtra;
   const targetRight=Math.min(rightRect.right,document.documentElement.clientWidth-4),targetLeft=Math.max(4,targetRight-btnRect.width);
   let minTop=-Infinity;
   if(!menu.hidden)minTop=Math.max(minTop,menu.getBoundingClientRect().bottom+gap);
   if(!breadcrumb.hidden){
    for(const item of breadcrumb.querySelectorAll('li')){
     const r=item.getBoundingClientRect();
     if(r.width&&r.right>targetLeft-10&&r.left<targetRight+10)minTop=Math.max(minTop,r.bottom+gap);
    }
   }
   if(panel&&!target.topEl.contains(panel)){
    const pr=panel.getBoundingClientRect();
    if(pr.width&&pr.bottom<=baseTop+8&&pr.right>targetLeft-10&&pr.left<targetRight+10)minTop=Math.max(minTop,pr.bottom+gap);
   }
   const needed=Number.isFinite(minTop)?Math.max(0,Math.ceil(minTop-(baseTop-slot))):0;
   if(needed!==currentExtra){
    spacedBox=target.spaceEl;
    if(needed>0){target.spaceEl.style.marginTop=(baseMargin+needed)+'px';target.spaceEl.dataset.adcStepExitSpace=String(needed);}
    else{target.spaceEl.style.marginTop='';delete target.spaceEl.dataset.adcStepExitSpace;delete target.spaceEl.dataset.adcStepExitBaseMargin;spacedBox=null;}
    topRect=target.topEl.getBoundingClientRect();
    rightRect=target.rightEl.getBoundingClientRect();
   }
   if(sideEl){
    const sideExtra=parseFloat(sideEl.dataset.adcStepExitSpace||'0')||0;
    if(!sideEl.dataset.adcStepExitBaseMargin)sideEl.dataset.adcStepExitBaseMargin=String((parseFloat(getComputedStyle(sideEl).marginTop)||0)-sideExtra);
    const sideBase=parseFloat(sideEl.dataset.adcStepExitBaseMargin)||0;
    const diff=Math.round(target.topEl.getBoundingClientRect().top-(sideEl.getBoundingClientRect().top-sideExtra));
    const sideNeed=Math.max(0,diff-sideBase);
    if(sideNeed!==sideExtra){
     spacedSide=sideEl;
     if(sideNeed>0){sideEl.style.marginTop=(sideBase+sideNeed)+'px';sideEl.dataset.adcStepExitSpace=String(sideNeed);}
     else{sideEl.style.marginTop='';delete sideEl.dataset.adcStepExitSpace;delete sideEl.dataset.adcStepExitBaseMargin;spacedSide=null;}
    }
   }
   const cur=stepExit.getBoundingClientRect();
   const prevLeft=parseFloat(stepExit.style.left||'0')||0;
   const prevTop=parseFloat(stepExit.style.top||'0')||0;
   const desiredRight=Math.min(rightRect.right,document.documentElement.clientWidth-4);
   const desiredLeft=Math.max(4,desiredRight-cur.width);
   const desiredTop=topRect.top-gap-cur.height;
   const nextLeft=Math.round((prevLeft+(desiredLeft-cur.left))*100)/100;
   const nextTop=Math.round((prevTop+(desiredTop-cur.top))*100)/100;
   if(!stepExit.style.left||Math.abs(nextLeft-prevLeft)>0.2)stepExit.style.left=nextLeft+'px';
   if(!stepExit.style.top||Math.abs(nextTop-prevTop)>0.2)stepExit.style.top=nextTop+'px';
  }
  const requestStepExit=()=>{if(!stepExitFrame)stepExitFrame=requestAnimationFrame(positionStepExit);};
  function schedule(){if(!queued){queued=true;queueMicrotask(()=>{render();syncHeader();});}}
   // Desplazamiento escalonado: la subnavegación pasa por debajo del encabezado fijo y,
   // cuando terminó de ocultarse, el encabezado acompaña el desplazamiento hacia arriba.
   const header=document.querySelector('body > header.adc-start-header');let headerFrame=0,headerOffset=-1;
   function syncHeader(){
    headerFrame=0;if(!header)return;
    let offset=0;
    if(!menu.hidden){
     // Borde inferior de la subnavegación: al quedar debajo del encabezado, éste se desplaza.
     const height=header.offsetHeight,limit=menu.getBoundingClientRect().bottom;
     offset=Math.max(0,Math.min(height+24,height-limit));
    }
    offset=Math.round(offset);if(offset===headerOffset)return;headerOffset=offset;
    header.style.transform=offset?`translateY(${-offset}px)`:'';
   }
   const requestHeader=()=>{if(!headerFrame)headerFrame=requestAnimationFrame(syncHeader);};
   window.addEventListener('scroll',requestHeader,{passive:true});window.addEventListener('resize',()=>{requestHeader();positionStepExit();queueMicrotask(positionStepExit);requestStepExit();},{passive:true});
   const headerSize=new ResizeObserver(()=>{requestHeader();requestStepExit();});if(header)headerSize.observe(header);headerSize.observe(menu);if(wrap)headerSize.observe(wrap);
  tabs.onChange(section=>{context={origin:section,category:null,reason:null,form:null,draft:null};schedule();});
  nav.onNavigate(next=>{if(next!=='tramites2'&&!['official','dj','dj02','ol01','sc01','bd02','license'].includes(next))context={origin:root.dataset.mt2View||'new',category:null,reason:null,form:null,draft:null};schedule();});
  new MutationObserver(schedule).observe(document.body,{attributes:true,attributeFilter:['data-adc-mt2-document','data-adc-mt2-reason','data-adc-mt2-dl01-ready','data-adc-long-active','data-adc-long-doc-code','data-adc-long-doc-desc']});
  new MutationObserver(requestStepExit).observe(document.body,{attributes:true,attributeFilter:['data-adc-exam-note','data-adc-duelo-note','data-adc-long-dj']});
  new MutationObserver(schedule).observe(root,{subtree:true,childList:true,attributes:true,attributeFilter:['open','aria-pressed','data-adc-form-id']});
  new MutationObserver(requestStepExit).observe(root,{subtree:true,attributes:true,attributeFilter:['hidden']});
  const stepModes=new MutationObserver(schedule),stepVisibility=new MutationObserver(requestStepExit);
  for(const form of document.querySelectorAll('#dj,#dj02,#adcOL,#license')){stepModes.observe(form,{attributes:true,attributeFilter:['data-dj-tra01','data-doc-tra01','data-ol-tra01']});stepVisibility.observe(form,{attributes:true,attributeFilter:['class']});}
  root.querySelector('dialog.mt2-dialog')?.addEventListener('close',()=>{if(!document.body.dataset.adcMt2Document){context.reason=null;context.form=null;}schedule();});
  document.getElementById('adcOfficialForm')&&new MutationObserver(schedule).observe(document.getElementById('adcOfficialForm'),{attributes:true,attributeFilter:['data-adc-form-id']});
  window.adcTramiteNavigation=Object.freeze({navigate,category(value){context.category=value;context.reason=null;context.form=null;context.draft=null;schedule();},reason(value){context.reason=value;context.form=null;context.draft=null;schedule();},form(id){context.form=id;schedule();},draft(item){context.origin='drafts';context.draft={id:item.id,title:item.title};schedule();}});
  schedule();
 },{once:true});
})();
