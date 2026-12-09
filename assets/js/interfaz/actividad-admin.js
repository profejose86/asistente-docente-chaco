// Panel administrativo: el permiso definitivo se verifica en PostgreSQL.
(() => {
  const labels={navigation:'Navegación',form_view:'Formulario abierto',preview_requested:'Vista preliminar solicitada',download_requested:'Descarga solicitada',print_requested:'Impresión solicitada',step_prepared:'Paso marcado como preparado',technical_error:'Error técnico detectado'};
  const targets={inicio:'Inicio',profile:'Perfil',calendar:'Calendario',tramites2:'Mis trámites',license:'DL-01',dj:'DJ-01',dj02:'DJ-02',ol01:'OL-01',sc01:'SC-01',bd02:'BD-02',official:'Formulario del catálogo',workflow:'Recorrido',application:'ADC'};
  let root,button,owner=null,admin=false,generation=0,request=0;
  const el=(tag,text,className)=>{const node=document.createElement(tag);if(text!==undefined)node.textContent=text;if(className)node.className=className;return node;};
  const duration=seconds=>{const n=Number(seconds||0);if(n>0&&n<60)return 'Menos de 1 min';const minutes=Math.floor(n/60);return minutes<60?`${minutes} min`:`${Math.floor(minutes/60)} h ${minutes%60} min`;};
  const date=value=>value?new Date(value).toLocaleString('es-AR'):'Sin registro';
  const today=()=>{const now=new Date();return `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;};
  function clear(){generation++;request++;owner=null;admin=false;document.body.classList.remove('adc-activity-authorized');if(button)button.hidden=true;if(root){root.hidden=true;root.querySelector('[data-activity-content]').replaceChildren();root.querySelector('[data-activity-status]').textContent='';}}
  async function authorize(){
    clear();const ticket=generation;
    try{
      const auth=window.adcAuth;if(auth?.mode!=='supabase')return;
      await auth.ready;const user=await auth.user();
      if(ticket!==generation||!user||!auth.isAdminUser(user))return;
      owner=user.id;admin=true;button.hidden=false;document.body.classList.add('adc-activity-authorized');
      if(window.adcNavigation?.current()==='admin-activity'){root.hidden=false;refresh();}
    }catch{}
  }
  function card(title,value,detail){const node=el('article',undefined,'adc-activity-card');node.append(el('h3',title),el('strong',value),el('p',detail));return node;}
  function render(data){
    const container=root.querySelector('[data-activity-content]');container.replaceChildren();
    const users=Array.isArray(data.users)?data.users:[],events=Array.isArray(data.events)?data.events:[],totals=data.totals||{};
    const summary=el('div',undefined,'adc-activity-grid adc-activity-summary');
    const seconds=users.reduce((sum,u)=>sum+Number(u.active_seconds||0),0),accesses=users.reduce((sum,u)=>sum+Number(u.accesses||0),0);
    summary.append(card('Usuarios que ingresaron',String(users.length),'Cuentas distintas con acceso o actividad en el período.'),card('Tiempo activo estimado',duration(seconds),'Total del período; sin duplicar varias pestañas de una cuenta.'),card('Accesos observados',String(accesses),'Aperturas de ADC con sesión autenticada; una recarga puede iniciar otro acceso.'),card('Activos ahora',String(users.filter(u=>u.online).length),'Con señal reciente en los últimos 90 segundos.'));
    container.append(summary,el('h3','Actividad por usuario'));
    const people=el('div',undefined,'adc-activity-grid');
    for(const user of users){
      const node=el('article',undefined,'adc-activity-card');node.dataset.activityUserCard='';
      node.append(el('h4',user.display_name||user.email||'Cuenta autenticada'),el('p',user.email||''),el('strong',duration(user.active_seconds)),el('p',`${user.accesses} acceso(s) · ${user.online?'Activo recientemente':'Sin señal reciente'}`),el('p',`Última actividad: ${date(user.last_seen)}`));people.append(node);
    }
    if(!users.length)people.append(el('p','No hay actividad registrada para este período.'));
    container.append(people,el('h3','Acciones del período'));
    const actions=el('div',undefined,'adc-activity-grid');
    for(const [key,label] of Object.entries(labels))actions.append(card(label,String(totals[key]||0),'Eventos registrados en el período elegido.'));
    container.append(actions,el('h3','Últimas acciones (hasta 100)'));
    const filter=root.querySelector('[data-activity-user]');const selected=filter.value;filter.replaceChildren(new Option('Todos los usuarios',''));
    for(const user of users)filter.add(new Option(user.display_name||user.email||user.owner_id,user.owner_id));
    if([...filter.options].some(option=>option.value===selected))filter.value=selected;
    const recent=el('div',undefined,'adc-activity-grid');
    function show(){recent.replaceChildren();for(const event of events.filter(item=>!filter.value||item.owner_id===filter.value)){
      const node=el('article',undefined,'adc-activity-card');node.append(el('h4',labels[event.action]||'Actividad'),el('p',targets[event.target]||'ADC'),el('p',event.email||'Cuenta autenticada'),el('time',date(event.occurred_at)));recent.append(node);
    }if(!recent.children.length)recent.append(el('p','Sin acciones recientes para esta selección.'));}
    filter.onchange=show;show();container.append(recent);
  }
  async function refresh(){
    if(!admin||!owner)return;
    const ticket=generation,seq=++request,uid=owner,status=root.querySelector('[data-activity-status]'),content=root.querySelector('[data-activity-content]');
    const from=root.querySelector('[data-activity-from]').value,until=root.querySelector('[data-activity-until]').value;
    const first=new Date(from+'T00:00:00'),last=new Date(until+'T00:00:00');last.setDate(last.getDate()+1);
    if(!from||!until||!Number.isFinite(first.getTime())||last<=first||last-first>31*86400000){status.textContent='Elegí un período válido de hasta 31 días.';return;}
    status.textContent='Consultando actividad…';content.replaceChildren();
    try{
      const data=await window.adcAuth.activity.report(uid,first.toISOString(),last.toISOString());
      if(ticket!==generation||seq!==request||owner!==uid||!admin)return;
      render(data);status.textContent=`Actualizado: ${date(data.generated_at)}.${data.enabled?'':' El registro está desactivado.'}`;
    }catch(error){
      if(ticket!==generation||seq!==request)return;
      status.textContent=['PGRST202','42883','42P01'].includes(error.code)?'El registro de actividad está pendiente de habilitación en Supabase. No se muestran datos simulados.':'No se pudo consultar la actividad. Revisá tu sesión y conexión e intentá nuevamente.';
    }
  }
  document.addEventListener('DOMContentLoaded',()=>{
    const nav=document.querySelector('.adc-main-nav'),wrap=document.querySelector('body > .wrap');if(!nav||!wrap)return;
    root=el('section',undefined,'card adc-activity-admin');root.id='adcAdminActivity';root.hidden=true;root.setAttribute('aria-labelledby','adcAdminActivityTitle');
    root.innerHTML='<h2 id="adcAdminActivityTitle" tabindex="-1">Actividad de usuarios · Administración</h2><p>Accesos y uso de ADC desde la habilitación del registro. No incluye el contenido de formularios ni documentos.</p><div class="adc-activity-filters"><label>Desde<input type="date" data-activity-from></label><label>Hasta<input type="date" data-activity-until></label><label>Usuario (últimas acciones)<select data-activity-user><option value="">Todos los usuarios</option></select></label><button type="button" data-activity-refresh>Actualizar</button></div><p>Tiempo aproximado en intervalos de 30 segundos, con ADC visible y actividad reciente (hasta 5 minutos de inactividad). Solicitar imprimir o descargar no acredita una impresión ni una presentación.</p><p role="status" aria-live="polite" data-activity-status></p><div data-activity-content></div>';
    root.querySelector('[data-activity-from]').value=today();root.querySelector('[data-activity-until]').value=today();root.querySelector('[data-activity-refresh]').onclick=refresh;wrap.append(root);
    button=el('button','Actividad de usuarios','alt');button.type='button';button.id='adcAdminActivityTab';button.hidden=true;button.onclick=()=>{if(admin)window.adcNavigation.go('admin-activity');};nav.append(button);
    window.adcNavigation.registerGuard(next=>next==='admin-activity'&&!admin?false:undefined);
    window.adcNavigation.onNavigate(next=>{const show=next==='admin-activity'&&admin;root.hidden=!show;button.classList.toggle('adc-start-nav-active',show);if(show){button.setAttribute('aria-current','page');refresh();root.querySelector('h2').focus();}else button.removeAttribute('aria-current');});
    window.addEventListener('adc:account-locked',clear);
    window.addEventListener('adc:auth-changed',()=>authorize());
    authorize();
  },{once:true});
})();
