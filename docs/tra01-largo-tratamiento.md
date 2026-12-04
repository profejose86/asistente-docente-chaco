# TRA-01 · Enfermedad por largo tratamiento

Implementación local autorizada el 03/12/2026, exclusivamente para la clave histórica `Enfermedad de largo tratamiento`. El encabezado visible usa «Enfermedad por largo tratamiento». Se conserva el resto del Explorador y los formularios existentes. No se hicieron operaciones Git ni publicación como parte de esta tarea.

## Integración

`mis-tramites2.js` deriva sólo este motivo a `adcLongTreatment.open()`. `largo-tratamiento.js` organiza gestiones, cargos por institución y requisitos; `largo-tratamiento.css` monta el seguimiento a la izquierda del contenido sin mover las hojas originales. En celular el seguimiento se apila antes del formulario.

`adcTra01Panel.ensure` acepta un adaptador opcional `workflow` con `steps`, `status`, `toggle`, `open` y `notice`. Sin ese adaptador mantiene el recorrido compartido anterior. La instancia de largo tratamiento no escribe los pasos de ejemplo ni el contexto global de enfermedad común. Se reutilizan los íconos, renderizado y barra verde estilo Vista de TRA-01, incluyendo movimiento reducido. Los estilos compartidos admiten el nuevo contenedor.

## Datos y conservación

La clave `adc_tra01_largo_v1` usa `adcUserStorage`; su clasificación existente es «sólo local» y `syncable(key)` debe ser falso. No se modificó el servicio de almacenamiento ni Supabase. Cada registro contiene UUID local, fecha de creación, modalidad, identificadores de cargos, revista corregida únicamente para la gestión, inclusión de candidatos, confirmaciones y declaración de presentación. No hay carga de archivos, diagnósticos, textos clínicos ni historias médicas.

Primera solicitud y continuidad crean registros separados conservando anteriores; consultar permite retomar el seleccionado o registrar el seguimiento declarado de una solicitud externa. No consulta SIE. Se conservan hasta 100 registros y se muestran los diez últimos en el panel lateral. Un fallo de escritura restaura el estado anterior y se informa; una copia ilegible no se sobrescribe. Un cambio de cuenta invalida y oculta el modelo.

La revista se toma inicialmente de cada cargo. No se escribe el perfil ni se agrupan situaciones distintas en una categoría. Cambiar cargos o revista retira la declaración de presentación y exige revisar la preparación de formularios nuevamente. No se evalúan derechos, antigüedad legal ni duración de la licencia.

## Fuentes y alcance

Fuente administrativa consultada en Fase 0: [Instructivo Docente de Reconocimientos Médicos, ELE Chaco](https://ele.chaco.gob.ar/pluginfile.php/1195572/mod_resource/content/2/Instructivo%20Docente%20Reconocimientos%20Medicos.pdf), páginas 4–8. Consulta 03/12/2026; fecha de emisión y vigencia operativa no confirmadas.

El certificado actualizado se identifica como obligatorio en ese instructivo, con la salvedad de vigencia visible. La documentación médica respaldatoria es condicional en su contenido concreto. El procedimiento distingue comunicación docente, inicio institucional, parte docente en SIE y evaluación médica. Las acciones en SIE son externas a ADC y sólo se confirman manualmente.

OL-01, DJ-01, DJ-02 y SR-01 se muestran con código y denominación del catálogo, como candidatos pendientes de verificación de obligatoriedad. La nota no tiene generador específico. Confirmar «mi institución me lo solicitó» incorpora una tarea personal sin convertirla en obligación normativa verificada. No se infiere «No corresponde» de una casilla desmarcada, ni se aplican al motivo los requisitos de la prórroga del artículo 347.

## Estados y salidas

El progreso empieza en cero y cuenta cargos revisados, tareas documentadas y candidatos incorporados por el docente. No cuenta candidatos todavía excluidos. Documento preparado, descarga iniciada e impresión solicitada son confirmaciones distintas, declaradas y reversibles; ninguna acredita presentación. Las salidas se delegan en los controles originales de cada formulario y conservan su validación. Si no hay una salida disponible, se informa y no se simula.

Completar tareas deja «Preparación completada · sin presentación declarada». Sólo una confirmación adicional puede establecer «Pendiente de resolución (presentación declarada)». No existe estado automático de licencia otorgada, ni inserción en DJ-02. PDF unificado, NOT-01 y TRA-02 quedan explícitamente sin activar.

## Verificación y límites

Prueba `tests/largo-tratamiento.test.cjs`: selección del motivo, cero pasos iniciales, fuentes, cargos mixtos, corrección sin mutación del perfil, apertura OL-01, separación de estados, preparación y declaración de presentación, cuota simulada, conservación al recargar, otro motivo intacto, cambio de cuenta y ausencia de adjuntos/textos clínicos. Light/Dark en 390, 768 y 1440 px sin desborde del recorrido. Regresiones de TRA-01, Mis trámites, navegación, OL-01, DJ-01 y DJ-02; 26 pruebas CI y arquitectura. Fixtures locales, sin pruebas con cuentas remotas, solicitudes oficiales ni impresión física.

Pendientes: confirmar normativa y vigencia administrativa, obligatoriedad por modalidad, pruebas de salida física y conexión futura de seguimiento. No se habilita DL-01 para largo tratamiento ni se alteran plantillas, coordenadas, MOTOR-01 o autenticación.

## Autorización de publicación

El propietario autorizó commit, git push y publicación el 03/12/2026, después de la revisión local. Se publica desde main mediante GitHub Pages; sin migraciones remotas ni cambios de autenticación. El resultado del despliegue se comprueba en GitHub Actions y build-info.json.
