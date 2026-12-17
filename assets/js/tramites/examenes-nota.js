// Nota de solicitud de licencia por exámenes sobre plantilla PDF aportada.
// Conserva las correcciones dentro de la gestión TRA-01 sin modificar el Perfil Docente.
(() => {
  const TEMPLATE = 'assets/formularios/Nota-Examenes.pdf';
  const W = 612;
  const H = 792;
  const DOC = 'notaExamen';
  const STEP = 'nota-examen';

  const REQUIRED_FIELDS = new Set([
    'lugar', 'fecha', 'destinatario', 'cargoDestinatario', 'articulo',
    'nombre', 'titulo', 'funcionesEn', 'examenTipo', 'carrera1', 'desde', 'hasta', 'aclaracion', 'dni'
  ]);
  const CAREER1_MAX_PT = 245;
  const FONT_MIN_PT = 9;
  const FONT_MAX_PT = 14;
  let measureCtx = null;
  function textWidthPt(text, size = 14) {
    if (!measureCtx) {
      const c = document.createElement('canvas');
      measureCtx = c.getContext('2d');
    }
    if (!measureCtx) return String(text || '').length * (size * 0.48);
    measureCtx.font = `${size}px "Times New Roman", Times, serif`;
    return measureCtx.measureText(String(text || '')).width;
  }
  function fitInputFontSize(text, boxWidthPt) {
    let size = FONT_MAX_PT;
    const avail = Math.max(20, boxWidthPt - 4);
    while (size > FONT_MIN_PT && textWidthPt(text, size) > avail) {
      size = Math.max(FONT_MIN_PT, size - 0.5);
    }
    return size;
  }
  function splitCareerOverflow(text, maxPt = CAREER1_MAX_PT) {
    const raw = String(text || '');
    if (textWidthPt(raw, FONT_MAX_PT) <= maxPt) return { head: raw, tail: '' };
    let cut = 0;
    for (let i = 1; i <= raw.length; i++) {
      if (textWidthPt(raw.slice(0, i), FONT_MAX_PT) <= maxPt) cut = i;
      else break;
    }
    if (cut <= 0) cut = 1;
    const space = raw.lastIndexOf(' ', cut);
    if (space > 0) cut = space;
    return {
      head: raw.slice(0, cut).trimEnd(),
      tail: raw.slice(cut).trimStart()
    };
  }
  let renderSeq = 0;
  let blobUrl = '';
  let opening = false;
  let root = null;
  let currentMissing = [];
  let customExamMode = false;

  const isIso = value => /^\d{4}-\d{2}-\d{2}$/.test(String(value || '')) && (typeof date !== 'function' || date(value));
  const todayIso = () => {
    const now = new Date();
    return [
      now.getFullYear(),
      String(now.getMonth() + 1).padStart(2, '0'),
      String(now.getDate()).padStart(2, '0')
    ].join('-');
  };
  const monthName = m => m ? new Date(2000, Number(m) - 1, 1).toLocaleDateString('es-AR', { month: 'long' }) : '';
  const longDate = iso => {
    if (!isIso(iso)) return '';
    const [year, month, day] = iso.split('-');
    return `${Number(day)} de ${monthName(month)} de ${year}`;
  };
  const dayLong = iso => {
    if (!isIso(iso)) return '';
    return new Intl.DateTimeFormat('es-AR', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      timeZone: 'UTC'
    }).format(new Date(`${iso}T12:00:00Z`)).replace(/^([^,]+),\s*/, '$1 ');
  };
  const fmtShort = iso => isIso(iso) ? iso.split('-').reverse().join('/') : '';
  const addDays = (iso, offset) => {
    if (!isIso(iso)) return '';
    const dt = new Date(`${iso}T12:00:00Z`);
    dt.setUTCDate(dt.getUTCDate() + offset);
    return dt.toISOString().slice(0, 10);
  };
  const formatDni = raw => {
    const digits = String(raw || '').replace(/\D+/g, '');
    return digits ? digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.') : '';
  };
  const val = id => document.getElementById(id)?.value?.trim() || '';
  const findSchool = m => {
    const id = String(m?.dl01?.institutionId || m?.institutionId || '');
    return (typeof inst !== 'undefined' && Array.isArray(inst) ? inst : []).find(item => String(item.id) === id) || null;
  };
  const el = (tag, text, cls) => {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (cls) node.className = cls;
    return node;
  };

  function formatArticleCode(raw) {
    const m = String(raw || '').trim().match(/^(\d+)-([a-zA-Z]+)$/);
    return m ? `${m[1]} inc. ${m[2].toLowerCase()})` : String(raw || '').trim();
  }

  function articleText(m) {
    const schoolId = String(m?.dl01?.institutionId || m?.institutionId || '');
    const posts = Object.values(m?.posts || {}).filter(p => p?.included && (!schoolId || String(p.schoolId) === schoolId));
    const revistas = [...new Set(posts.map(p => p.revista).filter(Boolean))];
    const rawArticles = typeof mapping === 'function'
      ? [...new Set(revistas.map(revista => mapping({ revista }, 'Exámenes', 'con')?.[1]).filter(Boolean))]
      : [];
    const formatted = rawArticles.map(formatArticleCode).filter(Boolean);
    if (formatted.length === 1) return `Art. ${formatted[0]}`;
    if (formatted.length >= 2) return `Arts. ${formatted.slice(0, -1).join(', ')} y ${formatted[formatted.length - 1]}`;
    return 'Art. 318 inc. h)';
  }

  function noteFields(m) {
    const d = m?.dl01 || {};
    const school = findSchool(m);
    const level = String(school?.level || '');
    const authority = /superior|terciario/i.test(level) ? 'Rector/a' : 'Director/a';
    const fullName = [val('perfilNombres'), val('perfilApellidos')].filter(Boolean).join(' ') || val('nombre');
    const defaults = {
      lugar: String(school?.localidad || school?.locality || '').trim(),
      fecha: longDate(isIso(d.presentacion) ? d.presentacion : todayIso()),
      destinatario: '',
      cargoDestinatario: school?.name ? `${authority} de ${school.name}` : authority,
      articulo: articleText(m),
      nombre: fullName,
      titulo: val('perfilTitulo'),
      funcionesEn: school?.name || '',
      examenTipo: 'parcial',
      carrera1: '',
      carrera2: '',
      desde: dayLong(d.desde),
      hasta: dayLong(d.hasta),
      aclaracion: fullName,
      dni: formatDni(val('dni'))
    };
    const stored = window.adcTra01Panel?.getDocumentValues?.(DOC) || {};
    const rawCarrera1 = Object.hasOwn(stored, 'carrera1') ? String(stored.carrera1) : defaults.carrera1;
    const rawCarrera2 = Object.hasOwn(stored, 'carrera2') ? String(stored.carrera2) : defaults.carrera2;
    const wrappedCareer = splitCareerOverflow(rawCarrera1);
    const effectiveCarrera1 = wrappedCareer.head;
    const effectiveCarrera2 = wrappedCareer.tail
      ? [wrappedCareer.tail, rawCarrera2].filter(Boolean).join(' ')
      : rawCarrera2;
    const boxes = [
      ['lugar', 'Lugar', 219, 75, 148, 'right'],
      ['fecha', 'Fecha de la nota', 381, 75, 150, 'left'],
      ['destinatario', 'Autoridad destinataria', 112, 126, 220, 'left'],
      ['cargoDestinatario', 'Cargo e institución destinataria', 72, 156, 265, 'left'],
      ['articulo', 'Artículo aplicable', 244, 283, 207, 'left'],
      ['nombre', 'Apellido y nombres', 307, 314, 224, 'left'],
      ['titulo', 'Título que posee', 72, 339, 336, 'left'],
      ['funcionesEn', 'Institución donde cumple funciones', 280, 363, 250, 'left'],
      ['examenTipo', 'Tipo de examen (parcial / final)', 120, 418, 49, 'center'],
      ['carrera1', 'Carrera o examen (línea 1)', 288, 418, 249, 'left'],
      ['carrera2', 'Carrera o examen (línea 2)', 72, 443, 172, 'left'],
      ['desde', 'Desde el día', 72, 467, 139, 'left'],
      ['hasta', 'Hasta el día', 288, 467, 146, 'left'],
      ['aclaracion', 'Aclaración de firma', 337, 558, 201, 'right'],
      ['dni', 'DNI de firma', 462, 587, 77, 'left']
    ];
    return boxes.map(([path, label, x, top, width, textAlign]) => {
      let value = Object.hasOwn(stored, path) ? String(stored[path]) : defaults[path];
      if (path === 'carrera1') value = effectiveCarrera1;
      if (path === 'carrera2') value = effectiveCarrera2;
      return { path, label, x, top, width, height: 12, textAlign, value };
    });
  }

  function ensureDom() {
    if (root && root.isConnected) return root;
    const host = document.getElementById('adcTramites2');
    if (!host) return null;

    root = document.createElement('section');
    root.id = 'adcMT2ExamNote';
    root.className = 'mt2-exam-note-region';
    root.hidden = true;
    root.setAttribute('aria-labelledby', 'adcExamNoteTitle');

    const side = document.createElement('div');
    side.id = 'examNoteTra01Mount';
    side.className = 'mt2-exam-note-side';

    const main = document.createElement('div');
    main.className = 'mt2-exam-note-main';

    const title = el('h2', 'Nota de solicitud de licencia · Exámenes');
    title.id = 'adcExamNoteTitle';
    title.tabIndex = -1;

    const header = el('section', undefined, 'mt2-exam-note-header');
    header.dataset.examNoteHeader = '';

    const toolbar = el('div', undefined, 'mt2-exam-note-toolbar');
    const previewBtn = el('button', 'Vista Previa', 'mt2-secondary');
    previewBtn.type = 'button';
    previewBtn.disabled = true;
    previewBtn.dataset.examNotePreview = '';

    const download = el('button', 'Descargar nota (PDF)', 'adc-long-download-btn');
    download.type = 'button';
    download.disabled = true;
    download.dataset.examNoteDownload = '';
    download.addEventListener('click', async () => {
      if (!blobUrl) return;
      if (currentMissing.length) {
        const proceed = await confirmWithMissing('descargar', currentMissing);
        if (!proceed) return;
      }
      window.adcTra01Panel?.markFormActivity?.(STEP, 'Descarga iniciada');
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = 'Nota-solicitud-licencia-examenes.pdf';
      link.click();
    });

    const print = el('button', 'Imprimir Nota', 'mt2-secondary');
    print.type = 'button';
    print.disabled = true;
    print.dataset.examNotePrint = '';

    const next = el('button', 'Continuar siguiente paso', 'mt2-open');
    next.type = 'button';
    next.dataset.examNoteNext = '';
    next.onclick = () => {
      const statusEl = root.querySelector('[data-exam-note-status]');
      try {
        const result = window.adcTra01Panel?.openStepById?.('dl01', next);
        if (result?.catch) {
          result.catch(error => {
            if (statusEl) statusEl.textContent = error.message || 'No se pudo abrir DL-01.';
          });
        }
      } catch (error) {
        if (statusEl) statusEl.textContent = error.message || 'No se pudo abrir DL-01.';
      }
    };

    toolbar.append(previewBtn, download, print, next);

    const status = el('p', undefined, 'mt2-muted');
    status.setAttribute('role', 'status');
    status.setAttribute('aria-live', 'polite');
    status.dataset.examNoteStatus = '';

    const missingAlert = el('div', undefined, 'mt2-exam-note-missing');
    missingAlert.setAttribute('role', 'alert');
    missingAlert.hidden = true;
    missingAlert.dataset.examNoteMissing = '';

    const viewport = el('div', undefined, 'adc-long-note-viewport');
    const paper = el('div', undefined, 'adc-long-note-paper');
    paper.dataset.examNotePaper = '';
    viewport.append(paper);

    const frame = document.createElement('iframe');
    frame.hidden = true;
    frame.title = 'Impresión de la nota de exámenes';
    frame.dataset.examNotePrintFrame = '';

    const hint = el('p', 'Los cambios en la nota se guardan sólo para esta gestión y no modifican tu Perfil Docente.', 'mt2-muted');

    main.append(title, header, toolbar, status, missingAlert, viewport, frame, hint);
    root.append(side, main);
    host.append(root);
    return root;
  }

  function focusMissingField(fieldPath) {
    const input = root?.querySelector(`[data-note-field="${fieldPath}"]`);
    if (!input) return;
    input.scrollIntoView({ behavior: 'smooth', block: 'center' });
    input.focus({ preventScroll: true });
    input.classList.add('is-missing-focus');
    setTimeout(() => input.classList.remove('is-missing-focus'), 2200);
  }

  function updateMissingBanner(missing) {
    currentMissing = missing;
    const alertBox = root?.querySelector('[data-exam-note-missing]');
    if (!alertBox) return;
    if (!missing.length) {
      alertBox.hidden = true;
      alertBox.replaceChildren();
      return;
    }
    alertBox.hidden = false;
    const strong = el('strong', `Faltan datos por cargar en la nota (${missing.length}): `);
    const names = document.createTextNode(`${missing.map(f => f.label).join(', ')}. Completalos sobre las líneas de la vista previa antes de descargar o imprimir.`);
    const goBtn = el('button', 'Completar primer campo faltante', 'mt2-secondary');
    goBtn.type = 'button';
    goBtn.onclick = () => focusMissingField(missing[0].path);
    alertBox.replaceChildren(el('p'), goBtn);
    alertBox.firstChild.append(strong, names);
  }

  async function confirmWithMissing(actionLabel, missing) {
    const msg = `Faltan datos por cargar en la nota:\n• ${missing.map(f => f.label).join('\n• ')}\n\n¿Querés ${actionLabel} igual o preferís completar los campos primero?`;
    if (window.adcDialogs?.confirm) {
      const acceptLabel = actionLabel === 'imprimir'
        ? 'Imprimir igual'
        : actionLabel === 'ver la vista previa'
          ? 'Ver vista previa igual'
          : 'Descargar igual';
      const ok = await window.adcDialogs.confirm(msg, {
        title: 'Faltan datos por cargar en la nota',
        acceptLabel,
        cancelLabel: 'Completar datos'
      });
      if (!ok) focusMissingField(missing[0].path);
      return ok;
    }
    focusMissingField(missing[0].path);
    return false;
  }

  function openPreviewModal(sourceCanvas, trigger) {
    let modal = document.getElementById('adcExamNotePreviewModal');
    if (!modal) {
      modal = document.createElement('dialog');
      modal.id = 'adcExamNotePreviewModal';
      modal.className = 'mt2-preview-modal';
      modal.setAttribute('aria-labelledby', 'adcExamNotePreviewTitle');
      modal.innerHTML = `
        <div class="mt2-preview-modal-head">
          <h2 id="adcExamNotePreviewTitle">Vista Previa · Nota de solicitud de licencia</h2>
          <button type="button" class="mt2-preview-modal-close" data-exam-preview-close aria-label="Cerrar vista previa">×</button>
        </div>
        <div class="mt2-preview-modal-media">
          <div class="mt2-preview-modal-stack" data-exam-preview-stack></div>
        </div>
        <div class="mt2-preview-modal-foot">
          <button type="button" class="mt2-open" data-exam-preview-close>Cerrar</button>
        </div>`;
      modal.addEventListener('click', event => {
        if (event.target.closest('[data-exam-preview-close]')) {
          modal.close();
          return;
        }
        if (event.target === modal) {
          const box = modal.getBoundingClientRect();
          if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) {
            modal.close();
          }
        }
      });
      modal.addEventListener('close', () => modal._returnFocus?.focus?.({ preventScroll: true }));
      document.body.append(modal);
    }
    modal._returnFocus = trigger;
    const stack = modal.querySelector('[data-exam-preview-stack]');
    stack.replaceChildren();
    const copy = document.createElement('canvas');
    copy.width = sourceCanvas.width;
    copy.height = sourceCanvas.height;
    copy.style.maxWidth = '100%';
    copy.style.height = 'auto';
    copy.getContext('2d').drawImage(sourceCanvas, 0, 0);
    copy.setAttribute('role', 'img');
    copy.setAttribute('aria-label', 'Vista previa de la nota lista para descargar o imprimir');
    stack.append(copy);
    if (!modal.open) modal.showModal();
    modal.querySelector('[data-exam-preview-close]')?.focus({ preventScroll: true });
  }

  function renderHeader(m) {
    const header = root?.querySelector('[data-exam-note-header]');
    if (!header) return;
    header.replaceChildren();
    const school = findSchool(m);
    const schoolName = school?.name || m?.institutionName || 'tu institución';
    const desde = m?.dl01?.desde || '';
    const presentacion = m?.dl01?.presentacion || '';
    const limitIso = addDays(desde, -2);
    const expired = Boolean(limitIso && limitIso < todayIso());

    header.append(el('h3', 'Cómo presentar esta licencia por exámenes'));

    const list = document.createElement('ol');
    const li1 = document.createElement('li');
    li1.append(
      document.createTextNode('Presentá esta nota '),
      el('strong', 'por triplicado'),
      document.createTextNode(` en ${schoolName} pidiendo la Licencia por Exámenes `),
      el('strong', 'al menos 48 horas antes'),
      document.createTextNode(
        desde
          ? ` del inicio (${fmtShort(desde)}). Fecha límite sugerida: ${dayLong(limitIso)}.`
          : ' del inicio del examen.'
      )
    );
    if (expired) {
      li1.append(document.createTextNode(' El plazo de 48 h está vencido o muy próximo: consultá con tu institución.'));
    }

    const li2 = document.createElement('li');
    const presText = presentacion ? dayLong(presentacion) : 'la fecha que indiques';
    li2.textContent = `Luego, en tu próxima obligación (${presText}), presentá los documentos que figuran en la columna lateral «Mi trámite paso a paso»: DL-01, OL-01, DJ-02 y la Constancia de examen firmada.`;

    list.append(li1, li2);
    header.append(
      list,
      el('p', 'Fechas orientativas: confirmá los plazos con tu institución. Preparar los documentos en ADC no equivale a presentarlos ni a obtener la licencia.', 'mt2-muted')
    );
  }

  async function generateNotePdf(managementOverride = null) {
    const m = managementOverride || window.adcTra01Panel?.getActiveManagement?.();
    if (!m) throw Error('No hay una gestión activa para preparar la nota.');
    const fields = noteFields(m);
    const { PDFDocument, StandardFonts, rgb } = window.PDFLib;
    const response = await fetch(TEMPLATE);
    if (!response.ok) throw Error('No se pudo cargar la plantilla de la nota.');
    const pdf = await PDFDocument.load(await response.arrayBuffer());
    const font = await pdf.embedFont(StandardFonts.TimesRoman);
    const page = pdf.getPage(0);

    // Sólo se cubre el texto impreso de artículo y «parcial» para reflejar la selección del docente.
    const artField = fields.find(item => item.path === 'articulo');
    if (artField) {
      page.drawRectangle({
        x: artField.x,
        y: H - artField.top - artField.height - 1,
        width: artField.width,
        height: artField.height + 2,
        color: rgb(1, 1, 1)
      });
    }
    const examTypeField = fields.find(item => item.path === 'examenTipo');
    const examTypeValue = String(examTypeField?.value || 'parcial');
    const parcialSlots = [
      { x: 278, top: 258.5, width: 39, height: 13 },
      { x: 120, top: 417.5, width: 49, height: 13.5 }
    ];
    for (const slot of parcialSlots) {
      page.drawRectangle({
        x: slot.x,
        y: H - slot.top - slot.height,
        width: slot.width,
        height: slot.height + 1,
        color: rgb(1, 1, 1)
      });
    }

    const overlayFields = fields.filter(item => item.path !== 'examenTipo');
    const layout = window.adcPdfOverlay.layout({
      template: {
        pages: [{ width: W, height: H }],
        typography: { fontSize: FONT_MAX_PT, minFontSize: FONT_MIN_PT },
        fields: Object.fromEntries(overlayFields.map(item => [item.path, item]))
      },
      fields: overlayFields,
      values: Object.fromEntries(overlayFields.map(item => [item.path, item.value])),
      marked: new Set(),
      presented: (_, value) => value,
      font
    });

    for (const cmd of layout.pages[0]) {
      if (cmd.kind === 'text') {
        page.drawText(cmd.text, { x: cmd.x, y: cmd.y, size: cmd.size, font, color: rgb(0, 0, 0) });
      }
    }

    // Renderiza «parcial», «final», texto libre o una línea de desestimación en ambos lugares de la nota.
    if (examTypeValue === '__LINE__') {
      for (const slot of parcialSlots) {
        const lineY = H - slot.top - 7;
        page.drawLine({
          start: { x: slot.x + 2, y: lineY },
          end: { x: slot.x + slot.width - 2, y: lineY },
          thickness: 0.9,
          color: rgb(0, 0, 0)
        });
      }
    } else if (examTypeValue.trim()) {
      for (const slot of parcialSlots) {
        let sz = 12;
        while (sz > 7.5 && font.widthOfTextAtSize(examTypeValue, sz) > slot.width - 2) sz -= 0.25;
        const tw = font.widthOfTextAtSize(examTypeValue, sz);
        const tx = slot.x + Math.max(1, (slot.width - tw) / 2);
        const ty = H - slot.top - sz * 0.82;
        page.drawText(examTypeValue, { x: tx, y: ty, size: sz, font, color: rgb(0, 0, 0) });
      }
    }

    const bytes = await pdf.save();
    const missing = fields.filter(item => REQUIRED_FIELDS.has(item.path) && !String(item.value || '').trim());
    return { bytes, fields, overlayFields, layout, missing, examTypeField, examTypeValue };
  }

  async function buildPdf(managementOverride = null) {
    const { bytes } = await generateNotePdf(managementOverride);
    return bytes;
  }

  function missingFields(managementOverride = null) {
    const m = managementOverride || window.adcTra01Panel?.getActiveManagement?.();
    if (!m) return [];
    return noteFields(m).filter(item => REQUIRED_FIELDS.has(item.path) && !String(item.value || '').trim());
  }

  async function renderNote(m) {
    const seq = ++renderSeq;
    const status = root.querySelector('[data-exam-note-status]');
    const previewBtn = root.querySelector('[data-exam-note-preview]');
    const download = root.querySelector('[data-exam-note-download]');
    const print = root.querySelector('[data-exam-note-print]');
    const paper = root.querySelector('[data-exam-note-paper]');
    const frame = root.querySelector('[data-exam-note-print-frame]');

    status.textContent = 'Preparando nota de solicitud con tus datos…';
    if (previewBtn) previewBtn.disabled = true;
    download.disabled = true;
    print.disabled = true;

    try {
      const { bytes, overlayFields, layout, missing, examTypeField, examTypeValue } = await generateNotePdf(m);
      const currentNote = () => seq === renderSeq && paper.isConnected && isOpen() && window.adcTra01Panel?.getActiveManagement?.()?.id === m.id;
      if (!currentNote()) return;

      if (blobUrl) URL.revokeObjectURL(blobUrl);
      blobUrl = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
      download.disabled = false;

      const ready = await window.adcDL01ShowPreview(frame, bytes, seq, print, status, { isCurrent: currentNote });
      if (!currentNote() || !ready) return;
      updateMissingBanner(missing);

      const originalPrintClick = print.onclick;
      print.onclick = async () => {
        if (currentMissing.length) {
          const proceed = await confirmWithMissing('imprimir', currentMissing);
          if (!proceed) return;
        }
        window.adcTra01Panel?.markFormActivity?.(STEP, 'Impresión solicitada');
        if (typeof originalPrintClick === 'function') originalPrintClick();
      };

      const source = frame.contentDocument.querySelector('canvas');
      const canvas = document.createElement('canvas');
      canvas.width = source.width;
      canvas.height = source.height;
      canvas.getContext('2d').drawImage(source, 0, 0);
      canvas.setAttribute('aria-label', 'Nota de solicitud de licencia por exámenes completada');
      paper.replaceChildren(canvas);

      if (previewBtn) {
        previewBtn.disabled = false;
        previewBtn.onclick = async () => {
          if (currentMissing.length) {
            const proceed = await confirmWithMissing('ver la vista previa', currentMissing);
            if (!proceed) return;
          }
          openPreviewModal(canvas, previewBtn);
        };
      }

      for (const laid of layout.fields) {
        const field = overlayFields.find(item => item.path === laid.field.path);
        if (!field) continue;
        const input = el('input');
        input.type = 'text';
        input.value = field.value;
        input.dataset.noteField = field.path;
        if (REQUIRED_FIELDS.has(field.path) && !String(field.value || '').trim()) {
          input.classList.add('is-missing-field');
        }
        input.setAttribute('aria-label', `${field.label} (en nota)`);
        const clampedSize = Math.max(FONT_MIN_PT, Math.min(FONT_MAX_PT, laid.size));
        Object.assign(input.style, {
          left: `${field.x / W * 100}%`,
          top: `${field.top / H * 100}%`,
          width: `${field.width / W * 100}%`,
          height: `${(field.height + 2) / H * 100}%`,
          fontSize: `${clampedSize / W * 100}cqw`,
          textAlign: field.textAlign
        });
        input.addEventListener('input', () => {
          const fitted = fitInputFontSize(input.value, field.width);
          input.style.fontSize = `${fitted / W * 100}cqw`;
        });
        const saveFieldValues = patch => {
          const active = window.adcTra01Panel?.getActiveManagement?.();
          if (!active || active.id !== m.id) return false;
          const prev = window.adcTra01Panel?.getDocumentValues?.(DOC) || {};
          const saved = window.adcTra01Panel?.updateDocumentValues?.(DOC, { ...prev, ...patch });
          if (!saved) {
            status.textContent = 'No se pudo guardar el cambio en este dispositivo.';
            return false;
          }
          window.adcTra01Panel?.markFormActivity?.(STEP, 'En preparación');
          return true;
        };
        if (field.path === 'carrera1') {
          input.addEventListener('input', () => {
            const { head, tail } = splitCareerOverflow(input.value);
            if (tail) {
              const c2 = paper.querySelector('[data-note-field="carrera2"]');
              input.value = head;
              if (c2) {
                const nextC2 = [tail, c2.value].filter(Boolean).join(' ');
                c2.value = nextC2;
                c2.focus({ preventScroll: true });
                c2.setSelectionRange?.(tail.length, tail.length);
                saveFieldValues({ carrera1: head, carrera2: nextC2 });
              }
            }
          });
        }
        if (field.path === 'carrera2') {
          input.addEventListener('keydown', event => {
            if (event.key === 'Backspace' && input.selectionStart === 0 && input.selectionEnd === 0 && !input.value) {
              const c1 = paper.querySelector('[data-note-field="carrera1"]');
              if (c1) {
                event.preventDefault();
                c1.focus({ preventScroll: true });
                const len = c1.value.length;
                c1.setSelectionRange?.(len, len);
              }
            }
          });
        }
        input.onchange = () => {
          if (field.path === 'carrera1') {
            const { head, tail } = splitCareerOverflow(input.value);
            const c2 = paper.querySelector('[data-note-field="carrera2"]');
            const nextC2 = tail ? [tail, c2?.value || ''].filter(Boolean).join(' ') : (c2?.value || '');
            if (saveFieldValues({ carrera1: head, carrera2: nextC2 })) {
              // Si el texto continúa en la línea siguiente, el docente sigue escribiendo:
              // se vuelve a dibujar recién cuando termine (change de esa caja), para no perder letras.
              if (!tail) renderNote(window.adcTra01Panel?.getActiveManagement?.() || m);
            }
            return;
          }
          if (saveFieldValues({ [field.path]: input.value })) {
            renderNote(window.adcTra01Panel?.getActiveManagement?.() || m);
          }
        };
        paper.append(input);
      }

      // Selector desplegable para «parcial» / «final» / completar texto / desestimar con línea.
      if (examTypeField) {
        const isPreset = ['parcial', 'final', '__LINE__'].includes(examTypeValue);
        if (!customExamMode && isPreset) {
          const sel = document.createElement('select');
          sel.dataset.noteField = 'examenTipo';
          sel.setAttribute('aria-label', examTypeField.label);
          sel.append(
            new Option('parcial', 'parcial'),
            new Option('final', 'final'),
            new Option('Completar…', '__CUSTOM__'),
            new Option('Desestimar (—)', '__LINE__')
          );
          sel.value = examTypeValue;
          Object.assign(sel.style, {
            left: `${examTypeField.x / W * 100}%`,
            top: `${examTypeField.top / H * 100}%`,
            width: `${examTypeField.width / W * 100}%`,
            height: `${(examTypeField.height + 2) / H * 100}%`,
            fontSize: `${10.5 / W * 100}cqw`
          });
          sel.onchange = () => {
            if (sel.value === '__CUSTOM__') {
              customExamMode = true;
              renderNote(window.adcTra01Panel?.getActiveManagement?.() || m);
              return;
            }
            const active = window.adcTra01Panel?.getActiveManagement?.();
            if (!active || active.id !== m.id) return;
            const prev = window.adcTra01Panel?.getDocumentValues?.(DOC) || {};
            if (window.adcTra01Panel?.updateDocumentValues?.(DOC, { ...prev, examenTipo: sel.value })) {
              window.adcTra01Panel?.markFormActivity?.(STEP, 'En preparación');
              renderNote(window.adcTra01Panel?.getActiveManagement?.() || active);
            }
          };
          paper.append(sel);
        } else {
          const customInput = el('input');
          customInput.type = 'text';
          customInput.value = isPreset ? '' : examTypeValue;
          customInput.placeholder = 'Tipo';
          customInput.dataset.noteField = 'examenTipo';
          customInput.setAttribute('aria-label', `${examTypeField.label} personalizado`);
          if (!String(customInput.value || '').trim()) customInput.classList.add('is-missing-field');
          Object.assign(customInput.style, {
            left: `${examTypeField.x / W * 100}%`,
            top: `${examTypeField.top / H * 100}%`,
            width: `${examTypeField.width / W * 100}%`,
            height: `${(examTypeField.height + 2) / H * 100}%`,
            fontSize: `${10.5 / W * 100}cqw`,
            textAlign: 'center'
          });
          customInput.onchange = () => {
            const valText = customInput.value.trim();
            if (!valText) customExamMode = false;
            const active = window.adcTra01Panel?.getActiveManagement?.();
            if (!active || active.id !== m.id) return;
            const prev = window.adcTra01Panel?.getDocumentValues?.(DOC) || {};
            if (window.adcTra01Panel?.updateDocumentValues?.(DOC, { ...prev, examenTipo: valText || 'parcial' })) {
              window.adcTra01Panel?.markFormActivity?.(STEP, 'En preparación');
              renderNote(window.adcTra01Panel?.getActiveManagement?.() || active);
            }
          };
          paper.append(customInput);
          if (customExamMode) requestAnimationFrame(() => customInput.focus({ preventScroll: true }));
        }
      }

      // Ícono «i» azul estilo DJ-01 al finalizar la caja de «correspondiente a».
      const c1Field = overlayFields.find(item => item.path === 'carrera1');
      if (c1Field) {
        const infoWrap = document.createElement('span');
        infoWrap.className = 'dj01-info-wrap mt2-exam-note-info';
        infoWrap.dataset.examNoteInfo = '';
        infoWrap.style.left = `${(c1Field.x + c1Field.width + 3) / W * 100}%`;
        infoWrap.style.top = `${(c1Field.top - 1) / H * 100}%`;
        const infoBtn = document.createElement('button');
        infoBtn.type = 'button';
        infoBtn.className = 'dj01-info-btn';
        infoBtn.dataset.examNoteInfoBtn = '';
        infoBtn.setAttribute('aria-label', 'Qué completar en correspondiente a');
        infoBtn.setAttribute('aria-describedby', 'adcExamNoteCareerInfoPop');
        infoBtn.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M12.5 2C6.98 2 2.5 6.26 2.5 11.5c0 2.02.67 3.89 1.81 5.42L2.8 21.1a.6.6 0 0 0 .74.76l4.46-1.35A10.3 10.3 0 0 0 12.5 21C18.02 21 22.5 16.74 22.5 11.5S18.02 2 12.5 2Z" fill="#1a6dff"/><circle cx="12.7" cy="7.4" r="1.35" fill="#fff"/><path d="M10.4 10.5h2.55c.35 0 .6.25.55.6l-.65 4.8c-.05.45.15.65.5.65.25 0 .55-.08.85-.22l.22 1.08c-.48.27-1.08.44-1.7.44-1.1 0-1.66-.64-1.52-1.7l.6-4.4h-.85c-.35 0-.6-.25-.6-.6 0-.36.25-.65.6-.65Z" fill="#fff"/></svg>';
        const pop = document.createElement('div');
        pop.id = 'adcExamNoteCareerInfoPop';
        pop.className = 'dj01-info-popover';
        pop.setAttribute('role', 'tooltip');
        pop.textContent = 'Escribir materia a rendir, carrera o curso y el nombre de la institución.';
        infoBtn.onclick = event => {
          event.preventDefault();
          event.stopPropagation();
          infoWrap.classList.toggle('is-open');
        };
        infoWrap.append(infoBtn, pop);
        paper.append(infoWrap);
      }

      if (layout.errors.length) {
        status.textContent = `Revisá el largo de: ${layout.errors.join(' ')}`;
      } else {
        status.textContent = 'Nota lista para revisar, descargar e imprimir por triplicado. Firmá en papel.';
      }
    } catch (error) {
      if (seq === renderSeq && paper.isConnected) {
        status.textContent = `No se pudo preparar la nota: ${error.message}`;
      }
    }
  }

  function close() {
    renderSeq++;
    delete document.body.dataset.adcExamNote;
    if (blobUrl) {
      URL.revokeObjectURL(blobUrl);
      blobUrl = '';
    }
    if (root) {
      root.hidden = true;
      root.querySelector('[data-exam-note-paper]')?.replaceChildren();
    }
  }

  function isOpen() {
    return Boolean(document.body.dataset.adcExamNote === 'true' && root && !root.hidden);
  }

  function open({ management = null } = {}) {
    const m = management || window.adcTra01Panel?.getActiveManagement?.();
    if (!m) throw Error('No hay una gestión activa para abrir la nota.');
    if (!ensureDom()) return false;
    if (document.body.dataset.adcMt2Dl01Ready) {
      document.querySelector('.adc-mt2-document-back:not([hidden])')?.click();
    }
    opening = true;
    try {
      if (window.tab?.('tramites2') === false) return false;
    } finally {
      opening = false;
    }
    root.hidden = false;
    document.body.dataset.adcExamNote = 'true';
    window.adcTra01Panel?.ensure?.({ container: root.querySelector('#examNoteTra01Mount'), titleId: 'adcTra01TitleExamNote' });
    renderHeader(m);
    renderNote(m);
    const title = root.querySelector('#adcExamNoteTitle');
    title?.focus({ preventScroll: true });
    root.style.scrollMarginTop = `${(document.querySelector('.adc-start-header')?.offsetHeight || 0) + 16}px`;
    root.scrollIntoView({ block: 'start' });
    return true;
  }

  document.addEventListener('DOMContentLoaded', () => {
    window.adcNavigation?.onNavigate?.(() => {
      if (!opening && isOpen()) close();
    });
    document.addEventListener('click', event => {
      root?.querySelectorAll('[data-exam-note-info].is-open').forEach(el => {
        if (!el.contains(event.target)) el.classList.remove('is-open');
      });
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape') {
        root?.querySelectorAll('[data-exam-note-info].is-open').forEach(el => el.classList.remove('is-open'));
      }
    });
  }, { once: true });
  window.addEventListener('adc:account-locked', close);

  window.adcExamNote = Object.freeze({ open, close, isOpen, buildPdf, missingFields });
})();
