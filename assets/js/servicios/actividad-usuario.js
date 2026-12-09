// Uso mínimo: sólo códigos permitidos; sin campos, documentos, URLs ni mensajes de error.
(() => {
  const targets=new Set(['inicio','profile','calendar','tramites2','license','dj','dj02','ol01','sc01','bd02','official','workflow','application']);
  const actions=new Set(['navigation','form_view','preview_requested','download_requested','print_requested','step_prepared','technical_error']);
  const forms=new Set(['license','dj','dj02','ol01','sc01','bd02','official']);
  let owner=null,session=null,timer=null,epoch=0,lastInput=Date.now(),busy=false,enabled=false;
  let lastEvent='',lastEventAt=0;
  const active=()=>!document.hidden&&Date.now()-lastInput<300000;
  const current=()=>targets.has(window.adcNavigation?.current())?window.adcNavigation.current():'application';
  function stop(){epoch++;clearInterval(timer);timer=null;owner=null;session=null;enabled=false;busy=false;lastEvent='';}
  async function record(action,target=current()){
    if(!enabled||!owner||!session||!actions.has(action)||!targets.has(target))return;
    if(window.adcUserStorage?.scope?.()!==owner)return stop();
    const now=Date.now(),signature=action+':'+target;
    if(signature===lastEvent&&now-lastEventAt<1000)return;
    lastEvent=signature;lastEventAt=now;
    const ticket=epoch,uid=owner,sid=session;
    try{await window.adcAuth.activity.write(uid,sid,action,target);}catch{if(ticket!==epoch)return;/* Una falla del registro nunca interrumpe al docente. */}
  }
  async function heartbeat(){
    if(!enabled||busy||!active())return;
    if(window.adcUserStorage?.scope?.()!==owner)return stop();
    busy=true;const ticket=epoch;
    try{await window.adcAuth.activity.write(owner,session,'heartbeat');}catch{}finally{if(ticket===epoch)busy=false;}
  }
  async function start(){
    stop();const ticket=epoch;
    const auth=window.adcAuth;
    if(auth?.mode!=='supabase'||!auth.activity||document.hidden)return;
    try{
      await auth.ready;const user=await auth.user();
      if(ticket!==epoch||!user)return;
      if(window.adcUserStorage?.scope?.()!==user.id||document.documentElement.classList.contains('adc-auth-pending')){setTimeout(()=>{if(ticket===epoch)start();},1500);return;}
      if(!await auth.activity.enabled(user.id)||ticket!==epoch)return;
      owner=user.id;session=crypto.randomUUID();
      await auth.activity.write(owner,session,'start');
      if(ticket!==epoch)return;
      enabled=true;lastInput=Date.now();timer=setInterval(heartbeat,30000);
      record(forms.has(current())?'form_view':'navigation');
      const notice=document.createElement('p');notice.id='adcActivityNotice';notice.className='adc-activity-notice';
      notice.textContent='ADC registra accesos, acciones de uso y tiempo activo aproximado para mejorar el servicio. No registra el contenido de tus formularios ni certificados.';
      document.getElementById('adcActivityNotice')?.remove();document.querySelector('body > .wrap')?.append(notice);
    }catch{/* Incluye una migración aún no habilitada: el uso normal continúa. */}
  }
  function interact(){lastInput=Date.now();}
  for(const type of ['pointerdown','keydown','touchstart'])document.addEventListener(type,interact,{passive:true});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden){lastInput=Date.now();if(enabled)heartbeat();else start();}});
  window.addEventListener('pagehide',()=>{if(enabled&&owner&&session)window.adcAuth.activity.write(owner,session,'end').catch(()=>{});});
  window.addEventListener('pageshow',event=>{if(event.persisted)start();});
  document.addEventListener('click',event=>{
    const button=event.target.closest('button,a');if(!button)return;
    const value=button.dataset.dj01Acc1Action||button.dataset.olAction||button.dataset.acc1Action||button.dataset.finalAction||button.dataset.adcSc01Action||button.dataset.bd02Action||button.dataset.adcOfficialAction||'';
    const mapped={preview:'preview_requested',download:'download_requested',print:'print_requested'}[value];
    if(mapped)record(mapped);
    else if(button.matches('a[download],[data-dj-vpi-download]'))record('download_requested');
    else if(button.matches('[data-tra01-step-toggle]')&&button.getAttribute('aria-checked')!=='true')record('step_prepared','workflow');
    else if(button.matches('[data-mt2-form]')){
      const map={dj01:'dj',dl01:'license',dj02:'dj02',ol01:'ol01',sc01:'sc01',bd02:'bd02'};
      record('form_view',map[button.dataset.mt2Form]||'official');
    }
  },true);
  window.addEventListener('error',()=>record('technical_error','application'));
  window.addEventListener('unhandledrejection',()=>record('technical_error','application'));
  window.addEventListener('adc:account-locked',()=>{stop();document.getElementById('adcActivityNotice')?.remove();});
  window.addEventListener('adc:auth-changed',event=>{
    if(['SIGNED_OUT','SIGNED_IN','USER_UPDATED'].includes(event.detail?.event)){
      stop();document.getElementById('adcActivityNotice')?.remove();
      if(event.detail.event!=='SIGNED_OUT')setTimeout(start,0);
    }
  });
  document.addEventListener('DOMContentLoaded',()=>{
    window.adcNavigation?.onNavigate(next=>{if(targets.has(next))record(forms.has(next)?'form_view':'navigation',next);});
    start();
  },{once:true});
  window.adcActivity=Object.freeze({record,stop});
})();
