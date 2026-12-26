// Consulta pronósticos por localidad escolar o, con permiso, por coordenadas del dispositivo.
(() => {
  'use strict';
  document.addEventListener('DOMContentLoaded', () => {
    const home = document.getElementById('adcInicio');
    if (!home) return;
    const interval = 60 * 60 * 1000, cache = new Map();
    // Criterios explícitos y revisables; son consejos, nunca alertas oficiales.
    const criteria=Object.freeze({rainProbability:50,heatCelsius:32,coldCelsius:12,maxCacheAgeMs:interval});
    let place = null, devicePlace = null, controller, searchController, classContext=null, contextVersion=0, lastContextKey=null, manualOverride=false;
    const advice=home.querySelector('[data-day-advice]');
    const card = document.createElement('section');
    card.id = 'adcInicioClima';
    card.className = 'adc-weather';
    card.setAttribute('aria-labelledby', 'adcClimaTitle');
    const normKey = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
    const stripCityPrefix = value => normKey(value).replace(/^(?:ciudad de|villa|puerto|colonia|general|gral|presidencia|pcia)\s+/, '');
    const CHACO_PLACES = [
      { name: 'Resistencia', admin2: 'San Fernando', latitude: -27.4514, longitude: -58.9867, aliases: 'ciudad de resistencia capital' },
      { name: 'Presidencia Roque Sáenz Peña', admin2: 'Comandante Fernández', latitude: -26.7852, longitude: -60.4388, aliases: 'saenz pena roque saenz pena pcia roque saenz pena prsp' },
      { name: 'Villa Ángela', admin2: 'Mayor Luis J. Fontana', latitude: -27.5738, longitude: -60.7153, aliases: 'villa angela angela' },
      { name: 'Barranqueras', admin2: 'San Fernando', latitude: -27.4826, longitude: -58.9328, aliases: 'puerto barranqueras' },
      { name: 'Fontana', admin2: 'San Fernando', latitude: -27.4181, longitude: -59.0298, aliases: '' },
      { name: 'Juan José Castelli', admin2: 'General Güemes', latitude: -25.9468, longitude: -60.6195, aliases: 'castelli j j castelli' },
      { name: 'Charata', admin2: 'Chacabuco', latitude: -27.2144, longitude: -61.1879, aliases: '' },
      { name: 'General José de San Martín', admin2: 'Libertador Gral. San Martín', latitude: -26.5374, longitude: -59.3416, aliases: 'san martin gral san martin general san martin' },
      { name: 'Las Breñas', admin2: '9 de Julio', latitude: -27.0897, longitude: -61.0816, aliases: 'brenas' },
      { name: 'Quitilipi', admin2: 'Quitilipi', latitude: -26.8681, longitude: -60.2166, aliases: '' },
      { name: 'Machagai', admin2: '25 de Mayo', latitude: -26.9261, longitude: -60.0495, aliases: '' },
      { name: 'Puerto Vilelas', admin2: 'San Fernando', latitude: -27.5139, longitude: -58.9391, aliases: 'vilelas' },
      { name: 'Tres Isletas', admin2: 'Maipú', latitude: -26.3407, longitude: -60.4321, aliases: 'isletas' },
      { name: 'General Pinedo', admin2: '12 de Octubre', latitude: -27.326, longitude: -61.2842, aliases: 'pinedo gral pinedo' },
      { name: 'Puerto Tirol', admin2: 'Libertad', latitude: -27.3722, longitude: -59.0825, aliases: 'tirol' },
      { name: 'Presidencia de la Plaza', admin2: 'Presidencia de la Plaza', latitude: -27.0015, longitude: -59.8424, aliases: 'plaza la plaza' },
      { name: 'Villa Berthet', admin2: 'San Lorenzo', latitude: -27.2917, longitude: -60.4126, aliases: 'berthet' },
      { name: 'Pampa del Indio', admin2: 'Libertador Gral. San Martín', latitude: -26.0498, longitude: -59.9373, aliases: '' },
      { name: 'Pampa del Infierno', admin2: 'Almirante Brown', latitude: -26.5052, longitude: -61.1744, aliases: '' },
      { name: 'Corzuela', admin2: 'General Belgrano', latitude: -26.9537, longitude: -60.9693, aliases: '' },
      { name: 'Campo Largo', admin2: 'Independencia', latitude: -26.8008, longitude: -60.8422, aliases: '' },
      { name: 'San Bernardo', admin2: 'O\'Higgins', latitude: -27.2878, longitude: -60.7125, aliases: '' },
      { name: 'Santa Sylvina', admin2: 'Fray Justo Santa María de Oro', latitude: -27.8326, longitude: -61.1375, aliases: 'sylvina silvina santa silvina' },
      { name: 'Coronel Du Graty', admin2: 'Mayor Luis J. Fontana', latitude: -27.6804, longitude: -60.9146, aliases: 'du graty' },
      { name: 'Hermoso Campo', admin2: '2 de Abril', latitude: -27.6082, longitude: -61.3444, aliases: '' },
      { name: 'Taco Pozo', admin2: 'Almirante Brown', latitude: -25.6156, longitude: -63.2671, aliases: '' },
      { name: 'Avia Terai', admin2: 'Independencia', latitude: -26.6852, longitude: -60.7292, aliases: '' },
      { name: 'Los Frentones', admin2: 'Almirante Brown', latitude: -26.4077, longitude: -61.4137, aliases: 'frentones' },
      { name: 'Concepción del Bermejo', admin2: 'Almirante Brown', latitude: -26.5995, longitude: -60.9462, aliases: 'concepcion' },
      { name: 'Las Palmas', admin2: 'Bermejo', latitude: -27.0592, longitude: -58.6749, aliases: '' },
      { name: 'La Leonesa', admin2: 'Bermejo', latitude: -27.0379, longitude: -58.7118, aliases: 'leonesa' },
      { name: 'Margarita Belén', admin2: 'Primero de Mayo', latitude: -27.2616, longitude: -58.9722, aliases: 'margarita belen' },
      { name: 'Colonia Benítez', admin2: 'Primero de Mayo', latitude: -27.3304, longitude: -58.9462, aliases: 'benitez' },
      { name: 'Makallé', admin2: 'General Donovan', latitude: -27.2069, longitude: -59.2869, aliases: 'makalle' },
      { name: 'La Escondida', admin2: 'General Donovan', latitude: -27.1072, longitude: -59.4478, aliases: 'escondida' },
      { name: 'La Verde', admin2: 'General Donovan', latitude: -27.1264, longitude: -59.3733, aliases: '' },
      { name: 'Colonia Elisa', admin2: 'Sargento Cabral', latitude: -26.9304, longitude: -59.5194, aliases: 'elisa' },
      { name: 'Basail', admin2: 'San Fernando', latitude: -27.8851, longitude: -59.2792, aliases: '' },
      { name: 'Villa Río Bermejito', admin2: 'General Güemes', latitude: -25.6375, longitude: -60.2636, aliases: 'bermejito rio bermejito' },
      { name: 'Miraflores', admin2: 'General Güemes', latitude: -25.8017, longitude: -60.985, aliases: '' },
      { name: 'Misión Nueva Pompeya', admin2: 'General Güemes', latitude: -24.9317, longitude: -61.4828, aliases: 'nueva pompeya pompeya' },
      { name: 'El Sauzalito', admin2: 'General Güemes', latitude: -24.4278, longitude: -61.6819, aliases: 'sauzalito' },
      { name: 'Fuerte Esperanza', admin2: 'General Güemes', latitude: -25.1636, longitude: -61.8325, aliases: '' },
      { name: 'Gancedo', admin2: '12 de Octubre', latitude: -27.4907, longitude: -61.6754, aliases: '' },
      { name: 'La Tigra', admin2: 'O\'Higgins', latitude: -27.1095, longitude: -60.5872, aliases: 'tigra' },
      { name: 'La Clotilde', admin2: 'O\'Higgins', latitude: -27.1931, longitude: -60.6639, aliases: 'clotilde' },
      { name: 'Presidencia Roca', admin2: 'Libertador Gral. San Martín', latitude: -26.1419, longitude: -59.5958, aliases: 'roca' },
      { name: 'General Vedia', admin2: 'Bermejo', latitude: -26.9325, longitude: -58.6606, aliases: 'vedia' },
      { name: 'Puerto Bermejo', admin2: 'Bermejo', latitude: -26.9286, longitude: -58.5086, aliases: '' },
      { name: 'Isla del Cerrito', admin2: 'Bermejo', latitude: -27.2914, longitude: -58.6247, aliases: 'cerrito' }
    ];
    function matchLocalChacoPlaces(rawQuery) {
      const q = normKey(rawQuery);
      if (q.length < 2) return [];
      const tokens = q.split(' ').filter(Boolean);
      return CHACO_PLACES.filter(p => {
        const hay = `${normKey(p.name)} ${normKey(p.admin2)} ${normKey(p.aliases)}`;
        return tokens.every(tok => hay.includes(tok));
      });
    }
    card.innerHTML = `<div class="adc-weather-head"><div class="adc-weather-title-wrap"><div class="adc-weather-title-row"><h2 id="adcClimaTitle"><span class="adc-weather-title-emoji" data-weather-title-emoji aria-hidden="true">⛅</span><span>El tiempo</span></h2><div class="adc-weather-slide-nav" data-weather-slide-nav hidden><button type="button" class="adc-weather-slide-btn" data-weather-prev aria-label="Slide anterior del tiempo" title="Anterior">‹</button><span class="adc-weather-slide-pos" data-weather-slide-pos>Hoy · 1/2</span><button type="button" class="adc-weather-slide-btn" data-weather-next aria-label="Siguiente slide del tiempo" title="Siguiente">›</button></div><button type="button" class="adc-weather-refresh" data-weather-refresh aria-label="Actualizar el pronóstico" title="Actualizar el pronóstico"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M21 3v5h-5"></path><path d="M21 8A9 9 0 0 0 6.3 5.3L3 8"></path><path d="M3 21v-5h5"></path><path d="M3 16a9 9 0 0 0 14.7 2.7L21 16"></path></svg></button></div><p class="adc-weather-caption">Actualización automática cada 60 minutos</p></div><div class="adc-weather-subhead"><p data-weather-place></p><details data-weather-location><summary>📍 Elegir otra localidad</summary><div class="adc-weather-location-panel" role="dialog" aria-label="Elegir otra localidad"><div class="adc-weather-popup-head"><strong>📍 Elegir otra localidad</strong><button type="button" class="adc-weather-popup-close" data-weather-location-close aria-label="Cerrar buscador de localidad" title="Cerrar">✕</button></div><button type="button" class="adc-weather-device" data-weather-use-device>📡 Detectar ubicación del dispositivo</button><form data-weather-search><label for="adcClimaSearch">O elegí una localidad de Chaco</label><div class="adc-weather-search"><input id="adcClimaSearch" type="search" minlength="2" maxlength="80" required autocomplete="off" placeholder="Ej.: Sáenz Peña, Resistencia, Villa Ángela"><button type="submit">Buscar</button></div></form><p data-weather-search-status role="status"></p><div data-weather-results></div></div></details></div></div>
      <div class="adc-weather-slides" data-weather-slides>
        <div class="adc-weather-slide" data-weather-slide="today">
          <div data-weather-current></div>
          <details data-weather-hours-details hidden><summary>Próximas horas de hoy</summary><div class="adc-weather-hours-popup" role="dialog" aria-label="Próximas horas de hoy"><div class="adc-weather-popup-head"><strong>🕒 Próximas horas de hoy</strong><button type="button" class="adc-weather-popup-close" data-weather-hours-close aria-label="Cerrar próximas horas" title="Cerrar">✕</button></div><div class="adc-weather-hours" data-weather-hours></div></div></details>
        </div>
        <div class="adc-weather-slide" data-weather-slide="week" hidden>
          <div data-weather-details hidden><h3>Pronóstico de la semana</h3><div data-weather-days></div></div>
        </div>
      </div>
      <footer class="adc-weather-foot"><p data-weather-status role="status" aria-live="polite"></p><div class="adc-weather-links"><a href="https://www.smn.gob.ar/alertas" target="_blank" rel="noopener noreferrer">Alertas oficiales SMN ↗</a><small>Pronóstico: <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">Open-Meteo</a> (no equivale a alerta oficial).</small></div></footer>`;
    (home.querySelector('[data-day-weather]')||home).append(card);
    const el = selector => card.querySelector(selector);
    const status = el('[data-weather-status]'), current = el('[data-weather-current]');
    const number = value => Number.isFinite(value) ? Math.round(value).toLocaleString('es-AR') : '—';
    const isNightHour = isoTime => {
      const match = /T(\d{2}):/.exec(String(isoTime || ''));
      if (!match) return false;
      const hour = Number(match[1]);
      return hour < 6 || hour >= 20;
    };
    const weatherInfo = (code, isoTime = '') => {
      const night = isNightHour(isoTime);
      if (code === 0) return night ? { label: 'Despejado', emoji: '🌙', scene: 'clear-night' } : { label: 'Despejado', emoji: '☀️', scene: 'sunny' };
      if (code === 1) return night ? { label: 'Parcialmente nublado', emoji: '☁️', scene: 'cloudy' } : { label: 'Parcialmente nublado', emoji: '🌤️', scene: 'partly-cloudy' };
      if (code === 2) return { label: 'Parcialmente nublado', emoji: '⛅', scene: 'partly-cloudy' };
      if (code === 3) return { label: 'Parcialmente nublado', emoji: '☁️', scene: 'cloudy' };
      if (code <= 48) return { label: 'Niebla', emoji: '🌫️', scene: 'fog' };
      if (code <= 57) return { label: 'Llovizna', emoji: '🌦️', scene: 'drizzle' };
      if (code <= 67) return { label: 'Lluvia', emoji: '🌧️', scene: 'rain' };
      if (code <= 77) return { label: 'Nieve', emoji: '❄️', scene: 'snow' };
      if (code <= 82) return { label: 'Chaparrones', emoji: '🌦️', scene: 'showers' };
      if (code <= 86) return { label: 'Nieve', emoji: '❄️', scene: 'snow' };
      if (code >= 95) return { label: 'Tormentas', emoji: '⛈️', scene: 'storm' };
      return { label: 'Sin descripción', emoji: '🌡️', scene: 'partly-cloudy' };
    };
    const dropsMarkup = Array.from({ length: 12 }, (_, idx) => {
      const x = 6 + ((idx * 8.1) % 88);
      const delay = ((idx * 0.17) % 1.1).toFixed(2);
      const dur = (0.72 + (idx % 4) * 0.14).toFixed(2);
      return `<span class="adc-sky-drop" style="--x:${x.toFixed(1)}%;--delay:${delay}s;--dur:${dur}s"></span>`;
    }).join('');
    const line = (parent, text, className) => {const node=document.createElement('p');node.textContent=text;if(className)node.className=className;parent.append(node);};
    const visible = () => !document.hidden && !home.classList.contains('hide') && !home.hidden;
    // Slide 1 (día actual) dura 10 s; Slide 2 (pronóstico de la semana) dura 5 s.
    const slideDurationFor = idx => (idx === 0 ? 10000 : 5000);
    const slideNav = el('[data-weather-slide-nav]'), slidePos = el('[data-weather-slide-pos]');
    const slideToday = el('[data-weather-slide="today"]'), slideWeek = el('[data-weather-slide="week"]');
    const hoursDetails = el('[data-weather-hours-details]'), locationDetails = el('[data-weather-location]');
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    function positionWeatherPopup(){
      for(const [details,panel] of [[locationDetails,el('.adc-weather-location-panel')],[hoursDetails,el('.adc-weather-hours-popup')]]){
        if(!details.open)continue;
        const anchor=details.querySelector('summary').getBoundingClientRect(),rect=panel.getBoundingClientRect();
        panel.style.left=Math.max(12,Math.min(innerWidth-rect.width-12,anchor.right-rect.width))+'px';
        const below=anchor.bottom+8;
        panel.style.top=Math.max(12,Math.min(innerHeight-rect.height-12,below+rect.height<=innerHeight-12?below:anchor.top-rect.height-8))+'px';
      }
    }
    window.addEventListener('resize',positionWeatherPopup);
    window.addEventListener('scroll',positionWeatherPopup,{capture:true,passive:true});
    let gustTimer = null, slideIndex = 0, slideTimer = null, slideHovered = false, hasForecast = false;
    function stopSlideRotation() {
      if (slideTimer) { clearTimeout(slideTimer); slideTimer = null; }
    }
    function canAutoRotateSlides() {
      return hasForecast && visible() && !slideHovered && !locationDetails.open && !hoursDetails.open && !reducedMotion?.matches && !document.querySelector('dialog[open]');
    }
    function applySlide(index, animate = false) {
      slideIndex = ((index % 2) + 2) % 2;
      const onWeek = slideIndex === 1;
      slideToday.hidden = onWeek;
      slideWeek.hidden = !onWeek;
      slidePos.textContent = onWeek ? 'Semana · 2/2' : 'Hoy · 1/2';
      const activeNode = onWeek ? slideWeek : slideToday;
      if (animate && !reducedMotion?.matches) {
        activeNode.animate?.([{ opacity: 0.55 }, { opacity: 1 }], { duration: 180, easing: 'ease-out' });
      }
    }
    function syncSlideRotation(reset = false) {
      if (reset || !canAutoRotateSlides()) stopSlideRotation();
      slideNav.hidden = !hasForecast;
      if (canAutoRotateSlides() && !slideTimer) {
        slideTimer = setTimeout(() => {
          slideTimer = null;
          if (canAutoRotateSlides()) applySlide(slideIndex + 1, true);
          syncSlideRotation();
        }, slideDurationFor(slideIndex));
      }
    }
    el('[data-weather-prev]').addEventListener('click', () => { if (!hasForecast) return; applySlide(slideIndex - 1, true); syncSlideRotation(true); });
    el('[data-weather-next]').addEventListener('click', () => { if (!hasForecast) return; applySlide(slideIndex + 1, true); syncSlideRotation(true); });
    card.addEventListener('mouseenter', () => { slideHovered = true; stopSlideRotation(); });
    card.addEventListener('mouseleave', () => { slideHovered = false; syncSlideRotation(true); });
    card.addEventListener('pointerenter', event => { if (event.pointerType === 'mouse') { slideHovered = true; stopSlideRotation(); } });
    card.addEventListener('pointerleave', event => { if (event.pointerType === 'mouse') { slideHovered = false; syncSlideRotation(true); } });
    locationDetails.addEventListener('toggle', () => {
      if (locationDetails.open) {
        hoursDetails.open = false;
        requestAnimationFrame(() => el('#adcClimaSearch')?.focus({ preventScroll: true }));
      }
      positionWeatherPopup();
      syncSlideRotation(true);
    });
    hoursDetails.addEventListener('toggle', () => {
      if (hoursDetails.open) locationDetails.open = false;
      positionWeatherPopup();
      syncSlideRotation(true);
    });
    el('[data-weather-location-close]').addEventListener('click', () => {
      locationDetails.open = false;
      locationDetails.querySelector('summary')?.focus({ preventScroll: true });
    });
    el('[data-weather-hours-close]').addEventListener('click', () => {
      hoursDetails.open = false;
      hoursDetails.querySelector('summary')?.focus({ preventScroll: true });
    });
    document.addEventListener('click', event => {
      if (!card.contains(event.target)) {
        if (locationDetails.open) locationDetails.open = false;
        if (hoursDetails.open) hoursDetails.open = false;
      }
    });
    card.addEventListener('keydown', event => {
      if (event.key === 'Escape' && (locationDetails.open || hoursDetails.open)) {
        event.preventDefault();
        event.stopPropagation();
        if (locationDetails.open) { locationDetails.open = false; locationDetails.querySelector('summary')?.focus({ preventScroll: true }); }
        if (hoursDetails.open) { hoursDetails.open = false; hoursDetails.querySelector('summary')?.focus({ preventScroll: true }); }
      }
    });
    reducedMotion?.addEventListener?.('change', () => syncSlideRotation(true));

    function render(entry, failed=false) {
      current.replaceChildren();
      el('[data-weather-place]').textContent = place.source==='device' ? `📍 ${place.name}` : `📍 ${place.name}, Chaco`;
      if (!entry) {
        hasForecast = false;
        stopSlideRotation();
        slideNav.hidden = true;
        applySlide(0, false);
        delete card.dataset.weatherScene;
        const titleEmoji = el('[data-weather-title-emoji]');
        if (titleEmoji) titleEmoji.textContent = '⛅';
        if(advice)advice.textContent='No hay pronóstico vigente para preparar una recomendación.';
        el('[data-weather-details]').hidden=true;
        hoursDetails.hidden=true;
        hoursDetails.open=false;
        status.textContent='No se pudo obtener el pronóstico. Se volverá a intentar automáticamente.';
        return;
      }
      const {data, fetched} = entry, c = data.current, d = data.daily;
      if(advice){
        const context=classContext, location=context?.school.localidad||context?.school.locality;
        const localityKey=window.adcInicioDay?.normalizeLocalityKey||normKey;
        advice.textContent=place.source==='device'?(location?'Se muestra el tiempo del dispositivo; falta el pronóstico de la institución.':'No hay próxima clase con localidad; se muestra el tiempo de este dispositivo.'):!context?'Cargá tus horarios para recibir una recomendación.':!location?'Completá la localidad de tu institución en Mi perfil docente.':localityKey(place.name)!==localityKey(location)?'La localidad consultada no coincide con la próxima institución.':failed||Date.now()-fetched>=interval?'Pronóstico desactualizado. Revisá la conexión y actualizalo antes de salir.':recommend(data,context);
      }
      const liveInfo = weatherInfo(c.weather_code, c.time);
      card.dataset.weatherScene = liveInfo.scene;
      const titleEmoji = el('[data-weather-title-emoji]');
      if (titleEmoji) titleEmoji.textContent = liveInfo.emoji;

      const stage = document.createElement('div');
      stage.className = 'adc-weather-stage';
      stage.dataset.stageScene = liveInfo.scene;
      stage.dataset.windy = Number(c.wind_speed_10m) >= 20 ? 'true' : 'false';
      stage.innerHTML = `
        <div class="adc-weather-sky" aria-hidden="true">
          <span class="adc-sky-sun"></span>
          <span class="adc-sky-stars"><span>✨</span><span>⭐</span><span>✨</span></span>
          <span class="adc-sky-cloud c1">☁️</span>
          <span class="adc-sky-cloud c2">☁️</span>
          <span class="adc-sky-cloud c3">☁️</span>
          <span class="adc-sky-mist m1"></span>
          <span class="adc-sky-mist m2"></span>
          <div class="adc-sky-rain">${dropsMarkup}<span class="adc-sky-ripple r1"></span><span class="adc-sky-ripple r2"></span></div>
          <span class="adc-sky-lightning">⚡</span>
          <span class="adc-sky-gust">💨</span>
        </div>
        <div class="adc-weather-hero">
          <button type="button" class="adc-weather-orb" data-weather-orb aria-label="Animar clima actual" title="Tocá para mover nubes, lluvia o destellos">
            <span data-weather-hero-emoji>${liveInfo.emoji}</span>
          </button>
          <div class="adc-weather-main">
            <p class="adc-weather-temperature">${number(c.temperature_2m)} °C</p>
            <p class="adc-weather-condition" data-weather-cond-label>${liveInfo.emoji} ${liveInfo.label}</p>
            <span class="adc-weather-preview-badge" data-weather-preview-badge hidden></span>
          </div>
        </div>`;

      const metrics = document.createElement('div');
      metrics.className = 'adc-weather-metrics';
      const metricA = document.createElement('p');
      metricA.className = 'adc-weather-metric';
      metricA.innerHTML = `🌡️ Sensación <strong>${number(c.apparent_temperature)} °C</strong> · 💨 Viento <strong>${number(c.wind_speed_10m)} km/h</strong>`;
      const metricB = document.createElement('p');
      metricB.className = 'adc-weather-metric';
      const todayIndex = Math.max(0, d.time.findIndex(day => day === c.time.slice(0, 10)));
      metricB.innerHTML = `🔺 Máx. <strong>${number(d.temperature_2m_max[todayIndex])} °C</strong> · 🔻 Mín. <strong>${number(d.temperature_2m_min[todayIndex])} °C</strong> · ☔ Lluvia <strong>${number(d.precipitation_probability_max[todayIndex])} %</strong>`;
      metrics.append(metricA, metricB);

      current.append(stage, metrics);

      const orbBtn = stage.querySelector('[data-weather-orb]');
      const heroEmoji = stage.querySelector('[data-weather-hero-emoji]');
      const condLabel = stage.querySelector('[data-weather-cond-label]');
      const previewBadge = stage.querySelector('[data-weather-preview-badge]');
      const hours=el('[data-weather-hours]'), days=el('[data-weather-days]');hours.replaceChildren();days.replaceChildren();

      const triggerGust = () => {
        clearTimeout(gustTimer);
        stage.classList.remove('is-gust');
        void stage.offsetWidth;
        stage.classList.add('is-gust');
        gustTimer = setTimeout(() => stage.classList.remove('is-gust'), 900);
      };

      const applyVisualScene = ({ emoji, label, scene, badge = '' }) => {
        card.dataset.weatherScene = scene;
        stage.dataset.stageScene = scene;
        heroEmoji.textContent = emoji;
        if (titleEmoji) titleEmoji.textContent = emoji;
        condLabel.textContent = `${emoji} ${label}`;
        if (badge) {
          previewBadge.textContent = badge;
          previewBadge.hidden = false;
        } else {
          previewBadge.textContent = '';
          previewBadge.hidden = true;
        }
        triggerGust();
      };

      orbBtn.addEventListener('click', triggerGust);

      if (!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
        stage.addEventListener('pointermove', event => {
          const box = stage.getBoundingClientRect();
          if (!box.width || !box.height) return;
          const nx = ((event.clientX - box.left) / box.width - 0.5) * 14;
          const ny = ((event.clientY - box.top) / box.height - 0.5) * 10;
          stage.style.setProperty('--wx-px', `${nx.toFixed(1)}px`);
          stage.style.setProperty('--wx-py', `${ny.toFixed(1)}px`);
        });
        stage.addEventListener('pointerleave', () => {
          stage.style.setProperty('--wx-px', '0px');
          stage.style.setProperty('--wx-py', '0px');
        });
      }

      const date = new Date(fetched).toLocaleString('es-AR',{timeZone:'America/Argentina/Buenos_Aires',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}).replace(/\.+$/,'');
      status.textContent=`${failed || Date.now()-fetched>=interval?'Datos desactualizados. ':''}${failed?'No se pudo actualizar. ':''}Última consulta: ${date} · Válido ${c.time.slice(11,16)}.`;

      let start=data.hourly.time.findIndex(time=>time>=c.time);if(start<0)start=data.hourly.time.length;
      for(let i=start;i<Math.min(start+6,data.hourly.time.length);i++) {
        const hourTime = data.hourly.time[i].slice(11,16);
        const temp = data.hourly.temperature_2m[i];
        const prob = data.hourly.precipitation_probability[i];
        const hCode = Array.isArray(data.hourly.weather_code) ? data.hourly.weather_code[i] : null;
        const hInfo = Number.isFinite(hCode)
          ? weatherInfo(hCode, data.hourly.time[i])
          : (prob >= 65 ? { emoji: '🌧️', label: 'Lluvia probable', scene: 'rain' }
            : prob >= 35 ? { emoji: '🌦️', label: 'Inestable', scene: 'drizzle' }
            : weatherInfo(c.weather_code, data.hourly.time[i]));
        const p = document.createElement('p');
        p.className = 'adc-weather-hour-item';
        p.tabIndex = 0;
        p.setAttribute('role', 'button');
        p.style.setProperty('--rain-prob', `${Math.max(0, Math.min(100, Number(prob) || 0))}%`);
        p.title = 'Tocá para ver este horario en el cielo animado';
        p.innerHTML = `<span class="adc-hour-time">🕒 ${hourTime}</span><span class="adc-hour-emoji" aria-hidden="true">${hInfo.emoji}</span><strong class="adc-hour-temp">${number(temp)} °C</strong><span class="adc-hour-rain">${prob >= 50 ? '☔' : '💧'} Lluvia ${number(prob)} %</span>`;
        const activateHour = () => {
          card.querySelectorAll('.adc-weather-hour-item.is-selected,.adc-weather-day-item.is-selected').forEach(node => node.classList.remove('is-selected'));
          p.classList.add('is-selected');
          applyVisualScene({ ...hInfo, badge: `🕒 ${hourTime} · ${number(temp)} °C` });
        };
        p.addEventListener('click', activateHour);
        p.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); activateHour(); } });
        hours.append(p);
      }

      d.time.forEach((day,i) => {
        const dInfo = weatherInfo(d.weather_code[i], '2026-01-01T12:00');
        const minT = number(d.temperature_2m_min[i]);
        const maxT = number(d.temperature_2m_max[i]);
        const prob = number(d.precipitation_probability_max[i]);
        const today = c.time.slice(0, 10);
        const shortDay = dStr => {
          const wd = ['Dom','Lun','Mar','Mié','Jue','Vie','Sáb'][new Date(dStr+'T12:00:00Z').getUTCDay()];
          return `${wd} ${Number(dStr.slice(8,10))}`;
        };
        const dayLabel = day === today ? 'Hoy' : day < today ? 'Ayer' : shortDay(day);
        const p = document.createElement('p');
        p.className = 'adc-weather-day-item';
        p.tabIndex = 0;
        p.setAttribute('role', 'button');
        p.title = 'Tocá para previsualizar este día en el escenario animado';
        if (day < today) p.classList.add('is-past');
        p.innerHTML = `<span class="adc-day-date">${dayLabel}</span><span class="adc-day-rain">${d.precipitation_probability_max[i] >= 50 ? '☔' : '💧'} ${prob} %</span><span class="adc-day-icon" aria-label="${dInfo.label}">${dInfo.emoji}</span><strong class="adc-day-temperatures">${maxT} / ${minT} °C</strong>`;
        const activateDay = () => {
          card.querySelectorAll('.adc-weather-hour-item.is-selected,.adc-weather-day-item.is-selected').forEach(node => node.classList.remove('is-selected'));
          p.classList.add('is-selected');
          applyVisualScene({ ...dInfo, badge: `📅 ${dayLabel} · ${maxT} / ${minT} °C` });
          applySlide(0, true);
          syncSlideRotation(true);
        };
        p.addEventListener('click', activateDay);
        p.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); activateDay(); } });
        days.append(p);
      });
      hoursDetails.hidden = !hours.childElementCount;
      el('[data-weather-details]').hidden=false;
      hasForecast = true;
      applySlide(slideIndex, false);
      syncSlideRotation();
    }
    async function load(force=false) {
      if(!place){hasForecast=false;stopSlideRotation();slideNav.hidden=true;applySlide(0,false);status.textContent='Elegí una localidad o completá la ubicación de tu institución para consultar el pronóstico.';el('[data-weather-place]').textContent='📍 Ubicación pendiente';current.replaceChildren();hoursDetails.hidden=true;hoursDetails.open=false;el('[data-weather-details]').hidden=true;if(advice)advice.textContent=classContext?'Completá la localidad de tu institución para preparar una recomendación.':'Cargá tus horarios para recibir una recomendación.';return;}
      const key=`${place.latitude},${place.longitude}`, saved=cache.get(key);
      controller?.abort();controller=null;card.removeAttribute('aria-busy');
      if(!force&&saved&&Date.now()-saved.fetched<interval){render(saved);return;}
      const request=controller=new AbortController();
      render(saved);status.textContent=saved?'Actualizando pronóstico…':'Consultando pronóstico…';card.setAttribute('aria-busy','true');
      const timer=setTimeout(()=>request.abort(),12000);
      try {
        const url=new URL('https://api.open-meteo.com/v1/forecast');
        url.search=new URLSearchParams({latitude:place.latitude,longitude:place.longitude,current:'temperature_2m,apparent_temperature,weather_code,wind_speed_10m',hourly:'temperature_2m,precipitation_probability,weather_code',daily:'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max',forecast_days:7,past_days:1,timezone:'America/Argentina/Buenos_Aires'});
        const response=await fetch(url,{signal:request.signal,credentials:'omit',referrerPolicy:'no-referrer'});if(!response.ok)throw Error('weather');
        const data=await response.json();
        if(!Number.isFinite(data.current?.temperature_2m)||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(data.current?.time)||!data.daily?.time?.length||!Array.isArray(data.hourly?.time))throw Error('format');
        for(const field of ['weather_code','temperature_2m_max','temperature_2m_min','precipitation_probability_max'])if(!Array.isArray(data.daily[field])||data.daily[field].length!==data.daily.time.length)throw Error('format');
        for(const field of ['temperature_2m','precipitation_probability'])if(!Array.isArray(data.hourly[field])||data.hourly[field].length!==data.hourly.time.length)throw Error('format');
        if(controller!==request)return;
        const entry={data,fetched:Date.now()};cache.set(key,entry);render(entry);
      } catch {if(controller===request)render(saved,true);}
      finally {clearTimeout(timer);if(controller===request){controller=null;card.removeAttribute('aria-busy');}}
    }
    el('[data-weather-refresh]').addEventListener('click',()=>load(true));
    let searchDebounce = null;
    function selectManualPlace(p) {
      place = { ...p, source: 'manual' };
      manualOverride = true;
      locationDetails.open = false;
      hoursDetails.open = false;
      applySlide(0, false);
      load();
    }
    function renderPlaceButtons(places, resultHost, messageHost) {
      resultHost.replaceChildren();
      messageHost.textContent = places.length ? 'Elegí tu localidad:' : 'No encontramos esa localidad en Chaco. Probá con otra ciudad cercana.';
      for (const p of places) {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = `${p.name}${p.admin2 ? ' · ' + p.admin2 : ''}`;
        button.addEventListener('click', () => selectManualPlace(p));
        resultHost.append(button);
      }
      positionWeatherPopup();
    }
    async function runLocalitySearch(rawQuery) {
      clearTimeout(searchDebounce);
      searchController?.abort();
      const q = String(rawQuery || '').trim();
      const result = el('[data-weather-results]'), message = el('[data-weather-search-status]');
      result.replaceChildren();
      if (q.length < 2) {
        message.textContent = q.length ? 'Escribí al menos 2 letras para buscar.' : '';
        return;
      }
      const localMatches = matchLocalChacoPlaces(q);
      const request = searchController = new AbortController();
      message.textContent = 'Buscando…';
      const timer = setTimeout(() => request.abort(), 8000);
      let remotePlaces = [], remoteFailed = false;
      try {
        const searchTerm = localMatches.length === 1 && normKey(localMatches[0].name) !== normKey(q) ? localMatches[0].name : q;
        const url = new URL('https://geocoding-api.open-meteo.com/v1/search');
        url.search = new URLSearchParams({ name: searchTerm, count: 30, language: 'es', countryCode: 'AR', format: 'json' });
        const response = await fetch(url, { signal: request.signal, credentials: 'omit', referrerPolicy: 'no-referrer' });
        if (!response.ok) throw Error('search');
        const data = await response.json();
        if (searchController !== request) return;
        remotePlaces = (data.results || []).filter(p => p.country_code === 'AR' && ['Chaco', 'Provincia del Chaco'].includes(p.admin1) && (!p.feature_code || p.feature_code.startsWith('PPL')) && Number.isFinite(p.latitude) && Number.isFinite(p.longitude));
      } catch {
        if (searchController !== request) return;
        remoteFailed = true;
      } finally {
        clearTimeout(timer);
      }
      if (searchController !== request) return;
      const merged = [...remotePlaces];
      const seenKeys = new Set(remotePlaces.map(p => stripCityPrefix(p.name)));
      for (const loc of localMatches) {
        const k = stripCityPrefix(loc.name);
        if (!seenKeys.has(k)) {
          seenKeys.add(k);
          merged.push({ name: loc.name, admin2: loc.admin2, latitude: loc.latitude, longitude: loc.longitude, country_code: 'AR', admin1: 'Provincia del Chaco' });
        }
      }
      if (remoteFailed && !merged.length) {
        message.textContent = 'No se pudo buscar. Volvé a intentar.';
        return;
      }
      renderPlaceButtons(merged, result, message);
    }
    el('#adcClimaSearch').addEventListener('input', () => {
      clearTimeout(searchDebounce);
      const q = el('#adcClimaSearch').value.trim();
      if (q.length < 2) {
        searchController?.abort();
        el('[data-weather-results]').replaceChildren();
        el('[data-weather-search-status]').textContent = '';
        return;
      }
      searchDebounce = setTimeout(() => runLocalitySearch(q), 240);
    });
    el('[data-weather-search]').addEventListener('submit', event => {
      event.preventDefault();
      runLocalitySearch(el('#adcClimaSearch').value);
    });
    // Criterio revisable: probabilidad horaria >= 50 % durante la clase => paraguas.
    function recommend(data,c){
      if(!c||!Array.isArray(data?.hourly?.time))return 'No hay pronóstico por hora disponible para preparar una recomendación.';
      const start=Date.parse(c.date+'T'+c.start+':00-03:00'),end=Date.parse(c.date+'T'+c.end+':00-03:00');
      const indices=data.hourly.time.map((t,i)=>({t,i,start:Date.parse(t+'-03:00')})).filter(slot=>slot.start<end&&slot.start+3600000>start).sort((a,b)=>a.start-b.start);
      if(!indices.length)return 'El pronóstico por hora no cubre todavía la fecha de tu próxima clase.';
      if(indices[0].start>start||indices.at(-1).start+3600000<end||indices.some((slot,i)=>i&&slot.start!==indices[i-1].start+3600000))return 'La cobertura horaria es parcial para esta clase. Consultá el pronóstico antes de salir.';
      const rainy=indices.find(({i})=>Number.isFinite(data.hourly.precipitation_probability?.[i])&&data.hourly.precipitation_probability[i]>=criteria.rainProbability);
      const location=c.school.localidad||c.school.locality||'',where=c.school.name+(location?' · '+location:'');
      if(rainy)return '☔ Llevá un paraguas a '+where+'. Probabilidad de lluvia '+data.hourly.precipitation_probability[rainy.i]+' % durante la franja de las '+rainy.t.slice(11,16)+' ('+c.start+' a '+c.end+').';
      const hot=indices.find(({i})=>Number.isFinite(data.hourly.temperature_2m?.[i])&&data.hourly.temperature_2m[i]>=criteria.heatCelsius);
      if(hot)return '🌡️ Llevá agua a '+where+'. Se prevén '+number(data.hourly.temperature_2m[hot.i])+' °C durante la franja de las '+hot.t.slice(11,16)+' ('+c.start+' a '+c.end+').';
      const cold=indices.find(({i})=>Number.isFinite(data.hourly.temperature_2m?.[i])&&data.hourly.temperature_2m[i]<=criteria.coldCelsius);
      if(cold)return '🧥 Llevá abrigo a '+where+'. Se prevén '+number(data.hourly.temperature_2m[cold.i])+' °C durante la franja de las '+cold.t.slice(11,16)+' ('+c.start+' a '+c.end+').';
      if(indices.some(({i})=>!Number.isFinite(data.hourly.precipitation_probability?.[i])))return 'Faltan datos horarios de lluvia para esta clase. Revisá el pronóstico antes de salir.';
      return '🌤️ Para '+where+' ('+c.start+' a '+c.end+'), la probabilidad horaria de lluvia es menor al '+criteria.rainProbability+' %. Revisá el pronóstico antes de salir.';
    }
    async function useDeviceLocation(version,force=false){
      controller?.abort();controller=null;place=null;load();
      if(devicePlace&&!force){if(version===contextVersion){place=devicePlace;load();}return;}
      if(!navigator.geolocation){status.textContent='La ubicación no está disponible en este navegador. Elegí una localidad manualmente.';return;}
      try{
        const position=await new Promise((resolve,reject)=>navigator.geolocation.getCurrentPosition(resolve,reject,{enableHighAccuracy:false,timeout:10000,maximumAge:force?0:15*60*1000}));
        if(version!==contextVersion)return;
        devicePlace={name:'Ubicación de este dispositivo',latitude:position.coords.latitude,longitude:position.coords.longitude,source:'device'};
        place=devicePlace;load();
      }catch(error){
        if(version!==contextVersion)return;
        status.textContent=error?.code===1?'No diste permiso para compartir la ubicación. Elegí una localidad manualmente o habilitá el permiso en el navegador.':'No se pudo acceder a la ubicación. Elegí una localidad manualmente o volvé a detectar el dispositivo.';
      }
    }
    async function useSchoolLocation(locality,version){
      controller?.abort();controller=null;place=null;load();
      const targetNorm=stripCityPrefix(locality);
      const localFallback=matchLocalChacoPlaces(locality)[0]||null;
      try{
        const queryName=localFallback?localFallback.name:locality;
        const url=new URL('https://geocoding-api.open-meteo.com/v1/search');
        url.search=new URLSearchParams({name:queryName,count:15,language:'es',countryCode:'AR'});
        const response=await fetch(url,{signal:AbortSignal.timeout(10000),credentials:'omit',referrerPolicy:'no-referrer'});
        if(!response.ok)throw Error('geocoding');
        const data=await response.json();
        if(version!==contextVersion)return;
        const chacoResults=(data.results||[]).filter(p=>p.country_code==='AR'&&['Chaco','Provincia del Chaco'].includes(p.admin1)&&(!p.feature_code||p.feature_code.startsWith('PPL'))&&Number.isFinite(p.latitude)&&Number.isFinite(p.longitude));
        const exact=chacoResults.find(p=>normKey(p.name)===normKey(locality)||stripCityPrefix(p.name)===targetNorm||(localFallback&&stripCityPrefix(p.name)===stripCityPrefix(localFallback.name)));
        if(exact){place={...exact,name:exact.name.replace(/^Ciudad de\s+/i,''),source:'school'};load();return;}
      }catch{
        if(version===contextVersion&&!localFallback)status.textContent='No se pudo ubicar la localidad escolar. Elegí otra localidad o revisá el dato en tu perfil.';
      }
      if(version===contextVersion&&localFallback){
        place={name:localFallback.name,latitude:localFallback.latitude,longitude:localFallback.longitude,source:'school'};
        load();return;
      }
      // El dispositivo sólo se consulta tras pulsar su botón; nunca se sustituye
      // silenciosamente la localidad de la institución por otra ubicación.
    }
    function updateClassContext(nextContext){
      classContext=nextContext;
      const locality=(classContext?.school.localidad||classContext?.school.locality||'').trim();
      const contextKey=classContext?`${classContext.school.id}|${classContext.school.name}|${locality}|${classContext.date}|${classContext.start}|${classContext.end}`:'no-class';
      if(contextKey===lastContextKey){if(!manualOverride)load();return;}
      lastContextKey=contextKey;manualOverride=false;
      const version=++contextVersion;
      if(locality)useSchoolLocation(locality,version);
      else{controller?.abort();controller=null;place=null;load();}
    }
    window.addEventListener('adc:inicio-class',event=>updateClassContext(event.detail));
    el('[data-weather-use-device]').addEventListener('click',()=>{manualOverride=true;locationDetails.open=false;useDeviceLocation(++contextVersion,true);});
    window.addEventListener('adc:account-locked',()=>{++contextVersion;classContext=null;lastContextKey=null;manualOverride=false;place=null;devicePlace=null;cache.clear();controller?.abort();controller=null;current.replaceChildren();load();if(advice)advice.textContent='Completá horarios para recibir una recomendación.';});
    const refreshIfVisible=()=>{syncSlideRotation();if(visible()&&!controller)load();};
    window.adcNavigation?.onNavigate(refreshIfVisible);
    document.addEventListener('visibilitychange',refreshIfVisible);
    window.addEventListener('online',refreshIfVisible);
    setInterval(refreshIfVisible,interval);
    window.adcInicioWeather=Object.freeze({recommend,criteria,refresh:()=>load(true)});
    updateClassContext(window.adcInicioDay?.current?.[0]||null);
    refreshIfVisible();
  },{once:true});
})();
