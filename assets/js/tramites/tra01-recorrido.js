// TRA-01 · Integración con OL-01 (Fase 2): recorridos verificados por motivo, estados reales
// para formularios ADC y documentación externa, persistencia local por gestión y panel lateral.
(() => {
  const STORAGE_KEY = 'adc_tra01_gestiones_v1'; // adcUserStorage: sólo local; nunca syncable.
  const svg = paths => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
  const ICONS = Object.freeze({
    clipboard: svg('<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="m9 14 2 2 4-4"/>'),
    fileText: svg('<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6M8 13h8M8 17h5"/>'),
    fileCheck: svg('<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6M9 15l2 2 4-4"/>'),
    building: svg('<path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z"/><path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2M10 6h4M10 10h4M10 14h4M10 18h4"/>'),
    check: svg('<path d="M20 6 9 17l-5-5"/>'),
    // Íconos aprobados de ACC1 (reutilizados sin modificar ACC1)
    accPreview: '<svg class="acc1-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>',
    accDownload: '<svg class="acc1-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/></svg>',
    accPrint: '<svg class="acc1-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 8V3h12v5M6 17H3V8h18v9h-3M6 14h12v7H6Z"/><path d="M17 11h1"/></svg>',
    accNext: '<svg class="acc1-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6"/></svg>'
  });

  const FORM_STATES = Object.freeze(['Pendiente', 'En preparación', 'Preparado', 'Descarga iniciada', 'Impresión solicitada']);
  const EXTERNAL_STATES = Object.freeze(['Pendiente', 'Confirmado por el docente', 'No corresponde']);

  function buildBlueprintSteps(reason, requestKind = 'first') {
    if (reason === 'Exámenes') {
      return [
        {
          id: 'ol01',
          kind: 'form',
          formId: 'ol01',
          code: 'OL-01',
          label: 'OL-01 · Solicitud de licencia',
          source: 'Ley 647-E · Arts. 318-F (Tit.) / 333-B (Int.)',
          note: 'Aplica a cargos Titulares e Interinos; precarga desde esta gestión y tu Perfil Docente',
          state: 'Pendiente',
          done: false
        },
        {
          id: 'dl01',
          kind: 'form',
          formId: 'dl01',
          code: 'DL-01',
          label: 'DL-01 · Disposición de Licencia',
          source: 'Ley 647-E · Arts. 318-F (Tit.) / 333-B (Int.)',
          note: 'Disposición oficial del establecimiento para licencia por exámenes',
          state: 'Pendiente',
          done: false
        },
        {
          id: 'constancia-examen',
          kind: 'external-doc',
          code: '',
          label: 'Constancia oficial de examen rendido',
          source: 'Ley 647-E · Arts. 318-F / 333-B',
          note: 'Documentación externa emitida por la mesa evaluadora; se presenta ante la institución',
          refTitle: 'Constancia oficial de examen rendido · Documentación externa',
          refCaption: 'Documento emitido por la institución educativa o tribunal examinador. ADC no lo genera ni valida su presentación.',
          refText: 'Solicitá la constancia oficial de examen rendido (con fecha, materia/carrera y firma de autoridad) para presentarla junto a la solicitud en tu establecimiento.',
          state: 'Pendiente',
          done: false
        }
      ];
    }

    if (reason === 'Enfermedad de un miembro del grupo familiar') {
      const isExt = requestKind === 'extension';
      return [
        {
          id: 'ol01',
          kind: 'form',
          formId: 'ol01',
          code: 'OL-01',
          label: 'OL-01 · Solicitud de licencia',
          source: 'Ley 647-E · Arts. 312-E / 332-E / 341-E (uso condicional)',
          note: isExt
            ? 'Prórroga familiar (bloque familiar impreso en OL-01; confirmar aplicación con la escuela)'
            : 'Incluye bloque oficial impreso para atención de familiar enfermo',
          state: 'Pendiente',
          done: false
        },
        {
          id: 'certificado-familiar',
          kind: 'external-doc',
          code: '',
          label: 'Certificado médico del familiar',
          source: 'Ley 647-E · Arts. 312-E / 332-E / 341-E',
          note: 'Documentación médica externa que acredita la necesidad de atención del familiar',
          refTitle: 'Certificado médico del familiar · Imagen de referencia',
          refCaption: 'Modelo genérico ilustrativo de referencia visual. Verificá siempre los requisitos reales con tu institución.',
          refImage: 'assets/img/ADC_certificado_medico_muestra.jpg',
          state: 'Pendiente',
          done: false
        },
        {
          id: 'vinculo-familiar',
          kind: 'external-doc',
          code: '',
          label: 'Acreditación de vínculo y grupo familiar',
          source: 'Ley 647-E · Art. 312-E · Declaración familiar en OL-01',
          note: 'Documentación respaldatoria del vínculo (si tu establecimiento la solicita; no cuenta como obligación confirmada)',
          normativePending: true,
          refTitle: 'Acreditación de vínculo familiar · Documentación externa',
          refCaption: 'Documentación externa declarada por el docente; no se adjunta ni almacena en ADC.',
          refText: 'Verificá con tu establecimiento si además del bloque familiar del OL-01 requiere copia de acta o constancia que acredite el parentesco o convivencia.',
          state: 'Pendiente',
          done: false
        },
        {
          id: 'gestion-sie',
          kind: 'external-step',
          code: '',
          label: 'Gestión institucional / Reconocimientos Médicos (SIE)',
          source: 'Instructivo Docente Reconocimientos Médicos (SIE)',
          note: 'Confirmá con tu institución el circuito de intervención médica correspondiente',
          refTitle: 'Dictamen realizado por SIE · Ejemplo anonimizado',
          refCaption: 'Ejemplo ilustrativo anonimizado. No corresponde al dictamen de esta gestión.',
          refPdf: 'assets/formularios/SR-01-Ejemplo-ADC-Anonimizado.pdf',
          state: 'Pendiente',
          done: false
        }
      ];
    }

    if (reason === 'Prórroga de licencia por razones de salud') {
      return [
        {
          id: 'ol01',
          kind: 'form',
          formId: 'ol01',
          code: 'OL-01',
          label: 'OL-01 · Solicitud de licencia',
          source: 'Ley 647-E · Art. 347 · Ref. Res. 3919/2020 (vigencia a verificar)',
          note: requestKind === 'extension'
            ? 'Prórroga excepcional por razones de salud; confirmar vigencia normativa y circuito SGT/SIE'
            : 'Solicitud excepcional por razones de salud; confirmar vigencia normativa y circuito SGT/SIE',
          state: 'Pendiente',
          done: false
        },
        {
          id: 'historia-clinica',
          kind: 'external-doc',
          code: '',
          label: 'Historia clínica y certificados médicos actualizados',
          source: 'Ley 647-E · Art. 347 · Ref. Res. 3919/2020 (a verificar)',
          note: 'Documentación médica externa; ADC no solicita ni almacena información clínica sensible',
          refTitle: 'Certificado médico · Imagen de referencia',
          refCaption: 'Modelo genérico ilustrativo de referencia visual. Presentá la documentación médica únicamente por los canales oficiales.',
          refImage: 'assets/img/ADC_certificado_medico_muestra.jpg',
          state: 'Pendiente',
          done: false
        },
        {
          id: 'dictamen-junta',
          kind: 'external-step',
          code: '',
          label: 'Dictamen de Junta Médica / Reconocimientos Médicos (SIE)',
          source: 'Ley 647-E · Art. 347 · Circuito SIE / SGT',
          note: 'Gestión institucional y evaluación médica oficial; la preparación documental no equivale a licencia otorgada',
          refTitle: 'Dictamen realizado por SIE · Ejemplo anonimizado',
          refCaption: 'Ejemplo ilustrativo anonimizado. No corresponde al dictamen de esta gestión.',
          refPdf: 'assets/formularios/SR-01-Ejemplo-ADC-Anonimizado.pdf',
          state: 'Pendiente',
          done: false
        }
      ];
    }

    // Recorrido verificado por defecto: Enfermedad o lesión común (CONFIRMADO)
    return [
      {
        id: 'dl01',
        kind: 'form',
        formId: 'dl01',
        code: 'DL-01',
        label: 'DL-01 · Disposición de Licencia',
        source: 'Ley 647-E · Arts. 312-A / 332-A / 341-A',
        note: 'Formulario oficial del recorrido con datos de tu Perfil Docente',
        state: 'Pendiente',
        done: false
      },
      {
        id: 'ol01',
        kind: 'form',
        formId: 'ol01',
        code: 'OL-01',
        label: 'OL-01 · Solicitud de licencia',
        source: 'Catálogo oficial MECCyT · Encuadre confirmado en ADC',
        note: 'Precarga datos desde esta gestión y tu Perfil Docente sin duplicar borradores',
        state: 'Pendiente',
        done: false
      },
      {
        id: 'dj01',
        kind: 'form',
        formId: 'dj01',
        code: 'DJ-01',
        label: 'DJ-01 · Declaración jurada de cargos',
        source: 'Catálogo oficial MECCyT',
        note: 'Recupera cargos y horarios desde tu Perfil Docente',
        state: 'Pendiente',
        done: false
      },
      {
        id: 'certificado',
        kind: 'external-doc',
        code: '',
        label: 'Certificado médico',
        source: 'Instructivo Docente Reconocimientos Médicos (pág. 8)',
        note: 'Documentación externa emitida por profesional médico; se presenta por canal oficial',
        refTitle: 'Certificado médico · Imagen de referencia',
        refCaption: 'Modelo genérico ilustrativo de referencia visual. Verificá siempre los requisitos reales con tu institución.',
        refImage: 'assets/img/ADC_certificado_medico_muestra.jpg',
        state: 'Pendiente',
        done: false
      },
      {
        id: 'dictamen-sie',
        kind: 'external-step',
        code: '',
        label: 'Dictamen realizado por SIE',
        source: 'Instructivo Docente Reconocimientos Médicos (págs. 4–7)',
        note: 'Este documento está disponible en el SIE una vez que el Médico audita tu gestión',
        refTitle: 'Dictamen realizado por SIE · Ejemplo anonimizado',
        refCaption: 'Ejemplo ilustrativo anonimizado. No corresponde al dictamen de esta gestión.',
        refPdf: 'assets/formularios/SR-01-Ejemplo-ADC-Anonimizado.pdf',
        state: 'Pendiente',
        done: false
      }
    ];
  }

  function dedupeSteps(steps) {
    const out = [];
    const seenIds = new Set();
    const seenForms = new Set();
    for (const raw of Array.isArray(steps) ? steps : []) {
      if (!raw || !raw.id || seenIds.has(raw.id)) continue;
      if (raw.formId && seenForms.has(raw.formId)) continue;
      seenIds.add(raw.id);
      if (raw.formId) seenForms.add(raw.formId);
      out.push({ ...raw });
    }
    return out;
  }

  function normalizeStepState(step) {
    if (!step) return step;
    if (step.kind === 'form') {
      if (!FORM_STATES.includes(step.state)) step.state = step.done ? 'Preparado' : 'Pendiente';
      step.done = step.state === 'Preparado';
      if (step.outputState && !['Descarga iniciada', 'Impresión solicitada'].includes(step.outputState)) step.outputState = '';
    } else {
      if (step.state === 'No corresponde' && !step.allowNotApplicable) step.state = 'Pendiente';
      if (!EXTERNAL_STATES.includes(step.state)) step.state = step.done ? 'Confirmado por el docente' : 'Pendiente';
      step.done = step.state === 'Confirmado por el docente';
    }
    return step;
  }

  function countableSteps(steps) {
    return (Array.isArray(steps) ? steps : []).filter(item => item.state !== 'No corresponde' && !item.normativePending);
  }

  function nextPendingFormStep(steps, currentFormId = 'ol01') {
    const list = Array.isArray(steps) ? steps : [];
    const currentIndex = list.findIndex(item => item.formId === currentFormId);
    const ordered = currentIndex >= 0 ? [...list.slice(currentIndex + 1), ...list.slice(0, currentIndex)] : list;
    return ordered.find(item => item.kind === 'form' && item.formId && item.formId !== currentFormId && !item.done && item.state !== 'No corresponde') || null;
  }

  function readStore() {
    const store = window.adcUserStorage || localStorage;
    try {
      const parsed = JSON.parse(store.getItem(STORAGE_KEY) || 'null');
      if (parsed && parsed.version === 1 && parsed.items && typeof parsed.items === 'object') return parsed;
    } catch {}
    return { version: 1, activeId: null, items: {} };
  }

  function writeStore(db) {
    const store = window.adcUserStorage || localStorage;
    try {
      store.setItem(STORAGE_KEY, JSON.stringify(db));
      return true;
    } catch {
      return false;
    }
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
    } else {
      const info = document.createElement('div');
      info.className = 'mt2-tra01-ref-info';
      const p = document.createElement('p');
      p.textContent = step.refText || step.note || 'Documentación o gestión externa al formulario.';
      info.append(p);
      if (step.source) {
        const src = document.createElement('p');
        src.className = 'mt2-muted';
        src.textContent = `Fuente de referencia: ${step.source}`;
        info.append(src);
      }
      stage.append(info);
    }

    if (!dialog.open) dialog.showModal();
    dialog.querySelector('[data-tra01-ref-close]')?.focus({ preventScroll: true });
  }

  let sharedSteps = null;
  let activeManagement = null;
  let lastContext = { title: 'Enfermedad o lesión común · DL-01', reason: 'Enfermedad o lesión común', institutionName: '', period: '', ol01Status: 'CONFIRMADO' };
  let activeFormId = null;
  let openingFromTra01 = false;
  const mountedPanels = new Set();

  function institutionAdapter() {
    return [...mountedPanels].find(panel => panel.isConnected && !panel.closest('[hidden], .hide') && panel._tra01Institution)?._tra01Institution;
  }

  function persistActiveManagement() {
    if (!activeManagement?.id) return;
    const steps = getSharedSteps().map(item => normalizeStepState({ ...item }));
    const applicable = countableSteps(steps);
    const doneCount = applicable.filter(item => item.done).length;
    const anyActive = steps.some(item => item.state !== 'Pendiente');
    activeManagement.steps = steps;
    activeManagement.preparationState = applicable.length && doneCount === applicable.length
      ? 'Documentación preparada'
      : anyActive ? 'En preparación' : 'Pendiente';
    activeManagement.resolutionState = activeManagement.resolutionState || 'Solicitud pendiente';
    activeManagement.updatedAt = new Date().toISOString();
    const db = readStore();
    db.activeId = activeManagement.id;
    db.items[activeManagement.id] = {
      id: activeManagement.id,
      reason: activeManagement.reason,
      ol01Status: activeManagement.ol01Status || 'CONFIRMADO',
      requestKind: activeManagement.requestKind || 'first',
      originManagementId: activeManagement.originManagementId || null,
      institutionId: activeManagement.institutionId || '',
      institutionName: activeManagement.institutionName || '',
      period: activeManagement.period || '',
      revistasByPost: Array.isArray(activeManagement.revistasByPost) ? activeManagement.revistasByPost : [],
      dl01: activeManagement.dl01 || {},
      posts: activeManagement.posts || {},
      draftKeys: activeManagement.draftKeys || { ol01: `tra01:${activeManagement.id}` },
      steps,
      preparationState: activeManagement.preparationState,
      resolutionState: activeManagement.resolutionState,
      updatedAt: activeManagement.updatedAt
    };
    writeStore(db);
  }

  function startManagement(config = {}) {
    const reason = config.reason || 'Enfermedad o lesión común';
    const requestKind = config.requestKind || config.kind || 'first';
    const id = String(config.id || `tra01:${reason}:${config.institutionId || 'general'}:${requestKind}`);
    const db = readStore();
    const existing = db.items[id] || null;
    const blueprint = dedupeSteps(buildBlueprintSteps(reason, requestKind));

    // Recuperar estados previos si la gestión ya existía, sin duplicar pasos ni formularios.
    const mergedSteps = dedupeSteps(blueprint.map(step => {
      const saved = existing?.steps?.find(item => item.id === step.id || (step.formId && item.formId === step.formId));
      if (!saved) return normalizeStepState({ ...step });
      return normalizeStepState({ ...step, state: saved.state, outputState: saved.outputState || '', done: Boolean(saved.done) });
    }));

    const ol01Status = config.ol01Status || window.adcOL01ExplorerCatalog?.resolve?.(reason)?.state || 'CONFIRMADO';
    activeManagement = {
      id,
      reason,
      ol01Status,
      kind: requestKind,
      requestKind,
      originManagementId: config.originManagementId || existing?.originManagementId || null,
      institutionId: String(config.institutionId ?? existing?.institutionId ?? ''),
      institutionName: config.institutionName ?? existing?.institutionName ?? '',
      period: config.period ?? existing?.period ?? '',
      revistasByPost: Array.isArray(config.revistasByPost) ? config.revistasByPost : (existing?.revistasByPost || []),
      dl01: config.dl01 || existing?.dl01 || {},
      posts: config.posts || existing?.posts || {},
      draftKeys: { ol01: `tra01:${id}`, ...(existing?.draftKeys || {}), ...(config.draftKeys || {}) },
      steps: mergedSteps,
      preparationState: existing?.preparationState || 'Pendiente',
      resolutionState: existing?.resolutionState || 'Solicitud pendiente',
      updatedAt: new Date().toISOString()
    };

    sharedSteps = mergedSteps;
    lastContext = {
      management: activeManagement,
      institution: config.institution ?? lastContext.institution ?? null,
      reason,
      ol01Status,
      requestKind,
      title: config.title || `${reason}${requestKind === 'extension' ? ' · Prórroga' : ''}`,
      institutionName: activeManagement.institutionName,
      period: activeManagement.period
    };
    persistActiveManagement();
    syncAllPanels();
    return activeManagement;
  }

  function markFormActivity(formId, nextState) {
    if (!formId || !FORM_STATES.includes(nextState)) return false;
    const steps = getSharedSteps();
    const step = steps.find(item => item.formId === formId);
    if (!step) return false;
    // Abrir un formulario o iniciar descarga/impresión nunca marca «Preparado» ni sube el progreso automáticamente.
    if (nextState === 'En preparación' && step.state !== 'Pendiente') return false;
    if (nextState === 'Descarga iniciada' || nextState === 'Impresión solicitada') {
      step.outputState = nextState;
      if (step.state !== 'Preparado') {
        step.state = nextState;
        step.done = false;
      }
    } else {
      step.state = nextState;
      step.done = nextState === 'Preparado';
    }
    persistActiveManagement();
    syncAllPanels();
    return true;
  }

  async function changeInstitution({name = '', apply = () => {}, restore = () => {}, adapter = institutionAdapter(), choose = false} = {}) {
    if (!adapter) { apply(); return; }
    if (!choose && name.trim() === adapter.name()) {apply();adapter.note('');syncAllPanels();return;}
    if (document.getElementById('adcTra01InstitutionDialog')) return;
    const origin = document.activeElement;
    const scope = window.adcUserStorage?.scope?.();
    const key = adapter.key();
    const dialog = document.createElement('dialog');
    dialog.id = 'adcTra01InstitutionDialog';
    dialog.className = 'mt2-dialog';
    dialog.setAttribute('aria-labelledby', 'adcTra01InstitutionTitle');
    dialog.innerHTML = '<h3 id="adcTra01InstitutionTitle">Cambiar institución</h3><p data-institution-copy></p><label>Nueva institución<select data-institution-select></select></label><p data-institution-docs></p><p>Revisá cargos, horas y datos institucionales. Las copias ya descargadas o impresas conservan los datos anteriores.</p><p role="status" data-institution-status></p><div class="toolbar"><button type="button" data-institution-all>Cambiar la institución del trámite</button><button type="button" class="alt" data-institution-only>Cambiar solo esta DJ-01</button><button type="button" class="alt" data-institution-cancel>Cancelar el cambio</button></div>';
    const select = dialog.querySelector('select');
    const schools = typeof inst !== 'undefined' ? inst : [];
    if (!choose) select.add(new Option(name, ''));
    for (const school of schools) select.add(new Option(school.name, String(school.id)));
    const match = schools.find(school => school.name.trim() === name.trim());
    select.value = choose ? String(schools.find(school => school.name !== adapter.name())?.id || '') : String(match?.id || '');
    select.hidden = !choose;
    select.parentElement.hidden = !choose;
    const all = dialog.querySelector('[data-institution-all]');
    const only = dialog.querySelector('[data-institution-only]');
    only.hidden = choose;
    function refresh() {
      const target = choose ? select.selectedOptions[0]?.textContent || '' : name;
      dialog.querySelector('[data-institution-copy]').textContent = `El trámite se inició para «${adapter.name()}». ${choose ? 'Nueva institución' : 'Esta DJ-01 ahora indica'}: «${target}». ¿Cómo querés continuar?`;
      dialog.querySelector('[data-institution-docs]').textContent = `Se actualizarán para revisión: ${adapter.documents.join(', ')}.`;
      all.disabled = !(choose ? select.value : match) || target === adapter.name();
    }
    refresh();select.onchange = refresh;
    let finished = false;
    let busy = false;
    let resolveFinished;
    const finishedPromise=new Promise(resolve=>{resolveFinished=resolve;});
    function close(cancel = false) {
      if (finished) return;
      finished = true;
      if (cancel && scope === window.adcUserStorage?.scope?.()) restore();
      dialog.close();dialog.remove();origin?.focus?.({preventScroll:true});
      resolveFinished();
    }
    const valid = () => scope === window.adcUserStorage?.scope?.() && key === adapter.key();
    const cancel=dialog.querySelector('[data-institution-cancel]');
    cancel.onclick = () => {if(!busy)close(true);};
    dialog.addEventListener('cancel', event => {event.preventDefault();if(!busy)close(true);});
    only.onclick = () => {
      if (!valid()) return close();
      try {apply();adapter.note(name);syncAllPanels();close();}
      catch(error){restore();dialog.querySelector('[data-institution-status]').textContent=error.message;}
    };
    all.onclick = async () => {
      if (!valid()) return close();
      busy=true;all.disabled = true;only.disabled = true;cancel.disabled=true;
      try {
        await adapter.change(choose ? select.value : String(match.id));
        if (!valid()) return close();
        syncAllPanels();close();
      } catch(error) {
        dialog.querySelector('[data-institution-status]').textContent = error.message;
        busy=false;all.disabled = false;only.disabled = false;cancel.disabled=false;
      }
    };
    document.body.append(dialog);dialog.showModal();dialog.querySelector('[data-institution-cancel]').focus();
    return finishedPromise;
  }

  function getSharedSteps() {
    if (!sharedSteps) sharedSteps = dedupeSteps(buildBlueprintSteps(lastContext.reason || 'Enfermedad o lesión común', lastContext.requestKind || 'first'));
    return sharedSteps;
  }

  function resetSteps() {
    const reason = lastContext.reason || 'Enfermedad o lesión común';
    const requestKind = lastContext.requestKind || 'first';
    sharedSteps = dedupeSteps(buildBlueprintSteps(reason, requestKind));
    if (activeManagement) {
      activeManagement.steps = sharedSteps;
      persistActiveManagement();
    }
    syncAllPanels();
  }

  function renderPanel(panel) {
    if (!panel || typeof panel._tra01Render !== 'function') return;
    panel._tra01Render();
  }

  let olNextStatusMessage = '';
  let olSummaryOpen = false;

  function ensureOlNextBox() {
    const olRoot = document.getElementById('adcOL');
    if (!olRoot) return null;
    let box = document.getElementById('olTra01NextBox');
    if (!box) {
      box = document.createElement('section');
      box.id = 'olTra01NextBox';
      box.className = 'mt2-tra01-next-box';
      box.setAttribute('aria-labelledby', 'adcTra01OlNextTitle');
      box.hidden = true;
      olRoot.append(box);
    }
    return box;
  }

  function renderOlNextBox() {
    const olRoot = document.getElementById('adcOL');
    if (!olRoot) return;
    const box = ensureOlNextBox();
    if (!box) return;
    const shouldShow = olRoot.dataset.olTra01 === 'true' && Boolean(activeManagement || lastContext.management);
    box.hidden = !shouldShow;
    if (!shouldShow) return;

    const steps = getSharedSteps();
    const olStep = steps.find(item => item.formId === 'ol01') || null;
    const nextForm = nextPendingFormStep(steps, 'ol01');
    const allFormsPrepared = steps.filter(item => item.kind === 'form' && item.state !== 'No corresponde').every(item => item.done);
    const showSummary = !nextForm || olSummaryOpen;
    const stateLabel = olStep ? (olStep.outputState && olStep.state === 'Preparado' ? `${olStep.state} · ${olStep.outputState}` : olStep.state) : 'En preparación';

    box.innerHTML = `
      <div class="mt2-tra01-next-head">
        <div>
          <h3 id="adcTra01OlNextTitle">¿Qué querés hacer ahora?</h3>
          <p class="mt2-tra01-next-sub" data-tra01-next-sub></p>
        </div>
        <button type="button" class="mt2-secondary" data-tra01-ol-mark></button>
      </div>
      <div class="acc1-primary-row mt2-tra01-next-actions" role="group" aria-label="Acciones para continuar desde OL-01">
        <button type="button" data-tra01-next-action="preview">${ICONS.accPreview}Ver Vista Preliminar</button>
        <button type="button" data-tra01-next-action="download">${ICONS.accDownload}Descargar PDF</button>
        <button type="button" data-tra01-next-action="print">${ICONS.accPrint}Imprimir ahora</button>
        <button type="button" class="mt2-tra01-next-continue" data-tra01-next-action="continue"></button>
      </div>
      <p class="mt2-tra01-next-status" data-tra01-next-status role="status" aria-live="polite"></p>
      <div class="mt2-tra01-summary" data-tra01-summary hidden></div>`;

    box.querySelector('[data-tra01-next-sub]').textContent =
      `OL-01 · Estado actual: ${stateLabel}. Tus datos se guardan localmente al cambiar de documento.`;

    const markBtn = box.querySelector('[data-tra01-ol-mark]');
    const isPrepared = Boolean(olStep?.done);
    markBtn.textContent = isPrepared ? 'OL-01 marcado como preparado (desmarcar)' : 'Marcar OL-01 como preparado';
    markBtn.setAttribute('aria-pressed', String(isPrepared));
    markBtn.onclick = () => {
      if (!olStep) return;
      olStep.done = !olStep.done;
      olStep.state = olStep.done ? 'Preparado' : (olStep.outputState || 'En preparación');
      olNextStatusMessage = olStep.done
        ? 'OL-01 marcado como preparado. Podés continuar al siguiente documento o revisar el resumen.'
        : 'OL-01 volvió a estado en preparación.';
      persistActiveManagement();
      syncAllPanels();
    };

    const continueBtn = box.querySelector('[data-tra01-next-action="continue"]');
    if (nextForm) {
      continueBtn.innerHTML = `${ICONS.accNext}Continuar al siguiente documento`;
      continueBtn.title = `Abrir ${nextForm.label}`;
      continueBtn.onclick = () => {
        olSummaryOpen = false;
        openStepTarget(nextForm, continueBtn);
      };
    } else {
      continueBtn.innerHTML = `${ICONS.accNext}${olSummaryOpen ? 'Ocultar resumen de documentación' : 'Ver resumen de documentación'}`;
      continueBtn.onclick = () => {
        olSummaryOpen = !olSummaryOpen;
        renderOlNextBox();
      };
    }

    const triggerOlAction = action => {
      const btn = document.querySelector(`#adcOL button[data-ol-action="${action}"]`);
      if (btn) btn.click();
    };
    box.querySelector('[data-tra01-next-action="preview"]').onclick = () => triggerOlAction('preview');
    box.querySelector('[data-tra01-next-action="download"]').onclick = () => triggerOlAction('download');
    box.querySelector('[data-tra01-next-action="print"]').onclick = () => triggerOlAction('print');

    const statusNode = box.querySelector('[data-tra01-next-status]');
    statusNode.textContent = olNextStatusMessage || (allFormsPrepared
      ? 'Todos los formularios ADC de este recorrido están marcados como preparados. Revisá el resumen de documentación.'
      : 'Descarga o impresión iniciada no marcan el paso como preparado ni acreditan presentación.');

    const summaryEl = box.querySelector('[data-tra01-summary]');
    if (showSummary) {
      summaryEl.hidden = false;
      const formSteps = steps.filter(item => item.kind === 'form');
      const externalSteps = steps.filter(item => item.kind !== 'form');
      const heading = document.createElement('h4');
      heading.textContent = 'Resumen de documentación del recorrido';
      const disclaimer = document.createElement('p');
      disclaimer.className = 'mt2-tra01-summary-disclaimer';
      disclaimer.textContent = 'La preparación documental en ADC no significa presentación administrativa ni licencia otorgada.';

      const list = document.createElement('ul');
      list.className = 'mt2-tra01-summary-list';
      for (const item of [...formSteps, ...externalSteps]) {
        const li = document.createElement('li');
        li.className = 'mt2-tra01-summary-item';
        const copy = document.createElement('div');
        copy.className = 'mt2-tra01-summary-copy';
        const strong = document.createElement('strong');
        strong.textContent = item.label;
        const meta = document.createElement('small');
        const kindDesc = item.kind === 'form'
          ? (item.outputState && item.state === 'Preparado' ? `${item.state} · ${item.outputState}` : item.state)
          : `${item.state}${item.done ? ' (declarado por vos; no verificado por ADC)' : ''}${item.normativePending ? ' · pendiente de confirmación institucional' : ''}`;
        meta.textContent = `${kindDesc}${item.source ? ` · ${item.source}` : ''}`;
        copy.append(strong, meta);
        li.append(copy);
        if (item.formId && item.formId !== 'ol01') {
          const goBtn = document.createElement('button');
          goBtn.type = 'button';
          goBtn.className = 'mt2-secondary';
          goBtn.textContent = 'Abrir';
          goBtn.onclick = () => openStepTarget(item, goBtn);
          li.append(goBtn);
        }
        list.append(li);
      }
      summaryEl.append(heading, disclaimer, list);
    }
  }

  function syncAllPanels() {
    for (const panel of [...mountedPanels]) {
      if (!panel.isConnected) {
        mountedPanels.delete(panel);
        continue;
      }
      renderPanel(panel);
    }
    renderOlNextBox();
  }

  function ensureOlMount() {
    const olRoot = document.getElementById('adcOL');
    if (!olRoot) return null;
    let mount = document.getElementById('olTra01Mount');
    if (!mount) {
      mount = document.createElement('div');
      mount.id = 'olTra01Mount';
      mount.className = 'ol-tra01-mount';
      mount.hidden = true;
      // Anexar al final de #adcOL en DOMContentLoaded/ejecución para no desplazar índices base-* del editor.
      olRoot.append(mount);
    }
    return mount;
  }

  function syncOlPanel() {
    const olRoot = document.getElementById('adcOL');
    if (!olRoot) return;
    const longSide = document.getElementById('adcLongTreatmentSide');
    const longActive = Boolean(longSide && !longSide.hidden);
    const shouldShow = !longActive && activeFormId === 'ol01' && Boolean(activeManagement || lastContext.management);
    const mount = ensureOlMount();
    if (!mount) return;
    if (shouldShow) {
      olRoot.dataset.olTra01 = 'true';
      mount.hidden = false;
      ensure({ container: mount, titleId: 'adcTra01TitleOl' });
      renderOlNextBox();
    } else {
      olRoot.removeAttribute('data-ol-tra01');
      mount.hidden = true;
      olSummaryOpen = false;
      olNextStatusMessage = '';
      renderOlNextBox();
    }
  }

  function openStepTarget(step, trigger) {
    if (step.formId) {
      const management = activeManagement || lastContext.management || null;
      const reason = lastContext.reason || management?.reason || 'Enfermedad o lesión común';
      markFormActivity(step.formId, 'En preparación');
      if (step.formId === 'dl01' && reason === 'Enfermedad o lesión común') {
        const ws = document.getElementById('adcMT2DL01Workspace');
        if (ws && !ws.hidden && !ws.closest('[hidden], .hide')) {
          ws.scrollIntoView({ behavior: 'smooth', block: 'start' });
          ws.querySelector('h2')?.focus({ preventScroll: true });
          return;
        }
        if (window.adcMT2Documents?.getIllnessDraft?.()) {
          activeFormId = 'dl01';
          syncOlPanel();
          window.adcMT2Documents.openPendingIllness?.();
          return;
        }
      }
      openingFromTra01 = true;
      activeFormId = step.formId;
      try {
        if (window.adcMT2Documents?.open?.(step.formId, { reason, trigger, fromTra01: true, management })) {
          if (step.formId === 'dj01' && typeof window.djRender === 'function') window.djRender();
          syncOlPanel();
          syncAllPanels();
          return;
        }
        activeFormId = null;
        syncOlPanel();
      } finally {
        openingFromTra01 = false;
      }
    }
    if (step.refImage || step.refPdf || step.refText || step.kind !== 'form') {
      openSimpleViewer(step, trigger);
    }
  }

  function ensure({ region = null, recentPanel = null, container = null, context = null, titleId = 'adcTra01Title', workflow = null } = {}) {
    const host = container || region;
    if (!host) return null;
    if (!container && !recentPanel) return null;

    if (!workflow && context && (context.title || context.institutionName || context.period || context.reason || context.management)) {
      lastContext = {
        management: context.management ?? lastContext.management,
        institution: context.institution ?? lastContext.institution,
        reason: context.reason || context.management?.reason || lastContext.reason || 'Enfermedad o lesión común',
        ol01Status: context.ol01Status || context.management?.ol01Status || lastContext.ol01Status || 'CONFIRMADO',
        requestKind: context.requestKind || context.management?.requestKind || lastContext.requestKind || 'first',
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
        <p class="mt2-tra01-sample-note" data-tra01-sample-note></p>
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
        <p class="mt2-tra01-breakdown" data-tra01-breakdown hidden></p>
        <ul class="mt2-tra01-list" data-tra01-list></ul>`;

      panel.addEventListener('click', event => {
        const toggle = event.target.closest('[data-tra01-step-toggle]');
        if (toggle) {
          const step = scopedSteps().find(item => item.id === toggle.dataset.tra01StepToggle);
          if (!step) return;
          if (workflow) {
            workflow.toggle(step);
          } else {
            if (step.kind === 'form') {
              step.done = !step.done;
              step.state = step.done ? 'Preparado' : (step.outputState || 'Pendiente');
            } else {
              step.done = !step.done;
              step.state = step.done ? 'Confirmado por el docente' : 'Pendiente';
            }
            persistActiveManagement();
          }
          syncAllPanels();
          panel.querySelector(`[data-tra01-step-toggle="${step.id}"]`)?.focus({ preventScroll: true });
          return;
        }
        const openBtn = event.target.closest('[data-tra01-step-open]');
        if (openBtn) {
          const step = scopedSteps().find(item => item.id === openBtn.dataset.tra01StepOpen);
          if (step) {
            if (workflow) workflow.open(step, openBtn);
            else openStepTarget(step, openBtn);
          }
        }
      });
    }

    mountedPanels.add(panel);
    panel._tra01Steps = steps;
    if (workflow) {
      panel.querySelector('[data-tra01-sample-note]').textContent = workflow.notice;
      const headTitle = panel.querySelector('.mt2-tra01-head h3');
      if (headTitle && workflow.heading) headTitle.textContent = workflow.heading;
      const sub = panel.querySelector('[data-tra01-subtitle]');
      if (sub) {
        if (workflow.subtitle) { sub.hidden = false; sub.querySelector('em').textContent = workflow.subtitle; }
        else sub.hidden = true;
      }
    }

    if (container) {
      if (panel.parentElement !== container) container.append(panel);
    } else if (recentPanel.nextElementSibling !== panel || panel.parentElement !== region) {
      recentPanel.after(panel);
    }

    const managementEl = panel.querySelector('[data-tra01-management]');
    const noteEl = panel.querySelector('[data-tra01-sample-note]');
    const stateEl = panel.querySelector('[data-tra01-state]');
    const percentEl = panel.querySelector('[data-tra01-percent]');
    const progressEl = panel.querySelector('.mt2-tra01-progress');
    const fillEl = panel.querySelector('[data-tra01-fill]');
    const countEl = panel.querySelector('[data-tra01-count]');
    const breakdownEl = panel.querySelector('[data-tra01-breakdown]');
    const listEl = panel.querySelector('[data-tra01-list]');

    function render() {
      const panelContext = workflow ? context : lastContext;
      const institution = workflow?.institution || panelContext.institution;
      panel._tra01Institution = institution || null;
      const managementParts = [
        panelContext.title || 'Enfermedad o lesión común · DL-01',
        panelContext.institutionName || '',
        panelContext.period || ''
      ].filter(Boolean);
      managementEl.textContent = managementParts.join(' · ');

      if (!workflow) {
        const sub = panel.querySelector('[data-tra01-subtitle]');
        if (sub) {
          const reasonLabel = panelContext.reason || '';
          if (reasonLabel) {
            sub.hidden = false;
            sub.querySelector('em').textContent = `${reasonLabel}${panelContext.requestKind === 'extension' ? ' · Prórroga / continuidad' : ''}`;
          } else {
            sub.hidden = true;
          }
        }
        const isCond = panelContext.ol01Status === 'CONDICIONAL';
        noteEl.textContent = isCond
          ? 'Recorrido condicional (TRA-01): confirmá vigencia y requisitos institucionales. Preparar documentos en ADC no equivale a licencia presentada ni otorgada.'
          : 'Recorrido verificado (TRA-01): marcá cada paso cuando lo tengas preparado. La preparación documental no equivale a trámite presentado ni licencia otorgada.';
      }

      if (institution) {
        const label = document.createElement('span');
        label.className = 'mt2-tra01-institution';
        label.textContent = `Institución del trámite: ${institution.name()}`;
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'alt';
        button.textContent = 'Cambiar';
        button.onclick = () => changeInstitution({ adapter: institution, choose: true });
        label.append(' ', button);
        managementEl.append(label);
        const mismatch = institution.mismatch?.();
        if (mismatch) {
          const warning = document.createElement('span');
          warning.className = 'mt2-tra01-institution';
          warning.setAttribute('role', 'status');
          warning.textContent = `Atención: esta DJ-01 está dirigida a «${mismatch}»; el trámite corresponde a «${institution.name()}».`;
          managementEl.append(warning);
        }
      }

      const currentSteps = scopedSteps();
      const applicable = workflow?.applicableSteps ? workflow.applicableSteps(currentSteps) : countableSteps(currentSteps);
      const total = applicable.length;
      const completed = applicable.filter(item => item.done).length;
      const percent = total ? Math.round((completed / total) * 100) : 0;
      const isComplete = total > 0 && completed === total;

      let stateLabel = 'Preparación pendiente';
      let tone = 'attention';
      if (isComplete) {
        stateLabel = 'Documentación preparada';
        tone = 'complete';
      } else if (completed > 0 || currentSteps.some(item => item.state && item.state !== 'Pendiente')) {
        stateLabel = 'En preparación (requiere atención)';
        tone = 'attention';
      }
      if (workflow) {
        stateLabel = workflow.status();
        if (workflow.tone) tone = workflow.tone(completed, total, currentSteps);
      }

      const legend = workflow?.countLabel ? workflow.countLabel(completed, total, currentSteps) : `${completed} de ${total} pasos completados`;
      stateEl.textContent = stateLabel;
      stateEl.dataset.tra01Tone = tone;
      percentEl.textContent = `${percent} %`;
      countEl.textContent = legend;
      if (breakdownEl) {
        if (workflow) {
          breakdownEl.hidden = true;
        } else {
          const adcForms = applicable.filter(item => item.kind === 'form');
          const adcDone = adcForms.filter(item => item.done).length;
          const extSteps = applicable.filter(item => item.kind !== 'form');
          const extDone = extSteps.filter(item => item.done).length;
          const pendingNorm = currentSteps.filter(item => item.normativePending).length;
          const parts = [`Formularios ADC preparados: ${adcDone}/${adcForms.length}`];
          if (extSteps.length) parts.push(`Externos declarados por vos (no verificados por ADC): ${extDone}/${extSteps.length}`);
          if (pendingNorm) parts.push(`${pendingNorm} paso(s) opcional/sujeto a confirmación excluido del avance`);
          breakdownEl.textContent = parts.join(' · ');
          breakdownEl.hidden = false;
        }
      }

      progressEl.setAttribute('aria-valuemax', String(total));
      progressEl.setAttribute('aria-valuenow', String(completed));
      progressEl.setAttribute('aria-valuetext', `${legend} (${percent} %)`);
      progressEl.classList.toggle('is-complete', isComplete);
      fillEl.style.width = `${percent}%`;
      fillEl.classList.toggle('is-complete', isComplete);

      const activeStepId = workflow
        ? (typeof workflow.activeId === 'function' ? workflow.activeId() : workflow.activeId)
        : (activeFormId || (document.body.dataset.adcMt2Document === 'dl01' ? 'dl01' : null));

      listEl.replaceChildren();
      for (const item of currentSteps) {
        const li = document.createElement('li');
        li.className = 'mt2-tra01-step';
        li.dataset.tra01StepId = item.id;
        if (item.formId) li.dataset.tra01FormId = item.formId;
        li.dataset.tra01Done = String(Boolean(item.done));
        if (item.state) li.dataset.tra01State = item.state;
        const isActive = Boolean(activeStepId && (item.id === activeStepId || (item.formId && item.formId === activeStepId)));
        if (isActive) li.dataset.tra01Active = 'true';

        const rowBtn = document.createElement('button');
        rowBtn.type = 'button';
        rowBtn.className = 'mt2-tra01-row-btn';
        rowBtn.dataset.tra01StepOpen = item.id;
        if (isActive) rowBtn.setAttribute('aria-current', 'step');
        const actionHint = item.actionHint || (workflow ? 'Revisar paso' : item.formId ? 'Abrir formulario' : (item.refImage || item.refPdf ? 'Ver referencia' : 'Ver detalle'));
        rowBtn.setAttribute('aria-label', `${item.label}. ${actionHint}`);
        rowBtn.innerHTML = `
          <span class="mt2-tra01-kind-icon">${iconForKind(item.kind)}</span>
          <span class="mt2-tra01-step-copy">
            <strong></strong>
            <span class="mt2-tra01-badges"></span>
            <small class="mt2-tra01-note"></small>
            <small class="mt2-tra01-source" hidden></small>
          </span>`;
        rowBtn.querySelector('strong').textContent = item.label;
        const badges = rowBtn.querySelector('.mt2-tra01-badges');
        if (item.code && !workflow) {
          const codeEl = document.createElement('span');
          codeEl.className = 'mt2-tra01-code';
          codeEl.textContent = item.code;
          badges.append(codeEl);
        }
        if (item.state) {
          const pill = document.createElement('span');
          pill.className = 'mt2-tra01-state-pill';
          pill.textContent = item.state;
          pill.dataset.tra01Pill = item.state;
          badges.append(pill);
        }
        if (item.outputState && item.state === 'Preparado' && !workflow) {
          const outPill = document.createElement('span');
          outPill.className = 'mt2-tra01-state-pill';
          outPill.textContent = item.outputState;
          outPill.dataset.tra01Pill = item.outputState;
          badges.append(outPill);
        }
        if (item.normativePending && !workflow) {
          const optPill = document.createElement('span');
          optPill.className = 'mt2-tra01-state-pill';
          optPill.textContent = 'A confirmar con la institución';
          badges.append(optPill);
        }
        if (!badges.childElementCount) badges.remove();
        rowBtn.querySelector('.mt2-tra01-note').textContent = item.note ? `${item.note} · ${actionHint}` : actionHint;
        const sourceEl = rowBtn.querySelector('.mt2-tra01-source');
        if (item.source && !workflow) {
          sourceEl.hidden = false;
          sourceEl.textContent = `Fuente: ${item.source}`;
        }

        const checkBtn = document.createElement('button');
        checkBtn.type = 'button';
        checkBtn.className = 'mt2-tra01-check-btn';
        checkBtn.dataset.tra01StepToggle = item.id;
        checkBtn.disabled = Boolean(item.checkDisabled);
        checkBtn.setAttribute('role', 'checkbox');
        checkBtn.setAttribute('aria-checked', String(Boolean(item.done)));
        const doneLabel = item.kind === 'form' ? 'Preparado' : 'Confirmado por el docente';
        const markLabel = item.kind === 'form' ? 'Marcar como preparado' : 'Confirmar documentación o gestión';
        checkBtn.setAttribute('aria-label', `${item.done ? doneLabel : markLabel}: ${item.label}`);
        checkBtn.title = item.done ? 'Marcar como pendiente' : markLabel;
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
      if (activeFormId && !((next === 'ol01' && activeFormId === 'ol01') || (next === 'dj' && activeFormId === 'dj01') || (next === 'tramites2' && activeFormId === 'dl01'))) {
        activeFormId = null;
        syncOlPanel();
        if (next === 'dj' && typeof window.djRender === 'function') window.djRender();
      }
    });
  }
  bindNavigationReset();
  window.addEventListener('adc:ol01-output', event => {
    if (activeFormId !== 'ol01') return;
    const action = event.detail?.action || 'preview';
    if (action === 'download') {
      markFormActivity('ol01', 'Descarga iniciada');
      olNextStatusMessage = 'Descarga de OL-01 iniciada. Cuando confirmes los datos, marcalo como Preparado (descargar no acredita presentación).';
    } else if (action === 'print') {
      markFormActivity('ol01', 'Impresión solicitada');
      olNextStatusMessage = 'Diálogo de impresión solicitado. ADC no puede confirmar que la impresión finalizó; marcá el paso manualmente cuando esté listo.';
    } else {
      markFormActivity('ol01', 'En preparación');
      olNextStatusMessage = 'Vista preliminar generada. Podés descargar, imprimir o continuar al siguiente documento.';
    }
    renderOlNextBox();
  });
  document.addEventListener('DOMContentLoaded', () => {
    bindNavigationReset();
    ensureOlMount();
    ensureOlNextBox();
  }, { once: true });

  window.adcTra01Panel = Object.freeze({
    changeInstitution,
    ensure,
    resetSteps,
    openSimpleViewer,
    startManagement,
    markFormActivity,
    syncOlPanel,
    getActiveManagement: () => activeManagement ? structuredClone(activeManagement) : null,
    getManagement: id => {
      const item = readStore().items[id];
      return item ? structuredClone(item) : null;
    },
    listManagements: () => Object.values(readStore().items).map(item => structuredClone(item)),
    isActiveForForm: formId => activeFormId === formId,
    setActiveForm: formId => { activeFormId = formId || null; syncOlPanel(); syncAllPanels(); },
    getContext: () => ({ ...lastContext })
  });
})();
