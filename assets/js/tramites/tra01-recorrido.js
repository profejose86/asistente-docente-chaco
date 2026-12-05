// TRA-01 · Etapa 4 (Segunda ejecución): box visual «Mi trámite paso a paso», barra de progreso verde
// estilo Vista, casillero de realizado a la derecha, navegación a formularios ADC y visor simple de referencia.
(() => {
  const svg = paths => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
  const ICONS = Object.freeze({
    clipboard: svg('<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="m9 14 2 2 4-4"/>'),
    fileText: svg('<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6M8 13h8M8 17h5"/>'),
    fileCheck: svg('<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6M9 15l2 2 4-4"/>'),
    building: svg('<path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z"/><path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2M10 6h4M10 10h4M10 14h4M10 18h4"/>'),
    check: svg('<path d="M20 6 9 17l-5-5"/>')
  });

  function genericRefSvg({ badge, heading, lines, stamp }) {
    const lineMarkup = lines.map((text, index) => {
      const y = 215 + index * 58;
      return `<rect x="76" y="${y - 24}" width="448" height="42" rx="6" fill="#f5f8fc" stroke="#cfd9e6"/>
        <text x="92" y="${y + 2}" font-family="system-ui,Segoe UI,sans-serif" font-size="16" font-weight="600" fill="#223652">${text}</text>`;
    }).join('');
    const markup = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 760" width="600" height="760">
      <rect width="600" height="760" rx="18" fill="#ffffff" stroke="#b9c8db" stroke-width="3"/>
      <rect x="34" y="34" width="532" height="692" rx="12" fill="none" stroke="#dce5f0" stroke-width="2" stroke-dasharray="6 6"/>
      <rect x="64" y="64" width="472" height="38" rx="19" fill="#fff3e6" stroke="#d66824"/>
      <text x="300" y="89" text-anchor="middle" font-family="system-ui,Segoe UI,sans-serif" font-size="15" font-weight="700" fill="#9c430d">${badge}</text>
      <text x="300" y="144" text-anchor="middle" font-family="system-ui,Segoe UI,sans-serif" font-size="24" font-weight="800" fill="#144d9c">${heading}</text>
      <line x1="76" y1="168" x2="524" y2="168" stroke="#144d9c" stroke-width="3"/>
      ${lineMarkup}
      <rect x="76" y="556" width="220" height="122" rx="10" fill="#f9fbfe" stroke="#b8c7d9" stroke-dasharray="5 4"/>
      <text x="186" y="622" text-anchor="middle" font-family="system-ui,Segoe UI,sans-serif" font-size="15" font-weight="600" fill="#566579">${stamp}</text>
      <line x1="336" y1="646" x2="516" y2="646" stroke="#475c78" stroke-width="2"/>
      <text x="426" y="670" text-anchor="middle" font-family="system-ui,Segoe UI,sans-serif" font-size="14" fill="#566579">Firma / Sello interviniente</text>
      <text x="300" y="712" text-anchor="middle" font-family="system-ui,Segoe UI,sans-serif" font-size="13" fill="#566579">Imagen genérica de referencia visual · No válida como documento oficial</text>
    </svg>`;
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`;
  }

  function initialSampleSteps() {
    return [
      { id: 'sample-dl01', kind: 'form', formId: 'dl01', label: 'DL-01 · Solicitud de licencia', note: 'Ejemplo de formulario ADC', done: true },
      { id: 'sample-dj01', kind: 'form', formId: 'dj01', label: 'DJ-01 · Declaración jurada de cargos', note: 'Ejemplo de formulario ADC', done: false },
      {
        id: 'sample-doc',
        kind: 'external-doc',
        label: 'Certificado o constancia pertinente',
        note: 'Ejemplo de documentación externa',
        refTitle: 'Certificado o constancia externa · Imagen de referencia',
        refCaption: 'Modelo genérico ilustrativo de referencia visual. Verificá siempre los requisitos reales con tu institución.',
        refImage: genericRefSvg({
          badge: 'MODELO GENÉRICO DE REFERENCIA',
          heading: 'Certificado / Constancia Externa',
          lines: [
            '1. Datos identificatorios del agente',
            '2. Fecha de emisión y organismo / profesional',
            '3. Período o días indicados (según corresponda)',
            '4. Lugar, firma y sello aclaratorio',
            '5. Adjuntar original / copia según trámite'
          ],
          stamp: 'Espacio de sello / matrícula'
        }),
        done: true
      },
      {
        id: 'sample-rec',
        kind: 'external-step',
        label: 'Solicitud ante Reconocimiento Médico',
        note: 'Ejemplo de gestión externa',
        refTitle: 'Comprobante de Reconocimiento Médico · Imagen de referencia',
        refCaption: 'Imagen genérica ilustrativo de referencia visual. ADC no gestiona ni verifica turnos oficiales.',
        refImage: genericRefSvg({
          badge: 'MODELO GENÉRICO DE REFERENCIA',
          heading: 'Gestión Externa · Reconocimiento Médico',
          lines: [
            '1. Código o constancia de solicitud / turno',
            '2. Fecha y horario asignados',
            '3. Modalidad de atención / sede indicada',
            '4. Documentación solicitada para presentar',
            '5. Resguardo del comprobante para el docente'
          ],
          stamp: 'Constancia / Código externo'
        }),
        done: false
      },
      {
        id: 'sample-inst',
        kind: 'external-step',
        label: 'Presentación en la institución',
        note: 'Ejemplo de gestión externa',
        refTitle: 'Presentación en la institución · Imagen de referencia',
        refCaption: 'Imagen genérica ilustrativa de referencia visual para recordar el acuse de recibo institucional.',
        refImage: genericRefSvg({
          badge: 'MODELO GENÉRICO DE REFERENCIA',
          heading: 'Constancia de Entrega Institucional',
          lines: [
            '1. Establecimiento / Mesa de entradas',
            '2. Formularios ADC y documentación adjunta',
            '3. Fecha y hora de recepción en escuela',
            '4. Firma de autoridad / receptor interviniente',
            '5. Copia recibida para archivo personal docente'
          ],
          stamp: 'Sello de entrada institucional'
        }),
        done: false
      }
    ];
  }

  function iconForKind(kind) {
    if (kind === 'form') return ICONS.fileText;
    if (kind === 'external-doc') return ICONS.fileCheck;
    return ICONS.building;
  }

  function openSimpleViewer(step, returnFocus) {
    let dialog = document.getElementById('adcTra01RefDialog');
    if (!dialog) {
      dialog = document.createElement('dialog');
      dialog.id = 'adcTra01RefDialog';
      dialog.className = 'mt2-tra01-ref-dialog';
      dialog.setAttribute('aria-labelledby', 'adcTra01RefTitle');
      dialog.innerHTML = `
        <div class="mt2-tra01-ref-head">
          <div class="mt2-tra01-ref-heading">
            <h3 id="adcTra01RefTitle"></h3>
            <p class="mt2-tra01-ref-caption" data-tra01-ref-caption></p>
          </div>
          <button type="button" class="mt2-dialog-close" data-tra01-ref-close aria-label="Cerrar visor de referencia">×</button>
        </div>
        <div class="mt2-tra01-ref-stage" data-tra01-ref-stage></div>
        <div class="mt2-tra01-ref-foot">
          <button type="button" class="mt2-open" data-tra01-ref-close>Cerrar</button>
        </div>`;
      dialog.addEventListener('click', event => {
        if (event.target.closest('[data-tra01-ref-close]')) {
          dialog.close();
          return;
        }
        if (event.target === dialog) {
          const box = dialog.getBoundingClientRect();
          if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) {
            dialog.close();
          }
        }
      });
      dialog.addEventListener('close', () => {
        dialog._returnFocus?.focus?.({ preventScroll: true });
      });
      document.body.append(dialog);
    }

    dialog._returnFocus = returnFocus;
    dialog.querySelector('#adcTra01RefTitle').textContent = step.refTitle || step.label;
    dialog.querySelector('[data-tra01-ref-caption]').textContent = step.refCaption || 'Vista genérica completa de referencia.';
    const stage = dialog.querySelector('[data-tra01-ref-stage]');
    stage.replaceChildren();

    if (step.refPdf) {
      const frame = document.createElement('iframe');
      frame.className = 'mt2-tra01-ref-pdf';
      frame.title = step.refTitle || step.label;
      frame.src = `${step.refPdf}#view=Fit`;
      stage.append(frame);
    } else if (step.refImage) {
      const img = document.createElement('img');
      img.className = 'mt2-tra01-ref-img';
      img.src = step.refImage;
      img.alt = step.refTitle || step.label;
      stage.append(img);
    }

    if (!dialog.open) dialog.showModal();
    dialog.querySelector('[data-tra01-ref-close]')?.focus({ preventScroll: true });
  }

  let sharedSteps = null;
  let lastContext = { title: 'Enfermedad o lesión común · DL-01', institutionName: '', period: '' };
  let activeFormId = null;
  let openingFromTra01 = false;
  const mountedPanels = new Set();

  function getSharedSteps() {
    if (!sharedSteps) sharedSteps = initialSampleSteps();
    return sharedSteps;
  }

  function renderPanel(panel) {
    if (!panel || typeof panel._tra01Render !== 'function') return;
    panel._tra01Render();
  }

  function syncAllPanels() {
    for (const panel of [...mountedPanels]) {
      if (!panel.isConnected) {
        mountedPanels.delete(panel);
        continue;
      }
      renderPanel(panel);
    }
  }

  function openStepTarget(step, trigger) {
    if (step.formId) {
      if (step.formId === 'dl01') {
        const ws = document.getElementById('adcMT2DL01Workspace');
        if (ws && !ws.hidden && !ws.closest('[hidden], .hide')) {
          ws.scrollIntoView({ behavior: 'smooth', block: 'start' });
          ws.querySelector('h2')?.focus({ preventScroll: true });
          return;
        }
        if (window.adcMT2Documents?.getIllnessDraft?.()) {
          window.adcMT2Documents.openPendingIllness?.();
          return;
        }
      }
      openingFromTra01 = true;
      activeFormId = step.formId;
      try {
        if (window.adcMT2Documents?.open?.(step.formId, { trigger, fromTra01: true })) {
          if (step.formId === 'dj01' && typeof window.djRender === 'function') window.djRender();
          return;
        }
        activeFormId = null;
      } finally {
        openingFromTra01 = false;
      }
    }
    if (step.refImage || step.refPdf) {
      openSimpleViewer(step, trigger);
    }
  }

  function ensure({ region = null, recentPanel = null, container = null, context = null, titleId = 'adcTra01Title', workflow = null } = {}) {
    const host = container || region;
    if (!host) return null;
    if (!container && !recentPanel) return null;

    if (!workflow && context && (context.title || context.institutionName || context.period)) {
      lastContext = {
        title: context.title || lastContext.title || 'Enfermedad o lesión común · DL-01',
        institutionName: context.institutionName ?? lastContext.institutionName ?? '',
        period: context.period ?? lastContext.period ?? ''
      };
    }

    const scopedSteps = () => workflow ? workflow.steps() : getSharedSteps();
    const steps = scopedSteps();
    let panel = host.querySelector(':scope > [data-tra01-panel]') || host.querySelector('[data-tra01-panel]');

    if (!panel) {
      panel = document.createElement('aside');
      panel.className = 'mt2-dl01-sidebar mt2-tra01-panel';
      panel.dataset.tra01Panel = '';
      panel.setAttribute('aria-labelledby', titleId);
      panel._tra01Steps = steps;
      panel.innerHTML = `
        <div class="mt2-tra01-head">
          <span class="mt2-tra01-title-icon">${ICONS.clipboard}</span>
          <h3 id="${titleId}">Mi trámite paso a paso</h3>
        </div>
        <p class="mt2-tra01-subtitle" data-tra01-subtitle hidden><em></em></p>
        <p class="mt2-tra01-management" data-tra01-management></p>
        <p class="mt2-tra01-sample-note" data-tra01-sample-note>Datos de prueba visuales (TRA-01): estructura inicial de referencia, no verifican requisitos oficiales.</p>
        <div class="mt2-tra01-status-row">
          <span class="mt2-tra01-state" data-tra01-state></span>
          <span class="mt2-tra01-percent" data-tra01-percent></span>
        </div>
        <div class="mt2-tra01-progress" role="progressbar" aria-label="Avance de preparación del trámite" aria-valuemin="0" aria-valuemax="${steps.length}" aria-valuenow="0" aria-valuetext="">
          <div class="mt2-tra01-progress-fill" data-tra01-fill>
            <span class="mt2-tra01-progress-sheen" aria-hidden="true"></span>
          </div>
        </div>
        <p class="mt2-tra01-count" data-tra01-count role="status" aria-live="polite"></p>
        <ul class="mt2-tra01-list" data-tra01-list></ul>`;

      panel.addEventListener('click', event => {
        const toggle = event.target.closest('[data-tra01-step-toggle]');
        if (toggle) {
          const step = scopedSteps().find(item => item.id === toggle.dataset.tra01StepToggle);
          if (!step) return;
          if(workflow)workflow.toggle(step);else step.done = !step.done;
          syncAllPanels();
          panel.querySelector(`[data-tra01-step-toggle="${step.id}"]`)?.focus({ preventScroll: true });
          return;
        }
        const openBtn = event.target.closest('[data-tra01-step-open]');
        if (openBtn) {
          const step = scopedSteps().find(item => item.id === openBtn.dataset.tra01StepOpen);
          if (step) {if(workflow)workflow.open(step,openBtn);else openStepTarget(step, openBtn);}
        }
      });
    }

    mountedPanels.add(panel);
    panel._tra01Steps = steps;
    if(workflow){
      panel.querySelector('[data-tra01-sample-note]').textContent=workflow.notice;
      const headTitle=panel.querySelector('.mt2-tra01-head h3');
      if(headTitle&&workflow.heading)headTitle.textContent=workflow.heading;
      const sub=panel.querySelector('[data-tra01-subtitle]');
      if(sub){if(workflow.subtitle){sub.hidden=false;sub.querySelector('em').textContent=workflow.subtitle;}else sub.hidden=true;}
    }

    if (container) {
      if (panel.parentElement !== container) container.append(panel);
    } else if (recentPanel.nextElementSibling !== panel || panel.parentElement !== region) {
      recentPanel.after(panel);
    }

    const managementEl = panel.querySelector('[data-tra01-management]');
    const stateEl = panel.querySelector('[data-tra01-state]');
    const percentEl = panel.querySelector('[data-tra01-percent]');
    const progressEl = panel.querySelector('.mt2-tra01-progress');
    const fillEl = panel.querySelector('[data-tra01-fill]');
    const countEl = panel.querySelector('[data-tra01-count]');
    const listEl = panel.querySelector('[data-tra01-list]');

    function render() {
      const panelContext=workflow?context:lastContext;
      const managementParts = [
        panelContext.title || 'Enfermedad o lesión común · DL-01',
        panelContext.institutionName || '',
        panelContext.period || ''
      ].filter(Boolean);
      managementEl.textContent = managementParts.join(' · ');

      const currentSteps = scopedSteps();
      const applicable = workflow?.applicableSteps ? workflow.applicableSteps(currentSteps) : currentSteps.filter(item => item.state !== 'No corresponde');
      const total = applicable.length;
      const completed = applicable.filter(item => item.done).length;
      const percent = total ? Math.round((completed / total) * 100) : 0;
      const isComplete = total > 0 && completed === total;

      let stateLabel = 'Preparación pendiente';
      let tone = 'attention';
      if (isComplete) {
        stateLabel = 'Pasos de prueba completados';
        tone = 'complete';
      } else if (completed > 0) {
        stateLabel = 'En preparación (requiere atención)';
        tone = 'attention';
      }
      if(workflow){
        stateLabel=workflow.status();
        if(workflow.tone)tone=workflow.tone(completed,total,currentSteps);
      }

      const legend = workflow?.countLabel ? workflow.countLabel(completed, total, currentSteps) : `${completed} de ${total} pasos completados`;
      stateEl.textContent = stateLabel;
      stateEl.dataset.tra01Tone = tone;
      percentEl.textContent = `${percent} %`;
      countEl.textContent = legend;

      progressEl.setAttribute('aria-valuemax', String(total));
      progressEl.setAttribute('aria-valuenow', String(completed));
      progressEl.setAttribute('aria-valuetext', `${legend} (${percent} %)`);
      progressEl.classList.toggle('is-complete', isComplete);
      fillEl.style.width = `${percent}%`;
      fillEl.classList.toggle('is-complete', isComplete);

      const activeStepId = typeof workflow?.activeId === 'function' ? workflow.activeId() : workflow?.activeId;
      listEl.replaceChildren();
      for (const item of currentSteps) {
        const li = document.createElement('li');
        li.className = 'mt2-tra01-step';
        li.dataset.tra01StepId = item.id;
        li.dataset.tra01Done = String(item.done);
        if (item.state) li.dataset.tra01State = item.state;
        if (activeStepId && item.id === activeStepId) li.dataset.tra01Active = 'true';

        const rowBtn = document.createElement('button');
        rowBtn.type = 'button';
        rowBtn.className = 'mt2-tra01-row-btn';
        rowBtn.dataset.tra01StepOpen = item.id;
        if (activeStepId && item.id === activeStepId) rowBtn.setAttribute('aria-current', 'step');
        const actionHint = item.actionHint || (workflow?'Revisar paso':item.formId ? 'Abrir formulario' : 'Ver referencia');
        rowBtn.setAttribute('aria-label', `${item.label}. ${actionHint}`);
        rowBtn.innerHTML = `
          <span class="mt2-tra01-kind-icon">${iconForKind(item.kind)}</span>
          <span class="mt2-tra01-step-copy">
            <strong></strong>
            ${item.state ? '<span class="mt2-tra01-state-pill"></span>' : ''}
            <small></small>
          </span>`;
        rowBtn.querySelector('strong').textContent = item.label;
        const pill = rowBtn.querySelector('.mt2-tra01-state-pill');
        if (pill) { pill.textContent = item.state; pill.dataset.tra01Pill = item.state; }
        rowBtn.querySelector('small').textContent = item.note ? `${item.note} · ${actionHint}` : actionHint;

        const checkBtn = document.createElement('button');
        checkBtn.type = 'button';
        checkBtn.className = 'mt2-tra01-check-btn';
        checkBtn.dataset.tra01StepToggle = item.id;
        checkBtn.disabled = Boolean(item.checkDisabled);
        checkBtn.setAttribute('role', 'checkbox');
        checkBtn.setAttribute('aria-checked', String(item.done));
        checkBtn.setAttribute('aria-label', `${item.done ? 'Preparado' : 'Marcar como preparado'}: ${item.label}`);
        checkBtn.title = item.done ? 'Marcar como pendiente' : 'Marcar como preparado';
        checkBtn.innerHTML = `<span class="mt2-tra01-check" aria-hidden="true">${item.done ? ICONS.check : ''}</span>`;

        li.append(rowBtn, checkBtn);
        listEl.append(li);
      }
    }

    panel._tra01Render = render;
    render();
    return panel;
  }

  let navHookBound = false;
  function bindNavigationReset() {
    if (navHookBound || !window.adcNavigation?.onNavigate) return;
    navHookBound = true;
    window.adcNavigation.onNavigate(next => {
      if (openingFromTra01) return;
      if (activeFormId) {
        activeFormId = null;
        if (next === 'dj' && typeof window.djRender === 'function') window.djRender();
      }
    });
  }
  bindNavigationReset();
  document.addEventListener('DOMContentLoaded', bindNavigationReset, { once: true });

  window.adcTra01Panel = Object.freeze({
    ensure,
    openSimpleViewer,
    isActiveForForm: formId => activeFormId === formId,
    setActiveForm: formId => { activeFormId = formId || null; },
    getContext: () => ({ ...lastContext })
  });
})();
