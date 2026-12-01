# Agenda docente por niveles (2026)

Fuente: https://dirdocumentacion.educacion.chaco.gob.ar/calendario_escolar_2026/

Se incorporan los cronogramas de Inicial, Primario, Secundario y Superior publicados en esa página. `assets/datos/calendario-escolar-2026.js` contiene transcripciones de actividades con fecha, nivel, categoría y referencia al PDF/página. Incluye los feriados y días no laborables del calendario general (Resolución 7/26, página 85). La revisión inicial corresponde al 01/12/2026. Los SHA-256 de los ocho documentos consultados se conservan para identificar la versión fuente.

Las modificaciones de la Resolución 945/26, Anexo II, se aplican al cronograma de Secundario. La Resolución 1027/26 establece el turno de marzo del 11 al 13. La Resolución 1433/26 incorpora mesas de estudiantes terminales de quinto año del 6 al 8 de abril y del 4 al 6 de mayo. No se generalizan a todos los docentes las efemérides restringidas a escuelas de gestión comunitaria indígena.

La fuente base de Secundario indica `16-10` para una actividad de abril. Se conserva como pendiente de aclaración, sin invertir las fechas ni inventar un intervalo. Las actividades mensuales o sin día preciso se muestran aparte. Los PDF oficiales enlazados permiten consultar la redacción completa y sus condiciones.

`assets/js/calendario/niveles.js` se carga al cierre de `index.html`, después del editor, y agrega los controles en `DOMContentLoaded` para no desplazar los índices históricos `base-*`. Reutiliza `adcCalFor`, `adcCalendarOpen`, la vista mensual y la agenda diaria. La selección es múltiple y empieza vacía cuando no existe preferencia guardada. Cada actividad identifica su nivel; los feriados generales se muestran una sola vez al seleccionar cualquier nivel.

La clave `adc_calendar_levels_v1` usa `adcUserStorage`: es una preferencia **sólo local**, aislada por cuenta, excluida de sincronización remota por la clasificación genérica existente. Su formato es `{levels: [id], institutional: boolean}`. No se modifica `adc_calendar_2026_personal_v1`; notas y etiquetas conservan su almacenamiento y sincronización actuales. El evento de bloqueo de cuenta limpia la selección en memoria mientras la guardia de sesión completa la recarga.

El calendario institucional anterior del IES San Fernando Rey se conserva en `adcCalEvents`; puede agregarse explícitamente al elegir Superior. Los calendarios provinciales no se convierten en cobertura completa de una institución. Esta incorporación no cambia la lógica de solicitud/presentación de licencias ni interpreta una actividad escolar como cierre o asueto.

La revisión diaria se ejecuta con la publicación de Pages a las **10:00 UTC / 07:00 de Argentina**, todos los días, además de cada publicación manual o por push. GitHub Actions puede demorar el comienzo. `tools/revisar-calendario.cjs` compara el índice completo de PDF y los SHA-256 de los ocho documentos incorporados. Detecta documentos nuevos, retirados y cambios binarios; no interpreta automáticamente nuevos textos o resoluciones. Se mantiene la agenda comprobada hasta revisar e incorporar sus modificaciones. No se envían datos personales a la fuente.

El resultado de cada comprobación se agrega al artefacto publicado en `assets/datos/calendario-revision-2026.json`; no se comitea un estado nuevo cada día ni se escribe en Supabase. Agenda muestra hora de comprobación, cambios pendientes, errores de acceso y una advertencia si el último informe tiene más de 36 horas. El resumen del workflow incluye los mismos conteos. Si una fuente falla, se publica el aviso conservando el calendario válido; un fallo del proceso de construcción impide reemplazar la publicación anterior.

Verificación local: `node --test tests/calendario-niveles.test.cjs tests/dl01-interfaz.test.cjs`, además de `npm run architecture:check`. Incluye fechas civiles, rectificaciones, multiselección, persistencia, conservación de notas, cambio de mes y pantalla móvil. No acredita pruebas con una cuenta remota ni publicación nueva.
