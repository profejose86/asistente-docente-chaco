// Fixtures exclusivamente locales. No se usan en el artefacto publicado.
const NOW = '2026-12-17T10:30:00Z';
function forecast() {
  const days=Array.from({length:8},(_,i)=>new Date(Date.UTC(2026,11,16+i)).toISOString().slice(0,10));
  const times=days.flatMap(day=>Array.from({length:24},(_,hour)=>day+'T'+String(hour).padStart(2,'0')+':00'));
  return {current:{time:'2026-12-17T07:00',temperature_2m:24,apparent_temperature:25,weather_code:3,wind_speed_10m:12},
    daily:{time:days,weather_code:days.map(()=>3),temperature_2m_min:days.map(()=>19),temperature_2m_max:days.map(()=>30),precipitation_probability_max:days.map(()=>72)},
    hourly:{time:times,temperature_2m:times.map(()=>25),precipitation_probability:times.map(t=>/T0[89]:/.test(t)?72:15),weather_code:times.map(()=>3)}};
}
async function prepare(page) {
  await page.clock.install({time:new Date(NOW)});
  await page.route(/^https:\/\//,route=>route.abort());
  const state={calls:0,fail:false};
  await page.route('https://api.open-meteo.com/**',route=>{state.calls++;return state.fail?route.fulfill({status:503,body:'offline'}):route.fulfill({json:forecast()});});
  await page.route('https://geocoding-api.open-meteo.com/**',route=>{
    const name=new URL(route.request().url()).searchParams.get('name')||'Resistencia';
    return route.fulfill({json:{results:[{name,country_code:'AR',admin1:'Provincia del Chaco',feature_code:'PPL',latitude:name==='Fontana'?-27.42:-27.46,longitude:name==='Fontana'?-59.02:-58.98}]}});
  });
  return state;
}
function seed() {
  adcSetSharedField('perfilApellidos','PÉREZ');adcSetSharedField('perfilNombres','ANA MARÍA');
  adcSetSharedField('dni','30123456');inst=[];
  addInst({name:'E.E.S. N.º 76 · Institución de muestra',localidad:'Resistencia',level:'Secundario',entries:[{
    type:'asignatura',subject:'Matemática',course:'3° 1ª',revista:'Titular',turno:'Mañana',schedule:[0,0,0,2,0,0,0],
    djIntervals:[{day:3,start:'08:00',end:'08:40'},{day:3,start:'08:40',end:'09:20'}],djPeriods:[{id:'p-v60-a',desde:'2026-03-01',modo:'continua'}]
  }]});
  addInst({name:'E.E.S. de Fontana · Institución de muestra',localidad:'Fontana',level:'Secundario',entries:[{
    type:'asignatura',subject:'Álgebra y geometría',course:'2° 2ª',revista:'Interino',turno:'Mañana',schedule:[0,0,0,1,0,0,0],
    djIntervals:[{day:3,start:'09:40',end:'10:20'}],djPeriods:[{id:'p-v60-b',desde:'2026-03-01',modo:'continua'}]
  }]});
  window.dispatchEvent(new Event('adc:user-storage'));
}
module.exports={NOW,forecast,prepare,seed};
