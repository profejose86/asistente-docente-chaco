// Pronóstico público: no envía datos del perfil ni solicita geolocalización.
(() => {
  'use strict';
  document.addEventListener('DOMContentLoaded', () => {
    const home = document.getElementById('adcInicio');
    if (!home) return;
    const interval = 30 * 60 * 1000, cache = new Map();
    let place = null, controller, searchController, classContext=null, contextVersion=0;
    const advice=home.querySelector('[data-day-advice]');
    const card = document.createElement('section');
    card.id = 'adcInicioClima';
    card.className = 'adc-weather';
    card.setAttribute('aria-labelledby', 'adcClimaTitle');
    card.innerHTML = `<div class="adc-weather-head"><h2 id="adcClimaTitle">El tiempo</h2><button type="button" data-weather-refresh>Actualizar</button></div>
      <p data-weather-place></p><div data-weather-current></div><p data-weather-status role="status" aria-live="polite"></p>
      <details data-weather-location><summary>Cambiar localidad</summary><form data-weather-search><label for="adcClimaSearch">Localidad de Chaco</label><div class="adc-weather-search"><input id="adcClimaSearch" type="search" minlength="3" maxlength="80" required autocomplete="off" placeholder="Ej.: Villa Ángela"><button>Buscar</button></div></form><p data-weather-search-status role="status"></p><div data-weather-results></div></details>
      <details data-weather-details><summary>Ver próximas horas y 7 días</summary><h3>Próximas horas</h3><div class="adc-weather-hours" data-weather-hours></div><h3>Próximos días</h3><div data-weather-days></div></details>
      <footer><a href="https://www.smn.gob.ar/alertas" target="_blank" rel="noopener noreferrer">Consultar alertas oficiales del SMN ↗</a><small>Pronóstico: <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">Open-Meteo</a>. Las previsiones de lluvia no son alertas oficiales.</small></footer>`;
    (home.querySelector('[data-day-weather]')||home).append(card);
    const el = selector => card.querySelector(selector);
    const status = el('[data-weather-status]'), current = el('[data-weather-current]');
    const number = value => Number.isFinite(value) ? Math.round(value).toLocaleString('es-AR') : '—';
    const condition = code => code===0?'Despejado':code<=3?'Parcialmente nublado':code<=48?'Niebla':code<=57?'Llovizna':code<=67?'Lluvia':code<=77?'Nieve':code<=82?'Chaparrones':code<=86?'Nieve':code>=95?'Tormentas':'Sin descripción';
    const line = (parent, text, className) => {const node=document.createElement('p');node.textContent=text;if(className)node.className=className;parent.append(node);};
    const visible = () => !document.hidden && !home.classList.contains('hide');
    function render(entry, failed=false) {
      current.replaceChildren();
      el('[data-weather-place]').textContent = `${place.name}, Chaco`;
      if (!entry) {if(advice)advice.textContent='No hay pronóstico vigente para preparar una recomendación.';el('[data-weather-details]').hidden=true;status.textContent='No se pudo obtener el pronóstico. Podés volver a intentar con Actualizar.';return;}
      const {data, fetched} = entry, c = data.current, d = data.daily;
      if(advice){
        const context=classContext, location=context?.school.localidad||context?.school.locality;
        advice.textContent=!context?'Carg? tus horarios para recibir una recomendación.':!location?'Completá la localidad de tu institución en Mi perfil docente.':place.name.toLocaleLowerCase('es')!==location.trim().toLocaleLowerCase('es')?'La localidad consultada no coincide con la próxima institución.':failed||Date.now()-fetched>=interval?'Pron?stico desactualizado. Actualizalo antes de preparar tu salida.':recommend(data,context);
      }
      line(current, `${number(c.temperature_2m)} °C`, 'adc-weather-temperature');
      line(current, condition(c.weather_code));
      line(current, `Sensación ${number(c.apparent_temperature)} °C · Viento ${number(c.wind_speed_10m)} km/h`);
      line(current, `Máx. ${number(d.temperature_2m_max[0])} °C · Mín. ${number(d.temperature_2m_min[0])} °C · Lluvia ${number(d.precipitation_probability_max[0])} %`);
      const date = new Date(fetched).toLocaleString('es-AR',{timeZone:'America/Argentina/Buenos_Aires',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});
      status.textContent=`${failed || Date.now()-fetched>=interval?'Datos desactualizados. ':''}${failed?'No se pudo actualizar. ':''}Última consulta: ${date}. Pronóstico válido a las ${c.time.slice(11,16)}.`;
      const hours=el('[data-weather-hours]'), days=el('[data-weather-days]');hours.replaceChildren();days.replaceChildren();
      let start=data.hourly.time.findIndex(time=>time>=c.time);if(start<0)start=data.hourly.time.length;
      for(let i=start;i<Math.min(start+6,data.hourly.time.length);i++)line(hours,`${data.hourly.time[i].slice(11,16)} · ${number(data.hourly.temperature_2m[i])} °C · Lluvia ${number(data.hourly.precipitation_probability[i])} %`);
      d.time.forEach((day,i)=>line(days,`${new Date(day+'T12:00:00-03:00').toLocaleDateString('es-AR',{weekday:'short',day:'numeric',month:'short',timeZone:'America/Argentina/Buenos_Aires'})} · ${condition(d.weather_code[i])} · ${number(d.temperature_2m_min[i])} / ${number(d.temperature_2m_max[i])} °C · Lluvia ${number(d.precipitation_probability_max[i])} %`));
      el('[data-weather-details]').hidden=false;
    }
    async function load(force=false) {
      if(!place){status.textContent='Seleccioná la localidad de tu institución para consultar el tiempo.';el('[data-weather-place]').textContent='Localidad pendiente';current.replaceChildren();el('[data-weather-details]').hidden=true;return;}
      const key=`${place.latitude},${place.longitude}`, saved=cache.get(key);
      controller?.abort();controller=null;card.removeAttribute('aria-busy');
      if(!force&&saved&&Date.now()-saved.fetched<interval){render(saved);return;}
      const request=controller=new AbortController();
      render(saved);status.textContent=saved?'Actualizando pronóstico…':'Consultando pronóstico…';card.setAttribute('aria-busy','true');
      const timer=setTimeout(()=>request.abort(),12000);
      try {
        const url=new URL('https://api.open-meteo.com/v1/forecast');
        url.search=new URLSearchParams({latitude:place.latitude,longitude:place.longitude,current:'temperature_2m,apparent_temperature,weather_code,wind_speed_10m',hourly:'temperature_2m,precipitation_probability',daily:'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max',forecast_days:7,timezone:'America/Argentina/Buenos_Aires'});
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
    el('[data-weather-search]').addEventListener('submit',async event=>{
      event.preventDefault();searchController?.abort();const request=searchController=new AbortController(), result=el('[data-weather-results]'), message=el('[data-weather-search-status]');result.replaceChildren();message.textContent='Buscando…';
      const timer=setTimeout(()=>request.abort(),12000);
      try {
        const url=new URL('https://geocoding-api.open-meteo.com/v1/search');url.search=new URLSearchParams({name:el('#adcClimaSearch').value.trim(),count:30,language:'es',countryCode:'AR',format:'json'});
        const response=await fetch(url,{signal:request.signal,credentials:'omit',referrerPolicy:'no-referrer'});if(!response.ok)throw Error('search');const data=await response.json();if(searchController!==request)return;
        const places=(data.results||[]).filter(p=>p.country_code==='AR'&&['Chaco','Provincia del Chaco'].includes(p.admin1)&&(!p.feature_code||p.feature_code.startsWith('PPL'))&&Number.isFinite(p.latitude)&&Number.isFinite(p.longitude));
        message.textContent=places.length?'Elegí tu localidad:':'No encontramos esa localidad en Chaco. Probá con una ciudad cercana.';
        for(const p of places){const button=document.createElement('button');button.type='button';button.textContent=`${p.name}${p.admin2?' · '+p.admin2:''}`;button.addEventListener('click',()=>{place=p;el('[data-weather-location]').open=false;el('[data-weather-details]').open=false;load();});result.append(button);}
      }catch {if(searchController===request)message.textContent='No se pudo buscar. Volvé a intentar.';}finally {clearTimeout(timer);}
    });
    // Criterio revisable: probabilidad horaria >= 50 % durante la clase => paraguas.
    function recommend(data,c){
      const indices=data.hourly.time.map((t,i)=>({t,i})).filter(({t})=>t.slice(0,10)===c.date&&t.slice(11,16)<=c.end&&t.slice(11,16)>=c.start.slice(0,2)+':00');
      if(!indices.length)return 'El pronóstico por hora no cubre todavía la fecha de tu próxima clase.';
      const rainy=indices.find(({i})=>data.hourly.precipitation_probability[i]>=50);
      return rainy?'Llevá un paraguas a '+c.school.name+'. Probabilidad de lluvia '+data.hourly.precipitation_probability[rainy.i]+' % cerca de las '+rainy.t.slice(11,16)+'.':'Para '+c.school.name+' ('+c.start+' a '+c.end+'), la probabilidad horaria de lluvia es menor al 50 %. Revisá el pronóstico antes de salir.';
    }
    window.addEventListener('adc:inicio-class',async event=>{
      const version=++contextVersion;classContext=event.detail;const locality=(classContext?.school.localidad||classContext?.school.locality||'').trim();
      if(!locality){controller?.abort();controller=null;load();if(advice)advice.textContent='Completá horarios y localidad de la institución para recibir una recomendación.';return;}
      if(place?.name.toLocaleLowerCase('es')===locality.toLocaleLowerCase('es')){load();return;}
      controller?.abort();controller=null;place=null;load();
      try{const url=new URL('https://geocoding-api.open-meteo.com/v1/search');url.search=new URLSearchParams({name:locality,count:10,language:'es',countryCode:'AR'});const response=await fetch(url,{signal:AbortSignal.timeout(12000),credentials:'omit',referrerPolicy:'no-referrer'});if(!response.ok)throw Error();const data=await response.json();if(version!==contextVersion)return;const matches=(data.results||[]).filter(p=>p.country_code==='AR'&&['Chaco','Provincia del Chaco'].includes(p.admin1)&&p.name.toLocaleLowerCase('es')===locality.toLocaleLowerCase('es')&&Number.isFinite(p.latitude)&&Number.isFinite(p.longitude));if(matches.length===1){place=matches[0];load();}else status.textContent='Confirmá la localidad usando Cambiar localidad.';}catch{if(version===contextVersion)status.textContent='No se pudo ubicar tu institución. Elegí su localidad o reintentá.';}
    });
    window.addEventListener('adc:account-locked',()=>{++contextVersion;classContext=null;place=null;cache.clear();controller?.abort();controller=null;current.replaceChildren();load();if(advice)advice.textContent='Completá horarios y localidad para recibir una recomendación.';});
    const refreshIfVisible=()=>{if(visible()&&!controller)load();};
    window.adcNavigation?.onNavigate(refreshIfVisible);
    document.addEventListener('visibilitychange',refreshIfVisible);
    window.addEventListener('online',refreshIfVisible);
    setInterval(refreshIfVisible,interval);
    refreshIfVisible();
  },{once:true});
})();
