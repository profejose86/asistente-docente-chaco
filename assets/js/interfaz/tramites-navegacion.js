// Navegación de presentación: delega aperturas, borradores y guardas en los módulos existentes.
(()=>{
 document.addEventListener('DOMContentLoaded',()=>{
  const root=document.getElementById('adcTramites2'),trigger=document.getElementById('adcTabTramites2'),tabs=window.adcMT2Tabs,nav=window.adcNavigation;
  if(!root||!trigger||!tabs||!nav)return;
  // Los tres accesos se ofrecen únicamente en el desplegable superior.
  root.querySelector('.mt2-view-tabs').hidden=true;
  const sections={new:'Trámite nuevo',catalog:'Catálogo de formularios',drafts:'Mis borradores'};
  const node=(tag,text)=>{const el=document.createElement(tag);if(text!==undefined)el.textContent=text;return el;};
  const svg=path=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
  const icons={new:svg('<path d="M14 3H6v18h12V7zM14 3v4h4M9 14h6m-3-3v6"/>'),catalog:svg('<path d="M8 3h9l4 4v13H8zM17 3v4h4M4 7H2v15h14"/>'),drafts:svg('<path d="M3 6h7l2 3h9v11H3z"/>')};
  const chevron=svg('<path d="m9 5 7 7-7 7"/>');
  const menu=node('div');menu.id='adcTramitesNavMenu';menu.className='adc-tramites-menu';menu.hidden=true;menu.setAttribute('role','menu');menu.setAttribute('aria-label','Mis trámites');
  const options=[];
  for(const [id,label] of Object.entries(sections)){const option=node('button');option.type='button';option.setAttribute('role','menuitem');option.dataset.adcTramitesSection=id;option.innerHTML=icons[id];option.append(node('span',label));option.onclick=()=>{close();if(!navigate(id))trigger.focus()};menu.append(option);options.push(option);}
  document.body.append(menu);trigger.setAttribute('aria-haspopup','menu');trigger.setAttribute('aria-expanded','false');trigger.setAttribute('aria-controls',menu.id);
  const caret=node('span');caret.className='adc-tramites-caret';caret.setAttribute('aria-hidden','true');trigger.append(caret);
  let context={origin:root.dataset.mt2View||'new',category:null,reason:null,form:null,draft:null},queued=false,signature='',hadDocument=false;
  const breadcrumb=node('nav');breadcrumb.className='adc-tramites-breadcrumbs';breadcrumb.setAttribute('aria-label','Ubicación en Mis trámites');document.querySelector('body > .wrap').prepend(breadcrumb);
  const modalBreadcrumb=node('nav');modalBreadcrumb.className=breadcrumb.className;modalBreadcrumb.setAttribute('aria-label','Ubicación del asistente de trámites');
  function close(focus=false){menu.hidden=true;trigger.setAttribute('aria-expanded','false');window.removeEventListener('resize',position);document.removeEventListener('scroll',position,true);window.visualViewport?.removeEventListener('resize',position);window.visualViewport?.removeEventListener('scroll',position);if(focus)trigger.focus();}
  function position(){
   if(menu.hidden)return;
   const anchor=trigger.getBoundingClientRect(),viewport=window.visualViewport,margin=8,gap=8;
   const x=viewport?.offsetLeft||0,y=viewport?.offsetTop||0,width=viewport?.width||document.documentElement.clientWidth,height=viewport?.height||innerHeight;
   menu.style.maxWidth=Math.max(0,width-2*margin)+'px';
   const fullHeight=menu.scrollHeight+menu.offsetHeight-menu.clientHeight,below=Math.max(0,y+height-margin-anchor.bottom-gap),above=Math.max(0,anchor.top-y-margin-gap),up=fullHeight>below&&above>below;
   menu.style.maxHeight=Math.max(0,up?above:below)+'px';
   menu.style.left=Math.max(x+margin,Math.min(anchor.left,x+width-margin-menu.offsetWidth))+'px';
   menu.style.top=(up?Math.max(y+margin,anchor.top-gap-menu.offsetHeight):Math.max(y+margin,Math.min(anchor.bottom+gap,y+height-margin-menu.offsetHeight)))+'px';
  }
  function open(focus=false){
   menu.hidden=false;trigger.setAttribute('aria-expanded','true');position();
   window.addEventListener('resize',position);document.addEventListener('scroll',position,true);window.visualViewport?.addEventListener('resize',position);window.visualViewport?.addEventListener('scroll',position);
   if(focus)(options.find(option=>option.dataset.adcTramitesSection===root.dataset.mt2View)||options[0]).focus();
  }
  trigger.addEventListener('click',()=>{menu.hidden?open():close();});
  trigger.addEventListener('keydown',event=>{if(['ArrowDown','ArrowUp'].includes(event.key)){event.preventDefault();open(true);if(event.key==='ArrowUp')options.at(-1).focus();}else if(event.key==='Tab'&&!menu.hidden){if(event.shiftKey)close();else{event.preventDefault();options[0].focus();}}});
  menu.addEventListener('keydown',event=>{
   const index=options.indexOf(document.activeElement);
   if(['ArrowDown','ArrowUp','Home','End'].includes(event.key)){event.preventDefault();const next=event.key==='Home'?0:event.key==='End'?options.length-1:(index+(event.key==='ArrowDown'?1:-1)+options.length)%options.length;options[next].focus();}
   if(event.key==='Tab'){if(event.shiftKey&&index===0){event.preventDefault();close(true);}else if(!event.shiftKey&&index===options.length-1)close(true);}
  });
  document.addEventListener('click',event=>{if(!trigger.contains(event.target)&&!menu.contains(event.target))close();});
  document.addEventListener('keydown',event=>{if(event.key==='Escape'&&!menu.hidden){event.preventDefault();close(true);}});
  for(const owner of [trigger,menu])owner.addEventListener('focusout',event=>{if(!trigger.contains(event.relatedTarget)&&!menu.contains(event.relatedTarget))close();});
  function navigate(section,{category=null}={}){
   if(!sections[section])return false;
   // Las guardas deciden antes de cerrar visores o cambiar la sección.
   if(nav.go('tramites2')===false)return false;
   if(document.body.dataset.adcMt2Dl01Ready){const back=document.querySelector('.adc-mt2-document-back:not([hidden])');back?.click();}
   if(section==='catalog'&&window.adcMotor01Maestro?.getDiagnostics?.()?.activeId)window.adcMotor01Maestro.close();
   const dialog=root.querySelector('dialog.mt2-dialog');if(dialog?.open)dialog.close();
   context={origin:section,category,reason:null,form:null,draft:null};tabs.select(section);tabs.category?.(category);schedule();
   document.getElementById('adcTramites2Title')?.focus({preventScroll:true});return true;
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
   if(section==='new'&&(reasonData||context.category)){const category=reasonData?.[1]||context.category;list.push({key:'category:'+category,label:category,action:()=>navigate('new',{category})});}
   if(reasonData&&section!=='drafts')list.push({key:'reason:'+reasonData[0],label:reasonData[3],action:()=>{if(!navigate(section,{category:reasonData[1]}))return;context.reason=reasonData[0];const dialog=root.querySelector('.mt2-dialog');if(dialog&&!dialog.open)dialog.showModal();schedule();}});
   if(context.draft)list.push({key:'draft:'+context.draft.id,label:record?.displayCode||record?.code||context.draft.title,description:record?.officialName||record?.title});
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
   const dialog=root.querySelector('dialog.mt2-dialog'),hasDocument=Boolean(document.body.dataset.adcMt2Document||window.adcMotor01Maestro?.getDiagnostics?.()?.activeId||['official','dj','dj02','ol01','sc01','bd02','license'].includes(view));
   if(hadDocument&&!hasDocument&&!dialog?.open){context.form=null;context.reason=null;context.draft=null;}hadDocument=hasDocument;
   breadcrumb.hidden=!visible;const list=entries();
   const next=JSON.stringify([visible,Boolean(dialog?.open),list.map(entry=>[entry.key,entry.label,entry.description])]);
   if(signature!==next){signature=next;paint(breadcrumb,list);if(dialog?.open){dialog.prepend(modalBreadcrumb);paint(modalBreadcrumb,list);}else modalBreadcrumb.remove();}
   for(const option of options){const active=visible&&option.dataset.adcTramitesSection===context.origin;if(active)option.setAttribute('aria-current','page');else option.removeAttribute('aria-current');}
  }
  function schedule(){if(!queued){queued=true;queueMicrotask(render);}}
  tabs.onChange(section=>{context={origin:section,category:null,reason:null,form:null,draft:null};schedule();});
  nav.onNavigate(next=>{close();if(next!=='tramites2'&&!['official','dj','dj02','ol01','sc01','bd02','license'].includes(next))context={origin:root.dataset.mt2View||'new',category:null,reason:null,form:null,draft:null};schedule();});
  new MutationObserver(schedule).observe(document.body,{attributes:true,attributeFilter:['data-adc-mt2-document','data-adc-mt2-reason','data-adc-mt2-dl01-ready']});
  new MutationObserver(schedule).observe(root,{subtree:true,childList:true,attributes:true,attributeFilter:['open','aria-pressed','data-adc-form-id']});
  root.querySelector('dialog.mt2-dialog')?.addEventListener('close',()=>{if(!document.body.dataset.adcMt2Document){context.reason=null;context.form=null;}schedule();});
  document.getElementById('adcOfficialForm')&&new MutationObserver(schedule).observe(document.getElementById('adcOfficialForm'),{attributes:true,attributeFilter:['data-adc-form-id']});
  window.adcTramiteNavigation=Object.freeze({navigate,category(value){context.category=value;context.reason=null;context.form=null;context.draft=null;schedule();},reason(value){context.reason=value;context.form=null;context.draft=null;schedule();},form(id){context.form=id;schedule();},draft(item){context.origin='drafts';context.draft={id:item.id,title:item.title};schedule();}});
  schedule();
 },{once:true});
})();
