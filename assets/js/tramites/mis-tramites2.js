// MT2-01: presentación aislada. Datos y apertura pertenecen al catálogo existente.
(() => {
  document.addEventListener('DOMContentLoaded',()=>{
    const root=document.getElementById('adcTramites2');
    if(!root||!window.adcMT2Documents||!window.adcMBITSearch)return;
    const search=window.adcMBITSearch.search;
    const explorerCatalog=window.adcOL01ExplorerCatalog||null;
    const forms=window.adcMT2Documents.records().map(source=>({...source,id:`form:${source.id}`,nativeId:source.id,displayCode:source.displayCode||source.code,kind:'form',source:{...source,actionLabel:source.id==='dl01'?'Elegir motivo':'Abrir formulario'}}));
    const reasons=tramites.map(item=>{
      const explorerMeta=explorerCatalog?.resolve?.(item[0])||null;
      return {id:`reason:${item[0]}`,kind:'reason',title:item[3],officialName:item[0],category:item[1],keywords:[item[2],...(explorerMeta?.searchAliases||[])].filter(Boolean),reason:item[0],status:'available',explorerMeta};
    });
    const groups=['Formularios docentes','Formularios para administrativos'];
    const formById=id=>forms.find(item=>item.nativeId===id);
    const el=(tag,text,cls)=>{const node=document.createElement(tag);if(text!==undefined)node.textContent=text;if(cls)node.className=cls;return node};
    const button=(text,cls)=>{const node=el('button',text,cls);node.type='button';return node};
    root.innerHTML=`<div class="mt2-heading"><p class="mt2-kicker">Tus gestiones, más cerca</p><h1 id="adcTramites2Title" tabindex="-1">Mis trámites</h1><p>Encontrá el formulario que necesitás o contanos qué trámite querés hacer.</p></div>
      <div class="mt2-layout"><aside class="mt2-panel mt2-frequent"><h2>Mis trámites frecuentes</h2><p class="mt2-muted">Tus accesos habituales, a mano.</p><div data-mt2-frequent></div><p class="mt2-footnote">Seleccioná un motivo para revisar el recorrido disponible.</p></aside>
      <div class="mt2-main"><div class="mt2-panel mt2-search"><h2>¿Qué trámite necesitás hacer?</h2><p class="mt2-muted">Buscá por nombre, motivo o código. Vos elegís cuándo continuar.</p><label for="adcMT2Search">Buscar trámite o formulario</label><div class="mt2-input-wrap"><span aria-hidden="true">⌕</span><input id="adcMT2Search" type="search" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="adcMT2Suggestions" autocomplete="off" placeholder="Ej.: enfermedad, duelo, DL-01, OL-01, DJ-02"><button type="button" data-mt2-clear aria-label="Limpiar búsqueda" hidden>×</button></div><p class="mt2-results-status" data-mt2-count role="status" aria-live="polite"></p><div id="adcMT2Suggestions" role="listbox" aria-label="Sugerencias de trámites y formularios" hidden></div><div data-mt2-selected></div></div>
      <div class="mt2-panel mt2-catalog"><div class="mt2-catalog-heading"><div><h2>Catálogo de formularios</h2><p class="mt2-muted">¿Ya sabés cuál necesitás? Abrilo directamente desde acá.</p></div><span class="mt2-total"></span></div><div class="mt2-category-tabs" role="tablist" aria-label="Categorías de formularios"></div><div id="adcMT2Catalog" class="mt2-grid" role="tabpanel"></div></div></div></div><p data-adc-start-status role="status" aria-live="polite"></p>`;
    const processPanel=el('section',undefined,'mt2-dl01-process-area');processPanel.hidden=true;processPanel.setAttribute('aria-labelledby','adcMT2DL01ProcessTitle');
    const draftsPanel=el('section',undefined,'mt2-dl01-drafts-area');
    const draftStatus=el('p','');draftStatus.setAttribute('role','status');draftStatus.setAttribute('aria-live','polite');draftStatus.className='mt2-drafts-status';
    const newPanel=el('section',undefined,'mt2-view-panel');newPanel.id='adcMT2ViewNew';newPanel.setAttribute('role','tabpanel');
    const guidedPanel=el('section',undefined,'mt2-view-panel mt2-guided-hub');guidedPanel.id='adcMT2ViewGuided';guidedPanel.setAttribute('role','tabpanel');
    const catalogPanel=el('section',undefined,'mt2-view-panel');catalogPanel.id='adcMT2ViewCatalog';catalogPanel.setAttribute('role','tabpanel');
    const savedPanel=el('section',undefined,'mt2-view-panel');savedPanel.id='adcMT2ViewDrafts';savedPanel.setAttribute('role','tabpanel');
    const viewTabs=el('div',undefined,'mt2-view-tabs');viewTabs.setAttribute('role','tablist');viewTabs.setAttribute('aria-label','Secciones de Mis trámites');
    const viewDefinitions=[['new','Trámite Nuevo',newPanel],['guided','Trámites comenzados',guidedPanel],['catalog','Catálogo de Formularios',catalogPanel],['drafts','Mis Borradores',savedPanel]];
    const viewButtons=new Map();
    for(const [id,label,panel] of viewDefinitions){
      const tab=button(label,'mt2-view-tab');tab.id=`adcMT2Tab${id}`;tab.dataset.mt2View=id;tab.setAttribute('role','tab');tab.setAttribute('aria-controls',panel.id);
      panel.setAttribute('aria-labelledby',tab.id);panel.tabIndex=0;panel.hidden=id!=='new';
      viewTabs.append(tab);viewButtons.set(id,tab);
    }
    const layout=root.querySelector('.mt2-layout'),startStatus=root.querySelector('[data-adc-start-status]');
    root.querySelector('.mt2-heading').after(processPanel,viewTabs,newPanel,guidedPanel,catalogPanel,savedPanel);
    newPanel.append(layout,startStatus);
    savedPanel.append(draftStatus,draftsPanel);
    let guidedFilter='all',guidedUndoTimer=null,guidedUndoBackup=null;
    let undoRemaining=20000,undoStarted=0,undoHover=false,undoFocus=false;
    const guidedStatus=el('p','','mt2-guided-status');guidedStatus.setAttribute('role','status');
    const syncLabels={local:'Guardado en este dispositivo',pending:'Cambios pendientes de sincronizar',saved:'Sincronizado con tu cuenta',conflict:'Hay versiones para revisar',error:'No se pudo sincronizar · copia local conservada'};
    function paintGestionesSync(){
      for(const badge of guidedPanel.querySelectorAll('[data-gestion-sync]')){
        let state='local';
        try{const keys=badge.dataset.gestionSyncId?window.adcUserStorage?.managementSyncKeys?.(badge.dataset.gestionSyncSource,badge.dataset.gestionSyncId):undefined;state=window.adcSyncUI?.gestionesStatus?.(keys)||'local';}catch{state='error';}
        const label=syncLabels[state]||syncLabels.local;if(badge.textContent!==label)badge.textContent=label;badge.dataset.syncState=state;
      }
    }
    function syncBadge(item=null){const badge=el('span','','mt2-guided-local-pill');badge.dataset.gestionSync='';if(item){badge.dataset.gestionSyncId=item.id;badge.dataset.gestionSyncSource=item.source;}else{badge.setAttribute('role','status');badge.setAttribute('aria-live','polite');}return badge;}
    window.addEventListener('adc:sync-state',paintGestionesSync);
    window.addEventListener('adc:user-storage',paintGestionesSync);
    const guidedUndoBar=el('div',undefined,'mt2-guided-undo-toast');guidedUndoBar.hidden=true;guidedUndoBar.setAttribute('role','status');guidedUndoBar.setAttribute('aria-live','polite');
    guidedPanel.append(guidedUndoBar);
    function formatRelativeTime(iso){
      if(!iso)return 'Recién';
      const d=new Date(iso);if(!Number.isFinite(d.getTime()))return 'Recién';
      const diffMs=Date.now()-d.getTime();
      const mins=Math.floor(diffMs/60000);
      if(mins<1)return 'Hace instantes';
      if(mins<60)return `Hace ${mins} min`;
      const time=new Intl.DateTimeFormat('es-AR',{hour:'2-digit',minute:'2-digit'}).format(d);
      const today=new Date();
      if(d.toDateString()===today.toDateString())return `Hoy · ${time}`;
      const yest=new Date(today);yest.setDate(today.getDate()-1);
      if(d.toDateString()===yest.toDateString())return `Ayer · ${time}`;
      return new Intl.DateTimeFormat('es-AR',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'}).format(d);
    }
    function armGuidedUndo(){clearTimeout(guidedUndoTimer);if(!undoHover&&!undoFocus){undoStarted=Date.now();guidedUndoTimer=setTimeout(()=>{guidedUndoBackup=null;guidedUndoBar.hidden=true;},undoRemaining);}}
    function pauseGuidedUndo(kind,value){if(!undoHover&&!undoFocus)undoRemaining=Math.max(0,undoRemaining-(Date.now()-undoStarted));if(kind==='hover')undoHover=value;else undoFocus=value;armGuidedUndo();}
    guidedUndoBar.addEventListener('mouseenter',()=>pauseGuidedUndo('hover',true));guidedUndoBar.addEventListener('mouseleave',()=>pauseGuidedUndo('hover',false));
    guidedUndoBar.addEventListener('focusin',()=>pauseGuidedUndo('focus',true));guidedUndoBar.addEventListener('focusout',event=>{if(!guidedUndoBar.contains(event.relatedTarget))pauseGuidedUndo('focus',false);});
    function showGuidedUndo(label,backup){
      clearTimeout(guidedUndoTimer);
      guidedUndoBackup=backup;
      guidedUndoBar.replaceChildren();
      const msg=el('span',`Se eliminó «${label}».`);
      const undoBtn=button('Deshacer','mt2-open');
      undoBtn.onclick=()=>{
        clearTimeout(guidedUndoTimer);
        if(guidedUndoBackup&&!window.adcTra01Panel?.restoreManagement?.(guidedUndoBackup)){guidedStatus.textContent='No se pudo restaurar la gestión. Podés intentar nuevamente.';return;}
        const restoredId=guidedUndoBackup?.record?.id;
        guidedUndoBackup=null;guidedUndoBar.hidden=true;renderGuidedHub();focusGuidedRow(restoredId);
      };
      const closeBtn=button('×','mt2-dialog-close');closeBtn.setAttribute('aria-label','Cerrar aviso');
      closeBtn.onclick=()=>{clearTimeout(guidedUndoTimer);guidedUndoBackup=null;guidedUndoBar.hidden=true;};
      guidedUndoBar.append(msg,undoBtn,closeBtn);
      guidedUndoBar.hidden=false;
      undoRemaining=20000;undoHover=guidedUndoBar.matches(':hover');undoFocus=guidedUndoBar.contains(document.activeElement);armGuidedUndo();
      undoBtn.focus({preventScroll:true});
    }
    function focusGuidedRow(id){const row=[...guidedPanel.querySelectorAll('[data-mt2-guided-row]')].find(node=>node.dataset.mt2GuidedRow===id);(row?.querySelector('button')||guidedPanel.querySelector('[aria-pressed=true]'))?.focus({preventScroll:true});}
    async function resumeFromHub(item){try{if(!await window.adcTra01Panel.resumeManagement(item.id,item.source))throw Error('La gestión no pudo abrirse.');return true;}catch(error){const msg='No se pudo continuar. '+error.message;guidedStatus.textContent=msg;startStatus.textContent=msg;return false;}}
    window.addEventListener('adc:account-locked',()=>{clearTimeout(guidedUndoTimer);guidedUndoBackup=null;guidedUndoBar.hidden=true;guidedStatus.textContent='La cuenta cambió. Recargá para continuar.';guidedPanel.replaceChildren(guidedStatus);});
    function renderGuidedHub(){
      let items;try{items=window.adcTra01Panel?.listAllUnified?.()||[];const error=window.adcTra01Panel?.getStorageError?.();if(error)throw Error(error);}catch(error){guidedStatus.textContent=error.message;guidedPanel.replaceChildren(guidedStatus);return;}
      const activeItems=items.filter(item=>item.status!=='finished');
      const finishedItems=items.filter(item=>item.status==='finished');
      const visibleItems=guidedFilter==='active'?activeItems:guidedFilter==='finished'?finishedItems:items;

      const wrap=el('div',undefined,'mt2-guided-content');
      const head=el('div',undefined,'mt2-guided-head');
      const headCopy=el('div',undefined,'mt2-guided-head-copy');
      const titleRow=el('div',undefined,'mt2-guided-title-row');
      titleRow.append(el('h2','Trámites comenzados'),syncBadge());
      headCopy.append(titleRow,el('p','Seguí gestionando el trámite que ya empezaste, revisá los finalizados o iniciá uno nuevo. Podés conservarlos aquí o sincronizarlos con tu cuenta para continuar en otro equipo.','mt2-muted'));
      const newBtn=button('+ Nuevo trámite paso a paso','mt2-open');
      newBtn.dataset.mt2GuidedNew='';
      newBtn.onclick=()=>openGuided(newBtn);
      head.append(headCopy,newBtn);
      wrap.append(head);
      if(window.adcConfig?.authMode==='supabase'){
        const syncAction=button('Ver sincronización de mi cuenta','mt2-secondary');syncAction.onclick=()=>window.adcSyncUI?.open?.();
        wrap.append(el('p','Para seguir desde otro equipo con tu misma cuenta, esperá a ver «Sincronizado con tu cuenta».','mt2-muted'),syncAction);
      }

      const lastSession=window.adcTra01Panel?.getActiveSession?.();
      const latestActive=activeItems.find(item=>item.id===lastSession?.id&&item.source===lastSession?.source)||activeItems[0]||null;
      if(latestActive){
        const hero=el('article',undefined,'mt2-guided-hero');
        hero.dataset.mt2GuidedHero=latestActive.id;
        const heroCopy=el('div',undefined,'mt2-guided-hero-copy');
        heroCopy.append(
          el('span','Seguí donde quedaste','mt2-guided-kicker'),
          el('h3',latestActive.title),
          el('p',`${latestActive.institutionName} · Último paso: ${latestActive.activeStepLabel} · ${latestActive.completedSteps} de ${latestActive.totalSteps} pasos (${latestActive.percent} %) · ${formatRelativeTime(latestActive.updatedAt)}`,'mt2-muted')
        );
        const bar=el('div',undefined,'mt2-guided-progress');
        const fill=el('span',undefined,'mt2-guided-progress-fill');fill.style.width=`${latestActive.percent}%`;
        bar.append(fill);heroCopy.append(bar);
        heroCopy.append(syncBadge(latestActive));
        const contBtn=button('Continuar','mt2-open');
        contBtn.onclick=()=>resumeFromHub(latestActive);
        hero.append(heroCopy,contBtn);
        wrap.append(hero);
      }

      const filters=el('div',undefined,'mt2-guided-filters');
      filters.setAttribute('role','group');filters.setAttribute('aria-label','Filtrar gestiones');
      for(const [key,label,cnt] of [['all','Todas',items.length],['active','En curso',activeItems.length],['finished','Finalizadas',finishedItems.length]]){
        const fbtn=button(`${label} (${cnt})`,'mt2-guided-filter-btn');
        fbtn.dataset.mt2GuidedFilter=key;
        fbtn.setAttribute('aria-pressed',String(guidedFilter===key));
        fbtn.onclick=()=>{guidedFilter=key;renderGuidedHub();guidedPanel.querySelector(`[data-mt2-guided-filter="${key}"]`)?.focus({preventScroll:true});};
        filters.append(fbtn);
      }
      wrap.append(filters);

      if(!visibleItems.length){
        const empty=el('div',undefined,'mt2-guided-empty');
        empty.append(
          el('h3',items.length?'No hay gestiones en este filtro':'Todavía no iniciaste ningún trámite paso a paso'),
          el('p',items.length?'Probá cambiar el filtro para ver tus otras gestiones guardadas en este dispositivo.':'Cuando inicies un trámite con seguimiento paso a paso, aparecerá acá para que puedas salir y volver sin perder tu avance.','mt2-muted')
        );
        const cta=button(items.length?'Ver todas las gestiones':'Iniciar mi primer trámite paso a paso','mt2-open');
        cta.onclick=()=>{if(items.length){guidedFilter='all';renderGuidedHub();}else openGuided(cta);};
        empty.append(cta);
        wrap.append(empty);
      }else{
        const tableWrap=el('div',undefined,'mt2-guided-list-wrap');
        const table=el('table',undefined,'mt2-guided-table');
        table.innerHTML='<thead><tr><th scope="col">Gestión</th><th scope="col">Institución</th><th scope="col">Estado</th><th scope="col">Acciones</th></tr></thead>';
        const tbody=el('tbody');
        for(const item of visibleItems){
          const tr=el('tr');tr.dataset.mt2GuidedRow=item.id;tr.dataset.mt2GuidedStatus=item.status;
          const tdTitle=el('td');tdTitle.dataset.label='Gestión';
          const titleStrong=el('strong',item.title);
          const timeSmall=el('small',`Último paso: ${item.activeStepLabel} · ${formatRelativeTime(item.updatedAt)}`);
          tdTitle.append(titleStrong,timeSmall);

          const tdInst=el('td',item.institutionName);tdInst.dataset.label='Institución';

          const tdState=el('td');tdState.dataset.label='Estado';
          const isFinished=item.status==='finished';
          const badgeText=isFinished?'Finalizada':item.preparationState==='Documentación preparada'?'Documentación preparada':`En curso · ${item.completedSteps} de ${item.totalSteps} pasos`;
          const badge=el('span',badgeText,'mt2-guided-status-pill');
          badge.dataset.mt2GuidedBadge=isFinished?'finished':item.preparationState==='Documentación preparada'?'ready':'active';
          const miniBar=el('div',undefined,'mt2-guided-progress');
          const miniFill=el('span',undefined,'mt2-guided-progress-fill');miniFill.style.width=`${item.percent}%`;
          miniBar.append(miniFill);
          tdState.append(badge,miniBar,syncBadge(item));

          const tdActions=el('td',undefined,'mt2-guided-row-actions');tdActions.dataset.label='Acciones';
          const openBtn=button(isFinished?'Revisar':'Continuar','mt2-open');
          openBtn.onclick=()=>resumeFromHub(item);
          const finishBtn=button(isFinished?'Reabrir':'Marcar como finalizada','mt2-secondary');
          finishBtn.onclick=()=>{if(!window.adcTra01Panel?.setManagementFinished?.(item.id,!isFinished,item.source))guidedStatus.textContent='No se pudo guardar el estado. Intentá nuevamente.';renderGuidedHub();focusGuidedRow(item.id);};
          const delBtn=button('Eliminar','mt2-secondary mt2-guided-del');
          delBtn.onclick=async()=>{
            if(!window.adcDialogs?.confirm){guidedStatus.textContent='No se pudo abrir la confirmación. La gestión se conserva.';return;}
            const ok=await window.adcDialogs.confirm(`¿Querés eliminar la gestión «${item.title}» de este dispositivo? Podrás deshacer esta acción durante 20 segundos.`,{title:'Eliminar gestión',acceptLabel:'Sí, eliminar',cancelLabel:'Conservar',danger:true});
            if(!ok)return;
            const backup=window.adcTra01Panel?.deleteManagement?.(item.id,item.source);
            if(backup){renderGuidedHub();showGuidedUndo(item.title,backup);}
            else guidedStatus.textContent='No se pudo eliminar la gestión. Los datos se conservan.';
          };
          tdActions.append(openBtn,finishBtn,delBtn);
          tr.append(tdTitle,tdInst,tdState,tdActions);
          tbody.append(tr);
        }
        table.append(tbody);tableWrap.append(table);wrap.append(tableWrap);
      }

      guidedPanel.replaceChildren(guidedStatus,wrap,guidedUndoBar);
      paintGestionesSync();
    }
    const viewChangeListeners=new Set();
    function selectView(id,focus=false){
      if(!viewButtons.has(id))return false;
      for(const [key,tab] of viewButtons){const selected=key===id;tab.setAttribute('aria-selected',String(selected));tab.tabIndex=selected?0:-1;viewDefinitions.find(([view])=>view===key)[2].hidden=!selected;}
      root.dataset.mt2View=id;
      if(id==='drafts')renderDrafts();
      if(id==='guided')renderGuidedHub();
      for(const listener of viewChangeListeners)listener(id);
      if(focus)viewButtons.get(id).focus();
      return true;
    }
    viewTabs.addEventListener('click',event=>{const tab=event.target.closest('[data-mt2-view]');if(tab)selectView(tab.dataset.mt2View)});
    viewTabs.addEventListener('keydown',event=>{
      if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
      const current=viewDefinitions.findIndex(([id])=>id===root.dataset.mt2View);
      const next=event.key==='Home'?0:event.key==='End'?viewDefinitions.length-1:(current+(event.key==='ArrowRight'?1:-1)+viewDefinitions.length)%viewDefinitions.length;
      event.preventDefault();selectView(viewDefinitions[next][0],true);
    });
    window.addEventListener('adc-tra01-gestiones-change',()=>{if(root.dataset.mt2View==='guided'&&!root.classList.contains('hide'))renderGuidedHub();});
    window.adcMT2Tabs=Object.freeze({select:selectView,category:selectReasonCategory,guided:openGuided,startReason(reason,trigger=null){
      const record=reasons.find(item=>item.reason===reason);
      if(!record||dialog.open||window.adcNavigation.go('tramites2')===false)return false;
      if(!selectView('new'))return false;
      return startAssistant(record,trigger||input)!==false;
    },renderGuided:renderGuidedHub,hasGestiones:()=>Boolean(window.adcTra01Panel?.listAllUnified?.().length),panel:id=>viewDefinitions.find(([key])=>key===id)?.[2]||null,onChange:fn=>{
      if(typeof fn!=='function')return ()=>{};
      viewChangeListeners.add(fn);
      return ()=>viewChangeListeners.delete(fn);
    }});
    selectView('new');
    const input=root.querySelector('#adcMT2Search'),suggestions=root.querySelector('#adcMT2Suggestions'),count=root.querySelector('[data-mt2-count]'),clear=root.querySelector('[data-mt2-clear]'),selected=root.querySelector('[data-mt2-selected]'),grid=root.querySelector('#adcMT2Catalog');
    const total=root.querySelector('.mt2-total');total.textContent=`${forms.length} formularios`;
    let results=[],active=-1,category=groups[0],chosenForm=null;
    const preview=window.adcMT2Preview?.create({root,openForm:record=>openForm(record),startAssistant:(record,trigger)=>startAssistant(record,trigger)})||null;
    const explorerSection=el('section',undefined,'mt2-explorer');explorerSection.dataset.mt2Explorer='';explorerSection.hidden=true;explorerSection.setAttribute('aria-label','Explorador de requisitos por motivo');
    selected.after(explorerSection);
    const categoryBrowse=el('section',undefined,'mt2-category-browse'),categoryChoices=el('div',undefined,'mt2-category-options'),categoryReasons=el('div',undefined,'mt2-category-reasons');
    const reasonCategories=[...new Set(reasons.map(record=>record.category))];
    categoryBrowse.append(el('h3','Explorar motivos por categoría'),categoryChoices,categoryReasons);root.querySelector('.mt2-search').append(categoryBrowse);
    for(const name of reasonCategories){const option=button(name,'mt2-secondary');option.dataset.mt2ReasonCategory=name;option.setAttribute('aria-pressed','false');option.onclick=()=>selectReasonCategory(name);categoryChoices.append(option);}
    function selectReasonCategory(name){
      if(name!==null&&!reasonCategories.includes(name))return false;
      for(const option of categoryChoices.children)option.setAttribute('aria-pressed',String(option.dataset.mt2ReasonCategory===name));
      categoryReasons.replaceChildren();
      for(const record of reasons.filter(record=>record.category===name)){const option=button(record.title,'mt2-secondary');option.dataset.mt2Reason=record.reason;option.onclick=()=>startAssistant(record,option);categoryReasons.append(option);}
      window.adcTramiteNavigation?.category(name);return true;
    }
    function confirmDiscard(onConfirm,{titleText='Desestimar este trámite',message='Se eliminarán los datos locales de este trámite. Esta acción no se puede deshacer.',confirmText='Sí, desestimar',cancelText='Conservar trámite'}={}){
      const dialog=el('dialog',undefined,'mt2-dl01-discard-dialog');
      const title=el('h2',titleText);title.id='adcMT2DL01DiscardTitle';
      dialog.setAttribute('aria-labelledby',title.id);
      dialog.append(title,el('p',message));
      const actions=el('div',undefined,'mt2-dl01-card-actions');
      const cancel=button(cancelText,'mt2-secondary'),discard=button(confirmText,'mt2-open');
      actions.append(cancel,discard);dialog.append(actions);document.body.append(dialog);
      cancel.onclick=()=>dialog.close();
      discard.onclick=()=>{dialog.close();onConfirm()};
      dialog.addEventListener('close',()=>dialog.remove(),{once:true});
      dialog.showModal();
      cancel.focus();
    }
    function renderDL01State(){
      const state=window.adcMT2Documents.getIllnessDraft();
      processPanel.replaceChildren();
      const isProcess=state?.status==='in-progress';
      processPanel.hidden=!isProcess;
      if(!isProcess){renderDrafts();return;}
      const snapshot=state.snapshot,fields=snapshot.fields;
      const dates=`${fields.desde.split('-').reverse().join('/')} al ${fields.hasta.split('-').reverse().join('/')}`;
      const details=`DL-01 · Enfermedad o lesión común · ${snapshot.institution.name} · ${dates}`;
      const record=reasons.find(item=>item.reason==='Enfermedad o lesión común');
      const open=button('Abrir formulario','mt2-open');
      open.onclick=async()=>{
        try{await window.adcMT2Documents.openPendingIllness({onBackToStep3:(snapshot,presentationMode)=>startIllness(record,open,{snapshot,presentationMode})});}
        catch(error){root.querySelector('[data-adc-start-status]').textContent=error.message;}
      };
      const discard=button('Desestimar','mt2-secondary');
      discard.onclick=()=>confirmDiscard(()=>{
        const result=window.adcMT2Documents.dismissPendingIllness();
        if(!result.ok)root.querySelector('[data-adc-start-status]').textContent=`No se pudo eliminar el trámite. ${result.error||''}`.trim();
      });
      const heading=el('h2','Tenés un trámite en proceso');heading.id='adcMT2DL01ProcessTitle';
      const card=el('article',undefined,'mt2-dl01-process-card');
      const actions=el('div',undefined,'mt2-dl01-card-actions');
      const save=button('Guardar en borradores','mt2-secondary');
      save.onclick=()=>{
        const result=window.adcMT2Documents.savePendingIllnessDraft();
        if(!result.ok)root.querySelector('[data-adc-start-status]').textContent=`No se pudo guardar el borrador. ${result.error||''}`.trim();
      };
      card.append(el('p',details,'mt2-dl01-card-details'),el('p','Tu trámite está guardado en este dispositivo. Podés retomarlo más tarde.','mt2-muted'));
      actions.append(open,save,discard);card.append(actions);processPanel.append(heading,card);
    }
    let renderingDrafts=false;
    function renderDrafts(){
      if(renderingDrafts)return;
      renderingDrafts=true;
      draftsPanel.replaceChildren();
      try{
        if(!window.adcMT2Documents.listDrafts){draftStatus.textContent='No se pudo cargar la lista de borradores.';return;}
        const result=window.adcMT2Documents.listDrafts();
        const items=result.items||[];
        draftStatus.textContent=result.expiredCount?`Se eliminaron ${result.expiredCount} borrador(es) que ya habían cumplido su plazo lectivo.`:'';
        if(!items.length){draftsPanel.append(el('p','Todavía no hay borradores guardados.','mt2-muted'));return;}
        for(const item of items){
          const card=el('article',undefined,'mt2-draft-card');card.dataset.mt2DraftId=item.id;
          const heading=el('h3',item.title);const detail=el('p',item.details||'Borrador guardado en este dispositivo.','mt2-draft-details');
          const retention=el('p',item.retentionLabel,'mt2-draft-retention');
          const actions=el('div',undefined,'mt2-draft-actions');
          const open=button('Recuperar y seguir','mt2-open');
          open.onclick=async()=>{
            try{
              const opened=item.kind==='dl01'
                ?await window.adcMT2Documents.openPendingIllness({onBackToStep3:(snapshot,presentationMode)=>{
                  const record=reasons.find(reason=>reason.reason==='Enfermedad o lesión común');
                  startIllness(record,open,{snapshot,presentationMode});
                }})
                :await window.adcMT2Documents.openDraft(item.id);
              if(opened===false)throw new Error('El borrador ya no está disponible.');
              window.adcTramiteNavigation?.draft(item);
            }catch(error){draftStatus.textContent=`No se pudo recuperar el borrador. ${error.message}`;}
          };
          const remove=button('Eliminar','mt2-secondary');
          remove.onclick=()=>confirmDiscard(()=>{
            try{
              const deleted=window.adcMT2Documents.deleteDraft(item.id);
              if(!deleted?.ok)throw new Error(deleted?.error||'No se pudo eliminar el borrador.');
              draftStatus.textContent='Borrador eliminado.';
              renderDrafts();
            }catch(error){draftStatus.textContent=error.message;}
          },{titleText:'Eliminar borrador',message:'Se eliminará este borrador de este dispositivo. Esta acción no se puede deshacer.',confirmText:'Sí, eliminar',cancelText:'Conservar borrador'});
          actions.append(open,remove);card.append(heading,detail,retention,actions);draftsPanel.append(card);
        }
      }catch(error){
        draftStatus.textContent=`No se pudieron cargar los borradores. ${error.message}`;
      }finally{renderingDrafts=false;}
    }
    window.addEventListener('adc-mt2-dl01-draft-change',renderDL01State);
    const refreshVisibleDrafts=()=>{if(root.dataset.mt2View==='drafts'&&!root.classList.contains('hide'))renderDrafts()};
    window.addEventListener('adc:user-storage',refreshVisibleDrafts);
    window.addEventListener('adc-mt2-drafts-change',refreshVisibleDrafts);
    window.adcNavigation?.onNavigate?.(next=>{
      if(next==='tramites2'){renderDL01State();renderDrafts();}
    });
    const firstStep=el('span','Primer paso: escribí acá','mt2-first-step-note');firstStep.id='adcMT2FirstStep';firstStep.hidden=true;
    input.closest('.mt2-input-wrap').before(firstStep);input.setAttribute('aria-describedby',firstStep.id);
    const stopAttention=()=>{input.classList.remove('mt2-search-start');firstStep.hidden=true;};
    input.addEventListener('focus',stopAttention);
    let visible=!root.classList.contains('hide');
    new MutationObserver(()=>{
      const next=!root.classList.contains('hide');
      if(next&&!visible){input.classList.remove('mt2-search-start');void input.offsetWidth;input.classList.add('mt2-search-start');firstStep.hidden=false;}
      if(!next){stopAttention();preview?.hide();}
      visible=next;
    }).observe(root,{attributes:true,attributeFilter:['class']});
    function hideSuggestions(){preview?.hide();suggestions.hidden=true;input.setAttribute('aria-expanded','false');input.removeAttribute('aria-activedescendant');active=-1;}
    function openForm(record){
      preview?.hide();
      if(record.status==='pending')return;
      if(record.nativeId==='dl01'){
        window.adcTramiteNavigation?.form(record.nativeId);
        hideSuggestions();
        if(root.dataset.mt2View!=='new')selectView('new');
        const label=el('label','Motivo de licencia'),select=el('select');select.id='adcMT2DL01Reason';label.htmlFor=select.id;
        select.append(new Option('Seleccioná el motivo',''),...reasons.map(item=>new Option(item.title,item.reason)));
        const next=button('Continuar','mt2-open');next.disabled=true;select.onchange=()=>next.disabled=!select.value;
        next.onclick=()=>startAssistant(reasons.find(item=>item.reason===select.value),next);
        selected.replaceChildren(el('p','Elegí el motivo para revisar las preguntas y el formulario correspondiente.','mt2-muted'),label,select,next);selected.scrollIntoView({block:'nearest'});select.focus({preventScroll:true});return;
      }
      if(!adcMT2Documents.open(record.nativeId,{trigger:document.activeElement}))root.querySelector('[data-adc-start-status]').textContent='No se pudo abrir el documento. Revisá los avisos de guardado.';
    }
    function actionFor(record){const action=button(record.source.actionLabel||'Abrir formulario','mt2-open');action.addEventListener('click',event=>{event.stopPropagation();openForm(record)});return action;}
    function chooseForm(record){
      preview?.hide();
      hideSuggestions();selected.replaceChildren();chosenForm=record;renderCatalog();
      const card=el('div',undefined,'mt2-choice');card.append(el('small','Formulario seleccionado'),el('h3',`${record.displayCode||record.code} · ${record.officialName||record.title}`),actionFor(record));selected.append(card);
    }
    function cardFor(record){
      const card=button('', 'mt2-card');card.dataset.mt2Form=record.nativeId;
      card.disabled=record.status==='pending';
      card.append(el('span',record.displayCode||record.code,'mt2-code'),el('strong',record.title),el('span',record.source.actionLabel||'Abrir formulario','mt2-card-action'));
      if(record.nativeId==='incapacidad')card.dataset.adcStartPilot='';
      card.addEventListener('click',event=>{event.stopPropagation();openForm(record)});return card;
    }
    const tabs=root.querySelector('.mt2-category-tabs');
    const priority=el('div',undefined,'mt2-priority');priority.hidden=true;
    const priorityTitle=el('h3','Formularios destacados para tu búsqueda');
    const priorityNote=el('p','Coincidencias y recorridos disponibles. Revisá cuáles corresponden antes de completar.','mt2-muted');
    const priorityGrid=el('div',undefined,'mt2-grid');priorityGrid.dataset.mt2Priority='';
    priority.append(priorityTitle,priorityNote,priorityGrid);tabs.before(priority);
    function matchedReasonsForQuery(queryText){
      const trimmed=String(queryText||'').trim();
      if(!trimmed)return [];
      const byReason=new Map();
      for(const record of search(reasons,trimmed))byReason.set(record.reason,record);
      const directCode=window.adcMBITSearch.codeKey(trimmed);
      const isOL01Code=directCode==='ol:1';
      const normalized=window.adcMBITSearch.normalize(trimmed);
      const isOL01Direct=isOL01Code||normalized==='solicitud de licencia'||normalized==='formulario de licencia'||normalized==='ol 01'||normalized==='ol01';
      if(isOL01Direct&&explorerCatalog?.forForm){
        for(const reasonName of explorerCatalog.forForm('ol01')){
          const record=reasons.find(item=>item.reason===reasonName);
          if(record&&!byReason.has(record.reason))byReason.set(record.reason,record);
        }
      }else if(directCode&&!forms.some(form=>window.adcMBITSearch.codeKey(form.code)===directCode)){
        for(const record of reasons){
          if(byReason.has(record.reason))continue;
          const haystack=window.adcMBITSearch.normalize([record.title,record.officialName,...(record.keywords||[]),record.explorerMeta?.norm||''].join(' '));
          if(haystack.includes(normalized))byReason.set(record.reason,record);
        }
      }
      return [...byReason.values()];
    }
    function renderExplorer(matchedReasons){
      explorerSection.replaceChildren();
      if(!explorerCatalog||!matchedReasons.length){explorerSection.hidden=true;return;}
      const orderedStates=Object.values(explorerCatalog.states).sort((a,b)=>a.order-b.order);
      const grouped=new Map(orderedStates.map(state=>[state.id,[]]));
      for(const record of matchedReasons){
        const stateId=record.explorerMeta?.state||'PENDIENTE';
        if(!grouped.has(stateId))grouped.set(stateId,[]);
        grouped.get(stateId).push(record);
      }
      const head=el('div',undefined,'mt2-explorer-head');
      head.append(
        el('h3','Explorador de requisitos · procedimientos relacionados'),
        el('p','Diferenciación documental de OL-01 según evidencia verificada. Los términos de búsqueda localizan procedimientos, pero no implican obligatoriedad.','mt2-muted')
      );
      explorerSection.append(head);
      for(const state of orderedStates){
        const items=grouped.get(state.id)||[];
        if(!items.length)continue;
        const group=el('section',undefined,'mt2-explorer-group');
        group.dataset.mt2ExplorerGroup=state.id;
        const groupHead=el('div',undefined,'mt2-explorer-group-head');
        const titleRow=el('div',undefined,'mt2-explorer-group-title');
        titleRow.append(el('h4',state.groupTitle),el('span',String(items.length),'mt2-explorer-count'));
        groupHead.append(titleRow,el('p',state.groupNote,'mt2-explorer-group-note'));
        const list=el('div',undefined,'mt2-explorer-list');
        for(const record of items){
          const meta=record.explorerMeta||explorerCatalog.resolve(record.reason);
          const card=el('article',undefined,'mt2-explorer-card');
          card.dataset.mt2ExplorerReason=record.reason;
          card.dataset.mt2Ol01State=state.id;
          const cardTop=el('div',undefined,'mt2-explorer-card-top');
          const badge=el('span',state.badge,'mt2-explorer-badge');
          badge.dataset.mt2State=state.id;
          cardTop.append(el('strong',record.title),badge);
          const summary=el('p',meta.summary,'mt2-explorer-summary');
          const details=el('dl',undefined,'mt2-explorer-meta');
          const addRow=(term,value)=>{
            if(!value)return;
            const row=el('div',undefined,'mt2-explorer-meta-row');
            row.append(el('dt',term),el('dd',value));
            details.append(row);
          };
          addRow('Norma aplicable',meta.norm);
          addRow('Formularios confirmados',meta.confirmedForms?.length?meta.confirmedForms.join(', '):'Sin formulario confirmado automáticamente');
          if(meta.conditionalForms?.length)addRow('Formulario condicional',meta.conditionalForms.join(', '));
          if(meta.docs?.length)addRow('Documentación adicional',meta.docs.join(' · '));
          addRow('Condición / observación',meta.condition);
          const actions=el('div',undefined,'mt2-explorer-actions');
          const startBtn=button('Iniciar mi trámite paso a paso','mt2-open');
          startBtn.addEventListener('click',()=>startAssistant(record,startBtn));
          actions.append(startBtn);
          if(state.id==='CONFIRMADO'||state.id==='CONDICIONAL'){
            const olRecord=formById('ol01');
            if(olRecord&&olRecord.status!=='pending'){
              const olBtn=button('Abrir OL-01','mt2-secondary');
              olBtn.addEventListener('click',()=>openForm(olRecord));
              actions.append(olBtn);
            }
          }
          card.append(cardTop,summary,details,actions);
          list.append(card);
        }
        group.append(groupHead,list);
        explorerSection.append(group);
      }
      explorerSection.hidden=false;
    }
    function priorityForms(){
      const found=new Map();
      const queryText=input.value.trim();
      if(queryText){
        const directCode=window.adcMBITSearch.codeKey(queryText);
        const isFormCode=Boolean(directCode&&forms.some(form=>window.adcMBITSearch.codeKey(form.code)===directCode));
        const matchedReasons=matchedReasonsForQuery(queryText);
        for(const record of search(forms,queryText))found.set(record.nativeId,{record,note:'Coincide con tu búsqueda'});
        if(!isFormCode&&matchedReasons.some(record=>adcDL01Ready.has(record.reason))){
          const record=formById('dl01');if(record&&record.status!=='pending'&&!found.has(record.nativeId))found.set(record.nativeId,{record,note:'Recorrido disponible · confirmá el motivo'});
        }
        if(!isFormCode&&explorerCatalog){
          const hasConfirmed=matchedReasons.some(record=>record.explorerMeta?.state==='CONFIRMADO');
          const hasConditional=matchedReasons.some(record=>record.explorerMeta?.state==='CONDICIONAL');
          const olRecord=formById('ol01');
          if(olRecord&&olRecord.status!=='pending'&&(hasConfirmed||hasConditional)){
            const note=hasConfirmed?'OL-01 confirmado en motivos coincidentes · revisá condiciones':'OL-01 condicional · confirmá requisitos del motivo';
            found.set(olRecord.nativeId,{record:olRecord,note});
          }
        }
      }
      if(chosenForm)found.set(chosenForm.nativeId,{record:chosenForm,note:'Seleccionado para revisar'});
      return found;
    }
    function renderCatalog(){
      const highlighted=priorityForms();priority.hidden=!highlighted.size;
      priorityGrid.replaceChildren(...[...highlighted.values()].map(({record,note})=>{const card=cardFor(record);card.classList.add('mt2-card-gold');card.insertBefore(el('span',note,'mt2-match-note'),card.querySelector('.mt2-card-action'));return preview?preview.wrapPriorityCard(card,record):card;}));
      const entries=forms.filter(item=>item.group===category&&!highlighted.has(item.nativeId));
      grid.replaceChildren(...entries.map(record=>{const card=cardFor(record);return preview?preview.wrapCatalogCard(card,record):card;}));
      for(const tab of tabs.children){const current=tab.dataset.group===category;tab.setAttribute('aria-selected',String(current));tab.tabIndex=current?0:-1;}
      grid.setAttribute('aria-labelledby',tabs.querySelector('[aria-selected=true]').id);
    }
    groups.forEach((name,index)=>{const tab=button(name);tab.id=`adcMT2Category${index}`;tab.dataset.group=name;tab.setAttribute('role','tab');tab.setAttribute('aria-controls',grid.id);tab.onclick=()=>{preview?.hide();category=name;renderCatalog()};tab.addEventListener('keydown',event=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;event.preventDefault();const next=event.key==='Home'?0:event.key==='End'?groups.length-1:(index+(event.key==='ArrowRight'?1:-1)+groups.length)%groups.length;preview?.hide();category=groups[next];renderCatalog();tabs.children[next].focus()});tabs.append(tab)});
    renderCatalog();
    renderDL01State();
    function renderFrequent(){
      const host=root.querySelector('[data-mt2-frequent]');
      const seen=new Set();host.replaceChildren();
      const ranked=Object.keys(usage).sort((a,b)=>usage[b]-usage[a]);
      for(const reason of [...new Set([...ranked,'Enfermedad o lesión común','Asuntos particulares','Exámenes','Duelo'])].slice(0,4)){
        const record=reasons.find(item=>item.reason===reason);if(!record||seen.has(record.id))continue;seen.add(record.id);
        const item=button(record.title,'mt2-frequent-button');item.addEventListener('click',()=>startAssistant(record,item));host.append(item);
      }
    }
    renderFrequent();    function highlight(){
      const options=[...suggestions.children];options.forEach((option,index)=>option.setAttribute('aria-selected',String(index===active)));
      if(options[active]){input.setAttribute('aria-activedescendant',options[active].id);options[active].scrollIntoView({block:'nearest'});preview?.showForKeyboard(results[active],options[active]);}else{input.removeAttribute('aria-activedescendant');preview?.hide();}
    }
    function predict(){
      preview?.hide();
      clear.hidden=!input.value;active=-1;input.removeAttribute('aria-activedescendant');
      const matchedReasons=matchedReasonsForQuery(input.value);
      renderCatalog();
      renderExplorer(matchedReasons);
      if(!input.value.trim()){results=[];suggestions.replaceChildren();count.textContent='';hideSuggestions();return;}
      const combined=[];const seen=new Set();
      for(const record of [...search([...reasons,...forms],input.value),...matchedReasons]){
        if(seen.has(record.id))continue;
        seen.add(record.id);combined.push(record);
      }
      results=combined.slice(0,12);
      suggestions.replaceChildren(...results.map((record,index)=>{
        const option=button('','mt2-option');option.id=`adcMT2Option${index}`;option.setAttribute('role','option');option.setAttribute('aria-selected','false');option.tabIndex=-1;
        const reasonHint=record.explorerMeta&&explorerCatalog?.states?.[record.explorerMeta.state]?.suggestionHint||'Motivo · revisar recorrido';
        option.append(el('span',record.title),el('small',record.kind==='reason'?reasonHint:`Formulario · ${record.displayCode||record.code}`));
        option.addEventListener('click',()=>selectSuggestion(record,option));preview?.bindOption(option,record);return option;
      }));
      count.textContent=results.length?`${results.length} sugerencias. Elegí una para continuar.`:'No encontramos coincidencias. Probá con otra palabra o usá el catálogo.';
      suggestions.hidden=!results.length;input.setAttribute('aria-expanded',String(Boolean(results.length)));
    }
    suggestions.addEventListener('scroll',()=>preview?.hide(),{passive:true});
    function selectSuggestion(record,trigger){if(record.kind==='form')chooseForm(record);else startAssistant(record,trigger);}
    input.addEventListener('input',()=>{stopAttention();chosenForm=null;selected.replaceChildren();predict()});
    input.addEventListener('keydown',event=>{
      if(event.key==='Escape'){hideSuggestions();return;}
      if(['ArrowDown','ArrowUp'].includes(event.key)&&results.length){event.preventDefault();suggestions.hidden=false;input.setAttribute('aria-expanded','true');active=active<0?(event.key==='ArrowDown'?0:results.length-1):(active+(event.key==='ArrowDown'?1:-1)+results.length)%results.length;highlight();}
      if(event.key==='Enter'&&!suggestions.hidden&&results.length){event.preventDefault();selectSuggestion(results[active<0?0:active],input)}
    });
    clear.onclick=()=>{input.value='';chosenForm=null;selected.replaceChildren();predict();input.focus()};

    const dialog=el('dialog',undefined,'mt2-dialog');dialog.setAttribute('aria-labelledby','adcMT2AssistantTitle');
    const top=el('div',undefined,'mt2-dialog-heading'),title=el('h2','Asistente de trámites');title.id='adcMT2AssistantTitle';
    const close=button('×','mt2-dialog-close');close.setAttribute('aria-label','Cerrar asistente');top.append(title,close);
    const progress=el('p',undefined,'mt2-progress'),body=el('div',undefined,'mt2-question'),footer=el('div',undefined,'mt2-dialog-footer');
    progress.setAttribute('aria-live','polite');dialog.append(top,progress,body,footer);root.append(dialog);
    const sessions=new Map();let session=null,returnFocus=null;
    const unknown={value:'unknown',label:'No lo sé todavía'};
    function steps(){
      if(!adcDL01Ready.has(session.record.reason)){
        const options=['dl01','dj02','ol01'].map(id=>formById(id)).filter(Boolean).map(record=>({value:record.nativeId,label:record.code+' · '+record.title}));
        return [{key:'form',question:'¿Tu institución te indicó qué formulario necesitás?',options:[...options,unknown],note:'La asociación automática de este motivo está pendiente. Elegí sólo si tenés una indicación de tu institución.'}];
      }
      const items=[{key:'revista',question:'¿Cuál es la situación de revista del cargo de este trámite?',options:[...['Titular','Interino','Suplente'].map(value=>({value,label:value})),unknown],note:'Se usa para consultar las correspondencias ya registradas en ADC. No modifica tu perfil.'}];
      if(session.answers.revista==='unknown')return items;
      if(session.record.reason==='Duelo')items.push({key:'relation',question:'¿Cuál es tu vínculo con la persona fallecida?',select:true,options:[...adcDueloRelations.map(([value])=>({value,label:value})),unknown],note:'Se conserva el catálogo de parentescos del recorrido de Duelo existente.'});
      if(session.record.reason==='Inasistencias (justificada)')items.push({key:'pay',question:'¿La inasistencia se tramita con o sin goce de haberes?',options:[{value:'con',label:'Con goce de haberes'},{value:'sin',label:'Sin goce de haberes'}].concat(unknown),note:'Si todavía no está indicado, elegí «No lo sé todavía» para revisar el caso sin inferirlo.'});
      return items;
    }
    function answer(key,value){session.answers[key]=value;session.index++;renderAssistant();}
    function buildProfilePostsForSchool(school,{excludeSuplente=false,dueloRelationTuple=null,excludeUnconfirmedDuelo=false}={}){
      const posts={},revistasByPost=[];
      if(!school||!Array.isArray(school.entries))return {posts,revistasByPost,distinctRevistas:[]};
      school.entries.forEach((entry,idx)=>{
        const uid=entry.djUid||String(idx);
        const revista=String(entry.revista||'').trim();
        const label=entry.type==='cargo'?(entry.cargoName||`Cargo ${idx+1}`):(entry.subject||`Asignatura ${idx+1}`);
        const unconfirmedDuelo=Boolean(excludeUnconfirmedDuelo&&dueloRelationTuple&&typeof adcDueloCode==='function'&&!adcDueloCode(revista,dueloRelationTuple)[0]);
        const included=!(excludeSuplente&&revista==='Suplente')&&!unconfirmedDuelo;
        posts[`${school.id}:${uid}`]={included,schoolId:String(school.id),uid,revista,turno:entry.turno||''};
        revistasByPost.push({uid,label,revista:revista||'Sin completar',turno:entry.turno||'',included});
      });
      const distinctRevistas=[...new Set(revistasByPost.map(item=>item.revista).filter(Boolean))];
      return {posts,revistasByPost,distinctRevistas};
    }
    function askDuplicateChoice(existing){
      return new Promise(resolve=>{
        const d=el('dialog',undefined,'adc-dialog mt2-duplicate-dialog');
        d.dataset.adcStudioUi='';
        d.setAttribute('aria-labelledby','adcMT2DupTitle');
        const brand=el('p','ADC · Asistente Docente Chaco','adc-dialog-brand');
        const h=el('h2','Ya tenés una gestión en curso');h.id='adcMT2DupTitle';
        const p=el('p',`Encontramos «${existing.title}» en ${existing.institutionName} (${existing.completedSteps} de ${existing.totalSteps} pasos · ${formatRelativeTime(existing.updatedAt)}). ¿Querés continuar esa gestión o crear una nueva?`,'adc-dialog-message');
        const actions=el('div',undefined,'adc-dialog-actions mt2-dup-actions');
        const cancel=button('Cancelar','alt');
        const createNew=button('Crear una nueva gestión','alt');
        const cont=button('Continuar la gestión existente','');
        let done=false;
        const account=window.adcUserStorage?.scope?.();
        const onLock=()=>finish('cancel');
        const finish=choice=>{if(done)return;done=true;window.removeEventListener('adc:account-locked',onLock);d.close();d.remove();resolve(account===(window.adcUserStorage?.scope?.())?choice:'cancel');};
        window.addEventListener('adc:account-locked',onLock,{once:true});
        cancel.onclick=()=>finish('cancel');
        createNew.onclick=()=>finish('new');
        cont.onclick=()=>finish('continue');
        d.addEventListener('cancel',e=>{e.preventDefault();finish('cancel');});
        actions.append(cancel,createNew,cont);d.append(brand,h,p,actions);
        document.body.append(d);d.showModal();cont.focus();
      });
    }
    async function launchTra01WithOL01({reason,ol01Status,requestKind='first',school=null,desde='',hasta='',presentacion='',dias='',relation='',dueloRelationTuple=null,excludeUnconfirmedDuelo=false,allowUnconfirmedDuelo=false,trigger=returnFocus}){
      const excludeSuplente=reason==='Exámenes';
      const profileInfo=buildProfilePostsForSchool(school,{excludeSuplente,dueloRelationTuple,excludeUnconfirmedDuelo});
      const instId=school?String(school.id):'';
      const instName=school?.name||'';
      const fmtIso=iso=>/^\d{4}-\d{2}-\d{2}$/.test(String(iso||''))?String(iso).split('-').reverse().join('/'):'';
      const period=desde&&hasta?`${fmtIso(desde)} al ${fmtIso(hasta)}`:'';
      let managementId=`tra01:${reason}:${instId||'general'}:${requestKind}`;
      const existing=window.adcTra01Panel?.findSimilarActive?.(reason,instId);
      if(existing){
        closeAssistant();
        const choice=await askDuplicateChoice(existing);
        if(choice==='cancel')return;
        if(choice==='continue'){
          window.adcTra01Panel?.resumeManagement?.(existing.id,existing.source);
          return;
        }
        managementId=`tra01:${reason}:${instId||'general'}:${requestKind}:${Date.now()}`;
      }
      if(window.adcTra01Panel?.getManagement?.(managementId))managementId+=':'+crypto.randomUUID();
      const firstStep=reason==='Exámenes'?'nota-examen':reason==='Duelo'?'nota-duelo':reason==='Prórroga de licencia por razones de salud'?'nota-pedido':'ol01';
      const dl01Payload={institutionId:instId,desde,hasta,presentacion,dias,pago:'con'};
      if(relation)dl01Payload.relation=relation;
      if(allowUnconfirmedDuelo)dl01Payload.allowUnconfirmedDuelo=true;
      const management=window.adcTra01Panel?.startManagement?.({
        id:managementId,
        reason,
        ol01Status,
        requestKind,
        title:reason==='Exámenes'?'Exámenes':reason==='Duelo'?(relation?`Duelo (${relation})`:'Duelo'):`${reason} · OL-01`,
        institutionId:instId,
        institutionName:instName,
        period,
        dl01:dl01Payload,
        posts:profileInfo.posts,
        revistasByPost:profileInfo.revistasByPost,
        activeStep:firstStep
      })||{id:managementId,reason,kind:requestKind,dl01:dl01Payload,posts:profileInfo.posts};
      closeAssistant();
      if(firstStep==='nota-examen'||firstStep==='nota-duelo'||firstStep==='nota-pedido'){
        let ok=false;
        try{ok=Boolean(await window.adcTra01Panel?.openStepById?.(firstStep,trigger));}catch(error){}
        if(!ok)root.querySelector('[data-adc-start-status]').textContent='No se pudo abrir la Nota de solicitud. Revisá los avisos de guardado e intentá nuevamente.';
        return;
      }
      if(!adcMT2Documents.open('ol01',{reason,trigger,fromTra01:true,management})){
        root.querySelector('[data-adc-start-status]').textContent='No se pudo abrir OL-01 para este recorrido. Revisá los avisos de guardado e intentá nuevamente.';
      }
    }
    function startConditionalOL01(record,trigger){
      window.adcTramiteNavigation?.reason(record.reason);
      hideSuggestions();returnFocus=trigger;
      const meta=record.explorerMeta||explorerCatalog?.resolve?.(record.reason)||null;
      const isArt347=record.reason==='Prórroga de licencia por razones de salud';
      title.textContent=record.title;
      progress.textContent='Variables del trámite · Recorrido condicional con OL-01';
      const schools=(typeof inst!=='undefined'&&Array.isArray(inst)?inst:[]).filter(item=>String(item?.name||'').trim());
      body.replaceChildren();footer.replaceChildren();

      const intro=el('p',meta?.condition||'Revisá la institución, la situación de revista de cada cargo y el tipo de solicitud antes de iniciar el recorrido TRA-01.','mt2-muted');
      const schoolLabel=el('label','Institución del Perfil Docente (opcional si todavía no está cargada)');
      const schoolSelect=el('select');schoolSelect.id='adcMT2CondSchool';schoolLabel.htmlFor=schoolSelect.id;
      schoolSelect.append(new Option(schools.length?'Seleccioná una institución':'Sin instituciones cargadas en el perfil',''));
      for(const item of schools)schoolSelect.append(new Option(item.name,String(item.id)));
      if(schools.length===1)schoolSelect.value=String(schools[0].id);

      const postsSummary=el('div',undefined,'mt2-tra01-vars');
      postsSummary.setAttribute('aria-live','polite');
      function refreshPostsSummary(){
        postsSummary.replaceChildren();
        const chosen=schools.find(item=>String(item.id)===schoolSelect.value)||null;
        if(!chosen){
          postsSummary.append(el('p','Se tomarán los datos disponibles en Mi Perfil Docente al abrir OL-01. No se modificará tu perfil.','mt2-muted'));
          return;
        }
        const info=buildProfilePostsForSchool(chosen);
        const heading=el('strong',`Cargos detectados en ${chosen.name} (${info.revistasByPost.length})`);
        postsSummary.append(heading);
        if(!info.revistasByPost.length){
          postsSummary.append(el('p','Esta institución no tiene cargos u horas cargados todavía en tu Perfil Docente.','mt2-muted'));
          return;
        }
        if(info.distinctRevistas.length>1){
          postsSummary.append(el('p',`Situaciones de revista distintas en esta institución (${info.distinctRevistas.join(', ')}): podés elegir en OL-01 qué cargos incluir sin modificar tu perfil.`,'mt2-tra01-vars-alert'));
        }
        const ul=el('ul',undefined,'mt2-tra01-vars-list');
        for(const item of info.revistasByPost){
          ul.append(el('li',`${item.label} — ${item.revista}${item.turno?` (${item.turno})`:''}`));
        }
        postsSummary.append(ul);
      }
      schoolSelect.onchange=refreshPostsSummary;
      refreshPostsSummary();

      const kindHeading=el('p',isArt347?'Tipo de gestión excepcional':'¿Es una primera solicitud o una prórroga / continuidad?','mt2-tra01-vars-label');
      const kindOptions=el('div',undefined,'mt2-answer-options');
      let requestKind='first';
      const choices=isArt347
        ?[['first','Solicitud excepcional por razones de salud'],['extension','Prórroga excepcional por razones de salud']]
        :[['first','Primera solicitud'],['extension','Prórroga o continuidad']];
      const choiceButtons=[];
      for(const [val,labelText] of choices){
        const b=button(labelText,'mt2-answer');
        b.dataset.mt2Kind=val;
        b.setAttribute('aria-pressed',String(val===requestKind));
        b.onclick=()=>{
          requestKind=val;
          for(const item of choiceButtons)item.setAttribute('aria-pressed',String(item.dataset.mt2Kind===requestKind));
        };
        choiceButtons.push(b);kindOptions.append(b);
      }

      if(meta?.norm){
        body.append(el('p',`Referencia normativa: ${meta.norm}`,'mt2-tra01-vars-norm'));
      }
      body.append(intro,schoolLabel,schoolSelect,postsSummary,kindHeading,kindOptions);

      const cancelBtn=button('Cancelar','mt2-secondary');cancelBtn.onclick=closeAssistant;
      const startBtn=button('Iniciar recorrido con OL-01','mt2-open');
      startBtn.onclick=()=>{
        const chosen=schools.find(item=>String(item.id)===schoolSelect.value)||null;
        launchTra01WithOL01({reason:record.reason,ol01Status:'CONDICIONAL',requestKind,school:chosen,trigger});
      };
      footer.append(cancelBtn,startBtn);
      if(!dialog.open)dialog.showModal();
      (schools.length?schoolSelect:startBtn).focus();
    }
    function showResult(){
      progress.textContent='Revisión del recorrido';body.replaceChildren();footer.replaceChildren();
      const reason=session.record.reason;let record=null,detail='';
      if(adcDL01Ready.has(reason)){
        let legal=['',''];
        if(session.answers.revista!=='unknown'){
          if(reason==='Duelo')legal=adcDueloCode(session.answers.revista,adcDueloRelations.find(([name])=>name===session.answers.relation));
          else legal=mapping({revista:session.answers.revista},reason,session.answers.pay||'con');
        }
        if(legal[0]){record=formById('dl01');detail=reason==='Exámenes'?'Para Titular e Interino corresponde el recorrido con OL-01 (Solicitud de licencia) y DL-01. Revisá los datos y la constancia de examen antes de presentar.':'El recorrido DL-01 está configurado en ADC para este motivo y las respuestas indicadas. Revisá los datos y la aplicabilidad antes de presentar el documento.';}
        else detail='No hay una correspondencia completa confirmada para estas respuestas. No seleccionamos un formulario automáticamente. Revisá el caso con tu institución; podés consultar las alternativas del catálogo.';
      }else if(session.answers.form!=='unknown'){
        record=formById(session.answers.form);detail='Formulario elegido según tu indicación institucional. La asociación automática de este motivo sigue pendiente de validación.';
      }else detail='La pregunta o asociación necesaria para decidir este motivo no está configurada. Consultá con tu institución; el catálogo permanece disponible.';
      chosenForm=record;renderCatalog();
      if(record){
        body.append(el('p',record.displayCode||record.code,'mt2-result-code'),el('h3',record.officialName||record.title),el('p',detail));
        if(reason==='Exámenes'&&record.nativeId==='dl01'){
          const schools=(typeof inst!=='undefined'&&Array.isArray(inst)?inst:[]).filter(item=>String(item?.name||'').trim());
          const compatibleSchool=schools.find(school=>(school.entries||[]).some(entry=>entry.revista===session.answers.revista))||schools[0]||null;
          const startTra01=button('Iniciar recorrido con OL-01','mt2-open');
          startTra01.onclick=()=>launchTra01WithOL01({reason,ol01Status:'CONFIRMADO',requestKind:'first',school:compatibleSchool,trigger:returnFocus});
          footer.append(startTra01);
        }
        const open=button(`Abrir ${record.displayCode||record.code}`,reason==='Exámenes'&&record.nativeId==='dl01'?'mt2-secondary':'mt2-open');open.onclick=()=>{
        closeAssistant();
        if(!adcMT2Documents.open(record.nativeId,{reason,trigger:returnFocus}))root.querySelector('[data-adc-start-status]').textContent=record.nativeId==='dl01'&&!adcDL01Ready.has(reason)?'Este motivo todavía no tiene un recorrido DL-01 configurado. Elegí otro formulario indicado por tu institución.':'No se pudo abrir el documento. Revisá los avisos de guardado e intentá nuevamente.';
      };footer.append(open);}
      else {body.append(el('h3','Este caso requiere revisión'),el('p',detail));const manual=button('Volver al catálogo','mt2-open');manual.onclick=closeAssistant;footer.append(manual);}
      const review=button('Revisar respuestas','mt2-secondary');review.onclick=()=>{session.index=0;renderAssistant()};footer.prepend(review);
      body.querySelector('h3').tabIndex=-1;body.querySelector('h3').focus({preventScroll:true});
    }
    function renderAssistant(){
      const list=steps();if(session.index>=list.length){showResult();return;}
      const step=list[session.index];progress.textContent=`Pregunta ${session.index+1} de ${list.length} · ${session.record.title}`;
      body.replaceChildren(el('h3',step.question),el('p',step.note,'mt2-muted'));footer.replaceChildren();
      body.querySelector('h3').tabIndex=-1;
      if(step.select){
        const label=el('label','Parentesco'),select=el('select');select.id='adcMT2Relation';label.htmlFor=select.id;
        select.append(new Option('Seleccioná una opción',''),...step.options.map(option=>new Option(option.label,option.value)));
        select.value=session.answers[step.key]||'';body.append(label,select);
        const next=button('Continuar','mt2-open');next.disabled=!select.value;select.onchange=()=>next.disabled=!select.value;next.onclick=()=>answer(step.key,select.value);footer.append(next);
      }else{
        const options=el('div',undefined,'mt2-answer-options');
        for(const option of step.options){const choice=button(option.label,'mt2-answer');choice.setAttribute('aria-pressed',String(session.answers[step.key]===option.value));choice.onclick=()=>answer(step.key,option.value);options.append(choice)}body.append(options);
      }
      if(session.index){const back=button('Pregunta anterior','mt2-secondary');back.onclick=()=>{session.index--;renderAssistant()};footer.prepend(back);}
      body.querySelector('h3').focus({preventScroll:true});
    }
    function openGuided(trigger){
      preview?.hide();returnFocus=trigger;session=null;
      title.textContent='Trámite paso a paso';progress.textContent='Elegí el motivo para empezar';
      body.replaceChildren();footer.replaceChildren();
      const label=el('label','¿Qué trámite querés hacer?'),select=el('select');
      select.id='adcMT2GuidedReason';label.htmlFor=select.id;
      select.append(new Option('Seleccioná un motivo',''),...reasons.map(item=>new Option(item.title,item.id)));
      const next=button('Comenzar','mt2-open');next.disabled=true;
      select.onchange=()=>{next.disabled=!select.value;};
      next.onclick=()=>{const record=reasons.find(item=>item.id===select.value);if(record)startAssistant(record,trigger);};
      body.append(label,select);footer.append(next);
      if(!dialog.open)dialog.showModal();select.focus();
    }
    function startAssistant(record,trigger){
      if(record.reason==='Enfermedad de largo tratamiento'&&window.adcLongTreatment){closeAssistant();return window.adcLongTreatment.open();}
      window.adcLongTreatment?.deactivate();
      window.adcTramiteNavigation?.reason(record.reason);
      preview?.hide();
      if(record.reason==='Inasistencias (justificada)'){
        startJustified(record,trigger);
        return;
      }
      if(record.reason==='Enfermedad o lesión común'){
        startIllness(record,trigger);
        return;
      }
      if(record.reason==='Exámenes'){
        startExams(record,trigger);
        return;
      }
      if(record.reason==='Duelo'){
        startDuelo(record,trigger);
        return;
      }
      if(record.reason==='Enfermedad de un miembro del grupo familiar'||record.reason==='Prórroga de licencia por razones de salud'){
        startConditionalOL01(record,trigger);
        return;
      }
      title.textContent='Asistente de trámites';returnFocus=trigger;session=sessions.get(record.id)||{record,answers:{},index:0};sessions.set(record.id,session);
      if(!dialog.open)dialog.showModal();renderAssistant();
    }
    function startJustified(record,trigger){
      window.adcTramiteNavigation?.reason(record.reason);
      hideSuggestions();returnFocus=trigger;title.textContent='Inasistencia justificada';progress.textContent='Paso 1 de 3';
      const schools=inst.filter(item=>String(item.name||'').trim()&&Array.isArray(item.entries)&&item.entries.length);
      const label=el('label','¿En qué institución vas a presentar?'),school=el('select');school.id='adcMT2JustifiedSchool';school.required=true;label.htmlFor=school.id;
      school.append(new Option('Seleccioná una institución',''),...schools.map(item=>new Option(item.name,String(item.id))));
      body.replaceChildren(label,school);footer.replaceChildren();
      if(!schools.length){
        body.append(el('p','Agregá al menos una institución con cargos o asignaturas en tu perfil docente para continuar.','mt2-muted'));
        const profile=button('Completar perfil docente','mt2-open');profile.onclick=()=>{closeAssistant();tab('profile')};footer.append(profile);if(!dialog.open)dialog.showModal();school.focus();return;
      }
      const next=button('Continuar','mt2-open');next.disabled=true;
      school.onchange=()=>next.disabled=!school.value;
      next.onclick=()=>{
        const institution=schools.find(item=>String(item.id)===school.value);
        if(!institution)return;
        const detected=[...new Set(institution.entries.map(entry=>entry.revista).filter(value=>['Titular','Interino','Suplente'].includes(value)))];
        const unsupported=institution.entries.filter(entry=>!mapping({revista:entry.revista},record.reason,'con')[0]);
        if(!detected.length||unsupported.length){
          body.replaceChildren(el('h3','Falta completar el perfil docente'),el('p','Esta institución tiene cargos sin situación de revista compatible. Completá titular, interino o suplente en Mi perfil docente.','mt2-muted'));
          footer.replaceChildren();
          const profile=button('Completar perfil docente','mt2-open');profile.onclick=()=>{closeAssistant();tab('profile')};footer.append(profile);return;
        }
        progress.textContent='Paso 2 de 3';
        const form=el('form'),dateLabel=el('label','¿Qué día se usará la justificada?'),dateInput=el('input'),calendar=button('Elegir fecha','mt2-secondary'),row=el('div',undefined,'mt2-presentation-manual');
        dateInput.type='date';dateInput.required=true;dateInput.id='adcMT2JustifiedDate';dateLabel.htmlFor=dateInput.id;
        dateInput.setAttribute('aria-label','Día de uso de la justificada');
        calendar.onclick=()=>{dateInput.focus();if(typeof dateInput.showPicker==='function')dateInput.showPicker()};
        row.append(dateInput,calendar);dateLabel.append(row);
        const detectedText=el('p',`Situación detectada automáticamente en ${institution.name}: ${detected.join(', ')}.`,'mt2-muted');
        const feedback=el('p','Solo se permite un día por vez y no puede ser consecutivo ni caer en sábado, domingo, feriado o asueto.');feedback.id='adcMT2JustifiedFeedback';feedback.setAttribute('role','status');feedback.setAttribute('aria-atomic','true');dateInput.setAttribute('aria-describedby',feedback.id);
        form.append(dateLabel,detectedText,feedback);body.replaceChildren(form);footer.replaceChildren();
        const toISO=(value)=>String(value||'').match(/^\d{4}-\d{2}-\d{2}$/)?value:'';
        const weekday=(value)=>new Date(value+'T12:00:00Z').getUTCDay();
        const plus=(value,n)=>{const d=new Date(value+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)};
        const recent=()=>{
          const raw=(globalThis.adcUserStorage||localStorage).getItem('adc_dl01_recent_actions_v1');
          if(raw===null)return [];
          const value=JSON.parse(raw);
          if(value?.version!==1||!Array.isArray(value.items))throw Error('El historial de trámites tiene un formato incompatible.');
          return value.items;
        };
        const validDate=()=>{
          const value=toISO(dateInput.value);
          if(!value)return 'Elegí el día de uso de la justificada.';
          if(!date(value)||[0,6].includes(weekday(value)))return 'No se permite un sábado ni un domingo.';
          const events=window.adcRequestCalendarView?.eventsForInstitution?.(value,institution)||[];
          if(events.some(event=>event.closed)||window.adcOLCalendarClosed?.(value,institution))return 'No se permite usar una justificada en un feriado o asueto registrado.';
          let items;
          try{items=recent();}
          catch(error){return `No se pudo verificar el historial de justificaciones. ${error.message}`;}
          for(const item of items){
            if(item.reason==='Inasistencias (justificada)'&&date(item.from)&&date(item.until)){
              for(let d=item.from;d<=item.until;d=plus(d,1)){
                if(d===value||d===plus(value,-1)||d===plus(value,1))return 'No se permite que la justificada sea consecutiva a otra ya registrada.';
              }
            }
          }
          return '';
        };
        const continueDate=button('Continuar','mt2-open');continueDate.disabled=true;
        const showDateFeedback=error=>{
          feedback.classList.toggle('mt2-justified-error',Boolean(error));
          dateInput.setAttribute('aria-invalid',String(Boolean(error)));
          feedback.replaceChildren();
          if(error){const icon=el('span',undefined,'mt2-justified-error-icon');icon.setAttribute('aria-hidden','true');icon.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M10.3 4.4 2.4 18a2 2 0 0 0 1.7 3h15.8a2 2 0 0 0 1.7-3L13.7 4.4a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4m0 4h.01"/></svg>';feedback.append(icon);}
          feedback.append(el('span',error||`Día válido: ${dateInput.value.split('-').reverse().join('/')}.`));
        };
        const refreshDateFeedback=()=>{const error=validDate();showDateFeedback(error);continueDate.disabled=Boolean(error)};
        dateInput.onchange=refreshDateFeedback;
        dateInput.oninput=refreshDateFeedback;
        footer.append(continueDate);
        continueDate.onclick=()=>{
          const error=validDate();if(error){showDateFeedback(error);dateInput.focus();return;}
          progress.textContent='Paso 3 de 3';
          const duty=window.adcRequestCalendarView?.nextPresentation?.(dateInput.value,institution) || null;
          const autoDate=duty?.date||'';
          const presentationLabel=el('label','¿Cuándo presentás el formulario en esta institución?'),presentationInput=el('input'),presentationCalendar=button('Elegir fecha','mt2-secondary');
          presentationInput.type='date';presentationInput.id='adcMT2JustifiedPresentation';presentationLabel.htmlFor=presentationInput.id;
          presentationInput.setAttribute('aria-label','Fecha de presentación del formulario');
          presentationCalendar.onclick=()=>{presentationInput.focus();if(typeof presentationInput.showPicker==='function')presentationInput.showPicker()};
          const presentationRow=el('div',undefined,'mt2-presentation-manual');presentationRow.append(presentationInput,presentationCalendar);presentationLabel.append(presentationRow);
          const auto=el('p',autoDate?`Siguiente obligación detectada: ${autoDate.split('-').reverse().join('/')}.`:'No se pudo detectar una obligación. Podés ingresar la fecha manualmente.','mt2-muted');
          const useAuto=button('Usar fecha detectada','mt2-open');useAuto.disabled=!autoDate;
          body.replaceChildren(el('h3','Fecha de presentación'),auto,presentationLabel,useAuto);footer.replaceChildren();
          let presentationMode='',selectedPresentation='';
          useAuto.onclick=()=>{presentationInput.value=autoDate;presentationMode='automatic';selectedPresentation=autoDate;open.disabled=false;useAuto.setAttribute('aria-pressed','true')};
          presentationInput.oninput=()=>{presentationMode='manual';selectedPresentation=presentationInput.value;open.disabled=!presentationInput.value||!presentationInput.checkValidity();useAuto.setAttribute('aria-pressed','false')};
          presentationInput.onchange=presentationInput.oninput;
          const open=button('Abrir DL-01','mt2-open');open.disabled=true;
          footer.append(open);
          open.onclick=async()=>{
            if(!selectedPresentation||!presentationInput.checkValidity())return;
            const day=dateInput.value;
            // Se abre directamente el DL-01 oficial precargado (como en Exámenes), sin pasar por la pantalla de carga manual.
            const managementId=`tra01:${record.reason}:${institution.id}:${day}`;
            let management;
            try{
              management=window.adcTra01Panel?.startManagement?.({
                id:managementId,
                reason:record.reason,
                requestKind:'first',
                title:'Inasistencia justificada · DL-01',
                institutionId:String(institution.id),
                institutionName:institution.name,
                period:day.split('-').reverse().join('/'),
                dl01:{institutionId:String(institution.id),desde:day,hasta:day,presentacion:selectedPresentation,pago:'con'},
                activeStep:'dl01'
              });
            }catch(error){
              root.querySelector('[data-adc-start-status]').textContent=`No se pudo iniciar la gestión. ${error.message}`;return;
            }
            if(!management){root.querySelector('[data-adc-start-status]').textContent='No se pudo iniciar la gestión de la justificada.';return;}
            closeAssistant();
            let ok=false;
            try{ok=Boolean(await window.adcTra01Panel?.openStepById?.('dl01',returnFocus));}catch(error){}
            if(!ok)root.querySelector('[data-adc-start-status]').textContent='No se pudo abrir el DL-01 con los datos indicados. Revisá los avisos de guardado e intentá nuevamente.';
          };
        };
      };
      footer.append(next);
      if(!dialog.open)dialog.showModal();school.focus();
    }
    function startIllness(record,trigger,resumeState=null){
      window.adcTramiteNavigation?.reason(record.reason);
      hideSuggestions();returnFocus=trigger;title.textContent=record.title;progress.textContent='Paso 1 de 3';
      const schools=inst.filter(item=>String(item.name||'').trim());
      const label=el('label','¿En qué institución vas a presentar?'),school=el('select');school.id='adcMT2IllnessSchool';school.required=true;label.htmlFor=school.id;
      school.append(new Option('Seleccioná una institución',''),...schools.map(item=>new Option(item.name,String(item.id))));
      if(resumeState?.snapshot?.institution?.id)school.value=String(resumeState.snapshot.institution.id);
      body.replaceChildren(label,school);footer.replaceChildren();
      let continueButton=null;
      if(!schools.length){body.append(el('p','Agregá una institución y sus cargos en tu perfil docente para continuar.','mt2-muted'));const profile=button('Completar perfil docente','mt2-open');profile.onclick=()=>{closeAssistant();tab('profile')};footer.append(profile);}
      else{
        const next=button('Continuar','mt2-open');continueButton=next;next.disabled=!school.value;school.onchange=()=>next.disabled=!school.value;
        next.onclick=()=>{
          progress.textContent='Paso 2 de 3';
          const form=el('form'),dates=el('div',undefined,'mt2-license-dates');
          const from=el('input'),until=el('input');from.type=until.type='date';from.required=until.required=true;from.id='adcMT2IllnessFrom';until.id='adcMT2IllnessUntil';
          for(const [field,text] of [[from,'Desde'],[until,'Hasta']]){const wrapper=el('label',text);wrapper.htmlFor=field.id;wrapper.append(field);dates.append(wrapper);}
          const feedback=el('p');feedback.setAttribute('role','status');
          const submit=button('Ir a Trámite','mt2-open');submit.type='submit';form.append(el('p',schools.find(item=>String(item.id)===school.value).name,'mt2-muted'),dates,feedback,submit);body.replaceChildren(form);footer.replaceChildren();
          const presentation=el('section',undefined,'mt2-presentation'),presentationDate=el('p'),presentationHint=el('p',undefined,'mt2-muted');presentation.id='adcMT2IllnessPresentation';presentation.setAttribute('aria-live','polite');presentation.append(el('strong','Fecha generada autom\u00e1tica para que presentes esta documentaci\u00f3n en esta instituci\u00f3n seg\u00fan tu pr\u00f3xima obligaci\u00f3n'),presentationDate,presentationHint);const manualLabel=el('label','O quer\u00e9s ingresar manualmente cuando vas a presentar.'),manualDate=el('input'),manualRow=el('div',undefined,'mt2-presentation-manual');manualDate.type='date';manualDate.lang='es-AR';manualDate.id='adcMT2IllnessPresentationManual';manualDate.setAttribute('form','adcMT2IllnessForm');manualLabel.htmlFor=manualDate.id;manualDate.setAttribute('aria-label','O quer\u00e9s ingresar manualmente cuando vas a presentar. (dd/mm/aaaa)');manualRow.append(manualDate);manualLabel.append(manualRow);presentation.append(manualLabel);footer.append(presentation);form.id='adcMT2IllnessForm';submit.setAttribute('form',form.id);footer.append(submit);
          from.onchange=()=>{until.min=from.value;until.setCustomValidity('')};until.oninput=()=>until.setCustomValidity('');
          addIllnessCalendar({form,from,until,institution:schools.find(item=>String(item.id)===school.value),submit,presentationDate,presentationHint});
          const period=el('div'),summary=el('div',undefined,'mt2-illness-summary'),follow=button('Seguir','mt2-illness-confirm'),accept=button('Aceptar','mt2-illness-confirm'),editPeriod=button('Volver atr\u00e1s','mt2-secondary');
          for(const node of Array.from(form.children))if(node!==feedback)period.append(node);
          form.prepend(period);summary.hidden=true;form.append(summary);presentation.hidden=true;submit.hidden=true;submit.disabled=true;footer.prepend(follow);const presentationOptions=el('div',undefined,'mt2-presentation-options');presentationOptions.append(accept,manualLabel);presentation.append(presentationOptions);editPeriod.hidden=true;const presentationActions=el('div',undefined,'mt2-presentation-actions');presentationActions.append(editPeriod,submit);presentation.append(presentationActions);
          let presentationStep=false,accepted=false;
          const hasPresentation=()=>Boolean((manualDate.value&&manualDate.checkValidity())||accepted||presentationDate.dataset.date);
          function validatePeriod(){
            until.setCustomValidity(until.value&&until.value<from.value?'Hasta debe ser igual o posterior a Desde.':'');
            return form.reportValidity();
          }
          follow.onclick=()=>{
            if(!validatePeriod())return;
            presentationStep=true;accepted=false;period.hidden=true;summary.hidden=false;presentation.hidden=false;submit.hidden=false;follow.hidden=true;editPeriod.hidden=false;presentation.insertBefore(feedback,presentationActions);feedback.textContent='';
            const count=form.querySelector('#adcMT2IllnessDays').value;
            summary.replaceChildren(el('p',schools.find(item=>String(item.id)===school.value).name,'mt2-muted'),el('strong',count?count+' d\u00eda(s) indicados':'Per\u00edodo indicado'),el('p','Desde '+from.value.split('-').reverse().join('/')+' al '+until.value.split('-').reverse().join('/')));
            progress.textContent='Paso 3 de 3';accept.disabled=!presentationDate.dataset.date;submit.disabled=!hasPresentation();accept.setAttribute('aria-pressed','false');(submit.disabled?manualDate:submit).focus();
          };
          accept.onclick=()=>{if(!presentationDate.dataset.date)return;manualDate.value='';accepted=true;submit.disabled=false;accept.setAttribute('aria-pressed','true');form.requestSubmit(submit)};
          const syncManualDate=()=>{accepted=false;accept.setAttribute('aria-pressed','false');submit.disabled=!hasPresentation();};
          manualDate.oninput=syncManualDate;manualDate.onchange=syncManualDate;
          editPeriod.onclick=()=>{presentationStep=false;form.append(feedback);feedback.textContent='';period.hidden=false;summary.hidden=true;presentation.hidden=true;submit.hidden=true;follow.hidden=false;editPeriod.hidden=true;progress.textContent='Paso 2 de 3';form.querySelector('#adcMT2IllnessDays').focus()};
          let opening=false;
          form.onsubmit=async event=>{
            event.preventDefault();if(!presentationStep){follow.click();return;}
            if(!manualDate.value&&presentationDate.dataset.date&&manualDate.validity?.badInput)manualDate.value='';
            if(!form.reportValidity()||!hasPresentation())return;
            if(opening)return;
            if(until.value<from.value){until.setCustomValidity('Hasta debe ser igual o posterior a Desde.');until.reportValidity();return;}
            opening=true;submit.disabled=true;accept.disabled=true;
            try{
            let managementId=resumeState?.snapshot?.managementId||null;
            if(!resumeState){
              const similar=window.adcTra01Panel?.findSimilarActive?.(record.reason,school.value);
              if(similar){const choice=await askDuplicateChoice(similar);if(choice==='cancel')return;if(choice==='continue'){if(await resumeFromHub(similar))closeAssistant();else feedback.textContent=guidedStatus.textContent;return;}managementId='illness:'+school.value+':'+from.value+':'+until.value+':'+crypto.randomUUID();}
              const canonical='illness:'+school.value+':'+from.value+':'+until.value;
              if(!managementId&&window.adcTra01Panel?.getManagement?.(canonical))managementId=canonical+':'+crypto.randomUUID();
            }
            submit.disabled=true;feedback.textContent='Preparando DL-01 con los datos de tu perfil docente…';
              const opened=await adcMT2Documents.openIllness({
                institutionId:school.value,from:from.value,until:until.value,managementId,
                presentation:manualDate.value||presentationDate.dataset.date||'',
                presentationMode:manualDate.value?'manual':'automatic',
                onStart:()=>{if(!resumeState?.snapshot)window.adcTra01Panel?.resetSteps?.();},
                onBackToStep3:(savedSnapshot,savedMode)=>startIllness(record,trigger,{snapshot:savedSnapshot,presentationMode:savedMode})
              });
              if(opened===false)throw Error('No se pudo completar la apertura del DL-01. Intentá nuevamente.');
              dialog.close();
              chosenForm=formById('dl01');renderCatalog();
              const workspace=document.getElementById('adcMT2DL01Workspace');
              workspace?.querySelector('h2')?.focus({preventScroll:true});workspace?.scrollIntoView({block:'start'});
            }catch(error){feedback.textContent=error.message;root.querySelector('[data-adc-start-status]').textContent=error.message;}
            finally{opening=false;submit.disabled=!hasPresentation();accept.disabled=!presentationDate.dataset.date;}
          };
          if(resumeState?.snapshot){
            const fields=resumeState.snapshot.fields;
            from.value=fields.desde;until.value=fields.hasta;
            from.dispatchEvent(new Event('change',{bubbles:true}));
            until.dispatchEvent(new Event('input',{bubbles:true}));
            follow.click();
            if((resumeState.presentationMode||'automatic')==='manual'){
              manualDate.value=fields.presentacion||'';
              manualDate.dispatchEvent(new Event('input',{bubbles:true}));
            }else if(fields.presentacion){
              presentationDate.dataset.date=fields.presentacion;
              const formatted=new Intl.DateTimeFormat('es-AR',{weekday:'long',day:'2-digit',month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(fields.presentacion+'T12:00:00Z')).replace(/ de (\d{4})$/,' del $1');
              presentationDate.textContent=formatted[0].toUpperCase()+formatted.slice(1);
              accept.disabled=false;submit.disabled=!hasPresentation();
            }
            (resumeState.presentationMode==='manual'?manualDate:accept).focus();
          }else (form.querySelector('#adcMT2IllnessDays')||from).focus();
        };footer.append(next);
      }
      if(!dialog.open)dialog.showModal();
      if(resumeState?.snapshot)continueButton?.click();
      else school.focus();
    }
    function startExams(record,trigger){
      window.adcTramiteNavigation?.reason(record.reason);
      hideSuggestions();returnFocus=trigger;title.textContent=record.title;
      const schools=(typeof inst!=='undefined'&&Array.isArray(inst)?inst:[]).filter(item=>String(item?.name||'').trim());
      const state={schoolId:'',days:'',from:'',until:'',manualDate:''};
      const durations=(typeof adcDurations!=='undefined'&&adcDurations?.[record.reason])||['Hasta 30 días laborables por año','Hasta 16 días laborables por año','No corresponde'];
      function describeEntry(entry,idx){
        const course=window.adcAcademic?.course?.(entry)||'';
        const name=entry.type==='cargo'
          ?(String(entry.cargoName||'').trim()||`Cargo ${idx+1}`)
          :([String(entry.subject||'').trim()||`Asignatura ${idx+1}`,course].filter(Boolean).join(' · '));
        const hrs=entry.type==='cargo'?'Cargo':(Number(entry.hours)>0?`${entry.hours} hs cátedra`:'Horas cátedra');
        const turno=String(entry.turno||'').trim();
        return `${name} (${hrs}${turno?` · Turno ${turno}`:''})`;
      }
      function renderStep1(){
        progress.textContent='Paso 1 de 4';
        const label=el('label','¿Para qué institución es esta gestión?'),school=el('select');
        school.id='adcMT2ExamSchool';school.required=true;label.htmlFor=school.id;
        school.append(new Option('Seleccioná una institución',''),...schools.map(item=>new Option(item.name,String(item.id))));
        if(state.schoolId&&schools.some(item=>String(item.id)===state.schoolId))school.value=state.schoolId;
        body.replaceChildren(label,school);footer.replaceChildren();
        if(!schools.length){
          body.append(el('p','Agregá una institución y sus cargos en tu perfil docente para continuar.','mt2-muted'));
          const profile=button('Completar perfil docente','mt2-open');
          profile.onclick=()=>{closeAssistant();tab('profile');};
          footer.append(profile);
        }else{
          const next=button('Continuar','mt2-open');next.disabled=!school.value;
          school.onchange=()=>{next.disabled=!school.value;};
          next.onclick=()=>{state.schoolId=school.value;renderStep2();};
          footer.append(next);
        }
        if(!dialog.open)dialog.showModal();
        school.focus();
      }
      function renderStep2(){
        const institution=schools.find(item=>String(item.id)===state.schoolId);
        if(!institution){renderStep1();return;}
        progress.textContent='Paso 2 de 4';
        body.replaceChildren();footer.replaceChildren();
        const entries=Array.isArray(institution.entries)?institution.entries:[];
        const card=el('section',undefined,'mt2-exam-card');
        card.dataset.mt2ExamCard='';
        const kicker=el('p',institution.name,'mt2-exam-school');
        if(!entries.length){
          const h=el('h3','Falta cargar cargos u horas en esta institución');h.tabIndex=-1;
          const desc=el('p','Agregá tus asignaturas o cargos con su situación de revista (Titular, Interino o Suplente) en Mi perfil docente para determinar cuántos días te corresponden.','mt2-muted');
          card.append(kicker,h,desc);body.append(card);
          const backBtn=button('Volver atrás','mt2-secondary');backBtn.onclick=renderStep1;
          const profileBtn=button('Completar perfil docente','mt2-open');profileBtn.onclick=()=>{closeAssistant();tab('profile');};
          footer.append(backBtn,profileBtn);
          h.focus({preventScroll:true});
          return;
        }
        const indexed=entries.map((entry,idx)=>({entry,idx,revista:String(entry?.revista||'').trim()}));
        const titularEntries=indexed.filter(item=>item.revista==='Titular');
        const interinoEntries=indexed.filter(item=>item.revista==='Interino');
        const suplenteEntries=indexed.filter(item=>item.revista==='Suplente');
        const otherEntries=indexed.filter(item=>!['Titular','Interino','Suplente'].includes(item.revista));
        const eligibleEntries=[...titularEntries,...interinoEntries];
        const distinctGroups=[titularEntries.length,interinoEntries.length,suplenteEntries.length,otherEntries.length].filter(n=>n>0).length;
        const varies=distinctGroups>1;
        const titularLegal=mapping({revista:'Titular'},record.reason,'con');
        const interinoLegal=mapping({revista:'Interino'},record.reason,'con');
        let headingText='',leadText='';
        if(!eligibleEntries.length){
          headingText='Este caso requiere revisión · No corresponde licencia por exámenes';
          leadText=suplenteEntries.length
            ?'Según tu Perfil Docente, en esta institución figurás únicamente como Suplente. La licencia por exámenes corresponde a cargos Titulares e Interinos.'
            :'Completá la situación de revista (Titular, Interino o Suplente) de tus cargos en Mi perfil docente.';
        }else if(varies){
          headingText='Días que te corresponden según tu situación de revista';
          leadText='En tu Perfil Docente varía tu situación de revista en esta institución. Este es el detalle por horas y cargos:';
        }else{
          const onlyRev=titularEntries.length?'Titular':'Interino';
          const onlyDur=titularEntries.length?durations[0]:durations[1];
          headingText=`Situación ${onlyRev}: ${onlyDur}`;
          leadText='Determinado automáticamente según tus horas y cargos en Mi Perfil Docente:';
        }
        const h=el('h3',headingText);h.tabIndex=-1;
        const lead=el('p',leadText,'mt2-muted');
        const groups=el('div',undefined,'mt2-exam-groups');
        function appendGroup({key,titleText,badgeText,normText='',items,excluded=false,noteText=''}){
          const g=el('div',undefined,'mt2-exam-group '+(excluded?'is-excluded':'is-eligible'));
          g.dataset.mt2ExamGroup=key;
          const head=el('div',undefined,'mt2-exam-group-head');
          head.append(el('strong',titleText),el('span',badgeText,'mt2-exam-badge'));
          g.append(head);
          if(normText)g.append(el('small',normText,'mt2-exam-norm'));
          const ul=el('ul',undefined,'mt2-exam-list');
          for(const text of items)ul.append(el('li',text));
          g.append(ul);
          if(noteText)g.append(el('p',noteText,'mt2-exam-note'));
          groups.append(g);
        }
        if(titularEntries.length){
          appendGroup({
            key:'Titular',
            titleText:'Horas / cargos como Titular',
            badgeText:durations[0],
            normText:`Sí corresponde · Ley 647-E · Art. ${titularLegal[1]} (Cód. ${titularLegal[0]})`,
            items:titularEntries.map(({entry,idx})=>describeEntry(entry,idx))
          });
        }
        if(interinoEntries.length){
          appendGroup({
            key:'Interino',
            titleText:'Horas / cargos como Interino',
            badgeText:durations[1],
            normText:`Sí corresponde · Ley 647-E · Art. ${interinoLegal[1]} (Cód. ${interinoLegal[0]})`,
            items:interinoEntries.map(({entry,idx})=>describeEntry(entry,idx))
          });
        }
        if(suplenteEntries.length){
          appendGroup({
            key:'Suplente',
            titleText:'Horas / cargos como Suplente',
            badgeText:'No corresponde',
            normText:'Ley 647-E · Sin licencia por exámenes en horas o cargos suplentes',
            items:suplenteEntries.map(({entry,idx})=>describeEntry(entry,idx)),
            excluded:true,
            noteText:eligibleEntries.length
              ?'Estas horas o cargos suplentes no corresponden para Exámenes y se excluyen automáticamente de la solicitud.'
              :'En esta institución no hay horas titulares ni interinas habilitadas para Exámenes.'
          });
        }
        if(otherEntries.length){
          appendGroup({
            key:'SinRevista',
            titleText:'Horas / cargos sin situación de revista',
            badgeText:'Pendiente en perfil',
            items:otherEntries.map(({entry,idx})=>describeEntry(entry,idx)),
            excluded:true
          });
        }
        card.append(kicker,h,lead,groups);
        if(titularEntries.length&&interinoEntries.length){
          card.append(el('p','Se precargarán tus horas Titulares e Interinas sin modificar tu Perfil Docente. Si tu escuela solicita una planilla por encuadre legal, podés tildar cada grupo en el visor del OL-01.','mt2-tra01-vars-norm'));
        }
        body.append(card);
        const backBtn=button(eligibleEntries.length?'Volver atrás':'Elegir otra institución','mt2-secondary');
        backBtn.onclick=renderStep1;
        footer.append(backBtn);
        if(eligibleEntries.length){
          const nextBtn=button('Continuar','mt2-open');
          nextBtn.onclick=()=>renderStep3And4(institution,eligibleEntries.map(item=>item.entry));
          footer.append(nextBtn);
        }else{
          const catBtn=button('Volver al catálogo','mt2-open');
          catBtn.onclick=closeAssistant;
          footer.append(catBtn);
        }
        h.focus({preventScroll:true});
      }
      function renderStep3And4(institution,eligibleEntries){
        progress.textContent='Paso 3 de 4';
        const form=el('form'),dates=el('div',undefined,'mt2-license-dates');
        const from=el('input'),until=el('input');
        from.type=until.type='date';from.required=until.required=true;
        from.id='adcMT2ExamFrom';until.id='adcMT2ExamUntil';
        for(const [field,text] of [[from,'Desde'],[until,'Hasta']]){
          const wrapper=el('label',text);wrapper.htmlFor=field.id;wrapper.append(field);dates.append(wrapper);
        }
        const feedback=el('p');feedback.setAttribute('role','status');
        const submit=button('Abrir Formulario','mt2-open');submit.type='submit';
        form.append(el('p',institution.name,'mt2-muted'),dates,feedback,submit);
        body.replaceChildren(form);footer.replaceChildren();
        const presentation=el('section',undefined,'mt2-presentation'),presentationDate=el('p'),presentationHint=el('p',undefined,'mt2-muted');
        presentation.id='adcMT2ExamPresentation';presentation.setAttribute('aria-live','polite');
        presentation.append(el('strong','Fecha generada automática para que presentes esta documentación en esta institución según tu próxima obligación'),presentationDate,presentationHint);
        const manualLabel=el('label','O querés ingresar manualmente cuando vas a presentar.'),manualDate=el('input'),manualRow=el('div',undefined,'mt2-presentation-manual'),manualCalendar=button('Elegir fecha','mt2-secondary');
        manualDate.type='date';manualDate.lang='es-AR';manualDate.id='adcMT2ExamPresentationManual';
        manualDate.setAttribute('form','adcMT2ExamForm');manualLabel.htmlFor=manualDate.id;
        manualDate.setAttribute('aria-label','O querés ingresar manualmente cuando vas a presentar. (dd/mm/aaaa)');
        manualCalendar.setAttribute('aria-label','Abrir calendario de fecha de presentación');
        manualCalendar.onclick=()=>{manualDate.focus();if(typeof manualDate.showPicker==='function')manualDate.showPicker();};
        manualRow.append(manualDate,manualCalendar);manualLabel.append(manualRow);
        presentation.append(manualLabel);footer.append(presentation);
        form.id='adcMT2ExamForm';submit.setAttribute('form',form.id);footer.append(submit);
        from.onchange=()=>{until.min=from.value;until.setCustomValidity('');};
        until.oninput=()=>until.setCustomValidity('');
        const hasEligibleSchedule=eligibleEntries.some(e=>(e.djIntervals||[]).some(slot=>slot.start&&slot.end&&slot.end>slot.start)||(e.schedule||[]).some(n=>Number(n)>0));
        const scopedInstitution=hasEligibleSchedule?{...institution,entries:eligibleEntries}:institution;
        addIllnessCalendar({form,from,until,institution:scopedInstitution,submit,presentationDate,presentationHint,idPrefix:'adcMT2Exam'});
        const daysInput=form.querySelector('#adcMT2ExamDays');
        const period=el('div'),summary=el('div',undefined,'mt2-illness-summary'),backToStep2=button('Volver atrás','mt2-secondary'),follow=button('Seguir','mt2-illness-confirm'),accept=button('Aceptar','mt2-illness-confirm'),editPeriod=button('Volver atrás','mt2-secondary');
        for(const node of Array.from(form.children))if(node!==feedback)period.append(node);
        form.prepend(period);summary.hidden=true;form.append(summary);
        presentation.hidden=true;submit.hidden=true;submit.disabled=true;
        footer.prepend(backToStep2,follow);
        const presentationOptions=el('div',undefined,'mt2-presentation-options');
        presentationOptions.append(accept,manualLabel);presentation.append(presentationOptions);
        editPeriod.hidden=true;
        const presentationActions=el('div',undefined,'mt2-presentation-actions');
        presentationActions.append(editPeriod,submit);presentation.append(presentationActions);
        let presentationStep=false,accepted=false;
        const hasPresentation=()=>Boolean((manualDate.value&&manualDate.checkValidity())||accepted||presentationDate.dataset.date);
        function validatePeriod(){
          until.setCustomValidity(until.value&&until.value<from.value?'Hasta debe ser igual o posterior a Desde.':'');
          return form.reportValidity();
        }
        if(state.days&&daysInput)daysInput.value=state.days;
        if(state.from){from.value=state.from;from.dispatchEvent(new Event('change',{bubbles:true}));}
        if(state.until){until.value=state.until;until.dispatchEvent(new Event('input',{bubbles:true}));}
        if(state.manualDate)manualDate.value=state.manualDate;
        backToStep2.onclick=()=>{
          state.days=daysInput?.value||'';state.from=from.value;state.until=until.value;state.manualDate=manualDate.value;
          renderStep2();
        };
        follow.onclick=()=>{
          if(!validatePeriod())return;
          state.days=daysInput?.value||'';state.from=from.value;state.until=until.value;
          presentationStep=true;accepted=false;
          period.hidden=true;summary.hidden=false;presentation.hidden=false;submit.hidden=false;
          backToStep2.hidden=true;follow.hidden=true;editPeriod.hidden=false;
          presentation.insertBefore(feedback,presentationActions);feedback.textContent='';
          const count=daysInput?.value||'';
          summary.replaceChildren(
            el('p',institution.name,'mt2-muted'),
            el('strong',count?`${count} día(s) indicados`:'Período indicado'),
            el('p',`Desde ${from.value.split('-').reverse().join('/')} al ${until.value.split('-').reverse().join('/')}`)
          );
          progress.textContent='Paso 4 de 4';
          accept.disabled=!presentationDate.dataset.date;
          submit.disabled=!hasPresentation();
          accept.setAttribute('aria-pressed','false');
          (submit.disabled?manualDate:submit).focus();
        };
        accept.onclick=()=>{
          if(!presentationDate.dataset.date)return;
          manualDate.value='';accepted=true;submit.disabled=false;
          accept.setAttribute('aria-pressed','true');
          form.requestSubmit(submit);
        };
        const syncManualDate=()=>{
          accepted=false;accept.setAttribute('aria-pressed','false');
          state.manualDate=manualDate.value;
          submit.disabled=!hasPresentation();
        };
        manualDate.oninput=syncManualDate;manualDate.onchange=syncManualDate;
        editPeriod.onclick=()=>{
          presentationStep=false;form.append(feedback);feedback.textContent='';
          period.hidden=false;summary.hidden=true;presentation.hidden=true;submit.hidden=true;
          backToStep2.hidden=false;follow.hidden=false;editPeriod.hidden=true;
          progress.textContent='Paso 3 de 4';
          (daysInput||from).focus();
        };
        form.onsubmit=async event=>{
          event.preventDefault();
          if(!presentationStep){follow.click();return;}
          if(!form.reportValidity()||!hasPresentation())return;
          if(until.value<from.value){until.setCustomValidity('Hasta debe ser igual o posterior a Desde.');until.reportValidity();return;}
          submit.disabled=true;
          feedback.textContent='Preparando solicitud de licencia por exámenes…';
          try{
            await launchTra01WithOL01({
              reason:record.reason,
              ol01Status:'CONFIRMADO',
              requestKind:'first',
              school:institution,
              desde:from.value,
              hasta:until.value,
              dias:daysInput?.value||'',
              presentacion:manualDate.value||presentationDate.dataset.date||'',
              trigger:returnFocus
            });
          }catch(error){
            feedback.textContent=error.message;
            root.querySelector('[data-adc-start-status]').textContent=error.message;
          }finally{
            submit.disabled=!hasPresentation();
          }
        };
        (daysInput||from).focus();
      }
      renderStep1();
    }
    function startDuelo(record,trigger){
      window.adcTramiteNavigation?.reason(record.reason);
      hideSuggestions();returnFocus=trigger;title.textContent=record.title;
      const schools=(typeof inst!=='undefined'&&Array.isArray(inst)?inst:[]).filter(item=>String(item?.name||'').trim());
      const relations=typeof adcDueloRelations!=='undefined'&&Array.isArray(adcDueloRelations)?adcDueloRelations:[];
      const state={schoolId:'',relation:'',from:'',until:'',manualDate:''};
      function describeEntry(entry,idx){
        const course=window.adcAcademic?.course?.(entry)||'';
        const name=entry.type==='cargo'
          ?(String(entry.cargoName||'').trim()||`Cargo ${idx+1}`)
          :([String(entry.subject||'').trim()||`Asignatura ${idx+1}`,course].filter(Boolean).join(' · '));
        const hrs=entry.type==='cargo'?'Cargo':(Number(entry.hours)>0?`${entry.hours} hs cátedra`:'Horas cátedra');
        const turno=String(entry.turno||'').trim();
        return `${name} (${hrs}${turno?` · Turno ${turno}`:''})`;
      }
      function computeDueloEndDate(startIso,daysCount,institution){
        if(!/^\d{4}-\d{2}-\d{2}$/.test(String(startIso||''))||!daysCount||daysCount<1)return null;
        const startMs=Date.parse(`${startIso}T12:00:00Z`);
        if(!Number.isFinite(startMs))return null;
        const skipped=[];
        let remaining=daysCount;
        for(let offset=0;offset<366;offset++){
          const dt=new Date(startMs+offset*86400000);
          const iso=dt.toISOString().slice(0,10);
          const wd=dt.getUTCDay();
          const isClosed=wd===0||wd===6||Boolean(window.adcOLCalendarClosed?.(iso,institution));
          if(isClosed){skipped.push(iso);continue;}
          if(--remaining===0){
            return {until:iso,skipped,covered:Boolean(window.adcOLCalendarCoverage?.(iso,institution))};
          }
        }
        return null;
      }
      function renderStep1(){
        progress.textContent='Paso 1 de 4';
        body.replaceChildren();footer.replaceChildren();
        const schoolLabel=el('label','¿En qué institución vas a presentar?'),school=el('select');
        school.id='adcMT2DueloSchool';school.required=true;schoolLabel.htmlFor=school.id;
        school.append(new Option('Seleccioná una institución',''),...schools.map(item=>new Option(item.name,String(item.id))));
        if(state.schoolId&&schools.some(item=>String(item.id)===state.schoolId))school.value=state.schoolId;

        const relLabel=el('label','¿Cuál es tu vínculo con la persona fallecida?'),relSelect=el('select');
        relSelect.id='adcMT2DueloRelation';relSelect.required=true;relLabel.htmlFor=relSelect.id;
        relSelect.append(new Option('Seleccioná el parentesco',''));
        for(const [groupNum,groupTitle] of [[1,'Hasta 8 días (1.º grado / cónyuge / afines)'],[2,'Hasta 2 días (2.º grado / cuñados)'],[3,'1 día (3.º y 4.º grado)']]){
          const groupItems=relations.filter(r=>r[1]===groupNum);
          if(!groupItems.length)continue;
          const og=document.createElement('optgroup');og.label=groupTitle;
          for(const [name] of groupItems)og.append(new Option(name,name));
          relSelect.append(og);
        }
        if(state.relation&&relations.some(([name])=>name===state.relation))relSelect.value=state.relation;

        body.append(schoolLabel,school,relLabel,relSelect);
        if(!schools.length){
          body.append(el('p','Agregá una institución y sus cargos en tu perfil docente para continuar.','mt2-muted'));
          const profile=button('Completar perfil docente','mt2-open');
          profile.onclick=()=>{closeAssistant();tab('profile');};
          footer.append(profile);
        }else{
          const next=button('Continuar','mt2-open');
          const sync=()=>{next.disabled=!school.value||!relSelect.value;};
          sync();
          school.onchange=sync;relSelect.onchange=sync;
          next.onclick=()=>{state.schoolId=school.value;state.relation=relSelect.value;renderStep2();};
          footer.append(next);
        }
        if(!dialog.open)dialog.showModal();
        (school.value?relSelect:school).focus();
      }
      function renderStep2(){
        const institution=schools.find(item=>String(item.id)===state.schoolId);
        const relationTuple=relations.find(([name])=>name===state.relation)||null;
        if(!institution||!relationTuple){renderStep1();return;}
        progress.textContent='Paso 2 de 4';
        body.replaceChildren();footer.replaceChildren();
        const entries=Array.isArray(institution.entries)?institution.entries:[];
        const card=el('section',undefined,'mt2-exam-card');
        card.dataset.mt2DueloCard='';
        const kicker=el('p',`${institution.name} · Vínculo: ${relationTuple[0]}`,'mt2-exam-school');
        if(!entries.length){
          const h=el('h3','Falta cargar cargos u horas en esta institución');h.tabIndex=-1;
          const desc=el('p','Agregá tus asignaturas o cargos con su situación de revista (Titular, Interino o Suplente) en Mi perfil docente para determinar el encuadre de Duelo.','mt2-muted');
          card.append(kicker,h,desc);body.append(card);
          const backBtn=button('Volver atrás','mt2-secondary');backBtn.onclick=renderStep1;
          const profileBtn=button('Completar perfil docente','mt2-open');profileBtn.onclick=()=>{closeAssistant();tab('profile');};
          footer.append(backBtn,profileBtn);
          h.focus({preventScroll:true});
          return;
        }
        const daysCount=[0,8,2,1][relationTuple[1]]||1;
        const indexed=entries.map((entry,idx)=>{
          const revista=String(entry?.revista||'').trim();
          const legal=typeof adcDueloCode==='function'?adcDueloCode(revista,relationTuple):['',''];
          return {entry,idx,revista,legal};
        });
        const titularEntries=indexed.filter(item=>item.revista==='Titular');
        const interinoEntries=indexed.filter(item=>item.revista==='Interino');
        const suplenteEntries=indexed.filter(item=>item.revista==='Suplente');
        const otherEntries=indexed.filter(item=>!['Titular','Interino','Suplente'].includes(item.revista));
        const validRevEntries=[...titularEntries,...interinoEntries,...suplenteEntries];
        const confirmedEntries=validRevEntries.filter(item=>Boolean(item.legal[0]));
        const reviewEntries=validRevEntries.filter(item=>!item.legal[0]);
        const distinctGroups=[titularEntries.length,interinoEntries.length,suplenteEntries.length,otherEntries.length].filter(n=>n>0).length;

        let headingText='',leadText='';
        if(!validRevEntries.length){
          headingText='Falta indicar tu situación de revista en el perfil';
          leadText='Completá Titular, Interino o Suplente en los cargos de esta institución en Mi perfil docente para continuar.';
        }else if(confirmedEntries.length&&!reviewEntries.length&&distinctGroups===1){
          const onlyRev=confirmedEntries[0].revista;
          const unit=onlyRev==='Suplente'?(daysCount===1?'día hábil':'días hábiles'):(daysCount===1?'día laborable':'días laborables');
          headingText=`Situación ${onlyRev}: ${daysCount} ${unit} con goce de haberes`;
          leadText=`Encuadre automático por fallecimiento de ${relationTuple[0].toLowerCase()} según tus cargos en Mi Perfil Docente:`;
        }else if(confirmedEntries.length){
          headingText='Días y encuadre según tu situación de revista';
          leadText='Analizamos cada situación de revista declarada en esta institución para aplicar el artículo y código correspondiente:';
        }else{
          headingText=`Vínculo sujeto a confirmación administrativa (${daysCount} ${daysCount===1?'día':'días'})`;
          leadText=`Para situación ${[...new Set(reviewEntries.map(x=>x.revista))].join(' / ')} y vínculo «${relationTuple[0]}», confirmá el código con Secretaría. Podés preparar igualmente la Nota, el DL-01 y la DJ-02.`;
        }
        const h=el('h3',headingText);h.tabIndex=-1;
        const lead=el('p',leadText,'mt2-muted');
        const groups=el('div',undefined,'mt2-exam-groups');
        function appendGroup({key,titleText,badgeText,normText='',items,excluded=false,noteText=''}){
          const g=el('div',undefined,'mt2-exam-group '+(excluded?'is-excluded':'is-eligible'));
          g.dataset.mt2DueloGroup=key;
          const head=el('div',undefined,'mt2-exam-group-head');
          head.append(el('strong',titleText),el('span',badgeText,'mt2-exam-badge'));
          g.append(head);
          if(normText)g.append(el('small',normText,'mt2-exam-norm'));
          const ul=el('ul',undefined,'mt2-exam-list');
          for(const text of items)ul.append(el('li',text));
          g.append(ul);
          if(noteText)g.append(el('p',noteText,'mt2-exam-note'));
          groups.append(g);
        }
        for(const [rev,list,defaultArt,unitSingular,unitPlural] of [
          ['Titular',titularEntries,'320-F','día laborable','días laborables'],
          ['Interino',interinoEntries,'334-E','día laborable','días laborables'],
          ['Suplente',suplenteEntries,'343-E','día hábil','días hábiles']
        ]){
          if(!list.length)continue;
          const [code,art]=list[0].legal;
          const unit=daysCount===1?unitSingular:unitPlural;
          if(code){
            appendGroup({
              key:rev,
              titleText:`Horas / cargos como ${rev}`,
              badgeText:`${daysCount} ${unit} · Con goce`,
              normText:`Ley 647-E · Art. ${art} (Código de permiso ${code})`,
              items:list.map(({entry,idx})=>describeEntry(entry,idx))
            });
          }else{
            appendGroup({
              key:rev,
              titleText:`Horas / cargos como ${rev}`,
              badgeText:'Confirmar con Secretaría',
              normText:`Ley 647-E · Art. ${defaultArt} · Código no confirmado automáticamente para «${relationTuple[0]}»`,
              items:list.map(({entry,idx})=>describeEntry(entry,idx)),
              excluded:confirmedEntries.length>0,
              noteText:confirmedEntries.length
                ?'Se precargarán automáticamente tus cargos con código confirmado. Consultá en Secretaría si corresponde incluir este cargo.'
                :'Se preparará la documentación dejando la celda de código en el DL-01 para confirmar con Secretaría.'
            });
          }
        }
        if(otherEntries.length){
          appendGroup({
            key:'SinRevista',
            titleText:'Horas / cargos sin situación de revista',
            badgeText:'Pendiente en perfil',
            items:otherEntries.map(({entry,idx})=>describeEntry(entry,idx)),
            excluded:true
          });
        }
        card.append(kicker,h,lead,groups);
        if((titularEntries.length||interinoEntries.length)&&suplenteEntries.length&&confirmedEntries.length>1){
          card.append(el('p','Combinás cargos Titulares/Interinos (días laborables) y Suplentes (días hábiles). Cada cargo llevará su propio código y artículo oficial en el DL-01 y en la Nota de Solicitud.','mt2-tra01-vars-norm'));
        }
        body.append(card);
        const backBtn=button('Volver atrás','mt2-secondary');
        backBtn.onclick=renderStep1;
        footer.append(backBtn);
        if(validRevEntries.length){
          const usableEntries=confirmedEntries.length?confirmedEntries.map(x=>x.entry):reviewEntries.map(x=>x.entry);
          const excludeUnconfirmedDuelo=confirmedEntries.length>0&&reviewEntries.length>0;
          const allowUnconfirmedDuelo=confirmedEntries.length===0&&reviewEntries.length>0;
          const nextBtn=button('Continuar','mt2-open');
          nextBtn.onclick=()=>renderStep3And4(institution,relationTuple,daysCount,usableEntries,{excludeUnconfirmedDuelo,allowUnconfirmedDuelo});
          footer.append(nextBtn);
        }else{
          const profileBtn=button('Completar perfil docente','mt2-open');
          profileBtn.onclick=()=>{closeAssistant();tab('profile');};
          footer.append(profileBtn);
        }
        h.focus({preventScroll:true});
      }
      function renderStep3And4(institution,relationTuple,daysCount,eligibleEntries,{excludeUnconfirmedDuelo,allowUnconfirmedDuelo}){
        progress.textContent='Paso 3 de 4';
        const form=el('form'),dates=el('div',undefined,'mt2-license-dates');
        const from=el('input'),until=el('input');
        from.type=until.type='date';from.required=until.required=true;
        from.id='adcMT2DueloFrom';until.id='adcMT2DueloUntil';
        for(const [field,text] of [[from,'Desde'],[until,'Hasta']]){
          const wrapper=el('label',text);wrapper.htmlFor=field.id;wrapper.append(field);dates.append(wrapper);
        }
        const autoNote=el('p',`Vínculo: ${relationTuple[0]} · Corresponden ${daysCount} ${daysCount===1?'día':'días'} con goce de haberes. Elegí Desde para sugerir Hasta automáticamente.`,'mt2-muted');
        autoNote.setAttribute('role','status');
        const feedback=el('p');feedback.setAttribute('role','status');
        const submit=button('Ir a Trámite','mt2-open');submit.type='submit';
        form.append(el('p',`${institution.name} · Vínculo: ${relationTuple[0]}`,'mt2-muted'),autoNote,dates,feedback,submit);
        body.replaceChildren(form);footer.replaceChildren();
        const presentation=el('section',undefined,'mt2-presentation'),presentationDate=el('p'),presentationHint=el('p',undefined,'mt2-muted');
        presentation.id='adcMT2DueloPresentation';presentation.setAttribute('aria-live','polite');
        presentation.append(el('strong','Fecha generada automática para que presentes esta documentación en esta institución según tu próxima obligación'),presentationDate,presentationHint);
        const manualLabel=el('label','O querés ingresar manualmente cuando vas a presentar.'),manualDate=el('input'),manualRow=el('div',undefined,'mt2-presentation-manual');
        manualDate.type='date';manualDate.lang='es-AR';manualDate.id='adcMT2DueloPresentationManual';
        manualDate.setAttribute('form','adcMT2DueloForm');manualLabel.htmlFor=manualDate.id;
        manualDate.setAttribute('aria-label','O querés ingresar manualmente cuando vas a presentar. (dd/mm/aaaa)');
        manualRow.append(manualDate);manualLabel.append(manualRow);
        presentation.append(manualLabel);footer.append(presentation);
        form.id='adcMT2DueloForm';submit.setAttribute('form',form.id);footer.append(submit);

        const hasEligibleSchedule=eligibleEntries.some(e=>(e.djIntervals||[]).some(slot=>slot.start&&slot.end&&slot.end>slot.start)||(e.schedule||[]).some(n=>Number(n)>0));
        const scopedInstitution=hasEligibleSchedule?{...institution,entries:eligibleEntries}:institution;
        addIllnessCalendar({form,from,until,institution:scopedInstitution,submit,presentationDate,presentationHint,idPrefix:'adcMT2Duelo'});
        const daysInput=form.querySelector('#adcMT2DueloDays');
        if(daysInput?.closest('label'))daysInput.closest('label').hidden=true;

        let lastAutoUntil='',manualUntilOverride=false;
        const syncDueloEnd=()=>{
          until.min=from.value;until.setCustomValidity('');
          if(!from.value)return;
          const calc=computeDueloEndDate(from.value,daysCount,scopedInstitution);
          if(calc&&(!manualUntilOverride||!until.value||until.value===lastAutoUntil)){
            until.value=calc.until;
            lastAutoUntil=calc.until;
            until.dispatchEvent(new Event('change',{bubbles:true}));
          }
          if(calc){
            const skippedTxt=calc.skipped.length?` Se omitieron días no laborables: ${calc.skipped.map(d=>d.split('-').reverse().join('/')).join(', ')}.`:'';
            const covTxt=calc.covered?'':' Verificá feriados o asuetos locales con tu establecimiento.';
            autoNote.textContent=`Sugerencia por ${relationTuple[0]} (${daysCount} ${daysCount===1?'día':'días'}): Hasta ${calc.until.split('-').reverse().join('/')}.${skippedTxt}${covTxt}`;
          }
        };
        from.addEventListener('change',syncDueloEnd);
        until.addEventListener('input',()=>{manualUntilOverride=until.value!==lastAutoUntil;until.setCustomValidity('');});

        const period=el('div'),summary=el('div',undefined,'mt2-illness-summary'),backToStep2=button('Volver atrás','mt2-secondary'),follow=button('Seguir','mt2-illness-confirm'),accept=button('Aceptar','mt2-illness-confirm'),editPeriod=button('Volver atrás','mt2-secondary');
        for(const node of Array.from(form.children))if(node!==feedback)period.append(node);
        form.prepend(period);summary.hidden=true;form.append(summary);
        presentation.hidden=true;submit.hidden=true;submit.disabled=true;
        footer.prepend(backToStep2,follow);
        const presentationOptions=el('div',undefined,'mt2-presentation-options');
        presentationOptions.append(accept,manualLabel);presentation.append(presentationOptions);
        editPeriod.hidden=true;
        const presentationActions=el('div',undefined,'mt2-presentation-actions');
        presentationActions.append(editPeriod,submit);presentation.append(presentationActions);

        if(state.from){from.value=state.from;syncDueloEnd();}
        if(state.until&&state.until!==until.value){until.value=state.until;manualUntilOverride=true;until.dispatchEvent(new Event('input',{bubbles:true}));}
        if(state.manualDate)manualDate.value=state.manualDate;

        backToStep2.onclick=()=>{state.from=from.value;state.until=until.value;state.manualDate=manualDate.value;renderStep2();};

        let presentationStep=false,accepted=false,opening=false;
        const hasPresentation=()=>Boolean((manualDate.value&&manualDate.checkValidity())||accepted||presentationDate.dataset.date);
        function validatePeriod(){
          until.setCustomValidity(until.value&&until.value<from.value?'Hasta debe ser igual o posterior a Desde.':'');
          return form.reportValidity();
        }
        follow.onclick=()=>{
          if(!validatePeriod())return;
          state.from=from.value;state.until=until.value;
          presentationStep=true;accepted=false;
          period.hidden=true;summary.hidden=false;presentation.hidden=false;submit.hidden=false;
          backToStep2.hidden=true;follow.hidden=true;editPeriod.hidden=false;
          presentation.insertBefore(feedback,presentationActions);feedback.textContent='';
          summary.replaceChildren(
            el('p',`${institution.name} · Vínculo: ${relationTuple[0]}`,'mt2-muted'),
            el('strong',`${daysCount} ${daysCount===1?'día':'días'} por duelo (con goce de haberes)`),
            el('p',`Desde ${from.value.split('-').reverse().join('/')} al ${until.value.split('-').reverse().join('/')}`)
          );
          progress.textContent='Paso 4 de 4';
          accept.disabled=!presentationDate.dataset.date;
          submit.disabled=!hasPresentation();
          accept.setAttribute('aria-pressed','false');
          (submit.disabled?manualDate:submit).focus();
        };
        accept.onclick=()=>{
          if(!presentationDate.dataset.date)return;
          manualDate.value='';accepted=true;submit.disabled=false;
          accept.setAttribute('aria-pressed','true');
          form.requestSubmit(submit);
        };
        const syncManualDate=()=>{
          accepted=false;accept.setAttribute('aria-pressed','false');
          state.manualDate=manualDate.value;
          submit.disabled=!hasPresentation();
        };
        manualDate.oninput=syncManualDate;manualDate.onchange=syncManualDate;
        editPeriod.onclick=()=>{
          presentationStep=false;form.append(feedback);feedback.textContent='';
          period.hidden=false;summary.hidden=true;presentation.hidden=true;submit.hidden=true;
          backToStep2.hidden=false;follow.hidden=false;editPeriod.hidden=true;
          progress.textContent='Paso 3 de 4';
          from.focus();
        };
        form.onsubmit=async event=>{
          event.preventDefault();
          if(!presentationStep){follow.click();return;}
          if(!manualDate.value&&presentationDate.dataset.date&&manualDate.validity?.badInput)manualDate.value='';
          if(!form.reportValidity()||!hasPresentation()||opening)return;
          if(until.value<from.value){until.setCustomValidity('Hasta debe ser igual o posterior a Desde.');until.reportValidity();return;}
          opening=true;submit.disabled=true;accept.disabled=true;
          feedback.textContent='Preparando Mi trámite paso a paso de Duelo…';
          try{
            await launchTra01WithOL01({
              reason:record.reason,
              ol01Status:'NO_CORRESPONDE',
              requestKind:'first',
              school:institution,
              desde:from.value,
              hasta:until.value,
              dias:String(daysCount),
              relation:relationTuple[0],
              dueloRelationTuple:relationTuple,
              excludeUnconfirmedDuelo,
              allowUnconfirmedDuelo,
              presentacion:manualDate.value||presentationDate.dataset.date||'',
              trigger:returnFocus
            });
          }catch(error){
            feedback.textContent=error.message;
            root.querySelector('[data-adc-start-status]').textContent=error.message;
          }finally{
            opening=false;
            submit.disabled=!hasPresentation();
            accept.disabled=!presentationDate.dataset.date;
          }
        };
        from.focus();
      }
      renderStep1();
    }
    function addIllnessCalendar({form,from,until,institution,submit,presentationDate,presentationHint,idPrefix='adcMT2Illness'}){
      const calendar=window.adcRequestCalendarView;if(!calendar)return;
      const daysLabel=el('label','Días indicados (opcional)'),days=el('input');days.type='number';days.min='1';days.max='366';days.step='1';days.id=`${idPrefix}Days`;daysLabel.htmlFor=days.id;daysLabel.append(days);
      const estimate=el('p',undefined,'mt2-muted');estimate.setAttribute('role','status');
      const useEstimate=button('Usar fecha estimada','mt2-secondary');useEstimate.hidden=true;
      const toggle=button('Ver en Mi Agenda Escolar','mt2-secondary'),panel=el('dialog',undefined,'mt2-agenda-picker');panel.id=`${idPrefix}Calendar`;panel.setAttribute('aria-label','Calendario de Agenda Escolar');toggle.setAttribute('aria-controls',panel.id);toggle.setAttribute('aria-expanded','false');
      const heading=el('div',undefined,'mt2-agenda-heading'),headingText=el('strong','Calendario escolar'),year=el('input');year.type='number';year.min='1900';year.max='2100';year.value=String(typeof adcSchoolYear==='undefined'?2026:adcSchoolYear);year.setAttribute('aria-label','Año del calendario');heading.append(headingText,year);
      const targets=el('div',undefined,'mt2-agenda-targets'),pickFrom=button('Marcar Desde','mt2-secondary'),pickUntil=button('Marcar Hasta','mt2-secondary');targets.append(pickFrom,pickUntil);
      const hint=el('p',undefined,'mt2-muted'),months=el('div',undefined,'mt2-agenda-months'),coverage=el('p',undefined,'mt2-muted'),legend=el('p',undefined,'mt2-agenda-legend'),closeCalendar=button('Cerrar calendario','mt2-secondary');
      hint.setAttribute('role','status');legend.innerHTML='<span class="adc-holiday">Feriado</span> · <span class="adc-closure">Asueto / cierre</span> · <span class="adc-school-event">Evento escolar</span>';
      const actions=el('div',undefined,'mt2-license-actions');
      toggle.insertAdjacentHTML('afterbegin','<svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="4" y="5" width="16" height="16" rx="2"/><path d="M8 3v4m8-4v4M4 10h16"/></svg>');
      form.querySelector('.mt2-license-dates').before(daysLabel,estimate);until.closest('label').after(useEstimate);
      form.append(actions);actions.append(toggle);
      panel.append(heading,targets,hint,months,coverage,legend,closeCalendar);form.append(panel);
      let month=null,target='from',manualUntil=false,lastEstimate='',suggested='';
      function positionCalendar(){
        if(!panel.open)return;
        const anchor=dialog.getBoundingClientRect();panel.style.width=Math.min(560,anchor.width-24,innerWidth-32)+'px';
        panel.style.left=Math.max(16,Math.min(anchor.left+12,innerWidth-panel.offsetWidth-16))+'px';
        const below=until.getBoundingClientRect().bottom+8;
        const top=Math.max(16,Math.min(below,innerHeight-220));
        panel.style.top=top+'px';panel.style.maxHeight=(innerHeight-top-16)+'px';
      }
      function render(){
        const y=Number(year.value);if(!year.checkValidity()||!y)return;
        calendar.render(months,y,month,{from:from.value,until:until.value,selectedDay:target==='from'?from.value:until.value,pickEnd:false,years:Array.from({length:201},(_,i)=>1900+i),institution,scoped:true,schoolLink:false});
        coverage.textContent=calendar.status(y,institution);hint.textContent=target==='from'?'Elegí Desde en el calendario.':'Elegí Hasta en el calendario.';
        pickFrom.setAttribute('aria-pressed',String(target==='from'));pickUntil.setAttribute('aria-pressed',String(target==='until'));pickUntil.disabled=!from.value;
        positionCalendar();
      }
      function updatePresentation(){
        const duty=from.value&&until.value>=from.value?calendar.nextPresentation(until.value,institution):null;
        presentationDate.dataset.date=duty?.date||'';
        const formatted=duty?new Intl.DateTimeFormat('es-AR',{weekday:'long',day:'2-digit',month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(duty.date+'T12:00:00Z')).replace(/ de (\d{4})$/,' del $1'):'';
        presentationDate.textContent=formatted?formatted[0].toUpperCase()+formatted.slice(1):'Pendiente de calcular';
        presentationHint.textContent=duty?'Fecha estimada: Excluyendo s\u00e1bados y domingos, asuetos, d\u00edas no laborables, feriados registrados en el calendario escolar.':'Complet\u00e1 Desde y Hasta y registr\u00e1 los horarios de tus obligaciones en Mi perfil docente.';
      }
      function estimateUntil(){
        suggested=calendar.estimateCorridos(from.value,days.value?Number(days.value):0)||'';
        if(suggested&&(!manualUntil||until.value===lastEstimate)){until.value=suggested;lastEstimate=suggested;manualUntil=false;}
        else if(!suggested&&!manualUntil&&until.value===lastEstimate){until.value='';lastEstimate='';}
        until.min=from.value;until.setCustomValidity('');
        estimate.textContent=suggested?`Hasta estimado: ${suggested.split('-').reverse().join('/')} · ${days.value} día(s) corridos, contando Desde. Podés ajustarlo manualmente.`:'Ingresá los días indicados para estimar Hasta, o elegí ambas fechas manualmente.';
        useEstimate.hidden=!suggested||until.value===suggested;updatePresentation();render();
      }
      from.addEventListener('change',()=>{estimateUntil();render()});until.addEventListener('input',()=>{manualUntil=true;estimateUntil()});days.addEventListener('input',estimateUntil);
      from.addEventListener('focus',()=>{target='from';render()});until.addEventListener('focus',()=>{target='until';render()});
      useEstimate.onclick=()=>{manualUntil=false;estimateUntil()};
      pickFrom.onclick=()=>{target='from';render()};pickUntil.onclick=()=>{target='until';render()};
      toggle.onclick=()=>{month=null;if(from.value)year.value=from.value.slice(0,4);render();if(!panel.open)panel.showModal();window.addEventListener('resize',positionCalendar);toggle.setAttribute('aria-expanded','true');positionCalendar();months.querySelector('button')?.focus()};
      panel.addEventListener('close',()=>{window.removeEventListener('resize',positionCalendar);toggle.setAttribute('aria-expanded','false')});
      panel.addEventListener('keydown',event=>{if(event.key==='Enter'&&event.target===year){event.preventDefault();year.blur();month=null;render();months.querySelector('button')?.focus()}});
      closeCalendar.onclick=()=>{panel.close();toggle.setAttribute('aria-expanded','false');toggle.focus()};
      panel.addEventListener('cancel',event=>{event.preventDefault();event.stopPropagation();closeCalendar.click()});
      panel.addEventListener('click',event=>{if(event.target!==panel)return;event.stopPropagation();const rect=panel.getBoundingClientRect();if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)closeCalendar.click()});
      year.onchange=()=>{month=null;render()};
      months.onclick=event=>{
        const control=event.target.closest('button');if(!control)return;
        const action=control.dataset.monthAction,iso=control.dataset.date;
        if(action!==undefined){
          if(action==='back')month=null;
          else if(action==='prev'||action==='next'){const value=new Date(Date.UTC(Number(year.value),month+(action==='next'?1:-1),1));year.value=String(value.getUTCFullYear());month=value.getUTCMonth()}
          else month=Number(action);
          render();months.querySelector('.adc-month-nav strong,button')?.focus();return;
        }
        if(!iso)return;
        if(target==='until'&&iso<from.value){hint.textContent='Hasta debe ser igual o posterior a Desde.';return;}
        if(target==='from'){from.value=iso;if(until.value&&until.value<iso){until.value='';manualUntil=false;}estimateUntil();target='until';}
        else{until.value=iso;manualUntil=true;estimateUntil();}
        render();months.querySelector(`[data-date="${iso}"]`)?.focus();
      };
      estimateUntil();
    }
    function closeAssistant(){if(dialog.open)dialog.close();(returnFocus?.isConnected?returnFocus:input).focus({preventScroll:true});}
    close.onclick=closeAssistant;dialog.addEventListener('cancel',event=>{event.preventDefault();closeAssistant()});
    dialog.addEventListener('click',event=>{const box=dialog.getBoundingClientRect();if(event.target===dialog&&(event.clientX<box.left||event.clientX>box.right||event.clientY<box.top||event.clientY>box.bottom))closeAssistant()});
  },{once:true});
})();
