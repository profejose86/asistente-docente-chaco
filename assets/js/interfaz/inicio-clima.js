// Consulta pronósticos por localidad escolar o, con permiso, por coordenadas del dispositivo.
(() => {
  'use strict';
  document.addEventListener('DOMContentLoaded', () => {
    const home = document.getElementById('adcInicio');
    if (!home) return;
    const interval = 60 * 60 * 1000, cache = new Map();
    let place = null, devicePlace = null, controller, searchController, classContext=null, contextVersion=0, lastContextKey=null, manualOverride=false;
    const advice=home.querySelector('[data-day-advice]');
    const card = document.createElement('section');
    card.id = 'adcInicioClima';
    card.className = 'adc-weather';
    card.setAttribute('aria-labelledby', 'adcClimaTitle');
    card.innerHTML = `<div class="adc-weather-head"><div><h2 id="adcClimaTitle"><span class="adc-weather-title-emoji" data-weather-title-emoji aria-hidden="true">⛅</span> El tiempo</h2><p class="adc-weather-caption">Actualización automática cada 60 minutos</p></div><span class="adc-weather-live">Pronóstico local</span></div>
      <p data-weather-place></p><div data-weather-current></div><p data-weather-status role="status" aria-live="polite"></p>
      <details data-weather-location><summary>📍 Elegir otra localidad</summary><button type="button" class="adc-weather-device" data-weather-use-device>📡 Detectar ubicación del dispositivo</button><form data-weather-search><label for="adcClimaSearch">O elegí una localidad de Chaco</label><div class="adc-weather-search"><input id="adcClimaSearch" type="search" minlength="3" maxlength="80" required autocomplete="off" placeholder="Ej.: Villa Ángela"><button>Buscar</button></div></form><p data-weather-search-status role="status"></p><div data-weather-results></div></details>
      <details data-weather-details><summary>🗓️ Ver próximas horas y 7 días</summary><h3>Próximas horas</h3><div class="adc-weather-hours" data-weather-hours></div><h3>Próximos días</h3><div data-weather-days></div></details>
      <footer><a href="https://www.smn.gob.ar/alertas" target="_blank" rel="noopener noreferrer">Consultar alertas oficiales del SMN ↗</a><small>Pronóstico: <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">Open-Meteo</a>. Las previsiones de lluvia no son alertas oficiales.</small></footer>`;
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
    const DEMO_SCENES = Object.freeze({
      sunny: { emoji: '☀️', label: 'Sol radiante', scene: 'sunny' },
      cloudy: { emoji: '☁️', label: 'Cielo nublado', scene: 'cloudy' },
      rain: { emoji: '🌧️', label: 'Lluvia en movimiento', scene: 'rain' },
      storm: { emoji: '⛈️', label: 'Tormenta eléctrica', scene: 'storm' }
    });
    const dropsMarkup = Array.from({ length: 12 }, (_, idx) => {
      const x = 6 + ((idx * 8.1) % 88);
      const delay = ((idx * 0.17) % 1.1).toFixed(2);
      const dur = (0.72 + (idx % 4) * 0.14).toFixed(2);
      return `<span class="adc-sky-drop" style="--x:${x.toFixed(1)}%;--delay:${delay}s;--dur:${dur}s"></span>`;
    }).join('');
    const line = (parent, text, className) => {const node=document.createElement('p');node.textContent=text;if(className)node.className=className;parent.append(node);};
    const visible = () => !document.hidden && !home.classList.contains('hide');
    let gustTimer = null;
    function render(entry, failed=false) {
      current.replaceChildren();
      el('[data-weather-place]').textContent = place.source==='device' ? `📍 ${place.name}` : `📍 ${place.name}, Chaco`;
      if (!entry) {
        delete card.dataset.weatherScene;
        const titleEmoji = el('[data-weather-title-emoji]');
        if (titleEmoji) titleEmoji.textContent = '⛅';
        if(advice)advice.textContent='No hay pronóstico vigente para preparar una recomendación.';
        el('[data-weather-details]').hidden=true;
        status.textContent='No se pudo obtener el pronóstico. Se volverá a intentar automáticamente.';
        return;
      }
      const {data, fetched} = entry, c = data.current, d = data.daily;
      if(advice){
        const context=classContext, location=context?.school.localidad||context?.school.locality;
        advice.textContent=place.source==='device'?(location?'Se muestra el tiempo de este dispositivo en lugar de la localidad escolar.':'No hay próxima clase con localidad; se muestra el tiempo de este dispositivo.'):!context?'Cargá tus horarios para recibir una recomendación.':!location?'Completá la localidad de tu institución en Mi perfil docente.':place.name.toLocaleLowerCase('es')!==location.trim().toLocaleLowerCase('es')?'La localidad consultada no coincide con la próxima institución.':failed||Date.now()-fetched>=interval?'Pronóstico desactualizado. Se actualizará automáticamente.':recommend(data,context);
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
      metricB.innerHTML = `🔺 Máx. <strong>${number(d.temperature_2m_max[0])} °C</strong> · 🔻 Mín. <strong>${number(d.temperature_2m_min[0])} °C</strong> · ☔ Lluvia <strong>${number(d.precipitation_probability_max[0])} %</strong>`;
      metrics.append(metricA, metricB);

      const scenesBar = document.createElement('div');
      scenesBar.className = 'adc-weather-scenes';
      scenesBar.setAttribute('role', 'group');
      scenesBar.setAttribute('aria-label', 'Probar efectos del clima');
      const chips = [
        { id: 'live', label: '🎯 Actual' },
        { id: 'sunny', label: '☀️ Sol' },
        { id: 'cloudy', label: '☁️ Nubes' },
        { id: 'rain', label: '🌧️ Lluvia' },
        { id: 'storm', label: '⛈️ Tormenta' }
      ];
      for (const chip of chips) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'adc-weather-chip';
        btn.dataset.weatherScenePick = chip.id;
        btn.setAttribute('aria-pressed', chip.id === 'live' ? 'true' : 'false');
        btn.textContent = chip.label;
        scenesBar.append(btn);
      }

      current.append(stage, metrics, scenesBar);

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

      const applyVisualScene = ({ emoji, label, scene, badge = '', pickId = null }) => {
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
        scenesBar.querySelectorAll('[data-weather-scene-pick]').forEach(btn => {
          btn.setAttribute('aria-pressed', btn.dataset.weatherScenePick === pickId ? 'true' : 'false');
        });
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

      scenesBar.addEventListener('click', event => {
        const btn = event.target.closest('[data-weather-scene-pick]');
        if (!btn) return;
        const pickId = btn.dataset.weatherScenePick;
        card.querySelectorAll('.adc-weather-hour-item.is-selected,.adc-weather-day-item.is-selected').forEach(node => node.classList.remove('is-selected'));
        if (pickId === 'live') {
          applyVisualScene({ ...liveInfo, badge: '', pickId: 'live' });
          return;
        }
        const demo = DEMO_SCENES[pickId];
        if (!demo) return;
        applyVisualScene({ ...demo, badge: `Vista animada · ${demo.label}`, pickId });
      });

      const date = new Date(fetched).toLocaleString('es-AR',{timeZone:'America/Argentina/Buenos_Aires',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});
      status.textContent=`${failed || Date.now()-fetched>=interval?'Datos desactualizados. ':''}${failed?'No se pudo actualizar. ':''}Última consulta: ${date}. Pronóstico válido a las ${c.time.slice(11,16)}.`;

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
          applyVisualScene({ ...hInfo, badge: `🕒 ${hourTime} · ${number(temp)} °C`, pickId: null });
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
        const dayLabel = new Date(day+'T12:00:00-03:00').toLocaleDateString('es-AR',{weekday:'short',day:'numeric',month:'short',timeZone:'America/Argentina/Buenos_Aires'});
        const p = document.createElement('p');
        p.className = 'adc-weather-day-item';
        p.tabIndex = 0;
        p.setAttribute('role', 'button');
        p.title = 'Tocá para previsualizar este día en el escenario animado';
        p.innerHTML = `<span class="adc-day-date">📅 ${dayLabel}</span> · <span>${dInfo.emoji} ${dInfo.label}</span> · <strong>${minT} / ${maxT} °C</strong> · <span>${d.precipitation_probability_max[i] >= 50 ? '☔' : '💧'} Lluvia ${prob} %</span>`;
        const activateDay = () => {
          card.querySelectorAll('.adc-weather-hour-item.is-selected,.adc-weather-day-item.is-selected').forEach(node => node.classList.remove('is-selected'));
          p.classList.add('is-selected');
          applyVisualScene({ ...dInfo, badge: `📅 ${dayLabel} · ${minT} / ${maxT} °C`, pickId: null });
        };
        p.addEventListener('click', activateDay);
        p.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); activateDay(); } });
        days.append(p);
      });
      el('[data-weather-details]').hidden=false;
    }
    async function load(force=false) {
      if(!place){status.textContent='Buscando automáticamente la localidad de tu próxima clase o la ubicación del dispositivo…';el('[data-weather-place]').textContent='📍 Localidad automática';current.replaceChildren();el('[data-weather-details]').hidden=true;return;}
      const key=`${place.latitude},${place.longitude}`, saved=cache.get(key);
      controller?.abort();controller=null;card.removeAttribute('aria-busy');
      if(!force&&saved&&Date.now()-saved.fetched<interval){render(saved);return;}
      const request=controller=new AbortController();
      render(saved);status.textContent=saved?'Actualizando pronóstico…':'Consultando pronóstico…';card.setAttribute('aria-busy','true');
      const timer=setTimeout(()=>request.abort(),12000);
      try {
        const url=new URL('https://api.open-meteo.com/v1/forecast');
        url.search=new URLSearchParams({latitude:place.latitude,longitude:place.longitude,current:'temperature_2m,apparent_temperature,weather_code,wind_speed_10m',hourly:'temperature_2m,precipitation_probability,weather_code',daily:'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max',forecast_days:7,timezone:'America/Argentina/Buenos_Aires'});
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
    el('[data-weather-search]').addEventListener('submit',async event=>{
      event.preventDefault();searchController?.abort();const request=searchController=new AbortController(), result=el('[data-weather-results]'), message=el('[data-weather-search-status]');result.replaceChildren();message.textContent='Buscando…';
      const timer=setTimeout(()=>request.abort(),12000);
      try {
        const url=new URL('https://geocoding-api.open-meteo.com/v1/search');url.search=new URLSearchParams({name:el('#adcClimaSearch').value.trim(),count:30,language:'es',countryCode:'AR',format:'json'});
        const response=await fetch(url,{signal:request.signal,credentials:'omit',referrerPolicy:'no-referrer'});if(!response.ok)throw Error('search');const data=await response.json();if(searchController!==request)return;
        const places=(data.results||[]).filter(p=>p.country_code==='AR'&&['Chaco','Provincia del Chaco'].includes(p.admin1)&&(!p.feature_code||p.feature_code.startsWith('PPL'))&&Number.isFinite(p.latitude)&&Number.isFinite(p.longitude));
        message.textContent=places.length?'Elegí tu localidad:':'No encontramos esa localidad en Chaco. Probá con una ciudad cercana.';
        for(const p of places){const button=document.createElement('button');button.type='button';button.textContent=`${p.name}${p.admin2?' · '+p.admin2:''}`;button.addEventListener('click',()=>{place={...p,source:'manual'};manualOverride=true;el('[data-weather-location]').open=false;el('[data-weather-details]').open=false;load();});result.append(button);}
      }catch {if(searchController===request)message.textContent='No se pudo buscar. Volvé a intentar.';}finally {clearTimeout(timer);}
    });
    // Criterio revisable: probabilidad horaria >= 50 % durante la clase => paraguas.
    function recommend(data,c){
      const indices=data.hourly.time.map((t,i)=>({t,i})).filter(({t})=>t.slice(0,10)===c.date&&t.slice(11,16)<=c.end&&t.slice(11,16)>=c.start.slice(0,2)+':00');
      if(!indices.length)return 'El pronóstico por hora no cubre todavía la fecha de tu próxima clase.';
      const rainy=indices.find(({i})=>data.hourly.precipitation_probability[i]>=50);
      return rainy?'☔ Llevá un paraguas a '+c.school.name+'. Probabilidad de lluvia '+data.hourly.precipitation_probability[rainy.i]+' % cerca de las '+rainy.t.slice(11,16)+'.':'🌤️ Para '+c.school.name+' ('+c.start+' a '+c.end+'), la probabilidad horaria de lluvia es menor al 50 %. Revisá el pronóstico antes de salir.';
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
      try{
        const url=new URL('https://geocoding-api.open-meteo.com/v1/search');
        url.search=new URLSearchParams({name:locality,count:10,language:'es',countryCode:'AR'});
        const response=await fetch(url,{signal:AbortSignal.timeout(12000),credentials:'omit',referrerPolicy:'no-referrer'});
        if(!response.ok)throw Error('geocoding');
        const data=await response.json();
        if(version!==contextVersion)return;
        const matches=(data.results||[]).filter(p=>p.country_code==='AR'&&['Chaco','Provincia del Chaco'].includes(p.admin1)&&p.name.toLocaleLowerCase('es')===locality.toLocaleLowerCase('es')&&Number.isFinite(p.latitude)&&Number.isFinite(p.longitude));
        if(matches.length===1){place={...matches[0],source:'school'};load();return;}
      }catch{
        if(version===contextVersion)status.textContent='No se pudo ubicar la localidad escolar; se intentará usar la ubicación del dispositivo.';
      }
      if(version===contextVersion)await useDeviceLocation(version);
    }
    function updateClassContext(nextContext){
      classContext=nextContext;
      const locality=(classContext?.school.localidad||classContext?.school.locality||'').trim();
      const contextKey=classContext?`${classContext.school.id||classContext.school.name}|${locality}|${classContext.date}|${classContext.start}`:'no-class';
      if(contextKey===lastContextKey){if(!manualOverride)load();return;}
      lastContextKey=contextKey;manualOverride=false;
      const version=++contextVersion;
      if(locality)useSchoolLocation(locality,version);
      else useDeviceLocation(version);
    }
    window.addEventListener('adc:inicio-class',event=>updateClassContext(event.detail));
    el('[data-weather-use-device]').addEventListener('click',()=>{manualOverride=true;useDeviceLocation(++contextVersion,true);});
    window.addEventListener('adc:account-locked',()=>{++contextVersion;classContext=null;lastContextKey=null;manualOverride=false;place=null;devicePlace=null;cache.clear();controller?.abort();controller=null;current.replaceChildren();load();if(advice)advice.textContent='Completá horarios para recibir una recomendación.';});
    const refreshIfVisible=()=>{if(visible()&&!controller)load();};
    window.adcNavigation?.onNavigate(refreshIfVisible);
    document.addEventListener('visibilitychange',refreshIfVisible);
    window.addEventListener('online',refreshIfVisible);
    setInterval(refreshIfVisible,interval);
    updateClassContext(window.adcInicioDay?.current?.[0]||null);
    refreshIfVisible();
  },{once:true});
})();
