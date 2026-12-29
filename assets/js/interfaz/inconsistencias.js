// Etapa 3/6: Centro visual de inconsistencias en Perfil Docente.
// Sólo presentación: reutiliza window.adcInconsistencies sin duplicar reglas
// ni agregar acciones de resolución guiada (reservadas para la Etapa 4).
(() => {
  'use strict';

  const ROOT_ID = 'adcInconsistencyCenter';
  const TITLE_ID = 'adcInconsistencyCenterTitle';
  const BODY_ID = 'adcInconsistencyCenterBody';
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

  let container = null;
  let toggleBtn = null;
  let bodyEl = null;
  let summaryEl = null;
  let expanded = false;
  let lastSignature = '';
  let refreshTimer = null;
  let rendering = false;
  let observed = false;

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

  function findInstitution(instId) {
    if (!instId || typeof inst === 'undefined' || !Array.isArray(inst)) return null;
    const key = String(instId);
    return inst.find((s, idx) => String(s?.id ?? (idx + 1)) === key) || null;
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

  function renderCard(item, instLabel, entryLabel) {
    const severity = SEVERITY_META[item.severity] ? item.severity : 'info';
    const meta = SEVERITY_META[severity];
    const isReviewed = item.status === 'reviewed';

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
      const ctx = el('p', 'adc-inc-card-context', ctxParts.join(' · '));
      card.append(ctx);
    }

    return card;
  }

  function buildSignature(activeItems, groups, counts, isExpanded) {
    return JSON.stringify({
      expanded: isExpanded,
      counts,
      active: activeItems.map(it => [
        it.id,
        it.severity,
        it.status,
        it.blocksFinalization,
        it.title,
        it.message,
        it.institutionId,
        it.entryId,
        it.formId
      ]),
      groups: groups.map(g => [g.key, g.label, g.subGroups.map(sg => [sg.key, sg.label])])
    });
  }

  function renderChips(totalActive, breakdown) {
    const row = el('div', 'adc-inc-counters');
    row.setAttribute('aria-label', 'Resumen de inconsistencias pendientes');

    if (totalActive === 0) {
      const note = el('p', 'adc-inc-empty',
        'No se detectaron inconsistencias automáticas en este momento. Esto no implica que todos tus datos estén completos ni validados normativamente.');
      return note;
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

      const sig = buildSignature(activeItems, groups, {
        total: engineCounts.total,
        pending: engineCounts.pending,
        reviewed: engineCounts.reviewed,
        blocking: engineCounts.blocking
      }, expanded);

      if (!force && sig === lastSignature) {
        return { activeItems, groups, counts: engineCounts, breakdown };
      }
      lastSignature = sig;

      const hadFocusToggle = document.activeElement === toggleBtn;
      const hasItems = activeItems.length > 0;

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
          const intro = el('p', 'adc-inc-intro',
            'Se muestran errores comprobados, advertencias que requieren revisión e información pendiente del perfil y contexto actual. Revisá cada aviso antes de finalizar tus documentos.');
          bodyEl.append(intro);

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
        collapse(true);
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
    isExpanded: () => expanded
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mount);
  } else {
    mount();
  }
})();
