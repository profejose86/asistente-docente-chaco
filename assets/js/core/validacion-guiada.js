// Máxima universal N.º 1. Revisión transitoria: no escribe valores ni MNC.
(() => {
  let active;
  function create({root, collect, save = () => {}}) {
    let pending, omitted, current, done, total, mode, requestedAction;
    const panel = document.createElement('section');
    panel.className = 'adc-review'; panel.hidden = true;
    panel.setAttribute('role','region'); panel.setAttribute('aria-label','Revisión de datos pendientes');
    panel.setAttribute('aria-live','polite');
    document.body.append(panel);
    let highlighted = [];
    const items = () => collect().filter(item => item.controls?.some(input => input?.isConnected && !input.disabled));
    const remaining = () => items().filter(item => !omitted.has(item.key));
    function clearHighlight() {
      for (const input of highlighted) {
        input.classList.remove('adc-review-missing');
        const description = (input.getAttribute('aria-describedby') || '').split(' ').filter(id => id !== 'adc-review-field-help');
        if (description.length) input.setAttribute('aria-describedby',description.join(' ')); else input.removeAttribute('aria-describedby');
      }
      highlighted = [];
    }
    function finish(result) {
      clearHighlight(); panel.hidden = true; panel.replaceChildren(); mode = null;
      const resolve = pending; pending = null;
      if (active === api) active = null;
      resolve?.(result);
    }
    function element(tag, text) { const node=document.createElement(tag);node.textContent=text;return node; }
    function button(text, action) {
      const node=element('button',text);node.type='button';node.addEventListener('click',action);panel.append(node);return node;
    }
    function position() {
      if (mode !== 'field' || !current) return;
      const input = current.controls.find(input => input.isConnected && !input.disabled);
      if (!input) return;
      const box = input.getBoundingClientRect();
      const width = Math.min(320,innerWidth-24);
      panel.style.width = `${width}px`;
      const paper=input.closest('.adc-bd02-page,#adcSC01Sheet,.adc-ol-paper');
      const paperBox=paper?.getBoundingClientRect();
      if(paperBox && innerWidth-paperBox.right-24>=260){
        panel.style.width=`${Math.min(width,innerWidth-paperBox.right-24)}px`;
        panel.style.left=`${paperBox.right+12}px`;
        panel.style.top=`${Math.max(12,Math.min(innerHeight-panel.offsetHeight-12,box.top))}px`;
        return;
      }
      if(paperBox && paperBox.left-24>=260){
        const sideWidth=Math.min(width,paperBox.left-24);
        panel.style.width=`${sideWidth}px`;
        panel.style.left=`${paperBox.left-sideWidth-12}px`;
        panel.style.top=`${Math.max(12,Math.min(innerHeight-panel.offsetHeight-12,box.top))}px`;
        return;
      }
      panel.style.left = `${Math.max(12,Math.min(innerWidth-width-12,box.left))}px`;
      const height = panel.getBoundingClientRect().height;
      const below = box.bottom+12;
      panel.style.top = `${Math.max(12,Math.min(innerHeight-height-12,below+height < innerHeight-12 ? below : box.top-height-12))}px`;
    }
    function reset(stage) {
      clearHighlight();mode=stage;panel.replaceChildren();panel.removeAttribute('style');
      panel.dataset.adcReviewStage = stage;panel.hidden=false;
    }
    function completed() {
      reset('complete');panel.append(element('h3','Revisión finalizada'),element('p','Terminaste de revisar los datos pendientes. Algunos campos pueden permanecer en blanco.'));
      button(requestedAction==='download'?'Continuar con la descarga':requestedAction==='print'?'Continuar con la impresión':'Ver vista preliminar',()=>finish(true)).focus();
      button('Volver al formulario',()=>finish(false));
    }
    function showNext() {
      const list=remaining();
      if (!list.length) return completed();
      current=list[0]; current.reveal?.(); reset('field');
      total=done+list.length;
      panel.append(element('p',`Campo ${done+1} de ${total}`),element('h3',current.label));
      const help=element('p','Te falta completar este campo');help.id='adc-review-field-help';panel.append(help);
      highlighted=current.controls.filter(input=>input?.isConnected&&!input.disabled);
      for(const input of highlighted){
        input.classList.add('adc-review-missing');
        input.setAttribute('aria-describedby',`${input.getAttribute('aria-describedby')||''} adc-review-field-help`.trim());
      }
      const input=highlighted[0];
      input?.scrollIntoView({block:'center',inline:'nearest'});
      button('Editar',()=>current.controls.find(input=>input.isConnected&&!input.disabled)?.focus({preventScroll:true}));
      button('Guardar y siguiente',()=>{
        save();
        if(remaining().some(item=>item.key===current.key)){
          help.textContent='Este dato todavía está pendiente. Completalo o elegí Seguir igual.';
          current.controls.find(input=>input.isConnected&&!input.disabled)?.focus({preventScroll:true});return;
        }
        done++;showNext();
      });
      button('Seguir igual',()=>{omitted.add(current.key);done++;showNext();});
      button('Cancelar',()=>finish(false));
      position();input?.focus({preventScroll:true});
    }
    function summary() {
      const list=items();
      if(!list.length)return finish(true);
      reset('summary');panel.append(element('h3','Hay datos pendientes'),element('p',`Encontramos ${list.length} ${list.length===1?'campo incompleto':'campos incompletos'}. Podés revisarlos ahora o continuar con los espacios en blanco.`));
      panel.append(element('small','Un borrador incompleto no implica validación administrativa oficial.'));
      button('Revisar pendientes',showNext).focus();
      button('Continuar igual',()=>finish(true)).dataset.adcReviewContinue='';
      button('Cancelar',()=>finish(false));
    }
    const api={
      review({guided=false,action='preview'}={}) {
        active?.cancel();omitted=new Set();done=0;total=items().length;active=api;
        requestedAction=action;
        return new Promise(resolve=>{pending=resolve;if(!total)finish(true);else if(guided)showNext();else summary();});
      },
      cancel:()=>finish(false)
    };
    panel.addEventListener('keydown',event=>{if(event.key==='Escape')finish(false);});
    root.addEventListener('keydown',event=>{if(pending&&event.key==='Escape')finish(false);});
    root.addEventListener('input',()=>{if(mode==='field')position();});
    root.addEventListener('change',()=>{
      if(mode==='field' && !remaining().some(item=>item.key===current.key)) {
        const help=panel.querySelector('#adc-review-field-help');if(help)help.textContent='Dato actualizado. Podés guardar y pasar al siguiente.';
      }
    });
    const observer=new MutationObserver(()=>{if(pending && (root.hidden || root.closest('.hide')))finish(false);});
    for(let parent=root;parent&&parent!==document.body;parent=parent.parentElement)observer.observe(parent,{attributes:true,attributeFilter:['class','hidden']});
    window.addEventListener('resize',position);window.addEventListener('scroll',position,true);
    return api;
  }
  function controls(root) {
    const groups=new Map();
    for(const input of root.querySelectorAll('input,select,textarea')) {
      if(input.disabled || input.type==='hidden' || input.closest('[hidden],.hide') || input.hasAttribute('data-adc-mnc-marked') || !input.required)continue;
      const key=input.name||input.id;
      const missing=['radio','checkbox'].includes(input.type) ? ![...root.querySelectorAll('input')].some(other=>other.name===input.name&&other.checked) : !input.value.trim();
      if(!missing)continue;
      if(!groups.has(key))groups.set(key,{key,label:input.getAttribute('aria-label')||input.labels?.[0]?.textContent.trim()||key,controls:[]});
      groups.get(key).controls.push(input);
    }
    return [...groups.values()];
  }
  // Bloqueo estricto optativo: cada formulario conserva sus propias reglas.
  function createBlocking({root,collect,save=()=>{},presentation='card'}) {
    const modal=presentation==='dialog';
    const panel=document.createElement(modal?'dialog':'aside');
    panel.className='adc-pending-card';panel.hidden=true;panel.setAttribute('role',modal?'alertdialog':'alert');
    if(modal)panel.dataset.adcCentered='';
    panel.setAttribute('aria-label','Datos que impiden generar el documento');document.body.append(panel);
    let marked=new Set(),attempted=false,dismissed=false,returnFocus=null;
    function hide(){if(modal&&panel.open)panel.close();panel.hidden=true;}
    function clear(input){input.classList.remove('adc-pending-field','adc-pending-pulse');input.removeAttribute('aria-invalid');input.removeAttribute('data-adc-pending-message');marked.delete(input);}
    function refresh(focus=false){
      const items=collect(),current=new Set(items.flatMap(item=>item.controls||[]));
      for(const input of [...marked])if(!current.has(input))clear(input);
      panel.replaceChildren();
      if(!items.length){hide();if(modal)dismissed=true;return true;}
      panel.hidden=dismissed;
      const title=document.createElement('strong');title.textContent='Revisá estos datos para continuar';panel.append(title);
      const list=document.createElement('ol');panel.append(list);
      for(const item of items){
        const li=document.createElement('li'),link=document.createElement('button');link.type='button';link.textContent=item.message||item.label;
        const reveal=(close=true)=>{
          if(close){dismissed=true;hide();}
          item.reveal?.();const input=item.controls?.find(node=>!node.disabled);
          if(!input)return;
          for(let parent=input.parentElement;parent;parent=parent.parentElement)if(parent.tagName==='DETAILS')parent.open=true;
          input.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});input.focus({preventScroll:true});
        };
        link.addEventListener('click',()=>reveal());li.append(link);
        if(item.profile){const profile=document.createElement('button');profile.type='button';profile.textContent='Corregir en Mi perfil docente';profile.onclick=()=>{dismissed=true;hide();save();item.profile()};li.append(profile)}
        list.append(li);
        for(const input of item.controls||[]){
          if(input.disabled)continue;
          input.classList.add('adc-pending-field');input.setAttribute('aria-invalid','true');input.dataset.adcPendingMessage=item.message||item.label;
          if(focus){input.classList.remove('adc-pending-pulse');void input.offsetWidth;input.classList.add('adc-pending-pulse');setTimeout(()=>input.classList.remove('adc-pending-pulse'),2000)}
          marked.add(input);
        }
        if(focus&&item===items[0]&&!modal)reveal(false);
      }
      {
        const actions=document.createElement('div');actions.className='adc-pending-actions';
        const correct=document.createElement('button');correct.type='button';correct.textContent='Ir a corregir';correct.onclick=()=>list.querySelector('li button')?.click();
        const cancel=document.createElement('button');cancel.type='button';cancel.textContent='Cancelar';cancel.onclick=()=>{api.cancel();returnFocus?.focus?.({preventScroll:true});};
        actions.append(correct,cancel);panel.append(actions);
        if(modal&&!dismissed){if(!panel.open)panel.showModal();if(focus)correct.focus();}
      }
      return false;
    }
    const api={check(){attempted=true;dismissed=false;returnFocus=document.activeElement;save();return refresh(true)},refresh(){if(attempted)refresh()},cancel(){attempted=false;hide();for(const input of [...marked])clear(input)},panel,
      notify({message,actions=[]}){
        api.cancel();returnFocus=document.activeElement;panel.replaceChildren();
        const text=document.createElement('p');text.textContent=message;panel.append(text);
        const row=document.createElement('div');row.className='adc-pending-actions';panel.append(row);
        for(const choice of actions.length?actions:[{label:'Entendido'}]){
          const button=document.createElement('button');button.type='button';button.textContent=choice.label;
          button.onclick=()=>{hide();if(choice.run)choice.run();else returnFocus?.focus?.({preventScroll:true});};row.append(button);
        }
        panel.hidden=false;if(modal&&!panel.open)panel.showModal();row.querySelector('button')?.focus();
      }
    };
    if(modal)panel.addEventListener('cancel',event=>{event.preventDefault();api.cancel();returnFocus?.focus?.({preventScroll:true});});
    window.addEventListener('adc:account-locked',()=>api.cancel());
    root.addEventListener('input',()=>api.refresh());root.addEventListener('change',()=>api.refresh());
    const observer=new MutationObserver(()=>{if(root.hidden||root.closest('.hide'))api.cancel()});
    observer.observe(root,{attributes:true,attributeFilter:['class','hidden']});
    return api;
  }
  // Motor central de inconsistencias (Etapa 2/6): sólo lógica interna, sin UI.
  // Decisión de estado: status usa 'pending' | 'reviewed' | 'resolved'; la condición
  // de bloqueo se expresa ortogonalmente mediante blocksFinalization para no confundir
  // ciclo de vida con gravedad o bloqueo de salida. A nivel documental/importación,
  // canFinalize() e inspectBackup()/getLastImportResult() devuelven status: 'blocked'.
  const REVIEW_STORAGE_KEY='adc_inconsistencies_reviews_v1';
  const REVIEW_TTL_MS=24*60*60*1000;
  const DAY_NAMES=['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo'];
  const EMPTY_MAP=()=>new Map();
  let lastActiveMap=EMPTY_MAP();
  let lastMetaMap=EMPTY_MAP();
  let resolvedMap=EMPTY_MAP();
  let reviewsCache=null;
  let reviewsScope=null;
  let lastImportResult=null;

  const currentScope=()=>String(window.adcUserStorage?.scope?.()||'local');
  const clonePublic=item=>({...item});
  const toNullStr=v=>v===undefined||v===null||String(v).trim()===''?null:String(v).trim();
  const fieldVal=id=>String(document.getElementById(id)?.value??'').trim();

  function loadReviews(){
    const scope=currentScope();
    if(reviewsCache&&reviewsScope===scope)return reviewsCache;
    reviewsScope=scope;
    reviewsCache=EMPTY_MAP();
    try{
      const raw=sessionStorage.getItem(REVIEW_STORAGE_KEY);
      if(!raw)return reviewsCache;
      const parsed=JSON.parse(raw);
      if(parsed?.version!==1||!parsed.items||typeof parsed.items!=='object')return reviewsCache;
      const now=Date.now();
      for(const [id,rec] of Object.entries(parsed.items)){
        if(!rec||typeof rec!=='object'||rec.scope!==scope)continue;
        if(typeof rec.fingerprint!=='string'||!Number.isFinite(rec.expiresAt)||rec.expiresAt<=now)continue;
        reviewsCache.set(id,{fingerprint:rec.fingerprint,confirmedAt:rec.confirmedAt,expiresAt:rec.expiresAt,scope});
      }
    }catch{}
    return reviewsCache;
  }

  function saveReviews(){
    const scope=currentScope();
    try{
      const all=JSON.parse(sessionStorage.getItem(REVIEW_STORAGE_KEY)||'{"version":1,"items":{}}');
      const items=(all?.version===1&&all.items&&typeof all.items==='object')?{...all.items}:{};
      const now=Date.now();
      for(const [id,rec] of Object.entries(items)){
        if(!rec||rec.scope===scope||!Number.isFinite(rec.expiresAt)||rec.expiresAt<=now)delete items[id];
      }
      for(const [id,rec] of loadReviews().entries()){
        if(rec.expiresAt>now)items[id]=rec;
      }
      if(Object.keys(items).length)sessionStorage.setItem(REVIEW_STORAGE_KEY,JSON.stringify({version:1,items}));
      else sessionStorage.removeItem(REVIEW_STORAGE_KEY);
    }catch{}
  }

  function makeRecord(raw){
    const severity=['error','warning','info'].includes(raw.severity)?raw.severity:'warning';
    const reviewable=severity==='warning'?raw.reviewable!==false:false;
    const blocksFinalization=severity==='error'?true:Boolean(raw.blocksFinalization);
    const canContinueEditing=raw.canContinueEditing!==false;
    const record={
      id:String(raw.id),
      code:String(raw.code),
      severity,
      status:['pending','reviewed','resolved'].includes(raw.status)?raw.status:'pending',
      title:String(raw.title||raw.code),
      message:String(raw.message||''),
      source:String(raw.source||'perfil'),
      institutionId:toNullStr(raw.institutionId),
      entryId:toNullStr(raw.entryId),
      fieldId:toNullStr(raw.fieldId),
      formId:toNullStr(raw.formId),
      ruleId:String(raw.ruleId||raw.code),
      reviewable,
      canContinueEditing,
      blocksFinalization
    };
    const meta={
      fingerprint:String(raw.fingerprint??`${record.id}|${record.code}|${record.message}`),
      institutionIds:Array.isArray(raw.institutionIds)?raw.institutionIds.map(String):record.institutionId?[record.institutionId]:[],
      entryIds:Array.isArray(raw.entryIds)?raw.entryIds.map(String):record.entryId?[record.entryId]:[],
      externalAck:Boolean(raw.externalAck),
      relatedGroup:String(raw.relatedGroup||record.entryId||(record.institutionId?`inst:${record.institutionId}`:(record.formId||record.source)))
    };
    return {record,meta};
  }

  function safeQuantity(value){
    if(typeof adcProfileQuantity==='function')return adcProfileQuantity(value);
    if(typeof value!=='number'&&typeof value!=='string')return null;
    const s=String(value).trim();
    if(s===''||!/^\d+(?:\.0+)?$/.test(s))return null;
    const n=Number(s);
    return Number.isSafeInteger(n)&&n>=0?n:null;
  }

  function safeScheduleValid(schedule){
    if(typeof adcProfileScheduleValid==='function')return adcProfileScheduleValid(schedule);
    return Array.isArray(schedule)&&schedule.length===7&&Array.from(schedule).every(v=>safeQuantity(v)!==null);
  }

  function safeNormalizeDate(value){
    if(typeof djNormalizePeriodDate==='function')return djNormalizePeriodDate(value);
    const text=String(value||'').trim();
    if(!text)return '';
    const iso=/^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
    const local=/^(\d{2})\/(\d{2})\/(\d{4})$/.exec(text);
    if(!iso&&!local)return null;
    const y=Number(iso?iso[1]:local[3]),m=Number(iso?iso[2]:local[2]),d=Number(iso?iso[3]:local[1]);
    const dt=new Date(0);dt.setUTCHours(0,0,0,0);dt.setUTCFullYear(y,m-1,d);
    if(y<1||y>9999||dt.getUTCFullYear()!==y||dt.getUTCMonth()!==m-1||dt.getUTCDate()!==d)return null;
    return `${String(y).padStart(4,'0')}-${String(m).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
  }

  function safePeriodIssue(period){
    if(typeof adcProfilePeriodIssue==='function')return adcProfilePeriodIssue(period);
    const from=safeNormalizeDate(period?.desde),until=safeNormalizeDate(period?.hasta);
    if(from===null||until===null)return 'Ingresá fechas laborales reales.';
    if(from&&until&&until<from)return 'La fecha de baja no puede ser anterior a la fecha de alta.';
    return '';
  }

  function safeCivilDateNotFuture(raw){
    const text=String(raw||'').trim();
    if(!text)return true;
    const iso=safeNormalizeDate(text);
    if(!iso)return false;
    const [y,m,d]=iso.split('-').map(Number);
    const dt=new Date(y,m-1,d),now=new Date(),today=new Date(now.getFullYear(),now.getMonth(),now.getDate());
    return dt<=today;
  }

  function safeEntryLabel(entry,idx){
    const label=entry?.type==='cargo'?String(entry.cargoName||'').trim():String(entry?.subject||'').trim();
    return label||`cargo/asignatura ${idx+1}`;
  }

  function buildEntryRef(uid,instId,entryIdx,uidCounts){
    const cleanUid=String(uid||'').trim();
    return cleanUid&&uidCounts.get(cleanUid)===1?cleanUid:`${cleanUid||'sin-uid'}@${instId}.${entryIdx}`;
  }

  function collectProfileIssues(out){
    const dni=fieldVal('dni');
    if(dni&&typeof adcPersonalValid==='function'&&!adcPersonalValid(dni,7,8)){
      out.push(makeRecord({
        id:'perfil:PROFILE_DNI_INVALID:dni',
        code:'PROFILE_DNI_INVALID',
        severity:'error',
        title:'DNI con formato inválido',
        message:'El DNI ingresado debe contener entre 7 y 8 dígitos.',
        source:'perfil',
        fieldId:'dni',
        ruleId:'PROFILE_DNI_FORMAT',
        fingerprint:dni,
        relatedGroup:'perfil:identidad'
      }));
    }
    const birth=fieldVal('perfilNacimiento');
    if(birth&&typeof adcBirthDate==='function'&&!adcBirthDate(birth)){
      out.push(makeRecord({
        id:'perfil:PROFILE_BIRTHDATE_INVALID:perfilNacimiento',
        code:'PROFILE_BIRTHDATE_INVALID',
        severity:'error',
        title:'Fecha de nacimiento inválida',
        message:'Revisá la fecha de nacimiento: debe ser una fecha real (dd/mm/aaaa) y no futura.',
        source:'perfil',
        fieldId:'perfilNacimiento',
        ruleId:'PROFILE_BIRTHDATE_VALID',
        fingerprint:birth,
        relatedGroup:'perfil:identidad'
      }));
    }
    const clase=fieldVal('perfilClase');
    if(clase&&typeof adcPersonalValid==='function'&&!adcPersonalValid(clase,4)){
      out.push(makeRecord({
        id:'perfil:PROFILE_CLASE_INVALID:perfilClase',
        code:'PROFILE_CLASE_INVALID',
        severity:'error',
        title:'Año de nacimiento inválido',
        message:'Revisá el año de nacimiento (clase): debe tener 4 dígitos.',
        source:'perfil',
        fieldId:'perfilClase',
        ruleId:'PROFILE_CLASE_FORMAT',
        fingerprint:clase,
        relatedGroup:'perfil:identidad'
      }));
    }
    const start=fieldVal('perfilInicioActividad');
    if(start&&!safeCivilDateNotFuture(start)){
      out.push(makeRecord({
        id:'perfil:PROFILE_START_DATE_INVALID:perfilInicioActividad',
        code:'PROFILE_START_DATE_INVALID',
        severity:'error',
        title:'Inicio de actividad inválido',
        message:'La fecha de inicio de actividad debe ser real y no posterior a la fecha actual.',
        source:'perfil',
        fieldId:'perfilInicioActividad',
        ruleId:'PROFILE_START_DATE_VALID',
        fingerprint:start,
        relatedGroup:'perfil:antiguedad'
      }));
    }
    const domicilio=fieldVal('perfilDomicilio'),numeroCalle=fieldVal('perfilNumeroCalle');
    if(domicilio&&!/\d/.test(domicilio)&&!numeroCalle){
      out.push(makeRecord({
        id:'perfil:PROFILE_ADDRESS_NUMBER_OPTIONAL:perfilNumeroCalle',
        code:'PROFILE_ADDRESS_NUMBER_OPTIONAL',
        severity:'info',
        title:'Número de calle opcional sin cargar',
        message:'El domicilio no incluye número de calle. Verificá si tu establecimiento lo requiere.',
        source:'perfil',
        fieldId:'perfilNumeroCalle',
        ruleId:'PROFILE_ADDRESS_NUMBER_INFO',
        fingerprint:`${domicilio}|${numeroCalle}`,
        relatedGroup:'perfil:domicilio'
      }));
    }
    const titulo=fieldVal('perfilTitulo'),registro=fieldVal('perfilRegistro');
    if(titulo&&!registro){
      out.push(makeRecord({
        id:'perfil:PROFILE_REGISTRO_OPTIONAL:perfilRegistro',
        code:'PROFILE_REGISTRO_OPTIONAL',
        severity:'info',
        title:'N.º de registro pendiente opcional',
        message:'Podés cargar el N.º de registro del título en Mi perfil docente cuando lo tengas disponible.',
        source:'perfil',
        fieldId:'perfilRegistro',
        ruleId:'PROFILE_REGISTRO_INFO',
        fingerprint:`${titulo}|${registro}`,
        relatedGroup:'perfil:titulo'
      }));
    }
  }

  function collectInstitutionIssuesFromList(institutions,out,{source='instituciones',includeInfo=true}={}){
    const list=Array.isArray(institutions)?institutions:[];
    const uidCounts=new Map();
    const uidOccurrences=new Map();
    list.forEach((school,sIdx)=>{
      const instId=String(school?.id??(sIdx+1));
      (school?.entries||[]).forEach((entry,eIdx)=>{
        const uid=String(entry?.djUid??'').trim();
        if(!uid)return;
        uidCounts.set(uid,(uidCounts.get(uid)||0)+1);
        if(!uidOccurrences.has(uid))uidOccurrences.set(uid,[]);
        uidOccurrences.get(uid).push({instId,instName:String(school?.name||'sin nombre'),eIdx,label:safeEntryLabel(entry,eIdx)});
      });
    });

    // F04: identificadores djUid duplicados (dentro de la misma institución o entre instituciones).
    for(const [uid,occ] of uidOccurrences.entries()){
      if(occ.length<2)continue;
      const where=occ.map(item=>`${item.instName} (${item.label}, pos. ${item.eIdx+1})`).join('; ');
      out.push(makeRecord({
        id:`${source}:ENTRY_DUPLICATE_UID:${uid}`,
        code:'ENTRY_DUPLICATE_UID',
        severity:'error',
        title:'Identificación de cargo repetida',
        message:`Dos o más cargos/asignaturas comparten la misma identificación interna (${where}). Revisá el respaldo antes de continuar.`,
        source,
        institutionId:occ[0].instId,
        institutionIds:[...new Set(occ.map(item=>item.instId))],
        entryId:uid,
        fieldId:`entry:${uid}:djUid`,
        formId:null,
        ruleId:'F04_UNIQUE_UID',
        fingerprint:occ.map(item=>`${item.instId}:${item.eIdx}`).sort().join('|'),
        relatedGroup:`uid:${uid}`
      }));
    }

    list.forEach((school,sIdx)=>{
      const instId=String(school?.id??(sIdx+1));
      const schoolName=String(school?.name||'').trim();
      if(includeInfo&&schoolName&&!String(school?.office||'').trim()){
        out.push(makeRecord({
          id:`${source}:INSTITUTION_OFFICE_OPTIONAL:inst:${instId}:office`,
          code:'INSTITUTION_OFFICE_OPTIONAL',
          severity:'info',
          title:'Código de oficina sin cargar',
          message:`El código de oficina de «${schoolName}» está vacío. Podés completarlo cuando tu institución te lo indique.`,
          source,
          institutionId:instId,
          fieldId:`inst:${instId}:office`,
          formId:null,
          ruleId:'INSTITUTION_OFFICE_INFO',
          fingerprint:`${instId}|${schoolName}|`,
          relatedGroup:`inst:${instId}`
        }));
      }
      (school?.entries||[]).forEach((entry,eIdx)=>{
        const uid=String(entry?.djUid??'').trim();
        const entryRef=buildEntryRef(uid,instId,eIdx,uidCounts);
        const label=safeEntryLabel(entry,eIdx);
        const prefix=source==='respaldos'?`Institución ${sIdx+1} (${schoolName||'sin nombre'}), ${label} (posición ${eIdx+1}): `:(`${label} — `);

        // F02: estructura y cantidades semanales de schedule.
        if(!Array.isArray(entry?.schedule)||entry.schedule.length!==7){
          out.push(makeRecord({
            id:`${source}:ENTRY_SCHEDULE_STRUCTURE_INVALID:${entryRef}`,
            code:'ENTRY_SCHEDULE_STRUCTURE_INVALID',
            severity:'error',
            title:'Estructura semanal incompleta',
            message:`${prefix}Ingresá una cantidad válida, entera y no negativa para los 7 días de la semana.`,
            source,
            institutionId:instId,
            entryId:uid||null,
            fieldId:`entry:${entryRef}:schedule`,
            formId:null,
            ruleId:'F02_SCHEDULE_ARRAY',
            fingerprint:JSON.stringify(entry?.schedule??null),
            relatedGroup:uid||`inst:${instId}:entry:${eIdx}`
          }));
        }else{
          for(let d=0;d<7;d++){
            const rawVal=entry.schedule[d];
            if(safeQuantity(rawVal)!==null)continue;
            const isEmpty=rawVal===undefined||rawVal===null||String(rawVal).trim()==='';
            const code=isEmpty?'ENTRY_SCHEDULE_INCOMPLETE':'ENTRY_SCHEDULE_INVALID';
            const dayName=DAY_NAMES[d]||`Día ${d+1}`;
            out.push(makeRecord({
              id:`${source}:${code}:${entryRef}:schedule:${d}`,
              code,
              severity:'error',
              title:isEmpty?'Cantidad de horas o días sin completar':'Cantidad semanal inválida',
              message:isEmpty
                ?`${prefix}Completá la cantidad de ${dayName} con un número entero no negativo.`
                :`${prefix}La cantidad declarada para ${dayName} debe ser un número entero no negativo (sin texto, negativos ni decimales).`,
              source,
              institutionId:instId,
              entryId:uid||null,
              fieldId:`entry:${entryRef}:schedule:${d}`,
              formId:null,
              ruleId:isEmpty?'F02_SCHEDULE_EMPTY':'F02_SCHEDULE_QUANTITY',
              fingerprint:`${d}|${typeof rawVal}|${String(rawVal)}`,
              relatedGroup:uid||`inst:${instId}:entry:${eIdx}`
            }));
          }
        }

        // F03 y F01: fechas civiles, orden cronológico y vigencia laboral.
        const periods=Array.isArray(entry?.djPeriods)?entry.djPeriods:[];
        let hasPeriodError=false;
        let hasUncertainPeriod=false;
        periods.forEach((p,pIdx)=>{
          const periodRef=toNullStr(p?.id)||`p${pIdx}`;
          const from=safeNormalizeDate(p?.desde),until=safeNormalizeDate(p?.hasta);
          const issue=safePeriodIssue(p);
          if(issue){
            hasPeriodError=true;
            const invalidDate=(from===null||until===null);
            const code=invalidDate?'ENTRY_PERIOD_DATE_INVALID':'ENTRY_PERIOD_INVERTED';
            const targetField=from===null?'desde':'hasta';
            out.push(makeRecord({
              id:`${source}:${code}:${entryRef}:period:${periodRef}`,
              code,
              severity:'error',
              title:invalidDate?'Fecha laboral inexistente o inválida':'Período laboral invertido',
              message:`${prefix}Período ${pIdx+1}: ${issue}`,
              source,
              institutionId:instId,
              entryId:uid||null,
              fieldId:`entry:${entryRef}:period:${periodRef}:${targetField}`,
              formId:null,
              ruleId:invalidDate?'F03_CIVIL_DATE':'F03_PERIOD_ORDER',
              fingerprint:JSON.stringify({desde:p?.desde??'',hasta:p?.hasta??'',modo:p?.modo??''}),
              relatedGroup:uid||`inst:${instId}:entry:${eIdx}`
            }));
            return;
          }
          const missingFrom=!from;
          const missingUntil=!until&&p?.modo==='fecha';
          const unknownEnd=!until&&!['continua','sin-termino'].includes(p?.modo);
          if(missingFrom||missingUntil||unknownEnd)hasUncertainPeriod=true;
        });

        if(source!=='respaldos'&&!hasPeriodError&&(!periods.length||hasUncertainPeriod)){
          const lastIdx=Math.max(0,periods.length-1);
          const lastP=periods[lastIdx]||null;
          const periodRef=toNullStr(lastP?.id)||`p${lastIdx}`;
          const targetField=!lastP||!safeNormalizeDate(lastP.desde)?'desde':'hasta';
          out.push(makeRecord({
            id:`${source}:ENTRY_EMPLOYMENT_UNCERTAIN:${entryRef}`,
            code:'ENTRY_EMPLOYMENT_UNCERTAIN',
            severity:'warning',
            title:'Vigencia laboral por revisar',
            message:`${label} — No se pudo confirmar la fecha de alta o la vigencia de este cargo. Los datos se conservaron; revisá sus períodos laborales.`,
            source,
            institutionId:instId,
            entryId:uid||null,
            fieldId:`entry:${entryRef}:period:${periodRef}:${targetField}`,
            formId:null,
            ruleId:'F01_EMPLOYMENT_PERIOD_INCOMPLETE',
            fingerprint:JSON.stringify(periods.map(p=>[p?.id||'',p?.desde||'',p?.hasta||'',p?.modo||''])),
            relatedGroup:uid||`inst:${instId}:entry:${eIdx}`
          }));
        }
      });
    });
    return {uidCounts,uidOccurrences};
  }

  function collectDJ01Issues(out,{uidCounts}={}){
    const selectedEntries=(typeof djEntries==='function'&&typeof djSelected==='function')
      ?djEntries().filter(djSelected)
      :[];
    const selectedKeys=new Set(selectedEntries.map(x=>x.key));
    const entryInstMap=new Map(selectedEntries.map(x=>[x.key,String(x.i.id)]));

    // 1. Conflictos horarios existentes (reutiliza adcDJ01Conflicts.getAll sin duplicar algoritmos).
    if(window.adcDJ01Conflicts?.getAll){
      let list=[];
      try{list=window.adcDJ01Conflicts.getAll()||[];}catch{}
      const codeMap={
        invalid:'SCHEDULE_INTERVAL_INVALID',
        overlap:'SCHEDULE_OVERLAP',
        duration:'SCHEDULE_INTERVAL_DURATION',
        duplicate:'SCHEDULE_INTERVAL_DUPLICATE',
        gap:'SCHEDULE_INTERVAL_GAP'
      };
      const titleMap={
        invalid:'Horario inválido para corregir',
        overlap:'Superposición de horarios detectada',
        duration:'Duración de hora cátedra para revisar',
        duplicate:'Posible intervalo duplicado',
        gap:'Separación prolongada entre intervalos'
      };
      for(const c of list){
        const code=codeMap[c.type]||'SCHEDULE_CONFLICT';
        const isInvalid=c.type==='invalid';
        const endA=`${c.a?.uid??''}.${c.a?.index??0}`;
        const endB=`${c.b?.uid??''}.${c.b?.index??0}`;
        const ends=[endA,endB].sort().join('|');
        const stableId=isInvalid
          ?`dj01:${code}:day${c.day}:${endA}`
          :`dj01:${code}:day${c.day}:${ends}`;
        const uid=toNullStr(c.a?.uid);
        const dayName=DAY_NAMES[c.day]||`Día ${Number(c.day)+1}`;
        const msgMap={
          invalid:`El intervalo ${c.a?.aLabel||''} del ${dayName} tiene un error: ${c.reason||'la salida debe ser posterior a la entrada.'}`,
          overlap:`Se detectó una superposición de ${c.minutes} minutos entre intervalos del ${dayName}.`,
          duration:`El intervalo ${c.a?.aLabel||''} dura ${c.minutes} minutos; se esperan 40 minutos.`,
          duplicate:`El intervalo ${c.a?.aLabel||''} aparece dos veces en el mismo cargo y día (${dayName}).`,
          gap:`Hay ${c.minutes} minutos de separación entre intervalos del ${dayName}.`
        };
        const affectedInstIds=[...new Set([c.a?.uid,c.b?.uid].map(k=>entryInstMap.get(k)).filter(Boolean))];
        const affectedEntryIds=[...new Set([c.a?.uid,c.b?.uid].filter(Boolean).map(String))];
        out.push(makeRecord({
          id:stableId,
          code,
          severity:isInvalid?'error':'warning',
          title:titleMap[c.type]||'Advertencia de horarios',
          message:msgMap[c.type]||'Revisá los intervalos horarios cargados.',
          source:'dj01',
          institutionId:uid?(entryInstMap.get(uid)||null):null,
          institutionIds:affectedInstIds,
          entryId:uid,
          entryIds:affectedEntryIds,
          fieldId:uid?`entry:${uid}:interval:${c.a?.index??0}:${isInvalid?'end':'start'}`:null,
          formId:'dj01',
          ruleId:`DJ01_CONFLICT_${String(c.type||'unknown').toUpperCase()}`,
          fingerprint:`${c.day}|${c.a?.uid}@${c.a?.index}:${c.a?.signature||''}|${c.b?.uid}@${c.b?.index}:${c.b?.signature||''}|${c.minutes}`,
          externalAck:!isInvalid&&Boolean(window.adcDJ01Conflicts.isAcknowledged?.(c.id)),
          relatedGroup:`dj01:day:${c.day}:${uid||'general'}`
        }));
      }
    }

    // 2. Diferencias H entre horas cátedra declaradas e intervalos (reutiliza adcDJ01Guide.getIssues).
    if(window.adcDJ01Guide?.getIssues){
      let hours=[];
      try{hours=window.adcDJ01Guide.getIssues()?.hours||[];}catch{}
      for(const h of hours){
        const dayName=DAY_NAMES[h.day]||`Día ${Number(h.day)+1}`;
        out.push(makeRecord({
          id:`dj01:SCHEDULE_HOURS_MISMATCH:${h.uid}:day${h.day}`,
          code:'SCHEDULE_HOURS_MISMATCH',
          severity:'warning',
          title:'Diferencia en horas cátedra declaradas',
          message:`${dayName}: declaraste ${h.declared} hora(s) cátedra (${h.declared*40} min) y los intervalos completos suman ${h.actual} min (${h.completed}/${h.count} completos).`,
          source:'dj01',
          institutionId:toNullStr(h.inst),
          entryId:toNullStr(h.uid),
          fieldId:`entry:${h.uid}:schedule:${h.day}`,
          formId:'dj01',
          ruleId:'DJ01_DECLARED_VS_INTERVALS',
          fingerprint:`${h.declared}|${h.count}|${h.completed}|${h.actual}`,
          relatedGroup:String(h.uid)
        }));
      }
    }

    // 3. Traslado transitorio en DJ-01 cuando ese modo está activo.
    if(typeof adcDjTransferMode==='function'&&adcDjTransferMode()&&typeof adcTransferIssues==='function'){
      for(const message of adcTransferIssues()){
        const inverted=/finalizaci[oó]n/i.test(message);
        const code=inverted?'DJ01_TRANSFER_DATE_INVERTED':'DJ01_TRANSFER_INCOMPLETE';
        out.push(makeRecord({
          id:`dj01:${code}:transfer`,
          code,
          severity:'error',
          title:inverted?'Fecha de finalización de traslado inválida':'Datos de traslado transitorio incompletos',
          message,
          source:'dj01',
          fieldId:inverted?'adcTransferForm:until':'adcTransferForm:destination',
          formId:'dj01',
          ruleId:'DJ01_TRANSFER_RULES',
          fingerprint:JSON.stringify(typeof adcTransferDraft==='object'&&adcTransferDraft?adcTransferDraft:message),
          relatedGroup:'dj01:transfer'
        }));
      }
    }

    // 4. Campos pendientes no bloqueantes de DJ-01 (reutiliza djReviewPending sin duplicar F02-F04).
    if(typeof djReviewPending==='function'){
      let pending=[];
      try{pending=djReviewPending()||[];}catch{}
      const existingDniError=out.some(x=>x.record.code==='PROFILE_DNI_INVALID');
      const uncertainEntries=new Set(out.filter(x=>x.record.code==='ENTRY_EMPLOYMENT_UNCERTAIN'&&x.record.entryId).map(x=>x.record.entryId));
      const periodErrorEntries=new Set(out.filter(x=>['ENTRY_PERIOD_DATE_INVALID','ENTRY_PERIOD_INVERTED'].includes(x.record.code)&&x.record.entryId).map(x=>x.record.entryId));
      const fieldIdFallback={
        'apellido-nombres':'dj01-p2-apellido',
        dni:'dj01-p2-dni',
        sexo:'dj01-p2-sexo',
        clase:'dj01-p2-clase',
        domicilio:'dj01-p2-domicilio',
        presentada:'dj01-p2-presentada',
        lugar:'dj01-p2-lugar',
        fecha:'dj01-p2-fecha',
        cargos:'djCargoList'
      };
      for(const item of pending){
        if(item.blocking)continue;
        if(item.key==='dni'&&existingDniError)continue;
        const desdeMatch=/^(.+)\.desde$/.exec(String(item.key||''));
        if(desdeMatch){
          const uid=desdeMatch[1];
          if(!selectedKeys.has(uid)||uncertainEntries.has(uid)||periodErrorEntries.has(uid))continue;
        }
        const code=item.key==='cargos'?'DJ01_NO_ENTRIES_SELECTED':'DJ01_FIELD_PENDING';
        const resolvedFieldId=item.fieldId||fieldIdFallback[item.key]||(desdeMatch?`entry:${desdeMatch[1]}:period:0:desde`:item.key);
        const entryId=desdeMatch?desdeMatch[1]:null;
        const instId=entryId?(entryInstMap.get(entryId)||null):null;
        const uniqueKey=desdeMatch?`${buildEntryRef(entryId,instId||'0',0,uidCounts||new Map())}.desde`:item.key;
        out.push(makeRecord({
          id:`dj01:${code}:${uniqueKey}`,
          code,
          severity:'warning',
          title:item.label||'Dato pendiente en DJ-01',
          message:item.message||`${item.label||item.key} — Falta completar.`,
          source:'dj01',
          institutionId:instId,
          entryId,
          fieldId:resolvedFieldId,
          formId:'dj01',
          ruleId:item.key==='cargos'?'DJ01_MIN_ENTRY':'DJ01_PENDING_FIELD',
          fingerprint:`${item.key}|${item.message||''}`,
          relatedGroup:entryId||'dj01:hoja2'
        }));
      }
    }
  }

  function resolveDL01Context(explicitContext=null){
    const ctx=explicitContext&&typeof explicitContext==='object'?explicitContext:null;
    const institutions=typeof inst!=='undefined'&&Array.isArray(inst)?inst:[];
    const institutionId=ctx?String(ctx.institutionId??''):fieldVal('escuelaSelect');
    const desde=ctx?String(ctx.desde??''):fieldVal('desde');
    const hasta=ctx?String(ctx.hasta??''):fieldVal('hasta');
    const reason=ctx?.reason||(typeof selected==='string'?selected:'');
    const pago=ctx?.pago||fieldVal('pago')||'con';
    const explicit=Boolean(ctx||institutionId||desde||hasta);
    const school=institutions.find(i=>String(i.id)===institutionId)||null;
    let dueloRelation=ctx?.dueloRelation||null;
    if(!dueloRelation&&reason==='Duelo'&&typeof adcDueloRelation==='function'){
      try{dueloRelation=adcDueloRelation()||null;}catch{}
    }
    return {explicit,institutionId,school,desde,hasta,reason,pago,dueloRelation};
  }

  function collectDL01Issues(out,explicitContext=null){
    const ctx=resolveDL01Context(explicitContext);
    if(!ctx.explicit)return ctx;
    const {institutionId,school,desde,hasta,reason,pago,dueloRelation}=ctx;
    const parseDate=typeof date==='function'?date:v=>safeNormalizeDate(v);
    const nombre=fieldVal('nombre'),dni=fieldVal('dni');
    if(!nombre||!(typeof adcPersonalValid==='function'?adcPersonalValid(dni,7,8):dni.replace(/\D/g,'').length>=7)){
      out.push(makeRecord({
        id:'dl01:DL01_IDENTITY_REQUIRED:perfil',
        code:'DL01_IDENTITY_REQUIRED',
        severity:'error',
        title:'Faltan datos de identidad para DL-01',
        message:'Faltan nombre o DNI válidos en Mi perfil docente.',
        source:'dl01',
        institutionId:school?String(school.id):(institutionId||null),
        fieldId:!nombre?'nombre':'dni',
        formId:'dl01',
        ruleId:'DL01_IDENTITY',
        fingerprint:`${nombre}|${dni}`,
        relatedGroup:'dl01:identidad'
      }));
    }
    if(!school||!String(school.name||'').trim()){
      out.push(makeRecord({
        id:'dl01:DL01_INSTITUTION_REQUIRED:escuelaSelect',
        code:'DL01_INSTITUTION_REQUIRED',
        severity:'error',
        title:'Institución requerida para DL-01',
        message:!school?'Elegí una institución válida de tu perfil docente.':'Falta completar el nombre de la institución.',
        source:'dl01',
        institutionId:school?String(school.id):null,
        fieldId:'escuelaSelect',
        formId:'dl01',
        ruleId:'DL01_INSTITUTION',
        fingerprint:`${institutionId}|${school?.name||''}`,
        relatedGroup:'dl01:institucion'
      }));
    }
    const validFrom=Boolean(parseDate(desde)),validUntil=Boolean(parseDate(hasta));
    if(!validFrom||!validUntil||hasta<desde){
      const inverted=validFrom&&validUntil&&hasta<desde;
      const code=inverted?'DL01_PERIOD_INVERTED':'DL01_PERIOD_REQUIRED';
      out.push(makeRecord({
        id:`dl01:${code}:periodo`,
        code,
        severity:'error',
        title:inverted?'Período de licencia invertido':'Fechas de licencia inválidas o faltantes',
        message:inverted?'La fecha Hasta no puede ser anterior a la fecha Desde.':'Elegí fechas válidas de inicio y finalización para DL-01.',
        source:'dl01',
        institutionId:school?String(school.id):null,
        fieldId:inverted?'hasta':(!validFrom?'desde':'hasta'),
        formId:'dl01',
        ruleId:inverted?'DL01_PERIOD_ORDER':'DL01_PERIOD_VALID',
        fingerprint:`${desde}|${hasta}`,
        relatedGroup:'dl01:periodo'
      }));
      return ctx;
    }
    if(!school)return ctx;
    const rows=typeof adcDL01Affected==='function'?adcDL01Affected(school,desde,hasta):[];
    if(!rows.length){
      out.push(makeRecord({
        id:`dl01:DL01_NO_AFFECTED_ENTRIES:inst:${school.id}`,
        code:'DL01_NO_AFFECTED_ENTRIES',
        severity:'error',
        title:'Sin cargos afectados en esas fechas',
        message:'No se encontraron cursos o cargos vigentes y con obligaciones en el período seleccionado.',
        source:'dl01',
        institutionId:String(school.id),
        fieldId:'desde',
        formId:'dl01',
        ruleId:'DL01_AFFECTED_ROWS',
        fingerprint:`${school.id}|${desde}|${hasta}`,
        relatedGroup:`inst:${school.id}`
      }));
      return ctx;
    }

    // F01: filas afectadas cuya vigencia laboral requiere revisión.
    if(typeof adcDL01NeedsReview==='function'){
      for(const row of rows){
        if(!adcDL01NeedsReview(row))continue;
        const uid=toNullStr(row.e?.djUid);
        const ref=uid||`inst:${school.id}:idx:${school.entries.indexOf(row.e)}`;
        out.push(makeRecord({
          id:`dl01:DL01_EMPLOYMENT_UNCERTAIN:${ref}`,
          code:'DL01_EMPLOYMENT_UNCERTAIN',
          severity:'warning',
          title:'Vigencia laboral por revisar en DL-01',
          message:`${safeEntryLabel(row.e,school.entries.indexOf(row.e))} — Revisá las fechas de alta y baja: no se pudo determinar su vigencia en el período pedido. El registro se conservó.`,
          source:'dl01',
          institutionId:String(school.id),
          entryId:uid,
          fieldId:`entry:${ref}:period:0:desde`,
          formId:'dl01',
          ruleId:'F01_DL01_EMPLOYMENT_REVIEW',
          fingerprint:JSON.stringify([desde,hasta,row.dates||[],row.e?.djPeriods||[]]),
          relatedGroup:uid||`inst:${school.id}`
        }));
      }
    }

    // Reglas de compatibilidad de revista / turno / motivo existentes en dl01-reglas.js.
    for(const row of rows){
      const e=row.e,uid=toNullStr(e?.djUid),idx=school.entries.indexOf(e);
      const ref=uid||`inst:${school.id}:idx:${idx}`;
      const turno=typeof turnoNormalizado==='function'?turnoNormalizado(e.turno):e.turno;
      if(!turno||turno==='Otro'){
        out.push(makeRecord({
          id:`dl01:DL01_TURNO_REVIEW:${ref}`,
          code:'DL01_TURNO_REVIEW',
          severity:'warning',
          title:'Turno por verificar en DL-01',
          message:`Verificá el turno de ${safeEntryLabel(e,idx)} en Mi perfil docente.`,
          source:'dl01',
          institutionId:String(school.id),
          entryId:uid,
          fieldId:`entry:${ref}:turno`,
          formId:'dl01',
          ruleId:'DL01_TURNO_VALID',
          fingerprint:`${ref}|${e.turno||''}`,
          relatedGroup:uid||`inst:${school.id}`
        }));
      }
      if(e.type==='cargo'){
        const missing=[];
        if(!String(e.cargoName||'').trim())missing.push('nombre del cargo');
        if(typeof dl01CodigoCargo==='function'&&!dl01CodigoCargo(e,school,reason))missing.push('nivel con código de Cargo/Hs. disponible');
        if(!['Titular','Interino','Suplente'].includes(e.revista))missing.push('situación de revista');
        if(missing.length){
          out.push(makeRecord({
            id:`dl01:DL01_CARGO_FIELDS_REVIEW:${ref}`,
            code:'DL01_CARGO_FIELDS_REVIEW',
            severity:'warning',
            title:'Datos de cargo incompletos en DL-01',
            message:`Datos por completar en «${safeEntryLabel(e,idx)}»: ${missing.join(', ')}.`,
            source:'dl01',
            institutionId:String(school.id),
            entryId:uid,
            fieldId:`entry:${ref}:cargoName`,
            formId:'dl01',
            ruleId:'DL01_CARGO_FIELDS',
            fingerprint:`${ref}|${missing.join(',')}`,
            relatedGroup:uid||`inst:${school.id}`
          }));
        }
      }
    }
    if(reason==='Asuntos particulares'&&rows.some(x=>x.e.revista!=='Titular')){
      out.push(makeRecord({
        id:`dl01:DL01_REVISTA_INCOMPATIBLE:${school.id}:asuntos`,
        code:'DL01_REVISTA_INCOMPATIBLE',
        severity:'error',
        title:'Situación de revista incompatible',
        message:'Asuntos particulares (231, art. 318-A) figura en el nomenclador solo para titulares.',
        source:'dl01',
        institutionId:String(school.id),
        fieldId:'escuelaSelect',
        formId:'dl01',
        ruleId:'DL01_ASUNTOS_TITULAR',
        fingerprint:`${school.id}|${rows.map(x=>x.e.revista).join(',')}`,
        relatedGroup:`inst:${school.id}`
      }));
    }else if(reason==='Asuntos particulares'&&pago!=='sin'){
      out.push(makeRecord({
        id:`dl01:DL01_PAY_INCOMPATIBLE:${school.id}:asuntos`,
        code:'DL01_PAY_INCOMPATIBLE',
        severity:'error',
        title:'Forma de pago incompatible',
        message:'Asuntos particulares corresponde sin goce de haberes; seleccioná esa forma de pago.',
        source:'dl01',
        institutionId:String(school.id),
        fieldId:'pago',
        formId:'dl01',
        ruleId:'DL01_ASUNTOS_PAY',
        fingerprint:`${school.id}|${pago}`,
        relatedGroup:`inst:${school.id}`
      }));
    }else if(reason==='Exámenes'&&rows.every(x=>x.e.revista==='Suplente')){
      out.push(makeRecord({
        id:`dl01:DL01_REVISTA_INCOMPATIBLE:${school.id}:examenes`,
        code:'DL01_REVISTA_INCOMPATIBLE',
        severity:'error',
        title:'Situación de revista incompatible',
        message:'La licencia por exámenes es para titulares e interinos; no corresponde a docentes suplentes.',
        source:'dl01',
        institutionId:String(school.id),
        fieldId:'escuelaSelect',
        formId:'dl01',
        ruleId:'DL01_EXAMENES_REVISTA',
        fingerprint:`${school.id}|${rows.map(x=>x.e.revista).join(',')}`,
        relatedGroup:`inst:${school.id}`
      }));
    }else if(reason==='Duelo'&&!dueloRelation){
      out.push(makeRecord({
        id:`dl01:DL01_RELATION_REQUIRED:${school.id}`,
        code:'DL01_RELATION_REQUIRED',
        severity:'error',
        title:'Parentesco requerido para Duelo',
        message:'Elegí un parentesco de la lista para calcular el permiso por duelo.',
        source:'dl01',
        institutionId:String(school.id),
        fieldId:'adcDueloRelation',
        formId:'dl01',
        ruleId:'DL01_DUELO_RELATION',
        fingerprint:`${school.id}|duelo`,
        relatedGroup:`inst:${school.id}`
      }));
    }else if(typeof mapping==='function'&&reason==='Inasistencias (justificada)'&&rows.some(x=>!mapping(x.e,reason,pago)[0])){
      out.push(makeRecord({
        id:`dl01:DL01_REVISTA_INCOMPATIBLE:${school.id}:inasistencia`,
        code:'DL01_REVISTA_INCOMPATIBLE',
        severity:'error',
        title:'Código no confirmado para revista y pago',
        message:'No existe un código confirmado para esta situación de revista y forma de pago; revisá el encuadre antes de presentar el PDF.',
        source:'dl01',
        institutionId:String(school.id),
        fieldId:'pago',
        formId:'dl01',
        ruleId:'DL01_INASISTENCIA_CODE',
        fingerprint:`${school.id}|${pago}|${rows.map(x=>x.e.revista).join(',')}`,
        relatedGroup:`inst:${school.id}`
      }));
    }
    return ctx;
  }

  function applyReviewStates(entries){
    const reviews=loadReviews();
    const now=Date.now();
    let reviewsDirty=false;
    const activeIds=new Set();
    const activeMap=EMPTY_MAP();
    const metaMap=EMPTY_MAP();
    for(const {record,meta} of entries){
      activeIds.add(record.id);
      const rev=reviews.get(record.id);
      if(rev){
        if(!record.reviewable||rev.expiresAt<=now||rev.fingerprint!==meta.fingerprint){
          reviews.delete(record.id);
          reviewsDirty=true;
          record.status='pending';
        }else{
          record.status='reviewed';
        }
      }else if(record.reviewable&&meta.externalAck){
        record.status='reviewed';
      }else{
        record.status='pending';
      }
      activeMap.set(record.id,record);
      metaMap.set(record.id,meta);
    }
    for(const id of [...reviews.keys()]){
      if(!activeIds.has(id)){reviews.delete(id);reviewsDirty=true;}
    }
    if(reviewsDirty)saveReviews();
    return {activeMap,metaMap};
  }

  function evaluate(options={}){
    const raw=[];
    collectProfileIssues(raw);
    const institutions=typeof inst!=='undefined'&&Array.isArray(inst)?inst:[];
    const instMeta=collectInstitutionIssuesFromList(institutions,raw,{source:'instituciones',includeInfo:true});
    collectDJ01Issues(raw,instMeta);
    const dl01Ctx=collectDL01Issues(raw,options.dl01||null);
    const {activeMap,metaMap}=applyReviewStates(raw);
    return {activeMap,metaMap,dl01Ctx};
  }

  function isRelevantToForm(record,meta,formId,dl01Ctx){
    if(formId==='dj01'){
      if(record.formId==='dj01')return true;
      if(record.formId!==null)return false;
      if(record.source==='perfil')return true;
      if(record.code==='ENTRY_DUPLICATE_UID')return true;
      if(record.source==='instituciones'){
        if(record.severity==='info'&&!record.entryId)return true;
        if(typeof djEntries==='function'&&typeof djSelected==='function'){
          const selectedKeys=new Set(djEntries().filter(djSelected).map(x=>x.key));
          return Boolean(record.entryId&&selectedKeys.has(record.entryId));
        }
        return true;
      }
      return false;
    }
    if(formId==='dl01'){
      if(record.formId==='dl01')return true;
      if(record.formId!==null)return false;
      if(record.code==='PROFILE_DNI_INVALID')return true;
      const targetInst=dl01Ctx?.school?String(dl01Ctx.school.id):String(dl01Ctx?.institutionId||'');
      if(!targetInst)return false;
      if(record.code==='ENTRY_DUPLICATE_UID'){
        return meta?.institutionIds?.includes(targetInst)||false;
      }
      return record.institutionId===targetInst;
    }
    return record.formId===formId;
  }

  function matchesCriteria(record,meta,criteria,dl01Ctx){
    if(!criteria)return true;
    const eq=(a,b)=>b===undefined||a===b;
    if(!eq(record.severity,criteria.severity))return false;
    if(!eq(record.status,criteria.status))return false;
    if(!eq(record.source,criteria.source))return false;
    if(!eq(record.code,criteria.code))return false;
    if(!eq(record.ruleId,criteria.ruleId))return false;
    if(!eq(record.fieldId,criteria.fieldId))return false;
    if(!eq(record.reviewable,criteria.reviewable))return false;
    if(!eq(record.blocksFinalization,criteria.blocksFinalization))return false;
    if(criteria.institutionId!==undefined){
      const target=criteria.institutionId===null?null:String(criteria.institutionId);
      if(target===null?record.institutionId!==null:(record.institutionId!==target&&!(meta?.institutionIds||[]).includes(target)))return false;
    }
    if(criteria.entryId!==undefined){
      const target=criteria.entryId===null?null:String(criteria.entryId);
      if(target===null?record.entryId!==null:(record.entryId!==target&&!(meta?.entryIds||[]).includes(target)))return false;
    }
    if(criteria.formId!==undefined){
      if(criteria.exactForm||criteria.formId===null){
        if(record.formId!==criteria.formId)return false;
      }else if(!isRelevantToForm(record,meta,criteria.formId,dl01Ctx)){
        return false;
      }
    }
    return true;
  }

  function summarizeList(list){
    const bySeverity={error:0,warning:0,info:0};
    const byForm={dj01:0,dl01:0,shared:0};
    let pending=0,reviewed=0,resolved=0,blocking=0;
    for(const item of list){
      if(bySeverity[item.severity]!==undefined)bySeverity[item.severity]++;
      if(item.formId==='dj01')byForm.dj01++;
      else if(item.formId==='dl01')byForm.dl01++;
      else byForm.shared++;
      if(item.status==='pending')pending++;
      else if(item.status==='reviewed')reviewed++;
      else if(item.status==='resolved')resolved++;
      if(item.status!=='resolved'&&item.blocksFinalization)blocking++;
    }
    return {total:list.length,pending,reviewed,resolved,blocking,bySeverity,byForm};
  }

  function revalidate(options={}){
    const prevIds=new Set(lastActiveMap.keys());
    const {activeMap,metaMap,dl01Ctx}=evaluate(options);
    let changed=false;
    for(const [id,prevItem] of lastActiveMap.entries()){
      if(!activeMap.has(id)){
        resolvedMap.set(id,{...prevItem,status:'resolved',blocksFinalization:false});
        changed=true;
      }
    }
    for(const id of activeMap.keys()){
      if(resolvedMap.delete(id))changed=true;
      if(!prevIds.has(id))changed=true;
      else if(lastActiveMap.get(id)?.status!==activeMap.get(id)?.status)changed=true;
    }
    lastActiveMap=activeMap;
    lastMetaMap=metaMap;
    const active=[...activeMap.values()].map(clonePublic);
    const resolved=[...resolvedMap.values()].map(clonePublic);
    return {active,resolved,counts:summarizeList(active),changed,dl01Context:dl01Ctx};
  }

  function queryItems(criteria={}){
    const {activeMap,metaMap,dl01Ctx}=evaluate({dl01:criteria?.dl01||null});
    const result=[];
    for(const [id,rec] of activeMap.entries()){
      const meta=metaMap.get(id);
      if(matchesCriteria(rec,meta,criteria,dl01Ctx))result.push(clonePublic(rec));
    }
    if(criteria?.includeResolved||criteria?.status==='resolved'){
      for(const rec of resolvedMap.values()){
        if(activeMap.has(rec.id))continue;
        if(matchesCriteria(rec,null,criteria,dl01Ctx))result.push(clonePublic(rec));
      }
    }
    return result;
  }

  function groupBy(by='severity',criteria={}){
    const {activeMap,metaMap,dl01Ctx}=evaluate({dl01:criteria?.dl01||null});
    const groups={};
    const push=(key,rec)=>{if(!groups[key])groups[key]=[];groups[key].push(clonePublic(rec));};
    const pool=[];
    for(const [id,rec] of activeMap.entries()){
      const meta=metaMap.get(id);
      if(matchesCriteria(rec,meta,criteria,dl01Ctx))pool.push({rec,meta});
    }
    if(criteria?.includeResolved||criteria?.status==='resolved'){
      for(const rec of resolvedMap.values()){
        if(activeMap.has(rec.id))continue;
        if(matchesCriteria(rec,null,criteria,dl01Ctx))pool.push({rec,meta:null});
      }
    }
    for(const {rec,meta} of pool){
      let key;
      if(by==='severity')key=rec.severity;
      else if(by==='institution')key=rec.institutionId||'global';
      else if(by==='entry')key=rec.entryId||'general';
      else if(by==='form')key=rec.formId||'shared';
      else if(by==='source')key=rec.source;
      else if(by==='code')key=rec.code;
      else if(by==='related')key=meta?.relatedGroup||rec.entryId||rec.institutionId||rec.formId||rec.source;
      else key=rec.severity;
      push(key,rec);
    }
    return groups;
  }

  function confirmReview(id){
    const {activeMap,metaMap}=evaluate();
    const item=activeMap.get(String(id));
    if(!item)return {ok:false,item:null,reason:'not_found'};
    if(item.severity==='error')return {ok:false,item:clonePublic(item),reason:'error_not_reviewable'};
    if(!item.reviewable)return {ok:false,item:clonePublic(item),reason:'not_reviewable'};
    const meta=metaMap.get(item.id);
    const now=Date.now();
    loadReviews().set(item.id,{fingerprint:meta.fingerprint,confirmedAt:now,expiresAt:now+REVIEW_TTL_MS,scope:currentScope()});
    saveReviews();
    const updated={...item,status:'reviewed'};
    lastActiveMap.set(item.id,updated);
    lastMetaMap.set(item.id,meta);
    return {ok:true,item:clonePublic(updated)};
  }

  function clearReview(id){
    const key=String(id);
    const removed=loadReviews().delete(key);
    if(removed)saveReviews();
    const {activeMap,metaMap}=evaluate();
    lastActiveMap=activeMap;
    lastMetaMap=metaMap;
    const item=activeMap.get(key)||null;
    return {ok:removed,item:item?clonePublic(item):null};
  }

  function canFinalize(formId,context=null){
    const target=String(formId||'').toLowerCase();
    const {activeMap,metaMap,dl01Ctx}=evaluate({dl01:target==='dl01'?(context||resolveDL01Context()):null});
    const relevant=[];
    for(const [id,rec] of activeMap.entries()){
      if(isRelevantToForm(rec,metaMap.get(id),target,dl01Ctx))relevant.push(clonePublic(rec));
    }
    const blocking=relevant.filter(item=>item.blocksFinalization);
    const warnings=relevant.filter(item=>item.severity==='warning');
    const pendingWarnings=warnings.filter(item=>item.status==='pending');
    const info=relevant.filter(item=>item.severity==='info');
    const status=blocking.length?'blocked':pendingWarnings.length?'review_required':'ready';
    return {formId:target,canFinalize:blocking.length===0,status,blocking,warnings,pendingWarnings,info};
  }

  function getContext(id){
    const key=String(id);
    const {activeMap,metaMap}=evaluate();
    const item=activeMap.get(key)||resolvedMap.get(key)||null;
    if(!item)return null;
    const meta=metaMap.get(key)||null;
    const relatedIds=[];
    if(meta){
      for(const [otherId,otherMeta] of metaMap.entries()){
        if(otherId!==key&&otherMeta.relatedGroup===meta.relatedGroup)relatedIds.push(otherId);
      }
    }
    const rev=loadReviews().get(key)||null;
    return {
      item:clonePublic(item),
      location:{source:item.source,institutionId:item.institutionId,entryId:item.entryId,fieldId:item.fieldId,formId:item.formId,ruleId:item.ruleId},
      relatedIds,
      review:item.reviewable?{reviewable:true,reviewed:item.status==='reviewed',expiresAt:rev?.expiresAt||null}:null
    };
  }

  function inspectBackup(rawOrObject){
    const issues=[];
    let parsed=rawOrObject;
    if(typeof rawOrObject==='string'){
      try{parsed=JSON.parse(rawOrObject);}catch(err){
        issues.push(makeRecord({
          id:'respaldos:BACKUP_JSON_PARSE_ERROR:file',
          code:'BACKUP_JSON_PARSE_ERROR',
          severity:'error',
          title:'Archivo JSON malformado',
          message:'El archivo seleccionado no contiene un JSON válido. Se conservó tu perfil anterior.',
          source:'respaldos',
          fieldId:'importJSON',
          ruleId:'BACKUP_JSON_PARSE',
          fingerprint:String(err?.message||'parse'),
          relatedGroup:'respaldos:import'
        }));
        const list=issues.map(x=>clonePublic(x.record));
        return {ok:false,status:'blocked',issues:list,summary:summarizeList(list)};
      }
    }
    if(parsed&&typeof parsed==='object'&&!Array.isArray(parsed)&&Array.isArray(parsed.inst)){
      collectInstitutionIssuesFromList(parsed.inst,issues,{source:'respaldos',includeInfo:false});
    }
    if(typeof validateProfileBackup==='function'){
      try{validateProfileBackup(parsed);}catch(err){
        if(!issues.length){
          const isStruct=!err?.profileValidation;
          issues.push(makeRecord({
            id:`respaldos:${isStruct?'BACKUP_STRUCTURE_INVALID':'BACKUP_VALIDATION_ERROR'}:file`,
            code:isStruct?'BACKUP_STRUCTURE_INVALID':'BACKUP_VALIDATION_ERROR',
            severity:'error',
            title:isStruct?'Estructura de respaldo inválida':'Respaldo rechazado por validación',
            message:String(err?.message||'Estructura de respaldo inválida'),
            source:'respaldos',
            fieldId:'importJSON',
            ruleId:isStruct?'BACKUP_STRUCTURE':'BACKUP_VALIDATION',
            fingerprint:String(err?.message||'invalid'),
            relatedGroup:'respaldos:import'
          }));
        }
      }
    }
    const list=issues.map(x=>clonePublic(x.record));
    const ok=list.every(item=>!item.blocksFinalization);
    return {ok,status:ok?'valid':'blocked',issues:list,summary:summarizeList(list)};
  }

  function recordImportFailure(rawInput,error){
    const report=inspectBackup(rawInput);
    if(!report.issues.length){
      const fallback=makeRecord({
        id:'respaldos:BACKUP_VALIDATION_ERROR:file',
        code:'BACKUP_VALIDATION_ERROR',
        severity:'error',
        title:'Respaldo rechazado por validación',
        message:String(error?.message||'Archivo JSON no válido'),
        source:'respaldos',
        fieldId:'importJSON',
        ruleId:'BACKUP_VALIDATION',
        fingerprint:String(error?.message||'invalid'),
        relatedGroup:'respaldos:import'
      }).record;
      report.issues=[fallback];
      report.ok=false;
      report.status='blocked';
      report.summary=summarizeList(report.issues);
    }
    lastImportResult={...report,preservedPreviousProfile:true,recordedAt:Date.now()};
    return structuredClone(lastImportResult);
  }

  function resetState(){
    lastActiveMap=EMPTY_MAP();
    lastMetaMap=EMPTY_MAP();
    resolvedMap=EMPTY_MAP();
    reviewsCache=EMPTY_MAP();
    reviewsScope=currentScope();
    lastImportResult=null;
    saveReviews();
  }

  function recordImportSuccess(){
    resetState();
    return revalidate();
  }

  window.addEventListener('adc:account-locked',resetState);

  const inconsistencies=Object.freeze({
    STORAGE_KEY:REVIEW_STORAGE_KEY,
    REVIEW_TTL_MS,
    getActive:criteria=>queryItems({...criteria,includeResolved:false}),
    getAll:options=>queryItems({...options,includeResolved:options?.includeResolved!==false}),
    getResolved:()=>[...resolvedMap.values()].map(clonePublic),
    getById:id=>{const {activeMap}=evaluate();const key=String(id);const item=activeMap.get(key)||resolvedMap.get(key)||null;return item?clonePublic(item):null;},
    getContext,
    filter:queryItems,
    groupBy,
    count:criteria=>summarizeList(queryItems(criteria)),
    countPending:criteria=>queryItems({...criteria,status:'pending',includeResolved:false}).length,
    canFinalize,
    revalidate,
    confirmReview,
    clearReview,
    inspectBackup,
    recordImportFailure,
    recordImportSuccess,
    getLastImportResult:()=>lastImportResult?structuredClone(lastImportResult):null,
    resetState
  });

  window.adcInconsistencies=inconsistencies;
  window.adcGuidedValidation=Object.freeze({create,controls,createBlocking,inconsistencies});
})();
