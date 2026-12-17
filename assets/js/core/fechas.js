(function (root) {
  'use strict';

  const MONTHS = {
    ene: 1, enero: 1,
    feb: 2, febrero: 2,
    mar: 3, marzo: 3,
    abr: 4, abril: 4,
    may: 5, mayo: 5,
    jun: 6, junio: 6,
    jul: 7, julio: 7,
    ago: 8, agosto: 8,
    sep: 9, sept: 9, septiembre: 9, setiembre: 9,
    oct: 10, octubre: 10,
    nov: 11, noviembre: 11,
    dic: 12, diciembre: 12
  };

  function stripAccents(value) {
    return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }

  function normalizeYear(rawYear, options) {
    const text = String(rawYear || '').trim();
    if (/^\d{4}$/.test(text)) return Number(text);
    if (!/^\d{2}$/.test(text)) return NaN;
    const yy = Number(text);
    if (options && typeof options.twoDigitPivot === 'number') {
      return yy > options.twoDigitPivot ? 1900 + yy : 2000 + yy;
    }
    const maxCurrent = (new Date().getFullYear() % 100) + 10;
    return yy > maxCurrent ? 1900 + yy : 2000 + yy;
  }

  function buildDate(year, month, day) {
    if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) return null;
    if (year < 1000 || year > 9999 || month < 1 || month > 12 || day < 1 || day > 31) return null;
    const date = new Date(year, month - 1, day);
    if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return null;
    const dd = String(day).padStart(2, '0');
    const mm = String(month).padStart(2, '0');
    const yyyy = String(year).padStart(4, '0');
    return {
      day,
      month,
      year,
      iso: `${yyyy}-${mm}-${dd}`,
      display: `${dd}/${mm}/${yyyy}`
    };
  }

  /**
   * Parsea fechas en formatos externos habituales (dd/mm/aaaa, dd-mm-aaaa,
   * dd-dic-aaaa, dd/dic/aaaa, "11 de diciembre de 2026", aaaa-mm-dd)
   * y devuelve { day, month, year, iso, display } o null si es inválida.
   */
  function parse(raw, options) {
    const clean = stripAccents(raw).trim().replace(/\s+/g, ' ');
    if (!clean) return null;

    let match = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/.exec(clean);
    if (match) {
      return buildDate(Number(match[1]), Number(match[2]), Number(match[3]));
    }

    match = /^(\d{1,2})[./-](\d{1,2})[./-](\d{2}|\d{4})$/.exec(clean);
    if (match) {
      return buildDate(normalizeYear(match[3], options), Number(match[2]), Number(match[1]));
    }

    match = /^(\d{1,2})(?:\s*(?:de)?\s*|[./-])([a-z]{3,12})\.?(?:\s*(?:de|del)?\s*|[./-])(\d{2}|\d{4})$/i.exec(clean);
    if (match) {
      const month = MONTHS[match[2].toLowerCase()];
      if (!month) return null;
      return buildDate(normalizeYear(match[3], options), month, Number(match[1]));
    }

    return null;
  }

  function formatDisplay(raw, options) {
    const parsed = parse(raw, options);
    return parsed ? parsed.display : String(raw || '');
  }

  function formatIso(raw, options) {
    const parsed = parse(raw, options);
    return parsed ? parsed.iso : String(raw || '');
  }

  function isTextDateInput(el) {
    if (!el || el.tagName !== 'INPUT') return false;
    if (el.type === 'date' || el.readOnly || el.disabled) return false;
    if (el.dataset && el.dataset.adcDate !== undefined) return true;
    if (el.id === 'perfilNacimiento' || el.id === 'adcLongIntakeDelivery') return true;
    return /dd\/mm/i.test(String(el.placeholder || ''));
  }

  function dispatchDateEvents(el) {
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function attachGlobalDateHandlers(doc) {
    if (!doc || doc.__adcDatesBound) return;
    doc.__adcDatesBound = true;

    doc.addEventListener('paste', function (event) {
      const target = event.target;
      if (!target || target.tagName !== 'INPUT' || target.readOnly || target.disabled) return;
      const isNativeDate = target.type === 'date';
      const isTextDate = isTextDateInput(target);
      if (!isNativeDate && !isTextDate) return;

      const pasted = event.clipboardData && event.clipboardData.getData('text');
      if (!pasted) return;
      const parsed = parse(pasted);
      if (!parsed) return;

      if (isTextDate) {
        const value = String(target.value || '');
        const hasSelection = typeof target.selectionStart === 'number' && typeof target.selectionEnd === 'number';
        const allSelected = hasSelection && target.selectionStart === 0 && target.selectionEnd === value.length;
        if (value.trim() && !allSelected && !parse(pasted)) return;
      }

      event.preventDefault();
      target.value = isNativeDate ? parsed.iso : parsed.display;
      dispatchDateEvents(target);
    }, true);

    doc.addEventListener('blur', function (event) {
      const target = event.target;
      if (!isTextDateInput(target)) return;
      const raw = String(target.value || '').trim();
      if (!raw) return;
      const parsed = parse(raw);
      if (parsed && target.value !== parsed.display) {
        target.value = parsed.display;
        dispatchDateEvents(target);
      }
    }, true);
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () { attachGlobalDateHandlers(document); });
    } else {
      attachGlobalDateHandlers(document);
    }
  }

  const api = { parse, formatDisplay, formatIso, isTextDateInput };
  root.adcDates = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : window);
