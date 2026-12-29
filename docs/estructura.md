# Estructura y ejecución

## Fachada única vigente — decisión del 29/12/2026

Por autorización del propietario, la referencia visual válida para ADC es la fachada del sitio publicado: logo y marca ADC, navegación superior, selector de tema, notificaciones y controles de cuenta según sus permisos reales. Esta fachada se monta siempre desde `interfaz/inicio.js`, tanto en producción como en modo demo/local, sin requerir `adc-inicio=1`. Los enlaces antiguos que contienen ese parámetro siguen funcionando; `adc-inicio=0` ya no habilita una apariencia alternativa.

La cabecera histórica queda anulada como opción visible. Sus nodos originales y los controles trasladados a la fachada vigente conservan sus IDs por compatibilidad con el arranque, formularios y referencias `base-*` de ADC Studio. No se eliminan sus estilos generales ni se reescriben plantillas: las reglas existentes de `.adc-inicio-shell` ocultan la cabecera antigua y mantienen una sola navegación visible. El prototipo archivado conserva su valor histórico, no es una referencia de aceptación visual.

No se modifica la autenticación, `adc-preview`, Supabase, almacenamiento ni permisos administrativos. La demo continúa usando datos ficticios y no concede acceso a una cuenta real. Toda comparación visual debe usar la misma fachada, pantalla, perfil ficticio, tema, resolución y preferencias, sin franjas añadidas. La comparación anterior sin fachada de Inicio no acreditaba equivalencia con la sesión publicada. Ver [la referencia de fachada](inicio-fachada.md) y la regla permanente en `AGENTS.md`.

Verificación local de esta decisión: aprobaron la prueba de fachada única (URLs sin parámetro y con valores `0` / `1`, claro/oscuro, 1440 y 390 px, sin permisos Admin en demo y con la redirección de acceso conservada), navegación de Inicio, menú de cuenta, motor y regresiones F01–F04, resolución guiada y navegación principal de trámites. La batería relacionada registró 49 PASS y 3 FAIL según Node: dos fallos corresponden al caso de unicidad global de IDs y su contenedora, por el gradiente SVG `adcFlagShineCh` repetido; el tercero corresponde al desborde de OL-01 guiado a 1440 px. Ambos hallazgos se reprodujeron con el arranque anterior servido desde HEAD, sin cambiar de rama ni modificar módulos protegidos. Se documentan como pendientes, no como pruebas aprobadas. `architecture:check` y `git diff --check` aprobaron; detalles en [RESULTADOS_TESTING.md](../tests/RESULTADOS_TESTING.md). Sin commit, push, publicación ni modificación de `main` en este cambio.

## Plan maestro y seguimiento — cierre de Etapa 4 y fachada vigente (29/12/2026)

| Etapa | Alcance | Estado |
| --- | --- | --- |
| 1 | Correcciones F01–F04 y validación preventiva (incluye 1.1: contrato `domicilio` → `dj01-p2-domicilio`) | Completada (`e0e937a`) |
| 2 | Motor central de inconsistencias (`window.adcInconsistencies`) | Completada (`87bbbdd`) |
| 3 | Centro visual y tarjetas en Perfil Docente («Revisión de tus datos») | Completada (`5b63fd5`) |
| 4 | Navegación guiada y resolución de inconsistencias («Resolver», «Resolver siguiente», «Volver a revisión» / «Volver al trámite», confirmación explícita de advertencias revisables y foco) | Implementada y verificada localmente; incorporada al cierre Git autorizado en la rama de prueba junto con la fachada única. Fallos pendientes conservados en el informe. |
| 5 | Integración con otros trámites (OL-01, DJ-02, SC-01, BD-02, Exámenes y TRA-01) | Pendiente |
| 6 | Testing final, móviles físicos, fallos preexistentes DL-01/DJ-01 (`dl01-interfaz.test.cjs:174` y `dj01-casilleros.test.cjs:636`) y fallo intermitente de temporización DJ-01 (`dj01-casilleros.test.cjs` Prueba A: `fechaBtn.isVisible()` en `@media print` bajo carga concurrente) | Pendiente |

### Alcance implementado en Etapa 4

- **Archivos actualizados:** ampliados [inconsistencias.js](../assets/js/interfaz/inconsistencias.js) y [validacion-guiada.css](../assets/css/interfaz/validacion-guiada.css) sin crear otro motor, sin tocar `index.html`, `validacion-guiada.js`, `presentacion.js`, Supabase, **Duelo** ni los 10 perfiles JSON.
- **Resolución exacta (`Resolver`):** usa `fieldId`, `institutionId`, `entryId` y el contexto del motor para abrir acordeones contraídos (institución, cargo y horarios en `#profile`; acordeones de período y Hoja 2 en DJ-01, preservando `domicilio` → `dj01-p2-domicilio`; controles de DL-01). Desplaza suavemente (`auto` con `prefers-reduced-motion: reduce`), enfoca con `{ preventScroll: true }` y aplica resaltado temporal `.adc-inc-target` (pulso de 2s desactivado con movimiento reducido, oculto en `@media print`). No modifica datos automáticamente. Los casos ambiguos o sin control único editable (p. ej. `ENTRY_DUPLICATE_UID`, F04) no muestran «Resolver» y explican cómo continuar sin navegar a un campo equivocado.
- **Barra guía reutilizable (`#adcGuidanceBar`) y «Resolver siguiente»:** prioriza `error` → `warning` → `info`, excluye resueltas y revisadas válidamente, no cambia de campo mientras el docente escribe, preserva foco mediante firma determinista al revalidar, ofrece **«Volver a revisión»** o **«Volver al trámite»** (vía contrato `origin: { type: 'tramite', label, restore }` preparado para Etapa 5 sin desplegar aún el panel en otros trámites) y guarda borradores con `window.adcProfileDraft?.save?.()`.
- **Confirmación explícita:** botón **«Confirmar revisión»** únicamente en advertencias `reviewable` pendientes, con explicación previa de consecuencia y opciones **«Confirmar»** / **«Cancelar»**. Reutiliza `confirmReview()` y su invalidación automática al cambiar datos. Los errores rojos y avisos informativos no ofrecen confirmación.
- **Pruebas:** [inconsistencias-navegacion.test.cjs](../tests/inconsistencias-navegacion.test.cjs) (**7 PASS**) y regresiones de etapas 1–3 (**48 PASS**). Total: **55 PASS, 0 FAIL, 0 BLOCKED**. Detalle y capturas en [RESULTADOS_TESTING.md](../tests/RESULTADOS_TESTING.md).
- **Modo Candado:** `main` permanece en `5f4ea02`; sin commit, push ni publicación; no se inició la Etapa 5.

### Alcance implementado en Etapa 3 (referencia)

- **Módulo nuevo:** `assets/js/interfaz/inconsistencias.js` (cargado al final de `index.html` y montado como `<div id="adcInconsistencyCenter" role="region" aria-labelledby="adcInconsistencyCenterTitle">` antes de `#profile > section`, conservando intactos `presentacion.js`, `#profile > section:first-child` y los avisos históricos).
- **Estilos:** ampliado `assets/css/interfaz/validacion-guiada.css` con estilos para claro/oscuro (`html[data-theme=dark]`), íconos y etiquetas textuales de gravedad (sin depender únicamente del color), adaptación móvil (`320px`/`390px`), foco visible y exclusión en `@media print`.
- **Reutilización estricta:** consume `window.adcInconsistencies` (`revalidate()`, `getActive()`, `groupBy('institution')`, `count()`) sin duplicar reglas ni modificar el motor de Etapa 2.
- **Presentación y acciones:** resumen compacto contraído por defecto; se expande únicamente con «Ver revisión» y se contrae con «Seguir editando» o `Escape` sin alterar datos ni confirmar advertencias. En ausencia de inconsistencias muestra un mensaje discreto que no afirma completitud total ni validez normativa. Agrupa por «Datos personales y generales» y por institución/cargo, ordenando primero errores (rojo), luego advertencias (naranja, diferenciando pendientes de revisadas) y por último informaciones (azul). Indica explícitamente cuando un error impide finalizar un documento. No incluye botones reservados para la Etapa 4.
- **Mapa arquitectónico:** regenerados `docs/arquitectura-inventario.json` y `docs/arquitectura-mapa.md` con `node tools/auditar-arquitectura.cjs` (`--check` sin incidencias).
- **Verificación local:** ver detalle en [RESULTADOS_TESTING.md](../tests/RESULTADOS_TESTING.md). `tests/inconsistencias-ui.test.cjs`: **7 PASS, 0 FAIL**; suites de regresión (`motor-inconsistencias`, `perfil-validacion-preventiva`, `perfil-normal`, `dj01-validacion`, `dj01-profile-review`, `dj01-casilleros` Prueba A, `dl01-formato-hojas`, `mis-tramites2` y `arquitectura`): **41 PASS, 0 FAIL**.
- **Modo Candado:** sin cambios en `validacion-guiada.js`, navegación, otros trámites, Supabase, **Duelo**, `AGENTS.md` ni los 10 JSON originales. Sin commit, push ni publicación; `main` permanece en `5f4ea02`. No se inició la Etapa 4.

## Seguimiento maestro — Etapa 2 verificada (28/12/2026)

**Estado actual:** implementado el motor interno de inconsistencias y verificado localmente en `pruebas/validacion-laboral-etapa-1`, sobre la base `e0e937a` de las etapas 1 y 1.1. En la inspección inicial de este cierre, tanto HEAD como la rama remota seguían en `e0e937a`; los cuatro módulos, la prueba nueva y el informe de Etapa 2 estaban sin commit. Este cierre incorpora esos archivos y esta documentación a la rama de prueba mediante un commit separado de la base. El registro histórico anterior se conserva más abajo.

### Alcance implementado

El motor `window.adcInconsistencies`, también disponible como `window.adcGuidedValidation.inconsistencies`, reside en el módulo existente `assets/js/core/validacion-guiada.js`. Reutiliza los validadores F01–F04, datos del Perfil Docente y detectores de DJ-01/DL-01; no agrega otro motor visual, HTML, CSS, navegación ni un nuevo formato de respaldo. Se conservan `create`, `controls` y `createBlocking`.

Los únicos adaptadores añadidos son `getAll` / `isAcknowledged` en `dj01-conflictos.js`, `adcDJ01Guide.getIssues` en `dj01-guia.js`, y el registro de éxito o rechazo de importaciones desde `perfil/respaldos.js`. La importación mantiene sus validaciones y mensajes; un respaldo rechazado conserva los datos anteriores. Las pruebas están en [motor-inconsistencias.test.cjs](../tests/motor-inconsistencias.test.cjs) y la evidencia detallada en [RESULTADOS_TESTING.md](../tests/RESULTADOS_TESTING.md).

### Decisiones del contrato

- **Identidad y contexto:** cada registro expone `id`, `code`, `title`, `message`, `source`, `institutionId`, `entryId`, `fieldId`, `formId` y `ruleId`. No se introducen datos personales en `id`, `code`, `fieldId` ni `ruleId`. Se mantiene el contrato de domicilio de DJ-01: clave lógica `domicilio`, campo físico `dj01-p2-domicilio`.
- **Gravedad:** `severity` distingue `error`, `warning` e `info`. Los errores bloquean la finalización y no admiten confirmación como advertencias. La posibilidad de seguir editando se expresa mediante `canContinueEditing`.
- **Ciclo de vida:** `status` usa `pending`, `reviewed` y `resolved`; el bloqueo no es un estado de esa inconsistencia, sino `blocksFinalization`. La decisión documental `canFinalize(formId, context)` distingue `blocked`, `review_required` y `ready`. `canFinalize: true` indica ausencia de bloqueantes: puede coexistir con `review_required`, por lo que los consumidores futuros deben respetar también las advertencias pendientes.
- **Confirmaciones:** únicamente las advertencias revisables admiten `confirmReview`. Sólo se persisten confirmaciones explícitas en `sessionStorage`, clave `adc_inconsistencies_reviews_v1`, con aislamiento por cuenta, huella de los datos y caducidad de 24 horas. Un cambio de datos o bloqueo de cuenta invalida la confirmación; las alertas derivables no se guardan como datos del perfil ni se sincronizan con Supabase.
- **Consulta e integración:** la API ofrece consulta de activos/resueltos, contexto, filtros, agrupaciones, contadores, revalidación y decisión de salida por formulario/contexto. `inspectBackup`, `recordImportFailure`, `recordImportSuccess` y `getLastImportResult` describen los rechazos de importación sin reemplazar el perfil previo.
- **Activación acotada:** la lógica se consulta bajo demanda, además del registro de importaciones. Que exista `canFinalize` no significa que todos los botones de todos los formularios ya lo invoquen.

### Pruebas realizadas y límites

En este cierre se repitieron las verificaciones focalizadas en Chrome headless, servidor demo en loopback y servicios externos bloqueados:

| Verificación | Resultado |
| --- | --- |
| Motor de inconsistencias: contrato, severidades, ciclo de vida, confirmaciones, filtros, aislamiento documental e importaciones | 8 PASS (7 subpruebas y contenedora) |
| Regresión F01–F04, diez perfiles, importación/exportación, borradores y carga manual | 24 PASS (23 subpruebas y contenedora) |
| Validación DJ-01 | 2 PASS |
| Revisión compartida DJ-01 | 1 PASS |
| DJ-01 Casilleros, sólo Prueba A: domicilio y PDF aplanado | 1 PASS |
| Formato de hojas DL-01 | 1 PASS |
| Arquitectura | 2 PASS |
| **Total de este cierre** | **39 PASS, 0 FAIL, 0 BLOCKED**, según el contador de Node |

También se ejecutó `architecture:check` y se revisó `git diff --check`. Los diez JSON originales conservaron sus hashes. No se ejecutó toda la suite, no se verificó producción ni se certificaron dispositivos móviles físicos, impresión física o normativa externa. Los dos fallos históricos reservados para Etapa 6 no forman parte de las 39 pruebas aprobadas ni se consideran resueltos.

### Integraciones pendientes y candados

- **Etapas 3 y 4, pendientes de autorización:** tarjetas/paneles visuales, presentación de agrupaciones y contadores, acciones de revisión y conexión de la interfaz con la API. No se implementan en este cierre.
- **Etapa 5:** integración amplia de salidas y avisos de OL-01, DJ-02, SC-01, BD-02, formularios genéricos, Exámenes y recorridos TRA-01, reutilizando sus contratos y sin sustituir controles de forma indiscriminada.
- **Etapa 6:** aclarar el escenario de dos páginas de `dl01-interfaz.test.cjs:174` que obtuvo una; actualizar la expectativa histórica del resumen DJ-01 oculto, sin restaurarlo. Se conserva la evidencia previa detallada en el cierre de Etapas 1 y 1.1.
- **Modo Candado:** `main` local y remoto permanecen en `5f4ea029d518978f8f691cec58e73a1dba66dd79`; sin merge, despliegue, cambios al workflow de Pages, servicios remotos ni modificaciones del trámite de Duelo. El motor puede consultar reglas existentes de DL-01, pero no se conecta automáticamente a las acciones del recorrido de Duelo.
- **Trazabilidad:** la entrega de este cierre informa el hash del nuevo commit y verifica su igualdad con la referencia remota de [la rama de prueba](https://github.com/profejose86/asistente-docente-chaco/tree/pruebas/validacion-laboral-etapa-1). No se incluye el ZIP local de perfiles ni se inicia la Etapa 3.

## Seguimiento maestro — cierre de Etapas 1 y 1.1 (28/12/2026, registro histórico)

Esta referencia vigente del proyecto registra el cierre técnico de ambas etapas. No se localizó un archivo independiente denominado «Documento Maestro»; se conserva aquí la actualización, sin crear otro documento paralelo. La evidencia detallada, los escenarios y las limitaciones están en [RESULTADOS_TESTING.md](../tests/RESULTADOS_TESTING.md).

### Estado y trazabilidad al cierre de Etapas 1 y 1.1

- **Commit de las correcciones:** [`e0e937a`](https://github.com/profejose86/asistente-docente-chaco/commit/e0e937adb6270193bb88efbc8ccaca95c0b8d6da), `fix: validar datos laborales y vincular domicilio DJ-01`.
- **Rama de prueba local y remota:** [`pruebas/validacion-laboral-etapa-1`](https://github.com/profejose86/asistente-docente-chaco/tree/pruebas/validacion-laboral-etapa-1). El commit y su push a esta rama están completados.
- **Producción:** sin merge a `main` ni publicación en GitHub Pages. `main` permanece en `5f4ea029d518978f8f691cec58e73a1dba66dd79` al guardar este cierre.
- **Esta actualización documental:** guardada localmente en la rama de prueba, después del commit citado; no está incluida en `e0e937a`. No se hizo un nuevo commit ni push para guardarla.
- **Etapa 2:** no iniciada; requiere una nueva autorización. Los dos pendientes de Etapa 6 se conservan separados del contrato de domicilio ya resuelto.

### Resultados de Etapa 1 — correcciones y validación preventiva

| Área | Resultado comprobado |
| --- | --- |
| F01 — vigencia laboral | **PASS.** DL-01 consulta los períodos de designación, respeta altas y bajas inclusivas, contempla varios períodos y designaciones sin término y excluye cargos finalizados. La vigencia desconocida conserva el registro con aviso de revisión. |
| F02 — cantidades | **PASS.** Se rechazan respaldos con cantidades no numéricas, no finitas, negativas o fraccionarias y arreglos de horarios inválidos antes de reemplazar el perfil. DJ-01 conserva lo pendiente sin calcular NaN ni habilitar una salida final inválida. |
| F03 — fechas laborales | **PASS.** Se detectan fechas civiles inexistentes y períodos invertidos; la importación inválida conserva el perfil previo. La edición incorrecta puede mantenerse como borrador, pero bloquea la salida final. |
| F04 — identificadores | **PASS.** Se rechazan identificadores de cargos duplicados, incluso entre instituciones; no se regeneran identidades históricas y los cargos válidos mantienen selección independiente. |
| Carga manual | **PASS.** Se comprobaron valores negativos, vacíos, válidos y corrección posterior en controles reales, con pantalla de escritorio y ancho móvil emulado; sin convertir errores silenciosamente a cero ni inventar máximos legales. |

La prueba focalizada registró **24 PASS** según Node (23 subpruebas y su contenedora). Los diez perfiles originales conservaron sus hashes y aprobaron importación, exportación, conservación de horarios y generación técnica del PDF DJ-01. Con las regresiones relacionadas, el registro de Etapa 1 fue de **34 PASS y 3 FAIL preexistentes**; no se certificó toda la aplicación ni la validez normativa de los trámites.

### Resultados de Etapa 1.1 — contrato de identificadores DJ-01

Se resolvió la discrepancia del domicilio, uno de los tres fallos anteriores, sin renombrar claves históricas ni cambiar el diseño o el JSON:

- **Clave lógica definitiva de la inconsistencia:** `domicilio`.
- **Campo real de Hoja 2:** `dj01-p2-domicilio`, declarado explícitamente como `fieldId` en el resultado transitorio de validación.
- **Correspondencia:** `djValidationFieldIds` vincula ambas referencias con el mismo control DOM. La referencia completa anterior sigue funcionando; no se agrega este metadato a respaldos ni borradores.
- **Comprobación funcional:** un domicilio vacío produce un único aviso «Domicilio — Falta completar.»; «Corregir» enfoca el campo real y completarlo retira la inconsistencia.

Resultado de las pruebas focalizadas y de regresión de esta etapa: **28 PASS, 0 FAIL**, incluyendo la prueba contenedora citada. Aprobaron Prueba A de DJ-01, las dos pruebas de validación, la revisión compartida y la regresión F01–F04. También aprobaron `architecture:check` y `git diff --check`. Estos conteos incluyen pruebas repetidas entre etapas y no deben sumarse como casos únicos.

### Pendientes reservados para Etapa 6

| Pendiente | Evidencia e impacto | Acción prevista |
| --- | --- | --- |
| DL-01 — cantidad de páginas | En `tests/dl01-interfaz.test.cjs:174` se esperaba un PDF de dos páginas y se obtuvo uno. El mismo fallo se reprodujo con el código anterior; la prueba específica de formatos aprobó. Gravedad media provisional: no se demostró pérdida de materias. | Aclarar la relación entre escenario, expectativa y salida antes de certificar ese recorrido; corregir la causa comprobada, sin alterar arbitrariamente el PDF oficial. |
| DJ-01 — expectativa del resumen | La comprobación histórica de `tests/dj01-casilleros.test.cjs:636` esperaba visible `#djProfileLiveSummary`, oculto por el comportamiento aprobado para evitar duplicación. Gravedad baja; no hay perjuicio funcional demostrado. | Actualizar la expectativa de la prueba para respetar el comportamiento aprobado, sin restaurar el panel eliminado. |

Las líneas anteriores son las referencias históricas del informe; pueden desplazarse al ampliar las pruebas. Ambos pendientes están documentados y no fueron corregidos ni reejecutados en Etapa 1.1. En este cierre documental tampoco se ejecutaron nuevas pruebas funcionales.

**Límites conservados:** verificaciones locales con datos ficticios, servidor demo y servicios externos bloqueados. No se certificaron producción, impresión física, dispositivos móviles reales ni todos los navegadores. Las plantillas, navegación, formatos JSON, Supabase y demás formularios mantienen sus contratos. El PDF del informe exportado previamente corresponde a la auditoría anterior a las correcciones y no reemplaza el registro Markdown actualizado.

API-FER-01 ofrece revisión online desde Admin y un aviso agregado en NOT-01, exclusivo del administrador. `tools/feriados-experimental.cjs --publish-report` genera el informe público en el job de fuentes de Pages; consulta diariamente el año actual y siguiente, conserva referencias e historial desde el informe público anterior y no modifica el calendario. El navegador lee ese informe cada cinco minutos, nunca consulta ArgentinaDatos por docente. Las decisiones siguen sólo en `adcUserStorage`, con exportación y recuperación confirmada por cuenta. No cambia formularios, TRA, PDF ni Supabase. Detalles y límites en [api-fer-01.md](api-fer-01.md).

En Inicio, Próximo Feriado/Asueto se ubica inmediatamente debajo de Tu próxima clase, en la misma columna y con el mismo ancho. Ambas tarjetas se agrupan en `.adc-day-agenda`. Próximo Cobro es una tarjeta independiente y visible en la columna derecha, debajo de Para tu próxima clase; mantiene su selección editorial y su rotación separadas de Feriado/Asueto. Las recomendaciones conservan su propia tarjeta. El orden se mantiene en escritorio, tablet y celular, reutilizando las tarjetas y sus controles existentes.

Las cajas de obligación de Enfermedad común y Justificada permiten combinar escritura libre con las etiquetas «Instancia de Examen Recuperatorio», «Mesas Exámenes», «Marzo» y «Diciembre». Se agregan con +, se quitan con × y se ordenan arrastrando o con Alt + flechas. El texto final mantiene el límite de 160 caracteres y es el que recibe el PDF. `obligacionEtiquetas` conserva el orden dentro de los snapshots o valores de gestión existentes, sin agregar claves de almacenamiento ni modificar el Perfil Docente. Los textos históricos sin etiquetas siguen editándose como texto libre. `tests/obligaciones-etiquetas.test.cjs` verifica ambos adaptadores, arrastre real, teclado, límite sin recorte, guardado al salir, recarga y contenido del PDF con fixtures locales.

Justificada ofrece «Cargar con mis asignaturas anuales» con la misma acción compartida de Enfermedad común, también cuando la tarjeta se monta sin opciones del adaptador. Al elegirlo, el DL-01 recupera la materia y sus datos de curso/horas desde el perfil; `obligacionModo` queda guardado en la gestión existente para retomarla. La prueba de Justificada verifica el contenido del PDF, el guardado y la conservación del Perfil Docente.

Inicio distribuye bienvenida, próxima clase, accesos rápidos e información de la jornada en una grilla adaptable; Próximo Cobro conserva su tarjeta propia debajo de las recomendaciones para la próxima clase. Los enlaces de datos pendientes abren y enfocan los controles del Perfil Docente. La próxima clase agrupa intervalos contiguos y aplica los cierres a la localidad de cada institución sin tomar otra localidad como sustituta. El clima utiliza el contexto escolar y sólo consulta la ubicación del dispositivo por elección explícita; sus consejos requieren cobertura horaria completa y pronóstico reciente. Las ventanas de localidad y detalle horario se ajustan a la pantalla. ADC Informa admite imágenes HTTPS, deduplica enlaces con parámetros de seguimiento y permite navegación por teclado. `tests/inicio-v60.test.cjs` y sus fixtures locales verifican estos recorridos, la distribución y los temas claro/oscuro.

## Encabezado OL-01 en enfermedad común

En este recorrido `#olTra01NextBox` presenta «Enfermedad o Lesión Común (Formulario OL-01)» dentro de un box con el mismo estilo tipográfico del título DL-01. La grilla coloca el encabezado encima de la hoja y alineado con el panel lateral, sin cambiar los selectores históricos del editor ni las plantillas oficiales. Entre el título y la hoja, `#olTra01NextRow` muestra «Continuar al Siguiente Paso», alineado a la derecha, con los estilos de DL-01 y la acción de continuación ya existente; no duplica el motor ni se imprime. Se neutralizan en esta vista los desplazamientos visuales guardados del bloque y la hoja; los demás motivos conservan su organización. En DL-01 móvil, el lateral apilado no recibe la alineación vertical del escritorio, evitando la acumulación de márgenes. `tests/ol01-encabezado-alineacion.test.cjs` verifica los ajustes reales, dos temas, escritorio, móvil y continuación a DJ-01.

## Tipografía de datos DJ-02

Los datos precargados y editados de DJ-02 usan 12 pt como base, 13 pt si hay espacio holgado y reducción hasta 9 pt. El ajuste mide píxeles CSS sin la escala del visor. Si el texto completo no cabe a 9 pt, se conserva y aparece una «i» azul que abre el diálogo compartido con la indicación de abreviar manualmente; corregir el dato retira el aviso. Los iconos no se imprimen. La demostración local `tools/dj02-tipografia-preview.cjs` utiliza datos ficticios en un origen independiente y la prueba `tests/dj02-tipografia.test.cjs` verifica tamaños, zoom, edición, aviso e impresión.

## Prórroga de licencia por razones de salud: seis pasos

El recorrido TRA-01 presenta, en orden numerado: Nota Pedido de Licencia, OL-01, DJ-01 de cargos, DJ-02 de licencias anteriores, Certificado e Informes Médico y Dictamen de Junta Médica/Reconocimientos Médicos (SIE). Conserva los identificadores de los tres pasos históricos y recupera sus estados al reabrir una gestión. La nota es un modelo editable de ADC, sin atribuirle carácter de formulario oficial; guarda el texto en `documents.notaPedido.values` dentro de la misma gestión local y utiliza el diálogo compartido y `adcPdfOverlay` para editar y generar su PDF. DJ-01/DJ-02 reutilizan los módulos existentes. Incorporar estos pasos por solicitud del propietario no confirma requisitos legales ni elimina los avisos de aplicabilidad pendientes. Las pruebas locales de `prorroga-salud-recorrido.test.cjs` cubren orden, recuperación histórica, edición y PDF de la nota, navegación entre formularios, recarga, móvil y limpieza al bloquear la cuenta.

## OL-01 en largo tratamiento

El recorrido conserva el lateral de 11,56 cm, el área de formulario de hasta 24,26 cm y la separación de 0,5 cm en escritorio. OL-01 permanece dentro de `.adc43-work`; durante este recorrido ese contenedor usa `display:contents` para que el formulario ocupe la segunda columna de la grilla exterior. En móvil el lateral precede al formulario. Al mostrar u ocultar el lateral de largo tratamiento se vuelve a sincronizar el panel compartido de OL-01, evitando que una gestión anterior agregue otro lateral y una grilla interna. La regresión en `tests/largo-tratamiento.test.cjs` cubre geometría, reapertura con una gestión de enfermedad común previa y orden móvil, con datos ficticios locales.

Verificación local: aprobaron largo tratamiento, columnas/PDF de OL-01, integración Fase 2 y navegación de trámites (6 pruebas), además de `architecture:check`. `ol01-recorrido-contexto.test.cjs` y `ol01-tra01-fase3.test.cjs` siguen fallando al pulsar botones de vista previa ocultos por ajustes guardados; ambos fallos se reprodujeron sirviendo desde Git las versiones anteriores de los tres archivos de implementación corregidos, sin sustituir los archivos de trabajo. En móvil OL-01 no aplica la alineación vertical entre lateral y formulario, pues se apilan y esa alineación acumulaba márgenes. No se verificó esta corrección publicada online.

## Revisión de DJ-01 con el perfil

El visor compartido de DJ-01 incorpora [marcas ciruela/naranja y popups de comparación con Mi Perfil Docente](dj01-revision-perfil.md), tanto en acceso directo como desde los procedimientos que abren el formulario. El contador y los avisos sobre las filas reemplazan las tarjetas extensas; se corrige o confirma desde el popup, con acceso explícito al perfil y regreso a la misma DJ-01. No modifica el panel lateral de Mi trámite paso a paso, su navegación ni su progreso. Las marcas no se exportan y las confirmaciones duran sólo durante la revisión actual.

## ADM-LIC-01: Formularios administrativos

Las renovaciones de sesión de la misma cuenta administrativa (`TOKEN_REFRESHED`, `SIGNED_IN` repetido y eventos equivalentes) revalidan permisos sin vaciar ni reconstruir el menú o Formularios. Se conservan búsqueda, prioridad, modo A/B, detalle, paso seleccionado, observaciones en edición, cursor y desplazamiento. Volver a pulsar el acceso a Formularios cuando ya está visible tampoco lo reinicia. Cerrar sesión, cambiar de identidad, bloquear la cuenta o perder el permiso siguen retirando los datos visibles; las respuestas de verificaciones anteriores se descartan. No se agregan temporizadores ni claves de almacenamiento y no se cambia la autenticación del servicio. Pruebas locales con eventos simulados cubren ambas vistas y la revocación real del permiso del usuario simulado.

La denominación visible correcta es **Inasistencias (justificadas)**. Se retiró la fila administrativa errónea «Inasistencias (injustificada)»; esos términos sólo son alias de búsqueda hacia el motivo correcto, en Admin y Trámite Nuevo. No existe un formulario independiente para la denominación errónea. Se conserva el identificador interno histórico `Inasistencias (justificada)` y el registro administrativo `ADM-LIC-028`, sin cambiar borradores, reglas ni PDFs. La identidad retirada `ADM-LIC-029` no se reasigna ni se borran observaciones históricas del servidor.

La tabla administrativa se reduce a Orden, Prioridad, Motivo / gestión y Progreso, con un trazado horizontal numerado obtenido del recorrido actual. Los extremos 0% y 100% son una escala visual; los hitos naranjas y la leyenda indican que el avance de desarrollo aún no se evaluó. No se calculan porcentajes a partir de la existencia de formularios ni de datos de docentes. Los motivos sin recorrido no muestran hitos inventados.

El selector de comparación ofrece **Prueba A**, que despliega el detalle en una fila inmediatamente debajo del motivo, y **Prueba B**, que abre el mismo contenido en un diálogo modal. Se activa al pulsar cualquier parte de la fila; el nombre del motivo es un botón nativo para teclado. Una segunda pulsación cierra el despliegue; Escape y el botón Cerrar permiten regresar al motivo. Cambiar de prueba, filtrar o navegar retira el detalle anterior sin duplicar editores. Ambos modos reutilizan el guardado administrativo existente y sus respaldos; no agregan persistencia ni cambian recorridos docentes. El modo de comparación sólo dura mientras la página permanece abierta.

Ambas presentaciones fueron aprobadas para conservarse. El número de cada motivo identificado permite **Ir a Mi trámite paso a paso**: se verifica nuevamente la cuenta administrativa y se abre Trámite Nuevo con el asistente del motivo seleccionado mediante `adcMT2Tabs.startReason`. Reutiliza las guardas de navegación y los flujos existentes: no inventa institución, fechas ni crea o retoma una gestión automáticamente. El usuario completa los datos necesarios para entrar al recorrido real. Los motivos sin recorrido identificado muestran el número deshabilitado. Las otras celdas mantienen desplegable o popup. Si falta el perfil, Justificada muestra el aviso y el acceso a completarlo. No se crean almacenes ni se modifican formularios. Las pruebas locales cubren seis accesos, guardas de salida y ausencia de gestiones creadas al abrir el asistente. Siguen pendientes checklist y avance real, edición de estados/prioridades/orden, completar las asociaciones y fuentes, y el resumen Continuar donde quedé.

Admin > Formularios presenta 28 motivos, con filtros, detalle horizontal de los recorridos existentes y variantes de primera solicitud o continuidad. Las API adcTra01Panel.getDefinition y adcLongTreatment.getDefinition devuelven copias de las definiciones actuales sin abrir gestiones ni leer datos docentes. El adaptador formularios-admin-recorridos.js consulta esas API en cada apertura; ya no existe inventario generado ni comando de regeneracion. Nuevos motivos requieren asociacion explicita; los desconocidos quedan pendientes. La prorroga generica no se equipara al articulo 347.

Las observaciones por motivo usan un borrador local por cuenta mediante `adcUserStorage`, excluido de la sincronización docente. **Guardar observaciones** utiliza RPC administrativas con revisión esperada, historial y relectura de verificación para recuperar el texto desde otros dispositivos. Las ediciones concurrentes requieren comparar la versión remota y decidir expresamente antes de reemplazarla. Se reutilizan el cliente Supabase y la identidad/JWT fijo por petición. La [implementación y recuperación](observaciones-administrativas.md) detalla las dos tablas y la migración aplicada con autorización específica el 15/12/2026. La interfaz informa si el servicio no está habilitado y no declara guardado remoto antes de verificarlo. No se incluyen datos médicos personales. Pruebas locales cubren acceso, almacenamiento, permisos PostgreSQL, conflictos, recuperación tras recarga, filtros, teclado, temas y responsive; la verificación remota sólo comprobó esquema y permisos, sin escribir observaciones de prueba.


Las vistas del paso a paso muestran el título antes de la tarjeta de obligación y el DL-01 directamente debajo, sin la botonera ACC1 de vista preliminar, descarga, impresión, guardado y limpieza. Esas botoneras también se ocultan en los documentos del recorrido, conservando sus motores y las acciones de las vistas independientes. La navegación compartida muestra «Guardar y Volver a Mis Trámites Comenzados» directamente por encima de la caja del formulario y alineado sobre su margen superior derecho, reutilizando la salida y sus guardas de TRA-01 o Largo tratamiento. Antes de salir aplica las ediciones pendientes de la obligación; DJ-01 guarda y verifica su borrador mediante la API existente. No se reescriben plantillas ni se agregan almacenes.

La tarjeta «Trámites realizados recientemente» se retiró de la interfaz del DL-01. Mi trámite paso a paso ocupa el inicio de su columna. El registro local de salidas se conserva para las validaciones de justificada; no se eliminan datos históricos. La tarjeta se construía en el adaptador compartido, pero sólo se mostraba en Enfermedad común: Justificada y Exámenes ya la ocultaban.

Al consignar una obligación fuera de clases en el DL-01, Año, División y Hs. Cátedras se completan con `---` en ambos formatos de plantilla. Dentro de clases mantienen los valores precargados. Los datos originales y cálculos del perfil no se modifican.

El DL-01 usa `calendario/obligaciones.js` para consultar los períodos de clases por nivel del calendario cargado. Primer y último día están incluidos. Inicial conserva su período lectivo y receso de invierno, sin inventar cuatrimestres. Fuera de clases, los motivos solicitados muestran una caja arriba del formulario para indicar la obligación; una vez aplicada, la ventana se repliega mostrando el resumen y permitiendo reabrirla. En Enfermedad común se suma «Cargar con mis asignaturas anuales» (mantiene el perfil intacto y vuelve a mostrar las asignaturas del docente en el PDF) y el botón «Continuar al Siguiente Paso» para avanzar al OL-01. Ese texto reemplaza únicamente el nombre de la materia en todo el período del PDF, sin modificar las asignaturas, años, divisiones ni horarios del Perfil Docente. El criterio también se aplica a períodos mixtos. Dentro de clases se mantiene la precarga habitual. No se modifica la plantilla oficial.

La obligación se guarda en los snapshots existentes de Enfermedad común o en `documents.dl01Obligation` de TRA-01, mediante su persistencia actual, sin claves nuevas. En la pantalla histórica se conserva en memoria para la misma solicitud, como contexto de generación; no se añade una persistencia paralela. Si falta cobertura del año o nivel, se pide confirmar si corresponde a clases; esa confirmación queda ligada a institución, nivel y fechas. Matrimonio, Estudio/perfeccionamiento y Donación de plasma siguen pendientes de asociación de formulario en el catálogo: la regla los contempla, sin habilitar formularios o códigos no confirmados. Pruebas locales: `obligaciones-calendario.test.cjs`, `mt2-justificada.test.cjs`, `mt2-enfermedad.test.cjs`, `mt2-examenes.test.cjs` y `dl01-interfaz.test.cjs`.

En Enfermedad común, el snapshot del DL-01 conserva `presentationMode` para recuperar la fecha manual al retomar desde el recorrido, incluso después de recargar. Si un snapshot histórico no incluye ese dato, se reutiliza el modo del borrador de la misma gestión y fecha; sin evidencia se mantiene el modo automático. No se cambian claves ni versiones de almacenamiento. La prueba `mt2-enfermedad.test.cjs` fija su fecha de referencia y verifica la conservación del modo manual en el borrador y el recorrido.

El generador compartido `tramites/dl01-pdf.js` elige la plantilla DL-01 de una hoja para 1 o 2 materias/cargos afectados y la de dos hojas desde 3. Si se necesitan grupos adicionales de hasta 5 registros, todos conservan el formato doble; cada grupo incluye la fecha y aclaración en su segunda hoja. Una obligación fuera de clases consignada como texto usa una sola caja en una hoja y anula las restantes; el modo «asignaturas anuales» conserva la distribución por materias. Los controles del visor de Mis Trámites y Largo tratamiento usan el mismo criterio. `tests/dl01-formato-hojas.test.cjs` verifica la cantidad de páginas para 1 a 7 materias con datos ficticios locales; `tests/obligaciones-calendario.test.cjs` compara ambos modos con tres asignaturas.

En Mis Trámites, `interfaz/tramites-navegacion.js` conserva la subnavegación y su recorrido antes del contenido y del botón Volver de cada adaptador. Su CSS elimina el espacio superior de las vistas guiadas sin alterar sus márgenes laterales. Al desplazar la página, primero la subnavegación pasa debajo del encabezado y luego éste sale de la pantalla; volver arriba restaura ambas barras. El cálculo responde también a cambios de tamaño de las barras. `tests/tramites-subnav-scroll.test.cjs` verifica las cuatro secciones, los adaptadores de formularios y OL-01 guiado a 1440 y 390 px con fixtures locales.

Inicio permite al administrador elegir los slides publicados de feriados y cobros mediante casilleros junto a los títulos. Reutiliza el contrato y la publicación de ADC Studio, con borrador local y selección pública por tarjeta. Ver [selección editorial de slides](inicio-slides.md).

El recorrido guiado de **Exámenes** se organiza en cinco pasos dentro de TRA-01 (`tramites/tra01-recorrido.js`): 1) **Nota de solicitud de licencia**, 2) **DL-01**, 3) **OL-01**, 4) **DJ-02** y 5) **Constancia de examen firmada**. Tras completar el asistente de cuatro pasos de `tramites/mis-tramites2.js`, se abre primero la Nota mediante `tramites/examenes-nota.js` usando la plantilla rasterizada sin texto oculto `assets/formularios/Nota-Examenes.pdf`, con fecha tomada de la presentación elegida en el popup, aviso de campos faltantes en vista previa y antes de descargar/imprimir, y tarjeta explicativa de presentación por triplicado al menos 48 horas antes; las ediciones sobre la nota se conservan en `documents.notaExamen` de la gestión local (`adc_tra01_gestiones_v1`), sin modificar el Perfil Docente. El paso **DL-01** dentro de este recorrido abre `openTra01DL01` (`tramites/mis-tramites2-documentos.js`) con apariencia homóloga a Largo tratamiento y el PDF oficial ya renderizado y precargado; el panel lateral «Mi trámite paso a paso» también se monta en DJ-02 (`#dj02Tra01Mount`), sin alterar las plantillas protegidas. En `tramites/dj01-conflictos.js`, `isSubstitute()` bloquea Exámenes sólo cuando la institución no tiene cargos Titulares ni Interinos, permitiendo continuar con ellos al excluir los Suplentes. Alcance verificado exclusivamente con fixtures y pruebas locales.

«Trámite paso a paso» cuenta con una sección propia («Trámites comenzados») para retomar gestiones y consultar las finalizadas, ordenadas por última modificación. La gestión abierta conserva el paso al volver desde otras solapas. «Guardar y Volver a Mis Trámites Comenzados» verifica la persistencia antes de salir; finalizar es una decisión separada y no implica presentación ni aprobación. Al final de todos los paneles «Mi trámite paso a paso» aparece «Descargar/Imprimir Todo», que abre una ventana emergente con todos los archivos descargables del recorrido (marcados como «Listo» con barra verde cuando el paso está preparado o «En preparación» con barra anaranjada cuando sigue pendiente), íconos de descarga e impresión alineados sobre el margen derecho y «Bajar todo como ZIP» al pie mediante `documentos/zip-store.js`. Se reutilizan TRA-01, los borradores de los formularios y el seguimiento de Largo tratamiento; no se modifican las plantillas oficiales. Alcance, almacenamiento y verificaciones en [gestiones paso a paso](gestiones-paso-a-paso.md).

Los mensajes que antes usaban `alert`, `confirm` y `prompt` del navegador ahora utilizan `adcDialogs` (`interfaz/dialogos.js` y `css/interfaz/dialogos.css`), compartido por ingreso, perfil, formularios y los dos editores. Confirmaciones y entrada de texto esperan una respuesta asíncrona; no se reemplazan las funciones nativas globales. Los diálogos se crean al solicitarlos, después del registro histórico de Studio, muestran texto como texto y conservan foco, navegación por Tab, Escape, cola de avisos y cancelación al bloquear la cuenta. Las confirmaciones enfocan inicialmente «Cancelar». La eliminación de institución usa acciones explícitas y mantiene «Deshacer». Los avisos de validación guiada existentes conservan sus recorridos. Permisos del navegador, impresión y advertencias de cierre siguen bajo control del navegador. `tests/dialogos-adc.test.cjs` cubre el servicio real en ambas entradas, recuperación del perfil y capturas locales de computadora/celular en ambos temas; el helper de pruebas `tests/support/dialogos.cjs` responde al DOM real en las suites que antes aceptaban mensajes nativos automáticamente.

Verificación de diálogos del 09/12/2026: aprobaron las pruebas específicas del servicio, perfil, horarios, las ocho de herramientas de ambos editores y MNC de MD-01; `architecture:check` también aprobó. Se ejecutó la suite completa local: 156 aprobadas, 7 fallidas y 1 omitida. La primera ejecución de casilleros DJ-01 aún usaba el respondedor nativo; tras adaptar el respondedor, pasa las decisiones de eliminar/cancelar y falla después en la referencia del domicilio de Hoja 2. Ese fallo, el de visibilidad del resumen de DJ-01, la medida del avatar del preview y la recuperación de PDF del editor se reprodujeron con sus módulos anteriores obtenidos de HEAD y servidos sólo en pruebas temporales. Permanecen además el acceso del test al engranaje administrativo oculto, una expectativa de fecha fija del recorrido de enfermedad y el timeout de «Seguir de todos modos» de OL-01 ya documentado. No se corrigieron esos recorridos como parte del reemplazo de mensajes. No se acredita una suite completamente verde, publicación online ni pruebas con cuentas reales.

Mi perfil docente ofrece «Deshacer» contextual durante 20 segundos para instituciones, asignaturas/cargos e intervalos horarios. Cada eliminación conserva temporalmente su elemento y posición en memoria; el plazo se pausa con cursor o foco y el aviso admite cierre. Restaurar guarda mediante `adcUserStorage` con la clave histórica del perfil, sin revertir otras ediciones; un fallo de guardado conserva la posibilidad de reintentar. Cambiar de cuenta o bloquearla invalida las recuperaciones. La confirmación de institución explicita que incluye cargos y horarios. Se reutilizan `perfil/instituciones.js`, los adaptadores de perfil de `tramites/dj01.js` y `css/perfil/revision.css`; las plantillas de DJ-01 permanecen iguales. El botón para sumar horas del perfil presenta un signo más verde con relieve suave. `tests/perfil-deshacer.test.cjs` verifica recuperaciones múltiples, posición y datos, persistencia, pausas/vencimiento y bloqueo de cuenta; genera capturas locales a 1440 y 390 px en ambos temas. Verificación local con datos ficticios, sin prueba online.

OL-01 recibe el motivo, el tipo Inicial/Prórroga y los haberes de la gestión del recorrido, conservando las correcciones del borrador. Sus salidas usan la guía compartida con avisos centrados y acciones para corregir o cancelar. Ver [contexto de OL-01 y límites de verificación](ol01-contexto-recorrido.md).

La solapa administrativa de [Actividad de usuarios](actividad-administracion.md) usa tarjetas de accesos, tiempo activo estimado por cuenta y eventos mínimos de uso. Reutiliza `adcAuth` y el único cliente Supabase. La migración `202612090001_adc_activity.sql` fue aplicada el 09/12/2026 con autorización específica y se verificaron sus permisos. El registro comienza con el uso del cliente que incorpora el panel y el recolector; no reconstruye actividad anterior.

El panel compartido «Mi trámite paso a paso» muestra la institución de la gestión y permite cambiarla. Al confirmar un cambio de «Presentada ante» en DJ-01 dentro de un recorrido, ofrece cambiar toda la gestión, cambiar sólo DJ-01 o cancelar. Los adaptadores de Enfermedad común y Largo tratamiento conservan el período y las correcciones; el primero regenera DL-01 y reinicia los casilleros de progreso, y el segundo marca DL-01, OL-01, DJ-01 y Nota aplicables para revisión y precarga los cargos de la nueva institución. Elegir sólo DJ-01 guarda un aviso de diferencia dentro del borrador existente. Los documentos ya descargados y el historial permanecen como copias anteriores. La DJ-01 independiente conserva su edición habitual. Pruebas con fixtures locales en `tra01-institucion.test.cjs` y `largo-tratamiento-institucion.test.cjs`.

DJ-01 permite vista preliminar, descarga e impresión con datos pendientes mediante su aviso de revisión: «Ir a corregir», «Continuar» o «Cancelar». Continuar conserva los blancos; corregir o cancelar termina esa solicitud de salida. La exportación final de Largo tratamiento espera esta misma decisión. En los recorridos, la institución elegida se aplica por defecto a «Presentada ante» y encabeza los cargos/horas declarados; al reordenar se trasladan las correcciones de casilleros con su fila, sin modificar el perfil ni las copias históricas. Reabrir la misma gestión conserva la corrección manual de «Presentada ante».

En Enfermedad por largo tratamiento, la Nota de solicitud de licencia usa `assets/formularios/Nota-Largo-Tratamiento.pdf`, copia visual limpia de la plantilla aportada por el propietario. Se eliminó el texto de ejemplo oculto del original conservando su aspecto. `tramites/largo-tratamiento.js` completa los espacios mediante `adcPdfOverlay`, reutiliza la vista/impresión PDF existente y guarda las correcciones en `documents.note.values` dentro del registro local de la gestión. La localidad corresponde a la escuela seleccionada; artículo y revista proceden del encuadre existente. El nombre del directivo queda editable si no consta. El listado y la referencia legal impresos se conservan como contenido de la plantilla, sin añadir requisitos. Verificación con datos ficticios locales; no equivale a validación normativa ni a una prueba online.

Agenda permite elegir uno o varios calendarios oficiales de Inicial, Primario, Secundario y Superior. Conserva las notas personales y ofrece por separado el calendario institucional anterior. Ver [fuentes, rectificaciones, persistencia y límites](calendario-niveles.md).

La [fachada de Inicio y Mis trámites 2 basada en el prototipo del propietario](inicio-fachada.md) se activa por defecto en el entorno autenticado con Supabase (`adc-inicio=0` restablece la cabecera clásica) y con `adc-inicio=1` en el modo demo de pruebas. Conserva el acceso habitual y añade Inicio y Mis trámites 2. El HTML original está preservado como referencia; sus guardados y datos simulados no se incorporan a ADC.

Mis trámites 2 dispone de un [registro independiente de aperturas y adaptadores del visor compartido](mt2-visor-compartido.md), sin leer tarjetas de la pantalla anterior. Desde el 27/11/2026, en el entorno con Inicio activo (`body.adc-inicio-shell`), «Mis trámites 2» queda como el único catálogo visible bajo el rótulo **Mis trámites** (`#adcTramitesToggle` y `#adcTramitesMenu` quedan ocultos y `tab('tramites')` redirige a `tramites2`). Los módulos de formularios siguen siendo compartidos por ADC; la eliminación física del DOM/arranque histórico (para conservar compatibilidad con ADC Studio `base-*` y `adc-inicio=0`) y el contrato completo MOTOR-01 continúan como etapa posterior.

El paso final de Enfermedad común usa `adcMT2Documents.openIllness`: toma una copia de los datos del popup y perfil, calcula cargos con `adcDL01Affected` y genera mediante `adcDL01BuildPdf`, compartido con el recorrido histórico. No abre la pantalla de licencias anterior, no llama a su generador de interfaz ni escribe sus controles. El PDF y su impresión se presentan en el VPI de Mis Trámites 2.

Para las auditorías individuales de formularios, consultar el criterio MNC aprobado y su estado real en [DP-01 — implementación por etapas](dp01-implementacion.md#criterio-aprobado-para-auditar-mnc). Comprobar confirmación al anular contenido, recuperación al desmarcar, persistencia y salidas. Distinguir capacidades implementadas y probadas de las aprobadas pendientes.

## Rondas de auditoría acordadas

El propietario estableció el 17/11/2026 la palabra clave **Auditoría 01** para iniciar la primera ronda de revisión de todos los formularios, uno por uno. La ronda comenzará cuando el propietario lo indique; este acuerdo sólo registra el procedimiento futuro y mantiene el alcance actual de DP-01.

Para cada formulario registrar fecha, archivos y versión revisados, funciones presentes, faltantes, errores comprobados, oportunidades de agregar, quitar o reutilizar funciones, decisiones del propietario y verificaciones realizadas. Comparar con capacidades efectivamente implementadas en los formularios de referencia, incluyendo el criterio MNC documentado. Diferenciar propuestas, cambios aprobados, implementados y probados. Conservar los pendientes y la evidencia de cada revisión para retomar sin perder decisiones. La revisión por sí sola no autoriza cambios en formularios protegidos, commit, push o publicación.

**Auditoría 02** identificará una segunda ronda posterior. Utilizará los resultados y decisiones de Auditoría 01 como punto de partida, comprobará su estado y registrará nuevas propuestas y cambios sin reemplazar el historial de la primera ronda.

El 22/11/2026 el propietario inició AUD-01 + MOTOR-01 y autorizó después la preservación local y una línea base. La revisión estática incluyó los 26 esquemas y los cinco formularios especializados adicionales. MD-01 tiene edición/MNC local más avanzada que su informe histórico; BD-02 conserva su motor especializado y DL-02 tiene un registro local de dos páginas. La revisión siguiente autoriza reconciliar documentación y las dos pruebas de MD-01, sin modificar formularios ni implementar MOTOR-01. Ver [línea base y pendientes](motor01-linea-base.md). Los resultados históricos anteriores no validan automáticamente los cambios locales actuales.

La sincronización docente está implementada con aislamiento por cuenta, consentimiento y versiones por documento. Su clasificación, primera importación, archivos y límites están en [sincronizacion-usuarios.md](sincronizacion-usuarios.md). Tras la aprobación desde PC y celular, el usuario autorizó el 14/11/2026 integrar en `main`, publicar y aplicar en producción las migraciones `202611140001_adc_user_records.sql` y `202611140002_adc_sync_conflict_http.sql`. Ambas se verificaron sin cambiar los perfiles existentes; ver [cierre de publicación](cierre-publicacion-sincronizacion.md). El [staging](prueba-sincronizacion.md) conserva su Supabase independiente. Las referencias históricas siguientes a datos exclusivamente locales describen la etapa previa; la subida de estos datos requiere autorización explícita del usuario en cada dispositivo.

El mapa vigente está en [arquitectura-mapa.md](arquitectura-mapa.md); la [auditoría y reglas de modularización](arquitectura-auditoria.md) distingue lo refactorizado de la deuda pendiente. `AGENTS.md` registra cómo reutilizar estos módulos. Regenerar con `npm run architecture:audit` y verificar con `npm run architecture:check`.

MOTOR-01 inicia con una [prueba demo local de INCAPACIDAD](motor01-piloto-incapacidad.md), habilitada exclusivamente por su servidor de prueba y parámetro de URL. Reutiliza el motor existente y conserva borradores; confirma el guardado antes de la salida interna. No modifica el acceso habitual ni habilita el experimento en producción. El contrato completo y la integración de BD-02 permanecen pendientes.

La cuenta superior utiliza `interfaz/cuenta.js`, que presenta las acciones de sesión y sincronización existentes. Login y aplicación comparten `tema/inicial.js`, `tema/controles.js` y `interfaz/selector-tema.css`, con la preferencia histórica del login. Ver [integración del avatar y temas](prueba-contact-icon.md).

La distribución normal de Datos personales reutiliza `perfil/presentacion.js` y `css/perfil/datos-personales.css`. Los campos se organizan después del registro del editor y conservan sus IDs, claves y adaptadores de formularios. La fecha completa aporta el año a los documentos históricos y el celular permanece separado del teléfono fijo anterior. Los detalles y pruebas están en [la integración del perfil](prueba-contact-icon.md).

Los apartados históricos que mencionan acceso sin datos describen únicamente el modo demo. En el piloto configurado con Supabase no se omite el inicio de sesión ni se usa `adc-preview=1` como autenticación.

La publicación unificada utiliza `config/publicacion.json`, `tools/publicar.cjs` y `.github/workflows/pages.yml`. El artefacto `dist/` contiene sólo los recursos web y requiere Supabase real. Publica desde `main`, con `ADC_PAGES_BRANCH=main`, tras incorporar los cambios aprobados de `log-in` y `log-in-2`. Ver [publicación, configuración del piloto y recuperación](publicacion-online.md).

La autenticación de staging se organiza en `assets/js/servicios/supabaseClient.js`, `assets/js/acceso/autenticacion.js` y `assets/js/interfaz/sesion.js`. El cliente oficial se instala con npm y se compila localmente para mantener la web estática. `.env.local` está excluido de Git; sólo `assets/datos/config-publica.js` puede llegar al navegador. La migración inicial con RLS vive en `supabase/migrations/`. Ver [configuración, modos, pruebas y pendientes remotos](supabase-staging.md). Los párrafos siguientes sobre acceso sin datos describen exclusivamente el modo de demostración: en modo Supabase, `adc-preview=1` no salta la autenticación.

El modelo de documentos preparados utiliza el registro `assets/datos/formularios-pdf.js`, el motor `assets/js/documentos/pdf-campos.js` y el lienzo común de `assets/js/tramites/formularios-oficiales.js`. El registro vigente habilita DP-01, CF-01, SR-01, Reubicación, Traslado transitorio, Formulario N°3, Formulario N°6, BD-07, Descuento por Seguro, Interinos y Suplentes con expectativas y Solicitud de Beneficio de Incapacidad en el modo editable sobre PDF original. Su alcance y estado local se documentan en [formularios-pdf-preparados.md](formularios-pdf-preparados.md). DJ-01, DJ-02, OL-01, SC-01 y DL-01 permanecen protegidos y no se modifican para incorporar nuevos documentos.

La entrada de la aplicación es `index.html`. Los estilos están en `assets/css/` y los scripts en `assets/js/`, agrupados por área.

La entrada local y online abre `ADC_Ingreso_Editable.html` y valida la sesión de Supabase antes de mostrar la aplicación. `assets/js/interfaz/inicio-local.js` conserva su nombre por compatibilidad y aplica el recorrido también en GitHub Pages. `adc-preview=1` no autentica. El ingreso sin datos corresponde únicamente al modo demo explícito, que no puede publicarse mediante el workflow real. El perfil y sus borradores siguen utilizando almacenamiento del mismo origen.

La pantalla de acceso conserva su entrada en `ADC_Ingreso_Editable.html`. Sus estilos y comportamiento se organizan en `assets/css/acceso/` y `assets/js/acceso/`, con archivos separados para ingreso y Ajustes. Los fondos Light/Dark y el logo se guardan en `assets/img/acceso/`. El editor de acceso conserva sus claves de almacenamiento y permanece separado del editor de formularios.

```text
PaginaDocente/
├── ADC_Ingreso_Editable.html
├── index.html
├── assets/
│   ├── css/
│   │   ├── acceso/ (ingreso.css, editor.css)
│   │   ├── base.css
│   │   ├── calendario/
│   │   ├── documentos/
│   │   ├── editor/
│   │   ├── interfaz/
│   │   ├── perfil/
│   │   └── tramites/
│   │       ├── dl01.css
│   │       └── formularios-oficiales.css
│   ├── datos/
│   │   └── formularios-pdf.js
│   ├── formularios/
│   │   ├── DP-01.pdf
│   │   ├── DP-01-pagina-1.png
│   │   └── ... (plantillas SC-01 y BD-02 existentes)
│   ├── img/
│   │   └── acceso/ (fondos y logo)
│   ├── js/
│   │   ├── acceso/ (ingreso.js, editor.js)
│   │   ├── calendario/
│   │   ├── core/
│   │   ├── documentos/
│   │   │   └── pdf-campos.js
│   │   ├── editor/
│   │   ├── interfaz/
│   │   ├── perfil/
│   │   ├── tema/
│   │   └── tramites/
│   │       ├── dl01-interfaz.js
│   │       ├── dl01-reglas.js
│   │       ├── dl01-pdf.js
│   │       ├── formularios-oficiales-datos.js
│   │       └── formularios-oficiales.js
│   └── vendor/
│       └── pdf-lib/ (distribución 1.17.1, licencia y procedencia)
├── docs/
│   ├── estructura.md
│   ├── structure-manifest.json
│   ├── formularios-pdf-preparados.md
│   └── recuperacion-dl01.md
├── tests/
│   ├── dl01-interfaz.test.cjs
│   ├── formularios-oficiales.test.cjs
│   ├── pdf-campos.test.cjs
│   └── ... (pruebas existentes)
├── tools/
│   └── verify-structure.cjs
└── docs/archivo/REVIEW_ADC_v60.md
```

El árbol muestra los módulos y recursos relevantes; no enumera todos los archivos históricos. Cada área conserva sus responsabilidades: `assets/datos/` contiene registros de documentos, `assets/formularios/` sus PDF e imágenes, `assets/js/tramites/` el comportamiento por trámite y `assets/css/tramites/` su presentación. Las bibliotecas externas se guardan con su licencia en `assets/vendor/`. Las pruebas y los informes permanecen fuera de los recursos de la aplicación.

DL-01 conserva sus reglas y generación en sus módulos existentes. `dl01-interfaz.js` conecta esos módulos con la navegación y la visualización del perfil; se carga después del editor para no desplazar sus identificadores históricos. La muestra de DP-01 reutiliza el lienzo común y se habilita mediante el registro de documentos preparados. No se mueve ni duplica la lógica de los formularios que ya funcionan.

Los tiradores de borde de OL-01 tienen dimensiones fijas de 28 × 24 píxeles en `assets/css/tramites/ol01.css`. Esto evita que dimensiones históricas del editor conviertan un tirador en una capa de 1331 × 1011 píxeles que tape la plantilla y bloquee sus campos. Se conservan las operaciones de diseño guardadas. `tests/ol01-interfaz.test.cjs` reproduce ese tamaño heredado y verifica clics reales sobre los campos en anchos de 320, 390, 768 y 1440 píxeles, además de la selección de institución/cargos y la generación del PDF.

## Carga y dependencias

El orden de las etiquetas de `index.html` conserva el de la aplicación previa. Los scripts son clásicos y síncronos. Comparten funciones y variables globales utilizadas por los eventos HTML. Cambiar su orden, convertirlos individualmente a módulos o agregar `async`/`defer` requiere revisar esas dependencias.

Las hojas CSS también conservan su posición y precedencia originales. `base.css` incluye reglas históricas de varias áreas. Las reglas de impresión permanecen junto al bloque del que proceden para conservar la cascada.

El núcleo histórico se distribuye entre `core/estado.js`, `interfaz/navegacion.js`, `perfil/instituciones.js`, `perfil/datos-personales.js`, `perfil/respaldos.js`, `tramites/catalogo-datos.js`, `tramites/solicitudes.js`, `tramites/dl01-reglas.js`, `tramites/dl01-pdf.js`, `tramites/dj01-traslados.js`, `tramites/dj01.js`, `documentos/plantillas-dl01.js` y `documentos/pdf-utilidades.js`. `core/inicializacion.js` ejecuta el arranque después de cargar esas declaraciones. Los bloques DJ-02 conservan sus reemplazos sucesivos. El inventario detallado está en `funciones-respaldo.md`.

La navegación de secciones conserva `window.tab(vista)` (devuelve `false` cuando una guardia cancela el cambio y `true` al completarlo) y publica `window.adcNavigation` con `go(next)`, `current()`, `registerGuard(fn)` y `onNavigate(fn)` (ambos devuelven una función para desregistrar). Las guardias reciben `(requested, previous)` antes de cambiar la vista; los oyentes reciben `(current, previous)` después. Los módulos que sincronizan cabeceras, liberan visores o confirman salidas (`interfaz/inicio.js`, `tramites/mis-tramites2-documentos.js`, `tramites/formularios-oficiales.js`) se suscriben a `adcNavigation` en lugar de reasignar `window.tab`.

Las plantillas, imágenes y fuentes incrustadas permanecen en sus bloques originales extraídos. Su traslado a recursos independientes requiere implementar carga asíncrona y recuperación de errores. La biblioteca PDF conserva la versión 1.17.1 y se sirve desde `assets/vendor/pdf-lib/`, con su licencia, para evitar que la generación dependa de jsDelivr.

## Desarrollo

### Flujo de ramas acordado

El repositorio queda con `main` local y `origin/main`. Se incorporaron las mejoras aprobadas de `log-in` y `log-in-2` conservando sus commits. GitHub Pages publica desde `main`. Las ramas anteriores se retiran después de verificar su integración; se podrán crear ramas nuevas cuando el usuario lo solicite para una etapa posterior.

Antes de retirar una rama con cambios exclusivos, se conserva su commit mediante una etiqueta de archivo. Estas etiquetas preservan versiones históricas y no son ramas de desarrollo. No se reemplaza una versión de `main` mediante un push forzado.

Abrir `index.html` desde el entorno habitual. La carpeta completa constituye la aplicación y debe acompañar al HTML. Para desarrollo y pruebas de recursos se recomienda un servidor HTTP local disponible en el equipo. La publicación bajo una subcarpeta funciona con las rutas relativas utilizadas en la entrada.

Las claves de almacenamiento y los identificadores del DOM conservan su definición anterior. Las operaciones del editor mantienen las referencias a los elementos originales.

## Verificación de la extracción

Ejecutar desde la raíz con Node instalado:

```powershell
node tools/verify-structure.cjs
```

La herramienta verifica existencia de los bloques y sintaxis de los scripts. Informa diferencias de hash respecto de la extracción inicial. Los bloques repartidos se concatenan para comparar su integridad. Agregar `--baseline` exige que la reconstrucción coincida exactamente con la referencia original. La corrección de OL-01 y los cambios posteriores de la entrada generan diferencias esperadas que deben revisarse. No regenerar la referencia automáticamente para ocultar una diferencia.

Esta comprobación acredita integridad del contenido extraído. Las pruebas en navegador deben verificar carga, estilos, eventos, almacenamiento e impresión. Las tareas funcionales pendientes están en el review.

## Próximas etapas

1. Validar el arranque y los recorridos principales en navegador.
2. Completar respaldo integral y recepción de cambios de otras pestañas.
3. Separar el núcleo histórico y consolidar cada trámite con pruebas específicas.
4. Extraer plantillas y catálogos cuando la carga de recursos esté definida.
5. Migrar eventos globales a interfaces explícitas y módulos de manera coordinada.

Esta estructura organiza los archivos actuales. El alojamiento sigue siendo estático y las interacciones existentes se ejecutan en JavaScript. La sincronización entre dispositivos requiere una etapa adicional de servidor y autenticación.

## Sincronización del perfil en OL-01

`assets/js/tramites/ol01.js` contiene `adcOLSyncTeacherProfile`, invocada tanto en la creación como en la reapertura del borrador. El perfil es la fuente de los datos personales al abrir el trámite. Las modificaciones de esos datos invalidan el PDF generado previamente.

La prueba de regresión se ejecuta con `node tests/ol01-perfil.test.cjs`. Esta corrección es posterior a la extracción y produce una diferencia esperada respecto del hash de OL-01 en el manifiesto inicial.

## Datos geográficos comunes

`assets/js/perfil/geografia.js` centraliza localidades del Chaco, departamentos y códigos postales de cuatro dígitos. Normaliza acentos y mayúsculas, contempla alias habituales y no completa valores para localidades que no reconoce. En el perfil y en SC-01 solo reemplaza campos vacíos o valores que ella misma había autocompletado; conserva los datos ingresados manualmente. SC-01 utiliza `adcVincularGeografiaChaco` para aplicar la misma regla cuando se escribe directamente en el formulario. Los demás trámites que usan los datos del perfil reciben los valores compartidos desde allí.

La tabla de localidades y departamentos toma como referencia la [API Georef Argentina](https://apis.datos.gob.ar/georef/api/localidades?provincia=Chaco&max=500); los códigos postales se contrastaron con el buscador de [Correo Argentino](https://www.correoargentino.com.ar/formularios/cpa). Los ejemplos que motivaron el cambio se corrigen según esa referencia: Barranqueras y Puerto Vilelas, 3503; Resistencia, 3500; Fontana, 3514. Estos son códigos postales numéricos, no el CPA alfanumérico completo.

`core/inicializacion.js` restaura al iniciar el perfil local guardado en `adc_v08`; así los datos, incluido el DNI, están disponibles en los campos de Mi Perfil Docente. En SC-01, los datos personales se actualizan automáticamente desde ese perfil al abrir el trámite y cuando se modifica uno de sus campos; no se ofrece una acción para cargar otro perfil. Las acciones de vista preliminar, descarga e impresión aparecen antes y después del formulario. El PDF se aplana antes de mostrarse, descargarse o imprimirse, por lo que sus campos ya no son rellenables/editables como formulario. Cada campo opcional vacío de SC-01 tiene un control X que permite marcarlo individualmente como “no corresponde”; además, el campo obligatorio “Calle” puede marcarse cuando está vacío. Marcar “Calle” como no correspondiente desactiva su validación obligatoria mientras permanezca marcado. Al volver a pulsar la X se quita la marca y el campo queda editable y vuelve a ser obligatorio. La selección se conserva en el borrador y se representa en el PDF con una línea negra centrada del 70% del ancho del campo y 0,5 mm de grosor. Los campos sin marcar quedan vacíos, sin líneas automáticas. La línea se dibuja mediante `adcPdfDrawBlankLine` de `assets/js/documentos/pdf-utilidades.js`. Las pruebas unitarias se ejecutan con `node tests/geografia.test.cjs` y `node tests/pdf-blank-line.test.cjs`.

## Máxima MNC: marcar “No corresponde”

MNC significa “Marcar No Corresponde”. Esta regla es transversal: aplica a todos los formularios, GAPS, planillas y plantillas de la aplicación, no solo a SC-01. En cada campo opcional vacío debe ofrecerse una X al inicio; al activarla, muestra “Tachar si no corresponde” y traza una línea negra centrada que cubre el 70% del ancho del campo y tiene 0,5 mm de grosor. Al volver a pulsarla, quita la línea y permite editar el campo. Los campos obligatorios, radios y casillas de dígitos no se tachan, salvo que el formulario habilite expresamente una excepción; en SC-01, “Calle” puede marcarse si está vacía y deja de ser obligatoria mientras permanezca marcada. Los campos vacíos no marcados permanecen sin línea automática. SC-01 es la implementación de referencia. Cuando se pida “aplicar la Máxima MNC”, debe respetarse este comportamiento en el documento correspondiente.

## Formularios incorporados al catálogo

`assets/js/tramites/formularios-oficiales-datos.js` define los formularios que estaban marcados como “Próximamente”; `assets/js/tramites/formularios-oficiales.js` los integra al catálogo, carga los datos de Mi Perfil Docente cuando corresponde y permite conservar borradores locales, previsualizar, descargar e imprimir. Los PDF se generan con diseño ADC y contenido estático; no son copias editables de las plantillas oficiales. Cada trámite incluye un enlace a su fuente, y los formularios sensibles muestran un aviso sobre el almacenamiento local. Los datos no se envían a un servidor. La MNC se aplica a los campos compatibles con los mismos valores globales: línea negra centrada del 70% del campo y 0,5 mm. Como la normativa y los requisitos pueden cambiar, verificá el contenido y la fuente oficial antes de presentar el PDF.

### Correcciones de la auditoría del 12 de noviembre de 2026

Los 26 esquemas incluyen campos y avisos recuperados de los documentos oficiales consultados. CF-01 incorpora el enlace al Anexo IV y permite registrar varios cargos de un establecimiento. DF-01 diferencia la documentación faltante por causal. DL-02 contempla permisos. BA-01 conserva los requisitos documentales y separa la intervención de Registro y Control. N.º 4 admite varios agentes y N.º 5 permite una única selección del conjunto oficial.

Los requisitos de entrada se identifican con un asterisco. Se validan también correo, documento, fechas relacionadas y condiciones del trámite. Las oficinas intervinientes completan sus propios bloques y las firmas y sellos se realizan sobre el impreso. Las firmas quedan fuera de MNC. SC-01 conserva la excepción explícita de Calle.

MNC se restaura después de incorporar los controles al DOM. Las marcas se conservan al mover filas y ante actualizaciones del perfil. La línea tiene 70% de ancho centrado y 0,5 mm, equivalentes a `0.5 * 72 / 25.4` puntos en el PDF. Los campos completos ocultan la X. Radios, casillas de selección y casilleros de un dígito quedan excluidos.

El texto del PDF continúa en nuevas páginas cuando supera el espacio disponible. Los cambios de datos, marcas o filas invalidan la vista preliminar. Una generación iniciada antes de un cambio se descarta y permite volver a generar con los datos actuales.

Los borradores mantienen sus claves locales anteriores y registran `schemaVersion: 2`. Las migraciones de N.º 4 y TP-01 se ejecutan una sola vez. Los datos complementarios anteriores se muestran cuando contienen información y se identifican como complemento ADC. Las opciones retiradas y las antiguas marcas que entran en conflicto con requisitos actuales generan avisos de revisión.

### Lienzo editable de los formularios incorporados

El motor compartido muestra los formularios incorporados como documentos A4 de ADC con controles editables sobre los casilleros. `createLayout` en `assets/js/tramites/formularios-oficiales.js` calcula en puntos las páginas, textos, opciones y cajas. El lienzo y el PDF consumen esa misma distribución. SC-01 y BD-02 utilizan implementaciones específicas sobre sus plantillas oficiales.

Los controles permiten verificar datos precargados del Perfil Docente, completar datos específicos y aplicar MNC en los campos permitidos. Al enfocar un dato vinculado al perfil aparece su procedencia. Las correcciones del usuario se conservan. Si el perfil contiene un valor diferente, un aviso permite conservar el borrador o adoptar expresamente el dato del perfil. Esta decisión también se guarda en el dispositivo.

El documento dispone de zoom, ajuste al ancho y un acceso al primer dato pendiente. Los grupos repetibles mantienen sus acciones para agregar, quitar y mover filas. El texto extenso crea páginas de continuación. Las continuaciones permiten volver al campo de origen para editar su contenido completo. Los bloques administrativos se identifican con los títulos y avisos de cada formulario.

El zoom modifica la presentación del lienzo. La descarga y la impresión usan las dimensiones A4 del documento, con las mismas posiciones de texto, opciones y marcas MNC. Los controles de edición y navegación se presentan en la interfaz. Las firmas y sellos conservan sus espacios en el documento impreso.

Ejecutar `node --test tests/*.test.cjs`. La prueba de formularios usa Chrome y Playwright cuando están disponibles, genera PDF de prueba en la carpeta temporal del sistema y verifica los 26 recorridos, adaptación, persistencia, MNC, filas y validación. Requiere el runtime local de Playwright y pdf-lib o informa la omisión. La comprobación histórica `node tools/verify-structure.cjs` admite módulos intercalados y conserva intacto el manifiesto inicial.

### Máxima MBIT — Búsqueda inteligente de trámites

Solo interviene en Mis trámites y su buscador. `assets/js/tramites/busqueda-inteligente.js` normaliza texto/códigos y ordena coincidencias exactas, nombres, palabras clave, prefijos y errores leves (una edición en palabras de al menos cinco caracteres). No aproxima códigos administrativos distintos. `assets/js/tramites/buscador.js` reúne los metadatos reales de `adcOfficialFormsData`, las tarjetas canónicas del catálogo y el vocabulario ampliable `adcFormSearchMetadata` de `catalogo-datos.js`; conserva sus acciones de apertura. No agrega otra lista independiente de formularios ni altera Mi perfil, Calendario, guardado, formularios, máximas anteriores o frecuentes.

Las variantes BD-02/BD02/BD_02/BD 02/bd 2 y equivalentes de otras familias se comparan sin reescribir códigos. Los esquemas pueden agregar `keywords`, `searchCategory` y `status`. Los formularios actuales se reconocen al incorporarse al catálogo existente, sin nuevas condiciones por código. Para módulos adicionales, `adcMBIT.register({id,code,title,officialName,category,keywords,status,open})` agrega una entrada canónica con acción explícita. El registro no permite duplicar los identificadores/códigos existentes. Solo los estados `available`, `published` o `ready` se publican en búsqueda; `draft`, `pending` y `unpublished` quedan excluidos. Registrar/publicar en catálogo no realiza operaciones Git.

El buscador actualiza resultados locales inmediatamente, mantiene texto y categoría y conserva nodos cuando el resultado no cambia. Durante una búsqueda o filtro muestra únicamente los resultados filtrados, ocultando el catálogo completo para evitar duplicados visibles; al limpiar se recupera. Conserva el recorrido DL-01 para elegir motivo y la sugerencia BL-01→DL-01. Agrega categorías de formularios, un botón Limpiar búsqueda y Escape. El contador distingue motivos de formularios y el mensaje sin coincidencias solo aparece si ambos están vacíos.

`assets/css/tramites/buscador.css` se limita a las tarjetas y resultados de este catálogo. Separa nombre, código y acción; agrega foco, hover de 2 px, transición de 180 ms, movimiento reducido y colores Light/Dark. No alcanza la sección lateral de frecuentes. `tests/mbit.test.cjs` verifica variantes, relevancia, tildes, sinónimos, aproximación acotada, filtros, contador, teclado, temas/móviles, ausencia de duplicados, conservación de frecuentes/uso, registro de formularios futuros según estado y apertura de todos los formularios del catálogo.

### Máxima universal N.º 1 — Validación inteligente, guiada y no bloqueante

El componente `assets/js/core/validacion-guiada.js` expone `adcGuidedValidation.create({root,collect,save})`. `collect()` devuelve únicamente pendientes aplicables, con `{key,label,controls}`; permite un getter de controles y `reveal()` para abrir un grupo plegado sin modificar sus datos. Cada formulario conserva sus condiciones de obligatoriedad y validaciones particulares. `save()` delega en su guardado existente. `review({guided,action})` devuelve una promesa booleana; `cancel()` detiene la revisión. Para nuevos formularios se reutiliza este contrato, sin copiar la máquina de revisión. `controls(root)` ofrece detección básica de controles HTML obligatorios, excluyendo desactivados, ocultos y MNC.

La advertencia inicial muestra solo cantidad y dos alternativas principales: Revisar pendientes y Continuar igual, además de Cancelar. La guía desplaza/enfoca el campo, agrega un resaltado y una ayuda cercana, muestra progreso y ofrece Editar, Guardar y siguiente, Seguir igual y Cancelar. Las omisiones son transitorias, no se guardan como datos ni como MNC. Al finalizar se ofrece abrir la vista preliminar (o continuar con descarga/impresión, según la acción inicial) o volver al formulario. Las fechas partidas se agrupan en un único pendiente en BD-02 y el documento en casilleros de SC-01 se revisa como un solo número. La lista se recalcula al avanzar para respetar condiciones y datos editados. Al cancelar o cambiar de solapa se retiran ayudas/resaltados; no se abre el PDF ni se pierde lo ingresado.

Los estilos se limitan a `.adc-review` y `.adc-review-missing` en `assets/css/interfaz/validacion-guiada.css`, con adaptación a móviles, anuncios accesibles, ayuda asociada al campo y exclusión de impresión. La interfaz aclara que un borrador incompleto no implica validación administrativa oficial. No se modifican las plantillas oficiales, la Máxima MNC ni los valores de perfil para omitir un pendiente.

Integraciones: todos los esquemas del motor `formularios-oficiales.js`; BD-02; SC-01; OL-01; DL-01; impresión de DJ-01 y vista/impresión de DJ-02. En DL-01 se puede generar el fondo oficial sin inventar fechas ni cargos afectados cuando no existe un período informado; un pequeño editor de datos personales faltantes reutiliza `adcSetSharedField` únicamente al escribir el usuario. DJ-01 incluye los datos compartidos y las fechas de designaciones seleccionadas, abriendo los grupos cuando corresponde. DJ-02 conserva su filtro de licencias otorgadas y la separación de registros del docente; la revisión no otorga licencias ni recupera eliminadas. Los errores de contenido, fechas imposibles, encuadres sin confirmar y restricciones normativas se siguen validando: continuar con blancos no autoriza datos incompatibles.

Pruebas Chrome: formulario completo sin advertencia; resumen de incompletos; edición y siguiente; omisión; cancelación; finalización; repetición; cambios condicionales; fechas agrupadas; campos opcionales excluidos; conservación de valores; adaptación móvil; vista/descarga de SC-01 incompleto; DL-01 sin fechas inventadas; OL-01 incompleto; llamadas de impresión DJ-01/DJ-02 mediante sustitución de `window.print` en la prueba. La salida física a impresora requiere verificación manual.

### Máxima universal N.º 2 — Cursos, años y divisiones

`assets/js/core/cursos.js` expone `window.adcAcademic`, cargado antes de los módulos de perfil y trámites. `part(valor, 'year')` presenta `3°`; `part(valor, 'division'|'section')` presenta `2.ª`. Reconoce indicadores previos y repetidos sin duplicarlos. Conserva letras y denominaciones no numéricas. `divisionStyle: 'abbreviated'` permite `1ra/2da/3ra` y `'bare'` mantiene `1ª` en DL-01. Los valores ajenos al contexto académico, fechas, antigüedad y números administrativos no se transforman. No se deduce el contexto del nombre de una etiqueta.

`parts(entrada)` obtiene los componentes originales desde `adcCourseParts`, un objeto año/división o la cadena histórica `course`; no modifica la entrada. `course(entrada,{labeled:true})` devuelve `2° Año — 1.ª División`. El formato histórico ambiguo `13 = 1 / 3` se habilita exclusivamente mediante `legacyPacked:true` para conservar el comportamiento previo de DJ-01. Los demás consumidores no inventan divisiones.

Integraciones: BD-02 (selector, campos académicos y PDF), DJ-01 y su historial, DL-01 y su resumen, OL-01, referencias de cargos en DJ-02 y traslados. Los formularios del motor común declaran explícitamente `academicPart:'year'|'division'|'section'|'course'` y opcionalmente `academicFormat`; así se formatean campos y PDF desde el mismo adaptador. Están declarados los campos académicos de CF-01, DP-01, BD-02, MD-01, DL-02 y BD-01. El año calendario de IL-01 queda excluido. SC-01 y los formularios sin campos académicos no reciben transformaciones.

Para nuevos formularios, utilizar este módulo y declarar el contexto en el esquema; no copiar lógica ni sobrescribir el perfil para modificar su apariencia. Los campos se muestran formateados al precargarlos/recuperarlos y al terminar la edición. Se conservan originales en el perfil y borradores para cálculos, búsquedas, comparación de correcciones y MNC. No se alteran los mecanismos existentes de guardado, impresión ni validación.

Pruebas: `tests/cursos.test.cjs` cubre variantes, estilos, históricos y exclusión de números no académicos. La prueba Chrome de formularios verifica datos originales, selección de cargos/instituciones, recuperación, campos académicos del catálogo, año calendario IL-01 y exportación PDF.

### BD-02 sobre el PDF adjunto

Tipografía BD-02: el PDF oficial usa predominantemente Arial/ArialMT de 12 pt; Actuación Simple y la continuación del motivo usan Times New Roman de 9,96 pt, y la etiqueta del número de disposición es de 9,96 pt. El relleno respeta esos sectores: Arial y Times New Roman en pantalla; Helvetica y Times-Roman (equivalentes estándar PDF) en la exportación. No se distribuyen archivos de fuentes propietarias. Estas fuentes estándar no requieren una descarga externa. Las fechas toman como referencia el texto Arial de 12 pt de sus etiquetas; los subrayados originales de 14,04 pt permanecen intactos.

Cada campo ajusta individualmente su tamaño a sus dimensiones originales y márgenes internos, contrastando métricas de navegador y PDF. La reducción se limita a 7 pt, no se modifica el texto guardado y el tamaño de referencia se recupera al acortarlo. Pantalla y PDF usan el mismo tamaño calculado. Si aun a 7 pt el texto no cabe, el borrador lo conserva completo y la generación solicita acordar una solución, sin recortarlo ni reducirlo más. Esta regla no altera la precarga, MNC, selección de cargos ni permisos para continuar con datos vacíos.

Los datos requeridos que estén vacíos generan un aviso antes de vista preliminar, descarga o impresión. El docente elige «Revisar pendientes» o «Continuar igual», mediante la Máxima universal N.º 1. Esta autorización vale solo para esa acción y esos datos; no se guarda como aceptación permanente ni agrega tachaduras al PDF. Número de disposición permanece editable y sin MNC. Los datos inválidos, textos excedidos, selección de institución/cargos ausente y revisión de borradores anteriores siguen requiriendo resolución. Para titulares se conserva la indicación oficial de no consignar número de disposición.

La recuperación del perfil admite `adcCourseParts` (año y división), generado por el editor de cursos. Su validación sigue restringida a esas dos propiedades y valores escalares; rechazar este objeto impedía restaurar perfiles válidos y dejaba sin datos disponibles la precarga.

`assets/formularios/BD-02.pdf` es una copia íntegra del archivo `02-FORMULARIO-BD-02-Disposicion-de-Baja.pdf` aportado por el usuario. Su SHA-256 es `cca9e0b1d1630a809e6faf4881d94680d557337bbb0450dbdcee17ca9ad7beff`. Tiene dos páginas de 612,12 × 1008,12 puntos y cinco bloques fijos de cargos.

`assets/js/tramites/bd02.js` posiciona los controles sobre las imágenes de las páginas originales. Sus coordenadas se midieron en puntos a partir del PDF. Los estilos específicos están en `assets/css/tramites/bd02.css`. La ficha BD-02 del catálogo abre esta implementación mediante `adcBD02Open`.

Se precargan los datos personales disponibles y la aclaración de firma. La institución puede seleccionarse del perfil y se vincula por nombre al recuperar el borrador, porque sus identificadores internos pueden cambiar al reiniciar la aplicación. Al iniciar se pregunta la institución y luego se seleccionan explícitamente hasta cinco cargos u horas cátedra, incluso cuando el perfil tiene más. Solo se precargan los seleccionados, incluyendo la fecha de alta del último período registrado. Los bloques se asignan en el orden de selección; al quitar y volver a seleccionar un cargo se recuperan sus correcciones y MNC mediante su identificador estable djUid. Los bloques no utilizados se anulan con dos diagonales negras de 1 mm (72/25,4 puntos) en pantalla y PDF; esta anulación de bloque es independiente de MNC de campos (0,5 mm). Los campos vacíos no marcados recuperan los datos disponibles del perfil. Las correcciones y MNC se conservan ante cambios de perfil y las diferencias se muestran para revisión.

Las fechas se completan en sus espacios de día, mes y año, conservando las barras y subrayados impresos. El calendario sólo es un control de edición. Los cinco casilleros del código de motivo admiten dígitos individuales, avance con el teclado y pegado de códigos que quepan. Radios, casilleros de dígitos y campos obligatorios quedan excluidos de MNC.

El borrador utiliza `adc-bd02-borrador-v1`. Los datos del anterior `adc-official-form-bd02-draft-v1` se recuperan para revisión y se conservan también como respaldo descargable. La plantilla mantiene sus dos páginas y sus cinco bloques. Se avisa cuando existen datos excedentes o textos demasiado largos. La exportación de texto que exceda el espacio se detiene para acordar su ajuste.

El PDF final carga la plantilla adjunta, agrega los datos, actualiza las apariencias y aplana los campos, siguiendo el flujo de SC-01. Después dibuja las líneas MNC de 0,5 mm y 70% centrado. Se retiran las referencias de los widgets generados y se conservan las anotaciones que tuviera el original. El archivo final mantiene las dos páginas y sus dimensiones. Las firmas y sellos se realizan sobre el impreso.

La muestra `output/pdf/BD-02-ejemplo.pdf` contiene datos ficticios para revisar la alineación y una marca MNC. Sus imágenes están en la misma carpeta. La conformidad visual del usuario precede al trabajo sobre otro formulario.

### DJ-01 sobre el PDF oficial (CAS-01 + VPI Maestro)

`assets/formularios/DJ-01.pdf` es una copia íntegra de `materiales/DDJJ_Formulario.pdf` (2 páginas de 1008 × 612 puntos; SHA-256 `EB552CED19DCC14EF21D77F3C3A812B9D0CB1FA5CF2D7F6711E9A903C0417F82`).

- **Módulos y orden de carga:** `assets/js/tramites/dj01-casilleros.js` y `assets/css/tramites/dj01-casilleros.css` se cargan al final de `index.html`, después de `assets/js/editor/editor.js`, para no desplazar los índices `base-*` de ADC Studio ni alterar los contratos históricos de `dj01.js`. En Mis Trámites 2, la apertura de DJ-01 monta sus dos hojas dentro de VPI Maestro (`assets/js/motor01/vpi-motor.js` y `assets/js/tramites/mis-tramites2-documentos.js`).
- **Hoja 1:** casilleros autoajustables y centrados (con espacio superior antes del párrafo) distribuidos en filas dinámicas sobre la tabla oficial (9 filas predeterminadas protegidas, botón azul `+ Agregar una fila` y botón naranja `− Eliminar última fila` visible desde la fila 10 con confirmación si contiene datos, navegación por casilleros con `Shift+Flechas` y `Shift+Enter`, y compactación preservando leyenda legal y firma del docente), rayas `-------` en celdas vacías de `Licencia (Art. N)` a `Viernes` en filas ocupadas y diagonal dinámica desde la primera fila vacía (Col. 1) hasta el final de Col. 11 (`Hasta`).
- **Hoja 2 y exportación:** «**Presentada ante:**» combina edición libre con un desplegable de ancho completo debajo alimentado por «Mi perfil docente» y abre siempre antes de imprimir (`djPrint()`) la tarjeta de verificación de institución; **Lugar** (`dj01-p2-lugar`, ampliado hacia la izquierda y alineado a la derecha) toma la localidad de la institución + `, Chaco`, y **Fecha** (`dj01-p2-fecha`, alineada a la izquierda y expandida hacia la derecha) precarga la fecha de hoy en formato `"D de mes de AAAA"` con calendario integrado; **Apellido y Nombres** del comprobante (`dj01-p2-nombreizq`) mantiene tamaño mínimo `>= 9` y pasa a 2 líneas sobre la línea punteada si el nombre es muy largo; **Actividades privadas** conservan sus 2 cajas editables sin botón X (MNC-01); el comprobante inferior (`diaizq`, `mesizq`, `anioizq`) ofrece el casillero naranja de copia de fecha junto al ícono informativo `i` con tarjeta emergente; y **Beneficio de Jubilación / Tabla Ley-Importe-Cargo** (4 filas reales sin MNC-01) permanece inactivo hasta tildar «Marcar para editar (sólo jubilados)». Exportación mediante `buildPdf()` con relleno aplanado sobre `DJ-01.pdf`.
- **Almacenamiento y pruebas:** conserva su estado local en `adc_dj01_casilleros_v1` mediante `adcUserStorage` (aislado por cuenta como `sólo local`, sin sincronización remota automática). Verificado con `tests/dj01-casilleros.test.cjs` y `tests/dj01-vpi-maestro.test.cjs`.

# Ajustes visuales versionables

ADC Studio permite edición visual local y online por sesión; sólo el guardado directo es exclusivo de localhost. **Commit to local** conecta `assets/js/editor/puente-local.js` con `tools/local-editor-bridge.cjs` y guarda directamente en el registro versionable. Inicio: `npm run dev:editor`. Ver [editor local, respaldo y límites](editor-local.md) y [ADC Studio](adc-studio.md).

La tuerquita puede exportar ajustes para incorporarlos a `assets/datos/ajustes-pagina.json`. El puente compartido vive en `assets/js/editor/ajustes-proyecto*.js`; `tools/importar-ajustes.cjs` valida e incorpora el archivo sin ejecutar Git. Ver [flujo, conservación y límites](ajustes-visuales.md).

Revisión actualizada de rutas, recursos y prioridades: [revisión estructural del 14/11/2026](revision-estructural-2026-11-14.md).

La fecha de presentación del popup de enfermedad en Mis Trámites reutiliza `adcRequestCalendarView.nextPresentation`: busca la próxima obligación posterior a Hasta, desde el día actual de Chaco, excluyendo fines de semana y cierres registrados. Sin cobertura institucional completa se muestra como estimación; sin intervalos horarios no se inventa una fecha. No modifica el PDF oficial ni guarda nuevas claves.

El popup inicia el foco en Días indicados (opcional), seguido de Desde con Tab. Presenta la fecha automática como `Lunes, 07 de diciembre del 2026` y permite una fecha manual mediante control de fecha con calendario. La fecha manual tiene prioridad al generar DL-01; si queda vacía se usa la sugerencia automática.

Enfermedad común se divide en tres pasos: institución, período con Seguir y presentación con resumen. Aceptar confirma la sugerencia; una fecha manual la reemplaza. Volver al período conserva las entradas y requiere revisar nuevamente la presentación.

## Inicio en prueba — 03/12/2026

La nueva distribución se implementa sobre la fachada existente en `prueba-inicio-docente`, sin publicación. `interfaz/inicio-dia.js` adapta datos existentes; no crea persistencia ni motores de formularios. Diseño, contratos, resultados y pendientes se documentan en [Inicio](inicio-fachada.md#nuevo-inicio--revisión-local-del-03122026). Este documento de estructura sigue siendo la referencia arquitectónica; no se encontró un archivo independiente denominado Documento Maestro y no se inventa una promoción maestra.

## TIJ-01 y posición del tablero de Ajustes — 04/12/2026

TIJ-01 pertenece a ADC Studio (`editor/tijera.js`) en login y aplicación. Se retiraron los botones, las cajas sintéticas y el historial independiente de VPI Maestro. El corte se realiza manteniendo el clic izquierdo, arrastrando la línea naranja y soltando dentro de una caja creada en Ajustes, sin controles. Se cancela con Escape, al perder la captura o al soltar fuera. Rechaza cortes diagonales, partes menores a 16 px locales, texto atravesado o contenido en ambas partes. La caja original conserva su identidad y contenido; la parte vacía tiene identificador nuevo y geometría independiente. Los cortes antiguos conservan su formato. No corta el PDF oficial. La operación `splitBox` usa el contrato, guardado y Deshacer/Rehacer compartidos de Studio; los candados existentes siguen aplicándose.

El agarre «Mover tablero» permite arrastrar el panel, conserva la posición por pantalla/cuenta y la limita al viewport al redimensionar. Flechas desplazan el tablero y la tecla Inicio permite recuperarlo hacia la esquina. La posición es una preferencia local, excluida de sincronización. Verificaciones de navegador en login/aplicación, restauración de corte y posición, teclado, viewport móvil, ausencia de TIJ-01 en el visor y regresiones del editor. No se modifica autenticación ni se habilita edición para cuentas sin permisos.

Verificación de cierre TIJ-01 (04/12/2026): las 19 pruebas iniciales de Studio, herramientas, TIJ-01 y VPI aprobaron; también se verificó por separado geometría, rechazo de diagonales y mínimo de 16 px. La suite completa ejecutó 142 pruebas: 134 aprobadas, 7 fallos y 1 omitida. Se identificó y corrigió una regresión del breadcrumb del PDF: VPI notifica ahora explícitamente la apertura/cierre a adcTramiteNavigation, sin depender de capas TIJ. Los otros seis fallos se reprodujeron con la revisión anterior fb7ba8a en una copia local: tamaño del avatar (contact-icon-web), dos pruebas de DJ-01 (validación Hoja 2 e historial), restauración de PDF del editor, desborde de clima y desborde de Inicio. No se modifican esas funciones como efecto secundario. La prueba omitida de formularios requiere su entorno opcional. Son verificaciones con fixtures locales, sin afirmar funcionamiento publicado ni impresión física.


ADC Studio permite redimensionar desde cualquier punto de los cuatro bordes del marco, con una zona de agarre transparente de 10 px y cursor según la dirección. Conserva los ocho puntos, el movimiento desde el interior, los candados y el historial compartido. Verificado en login y aplicación: cuatro bordes fuera de los puntos, reducción, Escape y Deshacer (fixtures locales).

El inspector de ADC Studio conserva las modificaciones pendientes de X/Y/Ancho/Alto hasta pulsar Aceptar. Aplica las medidas editadas en una sola operación del historial compartido, con conversión cm/px y escala del elemento; valida números y dimensiones mínimas antes de modificar. Cambiar selección o unidades descarta el borrador de medidas. Los elementos protegidos o bloqueados mantienen deshabilitada la aplicación.

El inspector selecciona el valor completo al enfocar X/Y/Ancho/Alto para reemplazarlo con el teclado y acepta coma o punto decimal. Informa si la selección está bloqueada (con indicación de Desbloquear) o protegida. Las medidas se aplican con Aceptar y los candados estructurales se conservan.

Inicio usa una grilla adaptable para mantener saludo, próxima clase, accesos, clima, recomendación, día no laborable y noticias dentro del escritorio. Se reemplazaron sólo las operaciones geométricas y de capas de Inicio de la distribución base que imponían anchos/desplazamientos fijos; se conservan candados, otros ajustes, formularios y borradores locales. La altura disponible se recalcula al cambiar el encabezado o viewport. En celular los bloques siguen el flujo vertical; contenido extenso del clima o clases conserva desplazamiento dentro de su tarjeta en escritorio. Verificado con ajustes reales del proyecto, modos claro/oscuro, 1366x768, 1440x900, 1920x1080 y sin desborde horizontal desde 320 px.

El tablero de Inicio se centra con un ancho máximo de 36 cm CSS (1360,63 px) y un alto objetivo de 20 cm CSS (755,91 px). Si la ventana es menor, reduce el tamaño disponible; en celular conserva el flujo vertical. Las medidas corresponden al tablero de tarjetas, sin encabezado ni pie.

Las gestiones de TRA-01 y Largo tratamiento conservan sus colecciones locales y adaptadores. `almacenamiento-usuario.js` proyecta cada gestión como registro independiente al outbox existente; `sincronizacion-usuario.js` conserva CAS, verificación y resolución explícita de conflictos. La ampliación de consentimiento incluye seguimiento, último paso y correcciones DJ-01. `interfaz/sincronizacion.js` comunica el estado a las tarjetas existentes de Mis trámites, sin hidratar formularios activos ni añadir un cliente de base de datos. Ver `docs/gestiones-paso-a-paso.md` y `docs/sincronizacion-usuarios.md`.
