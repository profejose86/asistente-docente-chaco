// Etapas 3–4/6: Centro visual y navegación guiada de inconsistencias en Perfil Docente.
// Reutiliza window.adcInconsistencies sin duplicar reglas ni modificar datos automáticamente.
(() => {
  'use strict';

  const ROOT_ID = 'adcInconsistencyCenter';
  const TITLE_ID = 'adcInconsistencyCenterTitle';
  const BODY_ID = 'adcInconsistencyCenterBody';
  const BAR_ID = 'adcGuidanceBar';
  const SEVERITY_ORDER = Object.freeze({ error: 0, warning: 1, info: 2 });
  const SEVERITY_META = Object.freeze({
    error: Object.freeze({
      label: 'Error comprobado',
      shortPlural: ['error pendiente', 'errores pendientes'],
      icon: '<svg class="adc-inc-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 2 22 20H2L12 2Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M12 9v5m0 3h.01" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>'
    }),
    warning: Object.freeze({
      label: 'Requiere revisión',
      shortPlural: ['advertencia pendiente', 'advertencias pendientes'],
      icon: '<svg class="adc-inc-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 8v5m0 3h.01" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>'
    }),
    info: Object.freeze({
      label: 'Información pendiente',
      shortPlural: ['aviso informativo', 'avisos informativos'],
      icon: '<svg class="adc-inc-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 11v5m0-8h.01" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>'
    })
  });
  const FORM_LABELS = Object.freeze({
    dj01: 'DJ-01',
    dl01: 'DL-01',
    dj02: 'DJ-02',
    ol01: 'OL-01',
    sc01: 'SC-01',
    bd02: 'BD-02'
  });
  const PROFILE_FIELD_MAP = Object.freeze({
    dni: { id: 'dni', hint: null },
    perfilNacimiento: { id: 'perfilNacimiento', hint: null },
    perfilClase: { id: 'perfilClase', fallbackId: 'perfilNacimiento', hint: 'El año de nacimiento (clase) se actualiza desde la fecha de nacimiento.' },
    perfilInicioActividad: { id: 'perfilInicioActividad', hint: null },
    perfilNumeroCalle: { id: 'perfilNumeroCalle', hint: null },
    perfilRegistro: { id: 'perfilRegistro', hint: null },
    nombre: { id: 'nombre', fallbackId: 'perfilApellidos', hint: 'El nombre completo se edita desde Apellido/s y Nombre/s.' }
  });
  const DJ01_HOJA2_FIELDS = new Set([
    'domicilio',
    'dj01-p2-apellido',
    'dj01-p2-dni',
    'dj01-p2-sexo',
    'dj01-p2-clase',
    'dj01-p2-domicilio',
    'dj01-p2-presentada',
    'dj01-p2-lugar',
    'dj01-p2-fecha'
  ]);
  const DL01_FIELDS = new Set(['escuelaSelect', 'desde', 'hasta', 'pago', 'adcDueloRelation']);

  let container = null;
  let toggleBtn = null;
  let bodyEl = null;
  let summaryEl = null;
  let guidanceBar = null;
  let expanded = false;
  let lastSignature = '';
  let refreshTimer = null;
  let rendering = false;
  let observed = false;

  // Estado transitorio de confirmación inline y navegación guiada (Etapa 4).
  let pendingConfirmCardId = null;
  let pendingConfirmBar = false;
  let guidance = null; // { itemId, item, origin, hint, note, lastResolved }
  let lastGuidanceSignature = '';
  let activeHighlight = null;
  let pulseTimer = null;

  const plural = (n, forms) => `${n} ${n === 1 ? forms[0] : forms[1]}`;

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function makeSvgIcon(severity) {
    const span = document.createElement('span');
    span.className = 'adc-inc-icon-wrap';
    span.setAttribute('aria-hidden', 'true');
    span.innerHTML = SEVERITY_META[severity]?.icon || SEVERITY_META.info.icon;
    return span;
  }

  function prefersReducedMotion() {
    try { return Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches); }
    catch { return false; }
  }

  function saveDraftQuietly() {
    try { window.adcProfileDraft?.save?.(); } catch {}
  }

  function currentViewName() {
    if (typeof window.adcNavigation?.current === 'function') {
      const cur = window.adcNavigation.current();
      if (cur) return cur;
    }
    for (const id of ['profile', 'dj', 'license']) {
      const node = document.getElementById(id);
      if (node && !node.classList.contains('hide') && !node.hidden) return id;
    }
    return 'profile';
  }

  function institutionsList() {
    return typeof inst !== 'undefined' && Array.isArray(inst) ? inst : [];
  }

  function findInstitutionRecord(instId) {
    const list = institutionsList();
    if (!instId) return null;
    const key = String(instId);
    const idx = list.findIndex((s, pos) => String(s?.id ?? (pos + 1)) === key);
    return idx >= 0 ? { school: list[idx], idx } : null;
  }

  function findInstitution(instId) {
    return findInstitutionRecord(instId)?.school || null;
  }

  function countUidOccurrences() {
    const counts = new Map();
    for (const school of institutionsList()) {
      for (const entry of school?.entries || []) {
        const uid = String(entry?.djUid || '').trim();
        if (!uid) continue;
        counts.set(uid, (counts.get(uid) || 0) + 1);
      }
    }
    return counts;
  }

  function locateEntryByRef(entryRef, hintInstId) {
    const ref = String(entryRef || '').trim();
    if (!ref) return { status: 'missing', school: null, entry: null, eIdx: -1, sIdx: -1 };

    // Caso desambiguado generado por validacion-guiada.js: "<uid>@<instId>.<eIdx>"
    const composite = /^([^@]+)@([^.]+)\.(\d+)$/.exec(ref);
    if (composite) {
      const [, rawUid, rawInstId, rawIdx] = composite;
      const instRec = findInstitutionRecord(rawInstId);
      const eIdx = Number(rawIdx);
      const entry = instRec?.school?.entries?.[eIdx];
      if (!instRec || !entry) return { status: 'missing', school: null, entry: null, eIdx: -1, sIdx: -1 };
      const uid = String(entry.djUid || '').trim();
      if (rawUid !== 'sin-uid' && uid && uid !== rawUid) {
        return { status: 'ambiguous', school: null, entry: null, eIdx: -1, sIdx: -1 };
      }
      return { status: 'ok', school: instRec.school, entry, eIdx, sIdx: instRec.idx, uid };
    }

    const uidCounts = countUidOccurrences();
    const matches = [];
    institutionsList().forEach((school, sIdx) => {
      const sId = String(school?.id ?? (sIdx + 1));
      (school?.entries || []).forEach((entry, eIdx) => {
        if (String(entry?.djUid || '').trim() === ref) {
          matches.push({ school, sIdx, instId: sId, entry, eIdx, uid: ref });
        }
      });
    });

    if (matches.length === 1) return { status: 'ok', ...matches[0] };
    if (matches.length > 1) {
      // No navegar a ciegas si hay identificadores duplicados (F04).
      return { status: 'ambiguous', school: null, entry: null, eIdx: -1, sIdx: -1, count: uidCounts.get(ref) || matches.length };
    }
    if (hintInstId) {
      const instRec = findInstitutionRecord(hintInstId);
      if (instRec) return { status: 'missing', school: instRec.school, entry: null, eIdx: -1, sIdx: instRec.idx };
    }
    return { status: 'missing', school: null, entry: null, eIdx: -1, sIdx: -1 };
  }

  function findEntryLabel(school, entryId) {
    if (!entryId || !school || !Array.isArray(school.entries)) return null;
    const key = String(entryId);
    const idx = school.entries.findIndex(e => String(e?.djUid || '').trim() === key);
    if (idx < 0) return null;
    const entry = school.entries[idx];
    const name = entry?.type === 'cargo'
      ? String(entry?.cargoName || '').trim()
      : String(entry?.subject || '').trim();
    if (!name) return `Cargo o asignatura ${idx + 1}`;
    const course = String(entry?.course || '').trim();
    return entry?.type === 'asignatura' && course ? `${name} (${course})` : name;
  }

  function institutionDisplayName(instId) {
    if (!instId || instId === 'global') return 'Datos personales y generales';
    const school = findInstitution(instId);
    const name = String(school?.name || '').trim();
    return name || `Institución ${instId}`;
  }

  function entryDisplayName(instId, entryId) {
    if (!entryId) return instId && instId !== 'global' ? 'Datos generales de la institución' : 'General';
    const school = findInstitution(instId);
    return findEntryLabel(school, entryId) || 'Cargo o asignatura';
  }

  function formLabel(formId) {
    if (!formId) return 'documento afectado';
    const key = String(formId).toLowerCase();
    return FORM_LABELS[key] || key.toUpperCase();
  }

  // Descripción declarativa del destino sin mutar el DOM ni navegar todavía.
  function describeTarget(item) {
    if (!item || !item.fieldId) {
      return { resolvable: false, reason: 'missing', hint: 'Esta inconsistencia no tiene un campo directo asociado. Revisá los datos manualmente desde el perfil o el formulario.' };
    }
    const fieldId = String(item.fieldId);

    // F04: identificadores duplicados no poseen campo único editable en pantalla.
    if (item.code === 'ENTRY_DUPLICATE_UID' || /^entry:[^:]+:djUid$/.test(fieldId)) {
      return {
        resolvable: false,
        reason: 'ambiguous',
        hint: 'No existe un campo único editable en pantalla para corregir identificadores internos duplicados. Revisá el respaldo JSON o conservá una sola copia de cada cargo antes de continuar.'
      };
    }

    // Perfil personal
    if (PROFILE_FIELD_MAP[fieldId]) {
      const spec = PROFILE_FIELD_MAP[fieldId];
      const primary = document.getElementById(spec.id);
      const isUsable = primary && primary.type !== 'hidden' && !primary.disabled;
      const fallback = spec.fallbackId ? document.getElementById(spec.fallbackId) : null;
      if (isUsable) return { resolvable: true, kind: 'profile-field', domId: spec.id, view: 'profile', hint: spec.hint };
      if (fallback && !fallback.disabled) return { resolvable: true, kind: 'profile-field', domId: spec.fallbackId, view: 'profile', hint: spec.hint };
      return { resolvable: false, reason: 'missing', hint: 'El campo correspondiente no está disponible actualmente en Mi perfil docente.' };
    }

    // Institución: oficina
    const officeMatch = /^inst:([^:]+):office$/.exec(fieldId);
    if (officeMatch) {
      const instRec = findInstitutionRecord(officeMatch[1]);
      if (!instRec) return { resolvable: false, reason: 'missing', hint: 'No se encontró la institución correspondiente en el perfil.' };
      return { resolvable: true, kind: 'inst-office', instId: instRec.school.id, view: 'profile', hint: null };
    }

    // Cargo/asignatura: schedule, schedule:<day>, interval:<idx>:<start|end>, period:<ref>:<desde|hasta>, turno, cargoName
    const entryMatch = /^entry:([^:]+):(schedule|interval|period|turno|cargoName)(?::(.*))?$/.exec(fieldId);
    if (entryMatch) {
      const [, entryRef, part, rest = ''] = entryMatch;
      const loc = locateEntryByRef(entryRef, item.institutionId);
      if (loc.status === 'ambiguous') {
        return {
          resolvable: false,
          reason: 'ambiguous',
          hint: 'Hay más de un cargo con la misma identificación interna. No se navegó para evitar abrir un cargo equivocado; revisá el respaldo JSON.'
        };
      }
      if (loc.status !== 'ok') {
        return { resolvable: false, reason: 'missing', hint: 'No se encontró el cargo o asignatura indicado en tu perfil actual.' };
      }

      if (part === 'schedule') {
        const day = rest === '' ? 0 : Number(rest);
        if (!Number.isInteger(day) || day < 0 || day > 6) {
          return { resolvable: false, reason: 'missing', hint: 'No se pudo determinar el día de la semana para este horario.' };
        }
        return { resolvable: true, kind: 'entry-schedule', instId: loc.school.id, eIdx: loc.eIdx, uid: loc.uid, day, view: 'profile', hint: null };
      }

      if (part === 'interval') {
        const intParts = rest.split(':');
        const idx = Number(intParts[0]);
        const field = intParts[1] === 'end' ? 'end' : 'start';
        const interval = loc.entry?.djIntervals?.[idx];
        if (!Number.isInteger(idx) || idx < 0 || !interval) {
          return { resolvable: false, reason: 'missing', hint: 'El intervalo horario ya no existe o cambió de posición. Revisá los horarios del cargo.' };
        }
        return { resolvable: true, kind: 'entry-interval', instId: loc.school.id, eIdx: loc.eIdx, uid: loc.uid, idx, field, view: 'profile', hint: null };
      }

      if (part === 'period') {
        const pParts = rest.split(':');
        const field = pParts[pParts.length - 1] === 'hasta' ? 'hasta' : 'desde';
        return {
          resolvable: true,
          kind: 'entry-period',
          instId: loc.school.id,
          eIdx: loc.eIdx,
          uid: loc.uid,
          field,
          view: 'dj',
          hint: 'Las fechas de alta y vigencia del cargo se editan en el panel lateral de DJ-01.'
        };
      }

      if (part === 'turno' || part === 'cargoName') {
        return { resolvable: true, kind: 'entry-field', instId: loc.school.id, eIdx: loc.eIdx, uid: loc.uid, key: part, view: 'profile', hint: null };
      }
    }

    // DJ-01: Hoja 2 (incluye contrato domicilio -> dj01-p2-domicilio)
    if (DJ01_HOJA2_FIELDS.has(fieldId)) {
      return {
        resolvable: true,
        kind: 'dj01-field',
        fieldId,
        view: 'dj',
        hint: fieldId === 'domicilio' || fieldId === 'dj01-p2-domicilio'
          ? 'Podés corregirlo directamente en la Hoja 2 de DJ-01 o en tu perfil docente.'
          : null
      };
    }

    if (fieldId === 'djCargoList') {
      return { resolvable: true, kind: 'dj01-cargos', view: 'dj', hint: 'Seleccioná al menos un cargo o asignatura para incluir en la declaración.' };
    }

    if (fieldId === 'adcTransferForm:until' || fieldId === 'adcTransferForm:destination') {
      const name = fieldId.split(':')[1];
      return { resolvable: true, kind: 'dj01-transfer', name, view: 'dj', hint: null };
    }

    // DL-01
    if (DL01_FIELDS.has(fieldId)) {
      const control = document.getElementById(fieldId);
      if (!control || control.disabled) {
        return { resolvable: false, reason: 'missing', hint: 'El control de DL-01 no está disponible en este momento.' };
      }
      return { resolvable: true, kind: 'dl01-field', domId: fieldId, view: 'license', hint: null };
    }

    return {
      resolvable: false,
      reason: 'missing',
      hint: 'No se encontró un campo inequívoco para esta inconsistencia. Revisala manualmente desde el perfil o el formulario.'
    };
  }

  function ensureProfileExpanded(instId, uid, expandHorarios = false) {
    if (typeof perfilInstitucionesAbiertas !== 'undefined' && instId !== undefined && instId !== null) {
      const instPanel = document.querySelector(`[data-inst-panel="${CSS.escape(String(instId))}"]`);
      if (instPanel && instPanel.hidden && typeof perfilToggleInstitucion === 'function') {
        perfilToggleInstitucion(instId);
      } else {
        perfilInstitucionesAbiertas.add(instId);
      }
    }
    if (uid && typeof perfilCargosAbiertos !== 'undefined') {
      const cargoPanel = [...document.querySelectorAll('[data-cargo-panel]')].find(n => n.dataset.cargoPanel === uid);
      if (cargoPanel && cargoPanel.hidden && typeof perfilToggleCargo === 'function') {
        perfilToggleCargo(uid);
      } else {
        perfilCargosAbiertos.add(uid);
      }
    }
    if (expandHorarios && uid && typeof perfilHorariosAbiertos !== 'undefined') {
      const horPanel = [...document.querySelectorAll('[data-horarios-panel]')].find(n => n.dataset.horariosPanel === uid);
      if (horPanel && horPanel.hidden && typeof perfilToggleHorarios === 'function') {
        perfilToggleHorarios(uid);
      } else {
        perfilHorariosAbiertos.add(uid);
      }
    }
  }

  function openAndLocateControl(desc) {
    if (!desc || !desc.resolvable) return { ok: false, target: null, hint: desc?.hint || null };

    if (desc.view === 'profile') {
      if (currentViewName() !== 'profile' && typeof tab === 'function') tab('profile');
      if (desc.kind === 'profile-field') {
        const target = document.getElementById(desc.domId);
        if (!target || target.type === 'hidden' || target.disabled) return { ok: false, target: null, hint: 'El campo no está visible para edición.' };
        return { ok: true, target, hint: desc.hint };
      }
      if (desc.kind === 'inst-office') {
        ensureProfileExpanded(desc.instId, null, false);
        const target = document.querySelector(`#instituciones [data-i="${CSS.escape(String(desc.instId))}"][data-k="office"]`);
        if (!target || target.disabled) return { ok: false, target: null, hint: 'El código de oficina no está editable para esta institución.' };
        return { ok: true, target, hint: desc.hint };
      }
      if (desc.kind === 'entry-schedule') {
        ensureProfileExpanded(desc.instId, desc.uid, false);
        const box = document.getElementById(`entries-${desc.instId}`);
        const card = box ? [...box.children].filter(n => n.classList.contains('inst'))[desc.eIdx] : null;
        const inputs = card ? [...card.querySelectorAll('.daygrid input')] : [];
        const target = inputs[desc.day] || inputs[0] || null;
        if (!target || target.disabled) return { ok: false, target: null, hint: 'No se encontró la casilla del día para este cargo.' };
        return { ok: true, target, hint: desc.hint };
      }
      if (desc.kind === 'entry-interval') {
        ensureProfileExpanded(desc.instId, desc.uid, true);
        const scheduleBox = [...document.querySelectorAll('[data-profile-schedule]')].find(n => n.dataset.profileSchedule === desc.uid);
        const row = scheduleBox?.querySelectorAll('.dj-hours')?.[desc.idx] || null;
        const clockSel = row?.querySelector(`.adc-24-clock[data-clock-field="${desc.field}"] [data-clock-hour]`);
        const target = clockSel || row?.querySelector('select, input:not([type="hidden"])') || null;
        if (!target || target.disabled) return { ok: false, target: null, hint: 'No se encontró el intervalo horario en pantalla.' };
        return { ok: true, target, highlightEl: row || target, hint: desc.hint };
      }
      if (desc.kind === 'entry-field') {
        ensureProfileExpanded(desc.instId, desc.uid, false);
        const target = document.querySelector(`#instituciones [data-e="${CSS.escape(String(desc.instId))}"][data-n="${desc.eIdx}"][data-k="${CSS.escape(desc.key)}"]`);
        if (!target || target.disabled) return { ok: false, target: null, hint: 'El campo del cargo no está disponible para edición.' };
        return { ok: true, target, hint: desc.hint };
      }
    }

    if (desc.view === 'dj') {
      if (typeof tab === 'function') tab('dj');
      if (desc.kind === 'entry-period') {
        if (typeof djCompactInstitutionsOpen !== 'undefined') djCompactInstitutionsOpen = true;
        if (typeof djAccordionOpen !== 'undefined' && djAccordionOpen?.add) djAccordionOpen.add(String(desc.instId));
        if (typeof djCourseAccordionOpen !== 'undefined' && djCourseAccordionOpen?.add && desc.uid) djCourseAccordionOpen.add(String(desc.uid));
        if (typeof djRender === 'function') djRender();
        const selector = `[data-dj-period="${CSS.escape(String(desc.uid))}"]`;
        let target = document.querySelector(`${selector}[data-field="${desc.field}"]`);
        let hint = desc.hint;
        if (!target && desc.field === 'hasta') {
          target = document.querySelector(`${selector}[data-field="modo"]`);
          hint = 'Para indicar una fecha de baja, elegí «Fecha determinada» en «Fecha hasta».';
        }
        if (!target) target = document.querySelector(`${selector}[data-field="desde"]`) || document.querySelector(selector);
        if (!target) return { ok: false, target: null, hint: 'No se encontró el control de vigencia del cargo en DJ-01.' };
        return { ok: true, target, hint };
      }
      if (desc.kind === 'dj01-field') {
        if (typeof djSubtab === 'function') djSubtab('new');
        if (typeof djRender === 'function') djRender();
        const target = (typeof djValidationField === 'function' && djValidationField(desc.fieldId))
          || document.querySelector(`#djSheet2 [data-dj01-input="${CSS.escape(desc.fieldId)}"]`);
        if (!target || target.disabled) return { ok: false, target: null, hint: 'No se encontró el campo en la Hoja 2 de DJ-01.' };
        return { ok: true, target, hint: desc.hint };
      }
      if (desc.kind === 'dj01-cargos') {
        if (typeof djSubtab === 'function') djSubtab('new');
        if (typeof djCompactInstitutionsOpen !== 'undefined') djCompactInstitutionsOpen = true;
        if (typeof djRender === 'function') djRender();
        const target = document.querySelector('#djCargoList input[type="checkbox"], #djCargoList button') || document.getElementById('djCargoList');
        if (!target) return { ok: false, target: null, hint: 'No se encontró la lista de cargos de DJ-01.' };
        return { ok: true, target, hint: desc.hint };
      }
      if (desc.kind === 'dj01-transfer') {
        if (typeof djSubtab === 'function') djSubtab('new');
        const target = document.querySelector(`#adcTransferForm [name="${CSS.escape(desc.name)}"]`);
        if (!target || target.closest('[hidden]')) return { ok: false, target: null, hint: 'Activá el modo Traslado transitorio para editar este campo.' };
        return { ok: true, target, hint: desc.hint };
      }
    }

    if (desc.view === 'license') {
      if (typeof tab === 'function') tab('license');
      const target = document.getElementById(desc.domId);
      if (!target || target.disabled || target.closest('[hidden], .hide')) {
        return { ok: false, target: null, hint: 'El campo de DL-01 no está visible en el formulario actual.' };
      }
      return { ok: true, target, hint: desc.hint };
    }

    return { ok: false, target: null, hint: 'No se pudo localizar el campo correspondiente.' };
  }

  function clearHighlight() {
    if (pulseTimer) { clearTimeout(pulseTimer); pulseTimer = null; }
    if (activeHighlight) {
      activeHighlight.classList.remove('adc-inc-target', 'adc-inc-target-pulse');
      activeHighlight = null;
    }
  }

  function applyHighlightAndFocus(focusTarget, highlightEl) {
    clearHighlight();
    const box = highlightEl || focusTarget;
    if (!box) return;
    for (let p = box.parentElement; p && p !== document.body; p = p.parentElement) {
      if (p.tagName === 'DETAILS' && !p.open) p.open = true;
    }
    box.classList.add('adc-inc-target');
    activeHighlight = box;
    if (!prefersReducedMotion()) {
      void box.offsetWidth;
      box.classList.add('adc-inc-target-pulse');
      pulseTimer = setTimeout(() => {
        box.classList.remove('adc-inc-target-pulse');
        pulseTimer = null;
      }, 2000);
    }
    const barHeight = guidanceBar && !guidanceBar.hidden ? guidanceBar.getBoundingClientRect().height : 0;
    const safeBottom = Math.max(96, barHeight + 32);
    const safeTop = 24;
    const available = Math.max(60, window.innerHeight - safeBottom - safeTop);
    const rect = box.getBoundingClientRect();
    const targetY = Math.max(0, window.scrollY + rect.top - safeTop - Math.max(0, (available - rect.height) / 2));
    window.scrollTo({ top: targetY, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
    focusTarget?.focus?.({ preventScroll: true });
  }

  function sortItems(items) {
    return [...items].sort((a, b) => {
      const sa = SEVERITY_ORDER[a.severity] ?? 9;
      const sb = SEVERITY_ORDER[b.severity] ?? 9;
      if (sa !== sb) return sa - sb;
      const pa = a.status === 'reviewed' ? 1 : 0;
      const pb = b.status === 'reviewed' ? 1 : 0;
      if (pa !== pb) return pa - pb;
      if (Boolean(b.blocksFinalization) !== Boolean(a.blocksFinalization)) {
        return Number(Boolean(b.blocksFinalization)) - Number(Boolean(a.blocksFinalization));
      }
      return String(a.title || a.code).localeCompare(String(b.title || b.code), 'es');
    });
  }

  function worstSeverity(items) {
    let best = 9;
    for (const item of items) {
      const rank = SEVERITY_ORDER[item.severity] ?? 9;
      if (rank < best) best = rank;
    }
    return best;
  }

  function countPendingBySeverity(activeItems) {
    const pending = { error: 0, warning: 0, info: 0 };
    let reviewed = 0;
    let blocking = 0;
    for (const item of activeItems) {
      if (item.status === 'resolved') continue;
      if (item.status === 'reviewed') {
        reviewed++;
        continue;
      }
      if (pending[item.severity] !== undefined) pending[item.severity]++;
      if (item.blocksFinalization) blocking++;
    }
    return { pending, reviewed, blocking };
  }

  function buildInstitutionGroups(groupedByInst) {
    const keys = Object.keys(groupedByInst || {});
    const instGroups = keys.map(instKey => {
      const rawItems = Array.isArray(groupedByInst[instKey]) ? groupedByInst[instKey] : [];
      const activeItems = rawItems.filter(it => it && it.status !== 'resolved');
      if (!activeItems.length) return null;

      const byEntry = new Map();
      for (const item of activeItems) {
        const entryKey = item.entryId ? String(item.entryId) : '__general__';
        if (!byEntry.has(entryKey)) byEntry.set(entryKey, []);
        byEntry.get(entryKey).push(item);
      }

      const subGroups = [...byEntry.entries()].map(([entryKey, items]) => {
        const sorted = sortItems(items);
        return {
          key: entryKey,
          label: entryKey === '__general__'
            ? (instKey === 'global' ? 'Datos personales y generales' : 'General de la institución')
            : entryDisplayName(instKey, entryKey),
          items: sorted,
          rank: worstSeverity(sorted)
        };
      }).sort((a, b) => {
        if (a.rank !== b.rank) return a.rank - b.rank;
        if (a.key === '__general__' && b.key !== '__general__') return -1;
        if (b.key === '__general__' && a.key !== '__general__') return 1;
        return a.label.localeCompare(b.label, 'es');
      });

      return {
        key: instKey,
        isGlobal: instKey === 'global',
        label: institutionDisplayName(instKey),
        rank: worstSeverity(activeItems),
        count: activeItems.length,
        subGroups
      };
    }).filter(Boolean);

    return instGroups.sort((a, b) => {
      if (a.rank !== b.rank) return a.rank - b.rank;
      if (a.isGlobal !== b.isGlobal) return a.isGlobal ? -1 : 1;
      return a.label.localeCompare(b.label, 'es');
    });
  }

  function findNextResolvable(excludeId = null) {
    const engine = window.adcInconsistencies;
    if (!engine) return null;
    const candidates = sortItems(
      engine.getActive().filter(it =>
        it && it.status === 'pending' && it.id !== excludeId
      )
    );
    for (const item of candidates) {
      const desc = describeTarget(item);
      if (desc.resolvable) return item;
    }
    return null;
  }

  function ensureGuidanceBar() {
    if (guidanceBar && guidanceBar.isConnected) return guidanceBar;
    guidanceBar = el('aside', 'adc-guidance-bar');
    guidanceBar.id = BAR_ID;
    guidanceBar.hidden = true;
    guidanceBar.setAttribute('role', 'region');
    guidanceBar.setAttribute('aria-label', 'Guía de revisión de datos');
    guidanceBar.setAttribute('aria-live', 'polite');
    guidanceBar.addEventListener('keydown', event => {
      if (event.key === 'Escape' && guidance) {
        event.preventDefault();
        if (pendingConfirmBar) {
          pendingConfirmBar = false;
          renderGuidanceBar();
        } else {
          returnToOrigin();
        }
      }
    });
    document.body.append(guidanceBar);
    return guidanceBar;
  }

  function renderGuidanceBar() {
    const bar = ensureGuidanceBar();
    if (!guidance) {
      lastGuidanceSignature = '';
      bar.hidden = true;
      bar.replaceChildren();
      return;
    }

    const engine = window.adcInconsistencies;
    const liveItem = engine?.getById?.(guidance.itemId) || null;
    const isResolved = !liveItem || liveItem.status === 'resolved';
    const current = isResolved ? { ...guidance.item, status: 'resolved' } : liveItem;
    guidance.item = current;
    guidance.lastResolved = isResolved;

    const severity = SEVERITY_META[current.severity] ? current.severity : 'info';
    const meta = SEVERITY_META[severity];
    const isReviewablePending = !isResolved && current.severity === 'warning' && current.reviewable && current.status === 'pending';
    const nextItem = findNextResolvable(guidance.itemId);
    const backLabel = guidance.origin?.label
      || (guidance.origin?.type === 'tramite' ? 'Volver al trámite' : 'Volver a revisión');

    const barSig = JSON.stringify([
      guidance.itemId,
      severity,
      isResolved ? 'resolved' : current.status,
      isReviewablePending,
      pendingConfirmBar,
      current.title,
      current.message,
      guidance.hint || '',
      guidance.note || '',
      nextItem?.id || '',
      backLabel
    ]);
    if (barSig === lastGuidanceSignature && !bar.hidden) return;
    lastGuidanceSignature = barSig;

    const focusedAction = bar.contains(document.activeElement)
      ? document.activeElement?.dataset?.adcGbAction || null
      : null;

    bar.dataset.severity = isResolved ? 'resolved' : severity;
    bar.dataset.status = isResolved ? 'resolved' : current.status;
    bar.hidden = false;
    bar.replaceChildren();

    const head = el('div', 'adc-gb-head');
    if (isResolved) {
      const okBadge = el('span', 'adc-gb-resolved');
      const okIcon = document.createElement('span');
      okIcon.className = 'adc-inc-icon-wrap';
      okIcon.setAttribute('aria-hidden', 'true');
      okIcon.innerHTML = '<svg class="adc-inc-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="m8.5 12.5 2.4 2.4 4.8-5.2" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      okBadge.append(okIcon, el('span', null, 'Corregido y revalidado'));
      head.append(okBadge);
    } else {
      const badge = el('span', `adc-inc-badge adc-inc-badge-${severity}`);
      badge.append(makeSvgIcon(severity), el('span', null, meta.label));
      head.append(badge);
      if (current.status === 'reviewed') {
        head.append(el('span', 'adc-inc-state is-reviewed', 'Revisada'));
      }
    }
    head.append(el('strong', 'adc-gb-title', current.title));
    bar.append(head);

    const msg = el('p', 'adc-gb-message',
      isResolved
        ? 'El dato fue revalidado y la inconsistencia ya no está activa. Podés volver a revisión o continuar con el siguiente aviso.'
        : current.message
    );
    bar.append(msg);

    if (guidance.hint && !isResolved) {
      bar.append(el('p', 'adc-gb-hint', guidance.hint));
    }
    if (guidance.note) {
      bar.append(el('p', 'adc-gb-note', guidance.note));
    }

    if (pendingConfirmBar && isReviewablePending) {
      const box = el('div', 'adc-gb-confirm');
      box.append(el('p', null,
        'Al confirmar esta revisión, la advertencia quedará marcada como «Revisada» durante 24 horas en esta sesión sin modificar tus datos. Si cambiás los datos relacionados, se volverá a pedir revisión.'));
      const cRow = el('div', 'adc-gb-confirm-actions');
      const okBtn = el('button', 'adc-inc-btn adc-inc-btn-confirm', 'Confirmar');
      okBtn.type = 'button';
      okBtn.addEventListener('click', () => {
        const res = engine.confirmReview(guidance.itemId);
        pendingConfirmBar = false;
        guidance.note = res.ok
          ? 'Revisión confirmada sin modificar tus datos.'
          : 'Esta inconsistencia no admite confirmación.';
        render(true);
        renderGuidanceBar();
      });
      const cancelBtn = el('button', 'alt adc-inc-btn', 'Cancelar');
      cancelBtn.type = 'button';
      cancelBtn.addEventListener('click', () => {
        pendingConfirmBar = false;
        renderGuidanceBar();
      });
      cRow.append(okBtn, cancelBtn);
      box.append(cRow);
      bar.append(box);
    }

    const actions = el('div', 'adc-gb-actions');

    const backBtn = el('button', 'alt adc-inc-btn', backLabel);
    backBtn.type = 'button';
    backBtn.dataset.adcGbAction = 'back';
    backBtn.addEventListener('click', returnToOrigin);
    actions.append(backBtn);

    if (nextItem) {
      const nextBtn = el('button', 'adc-inc-btn adc-inc-btn-primary', 'Resolver siguiente');
      nextBtn.type = 'button';
      nextBtn.dataset.adcGbAction = 'next';
      nextBtn.addEventListener('click', () => {
        resolveNext({ origin: guidance?.origin || null });
      });
      actions.append(nextBtn);
    }

    if (isReviewablePending && !pendingConfirmBar) {
      const confirmBtn = el('button', 'alt adc-inc-btn', 'Confirmar revisión');
      confirmBtn.type = 'button';
      confirmBtn.dataset.adcGbAction = 'confirm';
      confirmBtn.addEventListener('click', () => {
        pendingConfirmBar = true;
        renderGuidanceBar();
      });
      actions.append(confirmBtn);
    }

    const stayBtn = el('button', 'alt adc-inc-btn', 'Seguir editando');
    stayBtn.type = 'button';
    stayBtn.dataset.adcGbAction = 'stay';
    stayBtn.addEventListener('click', closeGuidance);
    actions.append(stayBtn);

    bar.append(actions);
    if (focusedAction) {
      bar.querySelector(`[data-adc-gb-action="${focusedAction}"]`)?.focus?.({ preventScroll: true });
    }
  }

  function closeGuidance() {
    clearHighlight();
    pendingConfirmBar = false;
    guidance = null;
    lastGuidanceSignature = '';
    if (guidanceBar) {
      guidanceBar.hidden = true;
      guidanceBar.replaceChildren();
    }
  }

  function captureOrigin(customOrigin = null, triggerEl = null) {
    if (customOrigin && typeof customOrigin === 'object') {
      return {
        type: customOrigin.type === 'tramite' ? 'tramite' : 'review',
        label: customOrigin.label || (customOrigin.type === 'tramite' ? 'Volver al trámite' : 'Volver a revisión'),
        view: customOrigin.view || currentViewName(),
        scrollY: typeof customOrigin.scrollY === 'number' ? customOrigin.scrollY : window.scrollY,
        expanded: customOrigin.expanded !== undefined ? Boolean(customOrigin.expanded) : expanded,
        focusId: customOrigin.focusId || triggerEl?.id || null,
        focusCardId: customOrigin.focusCardId || null,
        restore: typeof customOrigin.restore === 'function' ? customOrigin.restore : null
      };
    }
    return {
      type: 'review',
      label: 'Volver a revisión',
      view: 'profile',
      scrollY: window.scrollY,
      expanded: true,
      focusId: triggerEl?.id || null,
      focusCardId: triggerEl?.closest?.('[data-adc-inc-id]')?.dataset?.adcIncId || null,
      restore: null
    };
  }

  function returnToOrigin() {
    saveDraftQuietly();
    const origin = guidance?.origin || null;
    closeGuidance();
    if (!origin) return false;
    if (origin.restore) {
      origin.restore();
      render(true);
      return true;
    }
    if (origin.view && typeof tab === 'function') tab(origin.view);
    if (origin.view === 'profile' && origin.expanded) {
      expanded = true;
      render(true);
    } else {
      render(true);
    }
    requestAnimationFrame(() => {
      window.scrollTo({ top: origin.scrollY || 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
      const cardBtn = origin.focusCardId
        ? container?.querySelector(`[data-adc-inc-id="${CSS.escape(origin.focusCardId)}"] [data-adc-inc-action="resolve"], [data-adc-inc-id="${CSS.escape(origin.focusCardId)}"] button`)
        : null;
      const focusNode = cardBtn || (origin.focusId ? document.getElementById(origin.focusId) : null) || toggleBtn;
      if (focusNode && !focusNode.hidden) focusNode.focus({ preventScroll: true });
    });
    return true;
  }

  function resolveItem(id, options = {}) {
    const engine = window.adcInconsistencies;
    if (!engine) return { ok: false, reason: 'no_engine' };
    engine.revalidate();
    const item = engine.getById(String(id));
    if (!item || item.status === 'resolved') {
      render(true);
      return { ok: false, reason: 'resolved_or_missing' };
    }
    const desc = describeTarget(item);
    if (!desc.resolvable) {
      return { ok: false, reason: desc.reason || 'missing', hint: desc.hint };
    }

    const origin = options.origin || guidance?.origin || captureOrigin(null, options.triggerEl || null);
    saveDraftQuietly();
    pendingConfirmCardId = null;
    pendingConfirmBar = false;

    const located = openAndLocateControl(desc);
    if (!located.ok || !located.target) {
      guidance = {
        itemId: item.id,
        item,
        origin,
        hint: located.hint || desc.hint,
        note: 'No se pudo localizar el campo inequívocamente. No se cambió tu posición.'
      };
      render(true);
      renderGuidanceBar();
      return { ok: false, reason: 'missing', hint: located.hint || desc.hint };
    }

    guidance = {
      itemId: item.id,
      item,
      origin,
      hint: located.hint || desc.hint || null,
      note: null
    };
    render(true);
    renderGuidanceBar();
    applyHighlightAndFocus(located.target, located.highlightEl || located.target);
    return { ok: true, itemId: item.id, view: desc.view, fieldId: item.fieldId };
  }

  function resolveNext(options = {}) {
    const excludeId = options.excludeId !== undefined ? options.excludeId : (guidance?.itemId || null);
    const next = findNextResolvable(excludeId);
    if (!next) {
      if (guidance) {
        guidance.note = 'No quedan más inconsistencias resolubles pendientes.';
        renderGuidanceBar();
      }
      return { ok: false, reason: 'none_remaining' };
    }
    return resolveItem(next.id, options);
  }

  function renderCard(item, instLabel, entryLabel) {
    const severity = SEVERITY_META[item.severity] ? item.severity : 'info';
    const meta = SEVERITY_META[severity];
    const isReviewed = item.status === 'reviewed';
    const isReviewablePending = severity === 'warning' && item.reviewable && item.status === 'pending';
    const desc = describeTarget(item);

    const card = el('article', `adc-inc-card adc-inc-sev-${severity}${isReviewed ? ' is-reviewed' : ''}`);
    card.dataset.adcIncId = item.id;
    card.dataset.adcIncSeverity = severity;
    card.dataset.adcIncStatus = item.status;

    const head = el('div', 'adc-inc-card-head');
    const badge = el('span', `adc-inc-badge adc-inc-badge-${severity}`);
    badge.append(makeSvgIcon(severity), el('span', null, meta.label));
    head.append(badge);

    if (severity === 'warning') {
      const stateLabel = el('span', `adc-inc-state${isReviewed ? ' is-reviewed' : ' is-pending'}`,
        isReviewed ? 'Revisada' : 'Pendiente');
      head.append(stateLabel);
    }

    if (item.blocksFinalization) {
      const blockText = item.formId
        ? `Impide finalizar ${formLabel(item.formId)}`
        : 'Impide finalizar documento';
      head.append(el('span', 'adc-inc-block-flag', blockText));
    }

    const title = el('h5', 'adc-inc-card-title', item.title);
    const message = el('p', 'adc-inc-card-message', item.message);
    card.append(head, title, message);

    const ctxParts = [];
    if (item.institutionId) ctxParts.push(`Institución: ${instLabel}`);
    if (item.entryId && entryLabel) ctxParts.push(`Cargo / asignatura: ${entryLabel}`);
    if (item.formId) ctxParts.push(`Formulario: ${formLabel(item.formId)}`);
    if (!ctxParts.length && item.source === 'perfil') ctxParts.push('Contexto: Datos personales');
    if (ctxParts.length) {
      card.append(el('p', 'adc-inc-card-context', ctxParts.join(' · ')));
    }

    if (!desc.resolvable && desc.hint) {
      card.append(el('p', 'adc-inc-card-note', desc.hint));
    }

    const actions = el('div', 'adc-inc-card-actions');
    if (desc.resolvable) {
      const resolveBtn = el('button', 'adc-inc-btn adc-inc-btn-primary', 'Resolver');
      resolveBtn.type = 'button';
      resolveBtn.dataset.adcIncAction = 'resolve';
      resolveBtn.setAttribute('aria-label', `Resolver: ${item.title}`);
      resolveBtn.addEventListener('click', () => {
        resolveItem(item.id, { origin: captureOrigin(null, resolveBtn) });
      });
      actions.append(resolveBtn);
    }

    if (isReviewablePending && pendingConfirmCardId !== item.id) {
      const confirmBtn = el('button', 'alt adc-inc-btn', 'Confirmar revisión');
      confirmBtn.type = 'button';
      confirmBtn.dataset.adcIncAction = 'confirm-open';
      confirmBtn.setAttribute('aria-label', `Confirmar revisión: ${item.title}`);
      confirmBtn.addEventListener('click', () => {
        pendingConfirmCardId = item.id;
        render(true);
      });
      actions.append(confirmBtn);
    }

    if (actions.children.length) card.append(actions);

    if (isReviewablePending && pendingConfirmCardId === item.id) {
      const confirmBox = el('div', 'adc-inc-confirm-box');
      confirmBox.setAttribute('role', 'group');
      confirmBox.setAttribute('aria-label', `Confirmar revisión de ${item.title}`);
      confirmBox.append(el('p', null,
        'Al confirmar esta revisión, la advertencia quedará marcada como «Revisada» durante 24 horas en esta sesión sin modificar tus datos. Si cambiás los datos relacionados, se volverá a pedir revisión.'));
      const cActions = el('div', 'adc-inc-confirm-actions');
      const okBtn = el('button', 'adc-inc-btn adc-inc-btn-confirm', 'Confirmar');
      okBtn.type = 'button';
      okBtn.dataset.adcIncAction = 'confirm-accept';
      okBtn.addEventListener('click', () => {
        window.adcInconsistencies.confirmReview(item.id);
        pendingConfirmCardId = null;
        render(true);
        if (guidance?.itemId === item.id) renderGuidanceBar();
      });
      const cancelBtn = el('button', 'alt adc-inc-btn', 'Cancelar');
      cancelBtn.type = 'button';
      cancelBtn.dataset.adcIncAction = 'confirm-cancel';
      cancelBtn.addEventListener('click', () => {
        pendingConfirmCardId = null;
        render(true);
      });
      cActions.append(okBtn, cancelBtn);
      confirmBox.append(cActions);
      card.append(confirmBox);
    }

    return card;
  }

  function buildSignature(activeItems, groups, counts, isExpanded) {
    return JSON.stringify({
      expanded: isExpanded,
      confirmCard: pendingConfirmCardId,
      counts,
      active: activeItems.map(it => [
        it.id,
        it.severity,
        it.status,
        it.blocksFinalization,
        it.reviewable,
        it.title,
        it.message,
        it.institutionId,
        it.entryId,
        it.fieldId,
        it.formId
      ]),
      groups: groups.map(g => [g.key, g.label, g.subGroups.map(sg => [sg.key, sg.label])])
    });
  }

  function renderChips(totalActive, breakdown) {
    const row = el('div', 'adc-inc-counters');
    row.setAttribute('aria-label', 'Resumen de inconsistencias pendientes');

    if (totalActive === 0) {
      return el('p', 'adc-inc-empty',
        'No se detectaron inconsistencias automáticas en este momento. Esto no implica que todos tus datos estén completos ni validados normativamente.');
    }

    const specs = [
      { key: 'error', count: breakdown.pending.error, forms: SEVERITY_META.error.shortPlural },
      { key: 'warning', count: breakdown.pending.warning, forms: SEVERITY_META.warning.shortPlural },
      { key: 'info', count: breakdown.pending.info, forms: SEVERITY_META.info.shortPlural }
    ];

    for (const spec of specs) {
      const chip = el('span', `adc-inc-chip adc-inc-chip-${spec.key}${spec.count === 0 ? ' is-zero' : ''}`);
      chip.dataset.adcIncCount = spec.key;
      chip.dataset.adcIncValue = String(spec.count);
      chip.append(makeSvgIcon(spec.key), el('span', null, plural(spec.count, spec.forms)));
      row.append(chip);
    }

    if (breakdown.reviewed > 0) {
      const revChip = el('span', 'adc-inc-chip adc-inc-chip-reviewed',
        plural(breakdown.reviewed, ['advertencia revisada', 'advertencias revisadas']));
      revChip.dataset.adcIncCount = 'reviewed';
      revChip.dataset.adcIncValue = String(breakdown.reviewed);
      row.append(revChip);
    }

    return row;
  }

  function render(force = false) {
    if (rendering || !container || !window.adcInconsistencies) return null;
    rendering = true;
    try {
      const engine = window.adcInconsistencies;
      engine.revalidate();
      const activeItems = engine.getActive().filter(it => it && it.status !== 'resolved');
      const engineCounts = engine.count();
      const groupedByInst = engine.groupBy('institution');
      const groups = buildInstitutionGroups(groupedByInst);
      const breakdown = countPendingBySeverity(activeItems);

      if (pendingConfirmCardId && !activeItems.some(it => it.id === pendingConfirmCardId && it.status === 'pending' && it.reviewable)) {
        pendingConfirmCardId = null;
      }

      const sig = buildSignature(activeItems, groups, {
        total: engineCounts.total,
        pending: engineCounts.pending,
        reviewed: engineCounts.reviewed,
        blocking: engineCounts.blocking
      }, expanded);

      if (!force && sig === lastSignature) {
        if (guidance) renderGuidanceBar();
        return { activeItems, groups, counts: engineCounts, breakdown };
      }
      lastSignature = sig;

      const hadFocusToggle = document.activeElement === toggleBtn;
      const hasItems = activeItems.length > 0;
      const nextResolvable = hasItems ? findNextResolvable(null) : null;

      container.dataset.expanded = expanded ? 'true' : 'false';
      container.dataset.hasIssues = hasItems ? 'true' : 'false';
      container.dataset.pendingCount = String(engineCounts.pending);
      container.dataset.reviewedCount = String(engineCounts.reviewed);

      summaryEl.replaceChildren(renderChips(activeItems.length, breakdown));

      if (hasItems || expanded) {
        toggleBtn.hidden = false;
        toggleBtn.textContent = expanded ? 'Seguir editando' : 'Ver revisión';
        toggleBtn.setAttribute('aria-expanded', expanded ? 'true' : 'false');
      } else {
        toggleBtn.hidden = true;
        toggleBtn.setAttribute('aria-expanded', 'false');
      }

      bodyEl.hidden = !expanded;
      bodyEl.replaceChildren();

      if (expanded) {
        if (!hasItems) {
          bodyEl.append(el('p', 'adc-inc-empty adc-inc-empty-body',
            'No se detectaron inconsistencias automáticas en este momento. Esto no implica que todos tus datos estén completos ni validados normativamente.'));
        } else {
          const introRow = el('div', 'adc-inc-intro-row');
          introRow.append(el('p', 'adc-inc-intro',
            'Usá «Resolver» para ir al campo exacto. Ningún dato se modifica ni se confirma automáticamente.'));
          if (nextResolvable) {
            const nextBtn = el('button', 'adc-inc-btn adc-inc-btn-primary', 'Resolver siguiente');
            nextBtn.type = 'button';
            nextBtn.id = 'adcInconsistencyCenterNext';
            nextBtn.addEventListener('click', () => {
              resolveItem(nextResolvable.id, { origin: captureOrigin(null, nextBtn) });
            });
            introRow.append(nextBtn);
          }
          bodyEl.append(introRow);

          for (const group of groups) {
            const groupEl = el('div', 'adc-inc-group');
            groupEl.dataset.adcIncGroup = group.key;

            const groupHead = el('div', 'adc-inc-group-head');
            groupHead.append(
              el('h4', 'adc-inc-group-title', group.label),
              el('span', 'adc-inc-group-count', plural(group.count, ['aviso', 'avisos']))
            );
            groupEl.append(groupHead);

            for (const sub of group.subGroups) {
              const showSubHeading = !(group.isGlobal && group.subGroups.length === 1 && sub.key === '__general__');
              const subEl = el('div', 'adc-inc-subgroup');
              subEl.dataset.adcIncSubgroup = sub.key;
              if (showSubHeading) {
                subEl.append(el('p', 'adc-inc-subgroup-title', sub.label));
              }
              const list = el('div', 'adc-inc-list');
              for (const item of sub.items) {
                list.append(renderCard(item, group.label, sub.key === '__general__' ? null : sub.label));
              }
              subEl.append(list);
              groupEl.append(subEl);
            }

            bodyEl.append(groupEl);
          }
        }

        const footer = el('div', 'adc-inc-footer');
        const closeBtn = el('button', 'alt adc-inc-close-btn', 'Seguir editando');
        closeBtn.type = 'button';
        closeBtn.id = 'adcInconsistencyCenterCollapse';
        closeBtn.addEventListener('click', () => collapse(true));
        footer.append(closeBtn);
        bodyEl.append(footer);
      }

      if (hadFocusToggle && !toggleBtn.hidden) {
        toggleBtn.focus({ preventScroll: true });
      }
      if (guidance) renderGuidanceBar();

      return { activeItems, groups, counts: engineCounts, breakdown };
    } finally {
      rendering = false;
    }
  }

  function scheduleRefresh() {
    if (refreshTimer) return;
    refreshTimer = setTimeout(() => {
      refreshTimer = null;
      render(false);
    }, 0);
  }

  function expand() {
    expanded = true;
    render(true);
  }

  function collapse(restoreFocus = false) {
    const wasExpanded = expanded;
    expanded = false;
    pendingConfirmCardId = null;
    render(true);
    if (wasExpanded && restoreFocus && toggleBtn && !toggleBtn.hidden) {
      toggleBtn.focus({ preventScroll: true });
    }
  }

  function bindObservers(profile) {
    if (observed) return;
    observed = true;

    const onEvent = () => scheduleRefresh();
    profile.addEventListener('input', onEvent, true);
    profile.addEventListener('change', onEvent, true);
    profile.addEventListener('click', event => {
      if (event.target?.closest?.(`#${ROOT_ID}`)) return;
      scheduleRefresh();
    }, true);

    const dj = document.getElementById('dj');
    if (dj) {
      dj.addEventListener('input', onEvent, true);
      dj.addEventListener('change', onEvent, true);
    }
    const license = document.getElementById('license');
    if (license) {
      license.addEventListener('input', onEvent, true);
      license.addEventListener('change', onEvent, true);
    }

    window.addEventListener('adc:user-storage', onEvent);
    window.addEventListener('adc:account-locked', () => {
      expanded = false;
      pendingConfirmCardId = null;
      closeGuidance();
      scheduleRefresh();
    });

    const mo = new MutationObserver(records => {
      if (rendering) return;
      for (const rec of records) {
        if (rec.target && container && (rec.target === container || container.contains(rec.target))) continue;
        scheduleRefresh();
        return;
      }
    });
    const instituciones = document.getElementById('instituciones');
    if (instituciones) mo.observe(instituciones, { childList: true });
    const djCargoList = document.getElementById('djCargoList');
    if (djCargoList) mo.observe(djCargoList, { childList: true });
    mo.observe(profile, { attributes: true, attributeFilter: ['class', 'hidden'] });
  }

  function mount() {
    const profile = document.getElementById('profile');
    if (!profile || !window.adcInconsistencies) return;

    const existing = document.getElementById(ROOT_ID);
    if (existing) {
      container = existing;
      summaryEl = existing.querySelector('#adcInconsistencyCenterSummary');
      toggleBtn = existing.querySelector('#adcInconsistencyCenterToggle');
      bodyEl = existing.querySelector(`#${BODY_ID}`);
      bindObservers(profile);
      render(false);
      return;
    }

    // Se usa <div> (no <section>) para conservar intacto #profile > section:first-child.
    container = el('div', 'adc-inconsistency-center');
    container.id = ROOT_ID;
    container.setAttribute('role', 'region');
    container.setAttribute('aria-labelledby', TITLE_ID);
    container.dataset.expanded = 'false';

    const header = el('div', 'adc-inc-header');
    const titleWrap = el('div', 'adc-inc-title-wrap');
    const title = el('h3', 'adc-inc-title', 'Revisión de tus datos');
    title.id = TITLE_ID;
    summaryEl = el('div', 'adc-inc-summary');
    summaryEl.id = 'adcInconsistencyCenterSummary';
    summaryEl.setAttribute('aria-live', 'polite');
    titleWrap.append(title, summaryEl);

    toggleBtn = el('button', 'alt adc-inc-toggle', 'Ver revisión');
    toggleBtn.type = 'button';
    toggleBtn.id = 'adcInconsistencyCenterToggle';
    toggleBtn.setAttribute('aria-expanded', 'false');
    toggleBtn.setAttribute('aria-controls', BODY_ID);
    toggleBtn.addEventListener('click', () => {
      if (expanded) collapse(false);
      else expand();
    });

    header.append(titleWrap, toggleBtn);

    bodyEl = el('div', 'adc-inc-body');
    bodyEl.id = BODY_ID;
    bodyEl.hidden = true;

    container.addEventListener('keydown', event => {
      if (event.key === 'Escape' && expanded) {
        event.preventDefault();
        if (pendingConfirmCardId) {
          pendingConfirmCardId = null;
          render(true);
        } else {
          collapse(true);
        }
      }
    });

    container.append(header, bodyEl);
    profile.insertBefore(container, profile.firstChild);

    bindObservers(profile);
    render(true);
  }

  window.adcInconsistencyCenter = Object.freeze({
    refresh: () => render(true),
    expand,
    collapse: () => collapse(false),
    isExpanded: () => expanded,
    canResolve: id => {
      const item = window.adcInconsistencies?.getById?.(String(id));
      if (!item) return { resolvable: false, reason: 'missing', hint: 'Inconsistencia no encontrada.' };
      return describeTarget(item);
    },
    resolve: resolveItem,
    resolveNext,
    returnToOrigin,
    closeGuidance,
    getActiveGuidance: () => guidance ? {
      itemId: guidance.itemId,
      severity: guidance.item?.severity || null,
      status: guidance.item?.status || null,
      resolved: Boolean(guidance.lastResolved),
      originType: guidance.origin?.type || 'review',
      originLabel: guidance.origin?.label || 'Volver a revisión',
      hint: guidance.hint || null
    } : null
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mount);
  } else {
    mount();
  }
})();
