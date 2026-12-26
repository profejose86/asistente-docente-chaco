// Fachada en revisión: las rutas, los datos y los documentos pertenecen a ADC.
(() => {
  const inicioParam=new URL(location.href).searchParams.get('adc-inicio');
  if(window.adcConfig?.authMode==='supabase'?inicioParam==='0':inicioParam!=='1')return;
  document.addEventListener('DOMContentLoaded',()=>{
    const wrap=document.querySelector('body > .wrap'),nav=wrap.querySelector('.adc-main-nav');
    const header=document.createElement('header');header.className='adc-start-header';
    const icon=(paths)=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
    const icons={
      home:icon('<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>'),
      profile:icon('<circle cx="12" cy="7" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>'),
      forms:icon('<path d="M14 3H6a2 2 0 0 0-2 2v15a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1V9zM14 3v6h6M8 13h8M8 17h6"/>'),
      calendar:icon('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 11h18m-13 4h1m3 0h1m3 0h1"/>'),
      lab:icon('<path d="M9 3h6m-5 0v6l-6 10a1 1 0 0 0 1 2h14a1 1 0 0 0 1-2L14 9V3M7 15h10"/>'),
      bell:icon('<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>')
    };
    const button=(label,view)=>{const el=document.createElement('button');el.type='button';el.textContent=label;el.dataset.adcStartTarget=view;return el};
    const homeTab=button('Inicio','inicio');homeTab.id='adcTabInicio';homeTab.insertAdjacentHTML('afterbegin',icons.home);nav.prepend(homeTab);
    const legacyTab=nav.querySelector('#adcTramitesToggle');
    const labTab=button('Mis trámites','tramites2');labTab.id='adcTabTramites2';legacyTab.after(labTab);legacyTab.hidden=true;
    for(const [id,view] of [['tabP','profile'],['tabCalendar','calendar']])document.getElementById(id).dataset.adcStartTarget=view;
    const masthead=document.createElement('div');masthead.className='adc-start-masthead';
    const brand=button('','inicio');brand.className='adc-start-brand';brand.setAttribute('aria-label','ADC · Ir al inicio');
    brand.innerHTML='<img class="adc-start-logo" src="assets/img/acceso/logo-adc.png" alt="ADC"><span class="adc-start-brand-copy">Asistente Docente Chaco</span>';
    const tools=document.createElement('div');tools.className='adc-start-tools';
    const themeSwitch=document.getElementById('adcThemeSwitch');
    if(themeSwitch)tools.append(themeSwitch);
    const notifWrap=document.createElement('div');notifWrap.className='adc-notif-wrap';
    notifWrap.innerHTML=`<button type="button" id="adcNotifBtn" class="adc-notif-trigger" aria-label="Notificaciones" aria-haspopup="dialog" aria-expanded="false" aria-controls="adcNotifPanel" title="Notificaciones">${icons.bell}<span class="adc-notif-dot" data-adc-notif-dot aria-hidden="true" hidden></span></button><section id="adcNotifPanel" class="adc-notif-panel" role="dialog" aria-labelledby="adcNotifTitle" hidden><div class="adc-notif-panel-head"><h2 id="adcNotifTitle">Notificaciones</h2></div><p class="adc-notif-empty" data-adc-notif-empty>No tenés notificaciones por el momento</p><div class="adc-notif-categories" role="list"><section class="adc-notif-category" role="listitem" data-adc-notif-category="tramites"><h3>Seguimiento de trámites</h3><p>Sin novedades por ahora.</p></section><section class="adc-notif-category" role="listitem" data-adc-notif-category="calendario"><h3>Recordatorios del calendario escolar</h3><p>Sin novedades por ahora.</p></section><section class="adc-notif-category" role="listitem" data-adc-notif-category="personales"><h3>Cumpleaños y fechas personales</h3><p>Sin novedades por ahora.</p></section></div></section>`;
    const notifBtn=notifWrap.querySelector('#adcNotifBtn'),notifPanel=notifWrap.querySelector('#adcNotifPanel');
    const positionNotifPanel=()=>{
      if(notifPanel.hidden)return;
      if(matchMedia('(max-width:600px)').matches){
        const rect=notifBtn.getBoundingClientRect();
        notifPanel.style.top=`${Math.round(rect.bottom+8)}px`;
      }else{
        notifPanel.style.top='';
      }
    };
    const setNotifOpen=(open,{returnFocus=false}={})=>{
      notifPanel.hidden=!open;
      notifBtn.setAttribute('aria-expanded',String(open));
      if(open)positionNotifPanel();
      else{notifPanel.style.top='';if(returnFocus)notifBtn.focus({preventScroll:true})}
    };
    notifBtn.addEventListener('click',()=>setNotifOpen(notifPanel.hidden));
    const notices=new Map(),noticeHost=document.createElement('div');noticeHost.className='adc-notif-live-items';notifPanel.append(noticeHost);
    function renderNotices(){
      noticeHost.replaceChildren();
      for(const notice of notices.values()){
        const item=document.createElement('section'),title=document.createElement('h3'),message=document.createElement('p'),action=document.createElement('button');
        item.className='adc-notif-category';title.textContent=notice.title;message.textContent=notice.message;action.type='button';action.textContent=notice.actionLabel;
        action.onclick=()=>{setNotifOpen(false);notice.onOpen();};item.append(title,message,action);noticeHost.append(item);
      }
      notifPanel.querySelector('[data-adc-notif-empty]').hidden=notices.size>0;
      notifWrap.querySelector('[data-adc-notif-dot]').hidden=notices.size===0;
      notifBtn.setAttribute('aria-label',notices.size?'Notificaciones · Hay novedades':'Notificaciones');
    }
    window.adcNotifications=Object.freeze({set(id,notice){if(notice)notices.set(id,notice);else notices.delete(id);renderNotices();}});
    window.addEventListener('adc:account-locked',()=>{notices.clear();renderNotices();setNotifOpen(false);});
    document.addEventListener('click',event=>{if(!notifPanel.hidden&&!notifWrap.contains(event.target))setNotifOpen(false)});
    document.addEventListener('keydown',event=>{if(event.key==='Escape'&&!notifPanel.hidden){event.preventDefault();setNotifOpen(false,{returnFocus:true})}});
    window.addEventListener('resize',positionNotifPanel,{passive:true});
    tools.append(notifWrap);
    masthead.append(brand,nav,tools);header.append(masthead);document.body.insertBefore(header,wrap);
    document.body.classList.add('adc-inicio-shell');
    const moveAccount=()=>{const bar=document.getElementById('adcSessionBar');if(!bar)return false;if(bar.parentElement!==tools)tools.append(bar);return true};
    if(!moveAccount()){const observer=new MutationObserver(()=>{if(moveAccount())observer.disconnect()});observer.observe(document.body,{childList:true})}

    const home=document.createElement('section');home.id='adcInicio';home.className='adc-start-view';home.setAttribute('aria-labelledby','adcInicioTitle');
    home.innerHTML = `<div class="adc-day-grid">
      <div class="adc-start-welcome"><div><p id="adcInicioGreeting" class="adc-start-eyebrow">¡Hola, docente!</p><h1 id="adcInicioTitle" tabindex="-1">Mi día docente</h1><p class="adc-start-lead">Tus clases, gestiones y novedades, en un solo lugar.</p><button type="button" class="adc-day-profile-pending" data-day-profile-pending hidden>Completá tu nombre en el perfil →</button></div></div>
      <section class="adc-day-next adc-day-panel" aria-labelledby="adcDayNextTitle"><p class="adc-day-kicker">TU AGENDA</p><h2 id="adcDayNextTitle">Tu próxima clase</h2><div data-day-next aria-live="polite"></div></section>
      <section class="adc-day-shortcuts adc-day-panel" aria-labelledby="adcDayShortcutsTitle"><p class="adc-day-kicker">¿QUÉ NECESITÁS HACER?</p><h2 id="adcDayShortcutsTitle">Accesos rápidos</h2><p>Elegí una opción para continuar.</p><div class="adc-day-links">
        <button type="button" class="adc-start-card" data-adc-start-target="tramites2"><span data-day-icon="forms"></span><strong>Iniciar un trámite</strong><span>Empezá paso a paso</span></button>
        <button type="button" class="adc-start-card" data-adc-start-target="tramites2"><span data-day-icon="forms"></span><strong>Catálogo de formularios</strong><span data-adc-start-count></span></button>
        <button type="button" class="adc-start-card" data-day-drafts><span data-day-icon="forms"></span><strong>Retomar borradores</strong><span>Seguí donde quedaste</span></button>
        <button type="button" class="adc-start-card" data-adc-start-target="calendar"><span data-day-icon="calendar"></span><strong>Agenda y calendario</strong><span>Organizá tus días</span></button>
        <button type="button" class="adc-start-card" data-adc-start-target="profile"><span data-day-icon="profile"></span><strong>Mi perfil docente</strong><span data-adc-start-institutions></span></button>
        <div class="adc-start-card adc-day-future" aria-label="Biblioteca, próximamente"><span data-day-icon="forms"></span><strong>Biblioteca</strong><span>Próximamente</span></div>
      </div></section>
      <aside class="adc-day-sidebar" aria-label="Información para tu jornada">
        <div data-day-weather></div>
        <section class="adc-day-panel adc-day-advice"><p class="adc-day-kicker">PLANIFICÁ TU LLEGADA</p><h2>Para tu próxima clase</h2><p data-day-advice aria-live="polite">Cargá tus horarios para recibir una recomendación.</p><button type="button" class="adc-day-text-link" data-day-location-pending hidden>Completar localidad de la institución →</button></section>
        <section class="adc-day-panel adc-day-holiday adc-day-pay"><header class="adc-holiday-head"><h2 data-day-pay-title><span class="adc-holiday-cal-icon" data-day-pay-icon aria-hidden="true"></span><span>Próximo cobro</span></h2><div class="adc-holiday-nav" data-day-pay-nav hidden></div></header><div data-day-pay aria-live="polite"></div></section>
        <section class="adc-day-panel adc-day-holiday"><header class="adc-holiday-head"><h2 data-day-holiday-title><span class="adc-holiday-cal-icon" aria-hidden="true"></span><span>Próximo feriado</span></h2><div class="adc-holiday-nav" data-day-holiday-nav hidden></div></header><div data-day-holiday></div></section>
      </aside>
      <section class="adc-day-news adc-day-panel" aria-labelledby="adcDayNewsTitle"><div class="adc-day-news-head"><div><p class="adc-day-kicker">NOVEDADES PARA DOCENTES</p><h2 id="adcDayNewsTitle">ADC Informa</h2></div><div><button type="button" data-news-prev aria-label="Noticias anteriores">‹</button><button type="button" data-news-next aria-label="Noticias siguientes">›</button></div></div><div class="adc-day-news-track" tabindex="0" aria-label="Publicaciones ADC, usá las flechas para recorrerlas" data-day-news><p class="adc-day-news-empty">Todavía no hay publicaciones. Las novedades aparecerán acá.</p></div></section>
    </div>`;
    const agenda=document.createElement('div');agenda.className='adc-day-agenda';
    const nextClass=home.querySelector('.adc-day-next');nextClass.before(agenda);
    agenda.append(nextClass,home.querySelector('.adc-day-holiday:not(.adc-day-pay)'));
    const welcomeArt=document.createElement('img');
    welcomeArt.className='adc-day-welcome-art';welcomeArt.src='assets/img/acceso/image-gen-3.png';welcomeArt.alt='';welcomeArt.width=521;welcomeArt.height=135;
    home.querySelector('.adc-start-welcome').append(welcomeArt);
    home.querySelectorAll('[data-day-icon]').forEach(el=>el.innerHTML=icons[el.dataset.dayIcon]);
    const lab=document.createElement('section');lab.id='adcTramites2';lab.className='adc-start-view hide';lab.setAttribute('aria-labelledby','adcTramites2Title');
    lab.innerHTML=`<div class="adc-start-welcome"><div><p class="adc-start-eyebrow">Espacio de prueba</p><h1 id="adcTramites2Title" tabindex="-1">Mis trámites</h1><p class="adc-start-lead">Construimos una forma más simple de trabajar con tus formularios, paso a paso.</p></div><span class="adc-start-lab-icon">${icons.lab}</span></div><div class="adc-start-lab-grid"><div class="adc-start-lab-card"><span class="adc-start-card-icon">${icons.forms}</span><h2>Solicitud de beneficio de incapacidad</h2><p>El primer formulario conectado a la prueba. Conserva su PDF original, sus campos y el guardado existente.</p><button type="button" class="adc-start-primary" data-adc-start-pilot>Probar INCAPACIDAD</button><p class="adc-start-caption">Usá únicamente datos ficticios en la vista local.</p></div><div class="adc-start-lab-note"><h2>Un nuevo recorrido, con la misma confianza.</h2><p>En esta sección reunimos la búsqueda, los accesos frecuentes y el catálogo de formularios con el visor compartido.</p></div></div><p data-adc-start-status role="status" aria-live="polite"></p>`;
    wrap.prepend(home,lab);
    let authenticatedName='';
    const refresh=()=>{
      const name=document.getElementById('perfilNombres')?.value.trim().split(/\s+/)[0]||authenticatedName;
      home.querySelector('[data-day-profile-pending]').hidden=Boolean(name);
      const greeting=document.getElementById('adcInicioGreeting');
      greeting.replaceChildren(document.createTextNode(`¡Hola, ${name||'docente'}! `));
      const wave=document.createElement('span');wave.textContent='👋🏽';wave.setAttribute('aria-hidden','true');greeting.append(wave);
      const schools=typeof inst==='undefined'?[]:inst.filter(item=>item.name?.trim());
      home.querySelector('[data-adc-start-institutions]').textContent=schools.length?`${schools.length} ${schools.length===1?'institución vinculada':'instituciones vinculadas'}`:'Completá tu perfil para empezar';
      const count=window.adcMT2Documents?.records?.().filter(item=>item.status!=='pending').length||document.querySelectorAll('.adc-form-catalog .adc-form-grid > button:not(:disabled)').length;
      home.querySelector('[data-adc-start-count]').textContent=count?`${count} formularios en el catálogo`:'Explorá el catálogo de formularios';
    };
    const navHost=window.adcNavigation;
    const formViews=new Set(['official','dj','dj02','ol01','sc01','bd02','license']);
    const syncStartView=next=>{
      if(next==='tramites'){window.tab('tramites2');return;}
      home.classList.toggle('hide',next!=='inicio');lab.classList.toggle('hide',next!=='tramites2');
      document.body.dataset.adcStartView=next;
      const selected=formViews.has(next)?'tramites2':next;
      const back=document.querySelector('[data-adc-official-back]');if(back)back.textContent='← Volver a Mis trámites';
      for(const el of nav.querySelectorAll('[data-adc-start-target]')){
        const active=el.dataset.adcStartTarget===selected;el.classList.toggle('adc-start-nav-active',active);
        if(active)el.setAttribute('aria-current','page');else el.removeAttribute('aria-current');
      }
      if(next==='inicio'||next==='tramites2'){refresh();document.getElementById(next==='inicio'?'adcInicioTitle':'adcTramites2Title').focus({preventScroll:true});window.scrollTo(0,0)}
    };
    if(navHost?.onNavigate)navHost.onNavigate(syncStartView);
    else{
      const previousTab=window.tab;
      window.tab=function(next){
        const result=previousTab.apply(this,arguments);if(result===false)return false;
        syncStartView(next);
        return result;
      };
    }
    document.addEventListener('click',event=>{
      if(document.body.dataset.adcStartView==='official'&&event.target.closest('[data-adc-official-back]')){
        event.preventDefault();event.stopImmediatePropagation();window.tab('tramites2');
      }
    },true);
    document.addEventListener('click',event=>{
      const target=event.target.closest('[data-adc-start-target]');
      // Los botones históricos mantienen sus handlers originales.
      if(target&&![ 'tabP','adcTramitesToggle','tabCalendar','adcTabTramites2' ].includes(target.id))window.tab(target.dataset.adcStartTarget);
      if(event.target.closest('[data-adc-start-pilot]')){
        const status=lab.querySelector('[data-adc-start-status]');
        if(!window.adcMotor01Pilot){status.textContent='Esta prueba se abre desde el servidor local de Inicio. El catálogo habitual sigue disponible.';return;}
        const result=window.adcMotor01Pilot.abrir();
        if(result.estado!=='abierto')status.textContent='No se pudo abrir el formulario. Conservá tus cambios y revisá el aviso de guardado.';
      }
    });
    document.addEventListener('input',event=>{if(event.target.id==='perfilNombres')refresh()});
    window.addEventListener('adc:user-storage',refresh);
    if(window.adcConfig?.authMode==='supabase')window.adcAuth?.user().then(user=>{authenticatedName=String(user?.user_metadata?.display_name||user?.user_metadata?.full_name||'').trim().split(/\s+/)[0];refresh();}).catch(()=>{});
    window.addEventListener('adc:account-locked',()=>{authenticatedName='';document.getElementById('adcInicioGreeting').textContent='¡Hola, docente! 👋🏽';});
    window.tab('inicio');
  },{once:true});
})();
