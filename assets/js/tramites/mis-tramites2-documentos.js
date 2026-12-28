// Registro y adaptadores de MT2. Los motores conservan plantillas, validación y borradores.
(() => {
  const teacher='Formularios docentes',admin='Formularios para administrativos';
  const dl01IllnessDraftId='dl01-mt2';
  const dl01IllnessDraftKind='dl01-enfermedad-comun';
  const dl01RecentKey='adc_dl01_recent_actions_v1';
  const dl01RecentLimit=20;
  function getDL01IllnessDraft(){
    const state=window.adcMotor01Drafts?.load?.(dl01IllnessDraftId)?.state;
    const snapshot=state?.snapshot;
    const valid=snapshot?.reason==='Enfermedad o lesión común'&&snapshot.institution?.name&&snapshot.fields?.desde&&snapshot.fields?.hasta&&Array.isArray(snapshot.rows);
    return state?.kind===dl01IllnessDraftKind&&['in-progress','draft'].includes(state.status)&&valid?state:null;
  }
  function saveDL01IllnessDraft(snapshot,status,presentationMode){
    const result=window.adcMotor01Drafts.save(dl01IllnessDraftId,{kind:dl01IllnessDraftKind,status,snapshot,presentationMode});
    if(result.ok)window.dispatchEvent(new Event('adc-mt2-dl01-draft-change'));
    return result;
  }
  function clearDL01IllnessDraft(){
    const result=window.adcMotor01Drafts.clear(dl01IllnessDraftId);
    if(result.ok)window.dispatchEvent(new Event('adc-mt2-dl01-draft-change'));
    return result;
  }
  function readDL01Recent(){
    const raw=(window.adcUserStorage||localStorage).getItem(dl01RecentKey);
    if(raw===null)return [];
    let value;
    try{value=JSON.parse(raw)}catch(error){throw Error(`No se pudo leer el historial reciente. ${error.message}`)}
    if(value?.version!==1||!Array.isArray(value.items))throw Error('El historial reciente tiene un formato incompatible; no se modificó.');
    for(const item of value.items){
      if(!item||typeof item.institutionId!=='string'||!item.institutionName||!date(item.from)||!date(item.until)||item.until<item.from||!item.reason||!['download','print'].includes(item.output)||!item.createdAt)throw Error('El historial reciente contiene un registro inválido; no se modificó.');
    }
    return value.items;
  }
  function writeDL01Recent(item){
    const store=window.adcUserStorage||localStorage;
    const items=[item,...readDL01Recent()].slice(0,dl01RecentLimit);
    const raw=JSON.stringify({version:1,items});
    store.setItem(dl01RecentKey,raw);
    if(store.getItem(dl01RecentKey)!==raw)throw Error('No se confirmó el guardado del historial reciente.');
    return items;
  }
  function dl01AffectedWithIntervals(institution,from,until){
    if(!institution||!Array.isArray(institution.entries))return [];
    const needsFallback=institution.entries.some(e=>Array.isArray(e?.djIntervals)&&e.djIntervals.length&&!(e.schedule||[]).some(n=>Number(n)>0));
    if(!needsFallback)return adcDL01Affected(institution,from,until);
    const map=new Map();
    const projected={...institution,entries:institution.entries.map(e=>{
      if((e.schedule||[]).some(n=>Number(n)>0)||!Array.isArray(e?.djIntervals)||!e.djIntervals.length)return e;
      const schedule=[0,0,0,0,0,0,0];
      for(const slot of e.djIntervals){
        const day=Number(slot?.day);
        if(day>=0&&day<7&&slot.start&&slot.end&&slot.end>slot.start)schedule[day]++;
      }
      const copy={...e,schedule};map.set(copy,e);return copy;
    })};
    return adcDL01Affected(projected,from,until).map(row=>map.has(row.e)?{...row,e:map.get(row.e)}:row);
  }
  function dl01HasCompatibleCode(e,institution,reason){
    return Boolean(dl01CodigoCargo(e,institution,reason)||(!codigoHorasNivel(institution?.level)&&String(institution?.level||'').trim()));
  }
  function dl01InstitutionOptions(snapshot){
    const schools=typeof inst!=='undefined'&&Array.isArray(inst)?inst:[];
    return schools.filter(institution=>institution&&Array.isArray(institution.entries)).map(institution=>{
      const rows=dl01AffectedWithIntervals(institution,snapshot.fields.desde,snapshot.fields.hasta);
      if(!rows.length||rows.some(({e})=>!mapping(e,snapshot.reason,'con')[0]||!turnoNormalizado(e.turno)||turnoNormalizado(e.turno)==='Otro'||!dl01HasCompatibleCode(e,institution,snapshot.reason)))return null;
      return {institution,rows};
    }).filter(Boolean);
  }
  function dl01SnapshotForInstitution(snapshot,institutionId){
    const match=dl01InstitutionOptions(snapshot).find(({institution})=>String(institution.id)===String(institutionId));
    if(!match)throw Error('No hay cargos u horarios compatibles con este período en la institución elegida.');
    return {...structuredClone(snapshot),institution:structuredClone(match.institution),rows:structuredClone(match.rows)};
  }
  function ensureDL01WorkspaceLayout(workspace,context=null){
    let region=document.getElementById('adcMT2DL01Region');
    const previousLayout=workspace.querySelector('.mt2-dl01-layout');
    let sidebar=region?.querySelector('[data-dl01-recent-panel]')||previousLayout?.querySelector('[data-dl01-recent-panel]');
    if(previousLayout){
      const previousMain=previousLayout.querySelector('[data-dl01-main]');
      if(previousMain)for(const child of [...previousMain.children])workspace.append(child);
      previousLayout.remove();
    }
    if(!sidebar){
      sidebar=document.createElement('aside');sidebar.className='mt2-dl01-sidebar';sidebar.dataset.dl01RecentPanel='';
      const heading=document.createElement('h3');heading.textContent='Trámites realizados recientemente';
      const scroll=document.createElement('div');scroll.className='mt2-dl01-recent-scroll';
      const table=document.createElement('table');table.dataset.dl01RecentTable='';
      table.innerHTML='<thead><tr><th scope="col">Institución</th><th scope="col">Período</th><th scope="col">Motivo / salida</th></tr></thead><tbody data-dl01-recent-body></tbody>';
      const status=document.createElement('p');status.className='mt2-dl01-recent-status';status.dataset.dl01RecentStatus='';status.setAttribute('role','status');status.setAttribute('aria-live','polite');
      scroll.append(table);sidebar.append(heading,scroll,status);
    }
    if(!region){
      region=document.createElement('div');region.id='adcMT2DL01Region';region.className='mt2-dl01-region';
      workspace.parentElement.insertBefore(region,workspace);
    }
    if(sidebar.parentElement!==region)region.append(sidebar);
    const tra01=window.adcTra01Panel?.ensure?.({region,recentPanel:sidebar,context:context||{}})||null;
    if(workspace.parentElement!==region)region.append(workspace);
    region.hidden=false;workspace.hidden=false;
    return {sidebar,tra01,main:workspace};
  }
  function dl01FooterPageLayouts(rows){
    const result=new Map();let page=0;
    for(let start=0;start<rows.length;start+=5){
      const two=rows.length>2;
      if(two){result.set(page+1,true);page+=2}
      else{result.set(page,false);page++}
    }
    return result;
  }
  function dl01CalendarDays(from,until){
    const [fromYear,fromMonth,fromDay]=from.split('-').map(Number),[untilYear,untilMonth,untilDay]=until.split('-').map(Number);
    return (Date.UTC(untilYear,untilMonth-1,untilDay)-Date.UTC(fromYear,fromMonth-1,fromDay))/86400000+1;
  }
  const specialized=[
    {id:'dj01',code:'DJ-01',title:'Cargos y horarios',group:teacher,view:'dj',size:'#djPreview',open:()=>tab('dj')},
    {id:'dj02',code:'DJ-02',title:'Licencias anteriores',group:teacher,view:'dj02',size:'#dj02Preview',open:()=>{document.getElementById('adcDJ02FromSelector').hidden=true;return tab('dj02')}},
    {id:'ol01',code:'OL-01',title:'Solicitud de licencia',group:teacher,view:'ol01',size:'.adc-ol-paper',viewport:'.adc-ol-scroll',open:()=>adcOLStart(false)},
    {id:'sc01',code:'SC-01',title:'Certificación de servicios docentes',group:teacher,view:'sc01',size:'#adcSC01Sheet',viewport:'.adc-sc01-scroll',open:()=>adcSC01Open()},
    {id:'dl01',code:'DL-01',title:'Licencias y permisos',group:admin,view:'license',size:'#pdfResult',open:reason=>Boolean(reason&&adcDL01Ready.has(reason)&&adcDL01Open(reason))}
  ];
  const adminIds=new Set(['dp01','bd02','md01','dl02','il01','tp01','df01','si01','ba01','bd01']);
  const adapters=new Map();let owned=null,back=null;
  function records(){
    const extra=window.adcFormSearchMetadata||{};
    const custom=specialized.map(item=>({...item,officialName:extra[item.id]?.officialName||item.title,keywords:extra[item.id]?.keywords||[],status:'available'}));
    const generic=(window.adcOfficialFormsData||[]).map(item=>({id:item.id,code:item.code||'',displayCode:item.catalogCode||item.code||'',title:item.catalogTitle||item.title,officialName:item.title,keywords:[...(item.keywords||[]),...(extra[item.id]?.keywords||[])],group:adminIds.has(item.id)?admin:teacher,status:item.catalogState==='pending'?'pending':item.status||'available'}));
    return [...custom.filter(item=>item.id!=='dl01'),...generic.filter(item=>item.group===teacher),custom.find(item=>item.id==='dl01'),...generic.filter(item=>item.group===admin)];
  }
  function attach(definition){
    if(adapters.has(definition.id))return adapters.get(definition.id);
    const size=document.querySelector(definition.size);if(!size)return null;
    const host=size.closest('#dj,#dj02,#adcOL,#adcSC01,#license,#adcMT2DL01Workspace');
    const oldZoom=size.style.zoom,oldWidth=size.style.width;
    if(definition.id==='dj01'&&window.adcMotor01Vpi){
      const vpiHost=document.createElement('div');
      vpiHost.className='adc-dj01-vpi-host';vpiHost.dataset.mt2Viewer='dj01';vpiHost.hidden=true;
      size.before(vpiHost);
      const vpi=window.adcMotor01Vpi.create({host:vpiHost,initialFullWidth:true,initialWidth:Math.round(33*96/2.54),initialHeight:Math.round(20*96/2.54)});
      host.classList.add('adc-mt2-viewer-host');
      const protect=event=>{if(vpiHost.classList.contains('adc-mt2-viewer-active')&&String(getSelection()).trim())event.stopImmediatePropagation();};
      for(const event of ['wheel','dblclick','touchstart'])vpi.viewport.addEventListener(event,protect,{capture:true,passive:true});
      const adapter={
        enable(){
          vpiHost.hidden=false;vpiHost.classList.add('adc-mt2-viewer-active');
          vpi.mountElement(size,{id:'dj01',code:'DJ-01',title:'Declaración jurada de cargos',firstPageSelector:'#djSheet1',naturalWidth:1120});
          requestAnimationFrame(()=>vpi.refreshElementMetrics());
        },
        disable(){
          vpi.unmountElement();vpiHost.classList.remove('adc-mt2-viewer-active');vpiHost.hidden=true;
          size.style.zoom=oldZoom;size.style.width=oldWidth;adc43Fit();
        }
      };
      adapters.set(definition.id,adapter);return adapter;
    }
    if(definition.id==='dl01-mt2'&&window.adcMotor01Vpi){
      const vpiHost=document.createElement('div');
      vpiHost.className='adc-dl01-vpi-host';vpiHost.dataset.mt2Viewer='dl01-mt2';vpiHost.hidden=true;
      size.before(vpiHost);
      const vpi=window.adcMotor01Vpi.create({host:vpiHost,initialFullWidth:true});
      host.classList.add('adc-mt2-viewer-host');
      const protect=event=>{if(vpiHost.classList.contains('adc-mt2-viewer-active')&&String(getSelection()).trim())event.stopImmediatePropagation();};
      for(const event of ['wheel','dblclick','touchstart'])vpi.viewport.addEventListener(event,protect,{capture:true,passive:true});
      const adapter={
        enable(){
          vpiHost.hidden=false;vpiHost.classList.add('adc-mt2-viewer-active');
          const firstCanvas=size.querySelector('canvas');
          const naturalWidth=Math.max(parseFloat(firstCanvas?.style.width)||0,firstCanvas?.offsetWidth||0,size.scrollWidth,size.offsetWidth,1);
          vpi.mountElement(size,{id:'dl01-mt2',code:'DL-01',title:'DL-01 · Enfermedad o lesión común',firstPageSelector:'canvas',naturalWidth});
          requestAnimationFrame(()=>vpi.refreshElementMetrics());
        },
        disable(){
          vpi.unmountElement();vpiHost.classList.remove('adc-mt2-viewer-active');vpiHost.hidden=true;
          size.style.zoom=oldZoom;size.style.width=oldWidth;
        }
      };
      adapters.set(definition.id,adapter);return adapter;
    }
    let viewport=definition.viewport&&document.querySelector(definition.viewport);
    if(!viewport){viewport=document.createElement('div');size.before(viewport);viewport.append(size);}
    const isDJ02=definition.id==='dj02',isOL01=definition.id==='ol01';
    const dj02Param=new URL(location.href).searchParams.get('adc-dj02-vpi');
    const dj02Trial=isDJ02&&(window.adcConfig?.authMode==='supabase'?dj02Param!=='0':dj02Param==='1');
    const minScale=dj02Trial ? .25 : isDJ02 ? .05 : .25;let scale=1,naturalWidth=1,fitMode='width';
    let centerFrame;
    function centerOL01(){
      if(!isOL01)return;
      cancelAnimationFrame(centerFrame);
      centerFrame=requestAnimationFrame(()=>{
        if(!viewport.classList.contains('adc-mt2-viewport'))return;
        viewport.scrollLeft=Math.max(0,(viewport.scrollWidth-viewport.clientWidth)/2);
        api.sync();
      });
    }
    function update(value){scale=value;size.style.zoom=String(scale);api.sync();centerOL01();}
    function measure(){
      const pages=isDJ02?[...size.querySelectorAll('.adc58-page-shell')]:[];
      naturalWidth=pages.length?Math.max(...pages.map(page=>page.offsetWidth)):Math.max(size.offsetWidth,size.scrollWidth,1);
      size.style.width=naturalWidth+'px';
    }
    function fit(mode){
      fitMode=mode;if(isDJ02)measure();
      const width=naturalWidth;
      const height=Math.max(size.scrollHeight,size.getBoundingClientRect().height/scale,1);
      update(Math.max(minScale,Math.min(2,(viewport.clientWidth-24)/width,mode==='page'?(viewport.clientHeight-24)/height:2)));
    }
    const api=adcPdfViewer.create({viewport,size,minScale,getScale:()=>scale,setScale(value){fitMode=null;update(value)},fit,doubleActivateFullscreen:()=>true,toggleFullscreenOnDoubleActivate:()=>true,floatingFullscreen:()=>true});
    const frame=viewport.parentElement;frame.dataset.mt2Viewer=definition.id;
    if(dj02Trial){
      frame.dataset.adcDj02VpiTrial='';
      // Protección local adicional; no reemplaza ni duplica los gestos del VPI.
      const protect=event=>{
        if(frame.classList.contains('adc-mt2-viewer-active')&&(String(getSelection()).trim()||event.target.closest('.dj02-matches,.adc58-row-actions')))event.stopImmediatePropagation();
      };
      for(const event of ['wheel','dblclick','touchstart'])viewport.addEventListener(event,protect,{capture:true,passive:true});
    }
    host.classList.add('adc-mt2-viewer-host');
    if(isDJ02||isOL01){
      let pending;const refit=()=>{cancelAnimationFrame(pending);pending=requestAnimationFrame(()=>{if(frame.classList.contains('adc-mt2-viewer-active')){if(fitMode)fit(fitMode);else centerOL01();}});};
      new ResizeObserver(refit).observe(viewport);
      new MutationObserver(refit).observe(size,{childList:true});
    }
    const adapter={enable(){frame.classList.add('adc-mt2-viewer-active');viewport.classList.add('adc-mt2-viewport');size.style.zoom='1';naturalWidth=Math.max(size.offsetWidth,size.scrollWidth,1);size.style.width=naturalWidth+'px';api.setEnabled(true);requestAnimationFrame(()=>fit('width'));},disable(){api.setEnabled(false);frame.classList.remove('adc-mt2-viewer-active');viewport.classList.remove('adc-mt2-viewport');size.style.zoom=oldZoom;size.style.width=oldWidth;adc43Fit();}};
    adapters.set(definition.id,adapter);return adapter;
  }
  function release(){
    window.adcDueloNote?.close?.();
    document.body.removeAttribute('data-adc-mt2-dl01-ready');document.querySelectorAll('[data-mt2-dl01-aux]').forEach(node=>node.removeAttribute('data-mt2-dl01-aux'));
    owned?.acc1?.destroy?.();
    if(owned?.adapter)owned.adapter.disable();
    if(owned?.mounted){const {actions,actionsAnchor,pages,workspace,printFrame,url}=owned.mounted;pages.replaceChildren();if(actionsAnchor)actionsAnchor.replaceWith(actions);else actions?.remove();printFrame?.remove();if(url)URL.revokeObjectURL(url);workspace.hidden=true;const region=workspace.parentElement;if(region?.id==='adcMT2DL01Region'){region.hidden=true;delete region.dataset.tra01Clean;}const recent=region?.querySelector('[data-dl01-recent-panel]');if(recent)recent.hidden=false;if(back){back.textContent='← Volver a Mis trámites';document.querySelector('body > .wrap').prepend(back);}}
    if(owned?.view==='official')adcOfficialForms.releaseViewer();owned=null;if(back)back.hidden=true;document.body.removeAttribute('data-adc-mt2-document');document.body.removeAttribute('data-adc-mt2-reason');
  }
  function open(id,{reason=null,trigger=null,fromTra01=false,management=null}={}){
    const record=records().find(item=>item.id===id);if(!record||record.status==='pending')return false;
    const definition=specialized.find(item=>item.id===id);
    // DL-01 siempre requiere motivo; no reutilizar silenciosamente una solicitud anterior.
    if(id==='dl01'&&(!reason||!adcDL01Ready.has(reason)))return false;
    if(owned&&window.tab('tramites2')===false)return false;
    window.adcDueloNote?.close?.();
    if((id==='dj01'||id==='ol01'||id==='dl01'||id==='dj02')&&!fromTra01)window.adcTra01Panel?.setActiveForm?.(null);
    const previous=owned;
    const result=id==='ol01'&&fromTra01&&management?adcOLStartFromManagement(management,reason)!==false:id==='incapacidad'&&window.adcMotor01Pilot?adcMotor01Pilot.abrir().estado==='abierto':definition?definition.open(reason)!==false:id==='bd02'?adcBD02Open()!==false:adcOfficialForms.open(id,{trigger,smartViewer:true});
    if(!result)return false;
    if(id==='ol01'&&fromTra01&&management){
      window.adcTra01Panel?.setActiveForm?.('ol01');
      window.adcTra01Panel?.markFormActivity?.('ol01','En preparación');
    }
    if(id==='dl01'&&fromTra01&&management?.dl01){
      const d=management.dl01,schoolEl=document.getElementById('escuelaSelect');
      if(schoolEl&&d.institutionId&&[...schoolEl.options].some(opt=>opt.value===String(d.institutionId))){
        schoolEl.value=String(d.institutionId);
        schoolEl.dispatchEvent(new Event('change',{bubbles:true}));
      }
      for(const [fieldId,val] of [['desde',d.desde],['hasta',d.hasta],['presentacion',d.presentacion],['pago',d.pago]]){
        const control=document.getElementById(fieldId);
        if(control&&val){control.value=String(val);control.dispatchEvent(new Event('change',{bubbles:true}));}
      }
    }
    if(id==='dj01'&&fromTra01&&management){
      const mismatch=management.documents?.dj01?.institutionMismatch || (String(management.id||'').startsWith('illness:')?getDL01IllnessDraft()?.snapshot?.dj01InstitutionName:'');
      if(mismatch)window.adcDJ01Casilleros?.applyDraftField?.('dj01-p2-presentada',mismatch);
      else window.adcDJ01Casilleros?.applyManagementContext?.(management);
    }
    if(id==='dj02'){
      document.getElementById('adcDJ02FromSelector').hidden=fromTra01||!reason;
      if(fromTra01&&management?.institutionName){
        const sel=document.getElementById('dj02Presentada');
        const targetName=String(management.institutionName).trim();
        if(sel&&targetName){
          if(![...sel.options].some(opt=>opt.value===targetName))sel.append(new Option(targetName,targetName));
          sel.value=targetName;
          window.dj02Preview?.();
        }
      }
    }
    if(previous?.adapter)previous.adapter.disable();
    const adapter=definition?attach(definition):null;adapter?.enable();
    owned={id,view:definition?.view||(id==='bd02'?'bd02':'official'),adapter};
    document.body.dataset.adcMt2Document=id;
    for(const button of document.querySelectorAll('button'))if(/^← Volver a Mis trámites/.test(button.textContent.trim())&&button!==back)button.dataset.mt2LegacyBack='';
    if(reason)document.body.dataset.adcMt2Reason=reason;else document.body.removeAttribute('data-adc-mt2-reason');
    if(back){back.hidden=false;document.querySelector('body > .wrap').prepend(back);}
    return true;
  }
  document.addEventListener('DOMContentLoaded',()=>{
    if(!document.getElementById('adcTramites2'))return;
    back=document.createElement('button');back.type='button';back.className='adc-mt2-document-back';back.textContent='← Volver a Mis trámites';back.hidden=true;back.onclick=()=>{if(owned?.mounted)release();tab('tramites2')};
    document.querySelector('body > .wrap').prepend(back);
    const onViewChange=next=>{if(owned&&next!==owned.view)release()};
    if(window.adcNavigation?.onNavigate)window.adcNavigation.onNavigate(onViewChange);
    else{
      const previous=window.tab;
      window.tab=function(next){
        const result=previous.apply(this,arguments);if(result===false)return false;
        onViewChange(next);return result;
      };
    }
    // Las salidas de los motores se dirigen al catálogo propietario de esta apertura.
    document.addEventListener('click',event=>{
      if(!owned)return;
      const button=event.target.closest('button');
      if(button&&button!==back&&(/^← Volver a Mis trámites/.test(button.textContent.trim())||button.id==='adcTramiteBack')){
        event.preventDefault();event.stopImmediatePropagation();tab('tramites2');
      }
    },true);
  },{once:true});
  function showDL01(){
    const frame=document.querySelector('[data-mt2-viewer=dl01]'),preview=document.querySelector('#pdfResult iframe[data-adc-preview-state=ready]');
    if(owned?.id!=='dl01'||!frame||!preview||!adcPDFRequest?.url||adcPDFRequest.key!==adcPDFRequestKey())return false;
    if(owned.mounted)return true;
    const sourcePages=[...preview.contentDocument.querySelectorAll('canvas')],root=document.getElementById('adcTramites2'),actions=document.querySelector('#pdfResult > .status');
    if(!root||!sourcePages.length||!actions)return false;
    let workspace=document.getElementById('adcMT2DL01Workspace');
    if(!workspace){
      workspace=document.createElement('section');workspace.id='adcMT2DL01Workspace';workspace.className='adc-mt2-viewer-host';workspace.setAttribute('aria-labelledby','adcMT2DL01Title');
      workspace.innerHTML='<h2 id="adcMT2DL01Title" tabindex="-1">DL-01 · Enfermedad o lesión común</h2><p data-mt2-dl01-context></p><div id="adcMT2DL01Pages" class="mt2-dl01-pages"></div>';root.append(workspace);
    }
    const title=workspace.querySelector('h2'),pages=workspace.querySelector('.mt2-dl01-pages');pages.replaceChildren();workspace.hidden=false;
    if(workspace.parentElement?.id==='adcMT2DL01Region')workspace.parentElement.hidden=false;
    workspace.querySelector('[data-mt2-dl01-context]').textContent=[document.getElementById('escuelaSelect').selectedOptions[0]?.textContent,...['desde','hasta'].map(id=>`${id==='desde'?'Desde':'Hasta'} ${document.getElementById(id).value.split('-').reverse().join('/')}`)].filter(Boolean).join(' · ');
    for(const [index,source] of sourcePages.entries()){
      const canvas=document.createElement('canvas');canvas.width=source.width;canvas.height=source.height;
      canvas.style.width=source.style.width;canvas.style.height=source.style.height;canvas.setAttribute('role','img');canvas.setAttribute('aria-label',`DL-01 completado · página ${index+1} de ${sourcePages.length}`);
      canvas.getContext('2d').drawImage(source,0,0);pages.append(canvas);
    }
    const actionsAnchor=document.createComment('Acciones originales DL-01');actions.before(actionsAnchor);
    owned.adapter.disable();(workspace.querySelector('.adc-pdf-viewer')||pages).before(actions);
    owned.view='tramites2';owned.mounted={actions,actionsAnchor,pages,workspace};
    window.tab('tramites2');document.body.dataset.adcMt2Dl01Ready='true';
    owned.adapter=attach({id:'dl01-mt2',size:'#adcMT2DL01Pages'});owned.adapter.enable();
    if(back)workspace.prepend(back);
    workspace.style.scrollMarginTop=((document.querySelector('.adc-start-header')?.offsetHeight||0)+16)+'px';
    title.focus({preventScroll:true});workspace.scrollIntoView({block:'start'});return true;
  }
  async function openIllness({institutionId,from,until,presentation='',presentationMode=null,savedSnapshot=null,managementId=null,onStart=()=>{},onBackToStep3=()=>{}}){
    const reason='Enfermedad o lesión común';
    let snapshot;
    if(savedSnapshot){
      snapshot=structuredClone(savedSnapshot);
      if(snapshot.reason!==reason||!snapshot.institution?.name||!snapshot.fields?.nombre||!adcPersonalValid(snapshot.fields.dni,7,8)||!date(snapshot.fields.desde)||!date(snapshot.fields.hasta)||snapshot.fields.hasta<snapshot.fields.desde||!Array.isArray(snapshot.rows)||!snapshot.rows.length){
        throw Error('El trámite guardado no es válido y no se modificó.');
      }
      institutionId=snapshot.institution.id;
      from=snapshot.fields.desde;
      until=snapshot.fields.hasta;
      presentation=snapshot.fields.presentacion||'';
    }else{
      const institution=inst.find(item=>String(item.id)===String(institutionId));
      if(!institution?.name?.trim())throw Error('Elegí una institución del perfil docente.');
      const profileField=id=>document.getElementById(id)?.value||'';
      const fields={nombre:profileField('nombre'),dni:profileField('dni'),sexo:profileField('sexo'),desde:from,hasta:until,pago:'con',presentacion:presentation,disposicion:'',justifica:''};
      if(!fields.nombre.trim()||!adcPersonalValid(fields.dni,7,8))throw Error('Completá el nombre y un DNI válido en Mi perfil docente.');
      if(!date(from)||!date(until)||until<from)throw Error('Completá un período válido en Desde y Hasta.');
      const rows=dl01AffectedWithIntervals(institution,from,until);
      if(!rows.length)throw Error('No hay cargos u horas del perfil con actividad en ese período. Revisá las fechas y los horarios de la institución.');
      if(rows.some(({e})=>!mapping(e,reason,'con')[0]||!turnoNormalizado(e.turno)||turnoNormalizado(e.turno)==='Otro'||!dl01HasCompatibleCode(e,institution,reason)))throw Error('Completá turno, situación de revista y código de cargo/nivel en los cargos de esta institución del perfil docente.');
      snapshot=structuredClone({fields,institution,rows,reason});
    }
    managementId=managementId||snapshot.managementId||`illness:${snapshot.institution.id}:${from}:${until}`;
    snapshot.managementId=managementId;
    const priorDraft=getDL01IllnessDraft();
    const samePresentation=savedSnapshot&&priorDraft?.snapshot?.managementId===managementId&&priorDraft.snapshot.fields.presentacion===snapshot.fields.presentacion;
    presentationMode=presentationMode||snapshot.presentationMode||(samePresentation?priorDraft.presentationMode:null)||'automatic';
    snapshot.presentationMode=presentationMode;
    const draftStatus=savedSnapshot?priorDraft?.status||'in-progress':'in-progress';
    const persisted=saveDL01IllnessDraft(snapshot,draftStatus,presentationMode);
    if(!persisted.ok)throw Error(`No se pudo conservar el trámite en este dispositivo. ${persisted.error||''}`.trim());
    if(window.tab('tramites2')===false)throw Error('No se pudo confirmar el guardado del documento anterior.');
    if(owned)release();
    onStart();
    const root=document.getElementById('adcTramites2');let workspace=document.getElementById('adcMT2DL01Workspace');
    if(!workspace){workspace=document.createElement('section');workspace.id='adcMT2DL01Workspace';workspace.className='adc-mt2-viewer-host';workspace.setAttribute('aria-labelledby','adcMT2DL01Title');workspace.innerHTML='<h2 id="adcMT2DL01Title" tabindex="-1">DL-01 · Enfermedad o lesión común</h2><p data-mt2-dl01-context></p><div data-dl01-acc1-top></div><div id="adcMT2DL01Pages" class="mt2-dl01-pages"></div><div data-dl01-acc1-bottom></div><div data-dl01-acc1-preview hidden></div>';root.append(workspace);}
    workspace.querySelector('#adcMT2DL01Title').textContent='Enfermedad o Lesión Común (Formulario DL-01)';
    let accTop=workspace.querySelector('[data-dl01-acc1-top]');
    let accBottom=workspace.querySelector('[data-dl01-acc1-bottom]');
    let accPreview=workspace.querySelector('[data-dl01-acc1-preview]');
    if(!accTop||!accBottom||!accPreview){
      accTop=document.createElement('div');accTop.dataset.dl01Acc1Top='';
      accBottom=document.createElement('div');accBottom.dataset.dl01Acc1Bottom='';
      accPreview=document.createElement('div');accPreview.dataset.dl01Acc1Preview='';accPreview.hidden=true;
      workspace.querySelector('[data-mt2-dl01-context]').after(accTop);
      workspace.querySelector('#adcMT2DL01Pages').after(accBottom,accPreview);
    }
    const affectedEntries=new Set((snapshot.rows||[]).map(row=>row.e));
    const illnessPosts={},illnessRevistas=[];
    (snapshot.institution?.entries||[]).forEach((entry,idx)=>{
      const uid=entry.djUid||String(idx);
      const included=!affectedEntries.size||affectedEntries.has(entry);
      illnessPosts[`${snapshot.institution.id}:${uid}`]={included,schoolId:String(snapshot.institution.id),uid,revista:entry.revista||'',turno:entry.turno||''};
      if(included)illnessRevistas.push({uid,label:entry.type==='cargo'?entry.cargoName:entry.subject||`Cargo ${idx+1}`,revista:entry.revista||'',turno:entry.turno||''});
    });
    const illnessInstitutionAdapter={
      key:()=>`illness:${from}:${until}`,
      name:()=>snapshot.institution.name,
      documents:['DL-01 · Disposición de Licencia','OL-01 · Solicitud de licencia','DJ-01 · Declaración jurada'],
      mismatch:()=>snapshot.dj01InstitutionName||'',
      note:name=>{const previous=snapshot.dj01InstitutionName;snapshot.dj01InstitutionName=name;const saved=saveDL01IllnessDraft(snapshot,'in-progress',presentationMode);if(!saved.ok){snapshot.dj01InstitutionName=previous;throw Error(saved.error||'No se pudo guardar el cambio.');}},
      change:async id=>{
        const next=dl01SnapshotForInstitution(snapshot,id);
        next.dj01InstitutionName='';
        const inDJ=document.body.dataset.adcMt2Document==='dj01';
        await openIllness({savedSnapshot:next,presentationMode,onBackToStep3});
        window.adcTra01Panel?.resetSteps?.();
        if(inDJ){
          open('dj01',{fromTra01:true,management:window.adcTra01Panel?.getActiveManagement?.()||{id:`illness:${id}:${from}:${until}`,dl01:{institutionId:id}}});
          window.adcTra01Panel?.setActiveForm?.('dj01');djRender();
        }
      }
    };
    const illnessMgmt=window.adcTra01Panel?.startManagement?.({
      id:managementId||`illness:${snapshot.institution.id}:${from}:${until}`,
      resume:Boolean(savedSnapshot),
      reason,
      ol01Status:'CONFIRMADO',
      requestKind:'first',
      title:'Enfermedad o lesión común · DL-01',
      activeStep:'dl01',
      institutionId:String(snapshot.institution.id),
      institutionName:snapshot.institution.name,
      period:`${fmt(from)} al ${fmt(until)}`,
      dl01:{institutionId:snapshot.institution.id,desde:from,hasta:until,presentacion:snapshot.fields.presentacion||'',pago:snapshot.fields.pago||'con'},
      posts:illnessPosts,
      illnessSnapshot:structuredClone(snapshot),
      revistasByPost:illnessRevistas,
      institution:illnessInstitutionAdapter
    })||{id:`illness:${snapshot.institution.id}:${from}:${until}`,reason,dl01:{institutionId:snapshot.institution.id,desde:from,hasta:until,presentacion:snapshot.fields.presentacion||'',pago:snapshot.fields.pago||'con'},posts:illnessPosts,illnessSnapshot:structuredClone(snapshot)};
    const {sidebar,main}=ensureDL01WorkspaceLayout(workspace,{
      title:'Enfermedad o lesión común · DL-01',
      reason,
      ol01Status:'CONFIRMADO',
      institutionName:snapshot.institution.name,
      institution:illnessInstitutionAdapter,
      management:illnessMgmt,
      period:`${fmt(from)} al ${fmt(until)}`
    });
    const pages=workspace.querySelector('.mt2-dl01-pages');pages.replaceChildren();workspace.hidden=false;
    workspace.querySelector('[data-mt2-dl01-context]').textContent=`${snapshot.institution.name} · Desde ${fmt(from)} · Hasta ${fmt(until)}`;
    if(snapshot.rows.some(adcDL01NeedsReview))workspace.querySelector('[data-mt2-dl01-context]').textContent+=' · Revisá las fechas de alta y baja: hay cargos cuya vigencia requiere revisión.';
    let navigation=workspace.querySelector('.mt2-dl01-navigation');
    if(!navigation){navigation=document.createElement('div');navigation.className='mt2-dl01-navigation';}
    workspace.querySelector('[data-mt2-dl01-context]').after(navigation);
    const backStep=document.createElement('button');backStep.type='button';backStep.className='mt2-secondary';backStep.textContent='Volver atrás';navigation.replaceChildren(backStep);
    const actions=document.createElement('div');actions.className='status';
    const status=document.createElement('p');status.setAttribute('role','status');status.textContent='Preparando DL-01 con los datos del perfil docente…';
    const download=document.createElement('a');download.textContent='Descargar DL-01 completado';download.download='DL-01-enfermedad-comun.pdf';download.hidden=true;
    const print=document.createElement('button');print.type='button';print.textContent='Imprimir DL-01';print.disabled=true;print.dataset.mt2Dl01Print='';actions.append(download,print,status);
    const vpiHost=main.querySelector('.adc-dl01-vpi-host,.adc-pdf-viewer')||pages;
    vpiHost.before(actions);
    let nextRow=workspace.querySelector('.mt2-dl01-next-row');
    if(!nextRow){
      nextRow=document.createElement('div');
      nextRow.className='mt2-dl01-next-row';
      nextRow.innerHTML='<button type="button" class="mt2-dl01-next-btn" data-dl01-next-step><span>Continuar al Siguiente Paso</span><span aria-hidden="true">›</span></button>';
    }
    vpiHost.before(nextRow);
    const nextBtn=nextRow.querySelector('[data-dl01-next-step]');
    nextBtn.onclick=async()=>{
      nextBtn.disabled=true;
      try{
        if(await window.adcSchoolObligation?.savePending?.()===false)return;
        window.adcTra01Panel?.openStepById?.('ol01',nextBtn);
      }finally{nextBtn.disabled=false;}
    };
    const printFrame=document.createElement('iframe');printFrame.hidden=true;printFrame.title='Copia de impresión DL-01';printFrame.dataset.mt2Dl01PrintFrame='';main.append(printFrame);
    const mounted={actions,pages,workspace,printFrame,url:null,onBackToStep3,snapshot,presentationMode},scope=window.adcUserStorage?.scope?.();
    owned={id:'dl01',view:'tramites2',adapter:null,mounted};
    backStep.onclick=()=>{const {onBackToStep3,snapshot:savedSnapshot,presentationMode:savedMode}=mounted;release();onBackToStep3(savedSnapshot,savedMode);};
    const current=()=>owned?.mounted===mounted&&scope===window.adcUserStorage?.scope?.();
    document.body.dataset.adcMt2Document='dl01';document.body.dataset.adcMt2Reason=reason;document.body.dataset.adcMt2Dl01Ready='loading';
    if(back){back.hidden=false;back.textContent='← Volver a Trámites';workspace.prepend(back)}workspace.style.scrollMarginTop=((document.querySelector('.adc-start-header')?.offsetHeight||0)+16)+'px';workspace.scrollIntoView({block:'start'});
    const obligation=window.adcSchoolObligation?.mount({host:main,snapshot,onApply:()=>openIllness({savedSnapshot:structuredClone(snapshot),presentationMode,onBackToStep3})});
    if(obligation&&!obligation.ready){status.textContent='Completá el tipo de obligación para preparar el formulario.';document.body.dataset.adcMt2Dl01Ready='true';return true;}
    try{
      const result=await adcDL01BuildPdf(snapshot);if(!current())return false;
      for(const message of result.warnings){const warning=document.createElement('p');warning.className='warning';warning.textContent=message;actions.append(warning)}
      mounted.url=URL.createObjectURL(new Blob([result.pdf],{type:'application/pdf'}));download.href=mounted.url;download.hidden=false;
      const ready=await adcDL01ShowPreview(printFrame,result.pdf,mounted,print,status,{isCurrent:current});if(!current())return false;if(!ready)throw Error(status.textContent);
      for(const [index,source] of [...printFrame.contentDocument.querySelectorAll('canvas')].entries()){
        const page=document.createElement('div');page.className='mt2-dl01-page';page.dataset.pageIndex=String(index);
        const canvas=document.createElement('canvas');canvas.width=source.width;canvas.height=source.height;canvas.style.width=source.style.width;canvas.style.height=source.style.height;canvas.setAttribute('role','img');canvas.setAttribute('aria-label',`DL-01 completado · página ${index+1} de ${result.pagesGenerated}`);canvas.getContext('2d').drawImage(source,0,0);page.append(canvas);pages.append(page);
      }
      function editorOverlay(pageIndex,{left,top,width,label,type,value,options,onChange}){
        const wrapper=pages.querySelector(`[data-page-index="${pageIndex}"]`);
        if(!wrapper)return null;
        const input=document.createElement(type==='select'?'select':'input');
        input.className='mt2-dl01-editor-overlay';input.setAttribute('aria-label',label);
        input.style.left=`${left/612*100}%`;input.style.top=`${top/1008.12*100}%`;input.style.width=`${width/612*100}%`;
        if(type==='select'){
          input.add(new Option('Elegí una institución',''));
          for(const item of options)input.add(new Option(item.institution.name,String(item.institution.id)));
          input.value=String(value);
        }else{input.type='date';input.lang='es-AR';input.value=value}
        input.addEventListener('change',()=>onChange(input.value,input));
        wrapper.append(input);
        const measure=document.createElement('canvas').getContext('2d');
        if(measure){
          const text=type==='select'?input.selectedOptions[0]?.textContent||'':input.value.split('-').reverse().join('/');
          const reserve=type==='select'?28:34,available=Math.max(0,input.clientWidth-reserve),style=getComputedStyle(input);
          let size=12;
          while(size>9){
            measure.font=`${style.fontWeight} ${size}px ${style.fontFamily}`;
            if(measure.measureText(text).width<=available)break;
            size=Math.max(9,size-.5);
          }
          input.style.fontSize=`${size}px`;
        }
        return input;
      }
      function refreshRecent(items){
        const body=sidebar.querySelector('[data-dl01-recent-body]'),recentStatus=sidebar.querySelector('[data-dl01-recent-status]');
        body.replaceChildren();
        try{items=items||readDL01Recent()}
        catch(error){recentStatus.textContent=error.message;return}
        if(!items.length){
          const row=document.createElement('tr'),cell=document.createElement('td');cell.colSpan=3;cell.textContent='Todavía no hay trámites descargados o impresos.';row.append(cell);body.append(row);recentStatus.textContent='El historial se conserva en este dispositivo y no se sincroniza.';return;
        }
        for(const item of items){
          const row=document.createElement('tr');
          const days=dl01CalendarDays(item.from,item.until);
          for(const text of [item.institutionName,`${fmt(item.from)} – ${fmt(item.until)}`,`${days} ${days===1?'día':'días'} · ${item.reason} · ${item.output==='print'?'Impreso':'Descargado'}`]){
            const cell=document.createElement('td');cell.textContent=text;row.append(cell);
          }
          body.append(row);
        }
        recentStatus.textContent=`Se muestran hasta ${dl01RecentLimit} salidas recientes. Este historial es local y no se sincroniza.`;
      }
      function recordOutput(output){
        const item={institutionId:String(snapshot.institution.id),institutionName:snapshot.institution.name,from:snapshot.fields.desde,until:snapshot.fields.hasta,reason:snapshot.reason,output,createdAt:new Date().toISOString()};
        const items=writeDL01Recent(item);refreshRecent(items);
        const alternatives=dl01InstitutionOptions(snapshot).filter(({institution})=>String(institution.id)!==String(snapshot.institution.id));
        if(alternatives.length){
          const suggestion=document.createElement('dialog');suggestion.className='mt2-dl01-suggestion';
          const message=document.createElement('p');message.textContent='¿Querés que ahora hagamos lo mismo para otra institución?';
          const controls=document.createElement('div');controls.className='mt2-dl01-suggestion-actions';
          const yes=document.createElement('button');yes.type='button';yes.textContent='Sí';
          const no=document.createElement('button');no.type='button';no.className='mt2-secondary';no.textContent='Ahora no';
          controls.append(yes,no);suggestion.append(message,controls);workspace.append(suggestion);
          const close=()=>{suggestion.close();suggestion.remove()};
          no.onclick=close;
          yes.onclick=()=>{close();const selector=pages.querySelector('[data-dl01-institution]');selector?.focus();selector?.classList.remove('mt2-dl01-institution-pulse');void selector?.offsetWidth;selector?.classList.add('mt2-dl01-institution-pulse');};
          suggestion.addEventListener('close',()=>suggestion.remove(),{once:true});
          suggestion.showModal();yes.focus();
        }
      }
      refreshRecent();
      const hasObligation=Boolean(window.adcSchoolObligation?.description?.(snapshot));
      const effectiveRows=hasObligation?snapshot.rows.slice(0,1):snapshot.rows;
      const options=dl01InstitutionOptions(snapshot);
      let pageIndex=0;
      for(let start=0;start<effectiveRows.length;start+=5){
        const batch=effectiveRows.slice(start,start+5),two=effectiveRows.length>2;
        const institutionPage=pages.querySelector(`[data-page-index="${pageIndex}"]`);
        if(institutionPage){
          const control=editorOverlay(pageIndex,{left:two?143.8:129.1,top:two?238.2:243.8,width:two?212:167.8,label:'Unidad Educativa',type:'select',value:snapshot.institution.id,options,onChange:(value,input)=>{
            try{
              const next=dl01SnapshotForInstitution(snapshot,value);
              openIllness({savedSnapshot:next,presentationMode,onBackToStep3:mounted.onBackToStep3}).catch(error=>{status.textContent=error.message});
            }catch(error){input.value=String(snapshot.institution.id);status.textContent=error.message}
          }});
          if(control){control.dataset.dl01Institution='';control.disabled=options.length<2;}
        }
        pageIndex+=two?2:1;
      }
      const footerLayouts=dl01FooterPageLayouts(effectiveRows);
      for(const [index,two] of footerLayouts){
        editorOverlay(index,{left:two?77.5:75.3,top:two?815.5:782.8,width:two?119.9:74.6,label:'Fecha de entrega del trámite',type:'date',value:snapshot.fields.presentacion,onChange:(value,input)=>{
          if(!date(value)){input.value=snapshot.fields.presentacion;status.textContent='Elegí una fecha válida para la entrega.';return}
          const next={...structuredClone(snapshot),fields:{...snapshot.fields,presentacion:value}};
          openIllness({savedSnapshot:next,presentationMode:'manual',onBackToStep3:mounted.onBackToStep3}).catch(error=>{status.textContent=error.message});
        }});
      }
      const outputComplete=output=>{
        try{
          recordOutput(output);
          window.adcTra01Panel?.markFormActivity?.('dl01',output==='print'?'Impresión solicitada':'Descarga iniciada');
          const completed=clearDL01IllnessDraft();
          owned.acc1?.setSaveState(completed.ok?'local':'error',completed.ok?'Salida registrada en el historial reciente; trámite retirado del proceso.':`La salida se registró, pero no se pudo retirar el trámite en proceso. ${completed.error||''}`.trim());
        }catch(error){owned.acc1?.setSaveState('error',`La salida se inició, pero no se pudo guardar en el historial; el trámite sigue disponible. ${error.message}`);}
      };
      try{adcDL01StorePending(adcPersonalDigits(snapshot.fields.dni),snapshot.rows.map(({e})=>{const [,ref]=mapping(e,reason,'con'),[articulo,inciso='']=ref.split('-');return {articulo,inciso,motivo:dj02Motivo(reason),desde:from,hasta:until,unidad:snapshot.institution.name,disposicion:''}}))}catch{status.textContent+=' El PDF está listo, pero no se pudo guardar su antecedente pendiente.'}
      owned.adapter=attach({id:'dl01-mt2',size:'#adcMT2DL01Pages'});owned.adapter.enable();document.body.dataset.adcMt2Dl01Ready='true';
      if(window.adcMotor01Acc1&&window.adcMotor01Drafts){
        owned.acc1?.destroy?.();
        const draftId=dl01IllnessDraftId;
        const activeEntry={id:draftId,code:'DL-01',title:'DL-01 · Enfermedad o lesión común'};
        const getContext=()=>({entry:activeEntry,bytes:result.pdf,diagnostics:{...snapshot,pagesGenerated:result.pagesGenerated},onClear:null});
        owned.acc1=window.adcMotor01Acc1.create({
          topMount:accTop,bottomMount:accBottom,previewMount:accPreview,
          drafts:window.adcMotor01Drafts,optIn:true,draftId,
          getContext,
          canClear:()=>window.adcMotor01Drafts.has(draftId),
          clearQuestion:'¿Querés limpiar DL-01 de Enfermedad o lesión común? Se eliminará únicamente su borrador experimental aislado.',
          noteText:'El guardado y la limpieza de esta ficha son locales y experimentales; no modifican el perfil docente ni los trámites productivos.',
          onDownload:()=>{
            download.click();
            outputComplete('download');
          },
          onPrint:()=>{
            if(!printFrame.contentWindow){owned.acc1?.setSaveState('error','Volvé a generar el DL-01 antes de imprimir.');return;}
            try{
              printFrame.contentWindow.focus();printFrame.contentWindow.print();
              outputComplete('print');
            }catch(error){owned.acc1?.setSaveState('error','No se pudo iniciar la impresión. '+error.message);}
          },
          onSave:()=>{
            return saveDL01IllnessDraft(snapshot,'draft',presentationMode);
          },
          onClear:()=>{
            const cleared=clearDL01IllnessDraft();
            if(cleared.ok){
              pages.replaceChildren();
              download.hidden=true;
              print.disabled=true;
              if(mounted.url){URL.revokeObjectURL(mounted.url);mounted.url=null;}
              document.body.dataset.adcMt2Dl01Ready='idle';
            }
            return cleared.ok?{ok:true,message:'DL-01 experimental limpiado; el perfil docente y los trámites productivos siguen intactos.'}:{ok:false,error:cleared.error};
          }
        });
        owned.acc1.setDocument(activeEntry);
        download.hidden=true;
        print.hidden=true;
      }
      workspace.querySelector('h2').focus({preventScroll:true});return true;
    }catch(error){if(current())status.textContent=error.message;throw error;}
  }
  function savePendingIllnessDraft(){
    const state=getDL01IllnessDraft();
    if(!state?.snapshot)return {ok:false,error:'No hay un trámite de Enfermedad común en proceso.'};
    return saveDL01IllnessDraft(state.snapshot,'draft',state.presentationMode||'automatic');
  }
  function dismissPendingIllness(){
    window.adcTra01Panel?.resetSteps?.();
    return clearDL01IllnessDraft();
  }
  function openPendingIllness({onBackToStep3=()=>{}}={}){
    const state=getDL01IllnessDraft();
    if(!state?.snapshot)throw Error('No hay un trámite guardado para abrir.');
    return openIllness({
      savedSnapshot:state.snapshot,
      presentationMode:state.presentationMode||'automatic',
      onBackToStep3
    });
  }
  function getStorageKeys(store){
    if(typeof store.keys==='function')return store.keys();
    return Array.from({length:store.length},(_,index)=>store.key(index)).filter(Boolean);
  }
  function readDraft(store,key){
    const raw=store.getItem(key);
    if(raw===null)return null;
    try{return {data:JSON.parse(raw),error:''}}
    catch(error){return {data:null,error:error.message||'Formato de borrador inválido.'}}
  }
  function draftInstitution(data,formId){
    const snapshot=data?.snapshot||data?.state?.snapshot||{};
    const values=data?.values||snapshot.fields||{};
    const form=(window.adcOfficialFormsData||[]).find(item=>item.id===formId);
    const direct=snapshot.institution||data?.institution;
    if(direct&&Array.isArray(direct.entries)&&direct.name)return direct;
    const id=direct?.id??data?.selectedSchool??values.school??'';
    const name=direct?.name??data?.selectedSchoolName??data?.presentedAt??values[form?.institutionField||'']??values.institucion??values.establecimiento??'';
    const schools=typeof inst!=='undefined'&&Array.isArray(inst)?inst:[];
    const normalized=value=>String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
    return schools.find(item=>(id!==''&&String(item.id)===String(id))||(name&&normalized(item.name)===normalized(name)))||null;
  }
  function savedAtFor(data){
    return data?.savedAt||data?._adcDraft?.savedAt||data?.metadata?.savedAt||'';
  }
  function retentionFor(savedAt,institution){
    if(!savedAt)return {expired:false,label:'Fecha pendiente: borrador heredado sin fecha de guardado.'};
    const saved=new Date(savedAt);
    if(!Number.isFinite(saved.getTime()))return {expired:false,label:'Fecha pendiente: la fecha de guardado no es válida.'};
    if(!institution)return {expired:false,label:'Fecha pendiente: no se pudo identificar la institución.'};
    const year=saved.getUTCFullYear()+1,calendar=window.adcRequestCalendarView;
    const status=calendar?.status?.(year,institution)||'Calendario escolar pendiente de confirmar.';
    const obligation=calendar?.firstSchoolObligation?.(year,institution);
    if(!obligation?.date||/pendiente/i.test(status))return {expired:false,label:`Fecha pendiente: falta confirmar la primera obligación del año lectivo ${year}.`};
    const today=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Argentina/Buenos_Aires',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
    const date=new Date(obligation.date+'T12:00:00Z');
    const label=`Se conservará hasta la primera obligación del año lectivo ${year} (${new Intl.DateTimeFormat('es-AR',{day:'2-digit',month:'long',year:'numeric',timeZone:'UTC'}).format(date)}).`;
    return {expired:obligation.date<=today,label};
  }
  function listDrafts(){
    const store=globalThis.adcUserStorage||localStorage,keys=getStorageKeys(store),items=[];
    const add=(id,title,details,data,error='',kind='')=>{
      const savedAt=savedAtFor(data),institution=draftInstitution(data,id.startsWith('official:')?id.slice(9):id);
      const retention=retentionFor(savedAt,institution);
      const savedLabel=savedAt&&Number.isFinite(new Date(savedAt).getTime())?`Guardado ${new Intl.DateTimeFormat('es-AR',{dateStyle:'medium',timeStyle:'short'}).format(new Date(savedAt))}`:'Fecha de guardado pendiente';
      items.push({id,title,details:[details,savedLabel].filter(Boolean).join(' · '),retentionLabel:error?`Fecha pendiente: no se pudo leer el borrador (${error}).`:retention.label,savedAt,expired:!error&&retention.expired,kind,error});
    };
    const currentBD02=keys.includes('adc-bd02-borrador-v1');
    for(const key of keys){
      if(key==='adc-sc01-borrador-v1'){
        const draft=readDraft(store,key);if(draft)add('sc01','SC-01 · Certificación de servicios docentes',draft.data?.institucion||'',draft.data,draft.error,'sc01');
      }else if(key==='adc-bd02-borrador-v1'||(key==='adc-official-form-bd02-draft-v1'&&!currentBD02)){
        const draft=readDraft(store,key);if(draft)add('bd02','BD-02 · Declaración de cargos y horarios',draft.data?.selectedSchoolName||'',draft.data,draft.error,'bd02');
      }else if(key.startsWith('adc-ol01-draft-')){
        const suffix=key.slice('adc-ol01-draft-'.length),draft=readDraft(store,key);
        if(draft)add(`ol01:${suffix}`,'OL-01 · Solicitud de licencia',[draft.data?.values?.school,draft.data?.values?.from,draft.data?.values?.until].filter(Boolean).join(' · '),draft.data,draft.error,'ol01');
      }else if(key.startsWith('adc-official-form-')&&key.endsWith('-draft-v1')&&!key.includes('bd02')){
        const id=key.slice('adc-official-form-'.length,-'-draft-v1'.length),draft=readDraft(store,key);
        if(draft){
          const form=(window.adcOfficialFormsData||[]).find(item=>item.id===id);
          add(`official:${id}`,`${form?.code?form.code+' · ':''}${form?.title||id}`,form?.catalogTitle||'',draft.data,draft.error,'official');
        }
      }
    }
    for(const draft of window.adcDJ01Drafts?.list?.()||[]){
      add(`dj01:${draft.id}`,'DJ-01 · Cargos y horarios',draft.presentedAt||draft.browserLabel||'',draft,'','dj01');
    }
    const illnessKey=window.adcMotor01Drafts?.keyFor?.(dl01IllnessDraftId);
    if(illnessKey){
      const draft=readDraft(store,illnessKey),state=draft?.data?.state;
      if(draft&&(draft.error||state?.kind===dl01IllnessDraftKind&&state.status==='draft')){
        const snapshot=state?.snapshot;
        add('dl01-illness','DL-01 · Enfermedad o lesión común',[snapshot?.institution?.name,snapshot?.fields?.desde,snapshot?.fields?.hasta].filter(Boolean).join(' · '),draft.data,draft.error,'dl01');
      }
    }
    let expiredCount=0;
    const visible=[];
    for(const item of items){
      if(item.expired){
        const result=deleteDraft(item.id);
        if(result.ok){expiredCount++;continue;}
        item.retentionLabel+=` No se pudo eliminar automáticamente: ${result.error||'error de almacenamiento'}.`;
      }
      visible.push(item);
    }
    visible.sort((a,b)=>(Date.parse(b.savedAt)||0)-(Date.parse(a.savedAt)||0));
    return {items:visible,expiredCount};
  }
  function openDraft(id){
    if(id==='dl01-illness')return Boolean(getDL01IllnessDraft()?.status==='draft');
    if(id==='sc01')return open('sc01');
    if(id==='bd02')return open('bd02');
    if(id.startsWith('official:'))return open(id.slice('official:'.length));
    if(id.startsWith('ol01:'))return window.adcOLDrafts?.open?.(id.slice('ol01:'.length))??false;
    if(id.startsWith('dj01:'))return window.adcDJ01Drafts?.open?.(id.slice('dj01:'.length))??false;
    return false;
  }
  function deleteDraft(id){
    if(id==='dl01-illness')return dismissPendingIllness();
    if(id==='sc01')return window.adcSC01Drafts?.delete?.()||{ok:false,error:'No está disponible la eliminación de SC-01.'};
    if(id==='bd02')return window.adcBD02Drafts?.delete?.()||{ok:false,error:'No está disponible la eliminación de BD-02.'};
    if(id.startsWith('official:'))return window.adcOfficialForms?.deleteDraft?.(id.slice('official:'.length))||{ok:false,error:'No está disponible la eliminación del formulario.'};
    if(id.startsWith('ol01:'))return window.adcOLDrafts?.delete?.(id.slice('ol01:'.length))||{ok:false,error:'No está disponible la eliminación de OL-01.'};
    if(id.startsWith('dj01:'))return window.adcDJ01Drafts?.delete?.(id.slice('dj01:'.length))||{ok:false,error:'No está disponible la eliminación de DJ-01.'};
    return {ok:false,error:'Tipo de borrador desconocido.'};
  }
  function dl01HasLegalFraming(e,snapshot,fallbackReason){
    const reason=snapshot?.reason||fallbackReason||'';
    if(reason==='Duelo'){
      if(!snapshot?.dueloRelation)return false;
      const [code]=typeof adcDueloCode==='function'?adcDueloCode(e.revista,snapshot.dueloRelation):[''];
      return Boolean(code||snapshot.allowUnconfirmedDuelo);
    }
    return Boolean(mapping(e,reason,'con')[0]);
  }
  function buildTra01DL01Snapshot(m){
    if(!m)throw Error('No hay una gestión activa para preparar DL-01.');
    const reason=m.reason||'Exámenes';
    const isJustified=reason==='Inasistencias (justificada)';
    const d=m.dl01||{};
    const dueloRelation=reason==='Duelo'&&typeof adcDueloRelations!=='undefined'
      ?(adcDueloRelations.find(([name])=>name===(d.relation||''))||null)
      :null;
    const allowUnconfirmedDuelo=Boolean(d.allowUnconfirmedDuelo);
    const institution=(typeof inst!=='undefined'&&Array.isArray(inst)?inst:[]).find(item=>String(item.id)===String(d.institutionId||m.institutionId||''))||null;
    if(!institution?.name?.trim())throw Error('Elegí una institución del perfil docente.');
    const profileField=id=>document.getElementById(id)?.value?.trim()||'';
    const fullName=profileField('nombre')||[profileField('perfilNombres'),profileField('perfilApellidos')].filter(Boolean).join(' ');
    const fields={
      nombre:fullName,
      dni:profileField('dni'),
      sexo:profileField('sexo')||'F',
      desde:d.desde||'',
      hasta:d.hasta||'',
      pago:d.pago||'con',
      presentacion:d.presentacion||'',
      disposicion:d.disposicion||'',
      justifica:isJustified?'si':''
    };
    const postsMap=m.posts||{};
    const eligibleEntries=(institution.entries||[]).filter((entry,idx)=>{
      const uid=entry.djUid||String(idx);
      const post=postsMap[`${institution.id}:${uid}`];
      if(reason==='Exámenes'&&entry.revista==='Suplente')return false;
      if(reason==='Duelo'&&dueloRelation&&!allowUnconfirmedDuelo&&typeof adcDueloCode==='function'&&!adcDueloCode(entry.revista,dueloRelation)[0]&&!post)return false;
      return post?Boolean(post.included):true;
    });
    const scopedInstitution={...institution,entries:eligibleEntries};
    let rows=date(fields.desde)&&date(fields.hasta)&&fields.hasta>=fields.desde?dl01AffectedWithIntervals(scopedInstitution,fields.desde,fields.hasta):[];
    if(!rows.length){
      rows=eligibleEntries.map(e=>({
        e,
        h:e.type==='cargo'?'':String(Number(e.hours)||(e.schedule||[]).reduce((sum,v)=>sum+(Number(v)||0),0)||'')
      }));
    }
    const snapshot={fields,institution:scopedInstitution,rows,reason,dueloRelation,allowUnconfirmedDuelo};
    const savedObligation=m.documents?.dl01Obligation?.values;
    if(savedObligation){fields.obligacion=savedObligation.obligacion||'';fields.obligacionEtiquetas=Array.isArray(savedObligation.obligacionEtiquetas)?savedObligation.obligacionEtiquetas.slice():[];if(savedObligation.desde===fields.desde&&savedObligation.hasta===fields.hasta){fields.obligacionModo=savedObligation.obligacionModo||'';fields.periodoClases=savedObligation.periodoClases||'';fields.periodoClasesContext=savedObligation.periodoClasesContext||'';}}
    return snapshot;
  }
  async function buildTra01DL01Pdf({management=null}={}){
    const m=management||window.adcTra01Panel?.getActiveManagement?.();
    if(!m)throw Error('No hay una gestión activa para preparar DL-01.');
    const reason=m.reason||'Enfermedad o lesión común';
    let snapshot=null;
    if(reason==='Enfermedad o lesión común'){
      const draft=getDL01IllnessDraft();
      if(draft?.snapshot&&(!m.id||!draft.snapshot.managementId||draft.snapshot.managementId===m.id))snapshot=structuredClone(draft.snapshot);
      else if(m.illnessSnapshot)snapshot=structuredClone(m.illnessSnapshot);
    }
    if(!snapshot)snapshot=buildTra01DL01Snapshot(m);
    const {rows=[],institution}=snapshot;
    if(!rows.length||rows.some(({e})=>!dl01HasLegalFraming(e,snapshot,reason)||!turnoNormalizado(e.turno)||turnoNormalizado(e.turno)==='Otro'||!dl01HasCompatibleCode(e,institution,snapshot.reason||reason))){
      throw Error('Revisá turno, situación de revista y código de cargo/nivel en Mi perfil docente para completar el DL-01.');
    }
    const result=await adcDL01BuildPdf(snapshot);
    return result.pdf;
  }
  async function openTra01DL01({management=null,trigger=null}={}){
    const m=management||window.adcTra01Panel?.getActiveManagement?.();
    if(!m)throw Error('No hay una gestión activa para abrir DL-01.');
    const snapshot=buildTra01DL01Snapshot(m);
    const {fields,institution,rows,reason}=snapshot;
    const isJustified=reason==='Inasistencias (justificada)';
    if(window.tab('tramites2')===false)throw Error('No se pudo confirmar el guardado del documento anterior.');
    window.adcExamNote?.close?.();
    window.adcDueloNote?.close?.();
    if(owned)release();
    const root=document.getElementById('adcTramites2');
    let workspace=document.getElementById('adcMT2DL01Workspace');
    if(!workspace){
      workspace=document.createElement('section');
      workspace.id='adcMT2DL01Workspace';
      workspace.className='adc-mt2-viewer-host';
      workspace.setAttribute('aria-labelledby','adcMT2DL01Title');
      root.append(workspace);
    }
    workspace.innerHTML='<div class="adc-long-doc-head"><div><h2 id="adcMT2DL01Title" tabindex="-1">DL-01 — Disposición de Licencia</h2><p class="adc-long-doc-sub">Formulario oficial calibrado · Datos precargados desde tu Perfil Docente y esta gestión</p></div></div><section class="adc-long-dl01-controls" data-tra01-dl01-controls></section><section class="adc-long-viewer-card" data-tra01-dl01-viewer></section>';
    workspace.querySelector('#adcMT2DL01Title').textContent=`${reason} (Formulario DL-01)`;
    const {sidebar}=ensureDL01WorkspaceLayout(workspace,{
      title:`${reason} · DL-01`,
      reason,
      ol01Status:m.ol01Status||'CONFIRMADO',
      institutionName:institution.name,
      management:m,
      period:date(fields.desde)&&date(fields.hasta)?`${fmt(fields.desde)} al ${fmt(fields.hasta)}`:''
    });
    sidebar.hidden=true;
    const region=document.getElementById('adcMT2DL01Region');
    if(region)region.dataset.tra01Clean='true';

    const controlsHost=workspace.querySelector('[data-tra01-dl01-controls]');
    const summaryLine=document.createElement('p');
    summaryLine.className='mt2-dl01-card-details';
    summaryLine.textContent=[
      institution.name,
      date(fields.desde)?`Desde ${fmt(fields.desde)}`:'',
      date(fields.hasta)?`Hasta ${fmt(fields.hasta)}`:'',
      `${rows.length} cargo(s)/espacio(s) incluido(s)`
    ].filter(Boolean).join(' · ');
    const presWrap=document.createElement('div');
    presWrap.className='adc-long-fields-grid';
    const presField=document.createElement('div');
    presField.className='adc-long-field';
    const presLbl=document.createElement('label');
    presLbl.textContent='Fecha de presentación';
    presLbl.htmlFor='adcTra01DL01Presentacion';
    const presInp=document.createElement('input');
    presInp.type='date';presInp.lang='es-AR';presInp.id='adcTra01DL01Presentacion';
    presInp.dataset.tra01Dl01Field='presentacion';
    presInp.value=fields.presentacion;
    presField.append(presLbl,presInp);
    presWrap.append(presField);
    controlsHost.append(summaryLine,presWrap);

    const viewerCard=workspace.querySelector('[data-tra01-dl01-viewer]');
    const toolbar=document.createElement('div');toolbar.className='adc-long-viewer-toolbar';
    const download=document.createElement('a');download.className='adc-long-download-btn';download.textContent='Descargar DL-01 (PDF)';download.download=`DL-01-${reason.toLowerCase().replace(/[^a-z0-9]+/g,'-')}.pdf`;download.hidden=true;
    // La justificada conserva su salida en el historial local: de ahí se valida que no sea consecutiva a otra.
    const recordJustifiedOutput=output=>{
      if(!isJustified)return;
      try{writeDL01Recent({institutionId:String(institution.id),institutionName:institution.name,from:fields.desde,until:fields.hasta,reason,output,createdAt:new Date().toISOString()});}
      catch(error){sheetStatus.textContent=`El PDF está listo, pero no se pudo guardar la salida en el historial local. ${error.message}`;}
    };
    download.addEventListener('click',()=>{window.adcTra01Panel?.markFormActivity?.('dl01','Descarga iniciada');recordJustifiedOutput('download');});
    const print=document.createElement('button');print.type='button';print.className='mt2-secondary';print.textContent='Imprimir DL-01';print.disabled=true;
    const stepsList=Array.isArray(m.steps)?m.steps:null;
    const dl01StepIdx=stepsList?stepsList.findIndex(step=>step.id==='dl01'):-1;
    const nextTra01Step=stepsList
      ?(dl01StepIdx>=0?stepsList[dl01StepIdx+1]||null:stepsList.find(step=>step.id==='ol01')||null)
      :{id:'ol01',code:'OL-01'};
    const nextBtn=document.createElement('button');nextBtn.type='button';nextBtn.className='mt2-open';
    nextBtn.textContent=`Continuar a ${nextTra01Step?.code||'siguiente paso'} →`;
    if(nextTra01Step)nextBtn.onclick=()=>window.adcTra01Panel?.openStepById?.(nextTra01Step.id,nextBtn);
    // Si el recorrido no tiene paso posterior al DL-01 (p. ej. justificada) no se ofrece un paso inexistente.
    if(nextTra01Step)toolbar.append(download,print,nextBtn);else toolbar.append(download,print);
    if(nextTra01Step){
      const nextRow=document.createElement('div');
      nextRow.className='mt2-dl01-next-row';
      nextRow.innerHTML='<button type="button" class="mt2-dl01-next-btn" data-dl01-next-step><span>Continuar al Siguiente Paso</span><span aria-hidden="true">›</span></button>';
      const visibleNext=nextRow.querySelector('[data-dl01-next-step]');
      visibleNext.onclick=async()=>{
        visibleNext.disabled=true;
        try{
          if(await window.adcSchoolObligation?.savePending?.()===false)return;
          window.adcTra01Panel?.openStepById?.(nextTra01Step.id,visibleNext);
        }finally{visibleNext.disabled=false;}
      };
      viewerCard.before(nextRow);
    }

    const sheetStatus=document.createElement('p');sheetStatus.className='adc-long-sheet-status';sheetStatus.setAttribute('role','status');
    const pagesScroll=document.createElement('div');pagesScroll.className='adc-long-pages-scroll';
    const pages=document.createElement('div');pages.id='adcMT2DL01Pages';pages.className='mt2-dl01-pages adc-long-dl01-pages';
    pagesScroll.append(pages);
    const normFoot=document.createElement('p');normFoot.className='adc-long-source';
    normFoot.textContent=isJustified
      ?'Inasistencia justificada: no constituye licencia y tiene tope anual propio según tu situación de revista. «Preparado» no equivale a presentado ni aprobado.'
      :reason==='Duelo'
        ?'Encuadre de referencia aplicado en hoja: Ley 647-E · Arts. 320-F (Tit.) / 334-E (Int.) / 343-E (Sup.) · Permiso por duelo con goce de haberes. «Preparado» no equivale a presentado ni aprobado.'
        :'Encuadre de referencia aplicado en hoja: Ley 647-E · Arts. 318-H (Tit.) / 333-D (Int.). «Preparado» no equivale a presentado ni aprobado.';
    const printFrame=document.createElement('iframe');printFrame.hidden=true;printFrame.title='Copia de impresión DL-01';
    viewerCard.append(toolbar,sheetStatus,pagesScroll,normFoot,printFrame);

    const mounted={actions:toolbar,pages,workspace,printFrame,url:null,snapshot},scope=window.adcUserStorage?.scope?.();
    owned={id:'dl01',view:'tramites2',adapter:null,mounted};
    const current=()=>owned?.mounted===mounted&&scope===window.adcUserStorage?.scope?.();
    document.body.dataset.adcMt2Document='dl01';document.body.dataset.adcMt2Reason=reason;document.body.dataset.adcMt2Dl01Ready='loading';
    if(back){back.hidden=false;back.textContent='← Volver a Trámites';workspace.prepend(back);}
    workspace.style.scrollMarginTop=((document.querySelector('.adc-start-header')?.offsetHeight||0)+16)+'px';
    workspace.querySelector('#adcMT2DL01Title')?.focus({preventScroll:true});
    workspace.scrollIntoView({block:'start'});

    const renderPdf=async()=>{
      sheetStatus.textContent='Preparando DL-01 oficial con tus datos precargados…';
      download.hidden=true;print.disabled=true;
      const obligation=window.adcSchoolObligation?.mount({host:controlsHost,snapshot,allowAnnualAssignments:true,onApply:async()=>{
        if(window.adcTra01Panel?.getActiveManagement?.()?.id!==m.id||!window.adcTra01Panel?.updateDocumentValues?.('dl01Obligation',{obligacion:fields.obligacion||'',obligacionEtiquetas:fields.obligacionEtiquetas||[],obligacionModo:fields.obligacionModo||'',periodoClases:fields.periodoClases||'',periodoClasesContext:fields.periodoClasesContext||'',desde:fields.desde,hasta:fields.hasta}))throw Error('No se confirmó el guardado en esta gestión.');
        await renderPdf();
      }});
      if(obligation&&!obligation.ready){pages.replaceChildren();sheetStatus.textContent='Completá el tipo de obligación para preparar el formulario.';document.body.dataset.adcMt2Dl01Ready='true';return true;}
      if(!fields.nombre||!adcPersonalValid(fields.dni,7,8)){
        sheetStatus.textContent='Completá tu nombre y DNI válido en Mi perfil docente para generar el PDF de DL-01.';
        document.body.dataset.adcMt2Dl01Ready='true';
        return true;
      }
      if(!rows.length||rows.some(({e})=>!dl01HasLegalFraming(e,snapshot,reason)||!turnoNormalizado(e.turno)||turnoNormalizado(e.turno)==='Otro'||!dl01HasCompatibleCode(e,institution,reason))){
        sheetStatus.textContent='Revisá turno, situación de revista y código de cargo/nivel en Mi perfil docente para completar el DL-01.';
        document.body.dataset.adcMt2Dl01Ready='true';
        return true;
      }
      try{
        const result=await adcDL01BuildPdf(snapshot);if(!current())return false;
        if(mounted.url)URL.revokeObjectURL(mounted.url);
        mounted.url=URL.createObjectURL(new Blob([result.pdf],{type:'application/pdf'}));
        download.href=mounted.url;download.hidden=false;
        const ready=await adcDL01ShowPreview(printFrame,result.pdf,mounted,print,sheetStatus,{isCurrent:current});
        if(!current()||!ready)return false;
        const originalPrintClick=print.onclick;
        print.onclick=()=>{
          window.adcTra01Panel?.markFormActivity?.('dl01','Impresión solicitada');
          recordJustifiedOutput('print');
          if(typeof originalPrintClick==='function')originalPrintClick();
        };
        pages.replaceChildren();
        for(const [index,source] of [...printFrame.contentDocument.querySelectorAll('canvas')].entries()){
          const page=document.createElement('div');page.className='mt2-dl01-page adc-long-dl01-page';page.dataset.pageIndex=String(index);
          const canvas=document.createElement('canvas');canvas.width=source.width;canvas.height=source.height;
          canvas.style.width=source.style.width;canvas.style.height=source.style.height;
          canvas.setAttribute('role','img');canvas.setAttribute('aria-label',`DL-01 completado · página ${index+1} de ${result.pagesGenerated}`);
          canvas.getContext('2d').drawImage(source,0,0);page.append(canvas);pages.append(page);
        }
        sheetStatus.textContent='DL-01 oficial listo con tus datos precargados. Revisá antes de descargar o imprimir.';
        document.body.dataset.adcMt2Dl01Ready='true';
        return true;
      }catch(error){
        if(current())sheetStatus.textContent=`No se pudo preparar DL-01: ${error.message}`;
        return false;
      }
    };

    presInp.onchange=()=>{
      fields.presentacion=presInp.value;
      snapshot.fields.presentacion=presInp.value;
      if(m.dl01)m.dl01.presentacion=presInp.value;
      renderPdf();
    };

    return renderPdf();
  }
  window.adcMT2Documents=Object.freeze({records,open,showDL01,openIllness,openTra01DL01,buildTra01DL01Pdf,getIllnessDraft:getDL01IllnessDraft,savePendingIllnessDraft,dismissPendingIllness,openPendingIllness,listDrafts,openDraft,deleteDraft});
})();
