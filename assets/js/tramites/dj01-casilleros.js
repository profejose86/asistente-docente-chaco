/* CAS-01 · DJ-01 sobre PDF oficial intacto (Rama prueba-a) */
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
    { key: 'hasta', label: 'Fecha Hasta', x: 789.36, w: 49.06, minW: 44, maxW: 75, align: 'center', multiline: true, baseSize: 7.5 }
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

  // MNC-01 habilitado únicamente en Actividades privadas (N.º 129-130); Jubilación y Tabla sin MNC-01.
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
    { id: 'dj01-p2-lugar', key: 'lugar', label: 'Lugar de declaración', page: 2, x: 629.71, top: 409.91, w: 100.00, h: 14, align: 'center', role: 'A', source: 'djP2.lugar' },
    { id: 'dj01-p2-fecha', key: 'fecha', label: 'Fecha de declaración', page: 2, x: 738.00, top: 409.91, w: 137.27, h: 14, align: 'center', role: 'A', source: 'djP2.fecha' },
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
    { id: 'dj01-p2-act-0', key: 'actividadesPrivadas.0', label: 'Actividades privadas (renglón 1)', page: 2, x: 54.80, top: 224.45, w: 417.00, h: 19.44, align: 'left', mnc: true, role: 'A', group: 'actividades' },
    { id: 'dj01-p2-act-1', key: 'actividadesPrivadas.1', label: 'Actividades privadas (renglón 2)', page: 2, x: 54.80, top: 244.37, w: 417.00, h: 20.40, align: 'left', mnc: true, role: 'A', group: 'actividades' },
    { id: 'dj01-p2-nombreizq', key: 'nombreizq', label: 'Comprobante · Apellido y Nombres', page: 2, x: 58.32, top: 298.00, w: 93.46, h: 14, align: 'left', role: 'A', source: 'nombre' },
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
        receiptMode: parsed?.receiptMode === 'excluded' ? 'excluded' : 'editable',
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

  function formatRowCol(row, colKey) {
    if (!row) return '';
    if (colKey === 'institucion') return String(row.institution || '');
    if (colKey === 'cargo') {
      const subj = String(row.subject || '');
      if (row.type === 'cargo') return [subj, row.turno].filter(Boolean).join('\n');
      const course = typeof djCourseOrdinal === 'function' ? djCourseOrdinal(row.course) : String(row.course || '');
      const hrs = row.transfer && row.hours === '' ? '' : `${Number(row.hours) || 0} hs`;
      return [subj, course, [hrs, row.turno].filter(Boolean).join(' · ')].filter(Boolean).join('\n');
    }
    if (colKey === 'licencia') return row.transfer ? String(row.article || '') : '';
    if (colKey === 'revista') return String(row.revista || '');
    const dayIndex = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes'].indexOf(colKey);
    if (dayIndex >= 0) {
      if (row.transfer && row.affected) return '—';
      return (row.intervals || [])
        .filter(v => Number(v.day) === dayIndex)
        .map(v => `${v.start || ''}–${v.end || ''}`)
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

  function computePage1Layout(snapshot) {
    const rows = snapshot?.rows || [];
    const totalRows = Math.max(9 + (persisted.extraRows || 0), rows.length);
    const cellValues = Array.from({ length: totalRows }, (_, r) => {
      const rowData = rows[r] || null;
      return P1_COLS.map(col => {
        const id = `dj01-p1-r${r + 1}-${col.key}`;
        return Object.hasOwn(persisted.values, id) ? persisted.values[id] : formatRowCol(rowData, col.key);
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

  function page2BaseValue(def, snapshot) {
    const p = snapshot?.page2 || (typeof djP2 !== 'undefined' ? djP2 : {}) || {};
    const fullname = String(snapshot?.nombre || '').trim();
    const parts = fullname.split(',');
    const surname = parts.length > 1 ? parts[0].trim() : (fullname.split(/\s+/)[0] || '');
    const first = parts.length > 1 ? parts.slice(1).join(',').trim() : fullname.slice(surname.length).trim();
    const date = typeof djP2Date === 'function' ? djP2Date(p) : null;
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
      case 'lugar': return String(p.lugar || '').trim();
      case 'fecha': return date ? `${date.dia} de ${date.mes} de ${date.anio}` : '';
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

  function computeBoxes(snapshot) {
    const layout = computePage1Layout(snapshot);
    const list = [];

    for (let r = 0; r < layout.totalRows; r++) {
      const rMeta = layout.rowMetas[r];
      const rowOccupied = r < layout.firstEmptyRow;
      for (let c = 0; c < layout.colMetas.length; c++) {
        const col = layout.colMetas[c];
        const id = `dj01-p1-r${r + 1}-${col.key}`;
        if (adminSplits[id]?.length) {
          for (const part of adminSplits[id]) {
            list.push({ ...part, value: Object.hasOwn(persisted.values, part.id) ? persisted.values[part.id] : '' });
          }
          continue;
        }
        const val = layout.cellValues[r][c];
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
      if (def.receipt && persisted.receiptMode === 'excluded') continue;
      const jubDisabled = Boolean(def.group === 'jubilacion' && !persisted.jubiladoEnabled);
      if (adminSplits[def.id]?.length) {
        for (const part of adminSplits[def.id]) {
          list.push({ ...part, disabled: jubDisabled, value: Object.hasOwn(persisted.values, part.id) ? persisted.values[part.id] : '' });
        }
        continue;
      }
      const computedVal = page2BaseValue(def, snapshot);
      const val = Object.hasOwn(persisted.values, def.id) ? persisted.values[def.id] : computedVal;
      const marked = Boolean(def.mnc && persisted.mnc.includes(def.id));
      list.push(boxGeometryPt({
        ...def,
        value: marked ? '' : val,
        marked,
        disabled: jubDisabled,
        baseSize: def.baseSize || 9.5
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

  function renderBoxHtml(box) {
    const left = ptToPctX(box.x);
    const top = ptToPctY(box.top);
    const width = ptToPctX(box.w);
    const height = ptToPctY(box.h);
    const size = box.baseSize || 8.5;
    const align = box.align || 'left';
    const dashAttrs = box.showDash ? ` data-dj01-dash="1" placeholder="${DASH_TEXT}"` : '';
    const stateAttrs = `${box.marked ? ' data-dj01-mnc-marked="true" readonly' : ''}${box.disabled ? ' disabled' : ''}`;
    const inputHtml = box.multiline
      ? `<textarea class="dj01-box-input" data-dj01-input="${escHtml(box.id)}" aria-label="${escHtml(box.label)}" style="font-size:${size}px;text-align:${align};"${dashAttrs}${stateAttrs}>${escHtml(box.value)}</textarea>`
      : `<input class="dj01-box-input" type="text" data-dj01-input="${escHtml(box.id)}" aria-label="${escHtml(box.label)}" value="${escHtml(box.value)}" style="font-size:${size}px;text-align:${align};"${dashAttrs}${stateAttrs}>`;
    const printVal = (box.marked || box.disabled) ? '' : (box.showDash ? DASH_TEXT : box.value);
    return `<div class="adc-design-created adc-dj01-casilla" data-dj01-box="${escHtml(box.id)}" data-dj01-page="${box.page}" data-dj01-role="${box.role || 'A'}"${box.group ? ` data-dj01-group="${escHtml(box.group)}"` : ''}${box.receipt ? ' data-dj01-receipt="1"' : ''}${box.disabled ? ' data-dj01-disabled="1"' : ''} style="left:${left}%;top:${top}%;width:${width}%;height:${height}%;">${inputHtml}<span class="dj01-box-print" style="font-size:${size}px;justify-content:${align === 'center' ? 'center' : 'flex-start'};text-align:${align};">${escHtml(printVal)}</span></div>`;
  }

  function renderSheetsHtml(snapshot) {
    lastSnapshot = snapshot;
    const { boxes, layout } = computeBoxes(snapshot || { page2: {}, rows: [] });
    const p1Boxes = boxes.filter(b => b.page === 1).map(renderBoxHtml).join('');
    const p2Boxes = boxes.filter(b => b.page === 2).map(renderBoxHtml).join('');
    const bg1 = pageBgCache[0] ? `<img class="dj01-pdf-bg" src="${pageBgCache[0]}" alt="" aria-label="Hoja 1 oficial DJ-01">` : '<img class="dj01-pdf-bg" data-dj01-bg="0" alt="" aria-label="Hoja 1 oficial DJ-01" hidden>';
    const bg2 = pageBgCache[1] ? `<img class="dj01-pdf-bg" src="${pageBgCache[1]}" alt="" aria-label="Hoja 2 oficial DJ-01">` : '<img class="dj01-pdf-bg" data-dj01-bg="1" alt="" aria-label="Hoja 2 oficial DJ-01" hidden>';
    return `<div class="dj-sheet-label">Hoja 1 · Formulario oficial DJ-01 (${layout.totalRows} filas · autoajustables)</div>
      <div class="dj-sheet dj-sheet-one" id="djSheet1">
        <div class="dj01-pdf-paper" data-dj01-paper="1">${bg1}${renderPage1Svg(layout)}<div class="dj01-casillas-layer" data-dj01-layer="1">${p1Boxes}</div><button type="button" class="dj01-add-row-btn" data-dj01-add-row title="Agregar una fila más dentro de la misma planilla">+ Agregar una fila</button></div>
      </div>
      <div class="dj-sheet-label">Hoja 2 · Formulario oficial DJ-01</div>
      <div class="dj-sheet dj-sheet-two" id="djSheet2">
        <div class="dj01-pdf-paper" data-dj01-paper="2">${bg2}<label class="dj01-jub-toggle"><input type="checkbox" data-dj01-jub-toggle${persisted.jubiladoEnabled ? ' checked' : ''}><span>Marcar para editar (sólo jubilados)</span></label><div class="dj01-casillas-layer" data-dj01-layer="2">${p2Boxes}</div></div>
      </div>`;
  }

  function refreshPage1Dynamic(root) {
    const paper1 = root?.querySelector('#djSheet1 [data-dj01-paper="1"]');
    if (!paper1) return;
    const { boxes, layout } = computeBoxes(lastSnapshot || { page2: {}, rows: [] });
    const oldSvg = paper1.querySelector('svg.dj01-pdf-svg');
    if (oldSvg) {
      const tmp = document.createElement('div');
      tmp.innerHTML = renderPage1Svg(layout);
      if (tmp.firstElementChild) oldSvg.replaceWith(tmp.firstElementChild);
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

  function syncInputEdit(boxId, nextValue, boxEl, root) {
    persisted.values[boxId] = nextValue;
    if (boxEl) {
      const printSpan = boxEl.querySelector('.dj01-box-print');
      if (printSpan) printSpan.textContent = nextValue;
    }
    if (boxId.startsWith('dj01-p1-')) {
      refreshPage1Dynamic(root || boxEl.closest('#djPreview, #djHistoryDetail'));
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
    savePersisted();
  }

  function hydrate(root, snapshot) {
    if (!root) return;
    if (snapshot) lastSnapshot = snapshot;
    ensurePdfBackgrounds(root);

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

    const addRowBtn = root.querySelector('[data-dj01-add-row]');
    if (addRowBtn && addRowBtn.dataset.dj01Bound !== '1') {
      addRowBtn.dataset.dj01Bound = '1';
      addRowBtn.addEventListener('click', () => {
        const currentTotal = computePage1Layout(lastSnapshot || { page2: {}, rows: [] }).totalRows;
        persisted.extraRows = (currentTotal - 9) + 1;
        savePersisted();
        if (typeof djRender === 'function') djRender();
        const target = document.querySelector(`#djSheet1 [data-dj01-input="dj01-p1-r${currentTotal + 1}-institucion"]`);
        target?.focus({ preventScroll: true });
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
        syncInputEdit(boxId, input.value, boxEl, root);
      });

      if (boxId.startsWith('dj01-p1-')) {
        input.addEventListener('keydown', event => {
          if (event.key === 'Enter' && event.shiftKey) {
            event.preventDefault();
            const m = /^dj01-p1-r(\d+)-(.+)$/.exec(boxId);
            if (!m) return;
            const nextId = `dj01-p1-r${Number(m[1]) + 1}-${m[2]}`;
            const nextInput = root.querySelector(`[data-dj01-input="${CSS.escape(nextId)}"]`);
            nextInput?.focus({ preventScroll: true });
          }
        });
      }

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

  function mountGuidedCards(previewCol) {
    if (!previewCol || previewCol.querySelector('#djGuidedCards')) return;
    const panel = document.createElement('section');
    panel.id = 'djGuidedCards';
    panel.className = 'dj01-guided-cards';
    panel.setAttribute('aria-label', 'Tarjetas guiadas de los cambios CAS-01 en prueba A');
    panel.innerHTML = `
      <h3>Tarjetas guiadas · Funciones de DJ-01</h3>
      <div class="dj01-guided-grid">
        <article class="dj01-guided-card" data-dj01-guide="jubilacion">
          <div>
            <h4>1. Jubilación y Tabla Ley/Importe/Cargo (sin MNC-01)</h4>
            <p>Bloque inactivo por defecto: tildá «Marcar para editar (sólo jubilados)» sobre Hoja 2 izquierda para habilitar el cuadro de Beneficio de Jubilación y las 4 filas reales (Ley, Importe y Cargo), sin marcas MNC-01.</p>
          </div>
          <div class="dj01-guided-actions">
            <button type="button" class="alt" data-guide-jump='[data-dj01-jub-toggle]'>Ir al casillero</button>
          </div>
        </article>
        <article class="dj01-guided-card" data-dj01-guide="actividades">
          <div>
            <h4>2. Actividades privadas (con MNC-01)</h4>
            <p>Los 2 renglones de Actividades privadas cuentan con edición manual y botón <strong>X</strong> de MNC-01 (línea negra centrada de 0,5 mm / 70%).</p>
          </div>
          <div class="dj01-guided-actions">
            <button type="button" class="alt" data-guide-jump='[data-dj01-box="dj01-p2-act-0"]'>Ir al bloque</button>
          </div>
        </article>
        <article class="dj01-guided-card" data-dj01-guide="comprobante">
          <div>
            <h4>3. Comprobante izq. (día / mes / año, N.º 132–134)</h4>
            <p>Sector de recepción de la institución (B). Por defecto queda <strong>editable sin autocompletado</strong> (solo toma fecha si tildás «Copiar fecha»). Podés probar excluirlo:</p>
          </div>
          <div class="dj01-guided-actions">
            <button type="button" class="alt" data-guide-receipt-toggle></button>
            <button type="button" class="alt" data-guide-jump='[data-dj01-box="dj01-p2-diaizq"]'>Ir al comprobante</button>
          </div>
        </article>
        <article class="dj01-guided-card" data-dj01-guide="hoja1-lugarfecha">
          <div>
            <h4>4. Hoja 1 completa y Lugar/Fecha (2 cajas)</h4>
            <p><strong>Hoja 1:</strong> columnas/filas autoajustables, texto centrado con espacio superior, rayas <code>-------</code> en celdas vacías (Licencia–Viernes), <code>Shift+Enter</code> baja de fila, botón <em>Agregar una fila</em> y diagonal Col. 1→Col. 11. <strong>Hoja 2:</strong> Lugar y Fecha en 2 cajas.</p>
          </div>
          <div class="dj01-guided-actions">
            <button type="button" class="alt" data-guide-jump='[data-dj01-box="dj01-p1-r1-institucion"]'>Ir a Hoja 1</button>
            <button type="button" class="alt" data-guide-jump='[data-dj01-box="dj01-p2-lugar"]'>Ir a Lugar y Fecha</button>
          </div>
        </article>
      </div>`;

    const toggleBtn = panel.querySelector('[data-guide-receipt-toggle]');
    const syncToggle = () => {
      toggleBtn.textContent = persisted.receiptMode === 'excluded'
        ? 'Modo actual: Excluido (institución B) — Activar edición'
        : 'Modo actual: Editable sin autocompletar — Probar exclusión (B)';
    };
    syncToggle();
    toggleBtn.addEventListener('click', () => {
      persisted.receiptMode = persisted.receiptMode === 'excluded' ? 'editable' : 'excluded';
      savePersisted();
      syncToggle();
      if (typeof djRender === 'function') djRender();
    });

    panel.querySelectorAll('[data-guide-jump]').forEach(btn => {
      btn.addEventListener('click', () => flashTarget(btn.dataset.guideJump));
    });

    const p2Editor = previewCol.querySelector('#djP2Editor');
    if (p2Editor) p2Editor.after(panel);
    else previewCol.append(panel);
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
    let size = Math.min(box.baseSize || 9, maxH * 0.78);
    if (box.multiline) {
      let lines = wrapTextLines(font, clean, size, maxW);
      while (size > minSize && (lines.length * (size * 1.15) > maxH || lines.some(l => font.widthOfTextAtSize(l, size) > maxW))) {
        size = Math.max(minSize, size - 0.5);
        lines = wrapTextLines(font, clean, size, maxW);
      }
      const lineH = size * 1.15;
      const totalH = lines.length * lineH;
      const startTop = box.top + padTop + Math.max(0, (box.h - padTop - totalH) / 2);
      lines.forEach((line, idx) => {
        if (!line) return;
        const w = font.widthOfTextAtSize(line, size);
        const x = box.align === 'center' ? box.x + Math.max(padX, (box.w - w) / 2) : box.x + padX;
        const y = PAGE_H - (startTop + (idx + 0.82) * lineH);
        page.drawText(line, { x, y, size, font, color: PDFLib.rgb(0.05, 0.05, 0.05) });
      });
      return;
    }
    while (size > minSize && font.widthOfTextAtSize(clean, size) > maxW) {
      size = Math.max(minSize, size - 0.25);
    }
    const w = font.widthOfTextAtSize(clean, size);
    const x = box.align === 'center' ? box.x + Math.max(padX, (box.w - w) / 2) : box.x + padX;
    const y = PAGE_H - (box.top + padTop / 2 + box.h / 2 + size * 0.34);
    page.drawText(clean, { x, y, size, font, color: PDFLib.rgb(0.05, 0.05, 0.05) });
  }

  async function buildPdf() {
    if (!window.PDFLib) throw new Error('PDFLib no está disponible.');
    const rawBytes = await ensurePdfBytes();
    const pdf = await PDFLib.PDFDocument.load(rawBytes.slice(0));
    const font = await pdf.embedFont(PDFLib.StandardFonts.HelveticaBold);
    const pages = pdf.getPages();
    const p1 = pages[0];
    const p2 = pages[1];
    const snapshot = lastSnapshot || {
      nombre: $('nombre')?.value || '',
      dni: $('dni')?.value || '',
      presentedAt: inst.find(i => String(i.id) === String(djPresentedAt))?.name || '',
      page2: typeof djPage2Current === 'function' ? djPage2Current() : {},
      rows: typeof djSnapshotRows === 'function' ? djSnapshotRows() : []
    };
    const { boxes, layout } = computeBoxes(snapshot);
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
      if (pdfVal) drawPdfCellText(targetPage, font, pdfVal, box);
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

  function mountPdfActions(previewCol) {
    if (!previewCol || previewCol.querySelector('.dj01-pdf-actions')) return;
    const toolbar = previewCol.querySelector('.dj-toolbar');
    const wrap = document.createElement('div');
    wrap.className = 'toolbar dj01-pdf-actions';
    wrap.innerHTML = `<button type="button" data-dj01-pdf="preview">Ver Vista Preliminar PDF</button><button type="button" class="alt" data-dj01-pdf="download">Descargar PDF Completado</button>`;

    const previewBox = document.createElement('div');
    previewBox.id = 'djPdfPreview';
    previewBox.className = 'dj01-pdf-preview-wrap';
    previewBox.hidden = true;

    wrap.querySelector('[data-dj01-pdf="preview"]').addEventListener('click', async () => {
      try {
        const bytes = await buildPdf();
        if (pdfPreviewUrl) URL.revokeObjectURL(pdfPreviewUrl);
        pdfPreviewUrl = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
        previewBox.innerHTML = `<div class="dj01-pdf-preview-head"><strong>Vista preliminar · DJ-01 PDF completado (2 páginas)</strong><button type="button" class="alt" data-dj01-pdf-close>Cerrar vista</button></div><iframe class="dj01-pdf-preview-frame" title="Vista preliminar PDF de DJ-01" src="${pdfPreviewUrl}"></iframe>`;
        previewBox.hidden = false;
        previewBox.querySelector('[data-dj01-pdf-close]').onclick = () => {
          previewBox.hidden = true;
          previewBox.replaceChildren();
        };
        previewBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      } catch (err) {
        if (typeof djToast === 'function') djToast(`No se pudo generar el PDF: ${err.message}`);
      }
    });

    wrap.querySelector('[data-dj01-pdf="download"]').addEventListener('click', async () => {
      try {
        const bytes = await buildPdf();
        const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
        const a = document.createElement('a');
        a.href = url;
        a.download = 'DJ-01-completado.pdf';
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 60000);
        if (typeof djToast === 'function') djToast('PDF DJ-01 completado descargado.');
      } catch (err) {
        if (typeof djToast === 'function') djToast(`No se pudo descargar el PDF: ${err.message}`);
      }
    });

    if (toolbar) {
      toolbar.after(wrap, previewBox);
    } else {
      previewCol.prepend(wrap, previewBox);
    }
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
    if (window.adcMotor01Tijera?.computeCutPlan) {
      const clampedRatio = Math.max(0.2, Math.min(0.8, Number(ratio) || 0.5));
      const pointA = axis === 'horizontal'
        ? { x: normBox.x + 0.5, y: normBox.y + normBox.h * clampedRatio }
        : { x: normBox.x + normBox.w * clampedRatio, y: normBox.y + 0.5 };
      const pointB = axis === 'horizontal'
        ? { x: normBox.x + normBox.w - 0.5, y: normBox.y + normBox.h * clampedRatio }
        : { x: normBox.x + normBox.w * clampedRatio, y: normBox.y + normBox.h - 0.5 };
      const plan = window.adcMotor01Tijera.computeCutPlan({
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
      mountGuidedCards(previewCol);
    }
    const p2Editor = document.getElementById('djP2Editor');
    p2Editor?.addEventListener('input', event => {
      const key = event.target?.dataset?.djp2;
      if (key === 'lugar') delete persisted.values['dj01-p2-lugar'];
      if (key === 'fecha') {
        delete persisted.values['dj01-p2-fecha'];
        delete persisted.values['dj01-p2-diaizq'];
        delete persisted.values['dj01-p2-mesizq'];
        delete persisted.values['dj01-p2-anioizq'];
      }
    }, true);
    p2Editor?.addEventListener('change', event => {
      const key = event.target?.dataset?.djp2;
      if (key === 'copiarFecha' || key === 'fecha') {
        delete persisted.values['dj01-p2-fecha'];
        delete persisted.values['dj01-p2-diaizq'];
        delete persisted.values['dj01-p2-mesizq'];
        delete persisted.values['dj01-p2-anioizq'];
      }
    }, true);
  });

  window.adcDJ01Casilleros = Object.freeze({
    mode: 'A',
    PAGE_W,
    PAGE_H,
    PDF_URL,
    DASH_TEXT,
    renderSheetsHtml,
    hydrate,
    buildPdf,
    getBoxes: () => computeBoxes(lastSnapshot || { page2: {}, rows: [] }).boxes,
    getBox: id => computeBoxes(lastSnapshot || { page2: {}, rows: [] }).boxes.find(b => b.id === id) || null,
    getPage1Layout: () => computePage1Layout(lastSnapshot || { page2: {}, rows: [] }),
    updateBox,
    splitBox,
    resetLayout,
    setReceiptMode(mode) {
      persisted.receiptMode = mode === 'excluded' ? 'excluded' : 'editable';
      savePersisted();
      if (typeof djRender === 'function') djRender();
    },
    getReceiptMode: () => persisted.receiptMode,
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
