// Presentación de la cuenta. Las acciones pertenecen a sesión y sincronización.
(() => {
 function mount(bar,user){
  if(document.getElementById('adcProfileBtn'))return;
  const menu=document.createElement('div');menu.id='adcProfileMenu';menu.hidden=true;
  const heading=document.createElement('strong');heading.textContent='Mi cuenta docente';
  for(const button of bar.querySelectorAll('button')){
   if(button.textContent==='Cerrar sesión')button.id='adcLogoutBtn';
   if(button.textContent==='Mis datos / sincronización')button.id='adcSyncBtn';
  }
  menu.append(heading,...bar.childNodes);
  const trigger=document.createElement('button');trigger.type='button';trigger.id='adcProfileBtn';
  trigger.setAttribute('aria-label','Mi cuenta docente');trigger.setAttribute('aria-expanded','false');trigger.setAttribute('aria-controls',menu.id);
  const avatar=document.createElement('span');avatar.className='adc-avatar';avatar.setAttribute('aria-hidden','true');
  const name=user?.user_metadata?.display_name||user?.user_metadata?.full_name||document.getElementById('perfilNombres')?.value||user?.email||'Docente';
  avatar.textContent=Array.from(String(name).trim())[0]?.toLocaleUpperCase('es')||'D';
  const arrow=document.createElement('span');arrow.textContent='⌄';arrow.setAttribute('aria-hidden','true');
  // Fuera del encabezado: sus medidas guardadas pueden convertir el masthead en un área con overflow.
  trigger.append(avatar,arrow);bar.classList.add('adc-account');bar.append(trigger);document.body.append(menu);
  function position(){
   if(menu.hidden)return;
   const anchor=trigger.getBoundingClientRect(),viewport=window.visualViewport;
   const margin=8,gap=document.body.classList.contains('adc-inicio-shell')?12:8;
   const left=viewport?.offsetLeft||0,top=viewport?.offsetTop||0;
   const width=viewport?.width||document.documentElement.clientWidth,height=viewport?.height||innerHeight;
   menu.style.maxWidth=Math.max(0,width-2*margin)+'px';
   const menuWidth=menu.offsetWidth,menuHeight=menu.scrollHeight+menu.offsetHeight-menu.clientHeight;
   const below=Math.max(0,top+height-margin-anchor.bottom-gap),above=Math.max(0,anchor.top-gap-top-margin);
   const openAbove=menuHeight>below&&above>below;
   menu.style.maxHeight=Math.max(0,openAbove?above:below)+'px';
   menu.style.left=Math.max(left+margin,Math.min(anchor.right-menuWidth,left+width-margin-menuWidth))+'px';
   menu.style.top=(openAbove?Math.max(top+margin,anchor.top-gap-menu.getBoundingClientRect().height):Math.max(top+margin,Math.min(anchor.bottom+gap,top+height-margin-menu.getBoundingClientRect().height)))+'px';
  }
  function close(){
   menu.hidden=true;trigger.setAttribute('aria-expanded','false');
   window.removeEventListener('resize',position);document.removeEventListener('scroll',position,true);
   window.visualViewport?.removeEventListener('resize',position);window.visualViewport?.removeEventListener('scroll',position);
  }
  trigger.addEventListener('click',()=>{
   if(!menu.hidden){close();return;}
   menu.hidden=false;trigger.setAttribute('aria-expanded','true');position();
   window.addEventListener('resize',position);document.addEventListener('scroll',position,true);
   window.visualViewport?.addEventListener('resize',position);window.visualViewport?.addEventListener('scroll',position);
  });
  const controls=()=>Array.from(menu.querySelectorAll('button:not(:disabled),a[href],[tabindex="0"]')).filter(node=>node.getClientRects().length);
  trigger.addEventListener('keydown',event=>{if(event.key==='Tab'&&!menu.hidden){if(event.shiftKey)close();else if(controls().length){event.preventDefault();controls()[0].focus();}}});
  menu.addEventListener('keydown',event=>{
   if(event.key!=='Tab')return;
   const items=controls();
   if(event.shiftKey&&event.target===items[0]){event.preventDefault();trigger.focus();}
   else if(!event.shiftKey&&event.target===items.at(-1)){close();trigger.focus();}
  });
  const contains=node=>node instanceof Node&&(trigger.contains(node)||menu.contains(node));
  document.addEventListener('click',event=>{if(!contains(event.target))close()});
  document.addEventListener('keydown',event=>{if(event.key==='Escape'&&!menu.hidden){close();trigger.focus()}});
  for(const owner of [bar,menu])owner.addEventListener('focusout',event=>{if(!contains(event.relatedTarget))close()});
  menu.addEventListener('click',event=>{if(event.target.closest('button,a[href]'))close()});
 }
 window.adcAccount=Object.freeze({mount});
 // La demo usa el mismo componente y no representa una cuenta autenticada.
 if(window.adcConfig?.authMode!=='supabase')document.addEventListener('DOMContentLoaded',()=>{
  if(document.getElementById('adcProfileBtn'))return;
  const bar=document.createElement('aside');bar.id='adcSessionBar';bar.className='adc-session-bar';
  const label=document.createElement('small');label.textContent='Vista de demostración';
  const logout=document.createElement('button');logout.type='button';logout.textContent='Cerrar sesión';
  logout.onclick=()=>location.assign(new URL('ADC_Ingreso_Editable.html',location.href).href);
  bar.append(label,logout);document.body.append(bar);mount(bar,{email:'Docente'});
 });
})();
