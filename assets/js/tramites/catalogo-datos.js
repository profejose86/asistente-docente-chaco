const tramites=[["Enfermedad o lesión común", "Licencias por razones de salud", "gripe fiebre certificado", "Enfermedad o lesión común"], ["Enfermedad de largo tratamiento", "Licencias por razones de salud", "enfermedad prolongada", "Enfermedad de largo tratamiento"], ["Accidente de trabajo", "Licencias por razones de salud", "enfermedad ocupacional accidente laboral", "Enfermedad ocupacional o accidente de trabajo"], ["Gravidez y maternidad", "Licencias por razones de salud", "embarazo parto", "Gravidez y maternidad"], ["Enfermedad de un miembro del grupo familiar", "Licencias por razones de salud", "familiar enfermo cuidar", "Enfermedad de un miembro del grupo familiar"], ["Prórroga de licencia por razones de salud", "Licencias por razones de salud", "prorroga salud prorroga de licencia medica continuidad de licencia medica extension de licencia medica articulo 347 art. 347 art 347", "Prórroga de licencia por razones de salud"], ["Tareas pasivas", "Licencias por razones de salud", "", "Tareas pasivas"], ["Traslado transitorio por razones de salud", "Licencias por razones de salud", "", "Traslado transitorio por razones de salud"], ["Licencia anual", "Otras licencias", "vacaciones", "Licencia anual"], ["Adopción", "Otras licencias", "adoptar", "Adopción"], ["Asuntos particulares", "Otras licencias", "", "Asuntos particulares"], ["Causa de fuerza mayor o graves asuntos familiares", "Otras licencias", "emergencia", "Causa de fuerza mayor o graves asuntos familiares"], ["Estudio o perfeccionamiento docente", "Otras licencias", "capacitación", "Estudio o perfeccionamiento docente"], ["Representación gremial, mutual o docente", "Otras licencias", "sindicato", "Representación gremial, mutual o docente"], ["Desempeño de cargo electivo o representación política", "Otras licencias", "cargo político", "Desempeño de cargo electivo o representación política"], ["Matrimonio", "Otras licencias", "matrimonio propio casamiento boda", "Matrimonio propio"], ["Exámenes", "Otras licencias", "rendir examen parcial final", "Exámenes"], ["Incompatibilidad", "Otras licencias", "", "Incompatibilidad"], ["Ascenso de jerarquía", "Otras licencias", "ascenso", "Ascenso de jerarquía"], ["Inasistencias (justificada)", "Otras licencias", "inasistencia justificar injustificada injustificadas", "Inasistencias (justificadas)"], ["Cambio de funciones por gravidez", "Otras licencias", "embarazo", "Cambio de funciones por gravidez"], ["Donación de órganos", "Otras licencias", "donante", "Donación de órganos"], ["Licencia extraordinaria por estudios preventivos", "Otras licencias", "papanicolau colposcopia mamografia", "Licencia extraordinaria por estudios preventivos"], ["Licencias especiales", "Otras licencias", "", "Licencias especiales"], ["Licencia especial deportiva", "Otras licencias", "deporte", "Licencia especial deportiva"], ["Comité Provincial de Prevención de la Tortura", "Otras licencias", "tratos crueles", "Comité Provincial de Prevención de la Tortura"], ["Violencia de género", "Otras licencias", "", "Violencia de género"], ["Trámite jubilatorio", "Otras licencias", "jubilacion", "Trámite jubilatorio"], ["Licencia especial (aplicación Ley 7616)", "Otras licencias", "resolucion 839 7365 7063", "Licencia especial (aplicación Ley 7616)"], ["Donación de plasma sanguíneo", "Otras licencias", "", "Donación de plasma sanguíneo"], ["Violencia laboral", "Otras licencias", "acoso", "Violencia laboral"], ["Nacimiento de hijo", "Permisos", "paternidad nacimiento cónyuge conviviente", "Nacimiento de hijo (cónyuge o conviviente)"], ["Adopción del cónyuge (permiso)", "Permisos", "adopcion conyuge", "Adopción del cónyuge (permiso)"], ["Matrimonio de un hijo", "Permisos", "casamiento boda", "Matrimonio de un hijo"], ["Duelo", "Permisos", "fallecimiento muerte familiar", "Duelo"], ["Candidatos partidarios y candidatos docentes", "Permisos", "elecciones", "Candidatos partidarios y candidatos docentes"], ["Acompañamiento de alumnos a excursiones", "Permisos", "viaje escolar", "Acompañamiento de alumnos a excursiones"], ["Credo no católico", "Permisos", "religion", "Credo no católico"], ["Donación de sangre", "Permisos", "", "Donación de sangre"], ["Lactancia", "Permisos", "", "Lactancia"], ["Examen de antígeno prostático específico (PSA)", "Permisos", "prostata", "Examen de antígeno prostático específico (PSA)"], ["Natalicio", "Permisos", "cumpleaños", "Natalicio"], ["Citación judicial", "Permisos", "justicia tribunal", "Citación judicial"]];
const adcDurations={"Enfermedad o lesión común": ["Hasta 45 días corridos por año, continuos o discontinuos", "Hasta 30 días por año con antigüedad mayor a 4 meses; hasta 10 en otros casos", "Hasta 15 días por año con antigüedad mayor a 4 meses; hasta 5 en otros casos"], "Enfermedad de largo tratamiento": ["2 años con goce y 1 año al 50 %", "2 años con goce (6 meses de antigüedad) y 1 año al 50 %", "2 años con goce (designación sin término y 1 año de antigüedad) y 1 año al 50 %"], "Accidente de trabajo": ["2 años con goce y 1 año al 50 %", "2 años con goce y 1 año al 50 %", "6 meses con goce y 3 meses al 50 %"], "Gravidez y maternidad": ["180 días corridos; prórroga de 30 días corridos", "180 días corridos; prórroga de 30 días corridos", "180 días corridos; prórroga de 30 días corridos"], "Enfermedad de un miembro del grupo familiar": ["28 días por año; prórroga de 30 días por año", "10 días por año con 4 meses de antigüedad en el cargo y establecimiento", "5 días por año con 4 meses de antigüedad en el cargo y establecimiento"], "Prórroga de licencia por razones de salud": ["Según prescripción médica, por período escolar", "Según prescripción médica, por período escolar", "Según prescripción médica, por período escolar"], "Tareas pasivas": ["Según prescripción médica", "Según prescripción médica", "Según prescripción médica"], "Traslado transitorio por razones de salud": ["?", "?", "?"], "Licencia anual": ["60 días corridos por año", "60 días corridos por año", "60 días corridos por año"], "Adopción": ["180 días corridos, cualquiera sea la edad", "180 días corridos, cualquiera sea la edad", "180 días corridos, cualquiera sea la edad"], "Asuntos particulares": ["Hasta 1 año por decenio de trabajo, sin goce", "?", "?"], "Causa de fuerza mayor o graves asuntos familiares": ["Hasta 90 días por año, continuos o discontinuos, sin goce", "?", "?"], "Estudio o perfeccionamiento docente": ["Hasta 3 años", "Hasta 20 días por año con antigüedad mínima de 4 meses", "Hasta 10 días por año con antigüedad mínima de 4 meses"], "Representación gremial, mutual o docente": ["Según mandato; representación gremial con goce y mutual sin goce", "?", "?"], "Desempeño de cargo electivo o representación política": ["?", "?", "?"], "Matrimonio": ["10 días hábiles", "10 días hábiles", "2 días hábiles"], "Exámenes": ["Hasta 30 días laborables por año", "Hasta 16 días laborables por año", "No corresponde"], "Incompatibilidad": ["Hasta 3 años en toda la carrera docente, sin goce", "?", "?"], "Ascenso de jerarquía": ["Según designación", "Según designación", "Según designación"], "Cambio de funciones por gravidez": ["Según prescripción médica, para maestras y profesoras de Educación Física", "Según prescripción médica, para maestras y profesoras de Educación Física", "Según prescripción médica, para maestras y profesoras de Educación Física"], "Donación de órganos": ["Según prescripción médica", "Según prescripción médica", "Según prescripción médica"], "Licencia extraordinaria por estudios preventivos": ["1 día", "1 día", "1 día"], "Licencias especiales": ["Según designación", "Según designación", "Según designación"], "Licencia especial deportiva": ["?", "?", "?"], "Comité Provincial de Prevención de la Tortura": ["Según designación", "Según designación", "Según designación"], "Violencia de género": ["Según evaluación de la autoridad de aplicación", "Según evaluación de la autoridad de aplicación", "Según evaluación de la autoridad de aplicación"], "Trámite jubilatorio": ["?", "?", "?"], "Licencia especial (aplicación Ley 7616)": ["?", "?", "?"], "Donación de plasma sanguíneo": ["2 días por donación con constancia médica", "2 días por donación con constancia médica", "2 días por donación con constancia médica"], "Violencia laboral": ["Según el período de la Ley 2023-A, hasta el dictamen", "Según el período de la Ley 2023-A, hasta el dictamen", "Según el período de la Ley 2023-A, hasta el dictamen"], "Nacimiento de hijo": ["15 días hábiles por un hijo; 30 días hábiles por nacimiento prematuro, múltiple o con trastornos congénitos", "15 días hábiles por un hijo; 30 días hábiles por nacimiento prematuro, múltiple o con trastornos congénitos", "15 días hábiles por un hijo; 30 días hábiles por nacimiento prematuro, múltiple o con trastornos congénitos"], "Adopción del cónyuge (permiso)": ["30 días corridos; extensión de 30 días por discapacidad o enfermedad de tratamiento prolongado", "30 días corridos", "30 días corridos"], "Matrimonio de un hijo": ["5 días hábiles", "5 días hábiles", "5 días hábiles"], "Candidatos partidarios y candidatos docentes": ["Desde 24 horas después de oficializada la lista hasta 5 días después de las elecciones", "Desde 24 horas después de oficializada la lista hasta 5 días después de las elecciones", "Desde 24 horas después de oficializada la lista hasta 5 días después de las elecciones"], "Acompañamiento de alumnos a excursiones": ["?", "?", "?"], "Credo no católico": ["?", "?", "?"], "Donación de sangre": ["1 día", "1 día", "1 día"], "Lactancia": ["60 minutos durante 3 meses; prorrogable por 3 meses con prescripción médica", "60 minutos durante 3 meses; prorrogable por 3 meses con prescripción médica", "60 minutos durante 3 meses; prorrogable por 3 meses con prescripción médica"], "Examen de antígeno prostático específico (PSA)": ["1 día por año con certificado médico", "1 día por año con certificado médico", "1 día por año con certificado médico"], "Natalicio": ["1 día laborable", "1 día laborable", "1 día laborable"], "Citación judicial": ["Según citación del Poder Judicial", "Según citación del Poder Judicial", "Según citación del Poder Judicial"]};
const adcDL01Ready=new Set(["Enfermedad o lesión común", "Asuntos particulares", "Inasistencias (justificada)", "Exámenes", "Duelo"]);

// MBIT: vocabulario ampliable del catálogo. No cambia códigos ni acciones.
window.adcFormSearchMetadata={
 bd01:{keywords:['baja','causal de baja','formulario de baja','trámite de baja']},
 bd02:{keywords:['baja','disposición','disposición de baja','formulario de disposición de baja']},
 bd07:{keywords:['seguro','seguros','opción de seguros']},
 dj01:{officialName:'Declaración jurada de cargos',keywords:['declaración jurada','cargos','horarios','declaración de cargos']},
 dj02:{officialName:'Declaración jurada de licencias',keywords:['declaración jurada','licencias','licencias anteriores']},
 ol01:{officialName:'Solicitud de licencia',keywords:['solicitud de licencia','licencia','formulario de licencia','enfermedad comun','enfermedad o lesion comun','enfermedad de largo tratamiento','largo tratamiento','examen','examenes','rendir examen','atencion a familiar','atencion de familiar','familiar enfermo','prorroga de licencia','prorroga salud','articulo 347','art 347']},
 sc01:{keywords:['certificación de servicios','certificado de servicios','servicios docentes']}
};

// OL01-INT (Fase 1): clasificación documental de motivos para el Explorador de requisitos.
// Los términos de búsqueda sirven para localizar procedimientos, no para inferir obligatoriedad.
window.adcOL01ExplorerCatalog=(()=>{
 const states=Object.freeze({
  CONFIRMADO:Object.freeze({
   id:'CONFIRMADO',
   order:1,
   badge:'OL-01 confirmado',
   groupTitle:'Motivos con OL-01 confirmado',
   groupNote:'Utilización de OL-01 respaldada por documentación verificada en ADC.',
   suggestionHint:'Motivo · OL-01 confirmado'
  }),
  CONDICIONAL:Object.freeze({
   id:'CONDICIONAL',
   order:2,
   badge:'OL-01 condicional',
   groupTitle:'Motivos donde OL-01 es condicional',
   groupNote:'OL-01 corresponde únicamente cuando se cumplen las condiciones verificadas del caso.',
   suggestionHint:'Motivo · OL-01 condicional'
  }),
  PENDIENTE:Object.freeze({
   id:'PENDIENTE',
   order:3,
   badge:'Pendiente de verificación',
   groupTitle:'Motivos pendientes de verificación normativa',
   groupNote:'Sin respaldo oficial suficiente todavía para presentar OL-01 como obligatorio.',
   suggestionHint:'Motivo · verificación pendiente'
  }),
  NO_CORRESPONDE:Object.freeze({
   id:'NO_CORRESPONDE',
   order:4,
   badge:'Otros formularios (sin OL-01)',
   groupTitle:'Motivos que utilizan otros formularios',
   groupNote:'El procedimiento verificado utiliza otros formularios en lugar de OL-01.',
   suggestionHint:'Motivo · otros formularios'
  })
 });

 const entries=Object.freeze({
  'Enfermedad o lesión común':Object.freeze({
   state:'CONFIRMADO',
   summary:'Licencia ordinaria por afecciones comunes de corto plazo (hasta 45 días Titular; 30/10 Interino; 15/5 Suplente).',
   norm:'Ley 647-E · Arts. 312-A (Tit.), 332-A (Int.), 341-A (Sup.)',
   confirmedForms:Object.freeze(['DL-01','OL-01']),
   conditionalForms:Object.freeze([]),
   docs:Object.freeze(['Certificado médico','Dictamen o gestión en Reconocimientos Médicos (SIE)']),
   condition:'Uso confirmado en Nivel Superior/Terciario; confirmar alcance de OL-01 en Nivel Secundario con el establecimiento.',
   searchAliases:Object.freeze(['enfermedad comun','lesion comun','reposo medico','carpeta medica','parte medico','solicitud de licencia'])
  }),
  'Exámenes':Object.freeze({
   state:'CONFIRMADO',
   summary:'Licencia extraordinaria para rendir exámenes (Titular hasta 30 días laborables/año; Interino hasta 16 días; no corresponde a Suplente).',
   norm:'Ley 647-E · Arts. 318-F (Tit.), 333-B (Int.)',
   confirmedForms:Object.freeze(['DL-01','OL-01']),
   conditionalForms:Object.freeze([]),
   docs:Object.freeze(['Constancia oficial de examen rendido']),
   condition:'Aplica únicamente a cargos Titulares e Interinos (no corresponde a Suplentes).',
   searchAliases:Object.freeze(['licencia para rendir examenes','rendir examen','mesa de examen','examen','solicitud de licencia'])
  }),
  'Enfermedad de largo tratamiento':Object.freeze({
   state:'CONDICIONAL',
   summary:'Licencia extraordinaria por enfermedad de largo tratamiento, tanto en primera solicitud como en prórroga o continuidad.',
   norm:'Ley 647-E · Arts. 312-B (Tit.), 332-B (Int.), 341-B (Sup.)',
   confirmedForms:Object.freeze(['DL-01','DJ-01']),
   conditionalForms:Object.freeze(['OL-01']),
   docs:Object.freeze(['Nota de solicitud detallando documentación','Certificado médico','Dictamen médico — SIE']),
   condition:'OL-01 integra el relevamiento del recorrido (pendiente de validación normativa integral; verificar requisitos específicos en prórrogas).',
   searchAliases:Object.freeze(['largo tratamiento','enfermedad prolongada','prorroga largo tratamiento','continuidad salud','solicitud de licencia'])
  }),
  'Enfermedad de un miembro del grupo familiar':Object.freeze({
   state:'CONDICIONAL',
   summary:'Licencia para atención de familiar enfermo y continuidad/prórroga (Titular: 28 días + prórroga 30 días; Interino: 10 días; Suplente: 5 días).',
   norm:'Ley 647-E · Arts. 312-E (Tit.), 332-E (Int.), 341-E (Sup.)',
   confirmedForms:Object.freeze([]),
   conditionalForms:Object.freeze(['OL-01']),
   docs:Object.freeze(['Certificado médico del familiar','Datos de vínculo y grupo familiar (bloque impreso en OL-01)']),
   condition:'OL-01 incluye bloque oficial impreso para familiar enfermo; confirmar aplicación y requisitos según revista y primera solicitud o prórroga.',
   searchAliases:Object.freeze(['atencion a familiar','atencion de familiar','familiar enfermo','cuidado familiar','prorroga familiar','continuidad familiar','solicitud de licencia'])
  }),
  'Prórroga de licencia por razones de salud':Object.freeze({
   state:'CONDICIONAL',
   summary:'Solicitud o prórroga excepcional por razones de salud del docente o familiar cuando se agotan los plazos ordinarios.',
   norm:'Ley 647-E · Art. 347 · Ref. Res. MECCyT N.º 3919/2020 (vigencia a verificar)',
   confirmedForms:Object.freeze([]),
   conditionalForms:Object.freeze(['OL-01']),
   docs:Object.freeze(['Historia clínica y certificados médicos','Dictamen de Junta Médica / SIE','Antecedente de licencias anteriores']),
   condition:'Trámite excepcional sujeto a verificación de vigencia de la Res. 3919/2020 y al circuito vigente en SGT/SIE.',
   searchAliases:Object.freeze(['prorroga','prorroga excepcional','solicitud excepcional salud','prorroga de licencia medica','prorroga o continuidad de licencia medica','continuidad de licencia medica','extension de licencia medica','articulo 347','art. 347','art 347','347','3919','resolucion 3919','solicitud de licencia'])
  }),
  'Inasistencias (justificada)':Object.freeze({
   state:'NO_CORRESPONDE',
   summary:'Inasistencia justificada (no constituye licencia; posee tope anual propio según situación de revista).',
   norm:'Ley 647-E · Arts. 323 (Tit.), 336 (Int.), 345 (Sup.)',
   confirmedForms:Object.freeze(['DL-01']),
   conditionalForms:Object.freeze([]),
   docs:Object.freeze([]),
   condition:'No utiliza OL-01. Se tramita mediante el recorrido guiado de DL-01.',
   searchAliases:Object.freeze(['inasistencia justificada','inasistencias justificadas','falta justificada','dia particular','inasistencia injustificada','inasistencias injustificadas','inasistencias (injustificada)','inasistencias (injustificadas)','injustificada','injustificadas'])
  }),
  'Cambio de funciones por gravidez':Object.freeze({
   state:'NO_CORRESPONDE',
   summary:'Cambio transitorio de funciones por embarazo para docentes de Educación Física.',
   norm:'Ley 647-E · Arts. 312-D (Tit.), 332-D (Int.), 341-D (Sup.)',
   confirmedForms:Object.freeze(['CF-01']),
   conditionalForms:Object.freeze([]),
   docs:Object.freeze(['Prescripción médica y constancia obstétrica']),
   condition:'No utiliza OL-01. Corresponde formulario CF-01.',
   searchAliases:Object.freeze(['cambio de funciones','gravidez','cf-01'])
  }),
  'Tareas pasivas':Object.freeze({
   state:'NO_CORRESPONDE',
   summary:'Asignación transitoria de tareas pasivas por razones de salud según prescripción médica.',
   norm:'Ley 647-E · Arts. 312 / 332 / 341',
   confirmedForms:Object.freeze(['CF-01']),
   conditionalForms:Object.freeze([]),
   docs:Object.freeze(['Prescripción médica y evaluación de Reconocimientos Médicos']),
   condition:'No utiliza OL-01. Procedimiento específico distinto a una solicitud de licencia ordinaria.',
   searchAliases:Object.freeze(['tarea pasiva','cambio de tareas'])
  }),
  'Traslado transitorio por razones de salud':Object.freeze({
   state:'NO_CORRESPONDE',
   summary:'Solicitud de traslado transitorio a otra unidad educativa por motivos de salud.',
   norm:'Ley 647-E · Art. 310 / normativa de traslados',
   confirmedForms:Object.freeze(['Solicitud de Traslado Transitorio']),
   conditionalForms:Object.freeze([]),
   docs:Object.freeze(['Documentación médica respaldatoria']),
   condition:'No utiliza OL-01. Cuenta con formulario propio de Solicitud de Traslado Transitorio en el catálogo.',
   searchAliases:Object.freeze(['traslado transitorio','traslado por salud','tratamiento fuera de localidad'])
  }),
  'Accidente de trabajo':Object.freeze({
   state:'PENDIENTE',
   summary:'Licencia por enfermedad profesional/ocupacional o accidente de trabajo.',
   norm:'Ley 647-E · Arts. 312-C (Tit.), 332-C (Int.), 341-C (Sup.)',
   confirmedForms:Object.freeze([]),
   conditionalForms:Object.freeze([]),
   docs:Object.freeze(['Denuncia de accidente / intervención de ART o Reconocimientos Médicos']),
   condition:'Asociación con OL-01 pendiente de verificación normativa; no se muestra como obligatorio.',
   searchAliases:Object.freeze(['enfermedad profesional','enfermedad ocupacional','art','accidente laboral'])
  }),
  'Gravidez y maternidad':Object.freeze({
   state:'PENDIENTE',
   summary:'Licencia ordinaria por gravidez y maternidad (180 días corridos y eventual prórroga de 30 días).',
   norm:'Ley 647-E · Arts. 312-D (Tit.), 332-D (Int.), 341-D (Sup.)',
   confirmedForms:Object.freeze([]),
   conditionalForms:Object.freeze([]),
   docs:Object.freeze(['Certificado obstétrico con fecha probable de parto / acta de nacimiento']),
   condition:'Asociación con OL-01 pendiente de verificación normativa.',
   searchAliases:Object.freeze(['maternidad','embarazo','parto'])
  }),
  'Adopción':Object.freeze({
   state:'PENDIENTE',
   summary:'Licencia extraordinaria por guarda con fines de adopción (180 días corridos).',
   norm:'Ley 647-E · Arts. 312-D bis / 332-D / 341-D',
   confirmedForms:Object.freeze([]),
   conditionalForms:Object.freeze([]),
   docs:Object.freeze(['Constancia judicial de guarda con fines de adopción']),
   condition:'Asociación con OL-01 pendiente de verificación normativa.',
   searchAliases:Object.freeze(['adopcion','guarda adoptiva'])
  }),
  'Matrimonio':Object.freeze({
   state:'PENDIENTE',
   summary:'Licencia extraordinaria por matrimonio del docente (10 días hábiles Titular/Interino; 2 días hábiles Suplente).',
   norm:'Ley 647-E · Arts. 318-A (Tit.), 333-A (Int.), 342-A (Sup.)',
   confirmedForms:Object.freeze([]),
   conditionalForms:Object.freeze([]),
   docs:Object.freeze(['Acta o certificado de matrimonio']),
   condition:'Asociación con OL-01 pendiente de verificación normativa; no se presenta como obligatorio.',
   searchAliases:Object.freeze(['matrimonio','matrimonio del docente','casamiento','boda'])
  }),
  'Asuntos particulares':Object.freeze({
   state:'PENDIENTE',
   summary:'Licencia extraordinaria sin goce de haberes por asuntos particulares (Titular: hasta 1 año por decenio).',
   norm:'Ley 647-E · Art. 318-B (Titular)',
   confirmedForms:Object.freeze(['DL-01']),
   conditionalForms:Object.freeze([]),
   docs:Object.freeze([]),
   condition:'DL-01 está configurado para Titular; la exigencia de OL-01 permanece pendiente de verificación.',
   searchAliases:Object.freeze(['asunto particular','sin goce de haberes'])
  }),
  'Causa de fuerza mayor o graves asuntos familiares':Object.freeze({
   state:'PENDIENTE',
   summary:'Licencia extraordinaria sin goce por fuerza mayor o grave asunto de familia (Titular: hasta 90 días/año).',
   norm:'Ley 647-E · Art. 318-C (Titular)',
   confirmedForms:Object.freeze([]),
   conditionalForms:Object.freeze([]),
   docs:Object.freeze([]),
   condition:'Asociación con OL-01 pendiente de verificación normativa.',
   searchAliases:Object.freeze(['fuerza mayor','grave asunto de familia','familiar'])
  }),
  'Violencia de género':Object.freeze({
   state:'PENDIENTE',
   summary:'Licencia especial por violencia de género con resguardo de confidencialidad.',
   norm:'Ley 647-E · Arts. 318-L (Tit.), 333-H (Int.), 342-G (Sup.)',
   confirmedForms:Object.freeze([]),
   conditionalForms:Object.freeze([]),
   docs:Object.freeze(['Constancia de autoridad competente según protocolo vigente']),
   condition:'Procedimiento con resguardo especial; asociación con OL-01 pendiente de verificación.',
   searchAliases:Object.freeze(['violencia de genero'])
  }),
  'Violencia laboral':Object.freeze({
   state:'PENDIENTE',
   summary:'Licencia especial por violencia laboral hasta el dictamen correspondiente (Ley 2023-A).',
   norm:'Ley 647-E · Arts. 318-O / 333-K / 342-J · Ley 2023-A',
   confirmedForms:Object.freeze([]),
   conditionalForms:Object.freeze([]),
   docs:Object.freeze(['Constancia de actuación conforme Ley 2023-A']),
   condition:'Asociación con OL-01 pendiente de verificación normativa.',
   searchAliases:Object.freeze(['violencia laboral','acoso laboral'])
  }),
  'Estudio o perfeccionamiento docente':Object.freeze({
   state:'PENDIENTE',
   summary:'Licencia extraordinaria por estudio, becas o perfeccionamiento docente (con/sin goce según revista).',
   norm:'Ley 647-E · Arts. 318-H / 333-D / 342-B',
   confirmedForms:Object.freeze([]),
   conditionalForms:Object.freeze([]),
   docs:Object.freeze(['Constancia de inscripción, beca o actividad de perfeccionamiento']),
   condition:'Asociación con OL-01 pendiente de verificación normativa.',
   searchAliases:Object.freeze(['estudio','perfeccionamiento','capacitacion','concursos de oposicion'])
  }),
  'Representación gremial, mutual o docente':Object.freeze({
   state:'PENDIENTE',
   summary:'Licencia extraordinaria por mandato gremial (con goce) o representación mutual/docente (sin goce).',
   norm:'Ley 647-E · Art. 318-D (Titular)',
   confirmedForms:Object.freeze([]),
   conditionalForms:Object.freeze([]),
   docs:Object.freeze(['Certificación de mandato de la entidad gremial o mutual']),
   condition:'Asociación con OL-01 pendiente de verificación normativa.',
   searchAliases:Object.freeze(['gremial','sindicato','mutual','representacion docente'])
  }),
  'Desempeño de cargo electivo o representación política':Object.freeze({
   state:'PENDIENTE',
   summary:'Licencia extraordinaria sin goce por desempeño de cargos electivos o de representación política.',
   norm:'Ley 647-E · Arts. 318-E (Tit.), 333-F (Int.), 342-D (Sup.)',
   confirmedForms:Object.freeze([]),
   conditionalForms:Object.freeze([]),
   docs:Object.freeze(['Norma o diploma de designación en el cargo']),
   condition:'Asociación con OL-01 pendiente de verificación normativa.',
   searchAliases:Object.freeze(['cargo electivo','cargo politico','funcion publica'])
  }),
  'Incompatibilidad':Object.freeze({
   state:'PENDIENTE',
   summary:'Licencia extraordinaria sin goce por incompatibilidad horaria o desempeño en otra jurisdicción (Titular: hasta 3 años).',
   norm:'Ley 647-E · Art. 318-I (Titular)',
   confirmedForms:Object.freeze(['DJ-01']),
   conditionalForms:Object.freeze([]),
   docs:Object.freeze(['Declaración Jurada de Cargos (DJ-01) y constancia del otro cargo']),
   condition:'Asociación con OL-01 pendiente de verificación normativa.',
   searchAliases:Object.freeze(['incompatibilidad','otra jurisdiccion'])
  }),
  'Trámite jubilatorio':Object.freeze({
   state:'PENDIENTE',
   summary:'Licencia extraordinaria con goce tras 60 días hábiles de iniciado el trámite jubilatorio por SGT.',
   norm:'Ley 647-E · Arts. 318-M (Tit.), 333-I (Int.), 342-H (Sup.)',
   confirmedForms:Object.freeze([]),
   conditionalForms:Object.freeze([]),
   docs:Object.freeze(['Constancia de actuación en SGT (>60 días hábiles)']),
   condition:'Procedimiento específico por SGT; asociación con OL-01 pendiente de verificación.',
   searchAliases:Object.freeze(['jubilacion','tramite jubilatorio','sgt'])
  }),
  'Nacimiento de hijo':Object.freeze({
   state:'PENDIENTE',
   summary:'Permiso con goce por nacimiento de hijo del cónyuge o conviviente (15 días hábiles; 30 en casos especiales).',
   norm:'Ley 647-E · Arts. 320-A (Tit.), 334-A (Int.), 343-A (Sup.)',
   confirmedForms:Object.freeze([]),
   conditionalForms:Object.freeze([]),
   docs:Object.freeze(['Partida o certificado de nacimiento']),
   condition:'Es un permiso del Estatuto; asociación con OL-01 pendiente de verificación.',
   searchAliases:Object.freeze(['nacimiento','paternidad','permiso nacimiento'])
  }),
  'Donación de sangre':Object.freeze({
   state:'PENDIENTE',
   summary:'Permiso con goce de 1 día coincidente con la donación de sangre.',
   norm:'Ley 647-E · Arts. 320-C (Tit.), 334-B (Int.), 343-B (Sup.)',
   confirmedForms:Object.freeze([]),
   conditionalForms:Object.freeze([]),
   docs:Object.freeze(['Constancia de donación emitida por centro hemoterápico']),
   condition:'Permiso del Estatuto; asociación con OL-01 pendiente de verificación.',
   searchAliases:Object.freeze(['donacion de sangre','donar sangre','hemoterapia'])
  }),
  'Lactancia':Object.freeze({
   state:'PENDIENTE',
   summary:'Permiso de reducción horaria de 60 minutos diarios por lactancia (3 meses, prorrogable 3 meses con prescripción).',
   norm:'Ley 647-E · Arts. 320-D (Tit.), 334-C (Int.), 343-C (Sup.)',
   confirmedForms:Object.freeze([]),
   conditionalForms:Object.freeze([]),
   docs:Object.freeze(['Partida de nacimiento (y prescripción médica si solicita prórroga)']),
   condition:'Es un permiso de reducción horaria; asociación con OL-01 pendiente de verificación.',
   searchAliases:Object.freeze(['lactancia','hora de lactancia','amamantar'])
  }),
  'Matrimonio de un hijo':Object.freeze({
   state:'PENDIENTE',
   summary:'Permiso con goce de 5 días hábiles por matrimonio de un hijo.',
   norm:'Ley 647-E · Arts. 320-E (Tit.), 334-D (Int.), 343-D (Sup.)',
   confirmedForms:Object.freeze([]),
   conditionalForms:Object.freeze([]),
   docs:Object.freeze(['Acta de matrimonio del hijo/a']),
   condition:'Permiso del Estatuto; asociación con OL-01 pendiente de verificación.',
   searchAliases:Object.freeze(['matrimonio hijo','casamiento hijo','boda hijo'])
  }),
  'Duelo':Object.freeze({
   state:'NO_CORRESPONDE',
   summary:'Permiso por fallecimiento de familiar (8, 2 o 1 días laborables/hábiles según grado de parentesco y situación de revista).',
   norm:'Ley 647-E · Arts. 320-F (Tit.), 334-E (Int.), 343-E (Sup.)',
   confirmedForms:Object.freeze(['Nota','DL-01','DJ-02']),
   conditionalForms:Object.freeze([]),
   docs:Object.freeze(['Copia de Certificado de Defunción']),
   condition:'Recorrido paso a paso configurado en ADC: Nota Solicitud de Licencia de Duelo, DL-01, DJ-02 y copia del Certificado de Defunción.',
   searchAliases:Object.freeze(['duelo','duelo familiar','fallecimiento','sepelio','certificado de defuncion','certificado de difuncion'])
  }),
  'Natalicio':Object.freeze({
   state:'PENDIENTE',
   summary:'Permiso con goce de 1 día laborable por natalicio del docente.',
   norm:'Ley 647-E · Arts. 320-H (Tit.), 334-I (Int.), 343-H (Sup.)',
   confirmedForms:Object.freeze([]),
   conditionalForms:Object.freeze([]),
   docs:Object.freeze([]),
   condition:'Permiso de 1 día; asociación con OL-01 pendiente de verificación.',
   searchAliases:Object.freeze(['natalicio','cumpleanos','cumpleaños'])
  }),
  'Citación judicial':Object.freeze({
   state:'PENDIENTE',
   summary:'Permiso con goce por citación del Poder Judicial.',
   norm:'Ley 647-E · Arts. 320-I (Tit.), 334-J (Int.), 343-J (Sup.)',
   confirmedForms:Object.freeze([]),
   conditionalForms:Object.freeze([]),
   docs:Object.freeze(['Cédula de citación judicial y constancia de comparecencia']),
   condition:'Permiso del Estatuto; asociación con OL-01 pendiente de verificación.',
   searchAliases:Object.freeze(['citacion judicial','juzgado','tribunal','audiencia'])
  }),
  'Licencia extraordinaria por estudios preventivos':Object.freeze({
   state:'PENDIENTE',
   summary:'Licencia extraordinaria con goce de 1 día para estudios preventivos (PAP, colposcopía, mamografía).',
   norm:'Ley 647-E · Arts. 318-G (Tit.), 333-C (Int.), 342-C (Sup.)',
   confirmedForms:Object.freeze([]),
   conditionalForms:Object.freeze([]),
   docs:Object.freeze(['Constancia médica de realización del estudio']),
   condition:'Asociación con OL-01 pendiente de verificación normativa.',
   searchAliases:Object.freeze(['controles preventivos','estudios preventivos','papanicolau','mamografia','colposcopia'])
  }),
  'Examen de antígeno prostático específico (PSA)':Object.freeze({
   state:'PENDIENTE',
   summary:'Permiso con goce de 1 día por año para control preventivo PSA con certificado médico.',
   norm:'Ley 647-E · Arts. 320-G (Tit.), 334-H (Int.), 343-G (Sup.)',
   confirmedForms:Object.freeze([]),
   conditionalForms:Object.freeze([]),
   docs:Object.freeze(['Certificado médico / constancia de estudio']),
   condition:'Permiso del Estatuto; asociación con OL-01 pendiente de verificación.',
   searchAliases:Object.freeze(['psa','antigeno prostatico','prostata','controles preventivos'])
  }),
  'Donación de órganos':Object.freeze({
   state:'PENDIENTE',
   summary:'Licencia extraordinaria con goce por donación de órganos según prescripción médica.',
   norm:'Ley 647-E · Art. 318-J (Tit., Int. y Sup.)',
   confirmedForms:Object.freeze([]),
   conditionalForms:Object.freeze([]),
   docs:Object.freeze(['Prescripción y constancia médica']),
   condition:'Asociación con OL-01 pendiente de verificación normativa.',
   searchAliases:Object.freeze(['donacion de organos','donante de organos','trasplante'])
  }),
  'Donación de plasma sanguíneo':Object.freeze({
   state:'PENDIENTE',
   summary:'Licencia extraordinaria con goce de 2 días por donación de plasma sanguíneo.',
   norm:'Ley 647-E · Arts. 318-N (Tit.), 333-J (Int.), 342-I (Sup.)',
   confirmedForms:Object.freeze([]),
   conditionalForms:Object.freeze([]),
   docs:Object.freeze(['Constancia médica de donación de plasma']),
   condition:'Asociación con OL-01 pendiente de verificación normativa.',
   searchAliases:Object.freeze(['donacion de plasma','donar plasma','plasmaferesis'])
  })
 });

 function resolve(reason){
  if(entries[reason])return entries[reason];
  const dlReady=typeof adcDL01Ready!=='undefined'&&adcDL01Ready.has(reason);
  return Object.freeze({
   state:'PENDIENTE',
   summary:'Procedimiento contemplado en el catálogo de licencias y permisos docentes.',
   norm:'Ley 647-E · Estatuto del Docente del Chaco (encuadre específico a confirmar)',
   confirmedForms:Object.freeze(dlReady?['DL-01']:[]),
   conditionalForms:Object.freeze([]),
   docs:Object.freeze([]),
   condition:'Asociación con OL-01 pendiente de verificación normativa; no se presenta como obligatorio.',
   searchAliases:Object.freeze([])
  });
 }

 function forForm(formId){
  if(formId!=='ol01')return [];
  return Object.keys(entries)
   .filter(reason=>entries[reason].state==='CONFIRMADO'||entries[reason].state==='CONDICIONAL')
   .sort((a,b)=>states[entries[a].state].order-states[entries[b].state].order);
 }

 return Object.freeze({states,entries,resolve,forForm});
})();
