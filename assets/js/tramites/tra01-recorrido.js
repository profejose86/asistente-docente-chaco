// TRA-01 · Integración con OL-01 (Fase 2): recorridos verificados por motivo, estados reales
// para formularios ADC y documentación externa, persistencia local por gestión y panel lateral.
(() => {
  const STORAGE_KEY = 'adc_tra01_gestiones_v1'; // adcUserStorage: sólo local; nunca syncable.
  const SESSION_KEY = 'adc_tra01_session_v1';   // adcUserStorage: última gestión abierta en este dispositivo.
  let accountLocked = false, storageError = '';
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
          id: 'nota-examen',
          kind: 'form',
          formId: 'nota-examen',
          code: 'Nota',
          label: 'Nota de solicitud de licencia',
          source: 'Ley 647-E · Arts. 318-H (Tit.) / 333-D (Int.) · Relevamiento ADC',
          note: 'Por triplicado, al menos 48 h antes del inicio; plantilla aportada con datos de tu perfil y de esta gestión',
          actionHint: 'Abrir nota',
          state: 'Pendiente',
          done: false
        },
        {
          id: 'dl01',
          kind: 'form',
          formId: 'dl01',
          code: 'DL-01',
          label: 'DL-01 · Disposición de Licencia',
          source: 'Ley 647-E · Arts. 318-H (Tit.) / 333-D (Int.)',
          note: 'Disposición oficial del establecimiento; se presenta en tu próxima obligación',
          state: 'Pendiente',
          done: false
        },
        {
          id: 'ol01',
          kind: 'form',
          formId: 'ol01',
          code: 'OL-01',
          label: 'OL-01 · Solicitud de licencia',
          source: 'Ley 647-E · Arts. 318-H (Tit.) / 333-D (Int.)',
          note: 'Aplica a cargos Titulares e Interinos; precarga desde esta gestión y tu Perfil Docente',
          state: 'Pendiente',
          done: false
        },
        {
          id: 'dj02',
          kind: 'form',
          formId: 'dj02',
          code: 'DJ-02',
          label: 'DJ-02 · Declaración jurada de licencias',
          source: 'Relevamiento ADC del procedimiento de Exámenes',
          note: 'Declaración de licencias anteriores; se presenta en tu próxima obligación',
          state: 'Pendiente',
          done: false
        },
        {
          id: 'constancia-examen',
          kind: 'external-doc',
          code: '',
          label: 'Constancia de examen firmada',
          source: 'Ley 647-E · Arts. 318-H / 333-D',
          note: 'Documentación externa emitida por la mesa evaluadora; se presenta en tu próxima obligación',
          refTitle: 'Constancia de examen firmada · Documentación externa',
          refCaption: 'Documento emitido por la institución educativa o tribunal examinador. ADC no lo genera ni valida su presentación.',
          refText: 'Solicitá a la mesa examinadora la constancia de examen firmada (fecha, asignatura/carrera y firma de la autoridad) y presentala en tu establecimiento junto con la documentación.',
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
          id: 'nota-pedido', kind: 'form', formId: 'nota-pedido', code: '',
          label: 'Nota Pedido de Licencia',
          source: 'Modelo editable de ADC; confirmar formato con la institución',
          note: 'Revisá el texto del pedido y firmá la nota antes de presentarla.',
          state: 'Pendiente', done: false
        },
        {
          id: 'ol01',
          kind: 'form',
          formId: 'ol01',
          code: 'OL-01',
          label: 'Solicitud de licencia-Form. OL-01',
          source: 'Ley 647-E · Art. 347 · Ref. Res. 3919/2020 (vigencia a verificar)',
          note: requestKind === 'extension'
            ? 'Prórroga excepcional por razones de salud; confirmar vigencia normativa y circuito SGT/SIE'
            : 'Solicitud excepcional por razones de salud; confirmar vigencia normativa y circuito SGT/SIE',
          state: 'Pendiente',
          done: false
        },
        {
          id: 'dj01', kind: 'form', formId: 'dj01', code: 'DJ-01',
          label: 'Declaración jurada de cargos- Form. DJ-01',
          source: 'Catálogo de formularios ADC; incorporación solicitada al recorrido',
          note: 'Reutiliza la declaración jurada de cargos y horarios existente.',
          state: 'Pendiente', done: false
        },
        {
          id: 'dj02', kind: 'form', formId: 'dj02', code: 'DJ-02',
          label: 'Declaración jurada de licencias- Form. DJ-02',
          source: 'Catálogo de formularios ADC; incorporación solicitada al recorrido',
          note: 'Reutiliza la declaración jurada de licencias anteriores existente.',
          state: 'Pendiente', done: false
        },
        {
          id: 'historia-clinica',
          kind: 'external-doc',
          code: '',
          label: 'Certificado e Informes Médico',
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
          label: 'Dictamen de Junta Médica/Reconocimientos Médicos (SIE)',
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

    if (reason === 'Duelo') {
      return [
        {
          id: 'nota-duelo',
          kind: 'form',
          formId: 'nota-duelo',
          code: 'Nota',
          label: 'Nota Solicitud de Licencia de Duelo',
          source: 'Ley 647-E · Arts. 320-F (Tit.) / 334-E (Int.) / 343-E (Sup.)',
          note: 'Nota formal precargada según tu situación de revista, vínculo y período',
          actionHint: 'Abrir nota',
          state: 'Pendiente',
          done: false
        },
        {
          id: 'dl01',
          kind: 'form',
          formId: 'dl01',
          code: 'DL-01',
          label: 'DL-01 Solicitud de Licencia',
          source: 'Ley 647-E · Arts. 320-F (Tit.) / 334-E (Int.) / 343-E (Sup.)',
          note: 'Formulario oficial con código de permiso por situación de revista y parentesco',
          state: 'Pendiente',
          done: false
        },
        {
          id: 'dj02',
          kind: 'form',
          formId: 'dj02',
          code: 'DJ-02',
          label: 'DJ-02 Licencias Anteriores',
          source: 'Catálogo oficial MECCyT · Relevamiento ADC',
          note: 'Declaración jurada de licencias anteriores precargada desde tu Perfil Docente',
          state: 'Pendiente',
          done: false
        },
        {
          id: 'certificado-defuncion',
          kind: 'external-doc',
          code: '',
          label: 'Copia de "Certificado de Difunción"',
          source: 'Ley 647-E · Arts. 320-F / 334-E / 343-E',
          note: 'Documentación respaldatoria externa para presentar en el establecimiento',
          refTitle: 'Copia de "Certificado de Difunción" · Documentación externa',
          refCaption: 'Documento emitido por Registro Civil o autoridad competente. ADC no almacena copias de actas personales.',
          refText: 'Presentá en tu establecimiento una copia legible del Certificado o Acta de Defunción junto con la Nota Solicitud de Licencia de Duelo, el Formulario DL-01 y la Declaración Jurada DJ-02.',
          state: 'Pendiente',
          done: false
        }
      ];
    }

    if (reason === 'Inasistencias (justificada)') {
      // La inasistencia justificada no constituye licencia: el recorrido relevado se limita al DL-01.
      return [
        {
          id: 'dl01',
          kind: 'form',
          formId: 'dl01',
          code: 'DL-01',
          label: 'DL-01 · Disposición de Licencia',
          source: 'Ley 647-E · Inasistencia justificada (no constituye licencia) · Relevamiento ADC',
          note: 'Formulario oficial con tus cargos y la fecha elegida, precargado desde tu Perfil Docente',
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
    if (accountLocked) return { version: 1, activeId: null, items: {} };
    const store = window.adcUserStorage || localStorage;
    try {
      const raw = store.getItem(STORAGE_KEY);
      if (raw === null) { storageError = ''; return { version: 1, activeId: null, items: {} }; }
      const parsed = JSON.parse(raw);
      if (!parsed || parsed.version !== 1 || !parsed.items || typeof parsed.items !== 'object' || Array.isArray(parsed.items)) throw Error('Formato de gestiones incompatible.');
      storageError = '';return parsed;
    } catch (error) { storageError = 'No se pudieron leer las gestiones guardadas. Los originales se conservan. '+error.message; }
    return { version: 1, activeId: null, items: {} };
  }

  function writeStore(db) {
    if (accountLocked || storageError) return false;
    const store = window.adcUserStorage || localStorage;
    try {
      const raw = JSON.stringify(db);
      store.setItem(STORAGE_KEY, raw);
      return store.getItem(STORAGE_KEY) === raw;
    } catch {
      return false;
    }
  }

  function readSession() {
    if (accountLocked) return null;
    const store = window.adcUserStorage || localStorage;
    try {
      const parsed = JSON.parse(store.getItem(SESSION_KEY) || 'null');
      if (parsed && parsed.version === 1 && parsed.id && parsed.source) return parsed;
    } catch {}
    return null;
  }

  function writeSession(session) {
    if (accountLocked) return false;
    if (window.adcNavigation?.current?.() === 'dj') {
      const saved=window.adcDJ01Drafts?.saveDraft?.('manual');
      return Boolean(saved?.id&&window.adcDJ01Drafts.list().some(draft=>draft.id===saved.id&&JSON.stringify(draft.snapshot)===JSON.stringify(saved.snapshot)));
    }
    const store = window.adcUserStorage || localStorage;
    try {
      if (!session) {
        store.removeItem(SESSION_KEY);
        return store.getItem(SESSION_KEY) === null;
      }
      const raw = JSON.stringify({ version: 1, ...session, updatedAt: new Date().toISOString() });
      store.setItem(SESSION_KEY, raw);
      return store.getItem(SESSION_KEY) === raw;
    } catch {
      return false;
    }
  }

  function setActiveSession({ source = 'tra01', id, step = '', open = true } = {}) {
    if (!id) return false;
    const ok = writeSession({ source, id: String(id), step: String(step || ''), open: Boolean(open) });
    window.dispatchEvent(new Event('adc-tra01-gestiones-change'));
    return ok;
  }

  function clearOpenSession() {
    const current = readSession();
    if (!current) return true;
    const ok = writeSession({ ...current, open: false });
    window.dispatchEvent(new Event('adc-tra01-gestiones-change'));
    return ok;
  }

  function notifyGestionesChange() {
    window.dispatchEvent(new Event('adc-tra01-gestiones-change'));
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
          if (!dialog._saveNote || dialog._saveNote()) dialog.close();
          return;
        }
        if (event.target === dialog) {
          const box = dialog.getBoundingClientRect();
          if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) {
            if (!dialog._saveNote || dialog._saveNote()) dialog.close();
          }
        }
      });
      dialog.addEventListener('close', () => {
        if (dialog._saveNote) dialog.querySelector('[data-tra01-ref-stage]').replaceChildren();
        dialog._saveNote = null;
        dialog._returnFocus?.focus?.({ preventScroll: true });
      });
      dialog.addEventListener('cancel',event=>{if(dialog._saveNote&&!dialog._saveNote())event.preventDefault();});
      window.addEventListener('adc:account-locked',()=>{dialog._saveNote=null;dialog.querySelector('[data-tra01-ref-stage]').replaceChildren();if(dialog.open)dialog.close();});
      document.body.append(dialog);
    }

    dialog._returnFocus = returnFocus;
    dialog._saveNote = null;
    dialog.querySelector('#adcTra01RefTitle').textContent = step.refTitle || step.label;
    dialog.querySelector('[data-tra01-ref-caption]').textContent = step.refCaption || 'Vista genérica completa de referencia.';
    const stage = dialog.querySelector('[data-tra01-ref-stage]');
    stage.replaceChildren();

    if (step.formId === 'nota-pedido') {
      renderRequestNote(stage,dialog);
    } else if (step.refPdf) {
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

  function requestNoteText(management = activeManagement) {
    const saved=management?.documents?.notaPedido?.values;
    if(saved&&Object.hasOwn(saved,'texto'))return String(saved.texto);
    const school=(typeof inst!=='undefined'?inst:[]).find(s=>String(s.id)===String(management?.institutionId));
    const value=id=>document.getElementById(id)?.value?.trim()||'';
    const period=management?.period||[management?.dl01?.desde,management?.dl01?.hasta].filter(Boolean).join(' al ')||'[indicar período]';
    return [
      [school?.localidad||value('perfilLocalidad')||'[Lugar]',management?.dl01?.presentacion||'[Fecha]'].join(', '),
      '',`A la Dirección de ${management?.institutionName||'[Institución]'}:`, 'S / D', '',
      `Quien suscribe, ${value('nombre')||'[Apellido y nombres]'}, DNI ${value('dni')||'[DNI]'}, solicita la prórroga de licencia por razones de salud correspondiente al período ${period}.`,
      '', 'Se acompaña la documentación correspondiente para su consideración por los canales institucionales.',
      '', 'Sin otro particular, saludo atentamente.', '', 'Firma y aclaración: ______________________________'
    ].join('\n');
  }

  function renderRequestNote(stage,dialog) {
    const managementId=activeManagement?.id,scope=window.adcUserStorage?.scope?.();
    const current=()=>!accountLocked&&activeManagement?.id===managementId&&window.adcUserStorage?.scope?.()===scope;
    const label=document.createElement('label');label.textContent='Texto de la Nota Pedido de Licencia';
    const input=document.createElement('textarea');input.rows=18;input.maxLength=20000;input.style.width='100%';input.style.boxSizing='border-box';input.value=requestNoteText();label.append(input);
    const status=document.createElement('p');status.setAttribute('role','status');
    function save(){
      if(!current())return false;
      if(getDocumentValues('notaPedido').texto===input.value)return true;
      const step=getSharedSteps().find(s=>s.id==='nota-pedido'),before={...step};
      step.state='En preparación';step.done=false;
      if(!updateDocumentValues('notaPedido',{texto:input.value})){Object.assign(step,before);status.textContent='No se pudo guardar la nota. Conservá el texto y reintentá antes de salir.';return false;}
      status.textContent='Nota guardada en esta gestión.';syncAllPanels();return true;
    }
    input.addEventListener('input',save);dialog._saveNote=save;
    const next=document.createElement('button');next.type='button';next.textContent='Continuar al Siguiente Paso >';
    next.onclick=()=>{if(!save())return;dialog.close();openStepById('ol01');};
    stage.append(label,status,next);
    dialog.querySelector('[data-tra01-ref-caption]').textContent='Modelo editable de ADC. Revisá el texto y el formato requerido por tu institución; firmá en papel. No ingreses diagnósticos ni información clínica.';
  }

  async function buildRequestNotePdf(management) {
    const text=requestNoteText(management);if(!text.trim())throw Error('Completá el texto de la nota.');
    const {PDFDocument,StandardFonts,rgb}=window.PDFLib,pdf=await PDFDocument.create(),font=await pdf.embedFont(StandardFonts.Helvetica);
    const field={path:'texto',label:'Nota Pedido de Licencia',type:'textarea'};
    const layout=window.adcPdfOverlay.layout({template:{pages:[{width:595.28,height:841.89}],typography:{fontSize:12,minFontSize:9},fields:{texto:{x:48,top:48,width:499.28,height:745.89,multiline:true}}},fields:[field],values:{texto:text},marked:new Set(),presented:(_,value)=>value,font});
    if(layout.errors.length)throw Error(layout.errors.join(' '));
    const page=pdf.addPage([595.28,841.89]);
    for(const command of layout.pages[0])if(command.kind==='text')page.drawText(command.text,{x:command.x,y:command.y,size:command.size,font,color:rgb(0,0,0)});
    return pdf.save();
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

  function persistActiveManagement({ touch = true } = {}) {
    if (!activeManagement?.id) return false;
    const steps = getSharedSteps().map(item => normalizeStepState({ ...item }));
    const applicable = countableSteps(steps);
    const doneCount = applicable.filter(item => item.done).length;
    const anyActive = steps.some(item => item.state !== 'Pendiente');
    activeManagement.steps = steps;
    activeManagement.preparationState = applicable.length && doneCount === applicable.length
      ? 'Documentación preparada'
      : anyActive ? 'En preparación' : 'Pendiente';
    activeManagement.status = activeManagement.status === 'finished' ? 'finished' : 'active';
    activeManagement.resolutionState = activeManagement.resolutionState || 'Solicitud pendiente';
    activeManagement.activeStep = activeFormId || activeManagement.activeStep || steps.find(s => s.formId)?.formId || 'ol01';
    if (touch) activeManagement.updatedAt = new Date().toISOString();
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
      documents: activeManagement.documents || {},
      illnessSnapshot: activeManagement.illnessSnapshot || null,
      draftKeys: activeManagement.draftKeys || { ol01: `tra01:${activeManagement.id}` },
      activeStep: activeManagement.activeStep,
      status: activeManagement.status,
      finishedAt: activeManagement.finishedAt || null,
      steps,
      preparationState: activeManagement.preparationState,
      resolutionState: activeManagement.resolutionState,
      updatedAt: activeManagement.updatedAt
    };
    const saved = writeStore(db);
    if (saved) notifyGestionesChange();
    return saved;
  }

  function startManagement(config = {}) {
    if (accountLocked) throw Error('La cuenta cambió. Recargá antes de continuar.');
    const previous = { activeManagement, sharedSteps, lastContext, activeFormId };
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
    const defaultStep = config.activeStep || existing?.activeStep || (reason === 'Enfermedad o lesión común' ? 'dl01' : reason === 'Duelo' ? 'nota-duelo' : reason === 'Prórroga de licencia por razones de salud' ? 'nota-pedido' : 'ol01');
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
      documents: config.documents || existing?.documents || {},
      illnessSnapshot: config.illnessSnapshot || existing?.illnessSnapshot || null,
      draftKeys: { ol01: `tra01:${id}`, ...(existing?.draftKeys || {}), ...(config.draftKeys || {}) },
      activeStep: defaultStep,
      status: config.status || existing?.status || 'active',
      finishedAt: existing?.finishedAt || null,
      steps: mergedSteps,
      preparationState: existing?.preparationState || 'Pendiente',
      resolutionState: existing?.resolutionState || 'Solicitud pendiente',
      updatedAt: config.resume && existing ? existing.updatedAt : new Date().toISOString()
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
    activeFormId = defaultStep;
    if (!persistActiveManagement({ touch: !config.resume })) {
      ({ activeManagement, sharedSteps, lastContext, activeFormId } = previous);
      throw Error(storageError || 'No se pudo confirmar el guardado de la gestión. Conservá la pantalla abierta.');
    }
    if (config.markOpen !== false) {
      setActiveSession({ source: 'tra01', id, step: defaultStep, open: true });
    }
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
    const previous = { ...step };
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
    if (!persistActiveManagement()) { Object.assign(step,previous); return false; }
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
    const illnessHeading=shouldShow&&(activeManagement?.reason||lastContext.reason)==='Enfermedad o lesión común';
    olRoot.toggleAttribute('data-ol-illness-heading',illnessHeading);
    box.toggleAttribute('data-ol-heading',illnessHeading);
    let nextRow=document.getElementById('olTra01NextRow');
    if(nextRow){nextRow.hidden=true;nextRow.replaceChildren();}
    box.hidden = !shouldShow;
    if (!shouldShow) return;

    const steps = getSharedSteps();
    const olStep = steps.find(item => item.formId === 'ol01') || null;
    const nextForm = illnessHeading
      ? steps.slice(steps.findIndex(item => item.formId === 'ol01') + 1).find(item => item.kind === 'form' && item.formId && item.state !== 'No corresponde') || null
      : nextPendingFormStep(steps, 'ol01');
    const allFormsPrepared = steps.filter(item => item.kind === 'form' && item.state !== 'No corresponde').every(item => item.done);
    const showSummary = !nextForm || olSummaryOpen;
    const stateLabel = olStep ? (olStep.outputState && olStep.state === 'Preparado' ? `${olStep.state} · ${olStep.outputState}` : olStep.state) : 'En preparación';

    box.innerHTML = `
      <div class="mt2-tra01-next-head">
        <div>
          ${illnessHeading?'<h2 id="adcTra01OlNextTitle" tabindex="-1">Enfermedad o Lesión Común (Formulario OL-01)</h2>':'<h3 id="adcTra01OlNextTitle">¿Qué querés hacer ahora?</h3>'}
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
    if(illnessHeading&&nextForm){
      if(!nextRow){
        nextRow=document.createElement('div');nextRow.id='olTra01NextRow';nextRow.className='mt2-dl01-next-row';
        olRoot.append(nextRow);
      }
      continueBtn.className='mt2-dl01-next-btn';
      continueBtn.innerHTML='<span>Continuar al Siguiente Paso</span><span aria-hidden="true">›</span>';
      nextRow.replaceChildren(continueBtn);nextRow.hidden=false;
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

  const DOC_MOUNTS = [
    { rootId: 'license', mountId: 'licenseTra01Mount', formId: 'dl01', titleId: 'adcTra01TitleLicense' },
    { rootId: 'dj02', mountId: 'dj02Tra01Mount', formId: 'dj02', titleId: 'adcTra01TitleDj02' }
  ];

  function ensureDocMounts() {
    for (const cfg of DOC_MOUNTS) {
      const root = document.getElementById(cfg.rootId);
      if (!root) continue;
      let mount = document.getElementById(cfg.mountId);
      if (!mount) {
        mount = document.createElement('div');
        mount.id = cfg.mountId;
        mount.className = 'doc-tra01-mount';
        mount.hidden = true;
        root.append(mount);
      }
    }
  }

  function syncDocPanels() {
    const longSide = document.getElementById('adcLongTreatmentSide');
    const longActive = Boolean(longSide && !longSide.hidden);
    const reason = activeManagement?.reason || lastContext.reason;
    const hasMgmt = Boolean(activeManagement || lastContext.management);
    for (const cfg of DOC_MOUNTS) {
      const root = document.getElementById(cfg.rootId);
      if (!root) continue;
      ensureDocMounts();
      const mount = document.getElementById(cfg.mountId);
      if (!mount) continue;
      const show = !longActive && activeFormId === cfg.formId && hasMgmt && !(cfg.formId === 'dl01' && reason === 'Enfermedad o lesión común');
      if (show) {
        root.dataset.docTra01 = 'true';
        mount.hidden = false;
        ensure({ container: mount, titleId: cfg.titleId });
        if (cfg.formId === 'dj02') {
          const section = root.querySelector(':scope > section');
          const preview = document.getElementById('dj02Preview');
          const steps = getSharedSteps();
          const idx = steps.findIndex(s => s.formId === 'dj02');
          const nextStep = idx >= 0 ? steps[idx + 1] : null;
          let nextRow = section?.querySelector('[data-dj02-tra01-next-row]');
          if (section && preview && nextStep) {
            if (!nextRow) {
              nextRow = document.createElement('div');
              nextRow.className = 'mt2-dl01-next-row';
              nextRow.dataset.dj02Tra01NextRow = '';
              nextRow.innerHTML = '<button type="button" class="mt2-dl01-next-btn" data-dj02-next-step><span>Continuar al Siguiente Paso</span><span aria-hidden="true">›</span></button>';
              preview.before(nextRow);
            }
            nextRow.hidden = false;
            const btn = nextRow.querySelector('[data-dj02-next-step]');
            btn.onclick = () => openStepById(nextStep.id, btn);
          } else if (nextRow) {
            nextRow.hidden = true;
          }
        }
      } else {
        root.removeAttribute('data-doc-tra01');
        mount.hidden = true;
        if (cfg.formId === 'dj02') {
          const nextRow = root.querySelector('[data-dj02-tra01-next-row]');
          if (nextRow) nextRow.hidden = true;
        }
      }
    }
  }

  function syncOlPanel() {
    const olRoot = document.getElementById('adcOL');
    if (!olRoot) {
      syncDocPanels();
      return;
    }
    const longSide = document.getElementById('adcLongTreatmentSide');
    const longActive = Boolean(longSide && !longSide.hidden);
    const shouldShow = !longActive && ['ol01','nota-pedido'].includes(activeFormId) && Boolean(activeManagement || lastContext.management);
    const mount = ensureOlMount();
    if (!mount) {
      syncDocPanels();
      return;
    }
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
    syncDocPanels();
  }

  function openStepTarget(step, trigger, { resume = false } = {}) {
    if (step.formId) {
      const management = activeManagement || lastContext.management || null;
      const reason = lastContext.reason || management?.reason || 'Enfermedad o lesión común';
      activeFormId = step.formId;
      markFormActivity(step.formId, 'En preparación');
      if (management?.id) {
        management.activeStep = step.formId;
        if (!persistActiveManagement({ touch: !resume })) throw Error('No se pudo guardar el paso actual.');
        setActiveSession({ source: 'tra01', id: management.id, step: step.formId, open: true });
      }
      if (step.formId === 'nota-pedido') {
        openingFromTra01 = true;
        try {
          if(window.adcNavigation?.current?.()!=='ol01'&&!window.adcMT2Documents?.open?.('ol01',{reason,trigger,fromTra01:true,management}))return false;
          activeFormId='nota-pedido';
          if(management){management.activeStep='nota-pedido';if(!persistActiveManagement({touch:!resume}))return false;}
          setActiveSession({source:'tra01',id:management.id,step:'nota-pedido',open:true});
          syncOlPanel();syncAllPanels();openSimpleViewer(step,trigger);return true;
        } finally { openingFromTra01=false; }
      }
      if (step.formId === 'nota-duelo') {
        activeFormId = 'nota-duelo';
        syncOlPanel();
        if (!window.adcDueloNote?.open) throw Error('La nota de duelo no está disponible.');
        openingFromTra01 = true;
        try {
          const ok = window.adcDueloNote.open({ management, trigger });
          syncAllPanels();
          return ok;
        } finally {
          openingFromTra01 = false;
        }
      }
      if (step.formId === 'nota-examen') {
        activeFormId = 'nota-examen';
        syncOlPanel();
        if (!window.adcExamNote?.open) throw Error('La nota de exámenes no está disponible.');
        openingFromTra01 = true;
        try {
          const ok = window.adcExamNote.open({ management, trigger });
          syncAllPanels();
          return ok;
        } finally {
          openingFromTra01 = false;
        }
      }
      if (step.formId === 'dl01' && reason !== 'Enfermedad o lesión común' && window.adcMT2Documents?.openTra01DL01) {
        activeFormId = 'dl01';
        syncOlPanel();
        return window.adcMT2Documents.openTra01DL01({ management, trigger }).then(ok => {
          syncAllPanels();
          return ok;
        });
      }
      if (step.formId === 'dl01' && reason === 'Enfermedad o lesión común') {
        const ws = document.getElementById('adcMT2DL01Workspace');
        if (ws && !ws.hidden && !ws.closest('[hidden], .hide')) {
          ws.scrollIntoView({ behavior: 'smooth', block: 'start' });
          ws.querySelector('h2')?.focus({ preventScroll: true });
          return true;
        }
        if (management?.illnessSnapshot && window.adcMT2Documents?.openIllness) {
          activeFormId = 'dl01';
          syncOlPanel();
          return window.adcMT2Documents.openIllness({ savedSnapshot: management.illnessSnapshot, managementId: management.id }).then(()=>true);
        }
        if (window.adcMT2Documents?.getIllnessDraft?.()) {
          activeFormId = 'dl01';
          syncOlPanel();
          return window.adcMT2Documents.openPendingIllness?.();
        }
      }
      openingFromTra01 = true;
      activeFormId = step.formId;
      try {
        if (window.adcMT2Documents?.open?.(step.formId, { reason, trigger, fromTra01: true, management })) {
          if (step.formId === 'dj01' && typeof window.djRender === 'function') window.djRender();
          syncOlPanel();
          syncAllPanels();
          return true;
        }
        activeFormId = null;
        syncOlPanel();
      } finally {
        openingFromTra01 = false;
      }
      return false;
    }
    if (step.refImage || step.refPdf || step.refText || step.kind !== 'form') {
      openSimpleViewer(step, trigger);
      return true;
    }
  }

  function saveOpenDocument() {
    try {
    if (accountLocked) return false;
    if (window.adcNavigation?.current?.() !== 'ol01') return true;
    window.adcOLSaveDraft?.();
    if (typeof adcOLDraftKey === 'undefined' || adcOLDraftKey === null) return false;
    const draft = JSON.parse((window.adcUserStorage || localStorage).getItem('adc-ol01-draft-'+adcOLDraftKey)||'null');
    const form = document.querySelector('#adcOL form');
    const posts = [...document.querySelectorAll('#adcOLPosts input:checked')].map(input=>input.dataset.postKey);
    if (JSON.stringify(draft?.posts)!==JSON.stringify(posts)) return false;
    if (typeof adcOLFamilyStage!=='undefined' && draft?.stage!==adcOLFamilyStage.value) return false;
    if (typeof adcOLRequestStage!=='undefined' && draft?.requestStage!==adcOLRequestStage.value) return false;
    return Boolean(draft?.values && form && [...form.elements].filter(control=>control.name&&!['post','mode'].includes(control.name)&&!['radio','checkbox'].includes(control.type)).every(control=>String(draft.values[control.name]??'')===control.value));
    } catch { return false; }
  }

  function saveAndExitToHub(statusTarget = null) {
    try {
      if (!saveOpenDocument()) throw Error('No se pudo confirmar el guardado del documento.');
      const saved = activeManagement ? persistActiveManagement() : true;
      if (!saved) {
        if (statusTarget) statusTarget.textContent = 'No se pudo confirmar el guardado en este dispositivo. La gestión permanece abierta para proteger tu trabajo.';
        return false;
      }
      const previousFormId = activeFormId, previousSession = readSession();
      if (!clearOpenSession()) throw Error('No se pudo guardar el cierre de la gestión.');
      let navigated;
      if (window.adcTramiteNavigation?.navigate) {
        navigated = window.adcTramiteNavigation.navigate('guided', { openAssistant: false });
      } else {
        navigated = window.tab?.('tramites2');
        if (navigated !== false) window.adcMT2Tabs?.select?.('guided');
      }
      if (navigated === false) {
        activeFormId = previousFormId;writeSession(previousSession);syncOlPanel();
        throw Error('La salida fue cancelada. La gestión permanece abierta.');
      }
      activeFormId = null;syncOlPanel();
      return true;
    } catch (error) {
      if (statusTarget) statusTarget.textContent = `No se pudo guardar antes de salir. ${error.message || ''}`.trim();
      return false;
    }
  }

  async function resumeManagement(id, source = 'tra01') {
    if (source === 'long') {
      return Boolean(window.adcLongTreatment?.resumeManagement?.(id));
    }
    const db = readStore();
    const record = db.items[id];
    if (!record) return false;
    const resumed = startManagement({
      ...record,
      resume: true,
      title: `${record.reason}${record.requestKind === 'extension' ? ' · Prórroga' : ''}`,
      markOpen: true
    });
    const targetForm = record.activeStep || (record.reason === 'Enfermedad o lesión común' ? 'dl01' : record.reason === 'Duelo' ? 'nota-duelo' : 'ol01');
    if (targetForm === 'dl01' && record.reason === 'Enfermedad o lesión común') {
      if (record.illnessSnapshot && window.adcMT2Documents?.openIllness) {
        await window.adcMT2Documents.openIllness({ savedSnapshot: record.illnessSnapshot, managementId: record.id });
        activeFormId = 'dl01';
        setActiveSession({ source: 'tra01', id: resumed.id, step: 'dl01', open: true });
        return true;
      }
      if (window.adcMT2Documents?.getIllnessDraft?.()) {
        await window.adcMT2Documents.openPendingIllness();
        activeFormId = 'dl01';
        setActiveSession({ source: 'tra01', id: resumed.id, step: 'dl01', open: true });
        return true;
      }
    }
    const targetStep = getSharedSteps().find(item => item.formId === targetForm) || getSharedSteps().find(item => item.formId);
    if (!targetStep) return false;
    return Boolean(await openStepTarget(targetStep, null, { resume: true }));
  }

  function hasOpenSession() {
    const session = readSession();
    if (!session || !session.open || !session.id) return false;
    if (session.source === 'long') {
      return Boolean(window.adcLongTreatment?.listManagements?.()?.some(item => item.id === session.id && item.status !== 'finished'));
    }
    const item = readStore().items[session.id];
    return Boolean(item && item.status !== 'finished');
  }

  async function resumeOpenSession() {
    const session = readSession();
    if (!session || !session.open || !session.id) return false;
    return resumeManagement(session.id, session.source);
  }

  function setManagementFinished(id, finished, source = 'tra01') {
    if (source === 'long') {
      const ok = Boolean(window.adcLongTreatment?.setFinished?.(id, finished));
      if (ok && finished) {
        const s = readSession();
        if (s?.source === 'long' && s.id === id) clearOpenSession();
      }
      if (ok) notifyGestionesChange();
      return ok;
    }
    const db = readStore();
    const item = db.items[id];
    if (!item) return false;
    item.status = finished ? 'finished' : 'active';
    item.finishedAt = finished ? new Date().toISOString() : null;
    item.updatedAt = new Date().toISOString();
    const ok = writeStore(db);
    if (ok) {
      if (activeManagement?.id === id) Object.assign(activeManagement,{status:item.status,finishedAt:item.finishedAt,updatedAt:item.updatedAt});
      const session = readSession();
      if (finished && session?.source === 'tra01' && session.id === id) clearOpenSession();
      notifyGestionesChange();
      syncAllPanels();
    }
    return ok;
  }

  function deleteManagement(id, source = 'tra01') {
    if (source === 'long') {
      const removed = window.adcLongTreatment?.deleteManagement?.(id) || null;
      if (removed) {
        const s = readSession();
        if (s?.source === 'long' && s.id === id) writeSession(null);
        notifyGestionesChange();
      }
      return removed ? { source: 'long', record: removed, scope: window.adcUserStorage?.scope?.() ?? null } : null;
    }
    const db = readStore();
    const existing = db.items[id];
    if (!existing) return null;
    const backup = structuredClone(existing);
    delete db.items[id];
    if (db.activeId === id) db.activeId = null;
    if (!writeStore(db)) return null;
    if (activeManagement?.id === id) {
      activeManagement = null;
      activeFormId = null;
      syncOlPanel();
    }
    const s = readSession();
    if (s?.source === 'tra01' && s.id === id) writeSession(null);
    notifyGestionesChange();
    return { source: 'tra01', record: backup, scope: window.adcUserStorage?.scope?.() ?? null };
  }

  function restoreManagement(snapshot) {
    if (accountLocked || !snapshot?.record || snapshot.scope !== (window.adcUserStorage?.scope?.() ?? null)) return false;
    if (snapshot.source === 'long') {
      const ok = Boolean(window.adcLongTreatment?.restoreManagement?.(snapshot.record));
      if (ok) notifyGestionesChange();
      return ok;
    }
    const db = readStore();
    if (db.items[snapshot.record.id]) return false;
    db.items[snapshot.record.id] = structuredClone(snapshot.record);
    const ok = writeStore(db);
    if (ok) notifyGestionesChange();
    return ok;
  }

  function findSimilarActive(reason, institutionId = '') {
    const all = listAllUnified().filter(item => item.status !== 'finished');
    const targetInst = String(institutionId || '');
    return all.find(item => item.reason === reason && (!targetInst || String(item.institutionId || '') === targetInst)) || null;
  }

  function listAllUnified() {
    const traItems = Object.values(readStore().items).map(item => {
      const steps = Array.isArray(item.steps) ? item.steps : [];
      const applicable = countableSteps(steps);
      const completed = applicable.filter(s => s.done).length;
      const total = applicable.length;
      const percent = total ? Math.round((completed / total) * 100) : 0;
      const stepObj = steps.find(s => s.formId === item.activeStep || s.id === item.activeStep);
      return {
        id: item.id,
        source: 'tra01',
        reason: item.reason || 'Trámite docente',
        title: `${item.reason || 'Trámite'}${item.period ? ` · ${item.period}` : item.requestKind === 'extension' ? ' · Prórroga' : ''}`,
        institutionId: String(item.institutionId || ''),
        institutionName: item.institutionName || 'Institución pendiente',
        period: item.period || '',
        requestKind: item.requestKind || 'first',
        activeStep: item.activeStep || 'ol01',
        activeStepLabel: stepObj?.code || stepObj?.label || (item.activeStep || '').toUpperCase(),
        completedSteps: completed,
        totalSteps: total,
        percent,
        status: item.status === 'finished' ? 'finished' : 'active',
        preparationState: item.preparationState || (total && completed === total ? 'Documentación preparada' : 'En preparación'),
        updatedAt: item.updatedAt || new Date(0).toISOString()
      };
    });
    const longItems = window.adcLongTreatment?.listManagements?.() || [];
    return [...traItems, ...longItems].sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')));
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
        <ul class="mt2-tra01-list" data-tra01-list></ul>
        <div class="mt2-tra01-bundle-launch">
          <button type="button" class="mt2-tra01-bundle-btn" data-tra01-download-all>
            <span class="mt2-tra01-bundle-btn-icons" aria-hidden="true">${ICONS.accDownload}${ICONS.accPrint}</span>
            <span>Descargar/Imprimir Todo</span>
          </button>
        </div>
        <div class="mt2-tra01-footer-actions">
          <button type="button" class="mt2-tra01-exit-btn" data-tra01-save-exit>Guardar y Volver a Mis Trámites Comenzados</button>
          <p class="mt2-tra01-exit-status" data-tra01-exit-status role="status" aria-live="polite"></p>
        </div>`;

      panel.addEventListener('click', event => {
        const bundleBtn = event.target.closest('[data-tra01-download-all]');
        if (bundleBtn) {
          openBundleDialog({ panel, trigger: bundleBtn });
          return;
        }
        const exitBtn = event.target.closest('[data-tra01-save-exit]');
        if (exitBtn) {
          const statusEl = panel.querySelector('[data-tra01-exit-status]');
          if (statusEl) statusEl.textContent = '';
          if (panel._tra01SaveExit) panel._tra01SaveExit(statusEl);
          else saveAndExitToHub(statusEl);
          return;
        }
        const toggle = event.target.closest('[data-tra01-step-toggle]');
        if (toggle) {
          const step = scopedSteps().find(item => item.id === toggle.dataset.tra01StepToggle);
          if (!step) return;
          if (workflow) {
            workflow.toggle(step);
          } else {
            const previous = { ...step };
            if (step.kind === 'form') {
              step.done = !step.done;
              step.state = step.done ? 'Preparado' : (step.outputState || 'Pendiente');
            } else {
              step.done = !step.done;
              step.state = step.done ? 'Confirmado por el docente' : 'Pendiente';
            }
            if (!persistActiveManagement()) {
              Object.assign(step,previous);
              panel.querySelector('[data-tra01-exit-status]').textContent='No se pudo guardar el avance. Intentá nuevamente.';
              return;
            }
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
            else {
              const report = error => { panel.querySelector('[data-tra01-exit-status]').textContent=error.message||'No se pudo abrir el paso.'; };
              try { const result=openStepTarget(step,openBtn);if(result?.catch)result.catch(report); } catch(error) { report(error); }
            }
          }
        }
      });
    }

    mountedPanels.add(panel);
    panel._tra01Steps = steps;
    panel._tra01ScopedSteps = scopedSteps;
    panel._tra01Workflow = workflow || null;
    panel._tra01Context = workflow ? context : null;
    panel._tra01SaveExit = workflow?.saveAndExit || null;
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
        const stepNumber=!workflow&&['Prórroga de licencia por razones de salud','Duelo'].includes(panelContext.reason)?String(currentSteps.indexOf(item)+1).padStart(2,'0')+' - ':'';
        rowBtn.querySelector('strong').textContent = stepNumber+item.label;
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

  let bundleDialog = null, bundleBody = null, bundleTrigger = null, bundleBusy = false, suppressBundleClose = false, capturingBundlePdf = false;
  const bundleSlug = text => String(text || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48) || 'documento';
  const bundleWait = ms => new Promise(resolve => setTimeout(resolve, ms));
  async function bundlePoll(check, timeout = 7000) {
    let elapsed = 0;
    for (;;) {
      const value = check();
      if (value) return value;
      if (elapsed >= timeout) return null;
      await bundleWait(140);
      elapsed += 140;
    }
  }
  function ensureBundleDialog() {
    if (bundleDialog && bundleDialog.isConnected) return bundleDialog;
    bundleDialog = document.createElement('dialog');
    bundleDialog.className = 'mt2-tra01-bundle-dialog';
    bundleDialog.setAttribute('aria-labelledby', 'adcTra01BundleTitle');
    bundleBody = document.createElement('div');
    bundleBody.className = 'mt2-tra01-bundle-body';
    bundleDialog.append(bundleBody);
    bundleDialog.addEventListener('click', event => {
      if (event.target === bundleDialog && !bundleBusy) bundleDialog.close();
    });
    bundleDialog.addEventListener('close', () => {
      if (suppressBundleClose) { suppressBundleClose = false; return; }
      const t = bundleTrigger;
      bundleTrigger = null;
      t?.focus?.({ preventScroll: true });
    });
    document.body.append(bundleDialog);
    return bundleDialog;
  }
  async function withBundleModalClosed(fn) {
    const wasOpen = Boolean(bundleDialog?.open);
    if (wasOpen) {
      suppressBundleClose = true;
      bundleDialog.close();
    }
    let keepClosed = false;
    try {
      return await fn({ leaveClosed: () => { keepClosed = true; } });
    } finally {
      if (wasOpen && !keepClosed && bundleDialog && !bundleDialog.open) bundleDialog.showModal();
    }
  }
  function triggerBundleDownload(bytes, filename, mime = 'application/pdf') {
    const url = URL.createObjectURL(new Blob([bytes], { type: mime }));
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }
  async function printBundlePdfBytes(bytes) {
    const frame = document.createElement('iframe');
    frame.className = 'adc-long-print-frame';
    frame.title = 'Impresión de documento';
    frame.setAttribute('aria-hidden', 'true');
    document.body.append(frame);
    const dummyBtn = document.createElement('button');
    const dummyStatus = document.createElement('p');
    const token = {};
    try {
      if (typeof window.adcDL01ShowPreview === 'function') {
        const ok = await window.adcDL01ShowPreview(frame, bytes, token, dummyBtn, dummyStatus, { isCurrent: () => frame.isConnected });
        if (!ok) throw Error(dummyStatus.textContent || 'No se pudo preparar la vista de impresión.');
        dummyBtn.click();
        if (/No se pudo iniciar/i.test(dummyStatus.textContent || '')) throw Error(dummyStatus.textContent);
      } else {
        const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
        await new Promise((resolve, reject) => {
          const timer = setTimeout(() => reject(Error('Tiempo agotado al preparar impresión.')), 8000);
          frame.onload = () => {
            clearTimeout(timer);
            try { frame.contentWindow.focus(); frame.contentWindow.print(); resolve(); } catch (err) { reject(err); }
          };
          frame.src = url;
        });
        setTimeout(() => URL.revokeObjectURL(url), 60000);
      }
    } finally {
      setTimeout(() => frame.remove(), 60000);
    }
  }
  async function buildDj02PdfBytes(management) {
    if (!window.PDFLib) throw Error('La biblioteca PDF no está disponible.');
    if (typeof window.dj02Open === 'function') window.dj02Open();
    const { PDFDocument, StandardFonts, rgb } = window.PDFLib;
    const W = 1008.12, H = 612.12, sx = W / 1311, sy = H / 796;
    let pdf, page;
    if (typeof dj02Image === 'string' && dj02Image.startsWith('data:image/png;base64,')) {
      pdf = await PDFDocument.create();
      page = pdf.addPage([W, H]);
      const png = await pdf.embedPng(dj02Image);
      page.drawImage(png, { x: 0, y: 0, width: W, height: H });
    } else {
      const res = await fetch('assets/formularios/DJ-02.pdf');
      if (!res.ok) throw Error('No se pudo cargar la plantilla DJ-02.');
      pdf = await PDFDocument.load(await res.arrayBuffer());
      page = pdf.getPage(0);
    }
    const font = await pdf.embedFont(StandardFonts.HelveticaBold);
    const ink = rgb(0.05, 0.05, 0.05);
    const clean = v => String(v ?? '').normalize('NFC').replace(/[^\x20-\x7E\xA0-\xFF]/g, ' ').replace(/\s+/g, ' ').trim();
    const drawFittedBox = (bx, by, bw, bh, rawText, maxPt = 10, minPt = 5.5) => {
      const text = clean(rawText);
      if (!text) return;
      const x = bx * sx + 1.5, w = Math.max(8, bw * sx - 3), h = Math.max(6, bh * sy - 1.5);
      const bottom = H - (by + bh) * sy;
      for (let sz = maxPt; sz >= minPt; sz -= 0.5) {
        if (font.widthOfTextAtSize(text, sz) <= w) {
          const ty = bottom + Math.max(1, (h - sz * 0.78) / 2);
          page.drawText(text, { x, y: ty, size: sz, font, color: ink });
          return;
        }
      }
      const words = text.split(' ');
      let line1 = '', line2 = '';
      for (const word of words) {
        const trial = line1 ? `${line1} ${word}` : word;
        if (!line2 && font.widthOfTextAtSize(trial, minPt) <= w) line1 = trial;
        else line2 = line2 ? `${line2} ${word}` : word;
      }
      if (!line1) { line1 = text; line2 = ''; }
      while (line1.length > 3 && font.widthOfTextAtSize(line1, minPt) > w) line1 = line1.slice(0, -1);
      if (line2) {
        while (line2.length > 3 && font.widthOfTextAtSize(line2, minPt) > w) line2 = `${line2.slice(0, -2)}…`;
        const lead = minPt * 1.08;
        const startY = bottom + Math.max(1, (h + lead - minPt * 0.78) / 2);
        page.drawText(line1, { x, y: startY, size: minPt, font, color: ink });
        page.drawText(line2, { x, y: Math.max(bottom + 0.5, startY - lead), size: minPt, font, color: ink });
      } else {
        page.drawText(line1, { x, y: bottom + Math.max(1, (h - minPt * 0.78) / 2), size: minPt, font, color: ink });
      }
    };
    const coords = typeof dj02Coords === 'object' && dj02Coords ? dj02Coords : {};
    for (const [key, box] of Object.entries(coords)) {
      let raw = typeof dj02Val === 'function' ? dj02Val(key) : '';
      if (key === 'Presentada' && !String(raw || '').trim()) raw = management?.institutionName || '';
      const val = ['Dni', 'Registro', 'Clase'].includes(key) && typeof adcPersonalFormat === 'function'
        ? adcPersonalFormat(raw, key === 'Clase' ? 'perfilClase' : key)
        : raw;
      if (val) drawFittedBox(box[0], box[1], box[2], box[3], val, 10, 5.5);
    }
    const rows = typeof dj02Records !== 'undefined' && Array.isArray(dj02Records) ? dj02Records : [];
    const colX = typeof dj02ColX !== 'undefined' ? dj02ColX : [];
    const rowY = typeof dj02Y !== 'undefined' ? dj02Y : [];
    const rowKeys = ['articulo', 'inciso', 'motivo', 'desde', 'hasta', 'disposicion', 'unidad'];
    for (let i = 0; i < Math.min(14, rows.length, Math.max(0, rowY.length - 1)); i++) {
      const rec = rows[i] || {};
      rowKeys.forEach((k, j) => {
        if (j + 1 >= colX.length) return;
        let v = rec[k] || '';
        if ((k === 'desde' || k === 'hasta') && typeof dj02Date === 'function') v = dj02Date(v);
        if (v) drawFittedBox(colX[j] + 2, rowY[i] + 2, colX[j + 1] - colX[j] - 4, rowY[i + 1] - rowY[i] - 4, v, 8.5, 5.2);
      });
    }
    return pdf.save();
  }
  async function restoreStandardStepView(previousStepId, management, reason) {
    if (!previousStepId) return;
    openingFromTra01 = true;
    try {
      activeFormId = previousStepId;
      if (management) management.activeStep = previousStepId;
      if(previousStepId==='nota-pedido'){
        window.adcMT2Documents?.open?.('ol01',{reason,fromTra01:true,management});
        activeFormId='nota-pedido';if(management)management.activeStep='nota-pedido';
      } else if (previousStepId === 'nota-duelo' && window.adcDueloNote?.open) {
        window.adcDueloNote.open({ management });
      } else if (previousStepId === 'nota-examen' && window.adcExamNote?.open) {
        window.adcExamNote.open({ management });
      } else if (previousStepId === 'dl01') {
        if (reason === 'Enfermedad o lesión común') {
          if (management?.illnessSnapshot && window.adcMT2Documents?.openIllness) {
            await window.adcMT2Documents.openIllness({ savedSnapshot: management.illnessSnapshot, managementId: management.id });
          } else {
            await window.adcMT2Documents?.openPendingIllness?.();
          }
        } else if (window.adcMT2Documents?.openTra01DL01) {
          await window.adcMT2Documents.openTra01DL01({ management });
        }
      } else {
        window.adcMT2Documents?.open?.(previousStepId, { reason, trigger: null, fromTra01: true, management });
        if (previousStepId === 'dj01' && typeof window.djRender === 'function') window.djRender();
      }
      syncOlPanel();
      syncAllPanels();
    } finally {
      openingFromTra01 = false;
    }
  }
  async function captureStandardDomFormPdf(formId, management, reason, { leaveClosed, restore = true } = {}) {
    const currentNav = window.adcNavigation?.current?.();
    const alreadyOpen = (formId === 'ol01' && currentNav === 'ol01') || (formId === 'dj01' && currentNav === 'dj');
    const prevStepId = activeFormId || management?.activeStep || (document.body.dataset.adcMt2Document === 'dl01' ? 'dl01' : null);
    let stayOnForm = false;
    capturingBundlePdf = true;
    openingFromTra01 = true;
    try {
      if (!alreadyOpen) {
        const opened = window.adcMT2Documents?.open?.(formId, { reason, trigger: null, fromTra01: true, management });
        if (!opened) throw Error(`No se pudo abrir ${formId.toUpperCase()} para recopilar el PDF.`);
        if (formId === 'dj01' && typeof window.djRender === 'function') window.djRender();
      }
      if (formId === 'ol01') {
        const sel = '#adcOLPreview a[download]';
        const before = document.querySelector(sel)?.href || '';
        const statusEl = document.getElementById('adcOLStatus');
        const beforeMsg = statusEl?.textContent || '';
        const trigger = document.querySelector('#adcOL button[data-ol-action=preview]') || document.querySelector('button[form="adcOLForm"][type="submit"]');
        if (!trigger) throw Error('OL-01 no está disponible.');
        let warningAccepted = false;
        trigger.click();
        const outcome = await bundlePoll(() => {
          const a = document.querySelector(sel);
          if (a && a.href && a.href !== before) return { ok: true, href: a.href };
          const pendingCard = [...document.querySelectorAll('.adc-pending-card:not([hidden])')].find(el => !el.open || el.open);
          if (pendingCard) {
            const proceedBtn = [...pendingCard.querySelectorAll('button')].find(b => /seguir de todos modos/i.test(b.textContent || ''));
            if (proceedBtn && !warningAccepted) {
              warningAccepted = true;
              proceedBtn.click();
              return null;
            }
            const items = [...pendingCard.querySelectorAll('ol li > button:first-child')].map(b => b.textContent.trim()).filter(Boolean);
            const noteText = pendingCard.querySelector('p')?.textContent?.trim() || '';
            const detail = items.length ? `Completá en OL-01: ${items.slice(0, 3).join(', ')}` : (noteText || 'OL-01 tiene campos obligatorios pendientes.');
            return { ok: false, msg: detail };
          }
          const curMsg = (statusEl?.textContent || '').trim();
          if (curMsg && curMsg !== beforeMsg && !/preparando|lista|encuadre disponible/i.test(curMsg)) return { ok: false, msg: curMsg };
          return null;
        }, 6500);
        if (!outcome?.ok) {
          if (typeof adcOLGuided !== 'undefined') adcOLGuided?.cancel?.();
          throw Error(outcome?.msg || 'OL-01 requiere completar datos pendientes.');
        }
        return new Uint8Array(await (await fetch(outcome.href)).arrayBuffer());
      }
      if (window.adcDJ01Validation?.confirm) {
        const decision = await window.adcDJ01Validation.confirm('download');
        if (decision === 'correct') {
          stayOnForm = true;
          leaveClosed?.();
          throw Error('Se abrió DJ-01 para corregir los campos indicados.');
        }
        if (decision !== true) throw Error('Se canceló la generación de DJ-01.');
      }
      if (!window.adcDJ01Casilleros?.buildPdf) throw Error('El generador PDF de DJ-01 no está disponible.');
      return await window.adcDJ01Casilleros.buildPdf();
    } finally {
      document.querySelector('.dj01-validation-backdrop:not([hidden]) [data-dj-validation-cancel]')?.click();
      capturingBundlePdf = false;
      openingFromTra01 = false;
      if (restore && !alreadyOpen && !stayOnForm && prevStepId) {
        await restoreStandardStepView(prevStepId, management, reason);
      }
    }
  }
  function standardBundleFileForStep(step, schoolName) {
    if (step.formId === 'nota-pedido') return 'Nota-pedido-de-licencia.pdf';
    const schoolSlug = bundleSlug(schoolName || 'licencia');
    if (step.formId === 'dl01') return `DL-01_${schoolSlug}.pdf`;
    if (step.formId === 'ol01') return 'OL-01_solicitud-de-licencia.pdf';
    if (step.formId === 'dj01') return 'DJ-01_cargos-y-horarios.pdf';
    if (step.formId === 'dj02') return 'DJ-02_declaracion-jurada-licencias.pdf';
    if (step.formId === 'nota-duelo') return 'Nota-solicitud-licencia-duelo.pdf';
    if (step.formId === 'nota-examen') return 'Nota-solicitud-licencia-examenes.pdf';
    return `${bundleSlug(step.code || step.label)}.pdf`;
  }
  function collectStandardBundleItems(stepsList) {
    const management = activeManagement || lastContext.management || null;
    const schoolName = management?.institutionName || lastContext.institutionName || '';
    return stepsList
      .filter(step => step.kind === 'form' && step.state !== 'No corresponde')
      .map(step => ({
        id: step.id,
        kind: step.formId || step.id,
        formId: step.formId || step.id,
        label: step.label,
        file: standardBundleFileForStep(step, schoolName),
        ready: Boolean(step.done || step.state === 'Preparado')
      }));
  }
  async function buildStandardItemBytes(item) {
    await window.adcSchoolObligation?.savePending?.();
    saveOpenDocument();
    const management = activeManagement || lastContext.management || null;
    const reason = management?.reason || lastContext.reason || 'Enfermedad o lesión común';
    if(item.formId==='nota-pedido')return buildRequestNotePdf(management);
    if (item.formId === 'dl01') {
      if (!window.adcMT2Documents?.buildTra01DL01Pdf) throw Error('El generador de DL-01 no está disponible.');
      return window.adcMT2Documents.buildTra01DL01Pdf({ management });
    }
    if (item.formId === 'nota-duelo') {
      if (!window.adcDueloNote?.buildPdf) throw Error('El generador de la nota de duelo no está disponible.');
      return window.adcDueloNote.buildPdf(management);
    }
    if (item.formId === 'nota-examen') {
      if (!window.adcExamNote?.buildPdf) throw Error('El generador de la nota no está disponible.');
      return window.adcExamNote.buildPdf(management);
    }
    if (item.formId === 'dj02') {
      return buildDj02PdfBytes(management);
    }
    if (item.formId === 'ol01' || item.formId === 'dj01') {
      return withBundleModalClosed(ctx => captureStandardDomFormPdf(item.formId, management, reason, ctx));
    }
    throw Error(`Formulario no soportado para exportación directa (${item.label}).`);
  }
  function openBundleDialog({ panel, trigger = document.activeElement } = {}) {
    const wf = panel?._tra01Workflow || null;
    const stepsGetter = panel?._tra01ScopedSteps || getSharedSteps;
    const items = wf?.bundle?.items ? wf.bundle.items() : collectStandardBundleItems(stepsGetter());
    const dialog = ensureBundleDialog();
    bundleTrigger = trigger;
    bundleBody.replaceChildren();

    const management = activeManagement || lastContext.management || null;
    const procTitle = wf?.bundle?.title?.() || wf?.subtitle || management?.reason || lastContext.reason || 'Mi trámite paso a paso';
    const instName = wf?.institution?.name?.() || management?.institutionName || lastContext.institutionName || '';

    const head = document.createElement('div');
    head.className = 'mt2-tra01-bundle-head';
    const headCopy = document.createElement('div');
    headCopy.className = 'mt2-tra01-bundle-head-copy';
    const h2 = document.createElement('h2');
    h2.id = 'adcTra01BundleTitle';
    h2.textContent = 'Descargar/Imprimir Todo';
    const sub = document.createElement('p');
    sub.textContent = [procTitle, instName].filter(Boolean).join(' · ');
    const hint = document.createElement('small');
    hint.textContent = 'Descargá o imprimí cada archivo individualmente desde los íconos de la derecha, o bajalos juntos en ZIP.';
    headCopy.append(h2, sub, hint);
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'mt2-tra01-bundle-close';
    closeBtn.setAttribute('aria-label', 'Cerrar ventana');
    closeBtn.textContent = '×';
    closeBtn.onclick = () => { if (!bundleBusy) dialog.close(); };
    head.append(headCopy, closeBtn);

    const list = document.createElement('ul');
    list.className = 'mt2-tra01-bundle-list';

    const setDisabledAll = val => {
      for (const b of dialog.querySelectorAll('[data-bundle-action],[data-bundle-zip],.mt2-tra01-bundle-close')) b.disabled = val;
    };

    const previewBundlePdfBytes = (bytes, title) => {
      const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
      const dlg = document.createElement('dialog');
      dlg.className = 'mt2-tra01-ref-dialog';
      dlg.setAttribute('aria-label', `Vista previa · ${title}`);
      const head = document.createElement('div');
      head.className = 'mt2-tra01-ref-head';
      const heading = document.createElement('div');
      heading.className = 'mt2-tra01-ref-heading';
      const h3 = document.createElement('h3');
      h3.textContent = title;
      const cap = document.createElement('p');
      cap.className = 'mt2-tra01-ref-caption';
      cap.textContent = 'Vista previa del PDF generado en ADC';
      heading.append(h3, cap);
      const closeBtn = document.createElement('button');
      closeBtn.type = 'button';
      closeBtn.className = 'mt2-dialog-close';
      closeBtn.setAttribute('aria-label', 'Cerrar vista previa');
      closeBtn.textContent = '×';
      closeBtn.onclick = () => dlg.close();
      head.append(heading, closeBtn);
      const stage = document.createElement('div');
      stage.className = 'mt2-tra01-ref-stage';
      const frame = document.createElement('iframe');
      frame.className = 'mt2-tra01-ref-pdf';
      frame.title = `Vista previa de ${title}`;
      frame.src = url;
      stage.append(frame);
      dlg.append(head, stage);
      dlg.addEventListener('close', () => {
        URL.revokeObjectURL(url);
        dlg.remove();
      }, { once: true });
      document.body.append(dlg);
      dlg.showModal();
    };

    const runSingle = async (item, action, rowStatus) => {
      if (bundleBusy) return;
      bundleBusy = true;
      setDisabledAll(true);
      rowStatus.textContent = action === 'print' ? 'Preparando impresión…' : action === 'preview' ? 'Preparando vista previa…' : 'Preparando archivo…';
      try {
        const bytes = wf?.bundle?.buildBytes
          ? await wf.bundle.buildBytes(item, { withModalClosed: withBundleModalClosed })
          : await buildStandardItemBytes(item);
        if (action === 'preview') {
          previewBundlePdfBytes(bytes, item.label);
          rowStatus.textContent = `Vista previa abierta · ${item.file}`;
        } else if (action === 'download') {
          triggerBundleDownload(bytes, item.file);
          if (!wf && item.formId) markFormActivity(item.formId, 'Descarga iniciada');
          rowStatus.textContent = `Descarga iniciada · ${item.file}`;
        } else {
          await printBundlePdfBytes(bytes);
          if (!wf && item.formId) markFormActivity(item.formId, 'Impresión solicitada');
          rowStatus.textContent = 'Diálogo de impresión solicitado.';
        }
      } catch (error) {
        rowStatus.textContent = `No se pudo ${action === 'print' ? 'imprimir' : action === 'preview' ? 'previsualizar' : 'descargar'}: ${error.message || error}`;
      } finally {
        bundleBusy = false;
        setDisabledAll(false);
      }
    };

    for (const item of items) {
      const li = document.createElement('li');
      li.className = `mt2-tra01-bundle-row ${item.ready ? 'is-ready' : 'is-preparing'}`;
      li.dataset.bundleItem = item.id;
      li.dataset.bundleReady = String(Boolean(item.ready));

      const info = document.createElement('div');
      info.className = 'mt2-tra01-bundle-info';
      const titleEl = document.createElement('strong');
      titleEl.textContent = item.label;

      const stateRow = document.createElement('div');
      stateRow.className = 'mt2-tra01-bundle-state-row';
      const stateBadge = document.createElement('span');
      stateBadge.className = `mt2-tra01-bundle-badge ${item.ready ? 'is-ready' : 'is-preparing'}`;
      stateBadge.dataset.bundleStateLabel = '';
      stateBadge.textContent = item.ready ? 'Listo' : 'En preparación';
      const bar = document.createElement('div');
      bar.className = `mt2-tra01-bundle-bar ${item.ready ? 'is-ready' : 'is-preparing'}`;
      bar.setAttribute('aria-hidden', 'true');
      const barFill = document.createElement('span');
      barFill.className = 'mt2-tra01-bundle-bar-fill';
      bar.append(barFill);
      stateRow.append(stateBadge, bar);

      const rowStatus = document.createElement('small');
      rowStatus.className = 'mt2-tra01-bundle-row-status';
      rowStatus.setAttribute('role', 'status');

      info.append(titleEl, stateRow, rowStatus);

      const actions = document.createElement('div');
      actions.className = 'mt2-tra01-bundle-actions';
      for (const [act, iconSvg, actLabel] of [['preview', ICONS.accPreview, 'Vista previa'], ['download', ICONS.accDownload, 'Descargar'], ['print', ICONS.accPrint, 'Imprimir']]) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = `mt2-tra01-bundle-icon-btn is-${act}`;
        b.dataset.bundleAction = act;
        b.dataset.bundleFor = item.id;
        b.title = actLabel;
        b.setAttribute('aria-label', `${actLabel} ${item.label}`);
        b.innerHTML = iconSvg;
        b.onclick = () => runSingle(item, act, rowStatus);
        actions.append(b);
      }

      li.append(info, actions);
      list.append(li);
    }

    const zipStatus = document.createElement('p');
    zipStatus.className = 'mt2-tra01-bundle-zip-status';
    zipStatus.dataset.bundleZipStatus = '';
    zipStatus.setAttribute('role', 'status');
    zipStatus.setAttribute('aria-live', 'polite');

    const zipBtn = document.createElement('button');
    zipBtn.type = 'button';
    zipBtn.className = 'mt2-tra01-bundle-zip';
    zipBtn.dataset.bundleZip = '';
    zipBtn.innerHTML = `${ICONS.accDownload}<span>Bajar todo como ZIP</span>`;
    zipBtn.onclick = async () => {
      if (bundleBusy) return;
      if (!window.adcZipStore?.build) {
        zipStatus.textContent = 'El empaquetador ZIP no está disponible.';
        return;
      }
      bundleBusy = true;
      setDisabledAll(true);
      const files = [], omitted = [];
      try {
        const currentItems = wf?.bundle?.items ? wf.bundle.items() : collectStandardBundleItems(stepsGetter());
        const directItems = currentItems.filter(it => it.kind !== 'ol01' && it.kind !== 'dj01');
        const domItems = currentItems.filter(it => it.kind === 'ol01' || it.kind === 'dj01');
        for (const it of directItems) {
          zipStatus.textContent = `Preparando ${it.file}…`;
          try {
            const bytes = wf?.bundle?.buildBytes
              ? await wf.bundle.buildBytes(it, { withModalClosed: withBundleModalClosed })
              : await buildStandardItemBytes(it);
            files.push({ name: it.file, data: bytes });
            if (!wf && it.formId) markFormActivity(it.formId, 'Descarga iniciada');
          } catch (err) {
            omitted.push(`${it.label} (${err.message || err})`);
          }
        }
        if (domItems.length) {
          zipStatus.textContent = 'Recopilando formularios adicionales…';
          if (wf?.bundle?.buildBytes) {
            for (const it of domItems) {
              try {
                const bytes = await wf.bundle.buildBytes(it, { withModalClosed: withBundleModalClosed });
                files.push({ name: it.file, data: bytes });
              } catch (err) {
                omitted.push(`${it.label} (${err.message || err})`);
              }
            }
          } else {
            const m = activeManagement || lastContext.management || null;
            const rsn = m?.reason || lastContext.reason || 'Enfermedad o lesión común';
            const prevStepId = activeFormId || m?.activeStep || (document.body.dataset.adcMt2Document === 'dl01' ? 'dl01' : null);
            const prevNav = window.adcNavigation?.current?.();
            await withBundleModalClosed(async ctx => {
              let leftForCorrection = false;
              try {
                for (const it of domItems) {
                  try {
                    const bytes = await captureStandardDomFormPdf(it.formId, m, rsn, {
                      restore: false,
                      leaveClosed: () => { leftForCorrection = true; ctx.leaveClosed(); }
                    });
                    files.push({ name: it.file, data: bytes });
                    if (it.formId) markFormActivity(it.formId, 'Descarga iniciada');
                  } catch (err) {
                    omitted.push(`${it.label} (${err.message || err})`);
                    if (leftForCorrection) break;
                  }
                }
              } finally {
                if (!leftForCorrection && prevStepId && window.adcNavigation?.current?.() !== prevNav) {
                  await restoreStandardStepView(prevStepId, m, rsn);
                }
              }
            });
          }
        }
        if (!files.length) throw Error(omitted[0] || 'No se pudo generar ningún archivo.');
        const order = currentItems.map(it => it.file);
        files.sort((a, b) => order.indexOf(a.name) - order.indexOf(b.name));
        const zipBase = wf?.bundle?.zipBase?.() || bundleSlug(procTitle);
        const zipName = `${zipBase}_${new Date().toISOString().slice(0, 10)}.zip`;
        triggerBundleDownload(window.adcZipStore.build(files), zipName, 'application/zip');
        zipStatus.textContent = `ZIP generado con ${files.length} de ${currentItems.length} archivo(s).${omitted.length ? ` No incluidos: ${omitted.join(' · ')}` : ''}`;
      } catch (error) {
        zipStatus.textContent = `No se pudo generar el ZIP: ${error.message || error}`;
      } finally {
        bundleBusy = false;
        setDisabledAll(false);
      }
    };

    const foot = document.createElement('div');
    foot.className = 'mt2-tra01-bundle-foot';
    foot.append(zipBtn, zipStatus);

    bundleBody.append(head, list, foot);
    if (!dialog.open) dialog.showModal();
    return true;
  }

  let navHookBound = false;
  function bindNavigationReset() {
    if (navHookBound || !window.adcNavigation?.onNavigate) return;
    navHookBound = true;
    window.adcNavigation.onNavigate(next => {
      if (openingFromTra01) return;
      if (activeFormId && !((next === 'ol01' && ['ol01','nota-pedido'].includes(activeFormId)) || (next === 'dj' && activeFormId === 'dj01') || (next === 'license' && activeFormId === 'dl01') || (next === 'dj02' && activeFormId === 'dj02') || (next === 'tramites2' && (activeFormId === 'dl01' || activeFormId === 'nota-examen' || activeFormId === 'nota-duelo')))) {
        activeFormId = null;
        syncOlPanel();
        if (next === 'dj' && typeof window.djRender === 'function') window.djRender();
      }
    });
  }
  bindNavigationReset();
  window.addEventListener('adc:account-locked',()=>{accountLocked=true;activeManagement=null;activeFormId=null;sharedSteps=null;lastContext={};if(bundleDialog?.open){suppressBundleClose=true;bundleDialog.close();}bundleBody?.replaceChildren();syncOlPanel();for(const panel of mountedPanels){panel.hidden=true;panel.replaceChildren();}mountedPanels.clear();notifyGestionesChange();});
  window.addEventListener('adc:ol01-output', event => {
    if (capturingBundlePdf) return;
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
    ensureDocMounts();
    ensureOlNextBox();
  }, { once: true });

  function openStepById(id, trigger = null) {
    const step = getSharedSteps().find(item => item.id === id || item.formId === id);
    if (!step) return false;
    return openStepTarget(step, trigger);
  }

  function getDocumentValues(docId) {
    return structuredClone(activeManagement?.documents?.[docId]?.values || {});
  }

  function updateDocumentValues(docId, values) {
    if (!activeManagement?.id || !docId) return false;
    const prevDocs = activeManagement.documents;
    activeManagement.documents = {
      ...(prevDocs || {}),
      [docId]: { values: { ...values }, updatedAt: new Date().toISOString() }
    };
    if (!persistActiveManagement()) {
      activeManagement.documents = prevDocs;
      return false;
    }
    return true;
  }

  window.adcTra01Panel = Object.freeze({
    // Consulta de definiciones, sin abrir gestiones ni leer datos docentes.
    getDefinition(reason, requestKind = 'first') {
      if (!['Enfermedad o lesión común','Exámenes','Duelo','Inasistencias (justificada)','Enfermedad de un miembro del grupo familiar','Prórroga de licencia por razones de salud'].includes(reason)) return null;
      return structuredClone(buildBlueprintSteps(reason, requestKind));
    },
    changeInstitution,
    ensure,
    resetSteps,
    openSimpleViewer,
    openStepById,
    getDocumentValues,
    updateDocumentValues,
    startManagement,
    markFormActivity,
    syncOlPanel,
    saveAndExitToHub,
    saveOpenDocument,
    getStorageError: () => storageError,
    resumeManagement,
    resumeOpenSession,
    hasOpenSession,
    getActiveSession: () => readSession(),
    setActiveSession,
    clearOpenSession,
    setManagementFinished,
    deleteManagement,
    restoreManagement,
    findSimilarActive,
    listAllUnified,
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
