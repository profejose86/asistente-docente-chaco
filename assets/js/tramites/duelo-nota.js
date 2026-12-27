// Nota Solicitud de Licencia de Duelo (Paso 01 del recorrido TRA-01 de Duelo).
// Reutiliza la grilla 11.59 cm / 0.5 cm / 24.26 cm de Enfermedad o Lesión Común y conserva
// las ediciones dentro de la gestión sin modificar el Perfil Docente.
(() => {
  'use strict';
  const DOC = 'notaDuelo';
  const STEP = 'nota-duelo';
  const W = 595.28;
  const H = 841.89;

  let root = null;
  let opening = false;
  let renderSeq = 0;

  const isIso = value => /^\d{4}-\d{2}-\d{2}$/.test(String(value || '')) && (typeof date !== 'function' || date(value));
  const fmtShort = iso => isIso(iso) ? iso.split('-').reverse().join('/') : '';
  const longDate = iso => {
    if (!isIso(iso)) return '';
    const [year, month, day] = iso.split('-');
    const mName = new Date(2000, Number(month) - 1, 1).toLocaleDateString('es-AR', { month: 'long' });
    return `${Number(day)} de ${mName} de ${year}`;
  };
  const formatDni = raw => {
    const digits = String(raw || '').replace(/\D+/g, '');
    return digits ? digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.') : '';
  };
  const daysWords = n => ({ 1: 'un', 2: 'dos', 8: 'ocho' })[Number(n)] || String(n);
  const el = (tag, text, cls) => {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (cls) node.className = cls;
    return node;
  };
  const val = id => document.getElementById(id)?.value?.trim() || '';
  const findSchool = m => {
    const id = String(m?.dl01?.institutionId || m?.institutionId || '');
    return (typeof inst !== 'undefined' && Array.isArray(inst) ? inst : []).find(item => String(item.id) === id) || null;
  };
  const findRelation = m => {
    const name = String(m?.dl01?.relation || '').trim();
    if (!name || typeof adcDueloRelations === 'undefined') return null;
    return adcDueloRelations.find(([relName]) => relName === name) || null;
  };
  function formatArticleLabel(raw) {
    const match = String(raw || '').trim().match(/^(\d+)-([a-zA-Z]+)$/);
    return match ? `Art. ${match[1]} inc. ${match[2].toLowerCase()})` : (raw ? `Art. ${raw}` : '');
  }
  function defaultArticleForRevista(revista) {
    return ({ Titular: '320-F', Interino: '334-E', Suplente: '343-E' })[revista] || '';
  }

  function buildSuggestedNoteText(m) {
    const school = findSchool(m);
    const schoolName = school?.name || m?.institutionName || '[Establecimiento]';
    const higher = /superior|terciari/i.test(school?.level || '');
    const authority = higher ? 'Al/A la Sr./Sra. Rector/a de' : 'Al/A la Sr./Sra. Director/a de';
    const locality = school?.localidad || school?.locality || val('perfilLocalidad') || '[Localidad]';
    const presIso = m?.dl01?.presentacion || m?.dl01?.desde || '';
    const dateLine = `${locality}, ${longDate(presIso) || '[Fecha]'}`;

    const fullName = val('nombre') || [val('perfilApellidos'), val('perfilNombres')].filter(Boolean).join(', ') || '[Apellido y Nombres]';
    const dni = formatDni(val('dni')) || '[DNI]';
    const relationTuple = findRelation(m);
    const relationName = relationTuple ? relationTuple[0].toLowerCase() : (String(m?.dl01?.relation || '').trim().toLowerCase() || '[parentesco]');
    const groupDays = relationTuple ? [0, 8, 2, 1][relationTuple[1]] : (Number(m?.dl01?.dias) || 0);

    const schoolId = String(m?.dl01?.institutionId || m?.institutionId || '');
    const posts = Object.values(m?.posts || {}).filter(p => p?.included !== false && (!schoolId || String(p.schoolId) === schoolId));
    const entries = Array.isArray(school?.entries) ? school.entries : [];
    const includedEntries = entries.filter((entry, idx) => {
      const uid = entry.djUid || String(idx);
      const post = m?.posts?.[`${school?.id}:${uid}`];
      return post ? post.included !== false : true;
    });
    const revistas = [...new Set(
      (includedEntries.length ? includedEntries.map(e => e.revista) : posts.map(p => p.revista))
        .map(v => String(v || '').trim())
        .filter(v => ['Titular', 'Interino', 'Suplente'].includes(v))
    )];

    const articles = [...new Set(revistas.map(rev => {
      const codePair = relationTuple && typeof adcDueloCode === 'function' ? adcDueloCode(rev, relationTuple) : ['', ''];
      return formatArticleLabel(codePair[1] || defaultArticleForRevista(rev));
    }).filter(Boolean))];
    const articlePhrase = articles.length > 1
      ? `los ${articles.slice(0, -1).join(', ')} y ${articles[articles.length - 1]}`
      : (articles[0] ? `el ${articles[0]}` : 'los Arts. 320 inc. f), 334 inc. e) y 343 inc. e)');

    const roleDescriptions = revistas.map(rev => {
      const matching = includedEntries.filter(e => String(e.revista || '').trim() === rev);
      if (!matching.length) return `docente ${rev}`;
      const labels = matching.map((e, i) => e.type === 'cargo'
        ? (String(e.cargoName || '').trim() || `Cargo ${i + 1}`)
        : ([String(e.subject || '').trim() || `Asignatura ${i + 1}`, window.adcAcademic?.course?.(e) || ''].filter(Boolean).join(' '))).filter(Boolean);
      return `${rev} (${labels.join('; ')})`;
    });
    const joinSpanish = items => {
      if (items.length <= 1) return items[0] || '';
      const last = items[items.length - 1];
      const conj = /^i/i.test(last.trim()) ? ' e ' : ' y ';
      return `${items.slice(0, -1).join(', ')}${conj}${last}`;
    };
    const roleClause = roleDescriptions.length
      ? `quien se desempeña como ${joinSpanish(roleDescriptions)} en este establecimiento`
      : 'docente de este establecimiento';

    const unitLabel = revistas.length && revistas.every(r => r === 'Suplente')
      ? (groupDays === 1 ? 'día hábil' : 'días hábiles')
      : revistas.includes('Suplente')
        ? (groupDays === 1 ? 'día laborable / hábil' : 'días laborables / hábiles')
        : (groupDays === 1 ? 'día laborable' : 'días laborables');

    const desde = fmtShort(m?.dl01?.desde) || '[dd/mm/aaaa]';
    const hasta = fmtShort(m?.dl01?.hasta) || '[dd/mm/aaaa]';
    const durationPhrase = groupDays > 0
      ? `por el término de ${groupDays} (${daysWords(groupDays)}) ${unitLabel}, `
      : '';

    return buildSuggestedParagraphsFromParts({
      dateLine,
      authority,
      schoolName,
      fullName,
      dni,
      roleClause,
      relationName,
      articlePhrase,
      durationPhrase,
      desde,
      hasta
    }).map(p => p.text).join('\n');
  }

  function buildSuggestedParagraphsFromParts({
    dateLine,
    authority,
    schoolName,
    fullName,
    dni,
    roleClause,
    relationName,
    articlePhrase,
    durationPhrase,
    desde,
    hasta
  }) {
    return [
      { text: dateLine, align: 'right' },
      { text: '', align: 'left' },
      { text: authority, align: 'left' },
      { text: schoolName, align: 'left' },
      { text: 'S / D', align: 'left' },
      { text: '', align: 'justify' },
      { text: 'Ref.: Solicitud de permiso por duelo (Ley N.º 647-E).', align: 'justify' },
      { text: '', align: 'justify' },
      {
        text: `Tengo el agrado de dirigirme a usted, ${fullName}, DNI N.º ${dni}, ${roleClause}, a fin de solicitar permiso especial con goce íntegro de haberes por fallecimiento de familiar (${relationName}), encuadrado en ${articlePhrase} de la Ley N.º 647-E — Estatuto del Docente de la Provincia del Chaco, ${durationPhrase}a usufructuar desde el ${desde} hasta el ${hasta} inclusive.`,
        align: 'justify'
      },
      { text: '', align: 'justify' },
      {
        text: 'A tal efecto, acompaño Formulario DL-01, Declaración Jurada de Licencias Anteriores (Formulario DJ-02) y copia del Certificado de Defunción correspondiente.',
        align: 'justify'
      },
      { text: '', align: 'justify' },
      { text: 'Sin otro particular, saludo a usted muy atentamente.', align: 'justify' },
      { text: '', align: 'right' },
      { text: '', align: 'right' },
      { text: 'Firma: __________________________', align: 'right' },
      { text: fullName, align: 'right' },
      { text: `DNI N.º: ${dni}`, align: 'right' }
    ];
  }

  function inferFormalParagraphAligns(lines) {
    const firstNonEmpty = lines.findIndex(line => line.trim().length > 0);
    const firmaIdx = lines.findIndex(line => /^Firma\s*:/i.test(line.trim()));
    const sdIdx = lines.findIndex((line, idx) => idx > firstNonEmpty && /^S\s*\/\s*D\.?$/i.test(line.trim()));
    const refIdx = lines.findIndex((line, idx) => idx > firstNonEmpty && /^Ref\.:/i.test(line.trim()));
    const recipientEnd = sdIdx >= 0 ? sdIdx : (refIdx > firstNonEmpty + 1 ? refIdx - 1 : firstNonEmpty + 4);

    return lines.map((_, idx) => {
      if (idx === firstNonEmpty) return 'right';
      if (firmaIdx >= 0 && idx >= firmaIdx) return 'right';
      if (firstNonEmpty >= 0 && idx > firstNonEmpty && idx <= recipientEnd) return 'left';
      return 'justify';
    });
  }

  const VALID_ALIGNS = new Set(['left', 'justify', 'right']);
  const normalizeAlign = (value, fallback = 'left') => VALID_ALIGNS.has(value) ? value : fallback;

  const ALIGN_ICONS = Object.freeze({
    left: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M3 6h18M3 10h12M3 14h18M3 18h10"/></svg>',
    justify: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M3 6h18M3 10h18M3 14h18M3 18h18"/></svg>',
    right: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M3 6h18M9 10h12M3 14h18M11 18h10"/></svg>'
  });

  function currentNoteParagraphs(m) {
    const saved = m?.documents?.[DOC]?.values;
    const hasSavedText = Boolean(saved && Object.hasOwn(saved, 'texto') && String(saved.texto || '').trim());
    const rawText = hasSavedText ? String(saved.texto) : buildSuggestedNoteText(m);
    let lines = rawText.replace(/\r\n?/g, '\n').split('\n');
    const isV2 = saved?.alignmentVersion === 2;
    if (!isV2) {
      const firmaIdx = lines.findIndex(line => /^Firma\s*:/i.test(line.trim()));
      if (firmaIdx >= 0) {
        lines = lines.map((line, idx) =>
          idx > firmaIdx ? line.replace(/^\s*Aclaraci[oó]n\s*:\s*/i, '') : line
        );
      }
    }
    const inferred = inferFormalParagraphAligns(lines);
    const savedAligns = isV2 && Array.isArray(saved?.aligns) ? saved.aligns : null;
    return lines.map((text, idx) => ({
      text,
      align: savedAligns ? normalizeAlign(savedAligns[idx], inferred[idx] || 'justify') : inferred[idx]
    }));
  }

  function currentNoteText(m) {
    return currentNoteParagraphs(m).map(p => p.text).join('\n');
  }

  function safePdfText(str, activeFont) {
    const cleaned = String(str || '').replace(/\t/g, '  ').replace(/\u00A0/g, ' ');
    if (!cleaned) return '';
    try {
      activeFont.widthOfTextAtSize(cleaned, 12);
      return cleaned;
    } catch (_) {
      let out = '';
      for (const ch of cleaned) {
        try {
          activeFont.widthOfTextAtSize(ch, 12);
          out += ch;
        } catch (__) {}
      }
      return out;
    }
  }

  function splitOversizedWord(word, activeFont, fontSize, maxWidth) {
    if (activeFont.widthOfTextAtSize(word, fontSize) <= maxWidth) return [word];
    const parts = [];
    let current = '';
    for (const ch of word) {
      const next = current + ch;
      if (current && activeFont.widthOfTextAtSize(next, fontSize) > maxWidth) {
        parts.push(current);
        current = ch;
      } else {
        current = next;
      }
    }
    if (current) parts.push(current);
    return parts;
  }

  function layoutNoteParagraphs(paragraphs, font, bold, fontSize, maxWidth) {
    const lineHeight = fontSize * 1.5;
    const emptyGap = fontSize * 1.5;
    const items = [];
    let totalHeight = 0;

    for (const para of paragraphs) {
      const align = normalizeAlign(para?.align);
      const raw = String(para?.text || '');
      const isRef = /^Ref\.:/i.test(raw.trim());
      const activeFont = isRef ? bold : font;
      const cleaned = safePdfText(raw, activeFont).trim();
      if (!cleaned) {
        items.push({ kind: 'blank', height: emptyGap });
        totalHeight += emptyGap;
        continue;
      }
      const tokens = [];
      for (const rawWord of cleaned.split(/\s+/).filter(Boolean)) {
        tokens.push(...splitOversizedWord(rawWord, activeFont, fontSize, maxWidth));
      }
      const lines = [];
      let currentWords = [];
      for (const word of tokens) {
        const candidate = currentWords.length ? `${currentWords.join(' ')} ${word}` : word;
        if (currentWords.length && activeFont.widthOfTextAtSize(candidate, fontSize) > maxWidth) {
          lines.push(currentWords);
          currentWords = [word];
        } else {
          currentWords.push(word);
        }
      }
      if (currentWords.length) lines.push(currentWords);
      lines.forEach((words, idx) => {
        items.push({
          kind: 'line',
          words,
          align,
          isLast: idx === lines.length - 1,
          font: activeFont,
          height: lineHeight
        });
        totalHeight += lineHeight;
      });
    }
    return { items, totalHeight };
  }

  async function buildPdf(managementOverride = null) {
    const m = managementOverride || window.adcTra01Panel?.getActiveManagement?.();
    if (!m) throw Error('No hay una gestión activa para preparar la nota de duelo.');
    const paragraphs = currentNoteParagraphs(m);
    if (!paragraphs.some(p => p.text.trim())) {
      throw Error('Completá el texto de la Nota Solicitud de Licencia de Duelo.');
    }
    if (!window.PDFLib) throw Error('El generador PDF no está disponible.');

    const { PDFDocument, StandardFonts, rgb } = window.PDFLib;
    const pdf = await PDFDocument.create();
    const font = await pdf.embedFont(StandardFonts.TimesRoman);
    const bold = await pdf.embedFont(StandardFonts.TimesRomanBold);

    const marginX = 62;
    const marginTop = 68;
    const marginBottom = 68;
    const maxWidth = W - marginX * 2;
    const availHeight = H - marginTop - marginBottom;
    const ink = rgb(0.06, 0.06, 0.06);

    let chosenSize = 9.5;
    let chosenLayout = null;
    for (let sz = 12; sz >= 9.5; sz -= 0.5) {
      const candidate = layoutNoteParagraphs(paragraphs, font, bold, sz, maxWidth);
      chosenSize = sz;
      chosenLayout = candidate;
      if (candidate.totalHeight <= availHeight) break;
    }

    let page = pdf.addPage([W, H]);
    let cursorTop = marginTop;

    for (const item of chosenLayout.items) {
      if (item.kind === 'blank') {
        if (cursorTop > marginTop) cursorTop += item.height;
        continue;
      }
      if (cursorTop + chosenSize > H - marginBottom) {
        page = pdf.addPage([W, H]);
        cursorTop = marginTop;
      }
      const baselineY = H - cursorTop - chosenSize;
      if (item.align === 'right') {
        const lineStr = item.words.join(' ');
        const lineW = item.font.widthOfTextAtSize(lineStr, chosenSize);
        page.drawText(lineStr, {
          x: marginX + Math.max(0, maxWidth - lineW),
          y: baselineY,
          size: chosenSize,
          font: item.font,
          color: ink
        });
      } else if (item.align === 'justify' && !item.isLast && item.words.length > 1) {
        const widths = item.words.map(w => item.font.widthOfTextAtSize(w, chosenSize));
        const wordsTotal = widths.reduce((sum, w) => sum + w, 0);
        const gap = (maxWidth - wordsTotal) / (item.words.length - 1);
        if (gap <= chosenSize * 2.8) {
          let x = marginX;
          item.words.forEach((word, i) => {
            page.drawText(word, { x, y: baselineY, size: chosenSize, font: item.font, color: ink });
            x += widths[i] + gap;
          });
        } else {
          page.drawText(item.words.join(' '), { x: marginX, y: baselineY, size: chosenSize, font: item.font, color: ink });
        }
      } else {
        page.drawText(item.words.join(' '), {
          x: marginX,
          y: baselineY,
          size: chosenSize,
          font: item.font,
          color: ink
        });
      }
      cursorTop += item.height;
    }
    return pdf.save();
  }

  function renderParagraphsToRich(richEl, textareaEl, paragraphs) {
    if (!richEl) return;
    const list = Array.isArray(paragraphs) && paragraphs.length ? paragraphs : [{ text: '', align: 'left' }];
    const frag = document.createDocumentFragment();
    for (const item of list) {
      const p = document.createElement('p');
      p.dataset.align = normalizeAlign(item?.align);
      const text = String(item?.text || '');
      if (text) p.textContent = text;
      else p.append(document.createElement('br'));
      frag.append(p);
    }
    richEl.replaceChildren(frag);
    if (textareaEl) {
      textareaEl.value = list.map(item => String(item?.text || '')).join('\n');
      textareaEl._syncedFromRich = true;
    }
  }

  function readParagraphsFromRich(richEl) {
    if (!richEl) return [];
    const result = [];
    const children = Array.from(richEl.childNodes);
    if (!children.length) return [{ text: '', align: 'left' }];
    for (const node of children) {
      if (node.nodeType === Node.TEXT_NODE) {
        const valText = node.nodeValue.replace(/\r\n?/g, '\n');
        if (valText) {
          for (const line of valText.split('\n')) result.push({ text: line, align: 'left' });
        }
        continue;
      }
      if (node.nodeType !== Node.ELEMENT_NODE) continue;
      if (node.tagName === 'BR') {
        result.push({ text: '', align: 'left' });
        continue;
      }
      const align = normalizeAlign(node.dataset?.align || node.style?.textAlign);
      const rawText = (node.innerText ?? node.textContent ?? '').replace(/\r\n?/g, '\n').replace(/\n$/, '');
      if (!rawText && !node.textContent) {
        result.push({ text: '', align });
      } else {
        const subLines = rawText.split('\n');
        for (const sub of subLines) result.push({ text: sub, align });
      }
    }
    return result.length ? result : [{ text: '', align: 'left' }];
  }

  function ensureRichParagraphBlocks(richEl) {
    if (!richEl) return;
    if (!richEl.firstChild) {
      const p = document.createElement('p');
      p.dataset.align = 'left';
      p.append(document.createElement('br'));
      richEl.append(p);
      return;
    }
    for (const child of Array.from(richEl.children)) {
      if (child.tagName === 'DIV') {
        const p = document.createElement('p');
        p.dataset.align = normalizeAlign(child.dataset?.align || child.style?.textAlign);
        while (child.firstChild) p.append(child.firstChild);
        if (!p.firstChild) p.append(document.createElement('br'));
        child.replaceWith(p);
      } else if (child.tagName === 'P' && !VALID_ALIGNS.has(child.dataset.align)) {
        child.dataset.align = normalizeAlign(child.style?.textAlign);
      }
    }
  }

  function isAtStartOfBlock(container, offset, block) {
    if (offset !== 0) return false;
    let node = container;
    while (node && node !== block) {
      if (node.previousSibling) return false;
      node = node.parentNode;
    }
    return node === block;
  }

  function closestParagraphInRich(node, richEl) {
    let cur = node?.nodeType === Node.TEXT_NODE ? node.parentElement : node;
    while (cur && cur !== richEl) {
      if (cur.parentElement === richEl && (cur.tagName === 'P' || cur.tagName === 'DIV')) return cur;
      cur = cur.parentElement;
    }
    return null;
  }

  function getSelectedParagraphElements(richEl) {
    if (!richEl) return [];
    const sel = window.getSelection?.();
    if (!sel || !sel.rangeCount) return [];
    const range = sel.getRangeAt(0);
    if (!richEl.contains(range.commonAncestorContainer) && range.commonAncestorContainer !== richEl) {
      return [];
    }
    ensureRichParagraphBlocks(richEl);
    const blocks = Array.from(richEl.children).filter(n => n.tagName === 'P');
    if (!blocks.length) return [];
    if (range.collapsed) {
      const single = closestParagraphInRich(range.startContainer, richEl);
      return single ? [single] : [blocks[0]];
    }
    const startBlock = closestParagraphInRich(range.startContainer, richEl);
    const endBlock = closestParagraphInRich(range.endContainer, richEl);
    const touched = blocks.filter(block => {
      try {
        return range.intersectsNode(block);
      } catch (_) {
        return false;
      }
    });
    if (touched.length > 1 && endBlock && startBlock && endBlock !== startBlock) {
      if (isAtStartOfBlock(range.endContainer, range.endOffset, endBlock)) {
        return touched.filter(b => b !== endBlock);
      }
    }
    return touched.length ? touched : (startBlock ? [startBlock] : []);
  }

  function ensureDom() {
    if (root && root.isConnected) return root;
    const host = document.getElementById('adcTramites2');
    if (!host) return null;

    root = el('div', undefined, 'mt2-duelo-note-region');
    root.id = 'adcMT2DueloNote';
    root.hidden = true;

    const side = el('div', undefined, 'mt2-duelo-note-side');
    side.id = 'dueloNoteTra01Mount';

    const main = el('section', undefined, 'mt2-duelo-note-main adc-mt2-viewer-host');
    main.setAttribute('aria-labelledby', 'adcDueloNoteTitle');

    const title = el('h2', 'Nota Solicitud de Licencia de Duelo');
    title.id = 'adcDueloNoteTitle';
    title.tabIndex = -1;

    // Tarjeta replegable para editar el texto de la nota con alineación independiente por párrafo
    const editorCard = el('section', undefined, 'adc-obligation mt2-duelo-note-editor');
    editorCard.dataset.dueloNoteEditor = '';
    editorCard.dataset.adcObligationCollapsed = 'true';
    const toggle = el('button', undefined, 'adc-obligation-toggle');
    toggle.type = 'button';
    toggle.setAttribute('aria-expanded', 'false');
    const toggleH3 = el('h3');
    toggleH3.append(
      el('span', '¿Querés ajustar algún dato del texto de la nota?'),
      el('span', ' — Datos precargados desde tu perfil y gestión', 'adc-obligation-summary')
    );
    const caret = el('span', '⌄', 'adc-obligation-caret');
    caret.setAttribute('aria-hidden', 'true');
    toggle.append(toggleH3, caret);

    const editorBody = el('div', undefined, 'adc-obligation-body');
    editorBody.hidden = true;

    const fieldWrap = el('div', undefined, 'mt2-duelo-note-field-wrap');
    const toolbarRow = el('div', undefined, 'mt2-duelo-note-toolbar-row');
    const lblText = el('span', 'Texto editable de la Nota Solicitud de Licencia de Duelo', 'mt2-duelo-note-label');
    lblText.id = 'adcDueloNoteEditorLabel';

    const alignGroup = el('div', undefined, 'mt2-duelo-note-align-group');
    alignGroup.setAttribute('role', 'group');
    alignGroup.setAttribute('aria-label', 'Alineación del párrafo seleccionado');

    const alignMeta = [
      ['left', 'Alinear a la izquierda'],
      ['justify', 'Justificar'],
      ['right', 'Alinear a la derecha']
    ];
    const alignButtons = new Map();
    for (const [mode, label] of alignMeta) {
      const btn = el('button', undefined, 'mt2-duelo-align-btn');
      btn.type = 'button';
      btn.dataset.dueloAlign = mode;
      btn.title = label;
      btn.setAttribute('aria-label', label);
      btn.setAttribute('aria-pressed', mode === 'left' ? 'true' : 'false');
      btn.innerHTML = ALIGN_ICONS[mode];
      alignButtons.set(mode, btn);
      alignGroup.append(btn);
    }
    toolbarRow.append(lblText, alignGroup);

    const richEditor = el('div', undefined, 'mt2-duelo-note-rich');
    richEditor.contentEditable = 'true';
    richEditor.spellcheck = false;
    richEditor.setAttribute('role', 'textbox');
    richEditor.setAttribute('aria-multiline', 'true');
    richEditor.setAttribute('aria-labelledby', 'adcDueloNoteEditorLabel');
    richEditor.dataset.dueloNoteRich = '';

    const textarea = el('textarea');
    textarea.rows = 12;
    textarea.maxLength = 12000;
    textarea.spellcheck = false;
    textarea.hidden = true;
    textarea.setAttribute('aria-hidden', 'true');
    textarea.dataset.dueloNoteTextarea = '';

    fieldWrap.append(toolbarRow, richEditor, textarea);

    let lastTargetBlocks = [];
    const syncToolbarPressed = (blocks = null) => {
      const activeBlocks = blocks && blocks.length ? blocks : getSelectedParagraphElements(richEditor);
      if (activeBlocks.length) lastTargetBlocks = activeBlocks;
      const effective = activeBlocks.length ? activeBlocks : lastTargetBlocks;
      const aligns = new Set(effective.filter(b => b.isConnected).map(b => normalizeAlign(b.dataset.align)));
      const activeAlign = aligns.size === 1 ? [...aligns][0] : null;
      for (const [mode, btn] of alignButtons.entries()) {
        btn.setAttribute('aria-pressed', String(mode === activeAlign));
      }
    };

    const syncHiddenTextarea = () => {
      const paras = readParagraphsFromRich(richEditor);
      textarea._syncedFromRich = true;
      textarea.value = paras.map(p => p.text).join('\n');
    };

    richEditor.addEventListener('focus', () => {
      try { document.execCommand?.('defaultParagraphSeparator', false, 'p'); } catch (_) {}
      syncToolbarPressed();
    });
    richEditor.addEventListener('input', () => {
      ensureRichParagraphBlocks(richEditor);
      syncHiddenTextarea();
      syncToolbarPressed();
    });
    richEditor.addEventListener('keyup', () => syncToolbarPressed());
    richEditor.addEventListener('mouseup', () => syncToolbarPressed());
    richEditor.addEventListener('paste', event => {
      event.preventDefault();
      const plain = (event.clipboardData?.getData('text/plain') || '').replace(/\r\n?/g, '\n');
      if (!plain) return;
      try {
        document.execCommand('insertText', false, plain);
      } catch (_) {
        const sel = window.getSelection?.();
        if (sel?.rangeCount) {
          const r = sel.getRangeAt(0);
          r.deleteContents();
          r.insertNode(document.createTextNode(plain));
          r.collapse(false);
        }
      }
      ensureRichParagraphBlocks(richEditor);
      syncHiddenTextarea();
      syncToolbarPressed();
    });

    // Sincronizar si código externo o pruebas escriben en el textarea oculto
    textarea.addEventListener('input', () => {
      if (textarea._syncedFromRich) {
        textarea._syncedFromRich = false;
        return;
      }
      const existingAligns = readParagraphsFromRich(richEditor).map(p => p.align);
      const lines = String(textarea.value || '').replace(/\r\n?/g, '\n').split('\n');
      renderParagraphsToRich(
        richEditor,
        null,
        lines.map((text, idx) => ({ text, align: normalizeAlign(existingAligns[idx]) }))
      );
    });

    for (const [mode, btn] of alignButtons.entries()) {
      btn.addEventListener('mousedown', event => {
        // Conservar la selección activa dentro del editor al presionar el botón
        event.preventDefault();
      });
      btn.addEventListener('click', async () => {
        let targets = getSelectedParagraphElements(richEditor);
        if (!targets.length) {
          targets = lastTargetBlocks.filter(b => b.isConnected && richEditor.contains(b));
        }
        if (!targets.length) {
          ensureRichParagraphBlocks(richEditor);
          const all = Array.from(richEditor.children).filter(n => n.tagName === 'P');
          if (all.length) targets = [all[0]];
        }
        if (!targets.length) return;
        for (const p of targets) {
          p.dataset.align = mode;
        }
        lastTargetBlocks = targets;
        syncHiddenTextarea();
        syncToolbarPressed(targets);
        await saveCurrentText(true);
      });
    }

    document.addEventListener('selectionchange', () => {
      if (!isOpen() || editorBody.hidden) return;
      const sel = window.getSelection?.();
      if (sel?.rangeCount && richEditor.contains(sel.getRangeAt(0).commonAncestorContainer)) {
        syncToolbarPressed();
      }
    });

    const actions = el('div', undefined, 'adc-obligation-actions');
    const applyBtn = el('button', 'Aplicar a la nota', 'adc-obligation-primary');
    applyBtn.type = 'button';
    const resetBtn = el('button', 'Restaurar texto sugerido', 'adc-obligation-secondary');
    resetBtn.type = 'button';
    actions.append(applyBtn, resetBtn);
    const editStatus = el('p');
    editStatus.setAttribute('role', 'status');
    editStatus.dataset.dueloNoteEditStatus = '';
    editorBody.append(fieldWrap, actions, editStatus);
    editorCard.append(toggle, editorBody);

    const setCollapsed = collapsed => {
      editorBody.hidden = collapsed;
      editorCard.dataset.adcObligationCollapsed = collapsed ? 'true' : 'false';
      toggle.setAttribute('aria-expanded', String(!collapsed));
    };
    toggle.onclick = () => setCollapsed(!editorBody.hidden);

    const nextRow = el('div', undefined, 'mt2-dl01-next-row');
    nextRow.innerHTML = '<button type="button" class="mt2-dl01-next-btn" data-duelo-note-next><span>Continuar al Siguiente Paso</span><span aria-hidden="true">›</span></button>';

    const status = el('p', undefined, 'mt2-muted mt2-duelo-note-status');
    status.setAttribute('role', 'status');
    status.setAttribute('aria-live', 'polite');
    status.dataset.dueloNoteStatus = '';

    const viewerCard = el('section', undefined, 'adc-long-viewer-card mt2-duelo-note-card');
    const viewport = el('div', undefined, 'adc-long-note-viewport');
    const paper = el('div', undefined, 'adc-long-note-paper');
    paper.dataset.dueloNotePaper = '';
    viewport.append(paper);
    const frame = document.createElement('iframe');
    frame.hidden = true;
    frame.title = 'Vista de impresión de Nota de Duelo';
    frame.dataset.dueloNoteFrame = '';
    viewerCard.append(status, viewport, frame);

    main.append(title, editorCard, nextRow, viewerCard);
    root.append(side, main);
    host.append(root);

    applyBtn.onclick = async () => {
      if (await saveCurrentText(true)) setCollapsed(true);
    };
    resetBtn.onclick = async () => {
      const m = window.adcTra01Panel?.getActiveManagement?.();
      if (!m) return;
      const suggestedLines = buildSuggestedNoteText(m).split('\n');
      const suggestedAligns = inferFormalParagraphAligns(suggestedLines);
      renderParagraphsToRich(
        richEditor,
        textarea,
        suggestedLines.map((text, idx) => ({ text, align: suggestedAligns[idx] }))
      );
      lastTargetBlocks = [];
      syncToolbarPressed();
      await saveCurrentText(true);
    };
    nextRow.querySelector('[data-duelo-note-next]').onclick = async event => {
      const btn = event.currentTarget;
      btn.disabled = true;
      try {
        if (await savePending() === false) return;
        await window.adcTra01Panel?.openStepById?.('dl01', btn);
      } finally {
        btn.disabled = false;
      }
    };

    return root;
  }

  function readCurrentEditorModel() {
    const richEl = root?.querySelector('[data-duelo-note-rich]');
    const textareaEl = root?.querySelector('[data-duelo-note-textarea]');
    if (richEl) {
      const richParagraphs = readParagraphsFromRich(richEl);
      const richText = richParagraphs.map(p => p.text).join('\n');
      if (textareaEl && !textareaEl._syncedFromRich && textareaEl.value && textareaEl.value !== richText) {
        const lines = textareaEl.value.replace(/\r\n?/g, '\n').split('\n');
        const aligns = lines.map((_, i) => normalizeAlign(richParagraphs[i]?.align));
        renderParagraphsToRich(richEl, textareaEl, lines.map((text, i) => ({ text, align: aligns[i] })));
        return { texto: lines.join('\n'), aligns };
      }
      if (textareaEl) {
        textareaEl._syncedFromRich = true;
        textareaEl.value = richText;
      }
      return {
        texto: richText,
        aligns: richParagraphs.map(p => normalizeAlign(p.align))
      };
    }
    const fallbackText = String(textareaEl?.value || '');
    const lines = fallbackText.replace(/\r\n?/g, '\n').split('\n');
    return { texto: lines.join('\n'), aligns: lines.map(() => 'left') };
  }

  async function saveCurrentText(rerender = false) {
    if (!root) return true;
    const m = window.adcTra01Panel?.getActiveManagement?.();
    if (!m) return true;
    const richEl = root.querySelector('[data-duelo-note-rich]');
    const editStatus = root.querySelector('[data-duelo-note-edit-status]');
    const { texto, aligns } = readCurrentEditorModel();
    if (!texto.trim()) {
      if (editStatus) editStatus.textContent = 'El texto de la nota no puede quedar vacío.';
      richEl?.focus();
      return false;
    }
    if (texto.length > 12000) {
      if (editStatus) editStatus.textContent = 'El texto supera el límite de 12.000 caracteres.';
      richEl?.focus();
      return false;
    }
    const prevDoc = window.adcTra01Panel?.getDocumentValues?.(DOC) || {};
    const prevAligns = Array.isArray(prevDoc.aligns) ? prevDoc.aligns : [];
    const sameAligns = prevDoc.alignmentVersion === 2 && prevAligns.length === aligns.length && prevAligns.every((a, i) => a === aligns[i]);
    if (prevDoc.texto !== texto || !sameAligns) {
      if (!window.adcTra01Panel?.updateDocumentValues?.(DOC, { texto, aligns, alignmentVersion: 2 })) {
        if (editStatus) editStatus.textContent = 'No se pudo guardar el texto en este dispositivo.';
        return false;
      }
      window.adcTra01Panel?.markFormActivity?.(STEP, 'En preparación');
      if (editStatus) editStatus.textContent = 'Cambios aplicados a la nota de esta gestión.';
    }
    if (rerender) await renderPreview(window.adcTra01Panel?.getActiveManagement?.() || m);
    return true;
  }

  async function savePending() {
    if (!isOpen()) return true;
    const m = window.adcTra01Panel?.getActiveManagement?.();
    if (!m) return true;
    const { texto, aligns } = readCurrentEditorModel();
    const savedParas = currentNoteParagraphs(m);
    const savedText = savedParas.map(p => p.text).join('\n');
    const sameAligns = savedParas.length === aligns.length && savedParas.every((p, i) => p.align === aligns[i]);
    if (texto.trim() === savedText.trim() && sameAligns) return true;
    return saveCurrentText(false);
  }

  async function renderPreview(m) {
    const seq = ++renderSeq;
    const status = root.querySelector('[data-duelo-note-status]');
    const paper = root.querySelector('[data-duelo-note-paper]');
    const frame = root.querySelector('[data-duelo-note-frame]');
    status.textContent = 'Preparando Nota Solicitud de Licencia de Duelo…';
    try {
      const bytes = await buildPdf(m);
      const isCurrent = () => seq === renderSeq && paper.isConnected && isOpen() && window.adcTra01Panel?.getActiveManagement?.()?.id === m.id;
      if (!isCurrent()) return;
      const dummyPrint = el('button');
      const ready = await window.adcDL01ShowPreview(frame, bytes, seq, dummyPrint, status, { isCurrent });
      if (!isCurrent() || !ready) return;
      const source = frame.contentDocument.querySelector('canvas');
      const canvas = document.createElement('canvas');
      canvas.width = source.width;
      canvas.height = source.height;
      canvas.getContext('2d').drawImage(source, 0, 0);
      canvas.setAttribute('role', 'img');
      canvas.setAttribute('aria-label', 'Nota Solicitud de Licencia de Duelo completada');
      paper.replaceChildren(canvas);
      status.textContent = '';
    } catch (error) {
      if (seq === renderSeq && status) status.textContent = `No se pudo preparar la nota: ${error.message}`;
    }
  }

  function close() {
    renderSeq++;
    delete document.body.dataset.adcDueloNote;
    if (root) {
      root.hidden = true;
      root.querySelector('[data-duelo-note-paper]')?.replaceChildren();
    }
  }

  function isOpen() {
    return Boolean(document.body.dataset.adcDueloNote === 'true' && root && !root.hidden);
  }

  function open({ management = null } = {}) {
    const m = management || window.adcTra01Panel?.getActiveManagement?.();
    if (!m) throw Error('No hay una gestión activa para abrir la nota de duelo.');
    if (!ensureDom()) return false;
    window.adcExamNote?.close?.();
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
    document.body.dataset.adcDueloNote = 'true';
    const richEditor = root.querySelector('[data-duelo-note-rich]');
    const textarea = root.querySelector('[data-duelo-note-textarea]');
    const initialParagraphs = currentNoteParagraphs(m);
    renderParagraphsToRich(richEditor, textarea, initialParagraphs);
    const firstAlign = normalizeAlign(initialParagraphs[0]?.align);
    for (const btn of root.querySelectorAll('[data-duelo-align]')) {
      btn.setAttribute('aria-pressed', String(btn.dataset.dueloAlign === firstAlign));
    }
    const editStatus = root.querySelector('[data-duelo-note-edit-status]');
    if (editStatus) editStatus.textContent = '';
    window.adcTra01Panel?.ensure?.({ container: root.querySelector('#dueloNoteTra01Mount'), titleId: 'adcTra01TitleDueloNote' });
    renderPreview(m);
    const title = root.querySelector('#adcDueloNoteTitle');
    title?.focus({ preventScroll: true });
    root.style.scrollMarginTop = `${(document.querySelector('.adc-start-header')?.offsetHeight || 0) + 16}px`;
    root.scrollIntoView({ block: 'start' });
    return true;
  }

  document.addEventListener('DOMContentLoaded', () => {
    window.adcNavigation?.onNavigate?.(() => {
      if (!opening && isOpen()) close();
    });
  }, { once: true });
  window.addEventListener('adc:account-locked', close);

  window.adcDueloNote = Object.freeze({ open, close, isOpen, buildPdf, savePending, buildSuggestedNoteText });
})();
