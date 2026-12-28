/* CAS-01 · DJ-01 sobre PDF oficial intacto */
(() => {
  const PAGE_W = 1008;
  const PAGE_H = 612;
  const PDF_URL = 'assets/formularios/DJ-01.pdf';
  const STORAGE_KEY = 'adc_dj01_casilleros_v1';
  const DASH_TEXT = '-------';
  const DASH_COLS = new Set(['licencia', 'revista', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes']);
  const pdfModuleURL = new URL('../../vendor/pdfjs/pdf.min.mjs', document.currentScript.src);
  const workerURL = new URL('pdf.worker.min.mjs', pdfModuleURL).href;

  // Geometría exacta medida en puntos sobre materiales/DDJJ_Formulario.pdf (1008 x 612 pt)
  const P1_ROWS = Object.freeze([
    { top: 128.44, h: 33.94 },
    { top: 162.88, h: 35.26 },
    { top: 198.64, h: 39.61 },
    { top: 238.75, h: 35.26 },
    { top: 274.51, h: 35.86 },
    { top: 310.87, h: 32.98 },
    { top: 344.35, h: 49.44 },
    { top: 394.29, h: 49.42 },
    { top: 444.21, h: 60.25 }
  ]);
  const P1_BODY = Object.freeze({
    x: 35.54,
    headerTop: 104.78,
    subHeaderTop: 116.06,
    top: 128.44,
    right: 987.36,
    bottom: 504.46,
    gap: 0.5,
    colEdges: [35.54, 191.80, 353.95, 389.35, 438.91, 495.45, 552.09, 615.81, 679.44, 736.08, 789.36, 838.92, 987.36]
  });
  const P1_COLS = Object.freeze([
    { key: 'institucion', label: 'Unidad Educativa u Oficina', x: 35.54, w: 155.76, minW: 90, maxW: 240, align: 'center', multiline: true, baseSize: 8 },
    { key: 'cargo', label: 'Cargo u Horas Cátedra', x: 191.80, w: 161.65, minW: 95, maxW: 245, align: 'center', multiline: true, baseSize: 8 },
    { key: 'licencia', label: 'Licencia (Art. N)', x: 353.95, w: 34.90, minW: 32, maxW: 72, align: 'center', multiline: false, baseSize: 8 },
    { key: 'revista', label: 'Situación de Revista', x: 389.35, w: 49.06, minW: 42, maxW: 85, align: 'center', multiline: false, baseSize: 8 },
    { key: 'lunes', label: 'Lunes', x: 438.91, w: 56.04, minW: 44, maxW: 92, align: 'center', multiline: true, baseSize: 7.5 },
    { key: 'martes', label: 'Martes', x: 495.45, w: 56.14, minW: 44, maxW: 92, align: 'center', multiline: true, baseSize: 7.5 },
    { key: 'miercoles', label: 'Miércoles', x: 552.09, w: 63.22, minW: 46, maxW: 95, align: 'center', multiline: true, baseSize: 7.5 },
    { key: 'jueves', label: 'Jueves', x: 615.81, w: 63.13, minW: 46, maxW: 95, align: 'center', multiline: true, baseSize: 7.5 },
    { key: 'viernes', label: 'Viernes', x: 679.44, w: 56.14, minW: 44, maxW: 92, align: 'center', multiline: true, baseSize: 7.5 },
    { key: 'desde', label: 'Fecha Desde', x: 736.08, w: 52.78, minW: 46, maxW: 75, align: 'center', multiline: false, baseSize: 7.5 },
    { key: 'hasta', label: 'Fecha Hasta', x: 789.36, w: 49.06, minW: 44, maxW: 75, align: 'center', multiline: false, baseSize: 7.5 }
  ]);

  const JUB_ROWS = Object.freeze([
    { top: 144.76, h: 9.70 },
    { top: 154.96, h: 9.70 },
    { top: 165.16, h: 9.70 },
    { top: 175.36, h: 18.34 }
  ]);
  const JUB_COLS = Object.freeze([
    { key: 'ley', label: 'Ley', x: 52.80, w: 55.82 },
    { key: 'importe', label: 'Importe', x: 119.90, w: 96.00 },
    { key: 'cargo', label: 'Cargo en que se obtuvo la Jubilación', x: 232.10, w: 241.70 }
  ]);

  // Actividades privadas y Jubilación quedan sin botones X (MNC-01) en Hoja 2.
  const P2_DEFS = Object.freeze([
    { id: 'dj01-p2-apellido', key: 'apellido', label: 'Apellido', page: 2, x: 579.31, top: 168.42, w: 272.15, h: 14, align: 'left', role: 'A', source: 'perfilApellidos' },
    { id: 'dj01-p2-nombre', key: 'nombre', label: 'Nombre', page: 2, x: 573.22, top: 191.22, w: 279.36, h: 14, align: 'left', role: 'A', source: 'perfilNombres' },
    { id: 'dj01-p2-dni', key: 'dni', label: 'D.N.I. N°', page: 2, x: 578.18, top: 214.29, w: 81.87, h: 14, align: 'center', role: 'A', source: 'dni' },
    { id: 'dj01-p2-clase', key: 'clase', label: 'Clase', page: 2, x: 694.54, top: 214.29, w: 80.01, h: 14, align: 'center', role: 'A', source: 'perfilClase' },
    { id: 'dj01-p2-sexo', key: 'sexo', label: 'Sexo', page: 2, x: 805.66, top: 214.29, w: 49.91, h: 14, align: 'center', role: 'A', source: 'sexo' },
    { id: 'dj01-p2-domicilio', key: 'domicilio', label: 'Domicilio', page: 2, x: 581.11, top: 237.33, w: 272.03, h: 14, align: 'left', role: 'A', source: 'perfilDomicilio' },
    { id: 'dj01-p2-localidad', key: 'localidad', label: 'Localidad', page: 2, x: 582.70, top: 260.37, w: 269.84, h: 14, align: 'left', role: 'A', source: 'perfilLocalidad' },
    { id: 'dj01-p2-titulo', key: 'titulo', label: 'Título que posee', page: 2, x: 615.55, top: 283.29, w: 237.18, h: 14, align: 'left', role: 'A', source: 'perfilTitulo' },
    { id: 'dj01-p2-otorgado', key: 'otorgado', label: 'Otorgado por', page: 2, x: 599.05, top: 306.33, w: 255.88, h: 14, align: 'left', role: 'A', source: 'perfilOtorgado' },
    { id: 'dj01-p2-registro', key: 'registro', label: 'N° de Registro', page: 2, x: 608.47, top: 329.25, w: 92.74, h: 14, align: 'center', role: 'A', source: 'perfilRegistro' },
    { id: 'dj01-p2-antiguedad', key: 'antiguedad', label: 'Antigüedad', page: 2, x: 763.06, top: 329.25, w: 90.97, h: 14, align: 'center', role: 'A', source: 'perfilAntiguedad' },
    { id: 'dj01-p2-presentada', key: 'presentada', label: 'Presentada ante', page: 2, x: 639.79, top: 363.83, w: 215.46, h: 14, align: 'left', role: 'A', source: 'djPresentedAt' },
    { id: 'dj01-p2-lugar', key: 'lugar', label: 'Lugar de declaración', page: 2, x: 529.71, top: 409.91, w: 200.00, h: 14, align: 'right', role: 'A', source: 'djP2.lugar' },
    { id: 'dj01-p2-fecha', key: 'fecha', label: 'Fecha de declaración', page: 2, x: 738.00, top: 409.91, w: 195.00, h: 14, align: 'left', role: 'A', source: 'djP2.fecha' },
    { id: 'dj01-p2-jub-beneficio', key: 'jubilacionBeneficio', label: 'Beneficio de Jubilación, Pensión o Retiro', page: 2, x: 54.80, top: 65.50, w: 417.00, h: 48.00, align: 'left', multiline: true, mnc: false, role: 'A', group: 'jubilacion' },
    ...JUB_ROWS.flatMap((row, r) => JUB_COLS.map(col => ({
      id: `dj01-p2-jub-${r}-${col.key}`,
      key: `jubilacion.${r}.${col.key}`,
      label: `Jubilación fila ${r + 1} · ${col.label}`,
      page: 2,
      x: col.x,
      top: row.top,
      w: col.w,
      h: row.h,
      align: 'left',
      mnc: false,
      role: 'A',
      group: 'jubilacion',
      baseSize: row.h < 12 ? 7.5 : 9
    }))),
    { id: 'dj01-p2-act-0', key: 'actividadesPrivadas.0', label: 'Actividades privadas (renglón 1)', page: 2, x: 54.80, top: 224.45, w: 417.00, h: 19.44, align: 'left', mnc: false, role: 'A', group: 'actividades' },
    { id: 'dj01-p2-act-1', key: 'actividadesPrivadas.1', label: 'Actividades privadas (renglón 2)', page: 2, x: 54.80, top: 244.37, w: 417.00, h: 20.40, align: 'left', mnc: false, role: 'A', group: 'actividades' },
    { id: 'dj01-p2-nombreizq', key: 'nombreizq', label: 'Comprobante · Apellido y Nombres', page: 2, x: 54.80, top: 304.50, w: 145.00, h: 14.50, align: 'left', multiline: true, baseSize: 9.5, minSize: 9, role: 'A', source: 'nombre' },
    { id: 'dj01-p2-diaizq', key: 'diaizq', label: 'Comprobante · Día', page: 2, x: 318.88, top: 349.19, w: 61.51, h: 14, align: 'center', role: 'B', receipt: true },
    { id: 'dj01-p2-mesizq', key: 'mesizq', label: 'Comprobante · Mes', page: 2, x: 67.12, top: 383.63, w: 88.50, h: 14, align: 'center', role: 'B', receipt: true },
    { id: 'dj01-p2-anioizq', key: 'anioizq', label: 'Comprobante · Año', page: 2, x: 188.29, top: 383.63, w: 71.03, h: 14, align: 'center', role: 'B', receipt: true }
  ]);

  const MNC_ALLOWED_IDS = new Set(P2_DEFS.filter(d => d.mnc).map(d => d.id));

  const ptToPctX = x => Number(((x / PAGE_W) * 100).toFixed(4));
  const ptToPctY = y => Number(((y / PAGE_H) * 100).toFixed(4));
  const escHtml = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function loadStore() {
    try {
      const raw = (globalThis.adcUserStorage || localStorage).getItem(STORAGE_KEY);
      if (!raw) return { values: {}, mnc: [], receiptMode: 'editable', extraRows: 0, jubiladoEnabled: false };
      const parsed = JSON.parse(raw);
      return {
        values: parsed?.values && typeof parsed.values === 'object' ? parsed.values : {},
        mnc: Array.isArray(parsed?.mnc) ? parsed.mnc.filter(id => MNC_ALLOWED_IDS.has(id)) : [],
        receiptMode: 'editable',
        extraRows: Number.isInteger(parsed?.extraRows) && parsed.extraRows >= 0 ? parsed.extraRows : 0,
        jubiladoEnabled: parsed?.jubiladoEnabled === true
      };
    } catch {
      return { values: {}, mnc: [], receiptMode: 'editable', extraRows: 0, jubiladoEnabled: false };
    }
  }

  let persisted = loadStore();
  let adminOverrides = {};
  let adminSplits = {};
  let lastSnapshot = null;
  let pdfBytesPromise = null;
  let pdfBgPromise = null;
  const pageBgCache = [null, null];
  let pdfPreviewUrl = null;
  let measureCtx = null;

  function textWidthPt(text, size = 8) {
    if (!measureCtx && typeof document !== 'undefined') {
      const c = document.createElement('canvas');
      measureCtx = c.getContext('2d');
    }
    if (measureCtx) {
      measureCtx.font = `600 ${size}px Arial, Helvetica, sans-serif`;
      return measureCtx.measureText(String(text || '')).width;
    }
    return String(text || '').length * size * 0.56;
  }

  function savePersisted() {
    try {
      (globalThis.adcUserStorage || localStorage).setItem(STORAGE_KEY, JSON.stringify({
        values: persisted.values,
        mnc: persisted.mnc,
        receiptMode: persisted.receiptMode,
        extraRows: persisted.extraRows,
        jubiladoEnabled: persisted.jubiladoEnabled
      }));
    } catch {}
  }

  const WEEKDAY_BOX_RE = /^dj01-p1-r\d+-(lunes|martes|miercoles|jueves|viernes)$/;
  const PERIOD_BOX_RE = /^dj01-p1-r(\d+)-(desde|hasta)$/;
  function normalizeWeekdayTimeText(value) {
    return String(value ?? '')
      .replace(/\b([01]?\d|2[0-3])[.:]([0-5]\d)\b/g, (_, h, m) => `${h.padStart(2, '0')}:${m}`)
      .replace(/(\b(?:[01]\d|2[0-3]):[0-5]\d)\s*(?:-|–|—|\/|\ba\b|\bal\b|\bhasta\b)\s*((?:[01]\d|2[0-3]):[0-5]\d\b)/gi, '$1 a $2');
  }
  function normalizePeriodCellText(value) {
    const clean = String(value ?? '').trim();
    if (!clean) return '';
    if (/^contin[uú]a$/i.test(clean)) return 'Continúa';
    if (/^sin\s*t[eé]rmino$/i.test(clean)) return 'Sin término';
    const parsed = window.adcDates?.parse ? window.adcDates.parse(clean) : null;
    if (parsed) return parsed.display;
    const iso = typeof djNormalizePeriodDate === 'function' ? djNormalizePeriodDate(clean) : null;
    if (iso) return typeof djFormatPeriodValue === 'function' ? djFormatPeriodValue(iso) : iso;
    return null;
  }

  function formatRowCol(row, colKey) {
    if (!row) return '';
    if (colKey === 'institucion') return String(row.institution || '');
    if (colKey === 'cargo') {
      const subj = String(row.subject || '').trim();
      if (row.type === 'cargo') return [subj, row.turno].filter(Boolean).join('\n');
      const course = typeof djCourseOrdinal === 'function' ? djCourseOrdinal(row.course) : String(row.course || '');
      const hrs = row.transfer && row.hours === '' ? '' : `${Number(row.hours) || 0} hs`;
      const isHigher = /superior|terciari/i.test(String(row.institutionLevel || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim());
      if (isHigher) {
        const line1 = [subj, course].filter(Boolean).join(' - ');
        const line2 = String(row.career || '').trim();
        const line3 = [hrs, row.turno].filter(Boolean).join(' · ');
        return [line1, line2, line3].filter(Boolean).join('\n');
      }
      return [subj, course, [hrs, row.turno].filter(Boolean).join(' · ')].filter(Boolean).join('\n');
    }
    if (colKey === 'licencia') return row.transfer ? String(row.article || '') : '';
    if (colKey === 'revista') return String(row.revista || '');
    const dayIndex = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes'].indexOf(colKey);
    if (dayIndex >= 0) {
      if (row.transfer && row.affected) return '—';
      return (row.intervals || [])
        .filter(v => Number(v.day) === dayIndex)
        .map(v => normalizeWeekdayTimeText(`${v.start || ''} a ${v.end || ''}`))
        .join('\n');
    }
    if (colKey === 'desde') return typeof djFormatPeriodValue === 'function' ? djFormatPeriodValue(row.period?.desde || '') : String(row.period?.desde || '');
    if (colKey === 'hasta') {
      if (row.period?.modo === 'fecha') return typeof djFormatPeriodValue === 'function' ? djFormatPeriodValue(row.period.hasta || '') : String(row.period.hasta || '');
      if (row.period?.modo === 'sin-termino') return 'Sin término';
      return 'Continúa';
    }
    return '';
  }

  // Ayuda de revisión, independiente de la validación de salida y del PDF.
  // Confirmaciones sólo en memoria: se renuevan al cambiar cuenta, contexto o datos.
  const profileReviewAccepted = new Set();
  let profileReviewScope = '';
  const REVIEW_DAYS = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes'];
  function reviewText(value, key) {
    let text = String(value ?? '').trim();
    if (/^[—–-]+$/.test(text)) return '';
    if (REVIEW_DAYS.includes(key)) {
      text = normalizeWeekdayTimeText(text);
      return text.split(/\r?\n/).map(line => line.trim().replace(/\s+/g, ' ')).filter(Boolean).sort().join('\n');
    }
    if (key === 'desde' || key === 'hasta') text = normalizePeriodCellText(text) ?? text;
    return text.replace(/\s+/g, ' ').toLocaleLowerCase('es');
  }
  function getProfileReview(snapshot = lastSnapshot, state = persisted) {
    if (!snapshot) return [];
    const values = state.values || {};
    // Las fechas mantienen su sincronización histórica con el perfil. Comparar
    // contra la fuente vigente evita avisar contra una foto anterior al tecleo.
    const rows = snapshot === lastSnapshot && typeof djSnapshotRows === 'function'
      ? djSnapshotRows() : snapshot.rows || [];
    const indexes = new Set(rows.map((_, index) => index));
    for (const id of Object.keys(values)) {
      const match = /^dj01-p1-r(\d+)-/.exec(id);
      if (match) indexes.add(Number(match[1]) - 1);
    }
    const items = [];
    for (const index of [...indexes].sort((a, b) => a - b)) {
      const row = rows[index];
      const fields = P1_COLS.map(col => {
        const id = `dj01-p1-r${index + 1}-${col.key}`;
        const base = row ? formatRowCol(row, col.key) : '';
        const value = Object.hasOwn(values, id) ? String(values[id] ?? '') : base;
        return { id, key: col.key, label: col.label, base, value };
      });
      const changed = fields.filter(field => reviewText(field.value, field.key) !== reviewText(field.base, field.key));
      if (!changed.length) continue;
      const occupied = fields.some(field => reviewText(field.value, field.key));
      const kind = !row ? 'extra' : occupied ? 'different' : 'missing';
      const identity = rowIdentityKey(row, index);
      const fingerprint = JSON.stringify([kind, identity, fields.map(field => [field.key, field.base, field.value])]);
      items.push({ index, kind, identity, fingerprint, fields: changed,
        title: row ? [row.institution, row.subject, row.course].filter(Boolean).join(' · ') : `Fila ${index + 1} agregada manualmente` });
    }
    // La selección del usuario se conserva. No inferimos vigencia ni obligación legal.
    if (!rows.some(row => row.transfer) && typeof djOrderedEntries === 'function' && typeof djSelected === 'function') {
      for (const entry of djOrderedEntries().filter(entry => !djSelected(entry))) {
        const fingerprint = JSON.stringify(['excluded', entry.key, entry.i.name, entry.e]);
        items.push({ kind: 'excluded', identity: entry.key, fingerprint, fields: [],
          title: [entry.i.name, entry.e.subject || entry.e.cargoName, entry.e.course].filter(Boolean).join(' · ') });
      }
    }
    return items;
  }
  function reviewScope(snapshot) {
    const session = window.adcTra01Panel?.getActiveSession?.();
    const context = session?.open && session.step === 'dj01' ? [session.source, session.id] : ['standalone'];
    const scope = JSON.stringify([window.adcUserStorage?.scope?.() || '', context, snapshot?.presentedAt || '']);
    if (scope !== profileReviewScope) {
      profileReviewAccepted.clear();
      profileReviewScope = scope;
    }
  }
  let profileReviewDialog = null;
  let profileReviewFingerprint = null;
  let profileReviewDialogScope = '';
  let profileReviewReturnFocus = null;
  let profileReviewReturn = null;

  function closeProfileReview(focus = true) {
    if (profileReviewDialog?.open) profileReviewDialog.close();
    profileReviewDialog?.replaceChildren();
    profileReviewFingerprint = null;
    if (focus) (profileReviewReturnFocus?.isConnected ? profileReviewReturnFocus
      : document.querySelector('#djPreview [data-dj01-review-action="open"]'))?.focus({ preventScroll: true });
  }

  function profileReviewMessage(item) {
    return item.kind === 'extra' ? 'Esta fila no tiene un cargo de origen en el perfil. Revisá si corresponde incluirla.'
      : item.kind === 'excluded' ? 'Este cargo del perfil no está seleccionado. Revisá si corresponde a esta declaración.'
      : item.kind === 'missing' ? 'Los datos de este cargo del perfil quedaron vacíos en la declaración.'
      : 'El dato difiere de Mi Perfil Docente. Elegí cuál corresponde; el perfil también puede necesitar una corrección.';
  }

  function positionProfileReview() {
    const dialog = profileReviewDialog;
    if (!dialog?.open) return;
    const rect = dialog.getBoundingClientRect();
    if (window.innerWidth <= 600) {
      dialog.style.left = '8px';
      dialog.style.top = `${Math.max(8, window.innerHeight - rect.height - 8)}px`;
      return;
    }
    const index = getProfileReview().findIndex(item => item.fingerprint === profileReviewFingerprint);
    const root = document.getElementById('djPreview');
    const anchor = root?.querySelector(`[data-dj01-review-index="${index}"]`) || root?.querySelector('[data-dj01-review-action="open"]');
    const box = anchor?.getBoundingClientRect();
    dialog.style.left = `${Math.min(Math.max(12, (box?.left || 12) + 28), window.innerWidth - rect.width - 12)}px`;
    const below = (box?.bottom || 12) + 10;
    dialog.style.top = `${below + rect.height < window.innerHeight - 12 ? below : Math.max(12, (box?.top || 12) - rect.height - 10)}px`;
  }

  function currentProfileReviewItem() {
    reviewScope(lastSnapshot);
    if (profileReviewDialogScope !== profileReviewScope) { closeProfileReview(false); return null; }
    return getProfileReview().find(item => item.fingerprint === profileReviewFingerprint) || null;
  }

  function profileReviewNotice(message) {
    const mount = document.querySelector('#djPreview [data-dj01-profile-review]');
    if (!mount) return;
    mount.querySelector('[data-dj01-review-status]').textContent = message;
    mount.querySelector('.dj01-review-notice').hidden = false;
    mount.querySelector('[data-dj01-review-action="next"]').hidden = !getProfileReview().some(item => !profileReviewAccepted.has(item.fingerprint));
    mount.hidden = false;
    mount.querySelector('[data-dj01-review-action="open"]')?.focus({ preventScroll: true });
  }

  function openProfileReview(item, trigger = document.activeElement) {
    if (!item) return;
    const dialog = ensureProfileReviewDialog();
    if (!dialog.open) profileReviewReturnFocus = trigger;
    profileReviewFingerprint = item.fingerprint;
    profileReviewDialogScope = profileReviewScope;
    const accepted = profileReviewAccepted.has(item.fingerprint), fields = item.fields;
    const timesOnly = fields.length && fields.every(field => REVIEW_DAYS.includes(field.key));
    const title = accepted ? 'Diferencia confirmada' : item.kind === 'extra' ? '¿Corresponde esta fila?'
      : item.kind === 'excluded' || item.kind === 'missing' ? '¿Falta incluir este cargo?'
      : timesOnly && fields.length === 1 ? `${fields[0].label}: hay una diferencia` : 'Revisá esta fila';
    const details = fields.map(field => `<div class="dj01-review-field"><b>${escHtml(field.label)}</b><div class="dj01-review-compare"><div>Mi Perfil Docente<strong>${escHtml(field.base || 'Sin dato')}</strong></div><div>Esta DJ-01<strong>${escHtml(field.value || 'Sin dato')}</strong></div></div></div>`).join('');
    const restoreLabel = item.kind === 'extra' ? 'Quitar esta fila de la DJ-01' : item.kind === 'excluded' ? 'Agregar a esta DJ-01' : 'Usar datos del perfil';
    const acceptLabel = item.kind === 'excluded' || item.kind === 'missing' ? 'No corresponde a esta declaración' : item.kind === 'extra' ? 'Sí, corresponde incluirla' : 'Conservar lo mío · Es intencional';
    const index = getProfileReview().findIndex(entry => entry.fingerprint === item.fingerprint);
    dialog.innerHTML = `<div class="dj01-review-popup-head"><div><span class="dj01-review-popup-tag">${item.index === undefined ? 'Cargo sin incluir' : `Fila ${item.index + 1}`}</span><h2 id="dj01ProfileReviewTitle">${escHtml(title)}</h2></div><button type="button" data-dj01-review-action="close" class="dj01-review-close" autofocus aria-label="Cerrar revisión">×</button></div><div class="dj01-review-popup-body"><p class="dj01-review-context">${escHtml(item.title)}</p><p>${escHtml(profileReviewMessage(item))}</p>${details}<div class="dj01-review-choices" data-dj01-review-choices>${accepted ? '<button type="button" data-dj01-review-action="reopen">Volver a revisar</button>' : `<button type="button" class="dj01-review-primary" data-dj01-review-action="restore">${restoreLabel}</button>${fields.length ? `<button type="button" data-dj01-review-action="edit">${timesOnly ? 'Editar horario en esta DJ-01' : 'Editar en esta DJ-01'}</button>` : ''}<button type="button" class="dj01-review-quiet" data-dj01-review-action="accept">${acceptLabel}</button>`}</div><form data-dj01-review-editor hidden>${fields.map(field => `<label>${escHtml(field.label)}<textarea data-dj01-review-field="${field.id}" rows="${REVIEW_DAYS.includes(field.key) ? 3 : 2}">${escHtml(field.value)}</textarea></label>`).join('')}<button type="submit" class="dj01-review-primary">Aplicar a esta DJ-01</button><p class="dj01-review-edit-hint">Conservá el formato del formulario. Para horarios podés escribir varios intervalos, uno por línea.</p></form><div class="dj01-review-profile-hint">¿El dato del perfil necesita una corrección?<br><button type="button" class="dj01-review-profile-link" data-dj01-review-action="profile">Verificar en Mi Perfil Docente ↗</button></div></div><div class="dj01-review-popup-foot"><button type="button" data-dj01-review-action="previous">← Anterior</button><span>${index + 1} de ${getProfileReview().length} avisos</span><button type="button" data-dj01-review-action="next">Siguiente →</button></div>`;
    if (!dialog.open) dialog.showModal();
    positionProfileReview();
    dialog.querySelector('[data-dj01-review-action="close"]').focus({ preventScroll: true });
  }

  function ensureProfileReviewDialog() {
    if (profileReviewDialog) return profileReviewDialog;
    const dialog = document.createElement('dialog');
    dialog.className = 'dj01-review-popup';
    dialog.setAttribute('aria-labelledby', 'dj01ProfileReviewTitle');
    document.body.append(dialog);
    profileReviewDialog = dialog;
    dialog.addEventListener('cancel', event => { event.preventDefault(); closeProfileReview(); });
    dialog.addEventListener('click', event => {
      if (event.target === dialog) {
        const r = dialog.getBoundingClientRect();
        if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) closeProfileReview();
        return;
      }
      const action = event.target.closest('[data-dj01-review-action]')?.dataset.dj01ReviewAction;
      if (!action) return;
      if (action === 'close') { closeProfileReview(); return; }
      const item = currentProfileReviewItem();
      if (!item) { closeProfileReview(); return; }
      if (action === 'next' || action === 'previous') {
        const list = getProfileReview(), index = list.findIndex(entry => entry.fingerprint === item.fingerprint);
        openProfileReview(list[(index + (action === 'next' ? 1 : -1) + list.length) % list.length]);
        return;
      }
      if (action === 'edit') {
        dialog.querySelector('[data-dj01-review-choices]').hidden = true;
        const editor = dialog.querySelector('[data-dj01-review-editor]');
        editor.hidden = false; editor.querySelector('textarea')?.focus(); positionProfileReview();
        return;
      }
      if (action === 'profile') { openProfileFromReview(item); return; }
      closeProfileReview(false);
      if (action === 'accept') profileReviewAccepted.add(item.fingerprint);
      if (action === 'reopen') profileReviewAccepted.delete(item.fingerprint);
      if (action === 'restore') {
        if (item.kind === 'excluded') {
          if (typeof djSelect === 'function') djSelect(item.identity, true);
        } else {
          item.fields.forEach(field => { delete persisted.values[field.id]; });
          savePersisted();
          if (typeof djRender === 'function') djRender();
          refreshOpenPdfPreview();
        }
        window.adcDJ01Drafts?.notifyEdit?.('profile-review');
      }
      refreshProfileReview(document.getElementById('djPreview'));
      profileReviewNotice(action === 'restore' ? '✓ Declaración actualizada. El perfil conserva sus datos.' : action === 'accept' ? '✓ Decisión confirmada. Los datos se conservan.' : 'Diferencia pendiente de revisión.');
    });
    dialog.addEventListener('submit', event => {
      if (!event.target.matches('[data-dj01-review-editor]')) return;
      event.preventDefault();
      if (!currentProfileReviewItem()) { closeProfileReview(); return; }
      const changes = [...event.target.querySelectorAll('[data-dj01-review-field]')].map(input => ({ id: input.dataset.dj01ReviewField, value: input.value }));
      closeProfileReview(false);
      for (const change of changes) {
        const root = document.getElementById('djPreview'), box = root?.querySelector(`[data-dj01-box="${change.id}"]`), input = box?.querySelector('[data-dj01-input]');
        if (!input) continue;
        input.value = change.value;
        // El mismo recorrido de edición real conserva normalización, validación
        // y sincronización histórica de fechas, sin otra lógica de guardado.
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
      }
      refreshOpenPdfPreview(); refreshProfileReview(document.getElementById('djPreview'));
      profileReviewNotice('✓ Datos editados en esta DJ-01. Las diferencias que continúan siguen marcadas.');
    });
    window.addEventListener('resize', positionProfileReview);
    window.addEventListener('scroll', positionProfileReview, { capture: true, passive: true });
    const reset = () => {
      closeProfileReview(false); profileReviewAccepted.clear(); profileReviewReturn = null;
      profileReviewReturnFocus = null;
      document.querySelector('[data-dj01-review-return]')?.remove();
    };
    window.addEventListener('adc:account-locked', reset);
    window.addEventListener('adc:user-storage', event => { if (['bound', 'locked'].includes(event.detail?.type)) reset(); });
    window.adcNavigation?.onNavigate?.(view => {
      if (view !== 'dj') closeProfileReview(false);
      if (view !== 'profile') document.querySelector('[data-dj01-review-return]')?.remove();
    });
    return dialog;
  }

  function openProfileFromReview(item) {
    const entry = typeof djEntries === 'function' ? djEntries().find(entry => `uid:${entry.key}` === item.identity || entry.key === item.identity) : null;
    const scope = window.adcUserStorage?.scope?.() || '', openSession = window.adcTra01Panel?.getActiveSession?.();
    const inProcedure = window.adcTra01Panel?.isActiveForForm?.('dj01')
      || (openSession?.source === 'long' && document.getElementById('adcLongTreatmentSide')?.getClientRects().length);
    const session = inProcedure && openSession?.open ? openSession : null;
    closeProfileReview(false);
    const navigated = window.adcNavigation?.go ? window.adcNavigation.go('profile') : typeof tab === 'function' ? tab('profile') : false;
    if (navigated === false) return;
    profileReviewReturn = { scope, session };
    const profile = document.getElementById('profile');
    if (!profile) return;
    let back = profile.querySelector('[data-dj01-review-return]');
    if (!back) {
      back = document.createElement('button'); back.type = 'button'; back.className = 'dj01-review-return'; back.dataset.dj01ReviewReturn = '';
      back.textContent = '← Volver a la misma DJ-01'; profile.prepend(back);
      back.addEventListener('click', async () => {
        const context = profileReviewReturn;
        if (!context || context.scope !== (window.adcUserStorage?.scope?.() || '')) return;
        back.disabled = true;
        try {
          const restored = context.session?.open && context.session.id
            ? await window.adcTra01Panel?.resumeManagement?.(context.session.id, context.session.source)
            : window.adcNavigation?.go?.('dj');
          if (restored === false) back.textContent = 'No se pudo volver a la DJ-01. Reintentar';
        } catch {
          back.textContent = 'No se pudo volver a la DJ-01. Reintentar';
        } finally { back.disabled = false; }
      });
    }
    if (entry) {
      const instPanel = profile.querySelector(`[data-inst-panel="${CSS.escape(String(entry.i.id))}"]`);
      if (instPanel?.hidden && typeof perfilToggleInstitucion === 'function') perfilToggleInstitucion(entry.i.id);
      const cargo = [...profile.querySelectorAll('[data-cargo-panel]')].find(el => el.dataset.cargoPanel === entry.key);
      if (cargo?.hidden && typeof perfilToggleCargo === 'function') perfilToggleCargo(entry.key);
      const hours = [...profile.querySelectorAll('[data-horarios-panel]')].find(el => el.dataset.horariosPanel === entry.key);
      if (hours?.hidden && typeof perfilToggleHorarios === 'function') perfilToggleHorarios(entry.key);
      const target = cargo || instPanel;
      target?.scrollIntoView({ block: 'center', behavior: 'instant' });
      (target?.querySelector('input:not([type="hidden"]), select, button') || back)?.focus({ preventScroll: true });
    } else back.focus();
  }

  function refreshProfileReview(root) {
    if (!root || root.id !== 'djPreview' || !lastSnapshot) return;
    reviewScope(lastSnapshot);
    const items = getProfileReview(), fingerprints = new Set(items.map(item => item.fingerprint));
    for (const fingerprint of profileReviewAccepted) if (!fingerprints.has(fingerprint)) profileReviewAccepted.delete(fingerprint);
    if (profileReviewDialog?.open && (profileReviewDialogScope !== profileReviewScope || !fingerprints.has(profileReviewFingerprint))) closeProfileReview(false);
    const pending = items.filter(item => !profileReviewAccepted.has(item.fingerprint));
    let mount = root.querySelector('[data-dj01-profile-review]');
    if (!mount) {
      mount = document.createElement('div'); mount.className = 'dj01-profile-review'; mount.dataset.dj01ProfileReview = '';
      mount.innerHTML = '<button type="button" data-dj01-review-action="open" class="dj01-review-count"></button><div class="dj01-review-notice" hidden><span data-dj01-review-status role="status" aria-live="polite"></span><button type="button" data-dj01-review-action="next">Siguiente aviso →</button><button type="button" data-dj01-review-action="dismiss" aria-label="Cerrar aviso">×</button></div><span class="dj01-review-sr" id="dj01ProfileReviewHint">Fila para revisar con Mi Perfil Docente. Abrí el signo de aviso para corregir o confirmar sin salir del formulario.</span>';
      root.prepend(mount);
    }
    mount.hidden = !items.length;
    const count = mount.querySelector('[data-dj01-review-action="open"]'); count.classList.toggle('is-confirmed', !pending.length);
    count.innerHTML = `<span aria-hidden="true">${pending.length || '✓'}</span>${pending.length ? `${pending.length} aviso${pending.length === 1 ? '' : 's'} en el formulario` : 'Todo revisado · Ver decisiones'}`;
    root.querySelectorAll('[data-dj01-review-index]').forEach(el => { if (el.matches('button')) el.remove(); else delete el.dataset.dj01ReviewIndex; });
    root.querySelectorAll('.dj01-profile-row, .dj01-profile-time').forEach(el => {
      el.classList.remove('dj01-profile-row', 'dj01-profile-time');
      const input = el.querySelector('[data-dj01-input]');
      const remaining = (input?.getAttribute('aria-describedby') || '').split(/\s+/).filter(id => id && !id.startsWith('dj01ProfileReview'));
      if (remaining.length) input.setAttribute('aria-describedby', remaining.join(' ')); else input?.removeAttribute('aria-describedby');
    });
    const paper = root.querySelector('#djSheet1 [data-dj01-paper="1"]'), layout = computePage1Layout(lastSnapshot);
    let excluded = 0;
    items.forEach((item, index) => {
      if (profileReviewAccepted.has(item.fingerprint)) return;
      if (item.index !== undefined) {
        root.querySelectorAll(`[data-dj01-box^="dj01-p1-r${item.index + 1}-"]`).forEach(el => {
          el.classList.add('dj01-profile-row'); const input = el.querySelector('[data-dj01-input]');
          if (input) input.setAttribute('aria-describedby', [input.getAttribute('aria-describedby'), 'dj01ProfileReviewHint'].filter(Boolean).join(' '));
        });
        item.fields.filter(field => REVIEW_DAYS.includes(field.key)).forEach(field => {
          const box = root.querySelector(`[data-dj01-box="${field.id}"]`);
          if (box) { box.classList.add('dj01-profile-time'); box.dataset.dj01ReviewIndex = String(index); }
        });
      }
      if (!paper) return;
      const button = document.createElement('button'); button.type = 'button'; button.dataset.dj01ReviewIndex = String(index);
      button.setAttribute('aria-label', `${item.index === undefined ? 'Cargo sin incluir' : `Revisar fila ${item.index + 1}`} · ${item.title}`); button.setAttribute('aria-haspopup', 'dialog');
      const row = item.index === undefined ? null : layout.rowMetas[item.index];
      if (row) {
        // El margen izquierdo ya contiene arrastre y flechas de orden: el aviso
        // usa el margen derecho libre, sin interceptar esos controles.
        button.className = 'dj01-review-row-alert'; button.textContent = '!'; button.style.right = '.3%'; button.style.top = `${ptToPctY(row.top + row.h / 2)}%`; paper.append(button);
      } else if (!excluded++) {
        const blank = layout.rowMetas[layout.firstEmptyRow]; button.className = 'dj01-review-missing-alert'; button.textContent = '+ Cargo sin incluir';
        if (blank) { button.style.left = '4%'; button.style.top = `${ptToPctY(blank.top + 3)}%`; paper.append(button); }
        else mount.append(button);
      }
    });
    if (root.dataset.dj01ProfileReviewBound === '1') return;
    root.dataset.dj01ProfileReviewBound = '1';
    root.addEventListener('click', event => {
      const action = event.target.closest('[data-dj01-review-action]')?.dataset.dj01ReviewAction;
      if (action === 'dismiss') { root.querySelector('.dj01-review-notice').hidden = true; return; }
      if (action === 'open' || action === 'next') {
        const all = getProfileReview(); openProfileReview(all.find(item => !profileReviewAccepted.has(item.fingerprint)) || all[0], event.target.closest('button')); return;
      }
      const marker = event.target.closest('[data-dj01-review-index]');
      if (!marker || (event.target.closest('button') && !marker.matches('button'))) return;
      event.preventDefault(); openProfileReview(getProfileReview()[Number(marker.dataset.dj01ReviewIndex)], marker.matches('button') ? marker : marker.querySelector('[data-dj01-input]'));
    });
  }

  function estimateLineCount(text, maxWidth, fontSize) {
    const clean = String(text || '').trim();
    if (!clean) return 1;
    let lines = 0;
    const usableW = Math.max(12, maxWidth - 6);
    for (const para of clean.split(/\r?\n/)) {
      const words = para.split(/\s+/).filter(Boolean);
      if (!words.length) {
        lines++;
        continue;
      }
      let cur = '';
      let paraLines = 1;
      for (const word of words) {
        const next = cur ? `${cur} ${word}` : word;
        if (cur && textWidthPt(next, fontSize) > usableW) {
          paraLines++;
          cur = word;
        } else {
          cur = next;
        }
      }
      lines += paraLines;
    }
    return Math.max(1, lines);
  }

  function computePage1Layout(snapshot, stateOverride = null) {
    const state = stateOverride || persisted;
    const valuesMap = state.values || {};
    const rows = snapshot?.rows || [];
    const totalRows = Math.max(9 + (state.extraRows || 0), rows.length);
    const cellValues = Array.from({ length: totalRows }, (_, r) => {
      const rowData = rows[r] || null;
      return P1_COLS.map(col => {
        const id = `dj01-p1-r${r + 1}-${col.key}`;
        return Object.hasOwn(valuesMap, id) ? valuesMap[id] : formatRowCol(rowData, col.key);
      });
    });

    // 1. Autoajuste horizontal de columnas al contenido
    let needsColAdjust = false;
    const desiredWidths = P1_COLS.map((col, c) => {
      let maxLineW = 0;
      for (let r = 0; r < totalRows; r++) {
        const val = cellValues[r][c];
        if (!val) continue;
        for (const seg of String(val).split(/\r?\n/)) {
          const w = textWidthPt(seg.trim(), col.baseSize) + 8;
          if (w > maxLineW) maxLineW = w;
        }
      }
      if (maxLineW > col.w * 1.18) needsColAdjust = true;
      return Math.max(col.minW, Math.min(col.maxW, Math.max(col.w, maxLineW)));
    });

    let colMetas;
    let colEdges;
    let col11Right;
    if (!needsColAdjust) {
      colEdges = [...P1_BODY.colEdges];
      colMetas = P1_COLS.map(col => ({ ...col }));
      col11Right = P1_BODY.colEdges[11] - P1_BODY.gap;
    } else {
      const col12Width = 132;
      const totalAvail = P1_BODY.right - P1_BODY.x - col12Width - P1_BODY.gap * 12;
      const minSum = P1_COLS.reduce((sum, col) => sum + col.minW, 0);
      const extraDesired = desiredWidths.map((dw, c) => Math.max(0, dw - P1_COLS[c].minW));
      const extraSum = extraDesired.reduce((a, b) => a + b, 0) || 1;
      const extraAvail = Math.max(0, totalAvail - minSum);
      const widths = P1_COLS.map((col, c) => col.minW + (extraDesired[c] / extraSum) * extraAvail);
      colEdges = [P1_BODY.x];
      colMetas = [];
      let curX = P1_BODY.x;
      for (let c = 0; c < P1_COLS.length; c++) {
        const w = widths[c];
        colMetas.push({ ...P1_COLS[c], x: curX, w });
        curX += w + P1_BODY.gap;
        colEdges.push(curX);
      }
      col11Right = curX - P1_BODY.gap;
      colEdges.push(P1_BODY.right);
    }

    // 2. Autoajuste vertical de filas manteniendo la leyenda y firma inferior fijas
    let needsRowHeightAdjust = totalRows > 9;
    const neededHeights = [];
    for (let r = 0; r < totalRows; r++) {
      let maxLines = 1;
      let hasText = false;
      for (let c = 0; c < P1_COLS.length; c++) {
        const val = cellValues[r][c];
        if (!String(val || '').trim()) continue;
        hasText = true;
        const lines = estimateLineCount(val, colMetas[c].w, colMetas[c].baseSize);
        if (lines > maxLines) maxLines = lines;
      }
      const padTop = 4;
      const padBot = 2;
      const neededH = padTop + padBot + maxLines * 9.8;
      if (r < 9 && neededH > P1_ROWS[r].h) needsRowHeightAdjust = true;
      neededHeights.push({ hasText, neededH });
    }

    let rowMetas;
    const totalBodyH = P1_BODY.bottom - P1_BODY.top;
    if (!needsRowHeightAdjust && !needsColAdjust) {
      rowMetas = P1_ROWS.map((r, idx) => ({ rowIndex: idx, top: r.top, h: r.h }));
    } else {
      const weights = neededHeights.map((info, r) => {
        if (totalRows <= 9) {
          const base = P1_ROWS[r]?.h || 34;
          return info.hasText ? Math.max(base, info.neededH) : Math.max(16, base * 0.72);
        }
        return info.hasText ? Math.max(20, info.neededH) : Math.max(14, totalBodyH / totalRows * 0.65);
      });
      const weightSum = weights.reduce((a, b) => a + b, 0) || 1;
      let curTop = P1_BODY.top;
      rowMetas = weights.map((w, idx) => {
        const h = (w / weightSum) * totalBodyH;
        const meta = { rowIndex: idx, top: curTop, h: Math.max(8, h - (idx < totalRows - 1 ? 0.5 : 0)) };
        curTop += h;
        return meta;
      });
    }

    // 3. Primera fila vacía considerando carga de Perfil y edición manual
    let lastOccupied = -1;
    for (let r = 0; r < totalRows; r++) {
      if (cellValues[r].some(v => String(v || '').trim() !== '')) {
        lastOccupied = r;
      }
    }
    const firstEmptyRow = lastOccupied + 1;

    return {
      totalRows,
      cellValues,
      colMetas,
      colEdges,
      col11Right,
      rowMetas,
      firstEmptyRow,
      needsHeaderRedraw: needsColAdjust,
      needsBodyRedraw: totalRows > 9 || needsColAdjust || needsRowHeightAdjust
    };
  }

  const LOWER_WORDS = new Set(['de', 'del', 'la', 'las', 'los', 'el', 'y', 'en']);

  function formatLocalityName(raw) {
    const clean = String(raw || '').replace(/\s+/g, ' ').trim();
    if (!clean) return '';
    const isUniformCase = clean === clean.toUpperCase() || clean === clean.toLowerCase();
    if (!isUniformCase) return clean;
    return clean.toLowerCase().split(' ').map((word, idx) => {
      if (!word) return '';
      if (idx > 0 && LOWER_WORDS.has(word)) return word;
      return word.charAt(0).toUpperCase() + word.slice(1);
    }).join(' ');
  }

  function formatLugarChaco(raw) {
    const clean = String(raw || '').replace(/\s+/g, ' ').trim();
    if (!clean) return '';
    const base = clean.replace(/,\s*chaco$/i, '').replace(/,+$/, '').trim();
    if (!base) return '';
    return `${formatLocalityName(base)}, Chaco`;
  }

  function resolvePresentedLugar(presentedName, instId) {
    const list = typeof inst !== 'undefined' && Array.isArray(inst) ? inst : [];
    const wantedId = String(instId || (typeof djPresentedAt !== 'undefined' ? djPresentedAt : '') || '').trim();
    const wantedName = String(presentedName || '').trim();
    let school = wantedId ? list.find(i => String(i.id) === wantedId) : null;
    if (!school && wantedName) school = list.find(i => String(i.name || '').trim() === wantedName) || null;
    let loc = String(school?.localidad || '').trim();
    if (!loc && (school?.name || wantedName)) {
      if (window.adcSchoolContacts?.candidates) {
        const matches = window.adcSchoolContacts.candidates(school?.name || wantedName) || [];
        const uniqueLocs = [...new Set(matches.map(m => String(m.localidad || '').trim()).filter(Boolean))];
        if (uniqueLocs.length === 1) loc = uniqueLocs[0];
      }
      if (!loc && window.adcEscuelasChaco?.registros) {
        const normKey = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
        const q = normKey(school?.name || wantedName);
        const exact = window.adcEscuelasChaco.registros.find(r => normKey(r.nombre) === q);
        if (exact?.localidad) loc = String(exact.localidad).trim();
      }
    }
    return formatLugarChaco(loc);
  }

  function syncLugarFromPresented(presentedName, instId, root, persistSide = true) {
    const nextLugar = resolvePresentedLugar(presentedName, instId);
    if (!nextLugar) return '';
    persisted.values['dj01-p2-lugar'] = nextLugar;
    const scope = root || document;
    const lugarBox = scope.querySelector('#djSheet2 [data-dj01-box="dj01-p2-lugar"]') || document.querySelector('#djSheet2 [data-dj01-box="dj01-p2-lugar"]');
    if (lugarBox) {
      const inp = lugarBox.querySelector('[data-dj01-input="dj01-p2-lugar"]');
      if (inp && inp.value !== nextLugar) inp.value = nextLugar;
      const printSpan = lugarBox.querySelector('.dj01-box-print');
      if (printSpan) printSpan.textContent = nextLugar;
    }
    if (typeof djP2 === 'object') {
      djP2.lugar = nextLugar;
      const sideLugar = document.querySelector('#djP2Editor [data-djp2="lugar"]');
      if (sideLugar && sideLugar.value !== nextLugar) sideLugar.value = nextLugar;
      if (persistSide) {
        try {
          (globalThis.adcUserStorage || localStorage).setItem('adc_dj_page2_details', JSON.stringify({
            fecha: djP2.fecha || '',
            lugar: djP2.lugar || '',
            copiarFecha: djP2.copiarFecha === true
          }));
        } catch {}
      }
    }
    savePersisted();
    return nextLugar;
  }

  const MESES_ES = Object.freeze(['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']);

  function todayIsoDate() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function formatDateEsFromIso(iso) {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || '').trim());
    if (!match) return '';
    const y = Number(match[1]);
    const m = Number(match[2]);
    const d = Number(match[3]);
    if (m < 1 || m > 12 || d < 1 || d > 31) return '';
    return `${d} de ${MESES_ES[m - 1]} de ${y}`;
  }

  function parseDateEsToIso(text) {
    const clean = String(text || '').trim();
    if (!clean) return '';
    if (/^\d{4}-\d{2}-\d{2}$/.test(clean)) return formatDateEsFromIso(clean) ? clean : '';
    const slash = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(clean);
    if (slash) {
      const iso = `${slash[3]}-${slash[2].padStart(2, '0')}-${slash[1].padStart(2, '0')}`;
      return formatDateEsFromIso(iso) ? iso : '';
    }
    const long = /^(\d{1,2})\s+de\s+([a-záéíóú]+)\s+de\s+(\d{4})$/i.exec(clean);
    if (!long && window.adcDates?.parse) return window.adcDates.parse(clean)?.iso || '';
    if (long) {
      const mIdx = MESES_ES.indexOf(long[2].toLowerCase());
      if (mIdx >= 0) {
        const iso = `${long[3]}-${String(mIdx + 1).padStart(2, '0')}-${long[1].padStart(2, '0')}`;
        return formatDateEsFromIso(iso) ? iso : '';
      }
    }
    return '';
  }

  function computeNombreIzqBox(def, val) {
    const clean = String(val || '').trim();
    const wAt9 = clean ? textWidthPt(clean, 9) + 10 : 0;
    if (wAt9 <= 145) {
      return { ...def, x: 54.80, top: 304.50, w: 145.00, h: 14.50, baseSize: 9.5, minSize: 9, multiline: true };
    }
    if (wAt9 <= 185) {
      return { ...def, x: 54.80, top: 304.50, w: Number(Math.min(185, Math.ceil(wAt9 + 4)).toFixed(2)), h: 14.50, baseSize: 9, minSize: 9, multiline: true };
    }
    return { ...def, x: 54.80, top: 292.50, w: 185.00, h: 26.50, baseSize: 9, minSize: 9, multiline: true };
  }

  function page2BaseValue(def, snapshot, stateOverride = null) {
    const state = stateOverride || persisted;
    const p = snapshot?.page2 || (typeof djP2 !== 'undefined' ? djP2 : {}) || {};
    const fullname = String(snapshot?.nombre || '').trim();
    const parts = fullname.split(',');
    const surname = parts.length > 1 ? parts[0].trim() : (fullname.split(/\s+/)[0] || '');
    const first = parts.length > 1 ? parts.slice(1).join(',').trim() : fullname.slice(surname.length).trim();
    const typedFechaIso = parseDateEsToIso(state.values?.['dj01-p2-fecha']);
    const activeIso = typedFechaIso || (/^\d{4}-\d{2}-\d{2}$/.test(String(p.fecha || '')) ? p.fecha : todayIsoDate());
    const date = typeof djP2Date === 'function' ? djP2Date({ ...p, fecha: activeIso }) : null;
    const fmt = (val, kind) => (typeof adcPersonalFormat === 'function' ? adcPersonalFormat(val, kind) : String(val || ''));
    switch (def.key) {
      case 'apellido': return surname;
      case 'nombre': return first;
      case 'dni': return fmt(snapshot?.dni, 'dni');
      case 'clase': return fmt(p.clase, 'perfilClase');
      case 'sexo': return String(p.sexo || '');
      case 'domicilio': return String(p.domicilio || '');
      case 'localidad': return String(p.localidad || '');
      case 'titulo': return String(p.titulo || '');
      case 'otorgado': return String(p.otorgado || '');
      case 'registro': return fmt(p.registro, 'perfilRegistro');
      case 'antiguedad': return String(p.antiguedad || '');
      case 'presentada': return String(snapshot?.presentedAt || '');
      case 'lugar': {
        const manual = String(p.lugar || '').trim();
        if (manual) return manual;
        return resolvePresentedLugar(snapshot?.presentedAt, typeof djPresentedAt !== 'undefined' ? djPresentedAt : '');
      }
      case 'fecha': return (date ? `${date.dia} de ${date.mes} de ${date.anio}` : '') || formatDateEsFromIso(todayIsoDate());
      case 'nombreizq': return fullname;
      case 'diaizq': return p.copiarFecha === true && date ? date.dia : '';
      case 'mesizq': return p.copiarFecha === true && date ? date.mes : '';
      case 'anioizq': return p.copiarFecha === true && date ? date.anio : '';
      default: return '';
    }
  }

  function boxGeometryPt(box) {
    const ov = adminOverrides[box.id];
    return ov ? { ...box, ...ov } : box;
  }

  function computeCellFontSize(val, w, h, base) {
    const clean = String(val || '').trim();
    let size = Math.min(base || 8, Math.max(5.5, h * 0.42));
    if (!clean) return size;
    const lines = estimateLineCount(clean, w, size);
    while (size > 5.5 && (4 + 2 + lines * (size * 1.18) > h || String(clean).split(/\r?\n/).some(s => textWidthPt(s, size) > w - 6 && s.indexOf(' ') < 0))) {
      size = Math.max(5.5, size - 0.5);
    }
    return Number(size.toFixed(2));
  }

  function computeBoxes(snapshot, stateOverride = null) {
    const state = stateOverride || persisted;
    const valuesMap = state.values || {};
    const mncList = Array.isArray(state.mnc) ? state.mnc : [];
    const layout = computePage1Layout(snapshot, state);
    const list = [];

    for (let r = 0; r < layout.totalRows; r++) {
      const rMeta = layout.rowMetas[r];
      const rowOccupied = r < layout.firstEmptyRow;
      for (let c = 0; c < layout.colMetas.length; c++) {
        const col = layout.colMetas[c];
        const id = `dj01-p1-r${r + 1}-${col.key}`;
        if (adminSplits[id]?.length) {
          for (const part of adminSplits[id]) {
            list.push({ ...part, value: Object.hasOwn(valuesMap, part.id) ? valuesMap[part.id] : '' });
          }
          continue;
        }
        const rawVal = layout.cellValues[r][c];
        let val = WEEKDAY_BOX_RE.test(id) ? normalizeWeekdayTimeText(rawVal) : rawVal;
        if (PERIOD_BOX_RE.test(id)) {
          const normPeriod = normalizePeriodCellText(val);
          if (normPeriod !== null && normPeriod !== '') val = normPeriod;
        }
        const showDash = Boolean(rowOccupied && DASH_COLS.has(col.key) && !String(val || '').trim());
        const size = computeCellFontSize(showDash ? DASH_TEXT : val, col.w, rMeta.h, col.baseSize);
        list.push(boxGeometryPt({
          id,
          key: `p1.${r}.${col.key}`,
          label: `${col.label} (Fila ${r + 1})`,
          page: 1,
          x: col.x,
          top: rMeta.top,
          w: col.w,
          h: rMeta.h,
          align: 'center',
          multiline: col.multiline,
          baseSize: size,
          padTop: 2.5,
          role: 'A',
          value: val,
          showDash
        }));
      }
    }

    for (const def of P2_DEFS) {
      const jubDisabled = Boolean(def.group === 'jubilacion' && !state.jubiladoEnabled);
      if (adminSplits[def.id]?.length) {
        for (const part of adminSplits[def.id]) {
          list.push({ ...part, disabled: jubDisabled, value: Object.hasOwn(valuesMap, part.id) ? valuesMap[part.id] : '' });
        }
        continue;
      }
      const computedVal = page2BaseValue(def, snapshot, state);
      const val = Object.hasOwn(valuesMap, def.id) ? valuesMap[def.id] : computedVal;
      const marked = Boolean(def.mnc && mncList.includes(def.id));
      const sizedDef = def.id === 'dj01-p2-nombreizq' ? computeNombreIzqBox(def, marked ? '' : val) : def;
      list.push(boxGeometryPt({
        ...sizedDef,
        value: marked ? '' : val,
        marked,
        disabled: jubDisabled,
        baseSize: sizedDef.baseSize || 9.5
      }));
    }

    return { boxes: list, layout };
  }

  function renderPage1Svg(layout) {
    const parts = [];
    if (layout.needsHeaderRedraw) {
      parts.push(`<rect x="35.16" y="104.30" width="952.68" height="400.64" fill="#ffffff"/>`);
      parts.push(`<rect x="${P1_BODY.x}" y="${P1_BODY.headerTop}" width="${P1_BODY.right - P1_BODY.x}" height="${P1_BODY.top - P1_BODY.headerTop}" fill="#e5e7eb" stroke="#111" stroke-width="0.7"/>`);
      for (let i = 1; i < layout.colEdges.length - 1; i++) {
        const x = layout.colEdges[i].toFixed(2);
        const top = (i >= 5 && i <= 8) ? P1_BODY.subHeaderTop : P1_BODY.headerTop;
        parts.push(`<line x1="${x}" y1="${top}" x2="${x}" y2="${P1_BODY.top}" stroke="#111" stroke-width="0.6"/>`);
      }
      parts.push(`<line x1="${layout.colEdges[4].toFixed(2)}" y1="${P1_BODY.subHeaderTop}" x2="${layout.colEdges[9].toFixed(2)}" y2="${P1_BODY.subHeaderTop}" stroke="#111" stroke-width="0.6"/>`);
      const headerLabel = (txt, x1, x2, y) => `<text x="${((x1 + x2) / 2).toFixed(2)}" y="${y}" text-anchor="middle" font-family="Arial,sans-serif" font-size="6.8" font-weight="bold" fill="#111">${escHtml(txt)}</text>`;
      parts.push(headerLabel('Unidad Educativa u Oficina', layout.colEdges[0], layout.colEdges[1], 119.5));
      parts.push(headerLabel('Cargo u Horas Cátedra', layout.colEdges[1], layout.colEdges[2], 119.5));
      parts.push(headerLabel('Licencia', layout.colEdges[2], layout.colEdges[3], 113.5));
      parts.push(headerLabel('(Art. N)', layout.colEdges[2], layout.colEdges[3], 122));
      parts.push(headerLabel('Situación', layout.colEdges[3], layout.colEdges[4], 113.5));
      parts.push(headerLabel('de Revista', layout.colEdges[3], layout.colEdges[4], 122));
      parts.push(headerLabel('Horario de Prestación de Servicios', layout.colEdges[4], layout.colEdges[9], 112.5));
      ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'].forEach((d, idx) => {
        parts.push(headerLabel(d, layout.colEdges[4 + idx], layout.colEdges[5 + idx], 124));
      });
      parts.push(headerLabel('Desde', layout.colEdges[9], layout.colEdges[10], 119.5));
      parts.push(headerLabel('Hasta', layout.colEdges[10], layout.colEdges[11], 119.5));
      parts.push(headerLabel('Firma del Director / Sellos', layout.colEdges[11], layout.colEdges[12], 119.5));
    } else if (layout.needsBodyRedraw) {
      parts.push(`<rect x="35.16" y="128.42" width="952.68" height="376.52" fill="#ffffff"/>`);
    }

    if (layout.needsBodyRedraw) {
      parts.push(`<rect x="${P1_BODY.x}" y="${P1_BODY.top}" width="${P1_BODY.right - P1_BODY.x}" height="${P1_BODY.bottom - P1_BODY.top}" fill="none" stroke="#111" stroke-width="0.8"/>`);
      for (let i = 1; i < layout.colEdges.length - 1; i++) {
        const x = layout.colEdges[i].toFixed(2);
        parts.push(`<line x1="${x}" y1="${P1_BODY.top}" x2="${x}" y2="${P1_BODY.bottom}" stroke="#111" stroke-width="0.6"/>`);
      }
      for (let r = 1; r < layout.totalRows; r++) {
        const y = layout.rowMetas[r].top.toFixed(2);
        parts.push(`<line x1="${P1_BODY.x}" y1="${y}" x2="${P1_BODY.right}" y2="${y}" stroke="#111" stroke-width="0.6"/>`);
      }
    }

    // Diagonal desde primer cuadro vacío (Col. 1, arriba-izquierda) hasta fin de Col. 11 (Fecha Hasta, abajo-derecha)
    if (layout.firstEmptyRow < layout.totalRows) {
      const y1 = layout.rowMetas[layout.firstEmptyRow].top;
      const x2 = layout.col11Right;
      parts.push(`<line class="dj01-empty-diagonal" x1="${P1_BODY.x}" y1="${y1.toFixed(2)}" x2="${x2.toFixed(2)}" y2="${P1_BODY.bottom}" stroke="#111" stroke-width="1.4" vector-effect="non-scaling-stroke"/>`);
    }

    return `<svg class="dj01-pdf-svg" viewBox="0 0 ${PAGE_W} ${PAGE_H}" preserveAspectRatio="none" aria-hidden="true">${parts.join('')}</svg>`;
  }

  function profileInstitutions() {
    const groups = typeof djInstitutionGroups === 'function'
      ? djInstitutionGroups().map(g => g?.i).filter(Boolean)
      : (typeof inst !== 'undefined' && Array.isArray(inst) ? inst : []);
    return groups
      .map(item => ({ id: String(item.id ?? ''), name: String(item.name || '').trim() }))
      .filter(item => item.name);
  }

  function renderBoxHtml(box) {
    const left = ptToPctX(box.x);
    const top = ptToPctY(box.top);
    const width = ptToPctX(box.w);
    const height = ptToPctY(box.h);
    const size = box.baseSize || 8.5;
    const align = box.align || 'left';
    const isPresentada = box.id === 'dj01-p2-presentada';
    const isFecha = box.id === 'dj01-p2-fecha';
    const dashAttrs = box.showDash ? ` data-dj01-dash="1" placeholder="${DASH_TEXT}"` : '';
    const stateAttrs = `${box.marked ? ' data-dj01-mnc-marked="true" readonly' : ''}${box.disabled ? ' disabled' : ''}`;
    const inputClass = `dj01-box-input${isPresentada ? ' dj01-presentada-input' : ''}${isFecha ? ' dj01-fecha-input' : ''}`;
    const comboboxAttrs = isPresentada ? ' role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="dj01PresentadaMenu"' : '';
    const inputHtml = box.multiline
      ? `<textarea class="${inputClass}" data-dj01-input="${escHtml(box.id)}" aria-label="${escHtml(box.label)}" style="font-size:${size}px;text-align:${align};"${dashAttrs}${stateAttrs}${comboboxAttrs}>${escHtml(box.value)}</textarea>`
      : `<input class="${inputClass}" type="text" data-dj01-input="${escHtml(box.id)}" aria-label="${escHtml(box.label)}" value="${escHtml(box.value)}" style="font-size:${size}px;text-align:${align};"${dashAttrs}${stateAttrs}${comboboxAttrs}>`;
    let extraControlHtml = '';
    if (isPresentada) {
      const schools = profileInstitutions();
      const currentTrim = String(box.value || '').trim();
      const optionsHtml = schools.length
        ? schools.map(s => `<button type="button" role="option" class="dj01-presentada-option" data-dj01-presentada-option="${escHtml(s.id)}" data-inst-name="${escHtml(s.name)}" aria-selected="${currentTrim === s.name ? 'true' : 'false'}">${escHtml(s.name)}</button>`).join('')
        : '<div class="dj01-presentada-empty">Sin escuelas cargadas en Mi perfil docente</div>';
      extraControlHtml = `<button type="button" class="dj01-presentada-toggle" data-dj01-presentada-toggle aria-label="Elegir institución de Mi perfil docente" aria-expanded="false" aria-controls="dj01PresentadaMenu" title="Elegir escuela declarada en Mi perfil docente">▾</button><div id="dj01PresentadaMenu" class="dj01-presentada-menu" data-dj01-presentada-menu role="listbox" aria-label="Escuelas declaradas en Mi perfil docente" hidden>${optionsHtml}</div>`;
    } else if (isFecha) {
      const pickerIso = parseDateEsToIso(box.value) || todayIsoDate();
      extraControlHtml = `<button type="button" class="dj01-fecha-btn" data-dj01-fecha-btn aria-label="Elegir fecha en el calendario" title="Elegir fecha en el calendario">📅</button><input type="date" class="dj01-fecha-picker" data-dj01-fecha-picker value="${escHtml(pickerIso)}" tabindex="-1" aria-label="Calendario de fecha">`;
    }
    const printVal = (box.marked || box.disabled) ? '' : (box.showDash ? DASH_TEXT : box.value);
    const justify = align === 'center' ? 'center' : align === 'right' ? 'flex-end' : 'flex-start';
    return `<div class="adc-design-created adc-dj01-casilla" data-dj01-box="${escHtml(box.id)}" data-dj01-page="${box.page}" data-dj01-role="${box.role || 'A'}"${box.group ? ` data-dj01-group="${escHtml(box.group)}"` : ''}${box.receipt ? ' data-dj01-receipt="1"' : ''}${box.disabled ? ' data-dj01-disabled="1"' : ''} style="left:${left}%;top:${top}%;width:${width}%;height:${height}%;">${inputHtml}${extraControlHtml}<span class="dj01-box-print" style="font-size:${size}px;justify-content:${justify};text-align:${align};">${escHtml(printVal)}</span></div>`;
  }

  function renderRowOrderControlsHtml(layout, snapshot) {
    const profileCount = (snapshot?.rows || []).length;
    const occupiedCount = Math.max(profileCount, layout.firstEmptyRow);
    const items = [];
    for (let r = 0; r < Math.min(occupiedCount, layout.totalRows); r++) {
      const rMeta = layout.rowMetas[r];
      if (!rMeta) continue;
      const top = ptToPctY(rMeta.top);
      const height = ptToPctY(rMeta.h);
      const isProfile = r < profileCount;
      const canUp = isProfile ? r > 0 : r > profileCount;
      const canDown = isProfile ? r < profileCount - 1 : r < occupiedCount - 1;
      const canMove = canUp || canDown;
      const rowTitle = isProfile
        ? [snapshot.rows[r]?.subject, snapshot.rows[r]?.course].filter(Boolean).join(' · ') || `Fila ${r + 1}`
        : `Fila manual ${r + 1}`;
      items.push(
        `<div class="dj01-row-drop-guide" data-dj01-row-guide="${r}" style="left:${ptToPctX(P1_BODY.x)}%;top:${top}%;width:${ptToPctX(P1_BODY.right - P1_BODY.x)}%;height:${height}%;"></div>` +
        `<div class="dj01-row-order-item" data-dj01-row-order="${r}" data-vpi-interactive style="left:0.18%;top:${top}%;width:3.26%;height:${height}%;">` +
          `<button type="button" class="dj01-row-drag-btn" data-dj01-row-drag="${r}" data-vpi-interactive draggable="${canMove ? 'true' : 'false'}"${canMove ? '' : ' disabled'} aria-label="Arrastrar fila ${r + 1} (${escHtml(rowTitle)})" title="Arrastrar fila ${r + 1} (${escHtml(rowTitle)}) para cambiar el orden">⠿</button>` +
          `<div class="dj01-row-move-stack">` +
            `<button type="button" class="dj01-row-move-btn" data-dj01-row-up="${r}" data-vpi-interactive${canUp ? '' : ' disabled'} aria-label="Subir fila ${r + 1} (${escHtml(rowTitle)})" title="Subir en la planilla (Alt+↑)">↑</button>` +
            `<button type="button" class="dj01-row-move-btn" data-dj01-row-down="${r}" data-vpi-interactive${canDown ? '' : ' disabled'} aria-label="Bajar fila ${r + 1} (${escHtml(rowTitle)})" title="Bajar en la planilla (Alt+↓)">↓</button>` +
          `</div>` +
        `</div>`
      );
    }
    return `<div class="dj01-row-order-layer" data-dj01-row-order-layer>${items.join('')}</div>`;
  }

  function renderSheetsHtml(snapshot) {
    lastSnapshot = snapshot;
    const { boxes, layout } = computeBoxes(snapshot || { page2: {}, rows: [] });
    const minRows = Math.max(9, (snapshot?.rows || []).length);
    const canRemoveRow = layout.totalRows > minRows;
    const removeBtnHtml = canRemoveRow
      ? '<button type="button" class="dj01-remove-row-btn" data-dj01-remove-row title="Eliminar la última fila adicional">− Eliminar última fila</button>'
      : '';
    const p1Boxes = boxes.filter(b => b.page === 1).map(renderBoxHtml).join('');
    const p2Boxes = boxes.filter(b => b.page === 2).map(renderBoxHtml).join('');
    const rowOrderHtml = renderRowOrderControlsHtml(layout, snapshot);
    const bg1 = pageBgCache[0] ? `<img class="dj01-pdf-bg" src="${pageBgCache[0]}" alt="" aria-label="Hoja 1 oficial DJ-01">` : '<img class="dj01-pdf-bg" data-dj01-bg="0" alt="" aria-label="Hoja 1 oficial DJ-01" hidden>';
    const bg2 = pageBgCache[1] ? `<img class="dj01-pdf-bg" src="${pageBgCache[1]}" alt="" aria-label="Hoja 2 oficial DJ-01">` : '<img class="dj01-pdf-bg" data-dj01-bg="1" alt="" aria-label="Hoja 2 oficial DJ-01" hidden>';
    const copiarFechaChecked = snapshot?.page2?.copiarFecha === true || (typeof djP2 === 'object' && djP2?.copiarFecha === true);
    const receiptDateToggleHtml = `<div class="dj01-receipt-date-toggle" data-dj01-receipt-date-wrap><label class="dj01-receipt-date-label"><input type="checkbox" data-dj01-receipt-date-toggle${copiarFechaChecked ? ' checked' : ''}><span class="dj01-receipt-date-text"><strong>Tildar casillero para poner misma fecha.</strong><br><span>(Consultar siempre a la/el secretaria/o como prefiere)</span></span></label><span class="dj01-info-wrap" data-dj01-receipt-info><button type="button" class="dj01-info-btn" data-dj01-receipt-info-btn aria-label="Más información sobre la fecha del comprobante" aria-describedby="dj01ReceiptInfoPop"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M12.5 2C6.98 2 2.5 6.26 2.5 11.5c0 2.02.67 3.89 1.81 5.42L2.8 21.1a.6.6 0 0 0 .74.76l4.46-1.35A10.3 10.3 0 0 0 12.5 21C18.02 21 22.5 16.74 22.5 11.5S18.02 2 12.5 2Z" fill="#1a6dff"/><circle cx="12.7" cy="7.4" r="1.35" fill="#fff"/><path d="M10.4 10.5h2.55c.35 0 .6.25.55.6l-.65 4.8c-.05.45.15.65.5.65.25 0 .55-.08.85-.22l.22 1.08c-.48.27-1.08.44-1.7.44-1.1 0-1.66-.64-1.52-1.7l.6-4.4h-.85c-.35 0-.6-.25-.6-.6 0-.36.25-.65.6-.65Z" fill="#fff"/></svg></button><div id="dj01ReceiptInfoPop" class="dj01-info-popover" data-dj01-receipt-info-pop role="tooltip">Podés tildar acá y ponemos la fecha de tu declaración jurada o podés editar vos misma/o la fecha que desees. Sin embargo, siempre consultá a tu secretaria/o qué prefiere porque a veces completan ellos ese dato. De última, si ya imprimiste, podés también vos misma/o escribir la fecha necesaria en birome azul.</div></span></div>`;
    return `<div class="dj-sheet-label">Hoja 1 · Formulario oficial DJ-01 (${layout.totalRows} filas · autoajustables)</div>
      <div class="dj-sheet dj-sheet-one" id="djSheet1">
        <div class="dj01-pdf-paper" data-dj01-paper="1">${bg1}${renderPage1Svg(layout)}${rowOrderHtml}<div class="dj01-casillas-layer" data-dj01-layer="1">${p1Boxes}</div><div class="dj01-row-actions" data-dj01-row-actions><button type="button" class="dj01-add-row-btn" data-dj01-add-row title="Agregar una fila más dentro de la misma planilla">+ Agregar una fila</button>${removeBtnHtml}</div></div>
      </div>
      <div class="dj-sheet-label">Hoja 2 · Formulario oficial DJ-01</div>
      <div class="dj-sheet dj-sheet-two" id="djSheet2">
        <div class="dj01-pdf-paper" data-dj01-paper="2">${bg2}<label class="dj01-jub-toggle"><input type="checkbox" data-dj01-jub-toggle${persisted.jubiladoEnabled ? ' checked' : ''}><span>Marcar para editar (sólo jubilados)</span></label>${receiptDateToggleHtml}<div class="dj01-casillas-layer" data-dj01-layer="2">${p2Boxes}</div></div>
      </div>`;
  }

  function refreshPage1Dynamic(root) {
    const paper1 = root?.querySelector('#djSheet1 [data-dj01-paper="1"]');
    if (!paper1) return;
    const snap = lastSnapshot || { page2: {}, rows: [] };
    const { boxes, layout } = computeBoxes(snap);
    const oldSvg = paper1.querySelector('svg.dj01-pdf-svg');
    if (oldSvg) {
      const tmp = document.createElement('div');
      tmp.innerHTML = renderPage1Svg(layout);
      if (tmp.firstElementChild) oldSvg.replaceWith(tmp.firstElementChild);
    }
    const oldOrderLayer = paper1.querySelector('[data-dj01-row-order-layer]');
    if (oldOrderLayer) {
      const tmpOrder = document.createElement('div');
      tmpOrder.innerHTML = renderRowOrderControlsHtml(layout, snap);
      if (tmpOrder.firstElementChild) {
        oldOrderLayer.replaceWith(tmpOrder.firstElementChild);
        bindRowOrderLayer(root, tmpOrder.firstElementChild || paper1.querySelector('[data-dj01-row-order-layer]'));
      }
    }
    for (const box of boxes) {
      if (box.page !== 1) continue;
      const el = paper1.querySelector(`[data-dj01-box="${CSS.escape(box.id)}"]`);
      if (!el) continue;
      el.style.left = `${ptToPctX(box.x)}%`;
      el.style.top = `${ptToPctY(box.top)}%`;
      el.style.width = `${ptToPctX(box.w)}%`;
      el.style.height = `${ptToPctY(box.h)}%`;
      const input = el.querySelector('.dj01-box-input');
      const printSpan = el.querySelector('.dj01-box-print');
      if (input) {
        input.style.fontSize = `${box.baseSize}px`;
        if (box.showDash) {
          input.setAttribute('data-dj01-dash', '1');
          input.setAttribute('placeholder', DASH_TEXT);
        } else {
          input.removeAttribute('data-dj01-dash');
          input.removeAttribute('placeholder');
        }
      }
      if (printSpan) {
        printSpan.style.fontSize = `${box.baseSize}px`;
        printSpan.textContent = box.showDash ? DASH_TEXT : box.value;
      }
    }
    refreshProfileReview(root);
  }

  async function ensurePdfBytes() {
    if (!pdfBytesPromise) {
      pdfBytesPromise = fetch(PDF_URL, { cache: 'no-store' }).then(res => {
        if (!res.ok) throw new Error('No se pudo cargar DJ-01.pdf.');
        return res.arrayBuffer();
      });
    }
    return pdfBytesPromise;
  }

  async function ensurePdfBackgrounds(root) {
    if (!pageBgCache[0] || !pageBgCache[1]) {
      if (!pdfBgPromise) {
        pdfBgPromise = (async () => {
          const [bytes, pdfjs] = await Promise.all([ensurePdfBytes(), import(pdfModuleURL.href)]);
          pdfjs.GlobalWorkerOptions.workerSrc = workerURL;
          const doc = await pdfjs.getDocument({ data: new Uint8Array(bytes.slice(0)), isEvalSupported: false }).promise;
          try {
            for (let i = 0; i < Math.min(2, doc.numPages); i++) {
              const page = await doc.getPage(i + 1);
              const vp = page.getViewport({ scale: 2 });
              const canvas = document.createElement('canvas');
              canvas.width = Math.ceil(vp.width);
              canvas.height = Math.ceil(vp.height);
              await page.render({ canvasContext: canvas.getContext('2d'), viewport: vp }).promise;
              pageBgCache[i] = canvas.toDataURL('image/png');
            }
          } finally {
            await doc.destroy();
          }
        })().catch(() => {});
      }
      await pdfBgPromise;
    }
    for (const idx of [0, 1]) {
      if (!pageBgCache[idx]) continue;
      root.querySelectorAll(`img[data-dj01-bg="${idx}"]`).forEach(img => {
        if (img.getAttribute('src') !== pageBgCache[idx]) img.src = pageBgCache[idx];
        img.hidden = false;
      });
    }
  }

  function syncPeriodCellToSidebar(boxId, nextValue, boxEl, commitMode = false) {
    const m = PERIOD_BOX_RE.exec(boxId);
    if (!m) return;
    const field = m[2];
    const clean = String(nextValue || '').trim();
    const normalizedCell = normalizePeriodCellText(clean);

    if (commitMode && normalizedCell !== null && boxEl) {
      const inp = boxEl.querySelector('[data-dj01-input]');
      if (inp && inp.value !== normalizedCell) {
        inp.value = normalizedCell;
        persisted.values[boxId] = normalizedCell;
        const printSpan = boxEl.querySelector('.dj01-box-print');
        if (printSpan) printSpan.textContent = normalizedCell;
      }
    }

    if (typeof djEntries !== 'function') return;
    const rowIdx = Number(m[1]) - 1;
    const uid = lastSnapshot?.rows?.[rowIdx]?.uid;
    if (!uid) return;
    const entry = djEntries().find(x => x.key === uid);
    if (!entry) return;
    let p = entry.e.djPeriods?.at(-1);
    if (!p) {
      p = { id: typeof djUid === 'function' ? djUid() : String(Date.now()), desde: '', hasta: '', modo: 'continua' };
      entry.e.djPeriods = entry.e.djPeriods || [];
      entry.e.djPeriods.push(p);
    }
    const escUid = CSS.escape(uid);
    let updated = false;

    if (field === 'desde') {
      if (!clean) {
        p.desde = '';
        updated = true;
      } else {
        const iso = typeof djNormalizePeriodDate === 'function' ? djNormalizePeriodDate(normalizedCell || clean) : null;
        if (iso) {
          p.desde = iso;
          updated = true;
        }
      }
      const sideDesde = document.querySelector(`#djCargoList [data-dj-period="${escUid}"][data-field="desde"]`);
      if (updated && sideDesde) sideDesde.value = p.desde ? (typeof djFormatPeriodValue === 'function' ? djFormatPeriodValue(p.desde) : p.desde) : '';
    } else if (field === 'hasta') {
      if (/^contin[uú]a$/i.test(clean)) {
        p.modo = 'continua';
        p.hasta = '';
        updated = true;
      } else if (/^sin\s*t[eé]rmino$/i.test(clean)) {
        p.modo = 'sin-termino';
        p.hasta = '';
        updated = true;
      } else if (!clean) {
        p.hasta = '';
        updated = true;
      } else {
        const iso = typeof djNormalizePeriodDate === 'function' ? djNormalizePeriodDate(normalizedCell || clean) : null;
        if (iso) {
          p.modo = 'fecha';
          p.hasta = iso;
          updated = true;
        }
      }
      if (updated) {
        const sideModo = document.querySelector(`#djCargoList [data-dj-period="${escUid}"][data-field="modo"]`);
        const sideHasta = document.querySelector(`#djCargoList [data-dj-period="${escUid}"][data-field="hasta"]`);
        if (sideModo && sideModo.value !== p.modo) {
          sideModo.value = p.modo;
        }
        if (p.modo === 'fecha') {
          if (sideHasta) sideHasta.value = typeof djFormatPeriodValue === 'function' ? djFormatPeriodValue(p.hasta) : p.hasta;
          else if (commitMode && typeof djRender === 'function') {
            djRender();
          }
        } else if (sideHasta && commitMode && typeof djRender === 'function') {
          djRender();
        }
      }
    }

    if (updated) {
      if (typeof djPersist === 'function') djPersist('Información actualizada en Mi Perfil Docente');
      if (typeof djProfileExtras === 'function') djProfileExtras();
      window.adcDJ01Drafts?.notifyEdit?.('period');
    }
  }

  function syncInputEdit(boxId, nextValue, boxEl, root) {
    persisted.values[boxId] = nextValue;
    if (boxEl) {
      const printSpan = boxEl.querySelector('.dj01-box-print');
      if (printSpan) printSpan.textContent = nextValue;
    }
    if (/^dj01-p1-r\d+-(desde|hasta)$/.test(boxId)) {
      syncPeriodCellToSidebar(boxId, nextValue, boxEl, false);
    }
    if (boxId.startsWith('dj01-p1-')) {
      refreshPage1Dynamic(root || boxEl.closest('#djPreview, #djHistoryDetail'));
    }
    if (boxId === 'dj01-p2-nombreizq') {
      const def = P2_DEFS.find(d => d.id === 'dj01-p2-nombreizq');
      if (def && boxEl) {
        const nextBox = computeNombreIzqBox(def, nextValue);
        boxEl.style.left = `${ptToPctX(nextBox.x)}%`;
        boxEl.style.top = `${ptToPctY(nextBox.top)}%`;
        boxEl.style.width = `${ptToPctX(nextBox.w)}%`;
        boxEl.style.height = `${ptToPctY(nextBox.h)}%`;
        const inp = boxEl.querySelector('.dj01-box-input');
        const pr = boxEl.querySelector('.dj01-box-print');
        if (inp) inp.style.fontSize = `${nextBox.baseSize}px`;
        if (pr) pr.style.fontSize = `${nextBox.baseSize}px`;
      }
    }
    if (boxId === 'dj01-p2-fecha') {
      const picker = (boxEl || document).querySelector('[data-dj01-fecha-picker]');
      const iso = parseDateEsToIso(nextValue);
      if (picker && iso) picker.value = iso;
    }
    if (boxId === 'dj01-p2-lugar' && typeof djP2 === 'object') {
      djP2.lugar = nextValue;
      const sideLugar = document.querySelector('#djP2Editor [data-djp2="lugar"]');
      if (sideLugar && sideLugar.value !== nextValue) sideLugar.value = nextValue;
      try {
        (globalThis.adcUserStorage || localStorage).setItem('adc_dj_page2_details', JSON.stringify({
          fecha: djP2.fecha || '',
          lugar: djP2.lugar || '',
          copiarFecha: djP2.copiarFecha === true
        }));
      } catch {}
    }
    if (boxId === 'dj01-p2-presentada') {
      const clean = String(nextValue || '').trim();
      (boxEl || document).querySelectorAll('[data-dj01-presentada-option]').forEach(optBtn => {
        optBtn.setAttribute('aria-selected', optBtn.dataset.instName === clean ? 'true' : 'false');
      });
      if (clean && resolvePresentedLugar(clean)) syncLugarFromPresented(clean, '', root);
    }
    savePersisted();
    window.adcDJ01Drafts?.notifyEdit?.(boxId);
  }

  let docPresentadaBound = false;
  function setPresentadaMenuOpen(boxEl, open) {
    if (!boxEl) return;
    const menu = boxEl.querySelector('[data-dj01-presentada-menu]');
    const toggle = boxEl.querySelector('[data-dj01-presentada-toggle]');
    const inp = boxEl.querySelector('[data-dj01-input="dj01-p2-presentada"]');
    if (!menu || !toggle) return;
    menu.hidden = !open;
    if (open) boxEl.setAttribute('data-dj01-presentada-open', '1');
    else boxEl.removeAttribute('data-dj01-presentada-open');
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    inp?.setAttribute('aria-expanded', open ? 'true' : 'false');
  }

  function closeAllPresentadaMenus() {
    document.querySelectorAll('.adc-dj01-casilla[data-dj01-presentada-open="1"]').forEach(boxEl => {
      setPresentadaMenuOpen(boxEl, false);
    });
  }

  function requestPresentedAtValue(nextVal, instId, boxEl, root, previous = null) {
    const old = previous || {name:currentPresentedAtText(), lugar:djP2.lugar, institutionId:djPresentedAt};
    const restore = () => {
      applyDraftField('dj01-p2-presentada', old.name);
      djPresentedAt=old.institutionId;
      applyDraftField('dj01-p2-lugar',old.lugar);
      djPersist('');
    };
    return window.adcTra01Panel.changeInstitution({name:String(nextVal||''),restore,apply:()=>applyPresentedAtValue(nextVal,instId)});
  }

  function applyPresentedAtValue(nextVal, instId, boxEl, root) {
    const clean = String(nextVal || '');
    const targetBox = boxEl || document.querySelector('#djSheet2 [data-dj01-box="dj01-p2-presentada"]');
    const input = targetBox?.querySelector('[data-dj01-input="dj01-p2-presentada"]');
    if (input) input.value = clean;
    syncInputEdit('dj01-p2-presentada', clean, targetBox, root);
    const sideSelect = document.getElementById('djPresentedAt');
    if (instId && sideSelect && [...sideSelect.options].some(o => o.value === String(instId))) {
      sideSelect.value = String(instId);
      if (typeof djPresentedAt !== 'undefined') djPresentedAt = String(instId);
      if (typeof inst !== 'undefined' && Array.isArray(inst)) {
        inst.forEach(i => (i.entries || []).forEach(e => { delete e.djRowOrder; }));
        if (typeof djInstitutionOrder !== 'undefined' && Array.isArray(djInstitutionOrder)) {
          djInstitutionOrder = [String(instId), ...inst.map(i => String(i.id)).filter(k => k !== String(instId))];
        }
      }
      if (typeof djPersist === 'function') djPersist('Se guardó la institución donde se presenta la DJ-01.');
      if (typeof djRender === 'function' && document.getElementById('dj') && !document.getElementById('dj').classList.contains('hide')) {
        djRender();
      }
    }
    syncLugarFromPresented(clean, instId, root);
    refreshOpenPdfPreview();
    return input;
  }

  function applyFechaIso(iso, boxEl, root) {
    const formatted = formatDateEsFromIso(iso);
    if (!formatted) return null;
    const targetBox = boxEl || document.querySelector('#djSheet2 [data-dj01-box="dj01-p2-fecha"]');
    const input = targetBox?.querySelector('[data-dj01-input="dj01-p2-fecha"]');
    const picker = targetBox?.querySelector('[data-dj01-fecha-picker]');
    if (input) input.value = formatted;
    if (picker) picker.value = iso;
    syncInputEdit('dj01-p2-fecha', formatted, targetBox, root);
    if (typeof djP2 === 'object') {
      djP2.fecha = iso;
      const sideFecha = document.querySelector('#djP2Editor [data-djp2="fecha"]');
      if (sideFecha && sideFecha.value !== iso) sideFecha.value = iso;
      try {
        (globalThis.adcUserStorage || localStorage).setItem('adc_dj_page2_details', JSON.stringify({
          fecha: djP2.fecha || '',
          lugar: djP2.lugar || '',
          copiarFecha: djP2.copiarFecha === true
        }));
      } catch {}
      if (djP2.copiarFecha === true && typeof djP2Date === 'function') {
        const parts = djP2Date({ fecha: iso });
        if (parts) {
          for (const [id, val] of [['dj01-p2-diaizq', parts.dia], ['dj01-p2-mesizq', parts.mes], ['dj01-p2-anioizq', parts.anio]]) {
            delete persisted.values[id];
            const el = (root || document).querySelector(`#djSheet2 [data-dj01-box="${id}"]`) || document.querySelector(`#djSheet2 [data-dj01-box="${id}"]`);
            if (el) {
              const iEl = el.querySelector('.dj01-box-input');
              const pEl = el.querySelector('.dj01-box-print');
              if (iEl) iEl.value = val;
              if (pEl) pEl.textContent = val;
            }
          }
          savePersisted();
        }
      }
    }
    refreshOpenPdfPreview();
    return input;
  }

  const P1_COL_KEYS = Object.freeze(P1_COLS.map(c => c.key));
  const ARROW_DIRS = Object.freeze({
    ArrowUp: 'up',
    ArrowDown: 'down',
    ArrowLeft: 'left',
    ArrowRight: 'right'
  });

  function boxPctRect(boxEl) {
    const left = parseFloat(boxEl?.style?.left) || 0;
    const top = parseFloat(boxEl?.style?.top) || 0;
    const width = parseFloat(boxEl?.style?.width) || 0;
    const height = parseFloat(boxEl?.style?.height) || 0;
    return { cx: left + width / 2, cy: top + height / 2 };
  }

  function findNeighborInput(root, boxEl, boxId, dir) {
    const p1Match = /^dj01-p1-r(\d+)-(.+)$/.exec(boxId || '');
    if (p1Match) {
      const row = Number(p1Match[1]);
      const colIdx = P1_COL_KEYS.indexOf(p1Match[2]);
      if (colIdx >= 0) {
        const nextRow = dir === 'up' ? row - 1 : dir === 'down' ? row + 1 : row;
        const nextColIdx = dir === 'left' ? colIdx - 1 : dir === 'right' ? colIdx + 1 : colIdx;
        if (nextRow < 1 || nextColIdx < 0 || nextColIdx >= P1_COL_KEYS.length) return null;
        const targetId = `dj01-p1-r${nextRow}-${P1_COL_KEYS[nextColIdx]}`;
        const exactTarget = root.querySelector(`[data-dj01-input="${CSS.escape(targetId)}"]:not([disabled])`);
        if (exactTarget) return exactTarget;
      }
    }
    const layer = boxEl?.closest('[data-dj01-layer]') || root;
    const origin = boxPctRect(boxEl);
    let bestInput = null;
    let bestScore = Infinity;
    for (const candidate of layer.querySelectorAll('.adc-dj01-casilla')) {
      if (candidate === boxEl) continue;
      const candInput = candidate.querySelector('[data-dj01-input]');
      if (!candInput || candInput.disabled) continue;
      const rect = boxPctRect(candidate);
      const dx = rect.cx - origin.cx;
      const dy = rect.cy - origin.cy;
      let score = Infinity;
      if (dir === 'up' && dy < -0.2) score = Math.abs(dy) + Math.abs(dx) * 2.2;
      else if (dir === 'down' && dy > 0.2) score = Math.abs(dy) + Math.abs(dx) * 2.2;
      else if (dir === 'left' && dx < -0.2) score = Math.abs(dx) + Math.abs(dy) * 2.5;
      else if (dir === 'right' && dx > 0.2) score = Math.abs(dx) + Math.abs(dy) * 2.5;
      if (score < bestScore) {
        bestScore = score;
        bestInput = candInput;
      }
    }
    return bestInput;
  }

  function flashMovedRow(nextRowIdx) {
    const guide = document.querySelector(`#djPreview #djSheet1 [data-dj01-row-guide="${nextRowIdx}"]`);
    if (!guide) return;
    guide.classList.remove('is-moved');
    void guide.offsetWidth;
    guide.classList.add('is-moved');
    setTimeout(() => guide.classList.remove('is-moved'), 1100);
  }

  function bindRowOrderLayer(root, layer) {
    if (!layer || layer.dataset.dj01OrderBound === '1') return;
    if (root?.closest?.('#djHistoryDetail, #djDraftsDetail')) return;
    layer.dataset.dj01OrderBound = '1';

    const setHoverRow = (r, active) => {
      const guide = layer.querySelector(`[data-dj01-row-guide="${r}"]`);
      if (guide) guide.classList.toggle('is-hover', active);
    };

    layer.querySelectorAll('[data-dj01-row-order]').forEach(item => {
      const r = Number(item.dataset.dj01RowOrder);
      item.addEventListener('pointerenter', () => setHoverRow(r, true));
      item.addEventListener('pointerleave', () => setHoverRow(r, false));
      item.addEventListener('focusin', () => setHoverRow(r, true));
      item.addEventListener('focusout', ev => { if (!item.contains(ev.relatedTarget)) setHoverRow(r, false); });
    });

    layer.querySelectorAll('[data-dj01-row-up]').forEach(btn => {
      btn.addEventListener('click', event => {
        event.preventDefault();
        event.stopPropagation();
        const r = Number(btn.dataset.dj01RowUp);
        const targetR = r - 1;
        if (window.djMovePlanillaRow?.(r, targetR)) {
          flashMovedRow(targetR);
          const nextBtn = document.querySelector(`#djPreview #djSheet1 [data-dj01-row-up="${targetR}"]:not([disabled]), #djPreview #djSheet1 [data-dj01-row-down="${targetR}"]:not([disabled])`);
          nextBtn?.focus({ preventScroll: true });
        }
      });
    });

    layer.querySelectorAll('[data-dj01-row-down]').forEach(btn => {
      btn.addEventListener('click', event => {
        event.preventDefault();
        event.stopPropagation();
        const r = Number(btn.dataset.dj01RowDown);
        const targetR = r + 1;
        if (window.djMovePlanillaRow?.(r, targetR)) {
          flashMovedRow(targetR);
          const nextBtn = document.querySelector(`#djPreview #djSheet1 [data-dj01-row-down="${targetR}"]:not([disabled]), #djPreview #djSheet1 [data-dj01-row-up="${targetR}"]:not([disabled])`);
          nextBtn?.focus({ preventScroll: true });
        }
      });
    });

    let htmlDragSource = null;
    layer.querySelectorAll('[data-dj01-row-drag]').forEach(handle => {
      handle.addEventListener('dragstart', ev => {
        if (handle.disabled) { ev.preventDefault(); return; }
        htmlDragSource = Number(handle.dataset.dj01RowDrag);
        ev.dataTransfer.effectAllowed = 'move';
        ev.dataTransfer.setData('text/plain', String(htmlDragSource));
        layer.querySelector(`[data-dj01-row-guide="${htmlDragSource}"]`)?.classList.add('is-source');
      });
      handle.addEventListener('dragend', () => {
        htmlDragSource = null;
        layer.querySelectorAll('.dj01-row-drop-guide').forEach(g => g.classList.remove('is-source', 'is-target'));
      });

      handle.addEventListener('pointerdown', ev => {
        if (handle.disabled || ev.button !== 0) return;
        const sourceRow = Number(handle.dataset.dj01RowDrag);
        const profileCount = (lastSnapshot?.rows || []).length;
        const isSourceProfile = sourceRow < profileCount;
        const guides = [...layer.querySelectorAll('[data-dj01-row-guide]')].filter(g => {
          const idx = Number(g.dataset.dj01RowGuide);
          return isSourceProfile ? idx < profileCount : idx >= profileCount;
        });
        if (guides.length < 2) return;
        ev.preventDefault();
        ev.stopPropagation();
        try { handle.setPointerCapture(ev.pointerId); } catch {}
        let targetRow = sourceRow;
        let moved = false;
        const startY = ev.clientY;
        const sourceGuide = layer.querySelector(`[data-dj01-row-guide="${sourceRow}"]`);
        sourceGuide?.classList.add('is-source');

        const updateTarget = clientY => {
          let bestIdx = sourceRow;
          let bestDist = Infinity;
          for (const g of guides) {
            const rect = g.getBoundingClientRect();
            const mid = rect.top + rect.height / 2;
            const dist = Math.abs(clientY - mid);
            if (dist < bestDist) {
              bestDist = dist;
              bestIdx = Number(g.dataset.dj01RowGuide);
            }
          }
          targetRow = bestIdx;
          guides.forEach(g => g.classList.toggle('is-target', Number(g.dataset.dj01RowGuide) === targetRow && targetRow !== sourceRow));
        };

        const onMove = moveEv => {
          if (Math.abs(moveEv.clientY - startY) > 3) moved = true;
          if (moved) updateTarget(moveEv.clientY);
        };
        const finish = upEv => {
          handle.removeEventListener('pointermove', onMove);
          handle.removeEventListener('pointerup', finish);
          handle.removeEventListener('pointercancel', cancel);
          try { if (handle.hasPointerCapture?.(upEv.pointerId)) handle.releasePointerCapture(upEv.pointerId); } catch {}
          layer.querySelectorAll('.dj01-row-drop-guide').forEach(g => g.classList.remove('is-source', 'is-target'));
          if (moved && targetRow !== sourceRow && window.djMovePlanillaRow?.(sourceRow, targetRow)) {
            flashMovedRow(targetRow);
            document.querySelector(`#djPreview #djSheet1 [data-dj01-row-drag="${targetRow}"]`)?.focus({ preventScroll: true });
          }
        };
        const cancel = cancelEv => {
          handle.removeEventListener('pointermove', onMove);
          handle.removeEventListener('pointerup', finish);
          handle.removeEventListener('pointercancel', cancel);
          try { if (handle.hasPointerCapture?.(cancelEv.pointerId)) handle.releasePointerCapture(cancelEv.pointerId); } catch {}
          layer.querySelectorAll('.dj01-row-drop-guide').forEach(g => g.classList.remove('is-source', 'is-target'));
        };
        handle.addEventListener('pointermove', onMove);
        handle.addEventListener('pointerup', finish);
        handle.addEventListener('pointercancel', cancel);
      });
    });

    const paper1 = layer.closest('[data-dj01-paper="1"]');
    if (paper1 && paper1.dataset.dj01HtmlDropBound !== '1') {
      paper1.dataset.dj01HtmlDropBound = '1';
      const resolveHtmlDropRow = ev => {
        const directOrder = ev.target.closest?.('[data-dj01-row-order]');
        if (directOrder) return Number(directOrder.dataset.dj01RowOrder);
        const casilla = ev.target.closest?.('.adc-dj01-casilla[data-dj01-page="1"]');
        const m = casilla && /^dj01-p1-r(\d+)-/.exec(casilla.dataset.dj01Box || '');
        if (m) return Number(m[1]) - 1;
        return null;
      };
      paper1.addEventListener('dragover', ev => {
        if (htmlDragSource === null) return;
        const dst = resolveHtmlDropRow(ev);
        if (dst === null) return;
        ev.preventDefault();
        ev.dataTransfer.dropEffect = 'move';
        paper1.querySelectorAll('.dj01-row-drop-guide').forEach(g => g.classList.toggle('is-target', Number(g.dataset.dj01RowGuide) === dst && dst !== htmlDragSource));
      });
      paper1.addEventListener('drop', ev => {
        if (htmlDragSource === null) return;
        const dst = resolveHtmlDropRow(ev);
        const src = htmlDragSource;
        htmlDragSource = null;
        paper1.querySelectorAll('.dj01-row-drop-guide').forEach(g => g.classList.remove('is-source', 'is-target'));
        if (dst !== null && dst !== src) {
          ev.preventDefault();
          if (window.djMovePlanillaRow?.(src, dst)) flashMovedRow(dst);
        }
      });
    }
  }

  function hydrate(root, snapshot) {
    if (!root) return;
    if (snapshot) lastSnapshot = snapshot;
    refreshProfileReview(root);
    ensurePdfBackgrounds(root);
    bindRowOrderLayer(root, root.querySelector('#djSheet1 [data-dj01-row-order-layer]'));

    const jubToggle = root.querySelector('[data-dj01-jub-toggle]');
    if (jubToggle && jubToggle.dataset.dj01Bound !== '1') {
      jubToggle.dataset.dj01Bound = '1';
      jubToggle.addEventListener('change', () => {
        persisted.jubiladoEnabled = Boolean(jubToggle.checked);
        savePersisted();
        if (typeof djRender === 'function') djRender();
        if (persisted.jubiladoEnabled) {
          document.querySelector('#djSheet2 [data-dj01-input="dj01-p2-jub-beneficio"]')?.focus({ preventScroll: true });
        }
      });
    }

    const receiptDateToggle = root.querySelector('[data-dj01-receipt-date-toggle]');
    if (receiptDateToggle && receiptDateToggle.dataset.dj01Bound !== '1') {
      receiptDateToggle.dataset.dj01Bound = '1';
      receiptDateToggle.addEventListener('change', () => {
        const checked = Boolean(receiptDateToggle.checked);
        if (typeof djP2 === 'object') {
          djP2.copiarFecha = checked;
          const sideCopy = document.querySelector('#djP2Editor [data-djp2="copiarFecha"]');
          if (sideCopy) sideCopy.checked = checked;
          try {
            (globalThis.adcUserStorage || localStorage).setItem('adc_dj_page2_details', JSON.stringify({
              fecha: djP2.fecha || '',
              lugar: djP2.lugar || '',
              copiarFecha: checked
            }));
          } catch {}
        }
        delete persisted.values['dj01-p2-diaizq'];
        delete persisted.values['dj01-p2-mesizq'];
        delete persisted.values['dj01-p2-anioizq'];
        savePersisted();
        if (typeof djRender === 'function') djRender();
        refreshOpenPdfPreview();
      });
    }

    const receiptInfoWrap = root.querySelector('[data-dj01-receipt-info]');
    const receiptInfoBtn = root.querySelector('[data-dj01-receipt-info-btn]');
    if (receiptInfoWrap && receiptInfoBtn && receiptInfoBtn.dataset.dj01Bound !== '1') {
      receiptInfoBtn.dataset.dj01Bound = '1';
      receiptInfoBtn.addEventListener('click', event => {
        event.preventDefault();
        event.stopPropagation();
        receiptInfoWrap.classList.toggle('is-open');
      });
      if (!docPresentadaBound) {
        docPresentadaBound = true;
        document.addEventListener('click', event => {
          if (!event.target.closest?.('[data-dj01-box="dj01-p2-presentada"]')) closeAllPresentadaMenus();
          document.querySelectorAll('[data-dj01-receipt-info].is-open').forEach(el => {
            if (!el.contains(event.target)) el.classList.remove('is-open');
          });
        });
        document.addEventListener('keydown', event => {
          if (event.key === 'Escape') {
            closeAllPresentadaMenus();
            document.querySelectorAll('[data-dj01-receipt-info].is-open').forEach(el => el.classList.remove('is-open'));
          }
        });
      }
    }

    const addRowBtn = root.querySelector('[data-dj01-add-row]');
    if (addRowBtn && addRowBtn.dataset.dj01Bound !== '1') {
      addRowBtn.dataset.dj01Bound = '1';
      addRowBtn.addEventListener('click', () => {
        const currentTotal = computePage1Layout(lastSnapshot || { page2: {}, rows: [] }).totalRows;
        persisted.extraRows = (currentTotal - 9) + 1;
        savePersisted();
        if (typeof djRender === 'function') djRender();
        refreshOpenPdfPreview();
        const target = document.querySelector(`#djSheet1 [data-dj01-input="dj01-p1-r${currentTotal + 1}-institucion"]`);
        target?.focus({ preventScroll: true });
      });
    }

    const removeRowBtn = root.querySelector('[data-dj01-remove-row]');
    if (removeRowBtn && removeRowBtn.dataset.dj01Bound !== '1') {
      removeRowBtn.dataset.dj01Bound = '1';
      removeRowBtn.addEventListener('click', async () => {
        const snap = lastSnapshot || { page2: {}, rows: [] };
        const layout = computePage1Layout(snap);
        const minRows = Math.max(9, (snap.rows || []).length);
        if (layout.totalRows <= minRows || layout.totalRows <= 9) return;
        const lastRowNum = layout.totalRows;
        const rowPrefix = `dj01-p1-r${lastRowNum}-`;
        const hasCellData = (layout.cellValues[lastRowNum - 1] || []).some(v => String(v || '').trim() !== '');
        const hasPersistedData = Object.entries(persisted.values).some(([k, v]) => k.startsWith(rowPrefix) && String(v || '').trim() !== '');
        if ((hasCellData || hasPersistedData) && typeof window.adcDialogs?.confirm === 'function') {
          const ok = await window.adcDialogs.confirm(`La fila N.º ${lastRowNum} contiene datos cargados. ¿Deseás eliminarla?`);
          if (!ok) return;
        }
        for (const key of Object.keys(persisted.values)) {
          if (key.startsWith(rowPrefix)) delete persisted.values[key];
        }
        for (const key of Object.keys(adminSplits)) {
          if (key.startsWith(rowPrefix)) delete adminSplits[key];
        }
        persisted.extraRows = Math.max(0, (layout.totalRows - 9) - 1);
        savePersisted();
        if (typeof djRender === 'function') djRender();
        refreshOpenPdfPreview();
        const prevTarget = document.querySelector(`#djSheet1 [data-dj01-input="dj01-p1-r${lastRowNum - 1}-institucion"]`);
        prevTarget?.focus({ preventScroll: true });
      });
    }

    root.querySelectorAll('.adc-dj01-casilla').forEach(boxEl => {
      if (boxEl.dataset.dj01Bound === '1') return;
      boxEl.dataset.dj01Bound = '1';
      const boxId = boxEl.dataset.dj01Box;
      const def = P2_DEFS.find(d => d.id === boxId);
      const input = boxEl.querySelector('[data-dj01-input]');
      if (!input) return;

      input.addEventListener('input', () => {
        if (WEEKDAY_BOX_RE.test(boxId)) {
          const prev = input.value;
          const normalized = normalizeWeekdayTimeText(prev);
          if (normalized !== prev) {
            const start = input.selectionStart;
            const end = input.selectionEnd;
            const delta = normalized.length - prev.length;
            input.value = normalized;
            if (typeof start === 'number' && typeof end === 'number') {
              try { input.setSelectionRange(Math.max(0, start + delta), Math.max(0, end + delta)); } catch {}
            }
          }
        }
        syncInputEdit(boxId, input.value, boxEl, root);
      });
      if (PERIOD_BOX_RE.test(boxId)) {
        input.addEventListener('paste', event => {
          const pasted = event.clipboardData?.getData('text') || '';
          const norm = normalizePeriodCellText(pasted);
          if (norm !== null) {
            event.preventDefault();
            input.value = norm;
            syncInputEdit(boxId, norm, boxEl, root);
            syncPeriodCellToSidebar(boxId, norm, boxEl, true);
          }
        });
        const commitPeriod = () => syncPeriodCellToSidebar(boxId, input.value, boxEl, true);
        input.addEventListener('change', commitPeriod);
        input.addEventListener('blur', commitPeriod);
      }
      if(boxId==='dj01-p2-presentada'){
        let previous;
        input.addEventListener('focus',()=>{previous={name:input.value,lugar:djP2.lugar,institutionId:djPresentedAt};});
        input.addEventListener('change',()=>{
          const next=input.value;
          if(previous&&next!==previous.name){
            const old=previous;previous=null;
            applyDraftField('dj01-p2-presentada',old.name);
            applyDraftField('dj01-p2-lugar',old.lugar);
            requestPresentedAtValue(next,'',null,null,old);
          }
        });
      }

      if (boxId === 'dj01-p2-fecha') {
        const fechaBtn = boxEl.querySelector('[data-dj01-fecha-btn]');
        const fechaPicker = boxEl.querySelector('[data-dj01-fecha-picker]');
        if (fechaBtn && fechaPicker) {
          fechaBtn.addEventListener('click', event => {
            event.preventDefault();
            event.stopPropagation();
            if (typeof fechaPicker.showPicker === 'function') {
              try {
                fechaPicker.showPicker();
                return;
              } catch {}
            }
            fechaPicker.focus({ preventScroll: true });
            fechaPicker.click();
          });
          fechaPicker.addEventListener('change', () => {
            if (!fechaPicker.value) return;
            applyFechaIso(fechaPicker.value, boxEl, root);
            input.focus({ preventScroll: true });
          });
        }
        input.addEventListener('blur', () => {
          const iso = parseDateEsToIso(input.value);
          const expected = formatDateEsFromIso(iso);
          if (expected && input.value.trim() !== expected) {
            applyFechaIso(iso, boxEl, root);
          }
        });
      }

      const presentedToggle = boxId === 'dj01-p2-presentada' ? boxEl.querySelector('[data-dj01-presentada-toggle]') : null;
      const presentedMenu = boxId === 'dj01-p2-presentada' ? boxEl.querySelector('[data-dj01-presentada-menu]') : null;
      if (presentedToggle && presentedMenu) {
        if (!docPresentadaBound) {
          docPresentadaBound = true;
          document.addEventListener('click', event => {
            if (!event.target.closest?.('[data-dj01-box="dj01-p2-presentada"]')) closeAllPresentadaMenus();
          });
          document.addEventListener('keydown', event => {
            if (event.key === 'Escape') closeAllPresentadaMenus();
          });
        }
        presentedToggle.addEventListener('click', event => {
          event.preventDefault();
          event.stopPropagation();
          const willOpen = presentedMenu.hidden;
          closeAllPresentadaMenus();
          setPresentadaMenuOpen(boxEl, willOpen);
        });
        presentedMenu.querySelectorAll('[data-dj01-presentada-option]').forEach(optBtn => {
          optBtn.addEventListener('click', event => {
            event.preventDefault();
            event.stopPropagation();
            const nextName = optBtn.dataset.instName || '';
            const instId = optBtn.dataset.dj01PresentadaOption || '';
            if (nextName) requestPresentedAtValue(nextName, instId, boxEl, root);
            setPresentadaMenuOpen(boxEl, false);
            input.focus({ preventScroll: true });
          });
        });
      }

      input.addEventListener('keydown', event => {
        if (event.altKey && !event.ctrlKey && !event.shiftKey && !event.metaKey && (event.key === 'ArrowUp' || event.key === 'ArrowDown')) {
          const p1RowMatch = /^dj01-p1-r(\d+)-(.+)$/.exec(boxId || '');
          if (p1RowMatch && !root.closest?.('#djHistoryDetail, #djDraftsDetail')) {
            const curIdx = Number(p1RowMatch[1]) - 1;
            const colKey = p1RowMatch[2];
            const nextIdx = event.key === 'ArrowUp' ? curIdx - 1 : curIdx + 1;
            if (nextIdx >= 0 && window.djMovePlanillaRow?.(curIdx, nextIdx)) {
              event.preventDefault();
              event.stopPropagation();
              flashMovedRow(nextIdx);
              const movedInput = document.querySelector(`#djPreview #djSheet1 [data-dj01-input="dj01-p1-r${nextIdx + 1}-${colKey}"]`);
              movedInput?.focus({ preventScroll: true });
            }
            return;
          }
        }
        if (event.shiftKey && !event.ctrlKey && !event.altKey && !event.metaKey) {
          const arrowDir = ARROW_DIRS[event.key];
          if (arrowDir) {
            event.preventDefault();
            event.stopPropagation();
            findNeighborInput(root, boxEl, boxId, arrowDir)?.focus({ preventScroll: true });
            return;
          }
          if (event.key === 'Enter' && boxId.startsWith('dj01-p1-')) {
            event.preventDefault();
            findNeighborInput(root, boxEl, boxId, 'down')?.focus({ preventScroll: true });
          }
        }
      });

      if (def?.mnc && window.adcMnc?.bind) {
        const isMarked = persisted.mnc.includes(boxId);
        window.adcMnc.bind(input, {
          marked: isMarked,
          allowRequired: false,
          onChange(state) {
            const set = new Set(persisted.mnc);
            if (state) {
              set.add(boxId);
              delete persisted.values[boxId];
              input.value = '';
              const printSpan = boxEl.querySelector('.dj01-box-print');
              if (printSpan) printSpan.textContent = '';
            } else {
              set.delete(boxId);
            }
            persisted.mnc = [...set];
            if (state) input.setAttribute('data-dj01-mnc-marked', 'true');
            else input.removeAttribute('data-dj01-mnc-marked');
            savePersisted();
          }
        });
      }
    });
  }

  function flashTarget(selector) {
    const target = document.querySelector(selector);
    if (!target) return;
    target.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
    target.classList.remove('dj01-casilla-flash');
    void target.offsetWidth;
    target.classList.add('dj01-casilla-flash');
    const inp = target.querySelector('input,textarea');
    if (inp && !inp.readOnly) inp.focus({ preventScroll: true });
    setTimeout(() => target.classList.remove('dj01-casilla-flash'), 2000);
  }

  function wrapTextLines(font, text, size, maxWidth) {
    const out = [];
    for (const para of String(text || '').split(/\r?\n/)) {
      let current = '';
      for (const word of para.split(/\s+/).filter(Boolean)) {
        const candidate = current ? `${current} ${word}` : word;
        if (current && font.widthOfTextAtSize(candidate, size) > maxWidth) {
          out.push(current);
          current = word;
        } else {
          current = candidate;
        }
      }
      out.push(current);
    }
    return out;
  }

  function drawPdfCellText(page, font, text, box, minSize = 5.5) {
    const clean = typeof pdfText === 'function' ? pdfText(text) : String(text || '').trim();
    if (!clean) return;
    const padX = 2.5;
    const padTop = box.padTop || 1.0;
    const maxW = Math.max(4, box.w - padX * 2);
    const maxH = Math.max(6, box.h - padTop - 1.5);
    let size = Math.max(minSize, Math.min(box.baseSize || 9, maxH * 0.78));
    if (box.multiline) {
      let lines = wrapTextLines(font, clean, size, maxW);
      while (size > minSize && (lines.length * (size * 1.15) > maxH || lines.some(l => font.widthOfTextAtSize(l, size) > maxW))) {
        size = Math.max(minSize, size - 0.5);
        lines = wrapTextLines(font, clean, size, maxW);
      }
      const lineH = size * 1.15;
      const totalH = lines.length * lineH;
      const startTop = box.id === 'dj01-p2-nombreizq'
        ? Math.max(box.top, box.top + box.h - totalH - 1.5)
        : box.top + padTop + Math.max(0, (box.h - padTop - totalH) / 2);
      lines.forEach((line, idx) => {
        if (!line) return;
        const w = font.widthOfTextAtSize(line, size);
        const x = box.align === 'center'
          ? box.x + Math.max(padX, (box.w - w) / 2)
          : box.align === 'right'
            ? box.x + Math.max(padX, box.w - padX - w)
            : box.x + padX;
        const y = PAGE_H - (startTop + (idx + 0.82) * lineH);
        page.drawText(line, { x, y, size, font, color: PDFLib.rgb(0.05, 0.05, 0.05) });
      });
      return;
    }
    while (size > minSize && font.widthOfTextAtSize(clean, size) > maxW) {
      size = Math.max(minSize, size - 0.25);
    }
    const w = font.widthOfTextAtSize(clean, size);
    const x = box.align === 'center'
      ? box.x + Math.max(padX, (box.w - w) / 2)
      : box.align === 'right'
        ? box.x + Math.max(padX, box.w - padX - w)
        : box.x + padX;
    const y = PAGE_H - (box.top + padTop / 2 + box.h / 2 + size * 0.34);
    page.drawText(clean, { x, y, size, font, color: PDFLib.rgb(0.05, 0.05, 0.05) });
  }

  async function buildPdf(snapshotOverride = null) {
    const validationRows = snapshotOverride?.rows || (typeof djSnapshotRows === 'function' ? djSnapshotRows() : []);
    if (validationRows.some(row => row.hours === null || (row.hours !== '' && (!Number.isFinite(Number(row.hours)) || Number(row.hours) < 0 || !Number.isInteger(Number(row.hours)))) || [...(row.periods || []), row.period].filter(Boolean).some(period => adcProfilePeriodIssue(period)))) {
      throw new Error('Revisá las cantidades y fechas laborales antes de generar el PDF. Podés conservar un borrador.');
    }
    const uids = validationRows.map(row => row.uid).filter(Boolean);
    if (new Set(uids).size !== uids.length) throw new Error('Hay cargos con la misma identificación. Revisá el respaldo antes de generar el PDF.');
    if (!window.PDFLib) throw new Error('PDFLib no está disponible.');
    const rawBytes = await ensurePdfBytes();
    const pdf = await PDFLib.PDFDocument.load(rawBytes.slice(0));
    const font = await pdf.embedFont(PDFLib.StandardFonts.HelveticaBold);
    const pages = pdf.getPages();
    const p1 = pages[0];
    const p2 = pages[1];
    const snapshot = snapshotOverride || lastSnapshot || {
      nombre: $('nombre')?.value || '',
      dni: $('dni')?.value || '',
      presentedAt: inst.find(i => String(i.id) === String(djPresentedAt))?.name || '',
      page2: typeof djPage2Current === 'function' ? djPage2Current() : {},
      rows: typeof djSnapshotRows === 'function' ? djSnapshotRows() : []
    };
    const stateOverride = snapshotOverride
      ? (snapshotOverride.casilleros || { values: {}, mnc: [], extraRows: 0, jubiladoEnabled: false })
      : null;
    const { boxes, layout } = computeBoxes(snapshot, stateOverride);
    const black = PDFLib.rgb(0.05, 0.05, 0.05);

    if (layout.needsHeaderRedraw) {
      p1.drawRectangle({ x: 35.16, y: PAGE_H - 104.30 - 400.64, width: 952.68, height: 400.64, color: PDFLib.rgb(1, 1, 1) });
      p1.drawRectangle({ x: P1_BODY.x, y: PAGE_H - P1_BODY.top, width: P1_BODY.right - P1_BODY.x, height: P1_BODY.top - P1_BODY.headerTop, color: PDFLib.rgb(0.9, 0.91, 0.92), borderColor: black, borderWidth: 0.7 });
      for (let i = 1; i < layout.colEdges.length - 1; i++) {
        const x = layout.colEdges[i];
        const top = (i >= 5 && i <= 8) ? P1_BODY.subHeaderTop : P1_BODY.headerTop;
        p1.drawLine({ start: { x, y: PAGE_H - top }, end: { x, y: PAGE_H - P1_BODY.top }, color: black, thickness: 0.6 });
      }
      p1.drawLine({ start: { x: layout.colEdges[4], y: PAGE_H - P1_BODY.subHeaderTop }, end: { x: layout.colEdges[9], y: PAGE_H - P1_BODY.subHeaderTop }, color: black, thickness: 0.6 });
      const drawHdr = (txt, x1, x2, topY) => {
        const s = 6.5;
        const w = font.widthOfTextAtSize(txt, s);
        p1.drawText(txt, { x: (x1 + x2 - w) / 2, y: PAGE_H - topY, size: s, font, color: black });
      };
      drawHdr('Unidad Educativa u Oficina', layout.colEdges[0], layout.colEdges[1], 119.5);
      drawHdr('Cargo u Horas Catedra', layout.colEdges[1], layout.colEdges[2], 119.5);
      drawHdr('Licencia', layout.colEdges[2], layout.colEdges[3], 113.5);
      drawHdr('(Art. N)', layout.colEdges[2], layout.colEdges[3], 122);
      drawHdr('Situacion', layout.colEdges[3], layout.colEdges[4], 113.5);
      drawHdr('de Revista', layout.colEdges[3], layout.colEdges[4], 122);
      drawHdr('Horario de Prestacion de Servicios', layout.colEdges[4], layout.colEdges[9], 112.5);
      ['Lunes', 'Martes', 'Miercoles', 'Jueves', 'Viernes'].forEach((d, idx) => drawHdr(d, layout.colEdges[4 + idx], layout.colEdges[5 + idx], 124));
      drawHdr('Desde', layout.colEdges[9], layout.colEdges[10], 119.5);
      drawHdr('Hasta', layout.colEdges[10], layout.colEdges[11], 119.5);
      drawHdr('Firma / Sellos', layout.colEdges[11], layout.colEdges[12], 119.5);
    } else if (layout.needsBodyRedraw) {
      p1.drawRectangle({ x: 35.16, y: PAGE_H - 128.42 - 376.52, width: 952.68, height: 376.52, color: PDFLib.rgb(1, 1, 1) });
    }

    if (layout.needsBodyRedraw) {
      p1.drawRectangle({
        x: P1_BODY.x,
        y: PAGE_H - P1_BODY.bottom,
        width: P1_BODY.right - P1_BODY.x,
        height: P1_BODY.bottom - P1_BODY.top,
        borderColor: black,
        borderWidth: 0.75
      });
      for (let r = 1; r < layout.totalRows; r++) {
        const y = PAGE_H - layout.rowMetas[r].top;
        p1.drawLine({ start: { x: P1_BODY.x, y }, end: { x: P1_BODY.right, y }, color: black, thickness: 0.5 });
      }
      for (const x of layout.colEdges.slice(1, -1)) {
        p1.drawLine({ start: { x, y: PAGE_H - P1_BODY.top }, end: { x, y: PAGE_H - P1_BODY.bottom }, color: black, thickness: 0.5 });
      }
    }

    for (const box of boxes) {
      if (box.disabled) continue;
      const targetPage = box.page === 1 ? p1 : p2;
      if (box.marked && window.adcMnc?.drawPdf) {
        window.adcMnc.drawPdf(targetPage, { x: box.x, y: box.top, width: box.w, height: box.h });
        continue;
      }
      const pdfVal = box.showDash ? DASH_TEXT : box.value;
      if (pdfVal) drawPdfCellText(targetPage, font, pdfVal, box, box.minSize || 5.5);
    }

    if (layout.firstEmptyRow < layout.totalRows) {
      p1.drawLine({
        start: { x: P1_BODY.x, y: PAGE_H - layout.rowMetas[layout.firstEmptyRow].top },
        end: { x: layout.col11Right, y: PAGE_H - P1_BODY.bottom },
        color: PDFLib.rgb(0, 0, 0),
        thickness: 1.4
      });
    }

    return pdf.save({ useObjectStreams: false });
  }

  async function renderPdfPreviewInto(previewBox) {
    if (!previewBox) return;
    const bytes = await buildPdf();
    if (pdfPreviewUrl) URL.revokeObjectURL(pdfPreviewUrl);
    pdfPreviewUrl = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
    previewBox.innerHTML = `<div class="dj01-pdf-preview-head"><strong>Vista preliminar · DJ-01 PDF completado (2 páginas)</strong><button type="button" class="alt" data-dj01-pdf-close>Cerrar vista</button></div><iframe class="dj01-pdf-preview-frame" title="Vista preliminar PDF de DJ-01" src="${pdfPreviewUrl}"></iframe>`;
    previewBox.hidden = false;
    previewBox.querySelector('[data-dj01-pdf-close]').onclick = () => {
      previewBox.hidden = true;
      previewBox.replaceChildren();
    };
  }

  async function refreshOpenPdfPreview() {
    const previewBox = document.getElementById('djPdfPreview');
    if (!previewBox || previewBox.hidden) return;
    try {
      await renderPdfPreviewInto(previewBox);
    } catch {}
  }

  const ACC1_ICONS = Object.freeze({
    preview: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
    download: '<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>',
    print: '<path d="M6 8V3h12v5M6 17H3V8h18v9h-3M6 14h12v7H6Z"/><path d="M17 11h1"/>',
    save: '<path d="M4 3h13l4 4v14H3V3h1Zm3 0v7h10V3M7 21v-7h10v7M14 4v4"/>',
    clear: '<path d="m16 3 3 3-8 8-3-3 8-8ZM8 11l5 5-5 6-6-6 6-5ZM4 16l4 4m-1-7 4 4"/>'
  });

  function buildAcc1BarHtml(position) {
    return `<div class="acc1-group dj01-acc1-group" data-acc1-position="${position}" data-dj01-acc1="${position}">
      <div class="acc1-primary-row" role="group" aria-label="Acciones principales del formulario DJ-01">
        <button type="button" data-dj01-acc1-action="preview" data-dj01-pdf="preview"><svg class="acc1-icon" viewBox="0 0 24 24" aria-hidden="true">${ACC1_ICONS.preview}</svg>Ver Vista Preliminar</button>
        <button type="button" data-dj01-acc1-action="download" data-dj01-pdf="download"><svg class="acc1-icon" viewBox="0 0 24 24" aria-hidden="true">${ACC1_ICONS.download}</svg>Descargar PDF Completado</button>
        <button type="button" data-dj01-acc1-action="print"><svg class="acc1-icon" viewBox="0 0 24 24" aria-hidden="true">${ACC1_ICONS.print}</svg>Imprimir</button>
      </div>
      <div class="acc1-secondary-row" role="group" aria-label="Guardar o limpiar borrador de DJ-01">
        <button type="button" class="alt" data-dj01-acc1-action="save"><svg class="acc1-icon" viewBox="0 0 24 24" aria-hidden="true">${ACC1_ICONS.save}</svg>Guardar cambios</button>
        <button type="button" class="alt" data-dj01-acc1-action="clear"><svg class="acc1-icon" viewBox="0 0 24 24" aria-hidden="true">${ACC1_ICONS.clear}</svg>Limpiar formulario</button>
        <span class="acc1-status" data-dj01-acc1-status data-save-state="idle" role="status" aria-live="polite">DJ-01 listo</span>
      </div>
    </div>`;
  }

  function setAcc1Status(nextState, message) {
    document.querySelectorAll('#dj [data-dj01-acc1-status]').forEach(el => {
      el.dataset.saveState = nextState || 'idle';
      el.textContent = message || '';
    });
  }

  function mountPdfActions(previewCol) {
    if (!previewCol || previewCol.querySelector('.dj01-acc1-mount')) return;
    const pageNav = previewCol.querySelector('.dj-page-nav');
    const previewEl = previewCol.querySelector('#djPreview');
    const p2Editor = previewCol.querySelector('#djP2Editor');
    const viewControls = previewCol.querySelector('.adc-dj-view-controls');
    previewCol.dataset.dj01Acc1Mounted = '1';

    const topMount = document.createElement('div');
    topMount.className = 'dj01-acc1-mount dj01-acc1-top';
    topMount.innerHTML = buildAcc1BarHtml('top');

    const bottomMount = document.createElement('div');
    bottomMount.className = 'dj01-acc1-mount dj01-acc1-bottom';
    bottomMount.innerHTML = buildAcc1BarHtml('bottom');

    const previewBox = document.createElement('div');
    previewBox.id = 'djPdfPreview';
    previewBox.className = 'dj01-pdf-preview-wrap';
    previewBox.hidden = true;

    const confirmDialog = document.createElement('dialog');
    confirmDialog.id = 'dj01Acc1ClearDialog';
    confirmDialog.className = 'dj01-acc1-confirm';
    confirmDialog.setAttribute('aria-labelledby', 'dj01Acc1ClearQuestion');
    confirmDialog.innerHTML = `
      <p id="dj01Acc1ClearQuestion">¿Querés limpiar los cambios manuales escritos sobre esta DJ-01? Los datos base de Mi perfil docente se conservarán intactos.</p>
      <div class="acc1-confirm-actions">
        <button type="button" class="alt" data-dj01-acc1-confirm="cancel" autofocus>Cancelar</button>
        <button type="button" data-dj01-acc1-confirm="yes">Sí, limpiar formulario</button>
      </div>`;

    if (pageNav) pageNav.before(topMount);
    else if (previewEl) previewEl.before(topMount);
    else previewCol.prepend(topMount);

    if (p2Editor) p2Editor.after(bottomMount, previewBox, confirmDialog);
    else if (viewControls) viewControls.before(bottomMount, previewBox, confirmDialog);
    else previewCol.append(bottomMount, previewBox, confirmDialog);

    let clearReturnFocus = null;
    const handleAction = async (action, trigger) => {
      if (action === 'preview') {
        await (window.adcDJ01Validation?.run ? window.adcDJ01Validation.run(action, async () => {
          try {
            await renderPdfPreviewInto(previewBox);
            previewBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          } catch (err) {
            setAcc1Status('error', `No se pudo generar la vista: ${err.message}`);
            if (typeof djToast === 'function') djToast(`No se pudo generar el PDF: ${err.message}`);
          }
        }) : renderPdfPreviewInto(previewBox).then(() => previewBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' })));
        return;
      }
      if (action === 'download') {
        await (window.adcDJ01Validation?.run ? window.adcDJ01Validation.run(action, async () => {
          try {
            const bytes = await buildPdf();
            const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
            const a = document.createElement('a');
            a.href = url;
            a.download = 'DJ-01-completado.pdf';
            a.click();
            setTimeout(() => URL.revokeObjectURL(url), 60000);
            if (typeof djRecordHistoryEntry === 'function') djRecordHistoryEntry('download');
            setAcc1Status('local', 'PDF descargado y copia guardada en Mi historial.');
            if (typeof djToast === 'function') djToast('PDF DJ-01 descargado y guardado en Mi historial.');
          } catch (err) {
            setAcc1Status('error', `Error al descargar: ${err.message}`);
            if (typeof djToast === 'function') djToast(`No se pudo descargar el PDF: ${err.message}`);
          }
        }) : null);
        return;
      }
      if (action === 'print') {
        if (typeof djPrint === 'function') await djPrint();
        return;
      }
      if (action === 'save') {
        setAcc1Status('saving', 'Guardando borrador…');
        if (window.adcDJ01Drafts?.saveDraft) {
          window.adcDJ01Drafts.saveDraft(navigator.onLine === false ? 'offline' : 'manual');
        }
        if (typeof djPersist === 'function') djPersist('Borrador de DJ-01 guardado en Mis Borradores.');
        setAcc1Status('local', navigator.onLine === false ? 'Guardado sin conexión en Mis Borradores' : 'Cambios guardados en Mis Borradores');
        return;
      }
      if (action === 'clear') {
        clearReturnFocus = trigger || null;
        if (!confirmDialog.open && typeof confirmDialog.showModal === 'function') {
          confirmDialog.showModal();
        } else {
          clearManualOverrides();
        }
      }
    };

    [topMount, bottomMount].forEach(mount => {
      mount.addEventListener('click', event => {
        const btn = event.target.closest('[data-dj01-acc1-action]');
        if (!btn || btn.disabled) return;
        handleAction(btn.dataset.dj01Acc1Action, btn);
      });
    });

    confirmDialog.addEventListener('click', event => {
      const choice = event.target.closest('[data-dj01-acc1-confirm]')?.dataset.dj01Acc1Confirm;
      if (!choice) return;
      if (choice === 'cancel') {
        confirmDialog.close();
        return;
      }
      if (choice === 'yes') {
        confirmDialog.close();
        clearManualOverrides();
        setAcc1Status('idle', 'Ediciones manuales limpiadas; datos del perfil restaurados.');
        if (typeof djToast === 'function') djToast('Formulario restaurado desde Mi perfil docente.');
      }
    });
    confirmDialog.addEventListener('close', () => clearReturnFocus?.focus?.({ preventScroll: true }));
    setAcc1Status(navigator.onLine === false ? 'offline' : 'idle', navigator.onLine === false ? 'Sin conexión · guardado en Mis Borradores' : 'DJ-01 listo · sincronizado con Mi perfil docente');
  }

  function splitBox(boxId, axis, ratio = 0.5) {
    const { boxes } = computeBoxes(lastSnapshot || { page2: {}, rows: [] });
    const target = boxes.find(b => b.id === boxId);
    if (!target) return null;
    const normBox = {
      id: target.id,
      page: target.page,
      x: ptToPctX(target.x),
      y: ptToPctY(target.top),
      w: ptToPctX(target.w),
      h: ptToPctY(target.h),
      label: target.label,
      value: ''
    };
    let next;
    if (window.adcEditorTijera?.computeCutPlan) {
      const clampedRatio = Math.max(0.2, Math.min(0.8, Number(ratio) || 0.5));
      const pointA = axis === 'horizontal'
        ? { x: normBox.x + 0.5, y: normBox.y + normBox.h * clampedRatio }
        : { x: normBox.x + normBox.w * clampedRatio, y: normBox.y + 0.5 };
      const pointB = axis === 'horizontal'
        ? { x: normBox.x + normBox.w - 0.5, y: normBox.y + normBox.h * clampedRatio }
        : { x: normBox.x + normBox.w * clampedRatio, y: normBox.y + normBox.h - 0.5 };
      const plan = window.adcEditorTijera.computeCutPlan({
        pageNumber: target.page,
        pageWidth: PAGE_W,
        pageHeight: PAGE_H,
        pointA,
        pointB,
        boxes: [normBox],
        minBoxPx: 8
      });
      if (plan?.valid && plan.nextBoxes?.length >= 2) {
        next = plan.nextBoxes.map((b, idx) => ({
          ...target,
          id: idx === 0 ? target.id : b.id,
          label: b.label || target.label,
          x: (b.x / 100) * PAGE_W,
          top: (b.y / 100) * PAGE_H,
          w: (b.w / 100) * PAGE_W,
          h: (b.h / 100) * PAGE_H
        }));
      }
    }
    if (!next) {
      const r = Math.max(0.2, Math.min(0.8, Number(ratio) || 0.5));
      next = axis === 'horizontal'
        ? [
            { ...target, h: target.h * r },
            { ...target, id: `${target.id}-p2`, label: `${target.label} (parte 2)`, top: target.top + target.h * r, h: target.h * (1 - r) }
          ]
        : [
            { ...target, w: target.w * r },
            { ...target, id: `${target.id}-p2`, label: `${target.label} (parte 2)`, x: target.x + target.w * r, w: target.w * (1 - r) }
          ];
    }
    adminSplits[boxId] = next;
    if (typeof djRender === 'function') djRender();
    return next;
  }

  function updateBox(boxId, patch = {}) {
    if (!boxId || !patch || typeof patch !== 'object') return false;
    adminOverrides[boxId] = { ...(adminOverrides[boxId] || {}), ...patch };
    if (typeof djRender === 'function') djRender();
    return true;
  }

  function resetLayout() {
    adminOverrides = {};
    adminSplits = {};
    if (typeof djRender === 'function') djRender();
  }

  document.addEventListener('DOMContentLoaded', () => {
    const previewCol = document.querySelector('#dj .dj-preview');
    if (previewCol) {
      mountPdfActions(previewCol);
    }
    const p2Editor = document.getElementById('djP2Editor');
    p2Editor?.addEventListener('input', event => {
      const key = event.target?.dataset?.djp2;
      if (key === 'lugar') {
        delete persisted.values['dj01-p2-lugar'];
        savePersisted();
      }
      if (key === 'fecha') {
        delete persisted.values['dj01-p2-fecha'];
        delete persisted.values['dj01-p2-diaizq'];
        delete persisted.values['dj01-p2-mesizq'];
        delete persisted.values['dj01-p2-anioizq'];
        savePersisted();
      }
    }, true);
    p2Editor?.addEventListener('change', event => {
      const key = event.target?.dataset?.djp2;
      if (key === 'copiarFecha' || key === 'fecha') {
        delete persisted.values['dj01-p2-fecha'];
        delete persisted.values['dj01-p2-diaizq'];
        delete persisted.values['dj01-p2-mesizq'];
        delete persisted.values['dj01-p2-anioizq'];
        savePersisted();
      }
    }, true);
    document.addEventListener('change', event => {
      if (event.target?.id === 'djPresentedAt') {
        delete persisted.values['dj01-p2-presentada'];
        const selOpt = event.target.selectedOptions?.[0];
        syncLugarFromPresented(selOpt?.textContent || '', event.target.value, null);
        savePersisted();
      }
    }, true);
    const profileSection = document.getElementById('profile');
    if (profileSection) {
      const handleProfileMutation = event => {
        const targetId = event.target?.id;
        if (!targetId) return;
        const map = {
          nombre: ['nombre', 'perfilApellidos', 'perfilNombres'],
          perfilApellidos: ['perfilApellidos', 'nombre'],
          perfilNombres: ['perfilNombres', 'nombre'],
          perfilNacimiento: ['perfilClase'],
          perfilInicioActividad: ['perfilAntiguedad'],
          perfilAntiguedadVista: ['perfilAntiguedad']
        };
        const keys = map[targetId] || [targetId];
        clearProfileFieldOverrides(keys);
        const djSection = document.getElementById('dj');
        if (djSection && !djSection.classList.contains('hide') && typeof djRender === 'function') {
          djRender();
        }
        window.adcDJ01Drafts?.notifyEdit?.(targetId);
      };
      profileSection.addEventListener('input', handleProfileMutation);
      profileSection.addEventListener('change', handleProfileMutation);
    }
  });

  function currentPresentedAtText() {
    const domInput = document.querySelector('#djSheet2 [data-dj01-input="dj01-p2-presentada"]');
    if (domInput) return String(domInput.value || '').trim();
    const box = computeBoxes(lastSnapshot || { page2: {}, rows: [] }).boxes.find(b => b.id === 'dj01-p2-presentada');
    return String(box?.value || '').trim();
  }

  function confirmInstitutionBeforePrint() {
    return new Promise(resolve => {
      document.querySelector('[data-dj01-presentada-confirm]')?.remove();
      const schools = profileInstitutions();
      let current = currentPresentedAtText();
      const matched = schools.find(s => s.name === current);

      const backdrop = document.createElement('div');
      backdrop.className = 'dj01-confirm-backdrop';
      backdrop.setAttribute('data-dj01-presentada-confirm', '1');
      backdrop.setAttribute('role', 'dialog');
      backdrop.setAttribute('aria-modal', 'true');
      backdrop.setAttribute('aria-labelledby', 'dj01ConfirmTitle');

      const card = document.createElement('section');
      card.className = 'dj01-confirm-card';

      const optionsHtml = schools.length
        ? schools.map(s => `<option value="${escHtml(s.id)}" data-inst-name="${escHtml(s.name)}"${matched && matched.id === s.id ? ' selected' : ''}>${escHtml(s.name)}</option>`).join('')
        : '<option value="" disabled>No hay escuelas cargadas en Mi perfil docente</option>';

      card.innerHTML = `
        <h3 id="dj01ConfirmTitle">Verificar institución antes de imprimir</h3>
        <p class="dj01-confirm-copy">Comprobá si el campo <strong>«Presentada ante:»</strong> indica correctamente la institución donde vas a presentar esta DJ-01:</p>
        <div class="dj01-confirm-value" data-dj01-confirm-value></div>
        <label class="dj01-confirm-field">Opcional: cambiar por una escuela de Mi perfil docente
          <select data-dj01-confirm-select>
            <option value="">Mantener texto actual / elegir otra…</option>
            ${optionsHtml}
          </select>
        </label>
        <div class="dj01-confirm-actions">
          <button type="button" data-dj01-confirm-action="accept">Sí, es correcta — Imprimir</button>
          <button type="button" class="alt" data-dj01-confirm-action="edit">Corregir en la planilla</button>
          <button type="button" class="alt" data-dj01-confirm-action="cancel">Cancelar</button>
        </div>
      `;

      const valueBox = card.querySelector('[data-dj01-confirm-value]');
      const syncValueBox = () => {
        if (current) {
          valueBox.classList.remove('is-empty');
          valueBox.textContent = current;
        } else {
          valueBox.classList.add('is-empty');
          valueBox.textContent = 'Sin institución especificada';
        }
      };
      syncValueBox();

      const selectEl = card.querySelector('[data-dj01-confirm-select]');
      selectEl.addEventListener('change', async () => {
        const opt = selectEl.selectedOptions?.[0];
        const nextName = opt?.dataset?.instName || '';
        if (!nextName) return;
        current = nextName;
        await requestPresentedAtValue(nextName, selectEl.value);
        current=currentPresentedAtText();
        syncValueBox();
      });

      let settled = false;
      const onKey = event => {
        if (event.key === 'Escape') {
          event.preventDefault();
          finish(false);
        }
      };
      const finish = (ok, focusBox = false) => {
        if (settled) return;
        settled = true;
        document.removeEventListener('keydown', onKey, true);
        backdrop.remove();
        if (focusBox) flashTarget('#djSheet2 [data-dj01-box="dj01-p2-presentada"]');
        resolve(ok);
      };

      card.querySelector('[data-dj01-confirm-action="accept"]').addEventListener('click', () => finish(true));
      card.querySelector('[data-dj01-confirm-action="edit"]').addEventListener('click', () => finish(false, true));
      card.querySelector('[data-dj01-confirm-action="cancel"]').addEventListener('click', () => finish(false));
      backdrop.addEventListener('click', event => {
        if (event.target === backdrop) finish(false);
      });
      document.addEventListener('keydown', onKey, true);

      backdrop.append(card);
      document.body.append(backdrop);
      card.querySelector('[data-dj01-confirm-action="accept"]').focus({ preventScroll: true });
    });
  }

  function clearPage1IntervalOverrides() {
    const rowCount = lastSnapshot?.rows?.length || 0;
    let changed = false;
    for (const key of Object.keys(persisted.values)) {
      const match = /^dj01-p1-r(\d+)-(lunes|martes|miercoles|jueves|viernes)$/.exec(key);
      if (match && Number(match[1]) <= rowCount) {
        delete persisted.values[key];
        changed = true;
      }
    }
    if (changed) savePersisted();
    return changed;
  }

  function exportSnapshotState() {
    return {
      values: { ...persisted.values },
      mnc: [...persisted.mnc],
      extraRows: persisted.extraRows,
      jubiladoEnabled: persisted.jubiladoEnabled
    };
  }

  function extractFieldMap(snapshotOverride = null) {
    const snap = snapshotOverride || lastSnapshot || {
      nombre: $('nombre')?.value || '',
      dni: $('dni')?.value || '',
      presentedAt: inst.find(i => String(i.id) === String(djPresentedAt))?.name || '',
      page2: typeof djPage2Current === 'function' ? djPage2Current() : {},
      rows: typeof djSnapshotRows === 'function' ? djSnapshotRows() : []
    };
    const stateOverride = snapshotOverride
      ? (snapshotOverride.casilleros || { values: {}, mnc: [], extraRows: 0, jubiladoEnabled: false })
      : null;
    const { boxes } = computeBoxes(snap, stateOverride);
    const out = {};
    for (const box of boxes) {
      const val = box.marked ? '(MNC)' : String(box.value ?? '');
      if (val !== '' || box.page === 2) {
        out[box.id] = { label: box.label, value: val };
      }
    }
    return out;
  }

  function clearProfileFieldOverrides(sourceKeys = null) {
    const allowed = sourceKeys ? new Set(sourceKeys) : null;
    let changed = false;
    for (const def of P2_DEFS) {
      if (!def.source) continue;
      if (allowed && !allowed.has(def.source)) continue;
      if (Object.hasOwn(persisted.values, def.id)) {
        delete persisted.values[def.id];
        changed = true;
      }
    }
    if (changed) savePersisted();
    return changed;
  }

  function clearManualOverrides() {
    persisted.values = {};
    persisted.mnc = [];
    persisted.extraRows = 0;
    persisted.jubiladoEnabled = false;
    savePersisted();
    if (typeof djRender === 'function') djRender();
    refreshOpenPdfPreview();
  }

  function applyDraftField(boxId, value) {
    if (!boxId) return false;
    if (boxId === 'dj01-p2-lugar' && typeof djP2 === 'object') {
      djP2.lugar = String(value || '');
      delete persisted.values[boxId];
    } else if (boxId === 'dj01-p2-fecha') {
      const iso = parseDateEsToIso(value);
      if (iso && typeof djP2 === 'object') djP2.fecha = iso;
      persisted.values[boxId] = String(value || '');
    } else if (boxId === 'dj01-p2-presentada') {
      const clean = String(value || '').trim();
      const match = profileInstitutions().find(s => s.name === clean);
      if (match && typeof djPresentedAt !== 'undefined') djPresentedAt = match.id;
      persisted.values[boxId] = String(value || '');
    } else {
      persisted.values[boxId] = String(value ?? '');
    }
    savePersisted();
    if (typeof djRender === 'function') djRender();
    refreshOpenPdfPreview();
    return true;
  }

  function applyDraftState(draftSnapshot) {
    if (!draftSnapshot) return false;
    const state = draftSnapshot.casilleros || {};
    persisted.values = { ...(state.values || {}) };
    persisted.mnc = Array.isArray(state.mnc) ? state.mnc.filter(id => MNC_ALLOWED_IDS.has(id)) : [];
    persisted.extraRows = Number.isInteger(state.extraRows) && state.extraRows >= 0 ? state.extraRows : 0;
    persisted.jubiladoEnabled = state.jubiladoEnabled === true;
    savePersisted();
    if (typeof djP2 === 'object' && draftSnapshot.page2) {
      Object.assign(djP2, {
        fecha: draftSnapshot.page2.fecha || djP2.fecha || '',
        lugar: draftSnapshot.page2.lugar ?? djP2.lugar ?? '',
        copiarFecha: draftSnapshot.page2.copiarFecha === true
      });
      try {
        (globalThis.adcUserStorage || localStorage).setItem('adc_dj_page2_details', JSON.stringify({
          fecha: djP2.fecha || '',
          lugar: djP2.lugar || '',
          copiarFecha: djP2.copiarFecha === true
        }));
      } catch {}
    }
    if (draftSnapshot.presentedAt) {
      const match = profileInstitutions().find(s => s.name === String(draftSnapshot.presentedAt).trim());
      if (match && typeof djPresentedAt !== 'undefined') djPresentedAt = match.id;
    }
    if (typeof djRender === 'function') djRender();
    refreshOpenPdfPreview();
    return true;
  }

  function rowIdentityKey(row, index) {
    if (!row) return `empty:${index}`;
    if (row.uid) return `uid:${row.uid}`;
    return `pos:${row.institutionId || row.institution || ''}:${row.profilePosition ?? index}`;
  }

  function remapPage1Rows(beforeRows = [], afterRows = []) {
    const afterMap = new Map();
    afterRows.forEach((row, idx) => {
      afterMap.set(rowIdentityKey(row, idx), idx + 1);
    });
    const mapRowNumber = oldRowNum => {
      const idx = oldRowNum - 1;
      if (idx >= 0 && idx < beforeRows.length) {
        return afterMap.get(rowIdentityKey(beforeRows[idx], idx)) || null;
      }
      if (idx >= beforeRows.length) {
        return afterRows.length + (idx - beforeRows.length) + 1;
      }
      return oldRowNum;
    };
    const nextValues = {};
    for (const [id, value] of Object.entries(persisted.values)) {
      const match = /^dj01-p1-r(\d+)-(.+)$/.exec(id);
      if (!match) {
        nextValues[id] = value;
        continue;
      }
      const mapped = mapRowNumber(Number(match[1]));
      if (mapped) nextValues[`dj01-p1-r${mapped}-${match[2]}`] = value;
    }
    persisted.values = nextValues;

    const nextSplits = {};
    for (const [id, parts] of Object.entries(adminSplits)) {
      const match = /^dj01-p1-r(\d+)-(.+)$/.exec(id);
      if (!match) {
        nextSplits[id] = parts;
        continue;
      }
      const mapped = mapRowNumber(Number(match[1]));
      if (mapped) {
        const prefixOld = `dj01-p1-r${match[1]}-`;
        const prefixNew = `dj01-p1-r${mapped}-`;
        nextSplits[`${prefixNew}${match[2]}`] = parts.map(part => ({
          ...part,
          id: String(part.id || '').startsWith(prefixOld) ? prefixNew + String(part.id).slice(prefixOld.length) : part.id
        }));
      }
    }
    adminSplits = nextSplits;
    savePersisted();
    refreshOpenPdfPreview();
  }

  function moveManualRow(fromIdx, toIdx) {
    if (fromIdx === toIdx || fromIdx < 0 || toIdx < 0) return false;
    const snap = lastSnapshot || { page2: {}, rows: [] };
    const profileCount = (snap.rows || []).length;
    const layout = computePage1Layout(snap);
    if (fromIdx < profileCount || toIdx < profileCount || fromIdx >= layout.totalRows || toIdx >= layout.totalRows) return false;
    const order = Array.from({ length: layout.totalRows }, (_, idx) => idx);
    const [moved] = order.splice(fromIdx, 1);
    order.splice(toIdx, 0, moved);
    const oldToNew = new Map();
    order.forEach((oldIdx, newIdx) => oldToNew.set(oldIdx + 1, newIdx + 1));

    const nextValues = {};
    for (const [id, val] of Object.entries(persisted.values)) {
      const match = /^dj01-p1-r(\d+)-(.+)$/.exec(id);
      if (!match) {
        nextValues[id] = val;
        continue;
      }
      const nextRowNum = oldToNew.get(Number(match[1])) || Number(match[1]);
      nextValues[`dj01-p1-r${nextRowNum}-${match[2]}`] = val;
    }
    persisted.values = nextValues;
    savePersisted();
    if (typeof djRender === 'function') djRender();
    refreshOpenPdfPreview();
    window.adcDJ01Drafts?.notifyEdit?.('row-order');
    return true;
  }

  let appliedManagementContext = null;
  function applyManagementContext(management) {
    const data = management?.dl01 || {};
    const schools = typeof inst !== 'undefined' && Array.isArray(inst) ? inst : [];
    const school = schools.find(item => String(item.id) === String(data.institutionId));
    if (!school) return;
    const contextKey = JSON.stringify([window.adcUserStorage?.scope?.(), management.id, data.institutionId]);
    if (appliedManagementContext === contextKey) return;
    appliedManagementContext = contextKey;
    // Las correcciones de las filas viajan con el cargo al cambiar su posición.
    const before = djSnapshotRows();
    const order = djInstitutionGroups().map(group => String(group.i.id));
    djInstitutionOrder = [String(school.id), ...order.filter(id => id !== String(school.id))];
    const after = djSnapshotRows();
    remapPage1Rows(before, after);
    applyDraftField('dj01-p2-presentada', school.name);
    djPersist('');
    // Usar exclusivamente la localidad declarada de la escuela de esta gestión.
    const locality = String(school?.localidad || school?.locality || '').trim();
    applyDraftField('dj01-p2-lugar', locality ? formatLugarChaco(locality) : '');
    if (data.presentacion) applyFechaIso(data.presentacion);
  }

  window.adcDJ01Casilleros = Object.freeze({
    getProfileReview,
    requestPresentedAtValue,
    applyManagementContext,
    remapPage1Rows,
    moveManualRow,
    mode: 'A',
    PAGE_W,
    PAGE_H,
    PDF_URL,
    DASH_TEXT,
    renderSheetsHtml,
    hydrate,
    buildPdf,
    clearPage1IntervalOverrides,
    exportSnapshotState,
    extractFieldMap,
    clearProfileFieldOverrides,
    clearManualOverrides,
    applyDraftField,
    applyDraftState,
    setAcc1Status,
    confirmInstitutionBeforePrint,
    getBoxes: () => computeBoxes(lastSnapshot || { page2: {}, rows: [] }).boxes,
    getBox: id => computeBoxes(lastSnapshot || { page2: {}, rows: [] }).boxes.find(b => b.id === id) || null,
    getPage1Layout: () => computePage1Layout(lastSnapshot || { page2: {}, rows: [] }),
    updateBox,
    splitBox,
    resetLayout,
    setReceiptMode() {
      persisted.receiptMode = 'editable';
      savePersisted();
      if (typeof djRender === 'function') djRender();
    },
    getReceiptMode: () => 'editable',
    isJubiladoEnabled: () => persisted.jubiladoEnabled,
    exportConfig: () => ({
      mode: 'A',
      pageSize: { width: PAGE_W, height: PAGE_H },
      receiptMode: persisted.receiptMode,
      extraRows: persisted.extraRows,
      jubiladoEnabled: persisted.jubiladoEnabled,
      boxes: computeBoxes(lastSnapshot || { page2: {}, rows: [] }).boxes.map(({ value, ...rest }) => rest),
      mnc: [...persisted.mnc]
    })
  });
})();
