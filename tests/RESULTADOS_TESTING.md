# ADC — Resultados de testing de 10 perfiles ficticios

**Cierre Git autorizado — 29/12/2026:** se incluyen la Etapa 4, la decisión de fachada única, sus pruebas y documentación en un commit de `pruebas/validacion-laboral-etapa-1`, con push a esa misma rama. Las menciones «sin commit/push» en las secciones siguientes describen sus verificaciones anteriores a este cierre. Se conservan los resultados y fallos documentados; este guardado no significa publicación ni aprobación de toda la suite. `main`, Pages y Duelo siguen bajo candado. El ZIP original de perfiles permanece local y fuera del commit.

## Fachada única vigente — 29/12/2026

**Implementado localmente por autorización del propietario:** la fachada publicada se monta siempre desde `assets/js/interfaz/inicio.js`. Se retiró la condición que en demo requería `adc-inicio=1` y permitía la cabecera histórica con `adc-inicio=0`. Ambos valores históricos ahora usan la misma fachada. Los nodos antiguos continúan ocultos como soporte de arranque y ADC Studio; no se eliminaron IDs ni se modificaron estilos de la fachada, formularios, Supabase, autenticación o permisos.

La decisión permanente se agregó a `AGENTS.md`, `docs/estructura.md` y `docs/inicio-fachada.md`. En `tests/inicio.test.cjs` se actualizó el estado de inicio esperado y se agregó una prueba funcional de las tres variantes de URL. En la preparación de `tests/inconsistencias-ui.test.cjs` se navega explícitamente a Perfil Docente porque la fachada vigente abre Inicio; se conservaron sus comprobaciones, incluida la de unicidad global de IDs.

### Pruebas relacionadas ejecutadas

Comando: `node --require <adaptador-temporal-Chrome> --test --test-concurrency=2 tests/inicio.test.cjs tests/cuenta-menu.test.cjs tests/inconsistencias-ui.test.cjs tests/inconsistencias-navegacion.test.cjs tests/motor-inconsistencias.test.cjs tests/perfil-validacion-preventiva.test.cjs tests/tramites-navegacion.test.cjs tests/tramites-subnav-scroll.test.cjs`.

| Suite | Resultado |
| --- | --- |
| `inicio.test.cjs` | 2 PASS. Fachada única sin parámetro / `0` / `1`, una sola cabecera visible, logo y controles en su ubicación vigente, temas claro/oscuro, 1440 y 390 px, navegación conservando perfil, demo sin Admin y redirección de acceso intacta; recorrido previo de Inicio, temas y borradores conservado. |
| `cuenta-menu.test.cjs` | 1 PASS. Menú de cuenta, temas, móvil emulado y cierre. |
| `inconsistencias-navegacion.test.cjs` | 7 PASS, incluida contenedora. |
| `motor-inconsistencias.test.cjs` | 8 PASS, incluida contenedora. |
| `perfil-validacion-preventiva.test.cjs` | 24 PASS, incluida contenedora; diez perfiles originales intactos. |
| `tramites-navegacion.test.cjs` | 1 PASS. |
| `inconsistencias-ui.test.cjs` | 5 PASS y 2 FAIL: falla el caso de unicidad global de IDs y su contenedora. |
| `tramites-subnav-scroll.test.cjs` | 1 PASS y 1 FAIL: desborde de OL-01 guiado a 1440 px. |
| **Total Node** | **52 pruebas: 49 PASS, 3 FAIL**, con las contenedoras indicadas. Dos hallazgos diferentes; no tres defectos independientes. |
| `architecture:check` / `git diff --check` | PASS / PASS. |

### Fallos contrastados con el arranque anterior

1. **Unicidad global:** se repite el ID SVG `adcFlagShineCh` en dos gradientes creados por Inicio. Se comprobó tanto con la fachada predeterminada nueva como sirviendo `inicio.js` desde HEAD y activando la fachada anterior mediante `adc-inicio=1`. La comprobación de IDs de `inconsistencias-ui.test.cjs` se mantuvo y continúa en FAIL; no se debilitó para aprobar. No hay cambio de datos ni perjuicio visual demostrado por esa repetición. Corrección fuera del alcance de esta decisión, registrada para revisión final.
2. **OL-01 guiado:** la prueba de apilado conserva el fallo «OL-01 guiado 1440 · ancho adaptable» en `tramites-subnav-scroll.test.cjs:58`. Se repitió con `inicio.js` original de HEAD servido sólo en memoria, obteniendo el mismo `true !== false`. No se modificó OL-01 ni se alteró su diseño para corregirlo como efecto secundario.

El contraste utilizó un adaptador temporal de lectura de `inicio.js`, sin checkout, cambios de rama ni escritura de fuentes originales. Las pruebas fueron locales, con servidor demo y servicios externos bloqueados; no se certifica sesión real de Supabase, producción o móviles físicos. Los cambios locales previos de Etapa 4 se conservaron. `main`, Pages y Duelo permanecen intactos. No se hizo commit, push ni publicación de esta decisión.

## Etapa 4/6: navegación guiada y resolución en Perfil Docente (28/12/2026)

**Estado: PASS (local, sin commit/push/publicación).** Implementada la resolución guiada, confirmación explícita de advertencias revisables, «Resolver siguiente» y regreso al origen sobre el motor y diseño de las etapas 2 y 3. Sin cambios en `validacion-guiada.js`, `index.html`, `presentacion.js`, Supabase, **Duelo**, `AGENTS.md` ni los 10 perfiles JSON originales. `main` permanece intacta en `5f4ea02`.

### Archivos creados o modificados

- **Modificados:**
  - `assets/js/interfaz/inconsistencias.js`: mapeo determinista de `fieldId` (`perfil`, `inst:<id>:office`, `entry:<ref>:schedule|interval|period|turno|cargoName`, DJ-01 Hoja 2 incluyendo `domicilio` → `dj01-p2-domicilio`, DL-01); protección ante destinos ambiguos/F04 (`ENTRY_DUPLICATE_UID`) o inexistentes; expansión automática de acordeones sin perder borradores; barra guía `#adcGuidanceBar` (con firma determinista para preservar foco al revalidar) con **«Volver a revisión»** / **«Volver al trámite»**, **«Resolver siguiente»**, **«Confirmar revisión»** (solo advertencias `reviewable` pendientes) y **«Seguir editando»**; confirmación inline en tarjetas con explicación previa y reutilización de `confirmReview()`; API pública ampliada (`canResolve`, `resolve`, `resolveNext`, `returnToOrigin`, `closeGuidance`, `getActiveGuidance`) lista para Etapa 5 sin desplegar todavía el panel en otros trámites.
  - `assets/css/interfaz/validacion-guiada.css`: estilos de acciones de tarjeta, caja de confirmación inline, barra guía `#adcGuidanceBar` (claro/oscuro, móvil `390px`, `@media print`) y resaltado temporal `.adc-inc-target` / `.adc-inc-target-pulse` respetando `prefers-reduced-motion: reduce`.
  - `tests/inconsistencias-ui.test.cjs`: actualizada la lista blanca de botones del Centro para admitir los botones autorizados de Etapa 4.
- **Creado:** `tests/inconsistencias-navegacion.test.cjs`.
- **Actualizados:** `docs/estructura.md` y `tests/RESULTADOS_TESTING.md` (histórico preservado).

### Pruebas ejecutadas (Chrome headless local, servicios externos bloqueados)

| Suite / comprobación | Resultado | Notas |
| --- | --- | --- |
| `tests/inconsistencias-navegacion.test.cjs` | **7 PASS** (6 subpruebas + contenedora) | Resolver DNI inválido → corregir → multi-resolución (`PROFILE_DNI_INVALID` + `DL01_IDENTITY_REQUIRED`) → volver conservando borrador; múltiples instituciones/cargos (F02 en `inst[1]` / `uid-b2` sin abrir `inst[0]`, F03 en DJ-01, contrato `domicilio` → `dj01-p2-domicilio`); «Resolver siguiente» priorizando rojo → naranja → azul y callback reutilizable `Volver al trámite`; confirmación explícita de advertencia revisable, cancelación, invalidación al editar y rechazo en error rojo / sin botón en informativos; destino ambiguo F04 sin «Resolver» ni navegación incorrecta; `prefers-reduced-motion`, `Escape` preservando foco en barra guía, móvil `390px` claro/oscuro sin desborde, `@media print`, `canResolve` en los 10 perfiles y hashes SHA-256 intactos. |
| `tests/inconsistencias-ui.test.cjs` | **7 PASS** | Centro visual de Etapa 3 y microajustes (`avisos informativos`, 2 columnas en `390px`, 1 en `320px`) sin regresiones. |
| `tests/motor-inconsistencias.test.cjs` | **8 PASS** | Motor de Etapa 2 sin regresiones. |
| `tests/perfil-validacion-preventiva.test.cjs` | **24 PASS** | Etapa 1 (F01–F04, 10 perfiles y carga manual) sin regresiones. |
| `tests/perfil-normal.test.cjs` | **1 PASS** | Distribución de Perfil Docente intacta. |
| `tests/dj01-validacion.test.cjs` | **2 PASS** | Validadores DJ-01 intactos. |
| `tests/dj01-profile-review.test.cjs` | **1 PASS** | Revisión compartida DJ-01 intacta. |
| `tests/dj01-casilleros.test.cjs` (`Prueba A`) | **1 PASS** | Reejecutada en serie; contrato de domicilio, impresión y PDF aplanado intactos. |
| `tests/dl01-formato-hojas.test.cjs` | **1 PASS** | Formato de hojas DL-01 intacto. |
| `tests/mis-tramites2.test.cjs` | **1 PASS** | Snapshot `before.profile === after.profile` y navegación MT2 intactos. |
| `tests/arquitectura.test.cjs` | **2 PASS** | Dependencias y orden de carga intactos. |
| `node tools/auditar-arquitectura.cjs --check` | **PASS** | `missingLiteralReferences: 0`, `duplicateLoads: 0`, `prefixUnsafe: 0`, `caseCollisions: 0`, `identicalAssetGroups: 0`. |
| `git diff --check` | **PASS** | Sin errores de formato. |
| **Total ejecutado** | **55 PASS, 0 FAIL, 0 BLOCKED** | Verificación exclusivamente local (sin pruebas online ni móviles físicos). |

### Destinos verificados y efecto colateral corregido durante las pruebas

- **Destinos verificados:** `dni`, `perfilNumeroCalle`, `perfilRegistro`, `inst:<id>:office`, `entry:<ref>:schedule:<day>` (multi-institución y acordeones contraídos), `entry:<ref>:period:<ref>:<desde|hasta>` (DJ-01), `dj01-p2-domicilio` / `domicilio` (Hoja 2 DJ-01), `dj01-p2-presentada`, `dl01` (`desde`, `hasta`, `escuelaSelect`), y exclusión segura de `ENTRY_DUPLICATE_UID` (F04).
- **Corrección preventiva aplicada:** en la primera corrida de Etapa 4, `renderGuidanceBar()` reconstruía el DOM en cada refresco y hacía perder el foco antes de `Escape`. Se agregó firma determinista y restauración de foco por `data-adc-gb-action`, resolviéndolo de raíz.

### Capturas del recorrido (en `output/etapa4-navegacion/`, ignorado por Git)

- `1-revision-tarjetas-etapa4.png`
- `2-resolver-campo-resaltado-escritorio.png`
- `3-corregido-barra-guia-escritorio.png`
- `4-resolver-movil-light.png`

### Pendientes

- **Etapa 5:** integración controlada del panel y contrato `Volver al trámite` en OL-01, DJ-02, SC-01, BD-02, Exámenes y TRA-01.
- **Etapa 6:** pruebas finales, móviles físicos, impresión física, fallos preexistentes `dl01-interfaz.test.cjs:174` y `dj01-casilleros.test.cjs:636`, y temporización intermitente de `dj01-casilleros.test.cjs` (`Prueba A`).

## Etapa 3/6: centro visual de inconsistencias en Perfil Docente (28/12/2026)

**Estado: PASS (local, sin commit/push/publicación).** Implementada exclusivamente la capa visual «Revisión de tus datos» en Perfil Docente reutilizando `window.adcInconsistencies` de la Etapa 2. Sin botones ni lógica de resolución guiada (Etapa 4), sin cambios en el motor (`validacion-guiada.js`), sin cambios en `presentacion.js`, otros trámites, Supabase, **Duelo**, `AGENTS.md` ni los 10 perfiles JSON originales. `main` permanece intacta en `5f4ea02`.

### Archivos creados o modificados

- **Creado:** `assets/js/interfaz/inconsistencias.js` (montaje como `<div id="adcInconsistencyCenter">` antes de `1. Datos personales` para preservar `#profile > section:first-child`; consumo de `revalidate()`, `getActive()`, `groupBy('institution')` y `count()`; actualización en vivo sin duplicados por firma determinista; acciones exclusivas «Ver revisión» / «Seguir editando» y `Escape`).
- **Modificado:** `assets/css/interfaz/validacion-guiada.css` (tarjetas rojo/naranja/azul con ícono + texto, distinción de advertencias revisadas, aviso «Impide finalizar documento», temas claro/oscuro, responsive 320px/390px y `@media print`).
- **Modificado:** `index.html` (una sola etiqueta `<script src="assets/js/interfaz/inconsistencias.js"></script>` al final del documento).
- **Regenerados:** `docs/arquitectura-inventario.json` y `docs/arquitectura-mapa.md` (`node tools/auditar-arquitectura.cjs`).
- **Creado:** `tests/inconsistencias-ui.test.cjs`.
- **Actualizados:** `docs/estructura.md` (plan completo 1–6 y seguimiento de Etapa 3) y `tests/RESULTADOS_TESTING.md` (esta sección superior; histórico preservado).

### Pruebas ejecutadas (Chrome headless local, servicios externos bloqueados)

| Suite / comprobación | Resultado | Notas |
| --- | --- | --- |
| `tests/inconsistencias-ui.test.cjs` | **7 PASS** (6 subpruebas + contenedora) | Ubicación/estado contraído y ausencia de botones de Etapa 4; comparación exacta contra `adcInconsistencies` en los 10 perfiles originales; estado vacío discreto sin afirmar completitud; múltiples gravedades rojo/naranja/azul + bloqueo + advertencia revisada separada del contador pendiente + edición en vivo sin duplicados; teclado (`Enter`/`Space`/`Escape` devolviendo foco a «Ver revisión») sin modificar datos; `@media print` oculto; contrato `domicilio` → `dj01-p2-domicilio` y hashes SHA-256 de los 10 JSON intactos. |
| `tests/motor-inconsistencias.test.cjs` | **8 PASS** | Motor de Etapa 2 sin regresiones. |
| `tests/perfil-validacion-preventiva.test.cjs` | **24 PASS** | F01–F04, los 10 perfiles y carga manual sin regresiones. |
| `tests/perfil-normal.test.cjs` | **1 PASS** | Distribución de Perfil Docente en 320–1440px, claro/oscuro e IDs únicos intactos. |
| `tests/dj01-validacion.test.cjs` | **2 PASS** | Validadores DJ-01 intactos. |
| `tests/dj01-profile-review.test.cjs` | **1 PASS** | Revisión compartida DJ-01 intacta. |
| `tests/dj01-casilleros.test.cjs` (`Prueba A`) | **1 PASS** | Contrato `domicilio` → `dj01-p2-domicilio`, impresión y PDF aplanado intactos. (En la primera corrida concurrente falló por temporización en `fechaBtn.isVisible()` bajo carga; al reejecutarlo en serie aprobó 1/1 y se verificó `display: none` en impresión.) |
| `tests/dl01-formato-hojas.test.cjs` | **1 PASS** | Formato de hojas DL-01 intacto. |
| `tests/mis-tramites2.test.cjs` | **1 PASS** | Snapshot `before.profile === after.profile` y navegación MT2 intactos. |
| `tests/arquitectura.test.cjs` | **2 PASS** | Referencias, orden de carga y secretos excluidos intactos. |
| `node tools/auditar-arquitectura.cjs --check` | **PASS** | `missingLiteralReferences: 0`, `duplicateLoads: 0`, `prefixUnsafe: 0`, `caseCollisions: 0`, `identicalAssetGroups: 0`. |
| `git diff --check` | **PASS** | Sin errores de formato ni espacios residuales. |
| **Total ejecutado** | **48 PASS, 0 FAIL, 0 BLOCKED** | Verificación exclusivamente local (sin pruebas online ni móviles físicos). |

### Capturas generadas (en `output/etapa3-inconsistencias/`, ignorado por Git)

- `estado-vacio-escritorio-claro.png` (1440px, claro, sin inconsistencias automáticas)
- `panel-expandido-escritorio-claro.png` (1440px, claro, rojo/naranja/azul + advertencia revisada)
- `panel-expandido-escritorio-oscuro.png` (1440px, oscuro)
- `panel-expandido-movil-light.png` (390px, claro, sin desborde horizontal)
- `panel-expandido-movil-dark.png` (390px, oscuro, sin desborde horizontal)

### Pendientes y límites

- **Etapa 4 (pendiente de autorización):** navegación guiada y resolución («Resolver», «Resolver siguiente», «Volver al trámite», confirmación explícita de excepciones, enfoque y desplazamiento al campo).
- **Etapa 5:** integración con OL-01, DJ-02, SC-01, BD-02, Exámenes y TRA-01.
- **Etapa 6:** pruebas finales, móviles físicos, impresión física, fallos preexistentes `dl01-interfaz.test.cjs:174` y `dj01-casilleros.test.cjs:636`, y fallo intermitente de temporización en `dj01-casilleros.test.cjs` (`Prueba A`: `fechaBtn.isVisible()` en `@media print` bajo carga concurrente; en serie aprobó 1/1).

## Etapa 2/6: motor central de inconsistencias (28/12/2026)

**Verificación de cierre y guardado en rama de prueba:** antes del commit de Etapa 2, HEAD y el remoto de `pruebas/validacion-laboral-etapa-1` seguían en `e0e937a`; los archivos de esta etapa estaban sin guardar en Git. En este cierre se repitieron las siete suites indicadas más abajo: **39 PASS, 0 FAIL, 0 BLOCKED** (incluidas las dos contenedoras). También aprobó `architecture:check`. El alcance, las decisiones de contrato y las integraciones pendientes se actualizaron en [docs/estructura.md](../docs/estructura.md), conservando el historial. Se guarda y sube un commit separado a la rama de prueba, sin modificar `main`, Pages ni el trámite de Duelo. La frase «sin commits/push» del registro de implementación siguiente describe el momento previo a este cierre; no su estado posterior. El ZIP original se conserva fuera del commit y la Etapa 3 no se inicia.

**Estado: PASS.** Implementada únicamente la lógica interna del motor centralizado (`window.adcInconsistencies` y `window.adcGuidedValidation.inconsistencies`) dentro del módulo núcleo existente `assets/js/core/validacion-guiada.js`. Sin tarjetas visuales, paneles nuevos, navegación guiada, cambios HTML/CSS, cambios en los diez perfiles originales, cambios en `AGENTS.md` ni commits/push/publicación.

### Archivos creados o modificados

- **Modificados (mínimos y reversibles):**
  - `assets/js/core/validacion-guiada.js`: agrega `window.adcInconsistencies` (y `window.adcGuidedValidation.inconsistencies`) preservando intactos `create`, `controls` y `createBlocking`.
  - `assets/js/tramites/dj01-conflictos.js`: expone `getAll()` e `isAcknowledged(id)` en `window.adcDJ01Conflicts` para reutilizar el detector sin duplicarlo.
  - `assets/js/tramites/dj01-guia.js`: publica `window.adcDJ01Guide = Object.freeze({ getIssues: () => issues() })`.
  - `assets/js/perfil/respaldos.js`: invoca `recordImportFailure` y `recordImportSuccess` en `importJSONFile`, sin cambiar el formato JSON ni los mensajes existentes.
- **Creados:**
  - `tests/motor-inconsistencias.test.cjs`: pruebas focalizadas para los 12 requisitos de la Etapa 2.
- **Actualizados:**
  - `tests/RESULTADOS_TESTING.md` (esta sección superior; resultados históricos preservados).

### Contrato común y decisión de estado vs bloqueo

Cada inconsistencia normalizada expone: `id`, `code`, `severity` (`error | warning | info`), `status` (`pending | reviewed | resolved`), `title`, `message`, `source`, `institutionId`, `entryId`, `fieldId`, `formId`, `ruleId`, `reviewable`, `canContinueEditing` y `blocksFinalization` (sin PII en `id`, `code`, `fieldId` ni `ruleId`).

**Decisión sobre `blocked`:** el estado por inconsistencia no duplica `'blocked'`, porque el bloqueo de salida se modela de forma ortogonal con `blocksFinalization: boolean` (evitando mezclar ciclo de vida con gravedad o bloqueo). A nivel operativo/documental, `canFinalize(formId, context)` devuelve `status: 'blocked' | 'review_required' | 'ready'`, y `inspectBackup()` / `getLastImportResult()` devuelven `status: 'blocked'` cuando una importación JSON inválida fue detenida preservando el perfil previo.

### Persistencia acotada de confirmaciones

- No se persisten alertas derivables en `localStorage` ni en `sessionStorage`.
- Sólo se persisten confirmaciones explícitas (`confirmReview`) en `sessionStorage` bajo `adc_inconsistencies_reviews_v1`, aisladas por `scope` de cuenta, con caducidad de 24 horas (`REVIEW_TTL_MS`) y huella (`fingerprint`). Al cambiar los datos relacionados, expirar o dispararse `adc:account-locked`, la confirmación se invalida automáticamente.

### Validadores y módulos conectados

- Perfil Docente (`adcPersonalValid`, `adcBirthDate`, `perfilInicioActividad`, opcionales `perfilNumeroCalle` y `perfilRegistro`).
- Instituciones, cargos y horarios (F01 vigencia laboral, F02 cantidades/estructura `schedule`, F03 fechas civiles y períodos invertidos, F04 unicidad `djUid`, opcional `office`).
- DJ-01 (`adcDJ01Conflicts.getAll` / `isAcknowledged`, `adcDJ01Guide.getIssues`, `adcDjTransferMode` / `adcTransferIssues`, `djReviewPending` preservando el contrato `domicilio` → `dj01-p2-domicilio`).
- DL-01 (`adcDL01Affected`, `adcDL01NeedsReview`, `mapping`, `turnoNormalizado`, `dl01CodigoCargo`, `adcDueloRelation`).
- Importación de respaldos JSON (`validateProfileBackup` / `importJSONFile` con `inspectBackup`, `recordImportFailure`, `recordImportSuccess` y `getLastImportResult`).

### API disponible para las etapas 3 y 4

`getActive`, `getAll`, `getResolved`, `getById`, `getContext`, `filter`, `groupBy` (`severity`, `institution`, `entry`, `form`, `source`, `code`, `related`), `count`, `countPending`, `canFinalize`, `revalidate`, `confirmReview`, `clearReview`, `inspectBackup`, `recordImportFailure`, `recordImportSuccess`, `getLastImportResult` y `resetState`.

### Pruebas ejecutadas (entorno local aislado con Chrome headless)

| Suite / comprobación | Resultado | Notas |
| --- | --- | --- |
| `tests/motor-inconsistencias.test.cjs` | **8 PASS** (7 subpruebas + contenedora) | F01–F04, contrato sin PII, severidades `error`/`warning`/`info`, `dj01-p2-domicilio`, transiciones `pending → resolved`, rechazo de confirmación en `error`/`info`, confirmación e invalidación por cambio/bloqueo de cuenta, filtros/agrupaciones/contadores, bloqueo aislado por documento/institución, los 10 perfiles originales intactos y respaldos inválidos conservando el perfil previo. |
| `tests/perfil-validacion-preventiva.test.cjs` | **24 PASS** (23 subpruebas + contenedora) | Sin regresiones en Etapa 1; hashes SHA-256 de los 10 JSON intactos. |
| `tests/dj01-validacion.test.cjs` | **2 PASS** | Contrato y validadores DJ-01 conservados. |
| `tests/dj01-casilleros.test.cjs` (`Prueba A`) | **1 PASS** | Contrato de domicilio y PDF aplanado conservados. |
| `tests/dj01-profile-review.test.cjs` | **1 PASS** | Revisión compartida DJ-01 conservada. |
| `tests/dl01-formato-hojas.test.cjs` | **1 PASS** | Formato de 1 y 2 hojas DL-01 conservado. |
| `tests/arquitectura.test.cjs` | **2 PASS** | Dependencias y orden de carga intactos. |
| `node tools/auditar-arquitectura.cjs --check` | **PASS** | `missingLiteralReferences: 0`, `duplicateLoads: 0`, `prefixUnsafe: 0`, `caseCollisions: 0`, `identicalAssetGroups: 0`. |
| `git diff --check` | **PASS** | Sin conflictos ni errores de formato. |
| **Total único ejecutado** | **39 PASS, 0 FAIL, 0 BLOCKED** | Sin pruebas online ni modificación de servicios remotos. |

### Riesgos / efectos colaterales y pendientes para Etapa 5

- **Riesgo bajo:** `adcInconsistencies` se ejecuta sólo bajo demanda (o al importar un respaldo en `importJSONFile`); no altera los flujos visuales ni las validaciones actuales de DJ-01/DL-01.
- **Pendientes para Etapa 5 (integración extensa de formularios):** conectar automáticamente la interfaz visual de OL-01, DJ-02, SC-01, BD-02, formularios oficiales genéricos, recorrido de Exámenes y asistentes TRA-01 (incluyendo la sustitución controlada de sus paneles de aviso existentes cuando la Etapa 3/4 lo apruebe). El trámite por **Duelo** permanece bajo MODO CANDADO y no se modificó.

## Etapa 1.1: contrato de domicilio DJ-01 (28/12/2026)

**Estado: PASS.** Resuelta exclusivamente la discrepancia histórica de `dj01-casilleros.test.cjs:409`; los resultados de Etapa 1 que siguen se mantienen como registro histórico.

| Identificador | Contrato conservado |
| --- | --- |
| `key: domicilio` | Clave lógica definitiva de la inconsistencia, ya utilizada por el validador. No se renombró. |
| `fieldId: dj01-p2-domicilio` | Correspondencia explícita con el campo real `#djSheet2 [data-dj01-input="dj01-p2-domicilio"]`. No se modificó el identificador ACC1. |
| `controls[0]` | Referencia al mismo control DOM real. `djValidationField('domicilio')` y `djValidationField('dj01-p2-domicilio')` resuelven a ese único control. |

La correspondencia se declara una vez en `djValidationFieldIds`, dentro del módulo existente DJ-01. `fieldId` es metadato del resultado transitorio de validación; no se agregó a respaldos, borradores ni otros formatos JSON. Los demás identificadores y las validaciones F01–F04 no se modificaron en esta etapa.

**Pruebas ejecutadas y resultados:**

- `dj01-casilleros.test.cjs`, únicamente **Prueba A**: PASS. Se vació el campo real, se comprobó una sola inconsistencia con mensaje «Domicilio — Falta completar.», clave histórica, identificador físico y control exacto. El botón existente «Corregir» enfocó el domicilio de Hoja 2. Al completar nuevamente el campo, desapareció la inconsistencia. También aprobó el resto de Prueba A, incluida su generación de PDF aplanado.
- `dj01-validacion.test.cjs`: 2 PASS.
- `dj01-profile-review.test.cjs`: 1 PASS.
- `perfil-validacion-preventiva.test.cjs`: 24 PASS según Node (23 subpruebas y su contenedora), con los diez perfiles y verificación de sus hashes originales, sin cambios en F01–F04.
- Total ejecutado en Etapa 1.1: **28 PASS, 0 FAIL** según el contador de Node, incluida la contenedora citada.
- `architecture:check` y `git diff --check`: PASS.

Ejecución local con servidor demo en loopback, contexto de navegador aislado, servicios externos bloqueados y Chrome instalado mediante el adaptador temporal de lanzamiento de la etapa anterior. No se instalaron dependencias. No se reejecutó toda la suite ni se certificaron pruebas online.

**Reproducción:** `node --test --test-name-pattern="Prueba A|conserva el autocompletado|valida los datos obligatorios" tests/dj01-casilleros.test.cjs tests/dj01-validacion.test.cjs`, y `node --test --test-concurrency=2 tests/perfil-validacion-preventiva.test.cjs tests/dj01-profile-review.test.cjs`. En este entorno Windows se antepuso `--require` con el adaptador temporal que dirige Playwright al ejecutable Chrome instalado; no se cambió la lógica de las pruebas para seleccionar el navegador.

**Pendientes documentados para Etapa 6, sin cambios ni nueva ejecución en Etapa 1.1:**

1. **DL-01 — cantidad de páginas:** `dl01-interfaz.test.cjs:174` esperaba dos páginas y obtuvo una; la prueba específica de formatos aprobó en Etapa 1. Aclarar la discrepancia entre escenario, expectativa y salida antes de certificar ese recorrido. No hay pérdida de materias demostrada con la evidencia disponible.
2. **DJ-01 — expectativa desactualizada del resumen:** la comprobación histórica de `dj01-casilleros.test.cjs:636` esperaba visible `#djProfileLiveSummary`, aunque el comportamiento aprobado lo oculta para evitar duplicación. Revisar esa expectativa en Etapa 6 sin restaurar el panel eliminado.

**Cambios exclusivos de Etapa 1.1:** `assets/js/tramites/dj01.js`, el bloque de domicilio de `tests/dj01-casilleros.test.cjs` y esta sección del informe. Se conservaron todos los cambios locales anteriores. Sin cambios de diseño, navegación, JSON, otros formularios, distribución ni perfiles originales. Sin commit, push, publicación ni avance a Etapa 2.

## Correcciones posteriores: Etapa 1/6 (28/12/2026)

Los hallazgos F01–F04 de la auditoría histórica que sigue se corrigieron localmente. No hubo commit, push, publicación ni avance a la Etapa 2.

| Corrección | Estado | Evidencia ejecutada |
| --- | --- | --- |
| F01: vigencia laboral | PASS | P02/P03/P06 después de la baja; extremos inclusivos, varios períodos, huecos y designaciones sin término. Los datos insuficientes se conservan con aviso de revisión. |
| F02: cantidades | PASS | Rechazo de texto, negativos, fracciones, estructura incompleta, NaN/infinito en memoria, nulos y booleanos; perfil visible y almacenamiento anterior intactos. DJ-01 usa un total pendiente en lugar de NaN y bloquea la salida final inválida. |
| F03: fechas | PASS | Rechazo de fechas invertidas e inexistentes; edición real de fecha de baja, bloqueo del PDF y de Continuar; conservación y recuperación del borrador y nueva validación al corregir. |
| F04: identidades | PASS | Rechazo de identificadores repetidos dentro de una institución y entre instituciones; selección independiente de cargos válidos; protección ante duplicados históricos sin regenerar identificaciones. |
| Carga manual | PASS | Controles reales de cantidades y fechas, a 1440 y 390 px; entrada negativa, vacía, válida y corrección posterior, sin conversión silenciosa a cero ni límites máximos legales nuevos. |

**Prueba focalizada:** `tests/perfil-validacion-preventiva.test.cjs`: 24 PASS según el contador de Node (23 subpruebas y su prueba contenedora). Incluye los diez perfiles originales mediante FileReader, exportación real a Blob, reimportación sin pérdida de horarios y generación técnica del PDF DJ-01. Los hashes SHA-256 de los diez archivos originales permanecieron iguales. Estas pruebas no certifican todos los recorridos de trámites ni la validez normativa de los perfiles.

**Regresiones relacionadas:** diez pruebas adicionales PASS, distribuidas en `perfil-normal`, `perfil-horarios-prestacion`, `dj01-validacion` (dos), `dj01-orden-cargos`, `dl01-formato-hojas`, `dj01-profile-review`, `mt2-justificada` y dos casos de `dj01-casilleros`. Sumando cada prueba única una sola vez: **34 PASS y 3 FAIL preexistentes**, incluyendo la prueba contenedora de la nueva suite.

**Fallos previos confirmados, sin corregir en esta etapa:**

- `tests/dl01-interfaz.test.cjs:174`: se obtiene una página donde la prueba espera dos.
- `tests/dj01-casilleros.test.cjs:409`: no encuentra el control pendiente de Hoja 2 esperado.
- `tests/dj01-casilleros.test.cjs:636`: una comprobación de la declaración viva obtiene false en lugar de true.

Los tres se repitieron con los ocho módulos modificados servidos desde `git show HEAD:<ruta>`, exclusivamente en memoria, conservando la rama y los archivos de trabajo. Fallaron en las mismas líneas y con los mismos valores antes y después de las correcciones. No se presentan como regresiones nuevas ni como pruebas aprobadas.

**Verificaciones adicionales:** `architecture:check` PASS (sin referencias faltantes, cargas duplicadas, rutas inseguras por prefijo ni colisiones de mayúsculas); `git diff --check` PASS. Los ensayos usaron servidor demo en loopback, contextos de navegador aislados y conexiones externas bloqueadas. Se utilizó Chrome instalado mediante un adaptador temporal de lanzamiento para las pruebas existentes; no se instalaron dependencias.

**Archivos de implementación modificados:** `perfil/respaldos.js`, `perfil/instituciones.js`, `perfil/datos-personales.js`, `tramites/dl01-reglas.js`, `tramites/dl01-pdf.js`, `tramites/dj01.js`, `tramites/dj01-casilleros.js` y `tramites/mis-tramites2-documentos.js`, todos bajo `assets/js/`. Se agregó la prueba focalizada y se actualizó este informe. Las plantillas, diseño, navegación, claves de almacenamiento, formatos JSON, Supabase y distribución no se modificaron.

**Efectos esperados y límites:** respaldos con cantidades inválidas, fechas laborales inválidas o identidades repetidas ahora se rechazan antes de reemplazar el perfil. La edición incompleta o incorrecta se conserva como pendiente/borrador; no se certifica como declaración completa. Una vigencia desconocida conserva el registro y requiere revisión, sin inventar fechas. El ensayo de 390 px es una emulación de ancho en Chrome de escritorio: quedan sin comprobar dispositivos móviles físicos, teclados móviles reales y otros navegadores. El PDF exportado anteriormente corresponde a la auditoría previa a estas correcciones locales.

> **Actualización 28/12/2026:** la sección 14 incorpora pruebas de los recorridos completos de siete motivos con diez perfiles: 57 expedientes completos, un rechazo esperado de Exámenes y 12 casos con alguna salida bloqueada. Los conteos de la auditoría inicial se conservan como históricos.

Fecha: 27/12/2026, zona America/Buenos_Aires. Revisión auditada: `5f4ea029d518978f8f691cec58e73a1dba66dd79`.

## 1. Resultado y alcance

Se analizaron **10 perfiles originales**, con **21 instituciones y 23 cargos/asignaturas**. No se detectaron errores sintácticos, identificadores duplicados ni fechas civiles inválidas en estos originales. El LEEME incluido en el ZIP confirma que P09 tiene domicilio incompleto y una designación sin período, y P10 superposición intencional: no se clasifican como fallos de generación de perfiles.

Se contabilizaron **1.154 casos terminados: 1.147 PASS y 7 FAIL**, más **2 intentos BLOCKED por límite/estado del navegador**. Los siete FAIL son reproducciones de **cuatro hallazgos distintos**: tres de gravedad alta y uno media. No se acreditó un hallazgo crítico. La falta de hallazgos críticos no prueba ausencia de defectos.

Un PASS significa exclusivamente que se cumplió el escenario de la fila. Apertura, selección de un motivo, generación técnica de bytes PDF y autorización de una licencia son comprobaciones distintas. **No se aprueban integralmente los 31 formularios ni los 43 motivos.**

| Grupo ejecutado | Casos terminados | Resultado |
|---|---:|---|
| Validación estructural real de originales | 10 | 10 PASS |
| Importar con FileReader y exportar Blob real | 10 | 10 PASS, con normalizaciones documentadas |
| Guardar perfil y recargar página | 10 | 10 PASS |
| Filas DJ-01 y colector de pendientes/conflictos | 10 | 10 PASS, incluyendo casos intencionales |
| Apertura de 31 formularios × 10 perfiles | 310 | 310 PASS de apertura y controles; no equivale a trámite terminado |
| Selección de 43 motivos y leyendas × 10 perfiles | 430 | 430 PASS técnicos; no valida normativa ni todos los asistentes |
| Constructor DJ-01 y lectura de identidad PDF | 10 | 10 PASS |
| Constructor DL-01, cinco motivos × 10 perfiles | 50 | 50 PASS técnicos; NO se infiere autorización de UI |
| Editar campo y reabrir borrador de 25 genéricos × 10 perfiles | 250 | 250 PASS; no incluye recarga integral de esos borradores |
| Robustez sobre copias modificadas en RAM | 5 | 2 PASS, 3 FAIL |
| Selección posterior a baja en P02/P03/P06 | 3 | 3 FAIL |
| DJ-01 con período invertido: pendientes + PDF | 1 | 1 FAIL |
| Enfermedad: institución y primeros pasos con P01 | 1 | 1 PASS parcial, no recorrido completo |
| Exámenes: bloqueo de perfil exclusivamente suplente P03 | 1 | 1 PASS |
| Edge: 10 importaciones y 31 aperturas con P10 | 41 | 41 PASS smoke |
| Pruebas existentes seleccionadas | 11 | 11 PASS de sus propias fixtures/aserciones |
| architecture:check, sin regenerar archivos | 1 | PASS |
| **Total de casos terminados** | **1.154** | **1.147 PASS / 7 FAIL** |

## 2. Entorno y límites de seguridad

- Se reutilizaron Playwright instalado, Chrome 159.0.8154.113, Edge 159.0.4402.78, pdf-lib y PDF.js del repositorio; ninguna dependencia instalada.
- Se reutilizó `tools/motor01-preview.cjs`, que sirve ADC en loopback con la configuración demo existente. Contextos de navegador efímeros, sin perfil del navegador del docente.
- Interceptación de todas las peticiones del navegador: sólo se permitió el origen HTTP de loopback; solicitudes externas se abortaron. No se inició sesión, no se contactaron Supabase ni servicios de producción y no se ejecutaron tareas de publicación/fuentes.
- Importación mediante `#importJSON.setInputFiles` con bytes originales. Exportación ejecutando `exportJSON()` y leyendo el Blob en memoria; se evitó la descarga física del archivo JSON.
- PDF generados en RAM y analizados con PDF.js, sin guardar PDF ni capturas. No se imprimió ni se envió documentación.
- Los 310 smoke tests iniciales usaron un contexto nuevo por perfil. El lote posterior de borradores reutilizó un banco demo local, reemplazando el perfil y marcando cada formulario con un valor AUDIT distinto; no acredita aislamiento remoto ni independencia de borradores entre usuarios reales.
- No se ejecutó `npm test`, `test:ci`, `build` ni `build:pages`: incluyen tareas que pueden escribir configuración, dist, respaldos o capturas. No se cambiaron rutas de Chrome en archivos. Se usó `executablePath` sólo en RAM porque el channel chrome configurado busca una ruta inexistente en este equipo.
- Único archivo nuevo de esta auditoría: `tests/RESULTADOS_TESTING.md`. Los originales y el ZIP permanecieron intactos; se compararon sus SHA-256 con las entradas del ZIP sin extraerlo.

## 3. Importador, exportador y contrato real

Implementación: `assets/js/perfil/respaldos.js`: `validateProfileBackup()` (línea 17), `importJSONFile()` (35), `applyData()` (4), `data()` (1), `exportJSON()` (16), `save()` (2). Instituciones: `assets/js/perfil/instituciones.js:addInst()` (7).

El validador comprueba objetos/arreglos y valores escalares; no es un validador semántico completo. Reconoce inst/entries, djIntervals, djPeriods, schedule, adcCourseParts, historial DJ y borrador de traslado. En intervalos y períodos admite objetos planos con escalares. Acepta schedule con escalares no numéricos; no comprueba unicidad de djUid ni orden de las fechas de designación. Los campos escalares desconocidos no constituyen necesariamente un rechazo; las extensiones estructuradas desconocidas de una entrada sí se rechazaron en la prueba de robustez.

No se encontraron campos inesperados en las estructuras de los diez originales. No se generaliza esta conclusión a todos los formatos históricos posibles.

Normalizaciones observadas al importar/exportar:

1. DNI de ocho dígitos pasa a formato con puntos, conservando sus dígitos.
2. Antigüedad vacía se calcula con inicioActividad en modo auto: P01 14a9m; P02 10a9m; P03 3a8m; P04 18a9m; P05 15a9m; P06 23a9m; P07 9a9m; P08 17a9m; P09 27a9m; P10 16a9m, al momento de la ejecución. Son valores dependientes de fecha.
3. P03/P04/P05/P06/P09/P10 reciben contactos/fuente/fecha de instituciones reconocidas desde el catálogo local; localidad puede normalizarse a RESISTENCIA y el IES recibe office 1438. No hubo consulta online para este enriquecimiento. No se publican aquí los contactos.
4. Sin diferencias en cargos, asignaturas, horarios, períodos, UID ni situaciones de revista de los originales. Guardado y recarga conservaron el perfil ya normalizado.

Los DNI 95 millones y correos example.invalid son marcadores ficticios documentados; no se exige que sean cuentas o documentos reales. CUE y códigos de cargo vacíos son deliberados para no inventar valores oficiales. Registro, celular y teléfono faltantes no se declaran inválidos universalmente: su necesidad depende del formulario.

## 4. Resultados por perfil

| Perfil | Archivo | Instituciones / entradas | Niveles | Revistas | Original: importación/exportación/recarga | Observación |
|---|---|---:|---|---|---|---|
| P01 | ADC_TEST_01_Inicial.json | 1 / 1 | Inicial | Titular | PASS | Sin incompatibilidad en los escenarios originales ejecutados. |
| P02 | ADC_TEST_02_Primario.json | 2 / 2 | Primario | Interino, Suplente | PASS | Original compatible; falla específica al seleccionar obligaciones después de una baja (F01). |
| P03 | ADC_TEST_03_Suplente_Secundario.json | 3 / 4 | Secundario | Suplente | PASS | Original compatible; falla específica al seleccionar obligaciones después de una baja (F01). |
| P04 | ADC_TEST_04_Preceptor_Auxiliar.json | 2 / 2 | Secundario | Titular, Interino | PASS | Sin incompatibilidad en los escenarios originales ejecutados. |
| P05 | ADC_TEST_05_Bedel_Superior.json | 2 / 2 | Superior | Titular, Interino | PASS | Sin incompatibilidad en los escenarios originales ejecutados. |
| P06 | ADC_TEST_06_Secretaria.json | 2 / 2 | Secundario, Superior | Titular, Suplente | PASS | Original compatible; falla específica al seleccionar obligaciones después de una baja (F01). |
| P07 | ADC_TEST_07_Tecnica.json | 1 / 2 | Secundario | Interino | PASS | Sin incompatibilidad en los escenarios originales ejecutados. |
| P08 | ADC_TEST_08_Bibliotecaria.json | 2 / 2 | Primario, Secundario | Titular, Interino | PASS | Sin incompatibilidad en los escenarios originales ejecutados. |
| P09 | ADC_TEST_09_Directivo.json | 2 / 2 | Superior | Titular, Interino | PASS | DJ-01 detecta fecha de alta faltante. Número de calle vacío: no se infiere obligación legal universal. |
| P10 | ADC_TEST_10_Multinivel_Conflictos.json | 4 / 4 | Secundario, Superior | Titular, Suplente, Interino | PASS | Detecta dos solapamientos de 40 min los lunes. |

## 5. Hallazgos reproducibles (no corregidos)

### F01 — Alta: DL-01 selecciona obligaciones fuera del período laboral

- Archivo/función: assets/js/tramites/dl01-reglas.js:4, adcDL01Affected(). Calcula con schedule y días de la semana, sin consultar djPeriods.
- Originales afectados en la reproducción: P02, P03 y P06. No se modificaron para provocar el problema.
- P02: institución 2, dj-adctest02-e002, baja 18/12/2026, fecha consultada martes 22/12/2026: devuelve la entrada.
- P03: institución 1, dj-adctest03-e001, baja 18/12/2026, fecha consultada lunes 21/12/2026: devuelve la entrada.
- P06: IES, dj-adctest06-e002, baja 15/12/2026, fecha consultada jueves 17/12/2026: devuelve la entrada.
- Esperado: considerar las ventanas de designación o advertir explícitamente que el cargo no estaba vigente en la fecha; no asumir vigencia por schedule solo.
- Obtenido: filas afectadas incluyen esas entradas. Tres FAIL.
- Reproducción: importar el perfil en banco demo; ejecutar adcDL01Affected(inst[1], '2026-12-22', '2026-12-22') para P02; usar inst[0]/21-12 para P03 e inst[1]/17-12 para P06. Inspeccionar uid y hasta de djPeriods.
- Impacto: riesgo de indicar cargos/horas improcedentes en una licencia. Es una falla comprobada del selector compartido; no se afirma que se haya completado la salida de todos los asistentes guiados con estas fechas.
- Recomendación: reutilizar las reglas de vigencia existentes y considerar todos los períodos, sus extremos inclusivos y estados sin término. Cuando la vigencia es desconocida, pedir confirmación; no borrar ni completar períodos silenciosamente.

### F02 — Alta: schedule no numérico es admitido y produce NaN

- Archivo/funciones: assets/js/perfil/respaldos.js:17 validateProfileBackup(), :35 importJSONFile(); assets/js/tramites/dj01.js:271 djSnapshotRows().
- Escenario derivado, no defecto de los JSON originales: clonar P01 en RAM y poner inst[0].entries[0].schedule[0] = 'abc'.
- Esperado: rechazo antes de sustituir el perfil, o una revisión bloqueante del dato no numérico.
- Obtenido: «Respaldo importado; guardalo si querés conservarlo»; djBuildLiveSnapshot().rows[0].hours devuelve NaN. El colector de DJ-01 sólo informa presentada/lugar, sin advertir sobre esta carga semanal. Un FAIL.
- Riesgo: cálculos/horas declaradas incoherentes. No se afirma que el PDF final contenga literalmente NaN: se verificó su llegada al modelo de filas.
- Recomendación: validar longitud de schedule, números finitos no negativos y compatibilidad con el tipo de cargo, sin imponer topes legales no verificados. Preparar una importación transaccional antes de aplicar datos.

### F03 — Alta: período invertido llega al PDF de DJ-01 sin pendientes

- Archivo/funciones: perfil/respaldos.js:17 y :35; tramites/dj01.js:1264 djReviewPending(); tramites/dj01-casilleros.js:buildPdf().
- Escenario derivado: copia de P01, período desde=2013-03-01, hasta=2010-01-01, modo=fecha.
- Obtenido inicial: importación aceptada; el colector no advierte inversión de fechas. En la verificación adicional se completaron únicamente Presentada ante y Lugar mediante los controles de documento. djReviewPending() devolvió [] y buildPdf() produjo 681.670 bytes. PDF.js extrajo tanto 01/03/2013 como 01/01/2010. Dos FAIL del mismo hallazgo (validación y PDF).
- Esperado: advertencia bloqueante sobre Hasta anterior a Desde, antes de considerar lista la declaración.
- Recomendación: fechas civiles válidas y orden cronológico en importación y en el validador compartido de salida. Conservar la información original para corregirla explícitamente.

### F04 — Media: UID repetido une dos entradas diferentes

- Archivo/funciones: perfil/respaldos.js:17; perfil/instituciones.js:7 addInst(); tramites/dj01.js djSelected()/djSelect(), con identidad por djUid.
- Escenario derivado: duplicar en memoria la única entrada de P01 conservando djUid y el ID del período.
- Obtenido: importación aceptada con dos filas del mismo UID. El detector sí presenta cinco avisos de intervalos duplicados; esos avisos no equivalen a validar identidad. Al ejecutar djSelect(uid,false), las filas seleccionadas pasan de 2 a 0: una selección afecta ambas entradas. Un FAIL, con reproducción adicional dentro del mismo escenario.
- Esperado: no admitir identidad ambigua sin una decisión explícita. Los perfiles originales no tienen UID duplicados.
- Recomendación: verificar unicidad dentro de cada respaldo y comunicar las referencias afectadas. No regenerar UID silenciosamente si existen borradores/historial vinculados.

### Observaciones que NO se clasifican como defectos

- Nacimiento inválido en una copia: el importador lo admite, pero checkValidity() del control de nacimiento devuelve false. PASS sólo del detector del campo; no se acredita validación semántica completa del importador.
- Una extensión objeto desconocida en una entrada fue rechazada con «Archivo JSON no válido», manteniendo el perfil anterior del banco. PASS de rechazo estructural.
- P09: DJ-01 marca dj-adctest09-e002.desde faltante. Número de calle vacío no produjo un bloqueo específico; verificar administrativamente si es exigible según documento/domicilio. No inventar esa obligación.
- P10: detector getActive() informa dos conflictos overlap de 40 minutos el lunes. No son duplicados falsos ni errores de generación.
- Exámenes/P03: el asistente moderno, tras elegir la institución 1, muestra «No corresponde licencia por exámenes», explica que sólo hay cargos suplentes y ofrece elegir otra institución o volver al catálogo, sin Continuar. PASS de restricción implementada. No se certifica aquí su vigencia normativa externa.

## 6. Matriz de cobertura de formularios × perfiles

Cada columna de perfil representa una ejecución separada. Las cuatro primeras columnas fijan trámite, escenario, esperado y obtenido. Los estados de una fila se aplican sólo a ese escenario.

### A. Apertura y controles: 310 ejecuciones Chrome

No hubo excepciones ni modificación del perfil al abrir los documentos. Se registraron controles editables y campos precargados; los campos poblados con clave apellido/nombres/dni inspeccionados no mostraron identidad de otro perfil. No se declara que todo campo vacío deba autocompletarse.

| Trámite / caso | Escenario | Esperado | Obtenido | P01 | P02 | P03 | P04 | P05 | P06 | P07 | P08 | P09 | P10 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| DJ-01 · Cargos y horarios | Apertura y lienzo/controles | Abrir sin excepción y sin mutar perfil | Abierto, controles presentes, perfil intacto | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| DJ-02 · Licencias anteriores | Apertura y lienzo/controles | Abrir sin excepción y sin mutar perfil | Abierto, controles presentes, perfil intacto | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| OL-01 · Solicitud de licencia | Apertura y lienzo/controles | Abrir sin excepción y sin mutar perfil | Abierto, controles presentes, perfil intacto | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| SC-01 · Certificación de servicios docentes | Apertura y lienzo/controles | Abrir sin excepción y sin mutar perfil | Abierto, controles presentes, perfil intacto | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| SR-01 · Reconocimiento médico | Apertura y lienzo/controles | Abrir sin excepción y sin mutar perfil | Abierto, controles presentes, perfil intacto | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| CF-01 · Cambio de funciones | Apertura y lienzo/controles | Abrir sin excepción y sin mutar perfil | Abierto, controles presentes, perfil intacto | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| TRASLADO · Solicitud de Traslado Transitorio | Apertura y lienzo/controles | Abrir sin excepción y sin mutar perfil | Abierto, controles presentes, perfil intacto | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| INTERINOS · SOLICITUD DE INSCRIPCION DE DOCENTES INTERINOS Y SUPLENTES CON EXPECTATIVAS | Apertura y lienzo/controles | Abrir sin excepción y sin mutar perfil | Abierto, controles presentes, perfil intacto | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| REUBICACION · Establecimiento donde se desempeña en condiciones de Reubicación | Apertura y lienzo/controles | Abrir sin excepción y sin mutar perfil | Abierto, controles presentes, perfil intacto | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| N° 3 · Modificación de Datos de Identificación del Agente | Apertura y lienzo/controles | Abrir sin excepción y sin mutar perfil | Abierto, controles presentes, perfil intacto | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| N° 6 · Alta / Baja / Modificación de Datos de Familiares | Apertura y lienzo/controles | Abrir sin excepción y sin mutar perfil | Abierto, controles presentes, perfil intacto | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| N° 7 · Baja de asignaciones familiares | Apertura y lienzo/controles | Abrir sin excepción y sin mutar perfil | Abierto, controles presentes, perfil intacto | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| BD-07 · Opción de Seguros | Apertura y lienzo/controles | Abrir sin excepción y sin mutar perfil | Abierto, controles presentes, perfil intacto | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| BENEFICIARIOS · Designación de beneficiarios | Apertura y lienzo/controles | Abrir sin excepción y sin mutar perfil | Abierto, controles presentes, perfil intacto | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| INCAPACIDAD · Formulario de Solicitud de Beneficio de Incapacidad | Apertura y lienzo/controles | Abrir sin excepción y sin mutar perfil | Abierto, controles presentes, perfil intacto | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| SEGURO · Solicitud de Descuento por Seguro | Apertura y lienzo/controles | Abrir sin excepción y sin mutar perfil | Abierto, controles presentes, perfil intacto | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| N° 1 · Ingreso de datos del agente | Apertura y lienzo/controles | Abrir sin excepción y sin mutar perfil | Abierto, controles presentes, perfil intacto | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| N° 4 · Cambio de jurisdicción | Apertura y lienzo/controles | Abrir sin excepción y sin mutar perfil | Abierto, controles presentes, perfil intacto | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| N° 5 · Cambio de situación del agente | Apertura y lienzo/controles | Abrir sin excepción y sin mutar perfil | Abierto, controles presentes, perfil intacto | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| ACTA · Acta de designación | Apertura y lienzo/controles | Abrir sin excepción y sin mutar perfil | Abierto, controles presentes, perfil intacto | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| DL-01 · Licencias y permisos | Apertura y lienzo/controles | Abrir sin excepción y sin mutar perfil | Abierto, controles presentes, perfil intacto | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| DP-01 · Disposición de alta | Apertura y lienzo/controles | Abrir sin excepción y sin mutar perfil | Abierto, controles presentes, perfil intacto | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| BD-02 · Disposición de baja | Apertura y lienzo/controles | Abrir sin excepción y sin mutar perfil | Abierto, controles presentes, perfil intacto | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| MD-01 · Movimientos provisorios | Apertura y lienzo/controles | Abrir sin excepción y sin mutar perfil | Abierto, controles presentes, perfil intacto | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| DL-02 · Interrupción de licencia | Apertura y lienzo/controles | Abrir sin excepción y sin mutar perfil | Abierto, controles presentes, perfil intacto | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| IL-01 · Informe mensual por enfermedad | Apertura y lienzo/controles | Abrir sin excepción y sin mutar perfil | Abierto, controles presentes, perfil intacto | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| TP-01 · Tareas pasivas | Apertura y lienzo/controles | Abrir sin excepción y sin mutar perfil | Abierto, controles presentes, perfil intacto | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| DF-01 · Documentación faltante | Apertura y lienzo/controles | Abrir sin excepción y sin mutar perfil | Abierto, controles presentes, perfil intacto | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| SI-01 · Solicitud de informes | Apertura y lienzo/controles | Abrir sin excepción y sin mutar perfil | Abierto, controles presentes, perfil intacto | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| BA-01 · Baja del escalafón general | Apertura y lienzo/controles | Abrir sin excepción y sin mutar perfil | Abierto, controles presentes, perfil intacto | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| BD-01 · Causal de baja | Apertura y lienzo/controles | Abrir sin excepción y sin mutar perfil | Abierto, controles presentes, perfil intacto | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |

### B. Borradores genéricos: 250 ejecuciones Chrome

Se modificó un campo textual editable no administrativo, se dispararon input/change y se reabrió el formulario. Se comparó el valor del mismo data-adc-field. Se prueba recuperación en el mismo banco/sesión, no cierre de navegador ni sincronización. BD-02 usa su adaptador específico y no se incluye aquí.

| Trámite / caso | Escenario | Esperado | Obtenido | P01 | P02 | P03 | P04 | P05 | P06 | P07 | P08 | P09 | P10 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| SR-01 · Reconocimiento médico | Editar y reabrir borrador | Conservar el valor de prueba del campo | Mismo valor al reabrir | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| CF-01 · Cambio de funciones | Editar y reabrir borrador | Conservar el valor de prueba del campo | Mismo valor al reabrir | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| TRASLADO · Solicitud de Traslado Transitorio | Editar y reabrir borrador | Conservar el valor de prueba del campo | Mismo valor al reabrir | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| INTERINOS · SOLICITUD DE INSCRIPCION DE DOCENTES INTERINOS Y SUPLENTES CON EXPECTATIVAS | Editar y reabrir borrador | Conservar el valor de prueba del campo | Mismo valor al reabrir | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| REUBICACION · Establecimiento donde se desempeña en condiciones de Reubicación | Editar y reabrir borrador | Conservar el valor de prueba del campo | Mismo valor al reabrir | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| N° 3 · Modificación de Datos de Identificación del Agente | Editar y reabrir borrador | Conservar el valor de prueba del campo | Mismo valor al reabrir | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| N° 6 · Alta / Baja / Modificación de Datos de Familiares | Editar y reabrir borrador | Conservar el valor de prueba del campo | Mismo valor al reabrir | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| N° 7 · Baja de asignaciones familiares | Editar y reabrir borrador | Conservar el valor de prueba del campo | Mismo valor al reabrir | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| BD-07 · Opción de Seguros | Editar y reabrir borrador | Conservar el valor de prueba del campo | Mismo valor al reabrir | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| BENEFICIARIOS · Designación de beneficiarios | Editar y reabrir borrador | Conservar el valor de prueba del campo | Mismo valor al reabrir | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| INCAPACIDAD · Formulario de Solicitud de Beneficio de Incapacidad | Editar y reabrir borrador | Conservar el valor de prueba del campo | Mismo valor al reabrir | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| SEGURO · Solicitud de Descuento por Seguro | Editar y reabrir borrador | Conservar el valor de prueba del campo | Mismo valor al reabrir | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| DP-01 · Disposición de alta | Editar y reabrir borrador | Conservar el valor de prueba del campo | Mismo valor al reabrir | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| MD-01 · Movimientos provisorios de docentes | Editar y reabrir borrador | Conservar el valor de prueba del campo | Mismo valor al reabrir | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| DL-02 · Interrupción de licencia | Editar y reabrir borrador | Conservar el valor de prueba del campo | Mismo valor al reabrir | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| IL-01 · Informe mensual por enfermedad | Editar y reabrir borrador | Conservar el valor de prueba del campo | Mismo valor al reabrir | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| TP-01 · Tareas pasivas | Editar y reabrir borrador | Conservar el valor de prueba del campo | Mismo valor al reabrir | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| DF-01 · Documentación faltante | Editar y reabrir borrador | Conservar el valor de prueba del campo | Mismo valor al reabrir | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| SI-01 · Solicitud de informes | Editar y reabrir borrador | Conservar el valor de prueba del campo | Mismo valor al reabrir | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| BA-01 · Baja del escalafón general | Editar y reabrir borrador | Conservar el valor de prueba del campo | Mismo valor al reabrir | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| BD-01 · Causal de baja | Editar y reabrir borrador | Conservar el valor de prueba del campo | Mismo valor al reabrir | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| N° 1 · Ingreso de datos del agente | Editar y reabrir borrador | Conservar el valor de prueba del campo | Mismo valor al reabrir | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| N° 4 · Cambio de jurisdicción | Editar y reabrir borrador | Conservar el valor de prueba del campo | Mismo valor al reabrir | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| N° 5 · Cambio de situación del agente | Editar y reabrir borrador | Conservar el valor de prueba del campo | Mismo valor al reabrir | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| ACTA · Acta de designación | Editar y reabrir borrador | Conservar el valor de prueba del campo | Mismo valor al reabrir | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |

### C. PDF: 60 ejecuciones Chrome

Se usaron constructores existentes y PDF.js, en RAM. DL-01 se evaluó con la primera institución, período 14–18/09/2026 y presentación 21/09/2026; sin completar un expediente real. La generación técnica incluso para Exámenes de un suplente no se interpreta como autorización: el bloqueo de UI se comprobó por separado. Se revisó identidad textual, número de páginas positivo y bytes; no la exactitud visual de todos los casilleros ni la pertinencia jurídica del motivo.

| Trámite / caso | Escenario | Esperado | Obtenido | P01 | P02 | P03 | P04 | P05 | P06 | P07 | P08 | P09 | P10 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| DJ-01 | Constructor PDF y lectura de identidad | PDF legible con apellido y DNI del perfil | Identidad correcta; perfil sin cambios | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| DL-01 · Enfermedad o lesión común | Constructor PDF, sin inferir validación UI | PDF legible con apellido y DNI del perfil | Bytes/páginas generados; identidad correcta | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| DL-01 · Inasistencias (justificada) | Constructor PDF, sin inferir validación UI | PDF legible con apellido y DNI del perfil | Bytes/páginas generados; identidad correcta | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| DL-01 · Exámenes | Constructor PDF, sin inferir validación UI | PDF legible con apellido y DNI del perfil | Bytes/páginas generados; identidad correcta | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| DL-01 · Asuntos particulares | Constructor PDF, sin inferir validación UI | PDF legible con apellido y DNI del perfil | Bytes/páginas generados; identidad correcta | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| DL-01 · Duelo | Constructor PDF, sin inferir validación UI | PDF legible con apellido y DNI del perfil | Bytes/páginas generados; identidad correcta | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |

Los PDF de los otros **29 documentos** están **NOT TESTED con los diez perfiles**. También están NOT TESTED la descarga/impresión final de todos los expedientes y la geometría visual exhaustiva. Los originales no proporcionan tres asignaturas en una misma institución afectada: el caso DL-01 de dos hojas no quedó cubierto por estos diez perfiles. La existencia de tests/dl01-formato-hojas.test.cjs no se cuenta como ejecución en esta auditoría.

## 7. Motivos de trámite: cobertura y normativa

Se identificaron **43 motivos** en el catálogo de trabajo y **31 documentos** en adcMT2Documents.records(). No son 74 trámites independientes: un motivo puede usar varios documentos y varios motivos compartir un formulario. Las 430 ejecuciones siguientes seleccionaron el motivo con choose(), llamaron review() y leyeron la leyenda de duración, sin completar solicitudes. PASS sólo significa selección/leyenda sin excepción.

| Trámite / caso | Escenario | Esperado | Obtenido | P01 | P02 | P03 | P04 | P05 | P06 | P07 | P08 | P09 | P10 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Enfermedad o lesión común | Selección legacy y leyenda de duración | Seleccionar motivo y mostrar leyenda sin excepción | Ruta DL-01 reconocida; duración presentada | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Enfermedad de largo tratamiento | Selección legacy y leyenda de duración | Seleccionar motivo y mostrar leyenda sin excepción | Selección disponible; no inferir DL-01 ni expediente completo | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Accidente de trabajo | Selección legacy y leyenda de duración | Seleccionar motivo y mostrar leyenda sin excepción | Selección disponible; no inferir DL-01 ni expediente completo | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Gravidez y maternidad | Selección legacy y leyenda de duración | Seleccionar motivo y mostrar leyenda sin excepción | Selección disponible; no inferir DL-01 ni expediente completo | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Enfermedad de un miembro del grupo familiar | Selección legacy y leyenda de duración | Seleccionar motivo y mostrar leyenda sin excepción | Selección disponible; no inferir DL-01 ni expediente completo | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Prórroga de licencia por razones de salud | Selección legacy y leyenda de duración | Seleccionar motivo y mostrar leyenda sin excepción | Selección disponible; no inferir DL-01 ni expediente completo | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Tareas pasivas | Selección legacy y leyenda de duración | Seleccionar motivo y mostrar leyenda sin excepción | Selección disponible; no inferir DL-01 ni expediente completo | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Traslado transitorio por razones de salud | Selección legacy y leyenda de duración | Seleccionar motivo y mostrar leyenda sin excepción | Selección disponible; no inferir DL-01 ni expediente completo | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Licencia anual | Selección legacy y leyenda de duración | Seleccionar motivo y mostrar leyenda sin excepción | Selección disponible; no inferir DL-01 ni expediente completo | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Adopción | Selección legacy y leyenda de duración | Seleccionar motivo y mostrar leyenda sin excepción | Selección disponible; no inferir DL-01 ni expediente completo | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Asuntos particulares | Selección legacy y leyenda de duración | Seleccionar motivo y mostrar leyenda sin excepción | Ruta DL-01 reconocida; duración presentada | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Causa de fuerza mayor o graves asuntos familiares | Selección legacy y leyenda de duración | Seleccionar motivo y mostrar leyenda sin excepción | Selección disponible; no inferir DL-01 ni expediente completo | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Estudio o perfeccionamiento docente | Selección legacy y leyenda de duración | Seleccionar motivo y mostrar leyenda sin excepción | Selección disponible; no inferir DL-01 ni expediente completo | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Representación gremial, mutual o docente | Selección legacy y leyenda de duración | Seleccionar motivo y mostrar leyenda sin excepción | Selección disponible; no inferir DL-01 ni expediente completo | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Desempeño de cargo electivo o representación política | Selección legacy y leyenda de duración | Seleccionar motivo y mostrar leyenda sin excepción | Selección disponible; no inferir DL-01 ni expediente completo | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Matrimonio | Selección legacy y leyenda de duración | Seleccionar motivo y mostrar leyenda sin excepción | Selección disponible; no inferir DL-01 ni expediente completo | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Exámenes | Selección legacy y leyenda de duración | Seleccionar motivo y mostrar leyenda sin excepción | Ruta DL-01 reconocida; duración presentada | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Incompatibilidad | Selección legacy y leyenda de duración | Seleccionar motivo y mostrar leyenda sin excepción | Selección disponible; no inferir DL-01 ni expediente completo | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Ascenso de jerarquía | Selección legacy y leyenda de duración | Seleccionar motivo y mostrar leyenda sin excepción | Selección disponible; no inferir DL-01 ni expediente completo | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Inasistencias (justificada) | Selección legacy y leyenda de duración | Seleccionar motivo y mostrar leyenda sin excepción | Ruta DL-01 reconocida; duración presentada | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Cambio de funciones por gravidez | Selección legacy y leyenda de duración | Seleccionar motivo y mostrar leyenda sin excepción | Selección disponible; no inferir DL-01 ni expediente completo | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Donación de órganos | Selección legacy y leyenda de duración | Seleccionar motivo y mostrar leyenda sin excepción | Selección disponible; no inferir DL-01 ni expediente completo | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Licencia extraordinaria por estudios preventivos | Selección legacy y leyenda de duración | Seleccionar motivo y mostrar leyenda sin excepción | Selección disponible; no inferir DL-01 ni expediente completo | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Licencias especiales | Selección legacy y leyenda de duración | Seleccionar motivo y mostrar leyenda sin excepción | Selección disponible; no inferir DL-01 ni expediente completo | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Licencia especial deportiva | Selección legacy y leyenda de duración | Seleccionar motivo y mostrar leyenda sin excepción | Selección disponible; no inferir DL-01 ni expediente completo | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Comité Provincial de Prevención de la Tortura | Selección legacy y leyenda de duración | Seleccionar motivo y mostrar leyenda sin excepción | Selección disponible; no inferir DL-01 ni expediente completo | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Violencia de género | Selección legacy y leyenda de duración | Seleccionar motivo y mostrar leyenda sin excepción | Selección disponible; no inferir DL-01 ni expediente completo | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Trámite jubilatorio | Selección legacy y leyenda de duración | Seleccionar motivo y mostrar leyenda sin excepción | Selección disponible; no inferir DL-01 ni expediente completo | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Licencia especial (aplicación Ley 7616) | Selección legacy y leyenda de duración | Seleccionar motivo y mostrar leyenda sin excepción | Selección disponible; no inferir DL-01 ni expediente completo | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Donación de plasma sanguíneo | Selección legacy y leyenda de duración | Seleccionar motivo y mostrar leyenda sin excepción | Selección disponible; no inferir DL-01 ni expediente completo | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Violencia laboral | Selección legacy y leyenda de duración | Seleccionar motivo y mostrar leyenda sin excepción | Selección disponible; no inferir DL-01 ni expediente completo | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Nacimiento de hijo | Selección legacy y leyenda de duración | Seleccionar motivo y mostrar leyenda sin excepción | Selección disponible; no inferir DL-01 ni expediente completo | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Adopción del cónyuge (permiso) | Selección legacy y leyenda de duración | Seleccionar motivo y mostrar leyenda sin excepción | Selección disponible; no inferir DL-01 ni expediente completo | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Matrimonio de un hijo | Selección legacy y leyenda de duración | Seleccionar motivo y mostrar leyenda sin excepción | Selección disponible; no inferir DL-01 ni expediente completo | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Duelo | Selección legacy y leyenda de duración | Seleccionar motivo y mostrar leyenda sin excepción | Ruta DL-01 reconocida; duración presentada | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Candidatos partidarios y candidatos docentes | Selección legacy y leyenda de duración | Seleccionar motivo y mostrar leyenda sin excepción | Selección disponible; no inferir DL-01 ni expediente completo | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Acompañamiento de alumnos a excursiones | Selección legacy y leyenda de duración | Seleccionar motivo y mostrar leyenda sin excepción | Selección disponible; no inferir DL-01 ni expediente completo | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Credo no católico | Selección legacy y leyenda de duración | Seleccionar motivo y mostrar leyenda sin excepción | Selección disponible; no inferir DL-01 ni expediente completo | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Donación de sangre | Selección legacy y leyenda de duración | Seleccionar motivo y mostrar leyenda sin excepción | Selección disponible; no inferir DL-01 ni expediente completo | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Lactancia | Selección legacy y leyenda de duración | Seleccionar motivo y mostrar leyenda sin excepción | Selección disponible; no inferir DL-01 ni expediente completo | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Examen de antígeno prostático específico (PSA) | Selección legacy y leyenda de duración | Seleccionar motivo y mostrar leyenda sin excepción | Selección disponible; no inferir DL-01 ni expediente completo | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Natalicio | Selección legacy y leyenda de duración | Seleccionar motivo y mostrar leyenda sin excepción | Selección disponible; no inferir DL-01 ni expediente completo | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Citación judicial | Selección legacy y leyenda de duración | Seleccionar motivo y mostrar leyenda sin excepción | Selección disponible; no inferir DL-01 ni expediente completo | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |

En las 430 lecturas hubo 110 leyendas con duración por confirmar. Esto es una advertencia explícita, no una duración legal inventada ni un fallo de ejecución. En Exámenes/P03 se observó el aviso legacy de no correspondencia; la prohibición funcional se verificó además en el asistente moderno. Los límites mostrados para titulares, interinos y suplentes son **reglas implementadas**, no una certificación legal de esta auditoría. Los encuadres, documentación médica, parentescos, antigüedad mínima, excepciones y vigencia de resoluciones requieren cotejo normativo separado. No se hicieron consultas a sitios de producción para verificarlos.

### Requisitos documentales inspeccionados (NO se suman como PASS funcional)

Los formularios genéricos declaran required, requiredWhen, opciones obligatorias y secciones repetibles. La lista siguiente muestra los required de primer nivel; no sustituye los requisitos condicionales ni identifica por sí sola toda la documentación legal. DJ-01 colecta identidad, sexo, clase, domicilio, institución receptora, lugar, fecha y alta de cada cargo seleccionado; también existe un detector separado de conflictos horarios. OL-01 conserva selección del motivo y requisitos guiados; DL-01 usa fechas/institución/filas/código y revisión por revista. DJ-02 parte del historial de licencias: los diez JSON traen djHistory vacío, por lo que no se certifica historial de licencias cargado.

| Documento | Required de primer nivel inspeccionados | Avisos documentales del esquema |
|---|---|---|
| SR-01 · Reconocimiento médico | Repartición solicitante; Fecha; Apellido; Nombres; DNI; Tipo de reconocimiento | Ley N.º 647-E (antes Ley N.º 3529). La solicitud y la respuesta de Reconocimientos Médicos son intervenciones independientes. |
| CF-01 · Cambio de funciones | Apellido; Nombres; Organismo solicitante | Notificación docente: la firma de la solicitud implica aceptación de los términos del artículo 349 de la Ley 647-E, Estatuto del Docente. / En el Anexo IV, agrupar las horas cátedra por mismo establecimiento, misma situación de revista y mismo nivel de horas cátedra. |
| TRASLADO · Solicitud de Traslado Transitorio | Apellido; Nombres; DNI | Declaro bajo juramento que los datos consignados son veraces y exactos. Me notifico que cualquier falsedad dejará sin efecto el traslado otorgado, sin perjuicio de las sanciones disciplinarias que correspondieren. |
| INTERINOS · SOLICITUD DE INSCRIPCION DE DOCENTES INTERINOS Y SUPLENTES CON EXPECTATIVAS | Fecha; Apellido; Nombres; DNI; ¿Es titular actualmente? | Plan de Estabilidad y Garantías Laborales del Personal Docente del Sistema Educativo Provincial: Ley 3895/2023 y Decreto Reglamentario 3060/2023. / Comprende Inicial, Primario y Secundario en todas sus orientaciones y modalidades, Superior, Maestro Especial de Técnica Agropecuaria, Centros de Educación Física, materias especiales de Educación Especial y docentes indígenas de Inicial, Primario, Secundario y Superior. Los docentes cuentan con diez días para reclamar si no se encuentran en la resolución del Plan, conforme a los Decretos Reglamentarios 3060/2023 y 3061/2023. Verificá la convocatoria vigente. |
| REUBICACION · Establecimiento donde se desempeña en condiciones de Reubicación | Sin required de primer nivel; revisar condicionales/repetibles | Completá los campos identificados como obligatorios. Las firmas y sellos se realizan en el documento impreso. |
| N° 3 · Modificación de Datos de Identificación del Agente | Apellido; Nombres; DNI | Antes de completar, consultá el instructivo correspondiente. Declaro bajo juramento que la información consignada es correcta y responde a las normas legales vigentes. |
| N° 6 · Alta / Baja / Modificación de Datos de Familiares | Apellido; Nombres; DNI | Declaración jurada: la información de familiares o personas a cargo es correcta, está comprendida en las normas vigentes y no existe duplicidad en la percepción de asignaciones familiares por el suscripto o terceros en otra actividad pública o privada. |
| N° 7 · Baja de asignaciones familiares | Apellido; Nombres; DNI | Completá los campos identificados como obligatorios. Las firmas y sellos se realizan en el documento impreso. |
| BD-07 · Opción de Seguros | Apellido; Nombres; DNI; ¿Solicita continuar con el seguro de vida no obligatorio durante el trámite jubilatorio? | Sólo para trámite jubilatorio. Manifestar si desea continuar el seguro de vida no obligatorio con el capital que tenía asegurado en actividad. |
| BENEFICIARIOS · Designación de beneficiarios | Apellido; Nombres; DNI | Se informa la designación y/o modificación de beneficiarios de los seguros de vida deducidos de los haberes: obligatorio, colectivo y familiar. / El empleador certifica que el firmante integra el personal del organismo. Firma o impresión digital de la persona asegurada. |
| INCAPACIDAD · Formulario de Solicitud de Beneficio de Incapacidad | Apellido; Nombres; DNI | Solicitud del beneficio de incapacidad total y permanente conforme al Seguro de Vida Obligatorio, Decreto-Ley 26/1, por impedimento para ejercer otra ocupación remunerada. / Si la persona no sabe firmar o se encuentra impedida, estampará su impresión digital. / Certificación oficial: la repartición certifica la exactitud de los datos, que el recurrente agotó la licencia con goce íntegro o parcial de haberes por salud según la reglamentación y que integra el personal asegurado. |
| SEGURO · Solicitud de Descuento por Seguro | Descuentos solicitados; Apellido; Nombres; DNI | Solicitud a la Dirección de Administración para que se practiquen los descuentos por el seguro de vida familiar y/o colectivo seleccionado. Firma y sello del director. |
| DP-01 · Disposición de alta | Situación; Apellido; Nombres; DNI | Para ingreso definitivo de titulares no se consigna número de disposición. El bloque de motivo e instrumento de titulares/interinos y el del reemplazado para suplentes se completan según corresponda. |
| BD-02 · Disposición de baja | Apellido; Nombres; DNI | Completá los campos identificados como obligatorios. Las firmas y sellos se realizan en el documento impreso. |
| MD-01 · Movimientos provisorios de docentes | Apellido; Nombres; DNI; Tipo de movimiento | La planilla no tiene efectos para originar nuevas liquidaciones de sueldos ni para dejar de liquidarlos. Administración la recibe al solo efecto de cambiar la boca de pago adecuándola al nuevo destino. Tachar la alternativa ingreso/egreso que no corresponda. |
| DL-02 · Interrupción de licencia | Apellido; Nombres; DNI | Disposición de interrupción de licencia o permiso para personal interino, suplente y titular. Completar el código, artículo y descripción de la licencia o del permiso que se interrumpe. |
| IL-01 · Informe mensual por enfermedad | Mes; Año; Código de oficina; Código de anexo; Unidad educativa / establecimiento; Folio | Los datos requeridos por IL-01 son obligatorios. Mes y año corresponden al inicio de las licencias. Numerar los folios cuando se eleve más de una planilla. / Usar los códigos oficiales de oficina/anexo, cargo y licencia. Para personal administrativo o de servicios se omite el código de cargo/horas. / Situación de revista: T titular, I interino, S suplente. Instrumento legal: D disposición, R resolución. Consignar período otorgado por Reconocimientos Médicos y fecha hasta otorgada por el establecimiento, aunque coincidan. / Referencias del instructivo: oficina/anexo, Resoluciones 3368/01, 3559/01 y 3137/02; cargo/horas docente, Resolución 872/02; licencia, Resolución 942/02 para docentes y 28/02 y 37/02 para escalafón general. Encuadre legal de ejemplo: 312 B-1. |
| TP-01 · Tareas pasivas | Apellido; Nombres; DNI | Completá los campos identificados como obligatorios. Las firmas y sellos se realizan en el documento impreso. |
| DF-01 · Documentación faltante | Tipo de trámite | Ningún trámite de licencia puede iniciarse sin toda la documentación solicitada. Marcar con X cada documento que falta para la causal seleccionada. |
| SI-01 · Solicitud de informes | Apellido; Nombres; Número de documento; Documentación requerida | Completá los campos identificados como obligatorios. Las firmas y sellos se realizan en el documento impreso. |
| BA-01 · Baja del escalafón general | Actuación / expediente; Fecha; Oficina / escuela; Apellido; Nombres; DNI; Sexo; Categoría; Fecha de baja; Motivo de baja; Controles administrativos; Código de oficina; Denominación de la unidad educativa o administrativa; Localidad de la oficina; Calle; Número; Departamento / casa / UF; Manzana / torre; Barrio; Localidad; Código postal; Departamento; Situación de revista; Documentación adjunta | Los datos consignados tienen carácter de declaración jurada. Todos los campos del formulario oficial deben estar completos por los responsables correspondientes. / Si el trámite es rechazado por un motivo fundado, se debe completar un nuevo formulario para reiniciarlo. / El control de sumarios pendientes no es aplicable en caso de fallecimiento. Adjuntar acta de defunción autenticada cuando corresponda. |
| BD-01 · Causal de baja | Apellido; Nombres; DNI | Completá los campos identificados como obligatorios. Las firmas y sellos se realizan en el documento impreso. |
| N° 1 · Ingreso de datos del agente | Apellido; Nombres; DNI | Antes de completar, consultá el instructivo correspondiente. Declaro bajo juramento que la información consignada es correcta y responde a las normas legales vigentes. |
| N° 4 · Cambio de jurisdicción | Sin required de primer nivel; revisar condicionales/repetibles | Completá los campos identificados como obligatorios. Las firmas y sellos se realizan en el documento impreso. |
| N° 5 · Cambio de situación del agente | Apellido; Nombres; DNI; Cambio de situación o motivo de baja | A completar por personal de la unidad administrativa. Marcar una sola opción del conjunto de cambios de situación y motivos de baja. |
| ACTA · Acta de designación | Número de acta; Local / establecimiento donde se realiza el acto; Fecha | Provincia del Chaco. Designación de maestros con presencia de aspirantes con o sin cargo, inscriptos o no, para suplencias o interinatos de la región durante el período lectivo, conforme a las normas vigentes. La asistencia se registra en el libro habilitado. / La planilla de cargos disponibles exhibe la totalidad de los pedidos de los establecimientos hasta la fecha y está a la vista de los aspirantes. / Se da lectura, mediante la planilla de designaciones, a todas las efectuadas en la fecha. El acto finaliza en el lugar y fecha indicados, a la hora de cierre consignada. |

## 8. Matriz de escenarios especiales

| Caso / perfil | Escenario | Esperado | Obtenido | Estado |
|---|---|---|---|---|
| P09 original / DJ-01 | Designación sin período | Aviso de alta faltante | Marca dj-adctest09-e002.desde | PASS |
| P10 original / DJ-01 | Superposición intencional | Advertencia sobre lunes | Dos overlap de 40 minutos | PASS |
| P03 original / Exámenes | Institución exclusivamente suplente | No continuar hacia la licencia | Aviso, elegir otra institución o catálogo | PASS |
| P01 original / Enfermedad | Seleccionar institución y primeros pasos | Llegar al ingreso de fechas | Paso 2 de 3 y controles presentes | PASS parcial |
| P02 original / DL-01 | Fecha posterior a baja | Excluir o advertir vigencia | Incluye e002 el 22/12 | FAIL F01 |
| P03 original / DL-01 | Fecha posterior a baja | Excluir o advertir vigencia | Incluye e001 el 21/12 | FAIL F01 |
| P06 original / DL-01 | Fecha posterior a baja | Excluir o advertir vigencia | Incluye e002 el 17/12 | FAIL F01 |
| P01 copia / nacimiento | Fecha inexistente | Campo detecta invalidez | checkValidity false | PASS del control |
| P01 copia / schedule | Cadena no numérica | Rechazar o bloquear cálculo | Importa y rows.hours es NaN | FAIL F02 |
| P01 copia / UID | Dos entradas con mismo UID | Identidad no ambigua | Importa; deseleccionar una retira las dos | FAIL F04 |
| P01 copia / período | Hasta anterior a Desde | Advertencia específica | Importa sin aviso del orden | FAIL F03 |
| P01 copia / extensión | Objeto desconocido dentro de entrada | Rechazo sin reemplazar | Archivo JSON no válido; conserva banco | PASS |
| P01 copia / PDF DJ-01 | Período invertido tras completar lugar/receptor | Bloquear datos cronológicamente imposibles | Pendientes [] y PDF contiene ambas fechas invertidas | FAIL F03 |
| P01–P10 / Edge | Importar los diez originales | DNI y perfil cargados | Diez importaciones correctas | PASS (10) |
| P10 / Edge | Abrir 31 documentos | Sin excepción | 31 retornan apertura correcta | PASS (31) |
| P01–P10 / asistentes modernos | Lote propuesto de 50 arranques | Completar el lote con resultados individuales | La herramienta excedió tiempo y reinició el kernel; resultados parciales descartados | BLOCKED (un intento de lote, NO 50 PASS) |
| P03 / enfermedad posterior a baja | Continuar después de elegir fechas | Verificar documento final | Se observó fecha sugerida; el clic posterior no encontró Aceptar en el estado de la UI | BLOCKED (no acredita salida final) |

El timeout no se presenta como defecto confirmado de ADC: no se aisló la causa en la aplicación. No se conservaron ni contabilizaron las filas parciales del lote interrumpido. Los lotes previos sí devolvieron sus resúmenes completos en la consola de herramientas.

## 9. Pruebas existentes ejecutadas

Comando de sólo pruebas, sin build ni instalación:

~~~powershell
node --test tests/cursos.test.cjs tests/tra01-gestiones-store.test.cjs tests/dj01-validacion.test.cjs tests/ol01-perfil.test.cjs
npm.cmd run architecture:check
~~~

Resultado Node: **11 tests, 11 PASS, 0 FAIL, 0 omitidos**. Incluye ordinales/cursos, compatibilidad de perfiles históricos en sus fixtures, integridad/guardas/Deshacer/aislamiento del store de gestiones y autocompletado de OL-01. Los dos casos DJ-01 de ese archivo son aserciones de contrato/código; no sustituyen las pruebas funcionales del navegador ni el colector real ya evaluado con los perfiles. OL-01 ejecuta su fixture propio, no los diez JSON.

architecture:check: salida 0, 519 archivos, 421 módulos de texto propios, 275 JavaScript propios; sin referencias literales faltantes, cargas duplicadas, rutas incompatibles con prefijo, colisiones de mayúsculas ni recursos idénticos. No se ejecutó architecture:audit, por lo que no se reescribieron mapas/inventarios.

Los navegadores y los casos de matriz se ejecutaron mediante scripts en memoria sobre el servidor de prueba existente, sin añadir un runner ni archivos de tests nuevos. El número de casos de matriz es un conteo de escenarios lógicos, no la cantidad de funciones evaluate(), aserciones internas o archivos del runner.

## 10. Reproducción segura de los hallazgos

Usar una copia de navegador demo aislada, nunca el perfil personal. El servidor de pruebas existente puede iniciarse desde memoria sin instalar ni compilar:

~~~javascript
const { createMotor01Server } = require('./tools/motor01-preview.cjs');
const server = createMotor01Server();
server.listen(0, '127.0.0.1');
// Abrir /adc/index.html?adc-preview=1&adc-inicio=1 en un contexto Playwright nuevo.
// Usar executablePath del Chrome ya instalado si channel:'chrome' no lo encuentra.
// Interceptar y abortar toda URL cuyo origin no sea el del servidor de loopback.
~~~

Para F01, tras importar el original P02 en esa demo:

~~~javascript
adcDL01Affected(inst[1], '2026-12-22', '2026-12-22')
  .map(x => ({ uid: x.e.djUid, periodos: x.e.djPeriods }));
// Devuelve dj-adctest02-e002 pese a hasta='2026-12-18'.
~~~

Para F02/F03/F04, crear una copia en memoria del JSON P01, modificar únicamente el campo indicado y suministrar sus bytes al input importJSON de ese contexto. No escribir la copia sobre el archivo original. Consultar el mensaje ADC; abrir DJ-01 y leer djBuildLiveSnapshot(), djReviewPending() y adcDJ01Conflicts.getActive(). Para F04, seleccionar/deseleccionar por el UID repetido y observar el número de filas; para F03, completar presentada/lugar y leer el PDF con PDF.js como en los tests existentes. Esto reproduce el comportamiento técnico, no autoriza una presentación real.

## 11. Pendientes y pruebas manuales necesarias

- **NOT TESTED:** recorridos completos de los 43 motivos, todas las variantes por parentesco, embarazo, familiares, prórroga, antigüedad, tipo de designación y año lectivo. Las 430 selecciones no cubren todo ese espacio.
- **NOT TESTED:** finalización de TRA-01/TRA-02 con los diez perfiles, cierre y reapertura de cada gestión completa, evidencia adjunta y transiciones entre todos sus documentos. El store fue probado con sus fixtures existentes, no con diez expedientes completos.
- **NOT TESTED:** PDF y vista preliminar final de los otros 29 documentos con cada perfil; firmas, sellos, saltos de página, texto largo, páginas adicionales, MNC y superposición visual. Verificar específicamente DL-01 de 2 hojas y asignaturas con tres o más filas de una misma institución.
- **NOT TESTED:** borradores especializados DJ-01/DJ-02/OL-01/SC-01/BD-02 y gestiones ante cierre completo de navegador, importación de otro perfil o cambio de cuenta. Los 250 borradores genéricos sólo se reabrieron en la misma sesión de prueba.
- **NOT TESTED:** Edge PDF/impresión y Edge todos los documentos con cada uno de los diez perfiles; sólo se ejecutó importación de los diez y apertura de 31 con P10.
- **NOT TESTED:** Android/iOS, Safari, Firefox, modo claro/oscuro, tamaños móviles, teclado/lector de pantalla y apariencia de todas las hojas. No hubo capturas ni validación visual manual.
- **NOT TESTED por exclusión de seguridad:** autenticación real, sincronización remota, políticas RLS, datos de producción, notificaciones remotas, envío de documentos y recuperación ante caída de un servicio real. No se cambiaron ni configuraron servicios para desbloquearlos.
- Los tests existentes que requieren escribir dist/config/capturas o instalar/ajustar un navegador no se ejecutaron en su modalidad normal. Respetar este candado; no desactivar validaciones de producción para admitir fixtures.
- Comprobar normativamente requisitos y restricciones antes de recomendar trámites reales: este informe describe reglas de software y no valida saldos, derechos o autorizaciones.

## 12. Prioridad recomendada para una etapa de corrección autorizada

1. Resolver F01 (vigencia laboral en selector DL-01) y F03 (cronología invertida antes de firmar/generar DJ-01).
2. Endurecer semántica y atomicidad de importación para F02/F04, preservando los respaldos incompatibles y mostrando un diagnóstico por campo.
3. Ejecutar los recorridos completos y PDF pendientes con pruebas breves por escenario, evitando lotes largos sin resultados intermedios. Reutilizar el harness existente y registrar cada resultado antes del siguiente lote.
4. Revisar mensaje y consentimiento de enriquecimiento de contactos institucionales y conservar las correcciones manuales; no se detectó pérdida en los diez casos ejecutados.
5. Mantener separados catálogo disponible, requisitos confirmados, condiciones pendientes de verificación y documento efectivamente implementado.

**No se aplicó ninguna corrección. No se hizo commit, push ni publicación.**

## 13. Integridad de los archivos originales

Los diez SHA-256 siguientes coincidieron byte por byte con la entrada correspondiente del ZIP original. El ZIP se abrió en lectura, sin extracción ni escritura. Git diff sobre archivos versionados permaneció vacío antes de redactar este informe; la carpeta tests/Perfiles ya figuraba no versionada al inicio. El cambio de mayúsculas Perfiles/perfiles en Windows refiere al mismo directorio y no se renombró.

| Archivo | SHA-256 | Coincide con ZIP |
|---|---|---|
| ADC_TEST_01_Inicial.json | a3bdf00a4915dab41170c888acc6beaf75888c4af8837816fded5c5d725a5aad | Sí |
| ADC_TEST_02_Primario.json | eff7918f35337a3046a10b76de6c8de640cd9d258e6e9ee95e5e5ef4bccf74cf | Sí |
| ADC_TEST_03_Suplente_Secundario.json | da3e7f789ff2cdc1538fbd57ebda22064fab91ac47b84bf06031cd8f10f8d0ca | Sí |
| ADC_TEST_04_Preceptor_Auxiliar.json | 688d9d541544195e98b16e36e1a863646e6534d8171ceb4d5de1b3604346517f | Sí |
| ADC_TEST_05_Bedel_Superior.json | 94739912baf26e929aab34b12e8964f1698a0aea59ce1b46eccc42f3ede300fd | Sí |
| ADC_TEST_06_Secretaria.json | 74066ab232fa5b8243861800400d7ae90aa9f475fcedfbb12cbce3be522ea5d7 | Sí |
| ADC_TEST_07_Tecnica.json | e98e593351e51f6185cb8c69ebe2f7a102d589986ec6cfe0900dad8ed9a92f75 | Sí |
| ADC_TEST_08_Bibliotecaria.json | 97fcdb4c7175f747a40924a811d47545b473d759282e62f83192d7ba508d89e6 | Sí |
| ADC_TEST_09_Directivo.json | 0e30fb4e8b391186f274e1db94be871107fc2a2f6714e2dda882010041ddaba1 | Sí |
| ADC_TEST_10_Multinivel_Conflictos.json | b7285440033e5847f6decda396fde558200e84d08b594f5b29ae083afd8e0593 | Sí |


## 14. Auditoría específica de Mi trámite paso a paso — 28/12/2026

### Resultado ejecutivo de esta etapa

**70 combinaciones únicas (7 motivos × 10 perfiles)**, en escenarios de primera solicitud y primera institución de cada perfil. **58 PASS y 12 BLOCKED; cero FAIL reproducibles en la última ejecución de cada combinación.** De los 58 PASS, **57 son expedientes que recorrieron todos sus pasos, descargaron sus PDF y completaron guardar → finalizar → recargar → reabrir**; el restante es el rechazo esperado de Exámenes para P03 exclusivamente suplente, sin crear indebidamente un expediente.

Se crearon **69 gestiones** y las 69 se guardaron, marcaron como finalizadas localmente y reabrieron tras recargar, conservando el Perfil Docente. Esta prueba incluye las gestiones con advertencias: poder cerrar una gestión no significa que todos sus documentos estén completos ni que la licencia esté aprobada. Se intentaron **196 salidas PDF desde la interfaz: 183 PASS con PDF.js y DNI correcto; 13 BLOCKED**. No se invocaron constructores PDF directamente para dar por aprobada esta etapa.

Hubo **81 intentos registrados**, de los cuales 11 fueron exploraciones/repeticiones por selectores, instrumentación o límites de tiempo. La matriz usa únicamente el último resultado de cada combinación. Los intentos anteriores se conservan como evidencia, pero no inflan los 70 casos ni se declaran defectos de ADC. La sospecha inicial de pérdida del texto OL-01 se descartó al repetir con escritura real del control y verificar la recuperación. La edición temporal de una nota que eliminó el DNI fue un problema del dato de auditoría; se repitió conservando identidad.

Los cuatro hallazgos de la auditoría inicial siguen sin corregirse; la ausencia de nuevos FAIL aquí no los resuelve ni certifica que no existan otros errores.

### Qué se ejecutó puntualmente

1. Importar cada JSON mediante el input real de ADC en un contexto nuevo por combinación, guardar el perfil y conservar una instantánea normalizada. No usar tu cuenta ni tu navegador personal.
2. Buscar el motivo en Mis trámites, recorrer el asistente real, elegir la primera institución e ingresar fechas por sus controles. No usar startManagement() para saltar estos asistentes. Fechas generales: 14–18/09/2026 y presentación 21/09; Duelo con vínculo Abuela y 14–15/09; Justificada el 14/09 y presentación 15/09. Largo tratamiento se ensayó con 5 días como dato técnico ficticio, sin afirmar que esa duración constituya un derecho legal.
3. Abrir cada paso desde el panel, leer pendientes, probar estados Preparado/Confirmado y editar una marca de auditoría en OL-01. En la nota de prórroga se conservó nombre y DNI y se añadió una marca ficticia. Para atención familiar se cargaron datos sintéticos de Madre/FAMILIAR FICTICIO, DNI 95009999 y domicilio de prueba sólo en OL-01; para las notas se completaron campos administrativos vacíos con DATO FICTICIO DE AUDITORIA. Ninguno de estos datos se escribió al Perfil Docente ni a los JSON originales.
4. Abrir Descargar/Imprimir Todo y accionar la descarga individual de cada documento disponible. Capturar los Blob en RAM para evitar guardar archivos; leer páginas y DNI con PDF.js. Si aparecía una revisión por alta faltante o encuadre pendiente, registrarla y cancelar sin forzar la salida. El PDF descargado se comprobó por su contenido básico e identidad; no por la exactitud de cada casillero o por un cotejo visual exhaustivo.
5. Usar Guardar y Volver a Mis Trámites Comenzados, marcar la gestión Finalizada desde la lista, recargar la página, abrir nuevamente la lista, pulsar Reabrir y Continuar, verificar identidad de la gestión, estados, Perfil Docente intacto y la marca de texto de OL-01. En prórroga también se comprobó la nota propia.

La navegación se hizo por el panel de pasos, en orden; no se pretende haber ensayado todas las variantes de cada botón Continuar. Se mantuvieron reloj fijo de prueba, Chrome headless ya instalado, servidor demo existente en loopback y bloqueo de toda petición externa. No se instalaron dependencias, generaron capturas ni guardaron PDF físicos.

### Alcance de documentación externa

Certificados, constancias y dictámenes se abrieron como referencias de ADC. Se marcaron ficticiamente como confirmados para probar progreso y persistencia del panel. **No se emitieron ni adjuntaron documentos externos, no se accedió al SIE y no se declaró una presentación real.** Marcar Finalizada localmente tampoco equivale a una resolución administrativa. No se probó sincronización remota.

### Matriz de los 70 escenarios

Esperado para cada celda: iniciar el motivo permitido, recorrer sus documentos aplicables, producir PDF permitidos, guardar/finalizar y recuperar tras recarga sin mutar el perfil. Para Exámenes/P03 el resultado esperado alternativo es impedir la licencia por revista suplente. El estado global BLOCKED significa que alguna salida no se completó; el detalle siguiente identifica exactamente cuál.

| Motivo | P01 | P02 | P03 | P04 | P05 | P06 | P07 | P08 | P09 | P10 |
|---|---|---|---|---|---|---|---|---|---|---|
| Enfermedad o lesión común | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | BLOCKED | PASS |
| Enfermedad de largo tratamiento | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | BLOCKED | PASS |
| Enfermedad de un miembro del grupo familiar | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Prórroga de licencia por razones de salud | BLOCKED | BLOCKED | BLOCKED | BLOCKED | BLOCKED | BLOCKED | BLOCKED | BLOCKED | BLOCKED | BLOCKED |
| Exámenes | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Inasistencias (justificada) | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Duelo | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |

### Matriz detallada: perfiles, salidas y recuperación

| Caso | Perfil | Motivo | Esperado | Obtenido / PDF por interfaz | Guardado y reapertura | Estado |
|---|---|---|---|---|---|---|
| T080 | P01 | Enfermedad o lesión común | Completar documentos permitidos y conservar gestión | dl01: PASS; ol01: PASS; dj01: PASS | PASS | PASS |
| T011 | P01 | Enfermedad de largo tratamiento | Completar documentos permitidos y conservar gestión | dl01:1: PASS; ol01: PASS; dj01: PASS; note: PASS | PASS | PASS |
| T009 | P01 | Enfermedad de un miembro del grupo familiar | Completar documentos permitidos y conservar gestión | ol01: PASS | PASS | PASS |
| T077 | P01 | Prórroga de licencia por razones de salud | Completar documentos permitidos y conservar gestión | nota-pedido: PASS; ol01: BLOCKED; dj01: PASS; dj02: PASS | PASS | BLOCKED |
| T005 | P01 | Exámenes | Completar documentos permitidos y conservar gestión | nota-examen: PASS; dl01: PASS; ol01: PASS; dj02: PASS | PASS | PASS |
| T007 | P01 | Inasistencias (justificada) | Completar documentos permitidos y conservar gestión | dl01: PASS | PASS | PASS |
| T008 | P01 | Duelo | Completar documentos permitidos y conservar gestión | nota-duelo: PASS; dl01: PASS; dj02: PASS | PASS | PASS |
| T002 | P02 | Enfermedad o lesión común | Completar documentos permitidos y conservar gestión | dl01: PASS; ol01: PASS; dj01: PASS | PASS | PASS |
| T019 | P02 | Enfermedad de largo tratamiento | Completar documentos permitidos y conservar gestión | dl01:1: PASS; ol01: PASS; dj01: PASS; note: PASS | PASS | PASS |
| T016 | P02 | Enfermedad de un miembro del grupo familiar | Completar documentos permitidos y conservar gestión | ol01: PASS | PASS | PASS |
| T018 | P02 | Prórroga de licencia por razones de salud | Completar documentos permitidos y conservar gestión | nota-pedido: PASS; ol01: BLOCKED; dj01: PASS; dj02: PASS | PASS | BLOCKED |
| T013 | P02 | Exámenes | Completar documentos permitidos y conservar gestión | nota-examen: PASS; dl01: PASS; ol01: PASS; dj02: PASS | PASS | PASS |
| T015 | P02 | Inasistencias (justificada) | Completar documentos permitidos y conservar gestión | dl01: PASS | PASS | PASS |
| T014 | P02 | Duelo | Completar documentos permitidos y conservar gestión | nota-duelo: PASS; dl01: PASS; dj02: PASS | PASS | PASS |
| T020 | P03 | Enfermedad o lesión común | Completar documentos permitidos y conservar gestión | dl01: PASS; ol01: PASS; dj01: PASS | PASS | PASS |
| T025 | P03 | Enfermedad de largo tratamiento | Completar documentos permitidos y conservar gestión | dl01:1: PASS; ol01: PASS; dj01: PASS; note: PASS | PASS | PASS |
| T023 | P03 | Enfermedad de un miembro del grupo familiar | Completar documentos permitidos y conservar gestión | ol01: PASS | PASS | PASS |
| T024 | P03 | Prórroga de licencia por razones de salud | Completar documentos permitidos y conservar gestión | nota-pedido: PASS; ol01: BLOCKED; dj01: PASS; dj02: PASS | PASS | BLOCKED |
| T017 | P03 | Exámenes | Rechazar revista exclusivamente suplente | Aviso de no correspondencia; sin expediente | No aplica | PASS |
| T021 | P03 | Inasistencias (justificada) | Completar documentos permitidos y conservar gestión | dl01: PASS | PASS | PASS |
| T022 | P03 | Duelo | Completar documentos permitidos y conservar gestión | nota-duelo: PASS; dl01: PASS; dj02: PASS | PASS | PASS |
| T026 | P04 | Enfermedad o lesión común | Completar documentos permitidos y conservar gestión | dl01: PASS; ol01: PASS; dj01: PASS | PASS | PASS |
| T032 | P04 | Enfermedad de largo tratamiento | Completar documentos permitidos y conservar gestión | dl01:1: PASS; ol01: PASS; dj01: PASS; note: PASS | PASS | PASS |
| T030 | P04 | Enfermedad de un miembro del grupo familiar | Completar documentos permitidos y conservar gestión | ol01: PASS | PASS | PASS |
| T031 | P04 | Prórroga de licencia por razones de salud | Completar documentos permitidos y conservar gestión | nota-pedido: PASS; ol01: BLOCKED; dj01: PASS; dj02: PASS | PASS | BLOCKED |
| T028 | P04 | Exámenes | Completar documentos permitidos y conservar gestión | nota-examen: PASS; dl01: PASS; ol01: PASS; dj02: PASS | PASS | PASS |
| T027 | P04 | Inasistencias (justificada) | Completar documentos permitidos y conservar gestión | dl01: PASS | PASS | PASS |
| T029 | P04 | Duelo | Completar documentos permitidos y conservar gestión | nota-duelo: PASS; dl01: PASS; dj02: PASS | PASS | PASS |
| T033 | P05 | Enfermedad o lesión común | Completar documentos permitidos y conservar gestión | dl01: PASS; ol01: PASS; dj01: PASS | PASS | PASS |
| T039 | P05 | Enfermedad de largo tratamiento | Completar documentos permitidos y conservar gestión | dl01:1: PASS; ol01: PASS; dj01: PASS; note: PASS | PASS | PASS |
| T037 | P05 | Enfermedad de un miembro del grupo familiar | Completar documentos permitidos y conservar gestión | ol01: PASS | PASS | PASS |
| T038 | P05 | Prórroga de licencia por razones de salud | Completar documentos permitidos y conservar gestión | nota-pedido: PASS; ol01: BLOCKED; dj01: PASS; dj02: PASS | PASS | BLOCKED |
| T035 | P05 | Exámenes | Completar documentos permitidos y conservar gestión | nota-examen: PASS; dl01: PASS; ol01: PASS; dj02: PASS | PASS | PASS |
| T034 | P05 | Inasistencias (justificada) | Completar documentos permitidos y conservar gestión | dl01: PASS | PASS | PASS |
| T036 | P05 | Duelo | Completar documentos permitidos y conservar gestión | nota-duelo: PASS; dl01: PASS; dj02: PASS | PASS | PASS |
| T040 | P06 | Enfermedad o lesión común | Completar documentos permitidos y conservar gestión | dl01: PASS; ol01: PASS; dj01: PASS | PASS | PASS |
| T046 | P06 | Enfermedad de largo tratamiento | Completar documentos permitidos y conservar gestión | dl01:1: PASS; ol01: PASS; dj01: PASS; note: PASS | PASS | PASS |
| T044 | P06 | Enfermedad de un miembro del grupo familiar | Completar documentos permitidos y conservar gestión | ol01: PASS | PASS | PASS |
| T045 | P06 | Prórroga de licencia por razones de salud | Completar documentos permitidos y conservar gestión | nota-pedido: PASS; ol01: BLOCKED; dj01: PASS; dj02: PASS | PASS | BLOCKED |
| T042 | P06 | Exámenes | Completar documentos permitidos y conservar gestión | nota-examen: PASS; dl01: PASS; ol01: PASS; dj02: PASS | PASS | PASS |
| T041 | P06 | Inasistencias (justificada) | Completar documentos permitidos y conservar gestión | dl01: PASS | PASS | PASS |
| T043 | P06 | Duelo | Completar documentos permitidos y conservar gestión | nota-duelo: PASS; dl01: PASS; dj02: PASS | PASS | PASS |
| T048 | P07 | Enfermedad o lesión común | Completar documentos permitidos y conservar gestión | dl01: PASS; ol01: PASS; dj01: PASS | PASS | PASS |
| T054 | P07 | Enfermedad de largo tratamiento | Completar documentos permitidos y conservar gestión | dl01:1: PASS; ol01: PASS; dj01: PASS; note: PASS | PASS | PASS |
| T052 | P07 | Enfermedad de un miembro del grupo familiar | Completar documentos permitidos y conservar gestión | ol01: PASS | PASS | PASS |
| T053 | P07 | Prórroga de licencia por razones de salud | Completar documentos permitidos y conservar gestión | nota-pedido: PASS; ol01: BLOCKED; dj01: PASS; dj02: PASS | PASS | BLOCKED |
| T050 | P07 | Exámenes | Completar documentos permitidos y conservar gestión | nota-examen: PASS; dl01: PASS; ol01: PASS; dj02: PASS | PASS | PASS |
| T049 | P07 | Inasistencias (justificada) | Completar documentos permitidos y conservar gestión | dl01: PASS | PASS | PASS |
| T051 | P07 | Duelo | Completar documentos permitidos y conservar gestión | nota-duelo: PASS; dl01: PASS; dj02: PASS | PASS | PASS |
| T055 | P08 | Enfermedad o lesión común | Completar documentos permitidos y conservar gestión | dl01: PASS; ol01: PASS; dj01: PASS | PASS | PASS |
| T061 | P08 | Enfermedad de largo tratamiento | Completar documentos permitidos y conservar gestión | dl01:1: PASS; ol01: PASS; dj01: PASS; note: PASS | PASS | PASS |
| T059 | P08 | Enfermedad de un miembro del grupo familiar | Completar documentos permitidos y conservar gestión | ol01: PASS | PASS | PASS |
| T060 | P08 | Prórroga de licencia por razones de salud | Completar documentos permitidos y conservar gestión | nota-pedido: PASS; ol01: BLOCKED; dj01: PASS; dj02: PASS | PASS | BLOCKED |
| T057 | P08 | Exámenes | Completar documentos permitidos y conservar gestión | nota-examen: PASS; dl01: PASS; ol01: PASS; dj02: PASS | PASS | PASS |
| T056 | P08 | Inasistencias (justificada) | Completar documentos permitidos y conservar gestión | dl01: PASS | PASS | PASS |
| T058 | P08 | Duelo | Completar documentos permitidos y conservar gestión | nota-duelo: PASS; dl01: PASS; dj02: PASS | PASS | PASS |
| T078 | P09 | Enfermedad o lesión común | Completar documentos permitidos y conservar gestión | dl01: PASS; ol01: PASS; dj01: BLOCKED | PASS | BLOCKED |
| T081 | P09 | Enfermedad de largo tratamiento | Completar documentos permitidos y conservar gestión | dl01:1: PASS; ol01: PASS; dj01: BLOCKED; note: PASS | PASS | BLOCKED |
| T066 | P09 | Enfermedad de un miembro del grupo familiar | Completar documentos permitidos y conservar gestión | ol01: PASS | PASS | PASS |
| T079 | P09 | Prórroga de licencia por razones de salud | Completar documentos permitidos y conservar gestión | nota-pedido: PASS; ol01: BLOCKED; dj01: BLOCKED; dj02: PASS | PASS | BLOCKED |
| T064 | P09 | Exámenes | Completar documentos permitidos y conservar gestión | nota-examen: PASS; dl01: PASS; ol01: PASS; dj02: PASS | PASS | PASS |
| T063 | P09 | Inasistencias (justificada) | Completar documentos permitidos y conservar gestión | dl01: PASS | PASS | PASS |
| T065 | P09 | Duelo | Completar documentos permitidos y conservar gestión | nota-duelo: PASS; dl01: PASS; dj02: PASS | PASS | PASS |
| T076 | P10 | Enfermedad o lesión común | Completar documentos permitidos y conservar gestión | dl01: PASS; ol01: PASS; dj01: PASS | PASS | PASS |
| T075 | P10 | Enfermedad de largo tratamiento | Completar documentos permitidos y conservar gestión | dl01:1: PASS; ol01: PASS; dj01: PASS; note: PASS | PASS | PASS |
| T073 | P10 | Enfermedad de un miembro del grupo familiar | Completar documentos permitidos y conservar gestión | ol01: PASS | PASS | PASS |
| T074 | P10 | Prórroga de licencia por razones de salud | Completar documentos permitidos y conservar gestión | nota-pedido: PASS; ol01: BLOCKED; dj01: PASS; dj02: PASS | PASS | BLOCKED |
| T071 | P10 | Exámenes | Completar documentos permitidos y conservar gestión | nota-examen: PASS; dl01: PASS; ol01: PASS; dj02: PASS | PASS | PASS |
| T070 | P10 | Inasistencias (justificada) | Completar documentos permitidos y conservar gestión | dl01: PASS | PASS | PASS |
| T072 | P10 | Duelo | Completar documentos permitidos y conservar gestión | nota-duelo: PASS; dl01: PASS; dj02: PASS | PASS | PASS |

### Bloqueos y observaciones relevantes

**B-PAP-01 — Prórroga de licencia por razones de salud / OL-01, P01–P10.** El recorrido llega al formulario y permite guardar/reabrir, pero la salida pide verificar el encuadre y completar Ley/Artículo. Mensaje real: «Encuadre pendiente de verificar… Completá Ley N.º… Completá Artículo N.º». Se generaron la nota y DJ permitidos; no se inventaron códigos para habilitar OL-01. Es un bloqueo de completitud de la gestión para los datos/decisiones ensayados, no prueba de ilegalidad del motivo ni una corrección solicitada. Recomendación prioritaria: revisar con respaldo normativo cómo se debe confirmar/seleccionar ese encuadre en el recorrido y orientar al usuario cuando no está resuelto.

**B-PAP-02 — P09 / DJ-01 en enfermedad común, largo tratamiento y prórroga.** La segunda designación trae alta vacía de forma intencional. La revisión advierte el dato, ofrece corregir o continuar y la auditoría cancela; no se inventa una fecha ni se usa la omisión para obtener un PASS. Los demás documentos se ensayan y la gestión se conserva. Son tres salidas DJ-01 BLOCKED, superpuestas con el bloqueo anterior en la prórroga: por eso existen 12 casos globales bloqueados y 13 salidas bloqueadas. Recomendación: corregir el dato en un uso real después de confirmarlo; no modificar estos originales de prueba.

**P10: advertencias de superposición.** El recorrido conserva los dos overlap de 40 minutos del perfil; se registran al abrir DJ-01. Su presencia no se ocultó ni se corrigió. Que una descarga técnica esté disponible no acredita compatibilidad legal de horarios ni concesión de licencia.

**P03: Exámenes.** La institución elegida sólo contiene Suplentes; el asistente comunica que no corresponde y no ofrece continuar con la licencia. PASS de restricción esperada, no un expediente completo.

**Control adicional de Justificada/P01.** Se probó el sábado 19/09/2026: Continuar deshabilitado y aviso de fin de semana; el feriado lunes 25/05/2026: deshabilitado y aviso de feriado/asueto; fecha válida 14/09/2026: Continuar habilitado. Evidencia en el caso correspondiente.

### Pendientes explícitos de esta ampliación

- NOT TESTED: variantes Prórroga/Continuidad de largo tratamiento y atención familiar y variantes excepcionales alternativas de Art. 347. Se ensayó la primera opción del asistente en cada motivo, incluso en el motivo denominado Prórroga por salud.
- NOT TESTED: todas las instituciones de cada perfil, todos los parentescos, otras duraciones, cambios de revista y combinaciones de calendario. Primera institución por caso, Abuela para Duelo.
- NOT TESTED: impresión física, ZIP completo, botones Vista previa independientes de todos los documentos, fidelidad visual exhaustiva, móvil, accesibilidad completa y otros navegadores para estos recorridos completos. La descarga y el PDF sí se comprobaron donde figura PASS.
- NOT TESTED: obtener certificados/constancias/dictámenes reales, presentación institucional, resolución de la licencia, autenticación real y sincronización entre equipos.
- La sección 11 de la primera auditoría queda actualizada sólo para los motivos/escenarios cubiertos aquí. El resto de sus pendientes sigue vigente. Los conteos de ambas etapas no se suman como trámites únicos porque prueban escenarios diferentes y superpuestos.

### Evidencia por caso y etapa, incluidos intentos supersedidos

Cada registro identifica el perfil, motivo, pasos, estado de cada operación, nombres de archivos generados, bytes, páginas, verificación de DNI, avisos y recuperación. La matriz anterior usa el último registro por perfil/motivo/variante.

```json
[
  {
    "id": "T001",
    "profile": "P01",
    "reason": "Enfermedad o lesión común",
    "variant": "first",
    "state": "BLOCKED",
    "stages": [
      {
        "stage": "Asistente completo y gestión creada",
        "state": "PASS",
        "actual": {
          "id": "illness:1:2026-09-14:2026-09-18",
          "steps": [
            "dl01",
            "ol01",
            "dj01",
            "certificado",
            "dictamen-sie"
          ],
          "school": "ADC TEST - Jardín de Infantes N° 901 (FICTICIO)"
        }
      },
      {
        "stage": "Abrir paso dl01",
        "state": "PASS",
        "actual": {
          "formView": "dl01",
          "visibleDocument": true,
          "pending": []
        }
      },
      {
        "stage": "Marcar preparado/confirmado dl01",
        "state": "PASS",
        "actual": {
          "done": "true",
          "simulated": false,
          "note": "Estado documental local; no equivale a aprobación"
        }
      },
      {
        "stage": "Abrir paso ol01",
        "state": "PASS",
        "actual": {
          "formView": "ol01",
          "visibleDocument": true,
          "pending": []
        }
      },
      {
        "stage": "Editar dato propio de OL-01 sin modificar Perfil",
        "state": "PASS",
        "actual": {
          "marker": "AUDITORÍA T001 — NO PRESENTAR"
        }
      },
      {
        "stage": "Marcar preparado/confirmado ol01",
        "state": "PASS",
        "actual": {
          "done": "true",
          "simulated": false,
          "note": "Estado documental local; no equivale a aprobación"
        }
      },
      {
        "stage": "Abrir paso dj01",
        "state": "PASS",
        "actual": {
          "formView": "dj01",
          "visibleDocument": true,
          "pending": []
        }
      },
      {
        "stage": "Marcar preparado/confirmado dj01",
        "state": "PASS",
        "actual": {
          "done": "true",
          "simulated": false,
          "note": "Estado documental local; no equivale a aprobación"
        }
      },
      {
        "stage": "Abrir paso certificado",
        "state": "PASS",
        "actual": {
          "reference": "\n        \n          \n            Certificado médico · Imagen de referencia\n            Modelo genérico ilustrativo de referencia visual. Verificá siempre los requisitos reales con tu institución.\n          \n          ×\n        \n        \n        \n          Cerrar\n        ",
          "visibleDocument": true,
          "pending": []
        }
      },
      {
        "stage": "Marcar preparado/confirmado certificado",
        "state": "PASS",
        "actual": {
          "done": "true",
          "simulated": true,
          "note": "Confirmación ficticia de interfaz; no se adjuntó ni emitió documento real"
        }
      },
      {
        "stage": "Abrir paso dictamen-sie",
        "state": "PASS",
        "actual": {
          "reference": "\n        \n          \n            Dictamen realizado por SIE · Ejemplo anonimizado\n            Ejemplo ilustrativo anonimizado. No corresponde al dictamen de esta gestión.\n          \n          ×\n        \n        \n        \n          Cerrar\n        ",
          "visibleDocument": true,
          "pending": []
        }
      },
      {
        "stage": "Marcar preparado/confirmado dictamen-sie",
        "state": "PASS",
        "actual": {
          "done": "true",
          "simulated": true,
          "note": "Confirmación ficticia de interfaz; no se adjuntó ni emitió documento real"
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dl01",
        "state": "PASS",
        "actual": {
          "file": "DL-01_ADC-TEST-Jardin-de-Infantes-N-901-FICTICIO.pdf",
          "bytes": 164697,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: ol01",
        "state": "PASS",
        "actual": {
          "file": "OL-01_solicitud-de-licencia.pdf",
          "bytes": 634737,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dj01",
        "state": "PASS",
        "actual": {
          "file": "DJ-01_cargos-y-horarios.pdf",
          "bytes": 681717,
          "pages": 2,
          "identity": true
        }
      },
      {
        "stage": "Guardar y Volver: gestión listada",
        "state": "PASS",
        "actual": "Enfermedad o lesión común · 14/09/2026 al 18/09/2026\nÚltimo paso: DJ-01 · Hace instantes\n\tADC TEST - Jardín de Infantes N° 901 (FICTICIO)\tDocumentación preparada\nGuardado en este dispositivo\t\nContinuar\nMarcar como finalizada\nEliminar"
      },
      {
        "stage": "Marcar finalizada en lista",
        "state": "PASS",
        "actual": "Enfermedad o lesión común · 14/09/2026 al 18/09/2026\nÚltimo paso: DJ-01 · Hace instantes\n\tADC TEST - Jardín de Infantes N° 901 (FICTICIO)\tFinalizada\nGuardado en este dispositivo\t\nRevisar\nReabrir\nEliminar"
      },
      {
        "stage": "Recuperación de gestión y perfil intacto",
        "state": "PASS",
        "actual": {
          "id": "illness:1:2026-09-14:2026-09-18",
          "steps": [
            {
              "id": "dl01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "ol01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "dj01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "certificado",
              "done": true,
              "state": "Confirmado por el docente"
            },
            {
              "id": "dictamen-sie",
              "done": true,
              "state": "Confirmado por el docente"
            }
          ],
          "sameProfile": true
        }
      },
      {
        "stage": "Control adicional: escritura nativa y cambio de paso",
        "state": "PASS",
        "actual": "Texto retenido al ir a DJ-01 y volver a OL-01 antes de exportar."
      },
      {
        "stage": "Descarga PDF por interfaz: dl01",
        "state": "BLOCKED",
        "actual": "page.waitForFunction: Timeout 5000ms exceeded."
      },
      {
        "stage": "Guardar y Volver: gestión listada",
        "state": "PASS",
        "actual": "Enfermedad o lesión común · 14/09/2026 al 18/09/2026\nÚltimo paso: OL-01 · Hace instantes\n\tADC TEST - Jardín de Infantes N° 901 (FICTICIO)\tDocumentación preparada\nGuardado en este dispositivo\t\nContinuar\nMarcar como finalizada\nEliminar"
      },
      {
        "stage": "Marcar finalizada en lista",
        "state": "PASS",
        "actual": "Enfermedad o lesión común · 14/09/2026 al 18/09/2026\nÚltimo paso: OL-01 · Hace instantes\n\tADC TEST - Jardín de Infantes N° 901 (FICTICIO)\tFinalizada\nGuardado en este dispositivo\t\nRevisar\nReabrir\nEliminar"
      },
      {
        "stage": "Reabrir tras recarga: edición OL-01 conservada",
        "state": "PASS",
        "actual": {
          "expected": "AUDITORIA CONTROL UI",
          "obtained": "Enfermedad o lesión común. AUDITORIA CONTROL UI"
        }
      },
      {
        "stage": "Recuperación de gestión y perfil intacto",
        "state": "PASS",
        "actual": {
          "id": "illness:1:2026-09-14:2026-09-18",
          "steps": [
            {
              "id": "dl01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "ol01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "dj01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "certificado",
              "done": true,
              "state": "Confirmado por el docente"
            },
            {
              "id": "dictamen-sie",
              "done": true,
              "state": "Confirmado por el docente"
            }
          ],
          "sameProfile": true
        }
      }
    ],
    "managementId": "illness:1:2026-09-14:2026-09-18",
    "steps": [
      {
        "id": "dl01",
        "kind": "form",
        "formId": "dl01"
      },
      {
        "id": "ol01",
        "kind": "form",
        "formId": "ol01"
      },
      {
        "id": "dj01",
        "kind": "form",
        "formId": "dj01"
      },
      {
        "id": "certificado",
        "kind": "external-doc"
      },
      {
        "id": "dictamen-sie",
        "kind": "external-step"
      }
    ],
    "marker": "AUDITORIA CONTROL UI"
  },
  {
    "id": "T002",
    "profile": "P02",
    "reason": "Enfermedad o lesión común",
    "variant": "first",
    "state": "PASS",
    "stages": [
      {
        "stage": "Asistente completo y gestión creada",
        "state": "PASS",
        "actual": {
          "id": "illness:1:2026-09-14:2026-09-18",
          "steps": [
            "dl01",
            "ol01",
            "dj01",
            "certificado",
            "dictamen-sie"
          ],
          "school": "ADC TEST - Escuela Primaria N° 902 (FICTICIO)"
        }
      },
      {
        "stage": "Abrir paso dl01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dl01",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso ol01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Edición de gestión en OL-01",
        "state": "PASS",
        "actual": {
          "marker": "AUDITORIA T002 NO PRESENTAR"
        }
      },
      {
        "stage": "Preparado/confirmado ol01",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso dj01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dj01",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso certificado",
        "state": "PASS",
        "actual": {
          "visible": true,
          "reference": "\n        \n          \n            Certificado médico · Imagen de referencia\n            Modelo genérico ilustrativo de referencia visual. Verificá siempre los requisitos reales con tu institución.\n          \n          ×\n        \n        \n        \n    ",
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado certificado",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": true
        }
      },
      {
        "stage": "Abrir paso dictamen-sie",
        "state": "PASS",
        "actual": {
          "visible": true,
          "reference": "\n        \n          \n            Dictamen realizado por SIE · Ejemplo anonimizado\n            Ejemplo ilustrativo anonimizado. No corresponde al dictamen de esta gestión.\n          \n          ×\n        \n        \n        \n          Cerrar\n        ",
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dictamen-sie",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dl01",
        "state": "PASS",
        "actual": {
          "file": "DL-01_ADC-TEST-Escuela-Primaria-N-902-FICTICIO.pdf",
          "bytes": 164673,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: ol01",
        "state": "PASS",
        "actual": {
          "file": "OL-01_solicitud-de-licencia.pdf",
          "bytes": 634802,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dj01",
        "state": "PASS",
        "actual": {
          "file": "DJ-01_cargos-y-horarios.pdf",
          "bytes": 682461,
          "pages": 2,
          "identity": true
        }
      },
      {
        "stage": "Guardar y Volver: gestión listada",
        "state": "PASS",
        "actual": "Enfermedad o lesión común · 14/09/2026 al 18/09/2026\nÚltimo paso: DJ-01 · Hace instantes\n\tADC TEST - Escuela Primaria N° 902 (FICTICIO)\tDocumentación preparada\nGuardado en este dispositivo\t\nContinuar\nMarcar como finalizada\nEliminar"
      },
      {
        "stage": "Marcar finalizada en lista",
        "state": "PASS",
        "actual": "Enfermedad o lesión común · 14/09/2026 al 18/09/2026\nÚltimo paso: DJ-01 · Hace instantes\n\tADC TEST - Escuela Primaria N° 902 (FICTICIO)\tFinalizada\nGuardado en este dispositivo\t\nRevisar\nReabrir\nEliminar"
      },
      {
        "stage": "Reabrir tras recarga: edición OL-01 conservada",
        "state": "PASS",
        "actual": {
          "expected": "AUDITORIA T002 NO PRESENTAR",
          "obtained": "Enfermedad o lesión común. AUDITORIA T002 NO PRESENTAR"
        }
      },
      {
        "stage": "Recuperación de gestión y perfil intacto",
        "state": "PASS",
        "actual": {
          "id": "illness:1:2026-09-14:2026-09-18",
          "steps": [
            {
              "id": "dl01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "ol01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "dj01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "certificado",
              "done": true,
              "state": "Confirmado por el docente"
            },
            {
              "id": "dictamen-sie",
              "done": true,
              "state": "Confirmado por el docente"
            }
          ],
          "sameProfile": true
        }
      }
    ],
    "managementId": "illness:1:2026-09-14:2026-09-18",
    "steps": [
      {
        "id": "dl01",
        "kind": "form",
        "formId": "dl01"
      },
      {
        "id": "ol01",
        "kind": "form",
        "formId": "ol01"
      },
      {
        "id": "dj01",
        "kind": "form",
        "formId": "dj01"
      },
      {
        "id": "certificado",
        "kind": "external-doc"
      },
      {
        "id": "dictamen-sie",
        "kind": "external-step"
      }
    ],
    "marker": "AUDITORIA T002 NO PRESENTAR"
  },
  {
    "id": "T003",
    "profile": "P01",
    "reason": "Inasistencias (justificada)",
    "variant": "first",
    "state": "BLOCKED",
    "stages": [
      {
        "stage": "Error o limitación del caso",
        "state": "BLOCKED",
        "actual": "locator.click: Timeout 1400ms exceeded. Selector de auditoría singular/plural; no se atribuye a ADC. Se repite con la opción del buscador."
      }
    ]
  },
  {
    "id": "T004",
    "profile": "P01",
    "reason": "Inasistencias (justificada)",
    "variant": "first",
    "state": "BLOCKED",
    "stages": [
      {
        "stage": "Error o limitación del caso",
        "state": "BLOCKED",
        "actual": "locator.click: Timeout 1400ms exceeded."
      }
    ]
  },
  {
    "id": "T005",
    "profile": "P01",
    "reason": "Exámenes",
    "variant": "first",
    "state": "PASS",
    "stages": [
      {
        "stage": "Asistente completo y gestión creada",
        "state": "PASS",
        "actual": {
          "id": "tra01:Exámenes:1:first",
          "steps": [
            "nota-examen",
            "dl01",
            "ol01",
            "dj02",
            "constancia-examen"
          ],
          "school": "ADC TEST - Jardín de Infantes N° 901 (FICTICIO)"
        }
      },
      {
        "stage": "Abrir paso nota-examen",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Campos iniciales de nota",
        "state": "PASS",
        "actual": []
      },
      {
        "stage": "Preparado/confirmado nota-examen",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso dl01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dl01",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso ol01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Edición de gestión en OL-01",
        "state": "PASS",
        "actual": {
          "marker": "AUDITORIA T005 NO PRESENTAR"
        }
      },
      {
        "stage": "Preparado/confirmado ol01",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso dj02",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dj02",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso constancia-examen",
        "state": "PASS",
        "actual": {
          "visible": true,
          "reference": "\n        \n          \n            Constancia de examen firmada · Documentación externa\n            Documento emitido por la institución educativa o tribunal examinador. ADC no lo genera ni valida su presentación.\n          \n          ×\n        \n      ",
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado constancia-examen",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: nota-examen",
        "state": "PASS",
        "actual": {
          "file": "Nota-solicitud-licencia-examenes.pdf",
          "bytes": 113078,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dl01",
        "state": "PASS",
        "actual": {
          "file": "DL-01_ADC-TEST-Jardin-de-Infantes-N-901-FICTICIO.pdf",
          "bytes": 164681,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: ol01",
        "state": "PASS",
        "actual": {
          "file": "OL-01_solicitud-de-licencia.pdf",
          "bytes": 634775,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dj02",
        "state": "PASS",
        "actual": {
          "file": "DJ-02_declaracion-jurada-licencias.pdf",
          "bytes": 80374,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Guardar y Volver: gestión listada",
        "state": "PASS",
        "actual": "Exámenes · 14/09/2026 al 18/09/2026\nÚltimo paso: DJ-02 · Hace instantes\n\tADC TEST - Jardín de Infantes N° 901 (FICTICIO)\tDocumentación preparada\nGuardado en este dispositivo\t\nContinuar\nMarcar como finalizada\nEliminar"
      },
      {
        "stage": "Marcar finalizada en lista",
        "state": "PASS",
        "actual": "Exámenes · 14/09/2026 al 18/09/2026\nÚltimo paso: DJ-02 · Hace instantes\n\tADC TEST - Jardín de Infantes N° 901 (FICTICIO)\tFinalizada\nGuardado en este dispositivo\t\nRevisar\nReabrir\nEliminar"
      },
      {
        "stage": "Reabrir tras recarga: edición OL-01 conservada",
        "state": "PASS",
        "actual": {
          "expected": "AUDITORIA T005 NO PRESENTAR",
          "obtained": "Exámenes. AUDITORIA T005 NO PRESENTAR"
        }
      },
      {
        "stage": "Recuperación de gestión y perfil intacto",
        "state": "PASS",
        "actual": {
          "id": "tra01:Exámenes:1:first",
          "steps": [
            {
              "id": "nota-examen",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "dl01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "ol01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "dj02",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "constancia-examen",
              "done": true,
              "state": "Confirmado por el docente"
            }
          ],
          "sameProfile": true
        }
      }
    ],
    "managementId": "tra01:Exámenes:1:first",
    "steps": [
      {
        "id": "nota-examen",
        "kind": "form",
        "formId": "nota-examen"
      },
      {
        "id": "dl01",
        "kind": "form",
        "formId": "dl01"
      },
      {
        "id": "ol01",
        "kind": "form",
        "formId": "ol01"
      },
      {
        "id": "dj02",
        "kind": "form",
        "formId": "dj02"
      },
      {
        "id": "constancia-examen",
        "kind": "external-doc"
      }
    ],
    "marker": "AUDITORIA T005 NO PRESENTAR"
  },
  {
    "id": "T006",
    "profile": "P02",
    "reason": "Inasistencias (justificada)",
    "variant": "first",
    "state": "BLOCKED",
    "stages": [
      {
        "stage": "Selector de búsqueda de auditoría",
        "state": "BLOCKED",
        "actual": "Se corrigió el selector singular/plural del driver. No se atribuye a ADC."
      }
    ]
  },
  {
    "id": "T007",
    "profile": "P01",
    "reason": "Inasistencias (justificada)",
    "variant": "first",
    "state": "PASS",
    "stages": [
      {
        "stage": "Asistente completo y gestión creada",
        "state": "PASS",
        "actual": {
          "id": "tra01:Inasistencias (justificada):1:2026-09-14",
          "steps": [
            "dl01"
          ]
        }
      },
      {
        "stage": "Abrir paso dl01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dl01",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dl01",
        "state": "PASS",
        "actual": {
          "file": "DL-01_ADC-TEST-Jardin-de-Infantes-N-901-FICTICIO.pdf",
          "bytes": 164710,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Guardar y Volver: gestión listada",
        "state": "PASS",
        "actual": "Inasistencias (justificada) · 14/09/2026\nÚltimo paso: DL-01 · Hace instantes\n\tADC TEST - Jardín de Infantes N° 901 (FICTICIO)\tDocumentación preparada\nGuardado en este dispositivo\t\nContinuar\nMarcar como finalizada\nEliminar"
      },
      {
        "stage": "Marcar finalizada en lista",
        "state": "PASS",
        "actual": "Inasistencias (justificada) · 14/09/2026\nÚltimo paso: DL-01 · Hace instantes\n\tADC TEST - Jardín de Infantes N° 901 (FICTICIO)\tFinalizada\nGuardado en este dispositivo\t\nRevisar\nReabrir\nEliminar"
      },
      {
        "stage": "Recuperación de gestión y perfil intacto",
        "state": "PASS",
        "actual": {
          "id": "tra01:Inasistencias (justificada):1:2026-09-14",
          "steps": [
            {
              "id": "dl01",
              "done": true,
              "state": "Preparado"
            }
          ],
          "sameProfile": true
        }
      },
      {
        "stage": "Control adicional independiente: fin de semana y feriado",
        "state": "PASS",
        "actual": [
          {
            "date": "2026-09-19",
            "disabled": true,
            "text": "Mis trámites\nTrámite Nuevo\nOtras licencias\nInasistencias (justificadas)\nInasistencia justificada\n×\n\nPaso 2 de 3\n\n¿Qué día se usará la justificada?\nElegir fecha\n\nSituación detectada automáticamente en ADC TEST - Jardín de Infantes N° 901 (FICTICIO): Titular.\n\nNo se permite un sábado ni un domingo.\n\nContinuar"
          },
          {
            "date": "2026-05-25",
            "disabled": true,
            "text": "Mis trámites\nTrámite Nuevo\nOtras licencias\nInasistencias (justificadas)\nInasistencia justificada\n×\n\nPaso 2 de 3\n\n¿Qué día se usará la justificada?\nElegir fecha\n\nSituación detectada automáticamente en ADC TEST - Jardín de Infantes N° 901 (FICTICIO): Titular.\n\nNo se permite usar una justificada en un feriado o asueto registrado.\n\nContinuar"
          },
          {
            "date": "2026-09-14",
            "disabled": false,
            "text": "Mis trámites\nTrámite Nuevo\nOtras licencias\nInasistencias (justificadas)\nInasistencia justificada\n×\n\nPaso 2 de 3\n\n¿Qué día se usará la justificada?\nElegir fecha\n\nSituación detectada automáticamente en ADC TEST - Jardín de Infantes N° 901 (FICTICIO): Titular.\n\nDía válido: 14/09/2026.\n\nContinuar"
          }
        ]
      }
    ],
    "managementId": "tra01:Inasistencias (justificada):1:2026-09-14",
    "steps": [
      {
        "id": "dl01",
        "kind": "form",
        "formId": "dl01",
        "code": "DL-01",
        "label": "DL-01 · Disposición de Licencia",
        "source": "Ley 647-E · Inasistencia justificada (no constituye licencia) · Relevamiento ADC",
        "note": "Formulario oficial con tus cargos y la fecha elegida, precargado desde tu Perfil Docente",
        "state": "En preparación",
        "done": false
      }
    ]
  },
  {
    "id": "T008",
    "profile": "P01",
    "reason": "Duelo",
    "variant": "first",
    "state": "PASS",
    "stages": [
      {
        "stage": "Asistente completo y gestión creada",
        "state": "PASS",
        "actual": {
          "id": "tra01:Duelo:1:first",
          "steps": [
            "nota-duelo",
            "dl01",
            "dj02",
            "certificado-defuncion"
          ],
          "school": "ADC TEST - Jardín de Infantes N° 901 (FICTICIO)"
        }
      },
      {
        "stage": "Abrir paso nota-duelo",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Campos iniciales de nota",
        "state": "PASS",
        "actual": []
      },
      {
        "stage": "Preparado/confirmado nota-duelo",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso dl01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dl01",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso dj02",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dj02",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso certificado-defuncion",
        "state": "PASS",
        "actual": {
          "visible": true,
          "reference": "\n        \n          \n            Copia de \"Certificado de Difunción\" · Documentación externa\n            Documento emitido por Registro Civil o autoridad competente. ADC no almacena copias de actas personales.\n          \n          ×\n        \n        ",
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado certificado-defuncion",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: nota-duelo",
        "state": "PASS",
        "actual": {
          "file": "Nota-solicitud-licencia-duelo.pdf",
          "bytes": 3685,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dl01",
        "state": "PASS",
        "actual": {
          "file": "DL-01_ADC-TEST-Jardin-de-Infantes-N-901-FICTICIO.pdf",
          "bytes": 164677,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dj02",
        "state": "PASS",
        "actual": {
          "file": "DJ-02_declaracion-jurada-licencias.pdf",
          "bytes": 80374,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Guardar y Volver: gestión listada",
        "state": "PASS",
        "actual": "Duelo · 14/09/2026 al 15/09/2026\nÚltimo paso: DJ-02 · Hace instantes\n\tADC TEST - Jardín de Infantes N° 901 (FICTICIO)\tDocumentación preparada\nGuardado en este dispositivo\t\nContinuar\nMarcar como finalizada\nEliminar"
      },
      {
        "stage": "Marcar finalizada en lista",
        "state": "PASS",
        "actual": "Duelo · 14/09/2026 al 15/09/2026\nÚltimo paso: DJ-02 · Hace instantes\n\tADC TEST - Jardín de Infantes N° 901 (FICTICIO)\tFinalizada\nGuardado en este dispositivo\t\nRevisar\nReabrir\nEliminar"
      },
      {
        "stage": "Recuperación de gestión y perfil intacto",
        "state": "PASS",
        "actual": {
          "id": "tra01:Duelo:1:first",
          "steps": [
            {
              "id": "nota-duelo",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "dl01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "dj02",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "certificado-defuncion",
              "done": true,
              "state": "Confirmado por el docente"
            }
          ],
          "sameProfile": true
        }
      }
    ],
    "managementId": "tra01:Duelo:1:first",
    "steps": [
      {
        "id": "nota-duelo",
        "kind": "form",
        "formId": "nota-duelo"
      },
      {
        "id": "dl01",
        "kind": "form",
        "formId": "dl01"
      },
      {
        "id": "dj02",
        "kind": "form",
        "formId": "dj02"
      },
      {
        "id": "certificado-defuncion",
        "kind": "external-doc"
      }
    ]
  },
  {
    "id": "T009",
    "profile": "P01",
    "reason": "Enfermedad de un miembro del grupo familiar",
    "variant": "first",
    "state": "PASS",
    "stages": [
      {
        "stage": "Asistente completo y gestión creada",
        "state": "PASS",
        "actual": {
          "id": "tra01:Enfermedad de un miembro del grupo familiar:1:first",
          "steps": [
            "ol01",
            "certificado-familiar",
            "vinculo-familiar",
            "gestion-sie"
          ],
          "school": "ADC TEST - Jardín de Infantes N° 901 (FICTICIO)"
        }
      },
      {
        "stage": "Abrir paso ol01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": [
            "Completá Desde.",
            "Completá Hasta inclusive.",
            "Completá Apellido del pariente.",
            "Completá Nombres del pariente.",
            "Completá DNI del pariente.",
            "Completá Sexo del pariente: Masculino.",
            "Completá Domicilio del pariente.",
            "Completá Parentesco.",
            "Completá la fecha de presentación; podés usar el calendario."
          ]
        }
      },
      {
        "stage": "Edición de gestión en OL-01",
        "state": "PASS",
        "actual": {
          "marker": "AUDITORIA T009 NO PRESENTAR",
          "familyData": "Datos sintéticos adicionales sólo del formulario"
        }
      },
      {
        "stage": "Preparado/confirmado ol01",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso certificado-familiar",
        "state": "PASS",
        "actual": {
          "visible": true,
          "reference": "\n        \n          \n            Certificado médico del familiar · Imagen de referencia\n            Modelo genérico ilustrativo de referencia visual. Verificá siempre los requisitos reales con tu institución.\n          \n          ×\n        \n        \n",
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado certificado-familiar",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": true
        }
      },
      {
        "stage": "Abrir paso vinculo-familiar",
        "state": "PASS",
        "actual": {
          "visible": true,
          "reference": "\n        \n          \n            Acreditación de vínculo familiar · Documentación externa\n            Documentación externa declarada por el docente; no se adjunta ni almacena en ADC.\n          \n          ×\n        \n        Verificá con tu establecim",
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado vinculo-familiar",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": true
        }
      },
      {
        "stage": "Abrir paso gestion-sie",
        "state": "PASS",
        "actual": {
          "visible": true,
          "reference": "\n        \n          \n            Dictamen realizado por SIE · Ejemplo anonimizado\n            Ejemplo ilustrativo anonimizado. No corresponde al dictamen de esta gestión.\n          \n          ×\n        \n        \n        \n          Cerrar\n        ",
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado gestion-sie",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: ol01",
        "state": "PASS",
        "actual": {
          "file": "OL-01_solicitud-de-licencia.pdf",
          "bytes": 634915,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Guardar y Volver: gestión listada",
        "state": "PASS",
        "actual": "Enfermedad de un miembro del grupo familiar\nÚltimo paso: OL-01 · Hace instantes\n\tADC TEST - Jardín de Infantes N° 901 (FICTICIO)\tDocumentación preparada\nGuardado en este dispositivo\t\nContinuar\nMarcar como finalizada\nEliminar"
      },
      {
        "stage": "Marcar finalizada en lista",
        "state": "PASS",
        "actual": "Enfermedad de un miembro del grupo familiar\nÚltimo paso: OL-01 · Hace instantes\n\tADC TEST - Jardín de Infantes N° 901 (FICTICIO)\tFinalizada\nGuardado en este dispositivo\t\nRevisar\nReabrir\nEliminar"
      },
      {
        "stage": "Reabrir tras recarga: edición OL-01 conservada",
        "state": "PASS",
        "actual": {
          "expected": "AUDITORIA T009 NO PRESENTAR",
          "obtained": "Enfermedad de un miembro del grupo familiar. AUDITORIA T009 NO PRESENTAR"
        }
      },
      {
        "stage": "Recuperación de gestión y perfil intacto",
        "state": "PASS",
        "actual": {
          "id": "tra01:Enfermedad de un miembro del grupo familiar:1:first",
          "steps": [
            {
              "id": "ol01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "certificado-familiar",
              "done": true,
              "state": "Confirmado por el docente"
            },
            {
              "id": "vinculo-familiar",
              "done": true,
              "state": "Confirmado por el docente"
            },
            {
              "id": "gestion-sie",
              "done": true,
              "state": "Confirmado por el docente"
            }
          ],
          "sameProfile": true
        }
      }
    ],
    "managementId": "tra01:Enfermedad de un miembro del grupo familiar:1:first",
    "steps": [
      {
        "id": "ol01",
        "kind": "form",
        "formId": "ol01"
      },
      {
        "id": "certificado-familiar",
        "kind": "external-doc"
      },
      {
        "id": "vinculo-familiar",
        "kind": "external-doc"
      },
      {
        "id": "gestion-sie",
        "kind": "external-step"
      }
    ],
    "marker": "AUDITORIA T009 NO PRESENTAR"
  },
  {
    "id": "T010",
    "profile": "P01",
    "reason": "Prórroga de licencia por razones de salud",
    "variant": "first",
    "state": "FAIL",
    "stages": [
      {
        "stage": "Asistente completo y gestión creada",
        "state": "PASS",
        "actual": {
          "id": "tra01:Prórroga de licencia por razones de salud:1:first",
          "steps": [
            "nota-pedido",
            "ol01",
            "dj01",
            "dj02",
            "historia-clinica",
            "dictamen-junta"
          ],
          "school": "ADC TEST - Jardín de Infantes N° 901 (FICTICIO)"
        }
      },
      {
        "stage": "Abrir paso nota-pedido",
        "state": "PASS",
        "actual": {
          "visible": true,
          "reference": "\n        \n          \n            Nota Pedido de Licencia\n            Modelo editable de ADC. Revisá el texto y el formato requerido por tu institución; firmá en papel. No ingreses diagnósticos ni información clínica.\n          \n          ×\n        \n ",
          "pending": []
        }
      },
      {
        "stage": "Editar nota de solicitud",
        "state": "PASS",
        "actual": "NOTA AUDITORIA T010 NO PRESENTAR"
      },
      {
        "stage": "Preparado/confirmado nota-pedido",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso ol01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": [
            "Encuadre pendiente de verificar: Maestro de sección · Titular.",
            "Completá Desde.",
            "Completá Hasta inclusive.",
            "Completá Ley N.º.",
            "Completá Artículo N.º.",
            "Completá Descripción.",
            "Completá la fecha de presentación; podés usar el calendario."
          ]
        }
      },
      {
        "stage": "Edición de gestión en OL-01",
        "state": "PASS",
        "actual": {
          "marker": "AUDITORIA T010 NO PRESENTAR"
        }
      },
      {
        "stage": "Preparado/confirmado ol01",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso dj01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dj01",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso dj02",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dj02",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso historia-clinica",
        "state": "PASS",
        "actual": {
          "visible": true,
          "reference": "\n        \n          \n            Certificado médico · Imagen de referencia\n            Modelo genérico ilustrativo de referencia visual. Presentá la documentación médica únicamente por los canales oficiales.\n          \n          ×\n        \n        \n ",
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado historia-clinica",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": true
        }
      },
      {
        "stage": "Abrir paso dictamen-junta",
        "state": "PASS",
        "actual": {
          "visible": true,
          "reference": "\n        \n          \n            Dictamen realizado por SIE · Ejemplo anonimizado\n            Ejemplo ilustrativo anonimizado. No corresponde al dictamen de esta gestión.\n          \n          ×\n        \n        \n        \n          Cerrar\n        ",
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dictamen-junta",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: nota-pedido",
        "state": "FAIL",
        "actual": {
          "file": "Nota-pedido-de-licencia.pdf",
          "bytes": 958,
          "pages": 1,
          "identity": false
        }
      },
      {
        "stage": "Descarga PDF por interfaz: ol01",
        "state": "BLOCKED",
        "actual": {
          "blocked": true,
          "message": "No se pudo descargar: Completá en OL-01: Encuadre pendiente de verificar: Maestro de sección · Titular., Completá Ley N.º., Completá Artículo N.º."
        }
      },
      {
        "stage": "Guardar y Volver: gestión listada",
        "state": "PASS",
        "actual": "Prórroga de licencia por razones de salud\nÚltimo paso: DJ-02 · Hace instantes\n\tADC TEST - Jardín de Infantes N° 901 (FICTICIO)\tDocumentación preparada\nGuardado en este dispositivo\t\nContinuar\nMarcar como finalizada\nEliminar"
      },
      {
        "stage": "Marcar finalizada en lista",
        "state": "PASS",
        "actual": "Prórroga de licencia por razones de salud\nÚltimo paso: DJ-02 · Hace instantes\n\tADC TEST - Jardín de Infantes N° 901 (FICTICIO)\tFinalizada\nGuardado en este dispositivo\t\nRevisar\nReabrir\nEliminar"
      },
      {
        "stage": "Reabrir tras recarga: edición OL-01 conservada",
        "state": "PASS",
        "actual": {
          "expected": "AUDITORIA T010 NO PRESENTAR",
          "obtained": "Prórroga de licencia por razones de salud. AUDITORIA T010 NO PRESENTAR"
        }
      },
      {
        "stage": "Recuperación de gestión y perfil intacto",
        "state": "PASS",
        "actual": {
          "id": "tra01:Prórroga de licencia por razones de salud:1:first",
          "steps": [
            {
              "id": "nota-pedido",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "ol01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "dj01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "dj02",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "historia-clinica",
              "done": true,
              "state": "Confirmado por el docente"
            },
            {
              "id": "dictamen-junta",
              "done": true,
              "state": "Confirmado por el docente"
            }
          ],
          "sameProfile": true
        }
      }
    ],
    "managementId": "tra01:Prórroga de licencia por razones de salud:1:first",
    "steps": [
      {
        "id": "nota-pedido",
        "kind": "form",
        "formId": "nota-pedido"
      },
      {
        "id": "ol01",
        "kind": "form",
        "formId": "ol01"
      },
      {
        "id": "dj01",
        "kind": "form",
        "formId": "dj01"
      },
      {
        "id": "dj02",
        "kind": "form",
        "formId": "dj02"
      },
      {
        "id": "historia-clinica",
        "kind": "external-doc"
      },
      {
        "id": "dictamen-junta",
        "kind": "external-step"
      }
    ],
    "noteMarker": "NOTA AUDITORIA T010 NO PRESENTAR",
    "marker": "AUDITORIA T010 NO PRESENTAR"
  },
  {
    "id": "T011",
    "profile": "P01",
    "reason": "Enfermedad de largo tratamiento",
    "variant": "first",
    "state": "PASS",
    "stages": [
      {
        "stage": "Asistente completo y gestión creada",
        "state": "PASS",
        "actual": {
          "id": "96da4ec7-4c9e-421e-8f86-f7c82f7f4638",
          "steps": [
            "dl01",
            "ol01",
            "dj01",
            "note",
            "certificate",
            "dictamen"
          ],
          "school": "ADC TEST - Jardín de Infantes N° 901 (FICTICIO)"
        }
      },
      {
        "stage": "Abrir paso dl01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dl01",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso ol01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado ol01",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso dj01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dj01",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso note",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado note",
        "state": "PASS",
        "actual": {
          "externalSimulated": true
        }
      },
      {
        "stage": "Abrir paso certificate",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado certificate",
        "state": "PASS",
        "actual": {
          "externalSimulated": true
        }
      },
      {
        "stage": "Abrir paso dictamen",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dictamen",
        "state": "PASS",
        "actual": {
          "externalSimulated": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dl01:1",
        "state": "PASS",
        "actual": {
          "file": "DL-01_ADC-TEST-Jardin-de-Infantes-N-901-FICTICIO.pdf",
          "bytes": 164698,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: ol01",
        "state": "PASS",
        "actual": {
          "file": "OL-01_solicitud-de-licencia.pdf",
          "bytes": 634793,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dj01",
        "state": "PASS",
        "actual": {
          "file": "DJ-01_cargos-y-horarios.pdf",
          "bytes": 681717,
          "pages": 2,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: note",
        "state": "PASS",
        "actual": {
          "file": "Nota-solicitud-de-licencia.pdf",
          "bytes": 124403,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Guardar y Volver: gestión listada",
        "state": "PASS",
        "actual": "Enfermedad por largo tratamiento · 14/09/2026 al 18/09/2026\nÚltimo paso: Dictamen médico — SIE · Hace instantes\n\tADC TEST - Jardín de Infantes N° 901 (FICTICIO)\tDocumentación preparada\nGuardado en este dispositivo\t\nContinuar\nMarcar como finalizada\nEliminar"
      },
      {
        "stage": "Marcar finalizada en lista",
        "state": "PASS",
        "actual": "Enfermedad por largo tratamiento · 14/09/2026 al 18/09/2026\nÚltimo paso: Dictamen médico — SIE · Hace instantes\n\tADC TEST - Jardín de Infantes N° 901 (FICTICIO)\tFinalizada\nGuardado en este dispositivo\t\nRevisar\nReabrir\nEliminar"
      },
      {
        "stage": "Reabrir tras recarga: edición OL-01 conservada",
        "state": "PASS",
        "actual": {
          "expected": "AUDITORIA T011 NO PRESENTAR",
          "obtained": "Enfermedad de largo tratamiento. AUDITORIA T011 NO PRESENTAR"
        }
      },
      {
        "stage": "Recuperación de gestión y perfil intacto",
        "state": "PASS",
        "actual": {
          "id": "96da4ec7-4c9e-421e-8f86-f7c82f7f4638",
          "sameProfile": true
        }
      }
    ],
    "managementId": "96da4ec7-4c9e-421e-8f86-f7c82f7f4638",
    "steps": [
      {
        "id": "dl01",
        "kind": "form",
        "formId": "dl01"
      },
      {
        "id": "ol01",
        "kind": "form",
        "formId": "ol01"
      },
      {
        "id": "dj01",
        "kind": "form",
        "formId": "dj01"
      },
      {
        "id": "note",
        "kind": "external-doc",
        "formId": null
      },
      {
        "id": "certificate",
        "kind": "external-doc",
        "formId": null
      },
      {
        "id": "dictamen",
        "kind": "external-step",
        "formId": null
      }
    ],
    "marker": "AUDITORIA T011 NO PRESENTAR"
  },
  {
    "id": "T012",
    "profile": "P01",
    "reason": "Prórroga de licencia por razones de salud",
    "variant": "first",
    "state": "BLOCKED",
    "stages": [
      {
        "stage": "Asistente completo y gestión creada",
        "state": "PASS",
        "actual": {
          "id": "tra01:Prórroga de licencia por razones de salud:1:first",
          "steps": [
            "nota-pedido",
            "ol01",
            "dj01",
            "dj02",
            "historia-clinica",
            "dictamen-junta"
          ],
          "school": "ADC TEST - Jardín de Infantes N° 901 (FICTICIO)"
        }
      },
      {
        "stage": "Abrir paso nota-pedido",
        "state": "PASS",
        "actual": {
          "visible": true,
          "reference": "\n        \n          \n            Nota Pedido de Licencia\n            Modelo editable de ADC. Revisá el texto y el formato requerido por tu institución; firmá en papel. No ingreses diagnósticos ni información clínica.\n          \n          ×\n        \n ",
          "pending": []
        }
      },
      {
        "stage": "Editar nota de solicitud",
        "state": "PASS",
        "actual": "NOTA AUDITORIA T012 NO PRESENTAR"
      },
      {
        "stage": "Preparado/confirmado nota-pedido",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso ol01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": [
            "Encuadre pendiente de verificar: Maestro de sección · Titular.",
            "Completá Desde.",
            "Completá Hasta inclusive.",
            "Completá Ley N.º.",
            "Completá Artículo N.º.",
            "Completá Descripción.",
            "Completá la fecha de presentación; podés usar el calendario."
          ]
        }
      },
      {
        "stage": "Edición de gestión en OL-01",
        "state": "PASS",
        "actual": {
          "marker": "AUDITORIA T012 NO PRESENTAR"
        }
      },
      {
        "stage": "Preparado/confirmado ol01",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso dj01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dj01",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso dj02",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dj02",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso historia-clinica",
        "state": "PASS",
        "actual": {
          "visible": true,
          "reference": "\n        \n          \n            Certificado médico · Imagen de referencia\n            Modelo genérico ilustrativo de referencia visual. Presentá la documentación médica únicamente por los canales oficiales.\n          \n          ×\n        \n        \n ",
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado historia-clinica",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": true
        }
      },
      {
        "stage": "Abrir paso dictamen-junta",
        "state": "PASS",
        "actual": {
          "visible": true,
          "reference": "\n        \n          \n            Dictamen realizado por SIE · Ejemplo anonimizado\n            Ejemplo ilustrativo anonimizado. No corresponde al dictamen de esta gestión.\n          \n          ×\n        \n        \n        \n          Cerrar\n        ",
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dictamen-junta",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": true
        }
      },
      {
        "stage": "Nota editada conserva identidad del perfil",
        "state": "PASS",
        "actual": {
          "dni": "95000001",
          "marker": "NOTA AUDITORIA T012 NO PRESENTAR"
        }
      },
      {
        "stage": "Descarga PDF por interfaz: nota-pedido",
        "state": "PASS",
        "actual": {
          "file": "Nota-pedido-de-licencia.pdf",
          "bytes": 1029,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: ol01",
        "state": "BLOCKED",
        "actual": {
          "blocked": true,
          "message": "No se pudo descargar: Completá en OL-01: Encuadre pendiente de verificar: Maestro de sección · Titular., Completá Ley N.º., Completá Artículo N.º."
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dj01",
        "state": "PASS",
        "actual": {
          "file": "DJ-01_cargos-y-horarios.pdf",
          "bytes": 681717,
          "pages": 2,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dj02",
        "state": "PASS",
        "actual": {
          "file": "DJ-02_declaracion-jurada-licencias.pdf",
          "bytes": 80374,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Guardar y Volver: gestión listada",
        "state": "PASS",
        "actual": "Prórroga de licencia por razones de salud\nÚltimo paso: Nota Pedido de Licencia · Hace instantes\n\tADC TEST - Jardín de Infantes N° 901 (FICTICIO)\tEn curso · 5 de 6 pasos\nGuardado en este dispositivo\t\nContinuar\nMarcar como finalizada\nEliminar"
      },
      {
        "stage": "Marcar finalizada en lista",
        "state": "PASS",
        "actual": "Prórroga de licencia por razones de salud\nÚltimo paso: Nota Pedido de Licencia · Hace instantes\n\tADC TEST - Jardín de Infantes N° 901 (FICTICIO)\tFinalizada\nGuardado en este dispositivo\t\nRevisar\nReabrir\nEliminar"
      },
      {
        "stage": "Limitación o error de recorrido",
        "state": "BLOCKED",
        "actual": "locator.click: Timeout 1400ms exceeded."
      }
    ],
    "managementId": "tra01:Prórroga de licencia por razones de salud:1:first",
    "steps": [
      {
        "id": "nota-pedido",
        "kind": "form",
        "formId": "nota-pedido"
      },
      {
        "id": "ol01",
        "kind": "form",
        "formId": "ol01"
      },
      {
        "id": "dj01",
        "kind": "form",
        "formId": "dj01"
      },
      {
        "id": "dj02",
        "kind": "form",
        "formId": "dj02"
      },
      {
        "id": "historia-clinica",
        "kind": "external-doc"
      },
      {
        "id": "dictamen-junta",
        "kind": "external-step"
      }
    ],
    "noteMarker": "NOTA AUDITORIA T012 NO PRESENTAR",
    "marker": "AUDITORIA T012 NO PRESENTAR"
  },
  {
    "id": "T013",
    "profile": "P02",
    "reason": "Exámenes",
    "variant": "first",
    "state": "PASS",
    "stages": [
      {
        "stage": "Asistente completo y gestión creada",
        "state": "PASS",
        "actual": {
          "id": "tra01:Exámenes:1:first",
          "steps": [
            "nota-examen",
            "dl01",
            "ol01",
            "dj02",
            "constancia-examen"
          ],
          "school": "ADC TEST - Escuela Primaria N° 902 (FICTICIO)"
        }
      },
      {
        "stage": "Abrir paso nota-examen",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Campos iniciales de nota",
        "state": "PASS",
        "actual": []
      },
      {
        "stage": "Preparado/confirmado nota-examen",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso dl01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dl01",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso ol01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Edición de gestión en OL-01",
        "state": "PASS",
        "actual": {
          "marker": "AUDITORIA T013 NO PRESENTAR"
        }
      },
      {
        "stage": "Preparado/confirmado ol01",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso dj02",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dj02",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso constancia-examen",
        "state": "PASS",
        "actual": {
          "visible": true,
          "reference": "\n        \n          \n            Constancia de examen firmada · Documentación externa\n            Documento emitido por la institución educativa o tribunal examinador. ADC no lo genera ni valida su presentación.\n          \n          ×\n        \n      ",
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado constancia-examen",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: nota-examen",
        "state": "PASS",
        "actual": {
          "file": "Nota-solicitud-licencia-examenes.pdf",
          "bytes": 113069,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dl01",
        "state": "PASS",
        "actual": {
          "file": "DL-01_ADC-TEST-Escuela-Primaria-N-902-FICTICIO.pdf",
          "bytes": 164657,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: ol01",
        "state": "PASS",
        "actual": {
          "file": "OL-01_solicitud-de-licencia.pdf",
          "bytes": 634788,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dj02",
        "state": "PASS",
        "actual": {
          "file": "DJ-02_declaracion-jurada-licencias.pdf",
          "bytes": 80338,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Guardar y Volver: gestión listada",
        "state": "PASS",
        "actual": "Exámenes · 14/09/2026 al 18/09/2026\nÚltimo paso: DJ-02 · Hace instantes\n\tADC TEST - Escuela Primaria N° 902 (FICTICIO)\tDocumentación preparada\nGuardado en este dispositivo\t\nContinuar\nMarcar como finalizada\nEliminar"
      },
      {
        "stage": "Marcar finalizada en lista",
        "state": "PASS",
        "actual": "Exámenes · 14/09/2026 al 18/09/2026\nÚltimo paso: DJ-02 · Hace instantes\n\tADC TEST - Escuela Primaria N° 902 (FICTICIO)\tFinalizada\nGuardado en este dispositivo\t\nRevisar\nReabrir\nEliminar"
      },
      {
        "stage": "Reabrir tras recarga: edición OL-01 conservada",
        "state": "PASS",
        "actual": {
          "expected": "AUDITORIA T013 NO PRESENTAR",
          "obtained": "Exámenes. AUDITORIA T013 NO PRESENTAR"
        }
      },
      {
        "stage": "Recuperación de gestión y perfil intacto",
        "state": "PASS",
        "actual": {
          "id": "tra01:Exámenes:1:first",
          "steps": [
            {
              "id": "nota-examen",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "dl01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "ol01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "dj02",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "constancia-examen",
              "done": true,
              "state": "Confirmado por el docente"
            }
          ],
          "sameProfile": true
        }
      }
    ],
    "managementId": "tra01:Exámenes:1:first",
    "steps": [
      {
        "id": "nota-examen",
        "kind": "form",
        "formId": "nota-examen"
      },
      {
        "id": "dl01",
        "kind": "form",
        "formId": "dl01"
      },
      {
        "id": "ol01",
        "kind": "form",
        "formId": "ol01"
      },
      {
        "id": "dj02",
        "kind": "form",
        "formId": "dj02"
      },
      {
        "id": "constancia-examen",
        "kind": "external-doc"
      }
    ],
    "marker": "AUDITORIA T013 NO PRESENTAR"
  },
  {
    "id": "T014",
    "profile": "P02",
    "reason": "Duelo",
    "variant": "first",
    "state": "PASS",
    "stages": [
      {
        "stage": "Asistente completo y gestión creada",
        "state": "PASS",
        "actual": {
          "id": "tra01:Duelo:1:first",
          "steps": [
            "nota-duelo",
            "dl01",
            "dj02",
            "certificado-defuncion"
          ],
          "school": "ADC TEST - Escuela Primaria N° 902 (FICTICIO)"
        }
      },
      {
        "stage": "Abrir paso nota-duelo",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Campos iniciales de nota",
        "state": "PASS",
        "actual": []
      },
      {
        "stage": "Preparado/confirmado nota-duelo",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso dl01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dl01",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso dj02",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dj02",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso certificado-defuncion",
        "state": "PASS",
        "actual": {
          "visible": true,
          "reference": "\n        \n          \n            Copia de \"Certificado de Difunción\" · Documentación externa\n            Documento emitido por Registro Civil o autoridad competente. ADC no almacena copias de actas personales.\n          \n          ×\n        \n        ",
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado certificado-defuncion",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: nota-duelo",
        "state": "PASS",
        "actual": {
          "file": "Nota-solicitud-licencia-duelo.pdf",
          "bytes": 3736,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dl01",
        "state": "PASS",
        "actual": {
          "file": "DL-01_ADC-TEST-Escuela-Primaria-N-902-FICTICIO.pdf",
          "bytes": 164645,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dj02",
        "state": "PASS",
        "actual": {
          "file": "DJ-02_declaracion-jurada-licencias.pdf",
          "bytes": 80338,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Guardar y Volver: gestión listada",
        "state": "PASS",
        "actual": "Duelo · 14/09/2026 al 15/09/2026\nÚltimo paso: DJ-02 · Hace instantes\n\tADC TEST - Escuela Primaria N° 902 (FICTICIO)\tDocumentación preparada\nGuardado en este dispositivo\t\nContinuar\nMarcar como finalizada\nEliminar"
      },
      {
        "stage": "Marcar finalizada en lista",
        "state": "PASS",
        "actual": "Duelo · 14/09/2026 al 15/09/2026\nÚltimo paso: DJ-02 · Hace instantes\n\tADC TEST - Escuela Primaria N° 902 (FICTICIO)\tFinalizada\nGuardado en este dispositivo\t\nRevisar\nReabrir\nEliminar"
      },
      {
        "stage": "Recuperación de gestión y perfil intacto",
        "state": "PASS",
        "actual": {
          "id": "tra01:Duelo:1:first",
          "steps": [
            {
              "id": "nota-duelo",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "dl01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "dj02",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "certificado-defuncion",
              "done": true,
              "state": "Confirmado por el docente"
            }
          ],
          "sameProfile": true
        }
      }
    ],
    "managementId": "tra01:Duelo:1:first",
    "steps": [
      {
        "id": "nota-duelo",
        "kind": "form",
        "formId": "nota-duelo"
      },
      {
        "id": "dl01",
        "kind": "form",
        "formId": "dl01"
      },
      {
        "id": "dj02",
        "kind": "form",
        "formId": "dj02"
      },
      {
        "id": "certificado-defuncion",
        "kind": "external-doc"
      }
    ]
  },
  {
    "id": "T015",
    "profile": "P02",
    "reason": "Inasistencias (justificada)",
    "variant": "first",
    "state": "PASS",
    "stages": [
      {
        "stage": "Asistente completo y gestión creada",
        "state": "PASS",
        "actual": {
          "id": "tra01:Inasistencias (justificada):1:2026-09-14",
          "steps": [
            "dl01"
          ]
        }
      },
      {
        "stage": "Abrir paso dl01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dl01",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dl01",
        "state": "PASS",
        "actual": {
          "file": "DL-01_ADC-TEST-Escuela-Primaria-N-902-FICTICIO.pdf",
          "bytes": 164683,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Guardar y Volver: gestión listada",
        "state": "PASS",
        "actual": "Inasistencias (justificada) · 14/09/2026\nÚltimo paso: DL-01 · Hace instantes\n\tADC TEST - Escuela Primaria N° 902 (FICTICIO)\tDocumentación preparada\nGuardado en este dispositivo\t\nContinuar\nMarcar como finalizada\nEliminar"
      },
      {
        "stage": "Marcar finalizada en lista",
        "state": "PASS",
        "actual": "Inasistencias (justificada) · 14/09/2026\nÚltimo paso: DL-01 · Hace instantes\n\tADC TEST - Escuela Primaria N° 902 (FICTICIO)\tFinalizada\nGuardado en este dispositivo\t\nRevisar\nReabrir\nEliminar"
      },
      {
        "stage": "Recuperación de gestión y perfil intacto",
        "state": "PASS",
        "actual": {
          "id": "tra01:Inasistencias (justificada):1:2026-09-14",
          "steps": [
            {
              "id": "dl01",
              "done": true,
              "state": "Preparado"
            }
          ],
          "sameProfile": true
        }
      }
    ],
    "managementId": "tra01:Inasistencias (justificada):1:2026-09-14",
    "steps": [
      {
        "id": "dl01",
        "kind": "form",
        "formId": "dl01",
        "code": "DL-01",
        "label": "DL-01 · Disposición de Licencia",
        "source": "Ley 647-E · Inasistencia justificada (no constituye licencia) · Relevamiento ADC",
        "note": "Formulario oficial con tus cargos y la fecha elegida, precargado desde tu Perfil Docente",
        "state": "En preparación",
        "done": false
      }
    ]
  },
  {
    "id": "T016",
    "profile": "P02",
    "reason": "Enfermedad de un miembro del grupo familiar",
    "variant": "first",
    "state": "PASS",
    "stages": [
      {
        "stage": "Asistente completo y gestión creada",
        "state": "PASS",
        "actual": {
          "id": "tra01:Enfermedad de un miembro del grupo familiar:1:first",
          "steps": [
            "ol01",
            "certificado-familiar",
            "vinculo-familiar",
            "gestion-sie"
          ],
          "school": "ADC TEST - Escuela Primaria N° 902 (FICTICIO)"
        }
      },
      {
        "stage": "Abrir paso ol01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": [
            "Completá Desde.",
            "Completá Hasta inclusive.",
            "Completá Apellido del pariente.",
            "Completá Nombres del pariente.",
            "Completá DNI del pariente.",
            "Completá Sexo del pariente: Masculino.",
            "Completá Domicilio del pariente.",
            "Completá Parentesco.",
            "Completá la fecha de presentación; podés usar el calendario."
          ]
        }
      },
      {
        "stage": "Edición de gestión en OL-01",
        "state": "PASS",
        "actual": {
          "marker": "AUDITORIA T016 NO PRESENTAR",
          "familyData": "Datos sintéticos adicionales sólo del formulario"
        }
      },
      {
        "stage": "Preparado/confirmado ol01",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso certificado-familiar",
        "state": "PASS",
        "actual": {
          "visible": true,
          "reference": "\n        \n          \n            Certificado médico del familiar · Imagen de referencia\n            Modelo genérico ilustrativo de referencia visual. Verificá siempre los requisitos reales con tu institución.\n          \n          ×\n        \n        \n",
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado certificado-familiar",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": true
        }
      },
      {
        "stage": "Abrir paso vinculo-familiar",
        "state": "PASS",
        "actual": {
          "visible": true,
          "reference": "\n        \n          \n            Acreditación de vínculo familiar · Documentación externa\n            Documentación externa declarada por el docente; no se adjunta ni almacena en ADC.\n          \n          ×\n        \n        Verificá con tu establecim",
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado vinculo-familiar",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": true
        }
      },
      {
        "stage": "Abrir paso gestion-sie",
        "state": "PASS",
        "actual": {
          "visible": true,
          "reference": "\n        \n          \n            Dictamen realizado por SIE · Ejemplo anonimizado\n            Ejemplo ilustrativo anonimizado. No corresponde al dictamen de esta gestión.\n          \n          ×\n        \n        \n        \n          Cerrar\n        ",
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado gestion-sie",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: ol01",
        "state": "PASS",
        "actual": {
          "file": "OL-01_solicitud-de-licencia.pdf",
          "bytes": 634928,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Guardar y Volver: gestión listada",
        "state": "PASS",
        "actual": "Enfermedad de un miembro del grupo familiar\nÚltimo paso: OL-01 · Hace instantes\n\tADC TEST - Escuela Primaria N° 902 (FICTICIO)\tDocumentación preparada\nGuardado en este dispositivo\t\nContinuar\nMarcar como finalizada\nEliminar"
      },
      {
        "stage": "Marcar finalizada en lista",
        "state": "PASS",
        "actual": "Enfermedad de un miembro del grupo familiar\nÚltimo paso: OL-01 · Hace instantes\n\tADC TEST - Escuela Primaria N° 902 (FICTICIO)\tFinalizada\nGuardado en este dispositivo\t\nRevisar\nReabrir\nEliminar"
      },
      {
        "stage": "Reabrir tras recarga: edición OL-01 conservada",
        "state": "PASS",
        "actual": {
          "expected": "AUDITORIA T016 NO PRESENTAR",
          "obtained": "Enfermedad de un miembro del grupo familiar. AUDITORIA T016 NO PRESENTAR"
        }
      },
      {
        "stage": "Recuperación de gestión y perfil intacto",
        "state": "PASS",
        "actual": {
          "id": "tra01:Enfermedad de un miembro del grupo familiar:1:first",
          "steps": [
            {
              "id": "ol01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "certificado-familiar",
              "done": true,
              "state": "Confirmado por el docente"
            },
            {
              "id": "vinculo-familiar",
              "done": true,
              "state": "Confirmado por el docente"
            },
            {
              "id": "gestion-sie",
              "done": true,
              "state": "Confirmado por el docente"
            }
          ],
          "sameProfile": true
        }
      }
    ],
    "managementId": "tra01:Enfermedad de un miembro del grupo familiar:1:first",
    "steps": [
      {
        "id": "ol01",
        "kind": "form",
        "formId": "ol01"
      },
      {
        "id": "certificado-familiar",
        "kind": "external-doc"
      },
      {
        "id": "vinculo-familiar",
        "kind": "external-doc"
      },
      {
        "id": "gestion-sie",
        "kind": "external-step"
      }
    ],
    "marker": "AUDITORIA T016 NO PRESENTAR"
  },
  {
    "id": "T017",
    "profile": "P03",
    "reason": "Exámenes",
    "variant": "first",
    "state": "PASS",
    "stages": [
      {
        "stage": "Bloqueo por revista exclusivamente suplente",
        "state": "PASS",
        "actual": "Mis trámites\nTrámite Nuevo\nOtras licencias\nExámenes\nExámenes\n×\n\nPaso 2 de 4\n\nEES N°150 \"CARLOS A. ZAMUDIO\"\n\nEste caso requiere revisión · No corresponde licencia por exámenes\n\nSegún tu Perfil Docente, en esta institución figurás únicamente como Suplente. La licencia por exámenes corresponde a cargos Titulares e Interinos.\n\nHoras / cargos como Suplente\nNo corresponde\nLey 647-E · Sin licencia por exámenes en horas o cargos suplentes\nMatemática · 1° 1.ª (Horas cátedra · Turno Tarde)\nMatemática · 2° 1.ª (Horas cátedra · Turno Tarde)\n\nEn esta institución no hay horas titulares ni interinas habilitadas para Exámenes.\n\nElegir otra institución\nVolver al catálogo"
      }
    ],
    "restricted": true
  },
  {
    "id": "T018",
    "profile": "P02",
    "reason": "Prórroga de licencia por razones de salud",
    "variant": "first",
    "state": "BLOCKED",
    "stages": [
      {
        "stage": "Asistente completo y gestión creada",
        "state": "PASS",
        "actual": {
          "id": "tra01:Prórroga de licencia por razones de salud:1:first",
          "steps": [
            "nota-pedido",
            "ol01",
            "dj01",
            "dj02",
            "historia-clinica",
            "dictamen-junta"
          ],
          "school": "ADC TEST - Escuela Primaria N° 902 (FICTICIO)"
        }
      },
      {
        "stage": "Abrir paso nota-pedido",
        "state": "PASS",
        "actual": {
          "visible": true,
          "reference": "\n        \n          \n            Nota Pedido de Licencia\n            Modelo editable de ADC. Revisá el texto y el formato requerido por tu institución; firmá en papel. No ingreses diagnósticos ni información clínica.\n          \n          ×\n        \n ",
          "pending": []
        }
      },
      {
        "stage": "Editar nota de solicitud",
        "state": "PASS",
        "actual": "NOTA AUDITORIA T018 NO PRESENTAR"
      },
      {
        "stage": "Preparado/confirmado nota-pedido",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso ol01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": [
            "Encuadre pendiente de verificar: Maestro de grado · Interino.",
            "Completá Desde.",
            "Completá Hasta inclusive.",
            "Completá Ley N.º.",
            "Completá Artículo N.º.",
            "Completá Descripción.",
            "Completá la fecha de presentación; podés usar el calendario."
          ]
        }
      },
      {
        "stage": "Edición de gestión en OL-01",
        "state": "PASS",
        "actual": {
          "marker": "AUDITORIA T018 NO PRESENTAR"
        }
      },
      {
        "stage": "Preparado/confirmado ol01",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso dj01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dj01",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso dj02",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dj02",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso historia-clinica",
        "state": "PASS",
        "actual": {
          "visible": true,
          "reference": "\n        \n          \n            Certificado médico · Imagen de referencia\n            Modelo genérico ilustrativo de referencia visual. Presentá la documentación médica únicamente por los canales oficiales.\n          \n          ×\n        \n        \n ",
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado historia-clinica",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": true
        }
      },
      {
        "stage": "Abrir paso dictamen-junta",
        "state": "PASS",
        "actual": {
          "visible": true,
          "reference": "\n        \n          \n            Dictamen realizado por SIE · Ejemplo anonimizado\n            Ejemplo ilustrativo anonimizado. No corresponde al dictamen de esta gestión.\n          \n          ×\n        \n        \n        \n          Cerrar\n        ",
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dictamen-junta",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": true
        }
      },
      {
        "stage": "Nota editada conserva identidad del perfil",
        "state": "PASS",
        "actual": {
          "dni": "95000002",
          "marker": "NOTA AUDITORIA T018 NO PRESENTAR"
        }
      },
      {
        "stage": "Descarga PDF por interfaz: nota-pedido",
        "state": "PASS",
        "actual": {
          "file": "Nota-pedido-de-licencia.pdf",
          "bytes": 1027,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: ol01",
        "state": "BLOCKED",
        "actual": {
          "blocked": true,
          "message": "No se pudo descargar: Completá en OL-01: Encuadre pendiente de verificar: Maestro de grado · Interino., Completá Ley N.º., Completá Artículo N.º."
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dj01",
        "state": "PASS",
        "actual": {
          "file": "DJ-01_cargos-y-horarios.pdf",
          "bytes": 682462,
          "pages": 2,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dj02",
        "state": "PASS",
        "actual": {
          "file": "DJ-02_declaracion-jurada-licencias.pdf",
          "bytes": 80338,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Guardar y Volver: gestión listada",
        "state": "PASS",
        "actual": "Prórroga de licencia por razones de salud\nÚltimo paso: Nota Pedido de Licencia · Hace instantes\n\tADC TEST - Escuela Primaria N° 902 (FICTICIO)\tEn curso · 5 de 6 pasos\nGuardado en este dispositivo\t\nContinuar\nMarcar como finalizada\nEliminar"
      },
      {
        "stage": "Marcar finalizada en lista",
        "state": "PASS",
        "actual": "Prórroga de licencia por razones de salud\nÚltimo paso: Nota Pedido de Licencia · Hace instantes\n\tADC TEST - Escuela Primaria N° 902 (FICTICIO)\tFinalizada\nGuardado en este dispositivo\t\nRevisar\nReabrir\nEliminar"
      },
      {
        "stage": "Nota propia conservada tras recargar",
        "state": "PASS",
        "actual": {
          "expected": "NOTA AUDITORIA T018 NO PRESENTAR",
          "value": "Acosta, Martín · DNI 95000002\nNOTA AUDITORIA T018 NO PRESENTAR\nSolicitud ficticia de auditoría, no presentar."
        }
      },
      {
        "stage": "Reabrir tras recarga: edición OL-01 conservada",
        "state": "PASS",
        "actual": {
          "expected": "AUDITORIA T018 NO PRESENTAR",
          "obtained": "Prórroga de licencia por razones de salud. AUDITORIA T018 NO PRESENTAR"
        }
      },
      {
        "stage": "Recuperación de gestión y perfil intacto",
        "state": "PASS",
        "actual": {
          "id": "tra01:Prórroga de licencia por razones de salud:1:first",
          "steps": [
            {
              "id": "nota-pedido",
              "done": false,
              "state": "Descarga iniciada"
            },
            {
              "id": "ol01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "dj01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "dj02",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "historia-clinica",
              "done": true,
              "state": "Confirmado por el docente"
            },
            {
              "id": "dictamen-junta",
              "done": true,
              "state": "Confirmado por el docente"
            }
          ],
          "sameProfile": true
        }
      }
    ],
    "managementId": "tra01:Prórroga de licencia por razones de salud:1:first",
    "steps": [
      {
        "id": "nota-pedido",
        "kind": "form",
        "formId": "nota-pedido"
      },
      {
        "id": "ol01",
        "kind": "form",
        "formId": "ol01"
      },
      {
        "id": "dj01",
        "kind": "form",
        "formId": "dj01"
      },
      {
        "id": "dj02",
        "kind": "form",
        "formId": "dj02"
      },
      {
        "id": "historia-clinica",
        "kind": "external-doc"
      },
      {
        "id": "dictamen-junta",
        "kind": "external-step"
      }
    ],
    "noteMarker": "NOTA AUDITORIA T018 NO PRESENTAR",
    "marker": "AUDITORIA T018 NO PRESENTAR"
  },
  {
    "id": "T019",
    "profile": "P02",
    "reason": "Enfermedad de largo tratamiento",
    "variant": "first",
    "state": "PASS",
    "stages": [
      {
        "stage": "Asistente completo y gestión creada",
        "state": "PASS",
        "actual": {
          "id": "9edabb58-2123-4aba-9473-ef413498453c",
          "steps": [
            "dl01",
            "ol01",
            "dj01",
            "note",
            "certificate",
            "dictamen"
          ],
          "school": "ADC TEST - Escuela Primaria N° 902 (FICTICIO)"
        }
      },
      {
        "stage": "Abrir paso dl01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dl01",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso ol01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado ol01",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso dj01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dj01",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso note",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado note",
        "state": "PASS",
        "actual": {
          "externalSimulated": true
        }
      },
      {
        "stage": "Abrir paso certificate",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado certificate",
        "state": "PASS",
        "actual": {
          "externalSimulated": true
        }
      },
      {
        "stage": "Abrir paso dictamen",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dictamen",
        "state": "PASS",
        "actual": {
          "externalSimulated": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dl01:1",
        "state": "PASS",
        "actual": {
          "file": "DL-01_ADC-TEST-Escuela-Primaria-N-902-FICTICIO.pdf",
          "bytes": 164670,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: ol01",
        "state": "PASS",
        "actual": {
          "file": "OL-01_solicitud-de-licencia.pdf",
          "bytes": 634803,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dj01",
        "state": "PASS",
        "actual": {
          "file": "DJ-01_cargos-y-horarios.pdf",
          "bytes": 682461,
          "pages": 2,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: note",
        "state": "PASS",
        "actual": {
          "file": "Nota-solicitud-de-licencia.pdf",
          "bytes": 124393,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Guardar y Volver: gestión listada",
        "state": "PASS",
        "actual": "Enfermedad por largo tratamiento · 14/09/2026 al 18/09/2026\nÚltimo paso: Dictamen médico — SIE · Hace instantes\n\tADC TEST - Escuela Primaria N° 902 (FICTICIO)\tDocumentación preparada\nGuardado en este dispositivo\t\nContinuar\nMarcar como finalizada\nEliminar"
      },
      {
        "stage": "Marcar finalizada en lista",
        "state": "PASS",
        "actual": "Enfermedad por largo tratamiento · 14/09/2026 al 18/09/2026\nÚltimo paso: Dictamen médico — SIE · Hace instantes\n\tADC TEST - Escuela Primaria N° 902 (FICTICIO)\tFinalizada\nGuardado en este dispositivo\t\nRevisar\nReabrir\nEliminar"
      },
      {
        "stage": "Reabrir tras recarga: edición OL-01 conservada",
        "state": "PASS",
        "actual": {
          "expected": "AUDITORIA T019 NO PRESENTAR",
          "obtained": "Enfermedad de largo tratamiento. AUDITORIA T019 NO PRESENTAR"
        }
      },
      {
        "stage": "Recuperación de gestión y perfil intacto",
        "state": "PASS",
        "actual": {
          "id": "9edabb58-2123-4aba-9473-ef413498453c",
          "sameProfile": true
        }
      }
    ],
    "managementId": "9edabb58-2123-4aba-9473-ef413498453c",
    "steps": [
      {
        "id": "dl01",
        "kind": "form",
        "formId": "dl01"
      },
      {
        "id": "ol01",
        "kind": "form",
        "formId": "ol01"
      },
      {
        "id": "dj01",
        "kind": "form",
        "formId": "dj01"
      },
      {
        "id": "note",
        "kind": "external-doc",
        "formId": null
      },
      {
        "id": "certificate",
        "kind": "external-doc",
        "formId": null
      },
      {
        "id": "dictamen",
        "kind": "external-step",
        "formId": null
      }
    ],
    "marker": "AUDITORIA T019 NO PRESENTAR"
  },
  {
    "id": "T020",
    "profile": "P03",
    "reason": "Enfermedad o lesión común",
    "variant": "first",
    "state": "PASS",
    "stages": [
      {
        "stage": "Asistente completo y gestión creada",
        "state": "PASS",
        "actual": {
          "id": "illness:1:2026-09-14:2026-09-18",
          "steps": [
            "dl01",
            "ol01",
            "dj01",
            "certificado",
            "dictamen-sie"
          ],
          "school": "EES N°150 \"Carlos A. Zamudio\""
        }
      },
      {
        "stage": "Abrir paso dl01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dl01",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso ol01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Edición de gestión en OL-01",
        "state": "PASS",
        "actual": {
          "marker": "AUDITORIA T020 NO PRESENTAR"
        }
      },
      {
        "stage": "Preparado/confirmado ol01",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso dj01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dj01",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso certificado",
        "state": "PASS",
        "actual": {
          "visible": true,
          "reference": "\n        \n          \n            Certificado médico · Imagen de referencia\n            Modelo genérico ilustrativo de referencia visual. Verificá siempre los requisitos reales con tu institución.\n          \n          ×\n        \n        \n        \n    ",
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado certificado",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": true
        }
      },
      {
        "stage": "Abrir paso dictamen-sie",
        "state": "PASS",
        "actual": {
          "visible": true,
          "reference": "\n        \n          \n            Dictamen realizado por SIE · Ejemplo anonimizado\n            Ejemplo ilustrativo anonimizado. No corresponde al dictamen de esta gestión.\n          \n          ×\n        \n        \n        \n          Cerrar\n        ",
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dictamen-sie",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dl01",
        "state": "PASS",
        "actual": {
          "file": "DL-01_EES-N-150-Carlos-A-Zamudio.pdf",
          "bytes": 165225,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: ol01",
        "state": "PASS",
        "actual": {
          "file": "OL-01_solicitud-de-licencia.pdf",
          "bytes": 634945,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dj01",
        "state": "PASS",
        "actual": {
          "file": "DJ-01_cargos-y-horarios.pdf",
          "bytes": 684380,
          "pages": 2,
          "identity": true
        }
      },
      {
        "stage": "Guardar y Volver: gestión listada",
        "state": "PASS",
        "actual": "Enfermedad o lesión común · 14/09/2026 al 18/09/2026\nÚltimo paso: DJ-01 · Hace instantes\n\tEES N°150 \"Carlos A. Zamudio\"\tDocumentación preparada\nGuardado en este dispositivo\t\nContinuar\nMarcar como finalizada\nEliminar"
      },
      {
        "stage": "Marcar finalizada en lista",
        "state": "PASS",
        "actual": "Enfermedad o lesión común · 14/09/2026 al 18/09/2026\nÚltimo paso: DJ-01 · Hace instantes\n\tEES N°150 \"Carlos A. Zamudio\"\tFinalizada\nGuardado en este dispositivo\t\nRevisar\nReabrir\nEliminar"
      },
      {
        "stage": "Reabrir tras recarga: edición OL-01 conservada",
        "state": "PASS",
        "actual": {
          "expected": "AUDITORIA T020 NO PRESENTAR",
          "obtained": "Enfermedad o lesión común. AUDITORIA T020 NO PRESENTAR"
        }
      },
      {
        "stage": "Recuperación de gestión y perfil intacto",
        "state": "PASS",
        "actual": {
          "id": "illness:1:2026-09-14:2026-09-18",
          "steps": [
            {
              "id": "dl01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "ol01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "dj01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "certificado",
              "done": true,
              "state": "Confirmado por el docente"
            },
            {
              "id": "dictamen-sie",
              "done": true,
              "state": "Confirmado por el docente"
            }
          ],
          "sameProfile": true
        }
      }
    ],
    "managementId": "illness:1:2026-09-14:2026-09-18",
    "steps": [
      {
        "id": "dl01",
        "kind": "form",
        "formId": "dl01"
      },
      {
        "id": "ol01",
        "kind": "form",
        "formId": "ol01"
      },
      {
        "id": "dj01",
        "kind": "form",
        "formId": "dj01"
      },
      {
        "id": "certificado",
        "kind": "external-doc"
      },
      {
        "id": "dictamen-sie",
        "kind": "external-step"
      }
    ],
    "marker": "AUDITORIA T020 NO PRESENTAR"
  },
  {
    "id": "T021",
    "profile": "P03",
    "reason": "Inasistencias (justificada)",
    "variant": "first",
    "state": "PASS",
    "stages": [
      {
        "stage": "Asistente completo y gestión creada",
        "state": "PASS",
        "actual": {
          "id": "tra01:Inasistencias (justificada):1:2026-09-14",
          "steps": [
            "dl01"
          ]
        }
      },
      {
        "stage": "Abrir paso dl01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dl01",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dl01",
        "state": "PASS",
        "actual": {
          "file": "DL-01_EES-N-150-Carlos-A-Zamudio.pdf",
          "bytes": 164743,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Guardar y Volver: gestión listada",
        "state": "PASS",
        "actual": "Inasistencias (justificada) · 14/09/2026\nÚltimo paso: DL-01 · Hace instantes\n\tEES N°150 \"Carlos A. Zamudio\"\tDocumentación preparada\nGuardado en este dispositivo\t\nContinuar\nMarcar como finalizada\nEliminar"
      },
      {
        "stage": "Marcar finalizada en lista",
        "state": "PASS",
        "actual": "Inasistencias (justificada) · 14/09/2026\nÚltimo paso: DL-01 · Hace instantes\n\tEES N°150 \"Carlos A. Zamudio\"\tFinalizada\nGuardado en este dispositivo\t\nRevisar\nReabrir\nEliminar"
      },
      {
        "stage": "Recuperación de gestión y perfil intacto",
        "state": "PASS",
        "actual": {
          "id": "tra01:Inasistencias (justificada):1:2026-09-14",
          "steps": [
            {
              "id": "dl01",
              "done": true,
              "state": "Preparado"
            }
          ],
          "sameProfile": true
        }
      }
    ],
    "managementId": "tra01:Inasistencias (justificada):1:2026-09-14",
    "steps": [
      {
        "id": "dl01",
        "kind": "form",
        "formId": "dl01",
        "code": "DL-01",
        "label": "DL-01 · Disposición de Licencia",
        "source": "Ley 647-E · Inasistencia justificada (no constituye licencia) · Relevamiento ADC",
        "note": "Formulario oficial con tus cargos y la fecha elegida, precargado desde tu Perfil Docente",
        "state": "En preparación",
        "done": false
      }
    ]
  },
  {
    "id": "T022",
    "profile": "P03",
    "reason": "Duelo",
    "variant": "first",
    "state": "PASS",
    "stages": [
      {
        "stage": "Asistente completo y gestión creada",
        "state": "PASS",
        "actual": {
          "id": "tra01:Duelo:1:first",
          "steps": [
            "nota-duelo",
            "dl01",
            "dj02",
            "certificado-defuncion"
          ],
          "school": "EES N°150 \"Carlos A. Zamudio\""
        }
      },
      {
        "stage": "Abrir paso nota-duelo",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Campos iniciales de nota",
        "state": "PASS",
        "actual": []
      },
      {
        "stage": "Preparado/confirmado nota-duelo",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso dl01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dl01",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso dj02",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dj02",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso certificado-defuncion",
        "state": "PASS",
        "actual": {
          "visible": true,
          "reference": "\n        \n          \n            Copia de \"Certificado de Difunción\" · Documentación externa\n            Documento emitido por Registro Civil o autoridad competente. ADC no almacena copias de actas personales.\n          \n          ×\n        \n        ",
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado certificado-defuncion",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: nota-duelo",
        "state": "PASS",
        "actual": {
          "file": "Nota-solicitud-licencia-duelo.pdf",
          "bytes": 4005,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dl01",
        "state": "PASS",
        "actual": {
          "file": "DL-01_EES-N-150-Carlos-A-Zamudio.pdf",
          "bytes": 164708,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dj02",
        "state": "PASS",
        "actual": {
          "file": "DJ-02_declaracion-jurada-licencias.pdf",
          "bytes": 80327,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Guardar y Volver: gestión listada",
        "state": "PASS",
        "actual": "Duelo · 14/09/2026 al 15/09/2026\nÚltimo paso: DJ-02 · Hace instantes\n\tEES N°150 \"Carlos A. Zamudio\"\tDocumentación preparada\nGuardado en este dispositivo\t\nContinuar\nMarcar como finalizada\nEliminar"
      },
      {
        "stage": "Marcar finalizada en lista",
        "state": "PASS",
        "actual": "Duelo · 14/09/2026 al 15/09/2026\nÚltimo paso: DJ-02 · Hace instantes\n\tEES N°150 \"Carlos A. Zamudio\"\tFinalizada\nGuardado en este dispositivo\t\nRevisar\nReabrir\nEliminar"
      },
      {
        "stage": "Recuperación de gestión y perfil intacto",
        "state": "PASS",
        "actual": {
          "id": "tra01:Duelo:1:first",
          "steps": [
            {
              "id": "nota-duelo",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "dl01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "dj02",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "certificado-defuncion",
              "done": true,
              "state": "Confirmado por el docente"
            }
          ],
          "sameProfile": true
        }
      }
    ],
    "managementId": "tra01:Duelo:1:first",
    "steps": [
      {
        "id": "nota-duelo",
        "kind": "form",
        "formId": "nota-duelo"
      },
      {
        "id": "dl01",
        "kind": "form",
        "formId": "dl01"
      },
      {
        "id": "dj02",
        "kind": "form",
        "formId": "dj02"
      },
      {
        "id": "certificado-defuncion",
        "kind": "external-doc"
      }
    ]
  },
  {
    "id": "T023",
    "profile": "P03",
    "reason": "Enfermedad de un miembro del grupo familiar",
    "variant": "first",
    "state": "PASS",
    "stages": [
      {
        "stage": "Asistente completo y gestión creada",
        "state": "PASS",
        "actual": {
          "id": "tra01:Enfermedad de un miembro del grupo familiar:1:first",
          "steps": [
            "ol01",
            "certificado-familiar",
            "vinculo-familiar",
            "gestion-sie"
          ],
          "school": "EES N°150 \"Carlos A. Zamudio\""
        }
      },
      {
        "stage": "Abrir paso ol01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": [
            "Completá Desde.",
            "Completá Hasta inclusive.",
            "Completá Apellido del pariente.",
            "Completá Nombres del pariente.",
            "Completá DNI del pariente.",
            "Completá Sexo del pariente: Masculino.",
            "Completá Domicilio del pariente.",
            "Completá Parentesco.",
            "Completá la fecha de presentación; podés usar el calendario."
          ]
        }
      },
      {
        "stage": "Edición de gestión en OL-01",
        "state": "PASS",
        "actual": {
          "marker": "AUDITORIA T023 NO PRESENTAR",
          "familyData": "Datos sintéticos adicionales sólo del formulario"
        }
      },
      {
        "stage": "Preparado/confirmado ol01",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso certificado-familiar",
        "state": "PASS",
        "actual": {
          "visible": true,
          "reference": "\n        \n          \n            Certificado médico del familiar · Imagen de referencia\n            Modelo genérico ilustrativo de referencia visual. Verificá siempre los requisitos reales con tu institución.\n          \n          ×\n        \n        \n",
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado certificado-familiar",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": true
        }
      },
      {
        "stage": "Abrir paso vinculo-familiar",
        "state": "PASS",
        "actual": {
          "visible": true,
          "reference": "\n        \n          \n            Acreditación de vínculo familiar · Documentación externa\n            Documentación externa declarada por el docente; no se adjunta ni almacena en ADC.\n          \n          ×\n        \n        Verificá con tu establecim",
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado vinculo-familiar",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": true
        }
      },
      {
        "stage": "Abrir paso gestion-sie",
        "state": "PASS",
        "actual": {
          "visible": true,
          "reference": "\n        \n          \n            Dictamen realizado por SIE · Ejemplo anonimizado\n            Ejemplo ilustrativo anonimizado. No corresponde al dictamen de esta gestión.\n          \n          ×\n        \n        \n        \n          Cerrar\n        ",
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado gestion-sie",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: ol01",
        "state": "PASS",
        "actual": {
          "file": "OL-01_solicitud-de-licencia.pdf",
          "bytes": 634981,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Guardar y Volver: gestión listada",
        "state": "PASS",
        "actual": "Enfermedad de un miembro del grupo familiar\nÚltimo paso: OL-01 · Hace instantes\n\tEES N°150 \"Carlos A. Zamudio\"\tDocumentación preparada\nGuardado en este dispositivo\t\nContinuar\nMarcar como finalizada\nEliminar"
      },
      {
        "stage": "Marcar finalizada en lista",
        "state": "PASS",
        "actual": "Enfermedad de un miembro del grupo familiar\nÚltimo paso: OL-01 · Hace instantes\n\tEES N°150 \"Carlos A. Zamudio\"\tFinalizada\nGuardado en este dispositivo\t\nRevisar\nReabrir\nEliminar"
      },
      {
        "stage": "Reabrir tras recarga: edición OL-01 conservada",
        "state": "PASS",
        "actual": {
          "expected": "AUDITORIA T023 NO PRESENTAR",
          "obtained": "Enfermedad de un miembro del grupo familiar. AUDITORIA T023 NO PRESENTAR"
        }
      },
      {
        "stage": "Recuperación de gestión y perfil intacto",
        "state": "PASS",
        "actual": {
          "id": "tra01:Enfermedad de un miembro del grupo familiar:1:first",
          "steps": [
            {
              "id": "ol01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "certificado-familiar",
              "done": true,
              "state": "Confirmado por el docente"
            },
            {
              "id": "vinculo-familiar",
              "done": true,
              "state": "Confirmado por el docente"
            },
            {
              "id": "gestion-sie",
              "done": true,
              "state": "Confirmado por el docente"
            }
          ],
          "sameProfile": true
        }
      }
    ],
    "managementId": "tra01:Enfermedad de un miembro del grupo familiar:1:first",
    "steps": [
      {
        "id": "ol01",
        "kind": "form",
        "formId": "ol01"
      },
      {
        "id": "certificado-familiar",
        "kind": "external-doc"
      },
      {
        "id": "vinculo-familiar",
        "kind": "external-doc"
      },
      {
        "id": "gestion-sie",
        "kind": "external-step"
      }
    ],
    "marker": "AUDITORIA T023 NO PRESENTAR"
  },
  {
    "id": "T024",
    "profile": "P03",
    "reason": "Prórroga de licencia por razones de salud",
    "variant": "first",
    "state": "BLOCKED",
    "stages": [
      {
        "stage": "Asistente completo y gestión creada",
        "state": "PASS",
        "actual": {
          "id": "tra01:Prórroga de licencia por razones de salud:1:first",
          "steps": [
            "nota-pedido",
            "ol01",
            "dj01",
            "dj02",
            "historia-clinica",
            "dictamen-junta"
          ],
          "school": "EES N°150 \"Carlos A. Zamudio\""
        }
      },
      {
        "stage": "Abrir paso nota-pedido",
        "state": "PASS",
        "actual": {
          "visible": true,
          "reference": "\n        \n          \n            Nota Pedido de Licencia\n            Modelo editable de ADC. Revisá el texto y el formato requerido por tu institución; firmá en papel. No ingreses diagnósticos ni información clínica.\n          \n          ×\n        \n ",
          "pending": []
        }
      },
      {
        "stage": "Editar nota de solicitud",
        "state": "PASS",
        "actual": "NOTA AUDITORIA T024 NO PRESENTAR"
      },
      {
        "stage": "Preparado/confirmado nota-pedido",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso ol01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": [
            "Encuadre pendiente de verificar: Matemática · 1° 1.ª · Suplente; Matemática · 2° 1.ª · Suplente.",
            "Completá Desde.",
            "Completá Hasta inclusive.",
            "Completá Ley N.º.",
            "Completá Artículo N.º.",
            "Completá Descripción.",
            "Completá la fecha de presentación; podés usar el calendario."
          ]
        }
      },
      {
        "stage": "Edición de gestión en OL-01",
        "state": "PASS",
        "actual": {
          "marker": "AUDITORIA T024 NO PRESENTAR"
        }
      },
      {
        "stage": "Preparado/confirmado ol01",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso dj01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dj01",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso dj02",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dj02",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso historia-clinica",
        "state": "PASS",
        "actual": {
          "visible": true,
          "reference": "\n        \n          \n            Certificado médico · Imagen de referencia\n            Modelo genérico ilustrativo de referencia visual. Presentá la documentación médica únicamente por los canales oficiales.\n          \n          ×\n        \n        \n ",
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado historia-clinica",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": true
        }
      },
      {
        "stage": "Abrir paso dictamen-junta",
        "state": "PASS",
        "actual": {
          "visible": true,
          "reference": "\n        \n          \n            Dictamen realizado por SIE · Ejemplo anonimizado\n            Ejemplo ilustrativo anonimizado. No corresponde al dictamen de esta gestión.\n          \n          ×\n        \n        \n        \n          Cerrar\n        ",
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dictamen-junta",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": true
        }
      },
      {
        "stage": "Nota editada conserva identidad del perfil",
        "state": "PASS",
        "actual": {
          "dni": "95000003",
          "marker": "NOTA AUDITORIA T024 NO PRESENTAR"
        }
      },
      {
        "stage": "Descarga PDF por interfaz: nota-pedido",
        "state": "PASS",
        "actual": {
          "file": "Nota-pedido-de-licencia.pdf",
          "bytes": 1030,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: ol01",
        "state": "BLOCKED",
        "actual": {
          "blocked": true,
          "message": "No se pudo descargar: Completá en OL-01: Encuadre pendiente de verificar: Matemática · 1° 1.ª · Suplente; Matemática · 2° 1.ª · Suplente., Completá Ley N.º., Completá Artículo N.º."
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dj01",
        "state": "PASS",
        "actual": {
          "file": "DJ-01_cargos-y-horarios.pdf",
          "bytes": 684380,
          "pages": 2,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dj02",
        "state": "PASS",
        "actual": {
          "file": "DJ-02_declaracion-jurada-licencias.pdf",
          "bytes": 80327,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Guardar y Volver: gestión listada",
        "state": "PASS",
        "actual": "Prórroga de licencia por razones de salud\nÚltimo paso: Nota Pedido de Licencia · Hace instantes\n\tEES N°150 \"Carlos A. Zamudio\"\tEn curso · 5 de 6 pasos\nGuardado en este dispositivo\t\nContinuar\nMarcar como finalizada\nEliminar"
      },
      {
        "stage": "Marcar finalizada en lista",
        "state": "PASS",
        "actual": "Prórroga de licencia por razones de salud\nÚltimo paso: Nota Pedido de Licencia · Hace instantes\n\tEES N°150 \"Carlos A. Zamudio\"\tFinalizada\nGuardado en este dispositivo\t\nRevisar\nReabrir\nEliminar"
      },
      {
        "stage": "Nota propia conservada tras recargar",
        "state": "PASS",
        "actual": {
          "expected": "NOTA AUDITORIA T024 NO PRESENTAR",
          "value": "Benítez, Valeria · DNI 95000003\nNOTA AUDITORIA T024 NO PRESENTAR\nSolicitud ficticia de auditoría, no presentar."
        }
      },
      {
        "stage": "Reabrir tras recarga: edición OL-01 conservada",
        "state": "PASS",
        "actual": {
          "expected": "AUDITORIA T024 NO PRESENTAR",
          "obtained": "Prórroga de licencia por razones de salud. AUDITORIA T024 NO PRESENTAR"
        }
      },
      {
        "stage": "Recuperación de gestión y perfil intacto",
        "state": "PASS",
        "actual": {
          "id": "tra01:Prórroga de licencia por razones de salud:1:first",
          "steps": [
            {
              "id": "nota-pedido",
              "done": false,
              "state": "Descarga iniciada"
            },
            {
              "id": "ol01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "dj01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "dj02",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "historia-clinica",
              "done": true,
              "state": "Confirmado por el docente"
            },
            {
              "id": "dictamen-junta",
              "done": true,
              "state": "Confirmado por el docente"
            }
          ],
          "sameProfile": true
        }
      }
    ],
    "managementId": "tra01:Prórroga de licencia por razones de salud:1:first",
    "steps": [
      {
        "id": "nota-pedido",
        "kind": "form",
        "formId": "nota-pedido"
      },
      {
        "id": "ol01",
        "kind": "form",
        "formId": "ol01"
      },
      {
        "id": "dj01",
        "kind": "form",
        "formId": "dj01"
      },
      {
        "id": "dj02",
        "kind": "form",
        "formId": "dj02"
      },
      {
        "id": "historia-clinica",
        "kind": "external-doc"
      },
      {
        "id": "dictamen-junta",
        "kind": "external-step"
      }
    ],
    "noteMarker": "NOTA AUDITORIA T024 NO PRESENTAR",
    "marker": "AUDITORIA T024 NO PRESENTAR"
  },
  {
    "id": "T025",
    "profile": "P03",
    "reason": "Enfermedad de largo tratamiento",
    "variant": "first",
    "state": "PASS",
    "stages": [
      {
        "stage": "Asistente completo y gestión creada",
        "state": "PASS",
        "actual": {
          "id": "9afd0dd2-e6c4-4ec4-be68-90d7058f5cde",
          "steps": [
            "dl01",
            "ol01",
            "dj01",
            "note",
            "certificate",
            "dictamen"
          ],
          "school": "EES N°150 \"Carlos A. Zamudio\""
        }
      },
      {
        "stage": "Abrir paso dl01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dl01",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso ol01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado ol01",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso dj01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dj01",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso note",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado note",
        "state": "PASS",
        "actual": {
          "externalSimulated": true
        }
      },
      {
        "stage": "Abrir paso certificate",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado certificate",
        "state": "PASS",
        "actual": {
          "externalSimulated": true
        }
      },
      {
        "stage": "Abrir paso dictamen",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dictamen",
        "state": "PASS",
        "actual": {
          "externalSimulated": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dl01:1",
        "state": "PASS",
        "actual": {
          "file": "DL-01_EES-N-150-Carlos-A-Zamudio.pdf",
          "bytes": 165227,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: ol01",
        "state": "PASS",
        "actual": {
          "file": "OL-01_solicitud-de-licencia.pdf",
          "bytes": 634869,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dj01",
        "state": "PASS",
        "actual": {
          "file": "DJ-01_cargos-y-horarios.pdf",
          "bytes": 684380,
          "pages": 2,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: note",
        "state": "PASS",
        "actual": {
          "file": "Nota-solicitud-de-licencia.pdf",
          "bytes": 124392,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Guardar y Volver: gestión listada",
        "state": "PASS",
        "actual": "Enfermedad por largo tratamiento · 14/09/2026 al 18/09/2026\nÚltimo paso: Dictamen médico — SIE · Hace instantes\n\tEES N°150 \"Carlos A. Zamudio\"\tDocumentación preparada\nGuardado en este dispositivo\t\nContinuar\nMarcar como finalizada\nEliminar"
      },
      {
        "stage": "Marcar finalizada en lista",
        "state": "PASS",
        "actual": "Enfermedad por largo tratamiento · 14/09/2026 al 18/09/2026\nÚltimo paso: Dictamen médico — SIE · Hace instantes\n\tEES N°150 \"Carlos A. Zamudio\"\tFinalizada\nGuardado en este dispositivo\t\nRevisar\nReabrir\nEliminar"
      },
      {
        "stage": "Reabrir tras recarga: edición OL-01 conservada",
        "state": "PASS",
        "actual": {
          "expected": "AUDITORIA T025 NO PRESENTAR",
          "obtained": "Enfermedad de largo tratamiento. AUDITORIA T025 NO PRESENTAR"
        }
      },
      {
        "stage": "Recuperación de gestión y perfil intacto",
        "state": "PASS",
        "actual": {
          "id": "9afd0dd2-e6c4-4ec4-be68-90d7058f5cde",
          "sameProfile": true
        }
      }
    ],
    "managementId": "9afd0dd2-e6c4-4ec4-be68-90d7058f5cde",
    "steps": [
      {
        "id": "dl01",
        "kind": "form",
        "formId": "dl01"
      },
      {
        "id": "ol01",
        "kind": "form",
        "formId": "ol01"
      },
      {
        "id": "dj01",
        "kind": "form",
        "formId": "dj01"
      },
      {
        "id": "note",
        "kind": "external-doc",
        "formId": null
      },
      {
        "id": "certificate",
        "kind": "external-doc",
        "formId": null
      },
      {
        "id": "dictamen",
        "kind": "external-step",
        "formId": null
      }
    ],
    "marker": "AUDITORIA T025 NO PRESENTAR"
  },
  {
    "id": "T026",
    "profile": "P04",
    "reason": "Enfermedad o lesión común",
    "variant": "first",
    "state": "PASS",
    "stages": [
      {
        "stage": "Asistente completo y gestión creada",
        "state": "PASS",
        "actual": {
          "id": "illness:1:2026-09-14:2026-09-18",
          "steps": [
            "dl01",
            "ol01",
            "dj01",
            "certificado",
            "dictamen-sie"
          ],
          "school": "EES N° 83 \"Ernesto Guevara de la Serna\""
        }
      },
      {
        "stage": "Abrir paso dl01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dl01",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso ol01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Edición de gestión en OL-01",
        "state": "PASS",
        "actual": {
          "marker": "AUDITORIA T026 NO PRESENTAR"
        }
      },
      {
        "stage": "Preparado/confirmado ol01",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso dj01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dj01",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso certificado",
        "state": "PASS",
        "actual": {
          "visible": true,
          "reference": "\n        \n          \n            Certificado médico · Imagen de referencia\n            Modelo genérico ilustrativo de referencia visual. Verificá siempre los requisitos reales con tu institución.\n          \n          ×\n        \n        \n        \n    ",
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado certificado",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": true
        }
      },
      {
        "stage": "Abrir paso dictamen-sie",
        "state": "PASS",
        "actual": {
          "visible": true,
          "reference": "\n        \n          \n            Dictamen realizado por SIE · Ejemplo anonimizado\n            Ejemplo ilustrativo anonimizado. No corresponde al dictamen de esta gestión.\n          \n          ×\n        \n        \n        \n          Cerrar\n        ",
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dictamen-sie",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dl01",
        "state": "PASS",
        "actual": {
          "file": "DL-01_EES-N-83-Ernesto-Guevara-de-la-Serna.pdf",
          "bytes": 164708,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: ol01",
        "state": "PASS",
        "actual": {
          "file": "OL-01_solicitud-de-licencia.pdf",
          "bytes": 634880,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dj01",
        "state": "PASS",
        "actual": {
          "file": "DJ-01_cargos-y-horarios.pdf",
          "bytes": 681280,
          "pages": 2,
          "identity": true
        }
      },
      {
        "stage": "Guardar y Volver: gestión listada",
        "state": "PASS",
        "actual": "Enfermedad o lesión común · 14/09/2026 al 18/09/2026\nÚltimo paso: DJ-01 · Hace instantes\n\tEES N° 83 \"Ernesto Guevara de la Serna\"\tDocumentación preparada\nGuardado en este dispositivo\t\nContinuar\nMarcar como finalizada\nEliminar"
      },
      {
        "stage": "Marcar finalizada en lista",
        "state": "PASS",
        "actual": "Enfermedad o lesión común · 14/09/2026 al 18/09/2026\nÚltimo paso: DJ-01 · Hace instantes\n\tEES N° 83 \"Ernesto Guevara de la Serna\"\tFinalizada\nGuardado en este dispositivo\t\nRevisar\nReabrir\nEliminar"
      },
      {
        "stage": "Reabrir tras recarga: edición OL-01 conservada",
        "state": "PASS",
        "actual": {
          "expected": "AUDITORIA T026 NO PRESENTAR",
          "obtained": "Enfermedad o lesión común. AUDITORIA T026 NO PRESENTAR"
        }
      },
      {
        "stage": "Recuperación de gestión y perfil intacto",
        "state": "PASS",
        "actual": {
          "id": "illness:1:2026-09-14:2026-09-18",
          "steps": [
            {
              "id": "dl01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "ol01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "dj01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "certificado",
              "done": true,
              "state": "Confirmado por el docente"
            },
            {
              "id": "dictamen-sie",
              "done": true,
              "state": "Confirmado por el docente"
            }
          ],
          "sameProfile": true
        }
      }
    ],
    "managementId": "illness:1:2026-09-14:2026-09-18",
    "steps": [
      {
        "id": "dl01",
        "kind": "form",
        "formId": "dl01"
      },
      {
        "id": "ol01",
        "kind": "form",
        "formId": "ol01"
      },
      {
        "id": "dj01",
        "kind": "form",
        "formId": "dj01"
      },
      {
        "id": "certificado",
        "kind": "external-doc"
      },
      {
        "id": "dictamen-sie",
        "kind": "external-step"
      }
    ],
    "marker": "AUDITORIA T026 NO PRESENTAR"
  },
  {
    "id": "T027",
    "profile": "P04",
    "reason": "Inasistencias (justificada)",
    "variant": "first",
    "state": "PASS",
    "stages": [
      {
        "stage": "Asistente completo y gestión creada",
        "state": "PASS",
        "actual": {
          "id": "tra01:Inasistencias (justificada):1:2026-09-14",
          "steps": [
            "dl01"
          ]
        }
      },
      {
        "stage": "Abrir paso dl01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dl01",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dl01",
        "state": "PASS",
        "actual": {
          "file": "DL-01_EES-N-83-Ernesto-Guevara-de-la-Serna.pdf",
          "bytes": 164725,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Guardar y Volver: gestión listada",
        "state": "PASS",
        "actual": "Inasistencias (justificada) · 14/09/2026\nÚltimo paso: DL-01 · Hace instantes\n\tEES N° 83 \"Ernesto Guevara de la Serna\"\tDocumentación preparada\nGuardado en este dispositivo\t\nContinuar\nMarcar como finalizada\nEliminar"
      },
      {
        "stage": "Marcar finalizada en lista",
        "state": "PASS",
        "actual": "Inasistencias (justificada) · 14/09/2026\nÚltimo paso: DL-01 · Hace instantes\n\tEES N° 83 \"Ernesto Guevara de la Serna\"\tFinalizada\nGuardado en este dispositivo\t\nRevisar\nReabrir\nEliminar"
      },
      {
        "stage": "Recuperación de gestión y perfil intacto",
        "state": "PASS",
        "actual": {
          "id": "tra01:Inasistencias (justificada):1:2026-09-14",
          "steps": [
            {
              "id": "dl01",
              "done": true,
              "state": "Preparado"
            }
          ],
          "sameProfile": true
        }
      }
    ],
    "managementId": "tra01:Inasistencias (justificada):1:2026-09-14",
    "steps": [
      {
        "id": "dl01",
        "kind": "form",
        "formId": "dl01",
        "code": "DL-01",
        "label": "DL-01 · Disposición de Licencia",
        "source": "Ley 647-E · Inasistencia justificada (no constituye licencia) · Relevamiento ADC",
        "note": "Formulario oficial con tus cargos y la fecha elegida, precargado desde tu Perfil Docente",
        "state": "En preparación",
        "done": false
      }
    ]
  },
  {
    "id": "T028",
    "profile": "P04",
    "reason": "Exámenes",
    "variant": "first",
    "state": "PASS",
    "stages": [
      {
        "stage": "Asistente completo y gestión creada",
        "state": "PASS",
        "actual": {
          "id": "tra01:Exámenes:1:first",
          "steps": [
            "nota-examen",
            "dl01",
            "ol01",
            "dj02",
            "constancia-examen"
          ],
          "school": "EES N° 83 \"Ernesto Guevara de la Serna\""
        }
      },
      {
        "stage": "Abrir paso nota-examen",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Campos iniciales de nota",
        "state": "PASS",
        "actual": []
      },
      {
        "stage": "Preparado/confirmado nota-examen",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso dl01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dl01",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso ol01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Edición de gestión en OL-01",
        "state": "PASS",
        "actual": {
          "marker": "AUDITORIA T028 NO PRESENTAR"
        }
      },
      {
        "stage": "Preparado/confirmado ol01",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso dj02",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dj02",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso constancia-examen",
        "state": "PASS",
        "actual": {
          "visible": true,
          "reference": "\n        \n          \n            Constancia de examen firmada · Documentación externa\n            Documento emitido por la institución educativa o tribunal examinador. ADC no lo genera ni valida su presentación.\n          \n          ×\n        \n      ",
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado constancia-examen",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: nota-examen",
        "state": "PASS",
        "actual": {
          "file": "Nota-solicitud-licencia-examenes.pdf",
          "bytes": 113046,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dl01",
        "state": "PASS",
        "actual": {
          "file": "DL-01_EES-N-83-Ernesto-Guevara-de-la-Serna.pdf",
          "bytes": 164698,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: ol01",
        "state": "PASS",
        "actual": {
          "file": "OL-01_solicitud-de-licencia.pdf",
          "bytes": 634862,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dj02",
        "state": "PASS",
        "actual": {
          "file": "DJ-02_declaracion-jurada-licencias.pdf",
          "bytes": 80322,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Guardar y Volver: gestión listada",
        "state": "PASS",
        "actual": "Exámenes · 14/09/2026 al 18/09/2026\nÚltimo paso: DJ-02 · Hace instantes\n\tEES N° 83 \"Ernesto Guevara de la Serna\"\tDocumentación preparada\nGuardado en este dispositivo\t\nContinuar\nMarcar como finalizada\nEliminar"
      },
      {
        "stage": "Marcar finalizada en lista",
        "state": "PASS",
        "actual": "Exámenes · 14/09/2026 al 18/09/2026\nÚltimo paso: DJ-02 · Hace instantes\n\tEES N° 83 \"Ernesto Guevara de la Serna\"\tFinalizada\nGuardado en este dispositivo\t\nRevisar\nReabrir\nEliminar"
      },
      {
        "stage": "Reabrir tras recarga: edición OL-01 conservada",
        "state": "PASS",
        "actual": {
          "expected": "AUDITORIA T028 NO PRESENTAR",
          "obtained": "Exámenes. AUDITORIA T028 NO PRESENTAR"
        }
      },
      {
        "stage": "Recuperación de gestión y perfil intacto",
        "state": "PASS",
        "actual": {
          "id": "tra01:Exámenes:1:first",
          "steps": [
            {
              "id": "nota-examen",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "dl01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "ol01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "dj02",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "constancia-examen",
              "done": true,
              "state": "Confirmado por el docente"
            }
          ],
          "sameProfile": true
        }
      }
    ],
    "managementId": "tra01:Exámenes:1:first",
    "steps": [
      {
        "id": "nota-examen",
        "kind": "form",
        "formId": "nota-examen"
      },
      {
        "id": "dl01",
        "kind": "form",
        "formId": "dl01"
      },
      {
        "id": "ol01",
        "kind": "form",
        "formId": "ol01"
      },
      {
        "id": "dj02",
        "kind": "form",
        "formId": "dj02"
      },
      {
        "id": "constancia-examen",
        "kind": "external-doc"
      }
    ],
    "marker": "AUDITORIA T028 NO PRESENTAR"
  },
  {
    "id": "T029",
    "profile": "P04",
    "reason": "Duelo",
    "variant": "first",
    "state": "PASS",
    "stages": [
      {
        "stage": "Asistente completo y gestión creada",
        "state": "PASS",
        "actual": {
          "id": "tra01:Duelo:1:first",
          "steps": [
            "nota-duelo",
            "dl01",
            "dj02",
            "certificado-defuncion"
          ],
          "school": "EES N° 83 \"Ernesto Guevara de la Serna\""
        }
      },
      {
        "stage": "Abrir paso nota-duelo",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Campos iniciales de nota",
        "state": "PASS",
        "actual": []
      },
      {
        "stage": "Preparado/confirmado nota-duelo",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso dl01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dl01",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso dj02",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dj02",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso certificado-defuncion",
        "state": "PASS",
        "actual": {
          "visible": true,
          "reference": "\n        \n          \n            Copia de \"Certificado de Difunción\" · Documentación externa\n            Documento emitido por Registro Civil o autoridad competente. ADC no almacena copias de actas personales.\n          \n          ×\n        \n        ",
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado certificado-defuncion",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: nota-duelo",
        "state": "PASS",
        "actual": {
          "file": "Nota-solicitud-licencia-duelo.pdf",
          "bytes": 3730,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dl01",
        "state": "PASS",
        "actual": {
          "file": "DL-01_EES-N-83-Ernesto-Guevara-de-la-Serna.pdf",
          "bytes": 164689,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dj02",
        "state": "PASS",
        "actual": {
          "file": "DJ-02_declaracion-jurada-licencias.pdf",
          "bytes": 80322,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Guardar y Volver: gestión listada",
        "state": "PASS",
        "actual": "Duelo · 14/09/2026 al 15/09/2026\nÚltimo paso: DJ-02 · Hace instantes\n\tEES N° 83 \"Ernesto Guevara de la Serna\"\tDocumentación preparada\nGuardado en este dispositivo\t\nContinuar\nMarcar como finalizada\nEliminar"
      },
      {
        "stage": "Marcar finalizada en lista",
        "state": "PASS",
        "actual": "Duelo · 14/09/2026 al 15/09/2026\nÚltimo paso: DJ-02 · Hace instantes\n\tEES N° 83 \"Ernesto Guevara de la Serna\"\tFinalizada\nGuardado en este dispositivo\t\nRevisar\nReabrir\nEliminar"
      },
      {
        "stage": "Recuperación de gestión y perfil intacto",
        "state": "PASS",
        "actual": {
          "id": "tra01:Duelo:1:first",
          "steps": [
            {
              "id": "nota-duelo",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "dl01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "dj02",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "certificado-defuncion",
              "done": true,
              "state": "Confirmado por el docente"
            }
          ],
          "sameProfile": true
        }
      }
    ],
    "managementId": "tra01:Duelo:1:first",
    "steps": [
      {
        "id": "nota-duelo",
        "kind": "form",
        "formId": "nota-duelo"
      },
      {
        "id": "dl01",
        "kind": "form",
        "formId": "dl01"
      },
      {
        "id": "dj02",
        "kind": "form",
        "formId": "dj02"
      },
      {
        "id": "certificado-defuncion",
        "kind": "external-doc"
      }
    ]
  },
  {
    "id": "T030",
    "profile": "P04",
    "reason": "Enfermedad de un miembro del grupo familiar",
    "variant": "first",
    "state": "PASS",
    "stages": [
      {
        "stage": "Asistente completo y gestión creada",
        "state": "PASS",
        "actual": {
          "id": "tra01:Enfermedad de un miembro del grupo familiar:1:first",
          "steps": [
            "ol01",
            "certificado-familiar",
            "vinculo-familiar",
            "gestion-sie"
          ],
          "school": "EES N° 83 \"Ernesto Guevara de la Serna\""
        }
      },
      {
        "stage": "Abrir paso ol01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": [
            "Completá Desde.",
            "Completá Hasta inclusive.",
            "Completá Apellido del pariente.",
            "Completá Nombres del pariente.",
            "Completá DNI del pariente.",
            "Completá Sexo del pariente: Masculino.",
            "Completá Domicilio del pariente.",
            "Completá Parentesco.",
            "Completá la fecha de presentación; podés usar el calendario."
          ]
        }
      },
      {
        "stage": "Edición de gestión en OL-01",
        "state": "PASS",
        "actual": {
          "marker": "AUDITORIA T030 NO PRESENTAR",
          "familyData": "Datos sintéticos adicionales sólo del formulario"
        }
      },
      {
        "stage": "Preparado/confirmado ol01",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso certificado-familiar",
        "state": "PASS",
        "actual": {
          "visible": true,
          "reference": "\n        \n          \n            Certificado médico del familiar · Imagen de referencia\n            Modelo genérico ilustrativo de referencia visual. Verificá siempre los requisitos reales con tu institución.\n          \n          ×\n        \n        \n",
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado certificado-familiar",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": true
        }
      },
      {
        "stage": "Abrir paso vinculo-familiar",
        "state": "PASS",
        "actual": {
          "visible": true,
          "reference": "\n        \n          \n            Acreditación de vínculo familiar · Documentación externa\n            Documentación externa declarada por el docente; no se adjunta ni almacena en ADC.\n          \n          ×\n        \n        Verificá con tu establecim",
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado vinculo-familiar",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": true
        }
      },
      {
        "stage": "Abrir paso gestion-sie",
        "state": "PASS",
        "actual": {
          "visible": true,
          "reference": "\n        \n          \n            Dictamen realizado por SIE · Ejemplo anonimizado\n            Ejemplo ilustrativo anonimizado. No corresponde al dictamen de esta gestión.\n          \n          ×\n        \n        \n        \n          Cerrar\n        ",
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado gestion-sie",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: ol01",
        "state": "PASS",
        "actual": {
          "file": "OL-01_solicitud-de-licencia.pdf",
          "bytes": 634909,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Guardar y Volver: gestión listada",
        "state": "PASS",
        "actual": "Enfermedad de un miembro del grupo familiar\nÚltimo paso: OL-01 · Hace instantes\n\tEES N° 83 \"Ernesto Guevara de la Serna\"\tDocumentación preparada\nGuardado en este dispositivo\t\nContinuar\nMarcar como finalizada\nEliminar"
      },
      {
        "stage": "Marcar finalizada en lista",
        "state": "PASS",
        "actual": "Enfermedad de un miembro del grupo familiar\nÚltimo paso: OL-01 · Hace instantes\n\tEES N° 83 \"Ernesto Guevara de la Serna\"\tFinalizada\nGuardado en este dispositivo\t\nRevisar\nReabrir\nEliminar"
      },
      {
        "stage": "Reabrir tras recarga: edición OL-01 conservada",
        "state": "PASS",
        "actual": {
          "expected": "AUDITORIA T030 NO PRESENTAR",
          "obtained": "Enfermedad de un miembro del grupo familiar. AUDITORIA T030 NO PRESENTAR"
        }
      },
      {
        "stage": "Recuperación de gestión y perfil intacto",
        "state": "PASS",
        "actual": {
          "id": "tra01:Enfermedad de un miembro del grupo familiar:1:first",
          "steps": [
            {
              "id": "ol01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "certificado-familiar",
              "done": true,
              "state": "Confirmado por el docente"
            },
            {
              "id": "vinculo-familiar",
              "done": true,
              "state": "Confirmado por el docente"
            },
            {
              "id": "gestion-sie",
              "done": true,
              "state": "Confirmado por el docente"
            }
          ],
          "sameProfile": true
        }
      }
    ],
    "managementId": "tra01:Enfermedad de un miembro del grupo familiar:1:first",
    "steps": [
      {
        "id": "ol01",
        "kind": "form",
        "formId": "ol01"
      },
      {
        "id": "certificado-familiar",
        "kind": "external-doc"
      },
      {
        "id": "vinculo-familiar",
        "kind": "external-doc"
      },
      {
        "id": "gestion-sie",
        "kind": "external-step"
      }
    ],
    "marker": "AUDITORIA T030 NO PRESENTAR"
  },
  {
    "id": "T031",
    "profile": "P04",
    "reason": "Prórroga de licencia por razones de salud",
    "variant": "first",
    "state": "BLOCKED",
    "stages": [
      {
        "stage": "Asistente completo y gestión creada",
        "state": "PASS",
        "actual": {
          "id": "tra01:Prórroga de licencia por razones de salud:1:first",
          "steps": [
            "nota-pedido",
            "ol01",
            "dj01",
            "dj02",
            "historia-clinica",
            "dictamen-junta"
          ],
          "school": "EES N° 83 \"Ernesto Guevara de la Serna\""
        }
      },
      {
        "stage": "Abrir paso nota-pedido",
        "state": "PASS",
        "actual": {
          "visible": true,
          "reference": "\n        \n          \n            Nota Pedido de Licencia\n            Modelo editable de ADC. Revisá el texto y el formato requerido por tu institución; firmá en papel. No ingreses diagnósticos ni información clínica.\n          \n          ×\n        \n ",
          "pending": []
        }
      },
      {
        "stage": "Editar nota de solicitud",
        "state": "PASS",
        "actual": "NOTA AUDITORIA T031 NO PRESENTAR"
      },
      {
        "stage": "Preparado/confirmado nota-pedido",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso ol01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": [
            "Encuadre pendiente de verificar: Auxiliar docente · Titular.",
            "Completá Desde.",
            "Completá Hasta inclusive.",
            "Completá Ley N.º.",
            "Completá Artículo N.º.",
            "Completá Descripción.",
            "Completá la fecha de presentación; podés usar el calendario."
          ]
        }
      },
      {
        "stage": "Edición de gestión en OL-01",
        "state": "PASS",
        "actual": {
          "marker": "AUDITORIA T031 NO PRESENTAR"
        }
      },
      {
        "stage": "Preparado/confirmado ol01",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso dj01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dj01",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso dj02",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dj02",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso historia-clinica",
        "state": "PASS",
        "actual": {
          "visible": true,
          "reference": "\n        \n          \n            Certificado médico · Imagen de referencia\n            Modelo genérico ilustrativo de referencia visual. Presentá la documentación médica únicamente por los canales oficiales.\n          \n          ×\n        \n        \n ",
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado historia-clinica",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": true
        }
      },
      {
        "stage": "Abrir paso dictamen-junta",
        "state": "PASS",
        "actual": {
          "visible": true,
          "reference": "\n        \n          \n            Dictamen realizado por SIE · Ejemplo anonimizado\n            Ejemplo ilustrativo anonimizado. No corresponde al dictamen de esta gestión.\n          \n          ×\n        \n        \n        \n          Cerrar\n        ",
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dictamen-junta",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": true
        }
      },
      {
        "stage": "Nota editada conserva identidad del perfil",
        "state": "PASS",
        "actual": {
          "dni": "95000004",
          "marker": "NOTA AUDITORIA T031 NO PRESENTAR"
        }
      },
      {
        "stage": "Descarga PDF por interfaz: nota-pedido",
        "state": "PASS",
        "actual": {
          "file": "Nota-pedido-de-licencia.pdf",
          "bytes": 1028,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: ol01",
        "state": "BLOCKED",
        "actual": {
          "blocked": true,
          "message": "No se pudo descargar: Completá en OL-01: Encuadre pendiente de verificar: Auxiliar docente · Titular., Completá Ley N.º., Completá Artículo N.º."
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dj01",
        "state": "PASS",
        "actual": {
          "file": "DJ-01_cargos-y-horarios.pdf",
          "bytes": 681281,
          "pages": 2,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dj02",
        "state": "PASS",
        "actual": {
          "file": "DJ-02_declaracion-jurada-licencias.pdf",
          "bytes": 80322,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Guardar y Volver: gestión listada",
        "state": "PASS",
        "actual": "Prórroga de licencia por razones de salud\nÚltimo paso: Nota Pedido de Licencia · Hace instantes\n\tEES N° 83 \"Ernesto Guevara de la Serna\"\tEn curso · 5 de 6 pasos\nGuardado en este dispositivo\t\nContinuar\nMarcar como finalizada\nEliminar"
      },
      {
        "stage": "Marcar finalizada en lista",
        "state": "PASS",
        "actual": "Prórroga de licencia por razones de salud\nÚltimo paso: Nota Pedido de Licencia · Hace instantes\n\tEES N° 83 \"Ernesto Guevara de la Serna\"\tFinalizada\nGuardado en este dispositivo\t\nRevisar\nReabrir\nEliminar"
      },
      {
        "stage": "Nota propia conservada tras recargar",
        "state": "PASS",
        "actual": {
          "expected": "NOTA AUDITORIA T031 NO PRESENTAR",
          "value": "Medina, Ricardo · DNI 95000004\nNOTA AUDITORIA T031 NO PRESENTAR\nSolicitud ficticia de auditoría, no presentar."
        }
      },
      {
        "stage": "Reabrir tras recarga: edición OL-01 conservada",
        "state": "PASS",
        "actual": {
          "expected": "AUDITORIA T031 NO PRESENTAR",
          "obtained": "Prórroga de licencia por razones de salud. AUDITORIA T031 NO PRESENTAR"
        }
      },
      {
        "stage": "Recuperación de gestión y perfil intacto",
        "state": "PASS",
        "actual": {
          "id": "tra01:Prórroga de licencia por razones de salud:1:first",
          "steps": [
            {
              "id": "nota-pedido",
              "done": false,
              "state": "Descarga iniciada"
            },
            {
              "id": "ol01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "dj01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "dj02",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "historia-clinica",
              "done": true,
              "state": "Confirmado por el docente"
            },
            {
              "id": "dictamen-junta",
              "done": true,
              "state": "Confirmado por el docente"
            }
          ],
          "sameProfile": true
        }
      }
    ],
    "managementId": "tra01:Prórroga de licencia por razones de salud:1:first",
    "steps": [
      {
        "id": "nota-pedido",
        "kind": "form",
        "formId": "nota-pedido"
      },
      {
        "id": "ol01",
        "kind": "form",
        "formId": "ol01"
      },
      {
        "id": "dj01",
        "kind": "form",
        "formId": "dj01"
      },
      {
        "id": "dj02",
        "kind": "form",
        "formId": "dj02"
      },
      {
        "id": "historia-clinica",
        "kind": "external-doc"
      },
      {
        "id": "dictamen-junta",
        "kind": "external-step"
      }
    ],
    "noteMarker": "NOTA AUDITORIA T031 NO PRESENTAR",
    "marker": "AUDITORIA T031 NO PRESENTAR"
  },
  {
    "id": "T032",
    "profile": "P04",
    "reason": "Enfermedad de largo tratamiento",
    "variant": "first",
    "state": "PASS",
    "stages": [
      {
        "stage": "Asistente completo y gestión creada",
        "state": "PASS",
        "actual": {
          "id": "3d1692ac-33d0-4bde-bd3c-08821f4c3675",
          "steps": [
            "dl01",
            "ol01",
            "dj01",
            "note",
            "certificate",
            "dictamen"
          ],
          "school": "EES N° 83 \"Ernesto Guevara de la Serna\""
        }
      },
      {
        "stage": "Abrir paso dl01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dl01",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso ol01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado ol01",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso dj01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dj01",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso note",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado note",
        "state": "PASS",
        "actual": {
          "externalSimulated": true
        }
      },
      {
        "stage": "Abrir paso certificate",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado certificate",
        "state": "PASS",
        "actual": {
          "externalSimulated": true
        }
      },
      {
        "stage": "Abrir paso dictamen",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dictamen",
        "state": "PASS",
        "actual": {
          "externalSimulated": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dl01:1",
        "state": "PASS",
        "actual": {
          "file": "DL-01_EES-N-83-Ernesto-Guevara-de-la-Serna.pdf",
          "bytes": 164709,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: ol01",
        "state": "PASS",
        "actual": {
          "file": "OL-01_solicitud-de-licencia.pdf",
          "bytes": 634779,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dj01",
        "state": "PASS",
        "actual": {
          "file": "DJ-01_cargos-y-horarios.pdf",
          "bytes": 681280,
          "pages": 2,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: note",
        "state": "PASS",
        "actual": {
          "file": "Nota-solicitud-de-licencia.pdf",
          "bytes": 124398,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Guardar y Volver: gestión listada",
        "state": "PASS",
        "actual": "Enfermedad por largo tratamiento · 14/09/2026 al 18/09/2026\nÚltimo paso: Dictamen médico — SIE · Hace instantes\n\tEES N° 83 \"Ernesto Guevara de la Serna\"\tDocumentación preparada\nGuardado en este dispositivo\t\nContinuar\nMarcar como finalizada\nEliminar"
      },
      {
        "stage": "Marcar finalizada en lista",
        "state": "PASS",
        "actual": "Enfermedad por largo tratamiento · 14/09/2026 al 18/09/2026\nÚltimo paso: Dictamen médico — SIE · Hace instantes\n\tEES N° 83 \"Ernesto Guevara de la Serna\"\tFinalizada\nGuardado en este dispositivo\t\nRevisar\nReabrir\nEliminar"
      },
      {
        "stage": "Reabrir tras recarga: edición OL-01 conservada",
        "state": "PASS",
        "actual": {
          "expected": "AUDITORIA T032 NO PRESENTAR",
          "obtained": "Enfermedad de largo tratamiento. AUDITORIA T032 NO PRESENTAR"
        }
      },
      {
        "stage": "Recuperación de gestión y perfil intacto",
        "state": "PASS",
        "actual": {
          "id": "3d1692ac-33d0-4bde-bd3c-08821f4c3675",
          "sameProfile": true
        }
      }
    ],
    "managementId": "3d1692ac-33d0-4bde-bd3c-08821f4c3675",
    "steps": [
      {
        "id": "dl01",
        "kind": "form",
        "formId": "dl01"
      },
      {
        "id": "ol01",
        "kind": "form",
        "formId": "ol01"
      },
      {
        "id": "dj01",
        "kind": "form",
        "formId": "dj01"
      },
      {
        "id": "note",
        "kind": "external-doc",
        "formId": null
      },
      {
        "id": "certificate",
        "kind": "external-doc",
        "formId": null
      },
      {
        "id": "dictamen",
        "kind": "external-step",
        "formId": null
      }
    ],
    "marker": "AUDITORIA T032 NO PRESENTAR"
  },
  {
    "id": "T033",
    "profile": "P05",
    "reason": "Enfermedad o lesión común",
    "variant": "first",
    "state": "PASS",
    "stages": [
      {
        "stage": "Asistente completo y gestión creada",
        "state": "PASS",
        "actual": {
          "id": "illness:1:2026-09-14:2026-09-18",
          "steps": [
            "dl01",
            "ol01",
            "dj01",
            "certificado",
            "dictamen-sie"
          ],
          "school": "IES \"San Fernando Rey\""
        }
      },
      {
        "stage": "Abrir paso dl01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dl01",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso ol01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Edición de gestión en OL-01",
        "state": "PASS",
        "actual": {
          "marker": "AUDITORIA T033 NO PRESENTAR"
        }
      },
      {
        "stage": "Preparado/confirmado ol01",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso dj01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dj01",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso certificado",
        "state": "PASS",
        "actual": {
          "visible": true,
          "reference": "\n        \n          \n            Certificado médico · Imagen de referencia\n            Modelo genérico ilustrativo de referencia visual. Verificá siempre los requisitos reales con tu institución.\n          \n          ×\n        \n        \n        \n    ",
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado certificado",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": true
        }
      },
      {
        "stage": "Abrir paso dictamen-sie",
        "state": "PASS",
        "actual": {
          "visible": true,
          "reference": "\n        \n          \n            Dictamen realizado por SIE · Ejemplo anonimizado\n            Ejemplo ilustrativo anonimizado. No corresponde al dictamen de esta gestión.\n          \n          ×\n        \n        \n        \n          Cerrar\n        ",
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dictamen-sie",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dl01",
        "state": "PASS",
        "actual": {
          "file": "DL-01_IES-San-Fernando-Rey.pdf",
          "bytes": 164709,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: ol01",
        "state": "PASS",
        "actual": {
          "file": "OL-01_solicitud-de-licencia.pdf",
          "bytes": 634741,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dj01",
        "state": "PASS",
        "actual": {
          "file": "DJ-01_cargos-y-horarios.pdf",
          "bytes": 682531,
          "pages": 2,
          "identity": true
        }
      },
      {
        "stage": "Guardar y Volver: gestión listada",
        "state": "PASS",
        "actual": "Enfermedad o lesión común · 14/09/2026 al 18/09/2026\nÚltimo paso: DJ-01 · Hace instantes\n\tIES \"San Fernando Rey\"\tDocumentación preparada\nGuardado en este dispositivo\t\nContinuar\nMarcar como finalizada\nEliminar"
      },
      {
        "stage": "Marcar finalizada en lista",
        "state": "PASS",
        "actual": "Enfermedad o lesión común · 14/09/2026 al 18/09/2026\nÚltimo paso: DJ-01 · Hace instantes\n\tIES \"San Fernando Rey\"\tFinalizada\nGuardado en este dispositivo\t\nRevisar\nReabrir\nEliminar"
      },
      {
        "stage": "Reabrir tras recarga: edición OL-01 conservada",
        "state": "PASS",
        "actual": {
          "expected": "AUDITORIA T033 NO PRESENTAR",
          "obtained": "Enfermedad o lesión común. AUDITORIA T033 NO PRESENTAR"
        }
      },
      {
        "stage": "Recuperación de gestión y perfil intacto",
        "state": "PASS",
        "actual": {
          "id": "illness:1:2026-09-14:2026-09-18",
          "steps": [
            {
              "id": "dl01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "ol01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "dj01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "certificado",
              "done": true,
              "state": "Confirmado por el docente"
            },
            {
              "id": "dictamen-sie",
              "done": true,
              "state": "Confirmado por el docente"
            }
          ],
          "sameProfile": true
        }
      }
    ],
    "managementId": "illness:1:2026-09-14:2026-09-18",
    "steps": [
      {
        "id": "dl01",
        "kind": "form",
        "formId": "dl01"
      },
      {
        "id": "ol01",
        "kind": "form",
        "formId": "ol01"
      },
      {
        "id": "dj01",
        "kind": "form",
        "formId": "dj01"
      },
      {
        "id": "certificado",
        "kind": "external-doc"
      },
      {
        "id": "dictamen-sie",
        "kind": "external-step"
      }
    ],
    "marker": "AUDITORIA T033 NO PRESENTAR"
  },
  {
    "id": "T034",
    "profile": "P05",
    "reason": "Inasistencias (justificada)",
    "variant": "first",
    "state": "PASS",
    "stages": [
      {
        "stage": "Asistente completo y gestión creada",
        "state": "PASS",
        "actual": {
          "id": "tra01:Inasistencias (justificada):1:2026-09-14",
          "steps": [
            "dl01"
          ]
        }
      },
      {
        "stage": "Abrir paso dl01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dl01",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dl01",
        "state": "PASS",
        "actual": {
          "file": "DL-01_IES-San-Fernando-Rey.pdf",
          "bytes": 164719,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Guardar y Volver: gestión listada",
        "state": "PASS",
        "actual": "Inasistencias (justificada) · 14/09/2026\nÚltimo paso: DL-01 · Hace instantes\n\tIES \"San Fernando Rey\"\tDocumentación preparada\nGuardado en este dispositivo\t\nContinuar\nMarcar como finalizada\nEliminar"
      },
      {
        "stage": "Marcar finalizada en lista",
        "state": "PASS",
        "actual": "Inasistencias (justificada) · 14/09/2026\nÚltimo paso: DL-01 · Hace instantes\n\tIES \"San Fernando Rey\"\tFinalizada\nGuardado en este dispositivo\t\nRevisar\nReabrir\nEliminar"
      },
      {
        "stage": "Recuperación de gestión y perfil intacto",
        "state": "PASS",
        "actual": {
          "id": "tra01:Inasistencias (justificada):1:2026-09-14",
          "steps": [
            {
              "id": "dl01",
              "done": true,
              "state": "Preparado"
            }
          ],
          "sameProfile": true
        }
      }
    ],
    "managementId": "tra01:Inasistencias (justificada):1:2026-09-14",
    "steps": [
      {
        "id": "dl01",
        "kind": "form",
        "formId": "dl01",
        "code": "DL-01",
        "label": "DL-01 · Disposición de Licencia",
        "source": "Ley 647-E · Inasistencia justificada (no constituye licencia) · Relevamiento ADC",
        "note": "Formulario oficial con tus cargos y la fecha elegida, precargado desde tu Perfil Docente",
        "state": "En preparación",
        "done": false
      }
    ]
  },
  {
    "id": "T035",
    "profile": "P05",
    "reason": "Exámenes",
    "variant": "first",
    "state": "PASS",
    "stages": [
      {
        "stage": "Asistente completo y gestión creada",
        "state": "PASS",
        "actual": {
          "id": "tra01:Exámenes:1:first",
          "steps": [
            "nota-examen",
            "dl01",
            "ol01",
            "dj02",
            "constancia-examen"
          ],
          "school": "IES \"San Fernando Rey\""
        }
      },
      {
        "stage": "Abrir paso nota-examen",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Campos iniciales de nota",
        "state": "PASS",
        "actual": []
      },
      {
        "stage": "Preparado/confirmado nota-examen",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso dl01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dl01",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso ol01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Edición de gestión en OL-01",
        "state": "PASS",
        "actual": {
          "marker": "AUDITORIA T035 NO PRESENTAR"
        }
      },
      {
        "stage": "Preparado/confirmado ol01",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso dj02",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dj02",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso constancia-examen",
        "state": "PASS",
        "actual": {
          "visible": true,
          "reference": "\n        \n          \n            Constancia de examen firmada · Documentación externa\n            Documento emitido por la institución educativa o tribunal examinador. ADC no lo genera ni valida su presentación.\n          \n          ×\n        \n      ",
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado constancia-examen",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: nota-examen",
        "state": "PASS",
        "actual": {
          "file": "Nota-solicitud-licencia-examenes.pdf",
          "bytes": 113043,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dl01",
        "state": "PASS",
        "actual": {
          "file": "DL-01_IES-San-Fernando-Rey.pdf",
          "bytes": 164696,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: ol01",
        "state": "PASS",
        "actual": {
          "file": "OL-01_solicitud-de-licencia.pdf",
          "bytes": 634726,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dj02",
        "state": "PASS",
        "actual": {
          "file": "DJ-02_declaracion-jurada-licencias.pdf",
          "bytes": 80322,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Guardar y Volver: gestión listada",
        "state": "PASS",
        "actual": "Exámenes · 14/09/2026 al 18/09/2026\nÚltimo paso: DJ-02 · Hace instantes\n\tIES \"San Fernando Rey\"\tDocumentación preparada\nGuardado en este dispositivo\t\nContinuar\nMarcar como finalizada\nEliminar"
      },
      {
        "stage": "Marcar finalizada en lista",
        "state": "PASS",
        "actual": "Exámenes · 14/09/2026 al 18/09/2026\nÚltimo paso: DJ-02 · Hace instantes\n\tIES \"San Fernando Rey\"\tFinalizada\nGuardado en este dispositivo\t\nRevisar\nReabrir\nEliminar"
      },
      {
        "stage": "Reabrir tras recarga: edición OL-01 conservada",
        "state": "PASS",
        "actual": {
          "expected": "AUDITORIA T035 NO PRESENTAR",
          "obtained": "Exámenes. AUDITORIA T035 NO PRESENTAR"
        }
      },
      {
        "stage": "Recuperación de gestión y perfil intacto",
        "state": "PASS",
        "actual": {
          "id": "tra01:Exámenes:1:first",
          "steps": [
            {
              "id": "nota-examen",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "dl01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "ol01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "dj02",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "constancia-examen",
              "done": true,
              "state": "Confirmado por el docente"
            }
          ],
          "sameProfile": true
        }
      }
    ],
    "managementId": "tra01:Exámenes:1:first",
    "steps": [
      {
        "id": "nota-examen",
        "kind": "form",
        "formId": "nota-examen"
      },
      {
        "id": "dl01",
        "kind": "form",
        "formId": "dl01"
      },
      {
        "id": "ol01",
        "kind": "form",
        "formId": "ol01"
      },
      {
        "id": "dj02",
        "kind": "form",
        "formId": "dj02"
      },
      {
        "id": "constancia-examen",
        "kind": "external-doc"
      }
    ],
    "marker": "AUDITORIA T035 NO PRESENTAR"
  },
  {
    "id": "T036",
    "profile": "P05",
    "reason": "Duelo",
    "variant": "first",
    "state": "PASS",
    "stages": [
      {
        "stage": "Asistente completo y gestión creada",
        "state": "PASS",
        "actual": {
          "id": "tra01:Duelo:1:first",
          "steps": [
            "nota-duelo",
            "dl01",
            "dj02",
            "certificado-defuncion"
          ],
          "school": "IES \"San Fernando Rey\""
        }
      },
      {
        "stage": "Abrir paso nota-duelo",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Campos iniciales de nota",
        "state": "PASS",
        "actual": []
      },
      {
        "stage": "Preparado/confirmado nota-duelo",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso dl01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dl01",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso dj02",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dj02",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso certificado-defuncion",
        "state": "PASS",
        "actual": {
          "visible": true,
          "reference": "\n        \n          \n            Copia de \"Certificado de Difunción\" · Documentación externa\n            Documento emitido por Registro Civil o autoridad competente. ADC no almacena copias de actas personales.\n          \n          ×\n        \n        ",
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado certificado-defuncion",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: nota-duelo",
        "state": "PASS",
        "actual": {
          "file": "Nota-solicitud-licencia-duelo.pdf",
          "bytes": 3669,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dl01",
        "state": "PASS",
        "actual": {
          "file": "DL-01_IES-San-Fernando-Rey.pdf",
          "bytes": 164688,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dj02",
        "state": "PASS",
        "actual": {
          "file": "DJ-02_declaracion-jurada-licencias.pdf",
          "bytes": 80322,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Guardar y Volver: gestión listada",
        "state": "PASS",
        "actual": "Duelo · 14/09/2026 al 15/09/2026\nÚltimo paso: DJ-02 · Hace instantes\n\tIES \"San Fernando Rey\"\tDocumentación preparada\nGuardado en este dispositivo\t\nContinuar\nMarcar como finalizada\nEliminar"
      },
      {
        "stage": "Marcar finalizada en lista",
        "state": "PASS",
        "actual": "Duelo · 14/09/2026 al 15/09/2026\nÚltimo paso: DJ-02 · Hace instantes\n\tIES \"San Fernando Rey\"\tFinalizada\nGuardado en este dispositivo\t\nRevisar\nReabrir\nEliminar"
      },
      {
        "stage": "Recuperación de gestión y perfil intacto",
        "state": "PASS",
        "actual": {
          "id": "tra01:Duelo:1:first",
          "steps": [
            {
              "id": "nota-duelo",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "dl01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "dj02",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "certificado-defuncion",
              "done": true,
              "state": "Confirmado por el docente"
            }
          ],
          "sameProfile": true
        }
      }
    ],
    "managementId": "tra01:Duelo:1:first",
    "steps": [
      {
        "id": "nota-duelo",
        "kind": "form",
        "formId": "nota-duelo"
      },
      {
        "id": "dl01",
        "kind": "form",
        "formId": "dl01"
      },
      {
        "id": "dj02",
        "kind": "form",
        "formId": "dj02"
      },
      {
        "id": "certificado-defuncion",
        "kind": "external-doc"
      }
    ]
  },
  {
    "id": "T037",
    "profile": "P05",
    "reason": "Enfermedad de un miembro del grupo familiar",
    "variant": "first",
    "state": "PASS",
    "stages": [
      {
        "stage": "Asistente completo y gestión creada",
        "state": "PASS",
        "actual": {
          "id": "tra01:Enfermedad de un miembro del grupo familiar:1:first",
          "steps": [
            "ol01",
            "certificado-familiar",
            "vinculo-familiar",
            "gestion-sie"
          ],
          "school": "IES \"San Fernando Rey\""
        }
      },
      {
        "stage": "Abrir paso ol01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": [
            "Completá Desde.",
            "Completá Hasta inclusive.",
            "Completá Apellido del pariente.",
            "Completá Nombres del pariente.",
            "Completá DNI del pariente.",
            "Completá Sexo del pariente: Masculino.",
            "Completá Domicilio del pariente.",
            "Completá Parentesco.",
            "Completá la fecha de presentación; podés usar el calendario."
          ]
        }
      },
      {
        "stage": "Edición de gestión en OL-01",
        "state": "PASS",
        "actual": {
          "marker": "AUDITORIA T037 NO PRESENTAR",
          "familyData": "Datos sintéticos adicionales sólo del formulario"
        }
      },
      {
        "stage": "Preparado/confirmado ol01",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso certificado-familiar",
        "state": "PASS",
        "actual": {
          "visible": true,
          "reference": "\n        \n          \n            Certificado médico del familiar · Imagen de referencia\n            Modelo genérico ilustrativo de referencia visual. Verificá siempre los requisitos reales con tu institución.\n          \n          ×\n        \n        \n",
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado certificado-familiar",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": true
        }
      },
      {
        "stage": "Abrir paso vinculo-familiar",
        "state": "PASS",
        "actual": {
          "visible": true,
          "reference": "\n        \n          \n            Acreditación de vínculo familiar · Documentación externa\n            Documentación externa declarada por el docente; no se adjunta ni almacena en ADC.\n          \n          ×\n        \n        Verificá con tu establecim",
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado vinculo-familiar",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": true
        }
      },
      {
        "stage": "Abrir paso gestion-sie",
        "state": "PASS",
        "actual": {
          "visible": true,
          "reference": "\n        \n          \n            Dictamen realizado por SIE · Ejemplo anonimizado\n            Ejemplo ilustrativo anonimizado. No corresponde al dictamen de esta gestión.\n          \n          ×\n        \n        \n        \n          Cerrar\n        ",
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado gestion-sie",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: ol01",
        "state": "PASS",
        "actual": {
          "file": "OL-01_solicitud-de-licencia.pdf",
          "bytes": 634877,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Guardar y Volver: gestión listada",
        "state": "PASS",
        "actual": "Enfermedad de un miembro del grupo familiar\nÚltimo paso: OL-01 · Hace instantes\n\tIES \"San Fernando Rey\"\tDocumentación preparada\nGuardado en este dispositivo\t\nContinuar\nMarcar como finalizada\nEliminar"
      },
      {
        "stage": "Marcar finalizada en lista",
        "state": "PASS",
        "actual": "Enfermedad de un miembro del grupo familiar\nÚltimo paso: OL-01 · Hace instantes\n\tIES \"San Fernando Rey\"\tFinalizada\nGuardado en este dispositivo\t\nRevisar\nReabrir\nEliminar"
      },
      {
        "stage": "Reabrir tras recarga: edición OL-01 conservada",
        "state": "PASS",
        "actual": {
          "expected": "AUDITORIA T037 NO PRESENTAR",
          "obtained": "Enfermedad de un miembro del grupo familiar. AUDITORIA T037 NO PRESENTAR"
        }
      },
      {
        "stage": "Recuperación de gestión y perfil intacto",
        "state": "PASS",
        "actual": {
          "id": "tra01:Enfermedad de un miembro del grupo familiar:1:first",
          "steps": [
            {
              "id": "ol01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "certificado-familiar",
              "done": true,
              "state": "Confirmado por el docente"
            },
            {
              "id": "vinculo-familiar",
              "done": true,
              "state": "Confirmado por el docente"
            },
            {
              "id": "gestion-sie",
              "done": true,
              "state": "Confirmado por el docente"
            }
          ],
          "sameProfile": true
        }
      }
    ],
    "managementId": "tra01:Enfermedad de un miembro del grupo familiar:1:first",
    "steps": [
      {
        "id": "ol01",
        "kind": "form",
        "formId": "ol01"
      },
      {
        "id": "certificado-familiar",
        "kind": "external-doc"
      },
      {
        "id": "vinculo-familiar",
        "kind": "external-doc"
      },
      {
        "id": "gestion-sie",
        "kind": "external-step"
      }
    ],
    "marker": "AUDITORIA T037 NO PRESENTAR"
  },
  {
    "id": "T038",
    "profile": "P05",
    "reason": "Prórroga de licencia por razones de salud",
    "variant": "first",
    "state": "BLOCKED",
    "stages": [
      {
        "stage": "Asistente completo y gestión creada",
        "state": "PASS",
        "actual": {
          "id": "tra01:Prórroga de licencia por razones de salud:1:first",
          "steps": [
            "nota-pedido",
            "ol01",
            "dj01",
            "dj02",
            "historia-clinica",
            "dictamen-junta"
          ],
          "school": "IES \"San Fernando Rey\""
        }
      },
      {
        "stage": "Abrir paso nota-pedido",
        "state": "PASS",
        "actual": {
          "visible": true,
          "reference": "\n        \n          \n            Nota Pedido de Licencia\n            Modelo editable de ADC. Revisá el texto y el formato requerido por tu institución; firmá en papel. No ingreses diagnósticos ni información clínica.\n          \n          ×\n        \n ",
          "pending": []
        }
      },
      {
        "stage": "Editar nota de solicitud",
        "state": "PASS",
        "actual": "NOTA AUDITORIA T038 NO PRESENTAR"
      },
      {
        "stage": "Preparado/confirmado nota-pedido",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso ol01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": [
            "Encuadre pendiente de verificar: Bedel · Titular.",
            "Completá Desde.",
            "Completá Hasta inclusive.",
            "Completá Ley N.º.",
            "Completá Artículo N.º.",
            "Completá Descripción.",
            "Completá la fecha de presentación; podés usar el calendario."
          ]
        }
      },
      {
        "stage": "Edición de gestión en OL-01",
        "state": "PASS",
        "actual": {
          "marker": "AUDITORIA T038 NO PRESENTAR"
        }
      },
      {
        "stage": "Preparado/confirmado ol01",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso dj01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dj01",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso dj02",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dj02",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso historia-clinica",
        "state": "PASS",
        "actual": {
          "visible": true,
          "reference": "\n        \n          \n            Certificado médico · Imagen de referencia\n            Modelo genérico ilustrativo de referencia visual. Presentá la documentación médica únicamente por los canales oficiales.\n          \n          ×\n        \n        \n ",
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado historia-clinica",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": true
        }
      },
      {
        "stage": "Abrir paso dictamen-junta",
        "state": "PASS",
        "actual": {
          "visible": true,
          "reference": "\n        \n          \n            Dictamen realizado por SIE · Ejemplo anonimizado\n            Ejemplo ilustrativo anonimizado. No corresponde al dictamen de esta gestión.\n          \n          ×\n        \n        \n        \n          Cerrar\n        ",
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dictamen-junta",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": true
        }
      },
      {
        "stage": "Nota editada conserva identidad del perfil",
        "state": "PASS",
        "actual": {
          "dni": "95000005",
          "marker": "NOTA AUDITORIA T038 NO PRESENTAR"
        }
      },
      {
        "stage": "Descarga PDF por interfaz: nota-pedido",
        "state": "PASS",
        "actual": {
          "file": "Nota-pedido-de-licencia.pdf",
          "bytes": 1027,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: ol01",
        "state": "BLOCKED",
        "actual": {
          "blocked": true,
          "message": "No se pudo descargar: Completá en OL-01: Encuadre pendiente de verificar: Bedel · Titular., Completá Ley N.º., Completá Artículo N.º."
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dj01",
        "state": "PASS",
        "actual": {
          "file": "DJ-01_cargos-y-horarios.pdf",
          "bytes": 682531,
          "pages": 2,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dj02",
        "state": "PASS",
        "actual": {
          "file": "DJ-02_declaracion-jurada-licencias.pdf",
          "bytes": 80322,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Guardar y Volver: gestión listada",
        "state": "PASS",
        "actual": "Prórroga de licencia por razones de salud\nÚltimo paso: Nota Pedido de Licencia · Hace instantes\n\tIES \"San Fernando Rey\"\tEn curso · 5 de 6 pasos\nGuardado en este dispositivo\t\nContinuar\nMarcar como finalizada\nEliminar"
      },
      {
        "stage": "Marcar finalizada en lista",
        "state": "PASS",
        "actual": "Prórroga de licencia por razones de salud\nÚltimo paso: Nota Pedido de Licencia · Hace instantes\n\tIES \"San Fernando Rey\"\tFinalizada\nGuardado en este dispositivo\t\nRevisar\nReabrir\nEliminar"
      },
      {
        "stage": "Nota propia conservada tras recargar",
        "state": "PASS",
        "actual": {
          "expected": "NOTA AUDITORIA T038 NO PRESENTAR",
          "value": "Duarte, Carolina · DNI 95000005\nNOTA AUDITORIA T038 NO PRESENTAR\nSolicitud ficticia de auditoría, no presentar."
        }
      },
      {
        "stage": "Reabrir tras recarga: edición OL-01 conservada",
        "state": "PASS",
        "actual": {
          "expected": "AUDITORIA T038 NO PRESENTAR",
          "obtained": "Prórroga de licencia por razones de salud. AUDITORIA T038 NO PRESENTAR"
        }
      },
      {
        "stage": "Recuperación de gestión y perfil intacto",
        "state": "PASS",
        "actual": {
          "id": "tra01:Prórroga de licencia por razones de salud:1:first",
          "steps": [
            {
              "id": "nota-pedido",
              "done": false,
              "state": "Descarga iniciada"
            },
            {
              "id": "ol01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "dj01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "dj02",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "historia-clinica",
              "done": true,
              "state": "Confirmado por el docente"
            },
            {
              "id": "dictamen-junta",
              "done": true,
              "state": "Confirmado por el docente"
            }
          ],
          "sameProfile": true
        }
      }
    ],
    "managementId": "tra01:Prórroga de licencia por razones de salud:1:first",
    "steps": [
      {
        "id": "nota-pedido",
        "kind": "form",
        "formId": "nota-pedido"
      },
      {
        "id": "ol01",
        "kind": "form",
        "formId": "ol01"
      },
      {
        "id": "dj01",
        "kind": "form",
        "formId": "dj01"
      },
      {
        "id": "dj02",
        "kind": "form",
        "formId": "dj02"
      },
      {
        "id": "historia-clinica",
        "kind": "external-doc"
      },
      {
        "id": "dictamen-junta",
        "kind": "external-step"
      }
    ],
    "noteMarker": "NOTA AUDITORIA T038 NO PRESENTAR",
    "marker": "AUDITORIA T038 NO PRESENTAR"
  },
  {
    "id": "T039",
    "profile": "P05",
    "reason": "Enfermedad de largo tratamiento",
    "variant": "first",
    "state": "PASS",
    "stages": [
      {
        "stage": "Asistente completo y gestión creada",
        "state": "PASS",
        "actual": {
          "id": "1ab60d0b-e10b-4617-9b1b-d906187172f7",
          "steps": [
            "dl01",
            "ol01",
            "dj01",
            "note",
            "certificate",
            "dictamen"
          ],
          "school": "IES \"San Fernando Rey\""
        }
      },
      {
        "stage": "Abrir paso dl01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dl01",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso ol01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado ol01",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso dj01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dj01",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso note",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado note",
        "state": "PASS",
        "actual": {
          "externalSimulated": true
        }
      },
      {
        "stage": "Abrir paso certificate",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado certificate",
        "state": "PASS",
        "actual": {
          "externalSimulated": true
        }
      },
      {
        "stage": "Abrir paso dictamen",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dictamen",
        "state": "PASS",
        "actual": {
          "externalSimulated": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dl01:1",
        "state": "PASS",
        "actual": {
          "file": "DL-01_IES-San-Fernando-Rey.pdf",
          "bytes": 164710,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: ol01",
        "state": "PASS",
        "actual": {
          "file": "OL-01_solicitud-de-licencia.pdf",
          "bytes": 634756,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dj01",
        "state": "PASS",
        "actual": {
          "file": "DJ-01_cargos-y-horarios.pdf",
          "bytes": 682531,
          "pages": 2,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: note",
        "state": "PASS",
        "actual": {
          "file": "Nota-solicitud-de-licencia.pdf",
          "bytes": 124390,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Guardar y Volver: gestión listada",
        "state": "PASS",
        "actual": "Enfermedad por largo tratamiento · 14/09/2026 al 18/09/2026\nÚltimo paso: Dictamen médico — SIE · Hace instantes\n\tIES \"San Fernando Rey\"\tDocumentación preparada\nGuardado en este dispositivo\t\nContinuar\nMarcar como finalizada\nEliminar"
      },
      {
        "stage": "Marcar finalizada en lista",
        "state": "PASS",
        "actual": "Enfermedad por largo tratamiento · 14/09/2026 al 18/09/2026\nÚltimo paso: Dictamen médico — SIE · Hace instantes\n\tIES \"San Fernando Rey\"\tFinalizada\nGuardado en este dispositivo\t\nRevisar\nReabrir\nEliminar"
      },
      {
        "stage": "Reabrir tras recarga: edición OL-01 conservada",
        "state": "PASS",
        "actual": {
          "expected": "AUDITORIA T039 NO PRESENTAR",
          "obtained": "Enfermedad de largo tratamiento. AUDITORIA T039 NO PRESENTAR"
        }
      },
      {
        "stage": "Recuperación de gestión y perfil intacto",
        "state": "PASS",
        "actual": {
          "id": "1ab60d0b-e10b-4617-9b1b-d906187172f7",
          "sameProfile": true
        }
      }
    ],
    "managementId": "1ab60d0b-e10b-4617-9b1b-d906187172f7",
    "steps": [
      {
        "id": "dl01",
        "kind": "form",
        "formId": "dl01"
      },
      {
        "id": "ol01",
        "kind": "form",
        "formId": "ol01"
      },
      {
        "id": "dj01",
        "kind": "form",
        "formId": "dj01"
      },
      {
        "id": "note",
        "kind": "external-doc",
        "formId": null
      },
      {
        "id": "certificate",
        "kind": "external-doc",
        "formId": null
      },
      {
        "id": "dictamen",
        "kind": "external-step",
        "formId": null
      }
    ],
    "marker": "AUDITORIA T039 NO PRESENTAR"
  },
  {
    "id": "T040",
    "profile": "P06",
    "reason": "Enfermedad o lesión común",
    "variant": "first",
    "state": "PASS",
    "stages": [
      {
        "stage": "Asistente completo y gestión creada",
        "state": "PASS",
        "actual": {
          "id": "illness:1:2026-09-14:2026-09-18",
          "steps": [
            "dl01",
            "ol01",
            "dj01",
            "certificado",
            "dictamen-sie"
          ],
          "school": "EES N°150 \"Carlos A. Zamudio\""
        }
      },
      {
        "stage": "Abrir paso dl01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dl01",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso ol01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Edición de gestión en OL-01",
        "state": "PASS",
        "actual": {
          "marker": "AUDITORIA T040 NO PRESENTAR"
        }
      },
      {
        "stage": "Preparado/confirmado ol01",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso dj01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dj01",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso certificado",
        "state": "PASS",
        "actual": {
          "visible": true,
          "reference": "\n        \n          \n            Certificado médico · Imagen de referencia\n            Modelo genérico ilustrativo de referencia visual. Verificá siempre los requisitos reales con tu institución.\n          \n          ×\n        \n        \n        \n    ",
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado certificado",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": true
        }
      },
      {
        "stage": "Abrir paso dictamen-sie",
        "state": "PASS",
        "actual": {
          "visible": true,
          "reference": "\n        \n          \n            Dictamen realizado por SIE · Ejemplo anonimizado\n            Ejemplo ilustrativo anonimizado. No corresponde al dictamen de esta gestión.\n          \n          ×\n        \n        \n        \n          Cerrar\n        ",
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dictamen-sie",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dl01",
        "state": "PASS",
        "actual": {
          "file": "DL-01_EES-N-150-Carlos-A-Zamudio.pdf",
          "bytes": 164699,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: ol01",
        "state": "PASS",
        "actual": {
          "file": "OL-01_solicitud-de-licencia.pdf",
          "bytes": 634861,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dj01",
        "state": "PASS",
        "actual": {
          "file": "DJ-01_cargos-y-horarios.pdf",
          "bytes": 681206,
          "pages": 2,
          "identity": true
        }
      },
      {
        "stage": "Guardar y Volver: gestión listada",
        "state": "PASS",
        "actual": "Enfermedad o lesión común · 14/09/2026 al 18/09/2026\nÚltimo paso: DJ-01 · Hace instantes\n\tEES N°150 \"Carlos A. Zamudio\"\tDocumentación preparada\nGuardado en este dispositivo\t\nContinuar\nMarcar como finalizada\nEliminar"
      },
      {
        "stage": "Marcar finalizada en lista",
        "state": "PASS",
        "actual": "Enfermedad o lesión común · 14/09/2026 al 18/09/2026\nÚltimo paso: DJ-01 · Hace instantes\n\tEES N°150 \"Carlos A. Zamudio\"\tFinalizada\nGuardado en este dispositivo\t\nRevisar\nReabrir\nEliminar"
      },
      {
        "stage": "Reabrir tras recarga: edición OL-01 conservada",
        "state": "PASS",
        "actual": {
          "expected": "AUDITORIA T040 NO PRESENTAR",
          "obtained": "Enfermedad o lesión común. AUDITORIA T040 NO PRESENTAR"
        }
      },
      {
        "stage": "Recuperación de gestión y perfil intacto",
        "state": "PASS",
        "actual": {
          "id": "illness:1:2026-09-14:2026-09-18",
          "steps": [
            {
              "id": "dl01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "ol01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "dj01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "certificado",
              "done": true,
              "state": "Confirmado por el docente"
            },
            {
              "id": "dictamen-sie",
              "done": true,
              "state": "Confirmado por el docente"
            }
          ],
          "sameProfile": true
        }
      }
    ],
    "managementId": "illness:1:2026-09-14:2026-09-18",
    "steps": [
      {
        "id": "dl01",
        "kind": "form",
        "formId": "dl01"
      },
      {
        "id": "ol01",
        "kind": "form",
        "formId": "ol01"
      },
      {
        "id": "dj01",
        "kind": "form",
        "formId": "dj01"
      },
      {
        "id": "certificado",
        "kind": "external-doc"
      },
      {
        "id": "dictamen-sie",
        "kind": "external-step"
      }
    ],
    "marker": "AUDITORIA T040 NO PRESENTAR"
  },
  {
    "id": "T041",
    "profile": "P06",
    "reason": "Inasistencias (justificada)",
    "variant": "first",
    "state": "PASS",
    "stages": [
      {
        "stage": "Asistente completo y gestión creada",
        "state": "PASS",
        "actual": {
          "id": "tra01:Inasistencias (justificada):1:2026-09-14",
          "steps": [
            "dl01"
          ]
        }
      },
      {
        "stage": "Abrir paso dl01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dl01",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dl01",
        "state": "PASS",
        "actual": {
          "file": "DL-01_EES-N-150-Carlos-A-Zamudio.pdf",
          "bytes": 164708,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Guardar y Volver: gestión listada",
        "state": "PASS",
        "actual": "Inasistencias (justificada) · 14/09/2026\nÚltimo paso: DL-01 · Hace instantes\n\tEES N°150 \"Carlos A. Zamudio\"\tDocumentación preparada\nGuardado en este dispositivo\t\nContinuar\nMarcar como finalizada\nEliminar"
      },
      {
        "stage": "Marcar finalizada en lista",
        "state": "PASS",
        "actual": "Inasistencias (justificada) · 14/09/2026\nÚltimo paso: DL-01 · Hace instantes\n\tEES N°150 \"Carlos A. Zamudio\"\tFinalizada\nGuardado en este dispositivo\t\nRevisar\nReabrir\nEliminar"
      },
      {
        "stage": "Recuperación de gestión y perfil intacto",
        "state": "PASS",
        "actual": {
          "id": "tra01:Inasistencias (justificada):1:2026-09-14",
          "steps": [
            {
              "id": "dl01",
              "done": true,
              "state": "Preparado"
            }
          ],
          "sameProfile": true
        }
      }
    ],
    "managementId": "tra01:Inasistencias (justificada):1:2026-09-14",
    "steps": [
      {
        "id": "dl01",
        "kind": "form",
        "formId": "dl01",
        "code": "DL-01",
        "label": "DL-01 · Disposición de Licencia",
        "source": "Ley 647-E · Inasistencia justificada (no constituye licencia) · Relevamiento ADC",
        "note": "Formulario oficial con tus cargos y la fecha elegida, precargado desde tu Perfil Docente",
        "state": "En preparación",
        "done": false
      }
    ]
  },
  {
    "id": "T042",
    "profile": "P06",
    "reason": "Exámenes",
    "variant": "first",
    "state": "PASS",
    "stages": [
      {
        "stage": "Asistente completo y gestión creada",
        "state": "PASS",
        "actual": {
          "id": "tra01:Exámenes:1:first",
          "steps": [
            "nota-examen",
            "dl01",
            "ol01",
            "dj02",
            "constancia-examen"
          ],
          "school": "EES N°150 \"Carlos A. Zamudio\""
        }
      },
      {
        "stage": "Abrir paso nota-examen",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Campos iniciales de nota",
        "state": "PASS",
        "actual": []
      },
      {
        "stage": "Preparado/confirmado nota-examen",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso dl01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dl01",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso ol01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Edición de gestión en OL-01",
        "state": "PASS",
        "actual": {
          "marker": "AUDITORIA T042 NO PRESENTAR"
        }
      },
      {
        "stage": "Preparado/confirmado ol01",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso dj02",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dj02",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso constancia-examen",
        "state": "PASS",
        "actual": {
          "visible": true,
          "reference": "\n        \n          \n            Constancia de examen firmada · Documentación externa\n            Documento emitido por la institución educativa o tribunal examinador. ADC no lo genera ni valida su presentación.\n          \n          ×\n        \n      ",
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado constancia-examen",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: nota-examen",
        "state": "PASS",
        "actual": {
          "file": "Nota-solicitud-licencia-examenes.pdf",
          "bytes": 113060,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dl01",
        "state": "PASS",
        "actual": {
          "file": "DL-01_EES-N-150-Carlos-A-Zamudio.pdf",
          "bytes": 164682,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: ol01",
        "state": "PASS",
        "actual": {
          "file": "OL-01_solicitud-de-licencia.pdf",
          "bytes": 634845,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dj02",
        "state": "PASS",
        "actual": {
          "file": "DJ-02_declaracion-jurada-licencias.pdf",
          "bytes": 80324,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Guardar y Volver: gestión listada",
        "state": "PASS",
        "actual": "Exámenes · 14/09/2026 al 18/09/2026\nÚltimo paso: DJ-02 · Hace instantes\n\tEES N°150 \"Carlos A. Zamudio\"\tDocumentación preparada\nGuardado en este dispositivo\t\nContinuar\nMarcar como finalizada\nEliminar"
      },
      {
        "stage": "Marcar finalizada en lista",
        "state": "PASS",
        "actual": "Exámenes · 14/09/2026 al 18/09/2026\nÚltimo paso: DJ-02 · Hace instantes\n\tEES N°150 \"Carlos A. Zamudio\"\tFinalizada\nGuardado en este dispositivo\t\nRevisar\nReabrir\nEliminar"
      },
      {
        "stage": "Reabrir tras recarga: edición OL-01 conservada",
        "state": "PASS",
        "actual": {
          "expected": "AUDITORIA T042 NO PRESENTAR",
          "obtained": "Exámenes. AUDITORIA T042 NO PRESENTAR"
        }
      },
      {
        "stage": "Recuperación de gestión y perfil intacto",
        "state": "PASS",
        "actual": {
          "id": "tra01:Exámenes:1:first",
          "steps": [
            {
              "id": "nota-examen",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "dl01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "ol01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "dj02",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "constancia-examen",
              "done": true,
              "state": "Confirmado por el docente"
            }
          ],
          "sameProfile": true
        }
      }
    ],
    "managementId": "tra01:Exámenes:1:first",
    "steps": [
      {
        "id": "nota-examen",
        "kind": "form",
        "formId": "nota-examen"
      },
      {
        "id": "dl01",
        "kind": "form",
        "formId": "dl01"
      },
      {
        "id": "ol01",
        "kind": "form",
        "formId": "ol01"
      },
      {
        "id": "dj02",
        "kind": "form",
        "formId": "dj02"
      },
      {
        "id": "constancia-examen",
        "kind": "external-doc"
      }
    ],
    "marker": "AUDITORIA T042 NO PRESENTAR"
  },
  {
    "id": "T043",
    "profile": "P06",
    "reason": "Duelo",
    "variant": "first",
    "state": "PASS",
    "stages": [
      {
        "stage": "Asistente completo y gestión creada",
        "state": "PASS",
        "actual": {
          "id": "tra01:Duelo:1:first",
          "steps": [
            "nota-duelo",
            "dl01",
            "dj02",
            "certificado-defuncion"
          ],
          "school": "EES N°150 \"Carlos A. Zamudio\""
        }
      },
      {
        "stage": "Abrir paso nota-duelo",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Campos iniciales de nota",
        "state": "PASS",
        "actual": []
      },
      {
        "stage": "Preparado/confirmado nota-duelo",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso dl01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dl01",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso dj02",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dj02",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso certificado-defuncion",
        "state": "PASS",
        "actual": {
          "visible": true,
          "reference": "\n        \n          \n            Copia de \"Certificado de Difunción\" · Documentación externa\n            Documento emitido por Registro Civil o autoridad competente. ADC no almacena copias de actas personales.\n          \n          ×\n        \n        ",
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado certificado-defuncion",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: nota-duelo",
        "state": "PASS",
        "actual": {
          "file": "Nota-solicitud-licencia-duelo.pdf",
          "bytes": 3695,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dl01",
        "state": "PASS",
        "actual": {
          "file": "DL-01_EES-N-150-Carlos-A-Zamudio.pdf",
          "bytes": 164671,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dj02",
        "state": "PASS",
        "actual": {
          "file": "DJ-02_declaracion-jurada-licencias.pdf",
          "bytes": 80324,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Guardar y Volver: gestión listada",
        "state": "PASS",
        "actual": "Duelo · 14/09/2026 al 15/09/2026\nÚltimo paso: DJ-02 · Hace instantes\n\tEES N°150 \"Carlos A. Zamudio\"\tDocumentación preparada\nGuardado en este dispositivo\t\nContinuar\nMarcar como finalizada\nEliminar"
      },
      {
        "stage": "Marcar finalizada en lista",
        "state": "PASS",
        "actual": "Duelo · 14/09/2026 al 15/09/2026\nÚltimo paso: DJ-02 · Hace instantes\n\tEES N°150 \"Carlos A. Zamudio\"\tFinalizada\nGuardado en este dispositivo\t\nRevisar\nReabrir\nEliminar"
      },
      {
        "stage": "Recuperación de gestión y perfil intacto",
        "state": "PASS",
        "actual": {
          "id": "tra01:Duelo:1:first",
          "steps": [
            {
              "id": "nota-duelo",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "dl01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "dj02",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "certificado-defuncion",
              "done": true,
              "state": "Confirmado por el docente"
            }
          ],
          "sameProfile": true
        }
      }
    ],
    "managementId": "tra01:Duelo:1:first",
    "steps": [
      {
        "id": "nota-duelo",
        "kind": "form",
        "formId": "nota-duelo"
      },
      {
        "id": "dl01",
        "kind": "form",
        "formId": "dl01"
      },
      {
        "id": "dj02",
        "kind": "form",
        "formId": "dj02"
      },
      {
        "id": "certificado-defuncion",
        "kind": "external-doc"
      }
    ]
  },
  {
    "id": "T044",
    "profile": "P06",
    "reason": "Enfermedad de un miembro del grupo familiar",
    "variant": "first",
    "state": "PASS",
    "stages": [
      {
        "stage": "Asistente completo y gestión creada",
        "state": "PASS",
        "actual": {
          "id": "tra01:Enfermedad de un miembro del grupo familiar:1:first",
          "steps": [
            "ol01",
            "certificado-familiar",
            "vinculo-familiar",
            "gestion-sie"
          ],
          "school": "EES N°150 \"Carlos A. Zamudio\""
        }
      },
      {
        "stage": "Abrir paso ol01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": [
            "Completá Desde.",
            "Completá Hasta inclusive.",
            "Completá Apellido del pariente.",
            "Completá Nombres del pariente.",
            "Completá DNI del pariente.",
            "Completá Sexo del pariente: Masculino.",
            "Completá Domicilio del pariente.",
            "Completá Parentesco.",
            "Completá la fecha de presentación; podés usar el calendario."
          ]
        }
      },
      {
        "stage": "Edición de gestión en OL-01",
        "state": "PASS",
        "actual": {
          "marker": "AUDITORIA T044 NO PRESENTAR",
          "familyData": "Datos sintéticos adicionales sólo del formulario"
        }
      },
      {
        "stage": "Preparado/confirmado ol01",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso certificado-familiar",
        "state": "PASS",
        "actual": {
          "visible": true,
          "reference": "\n        \n          \n            Certificado médico del familiar · Imagen de referencia\n            Modelo genérico ilustrativo de referencia visual. Verificá siempre los requisitos reales con tu institución.\n          \n          ×\n        \n        \n",
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado certificado-familiar",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": true
        }
      },
      {
        "stage": "Abrir paso vinculo-familiar",
        "state": "PASS",
        "actual": {
          "visible": true,
          "reference": "\n        \n          \n            Acreditación de vínculo familiar · Documentación externa\n            Documentación externa declarada por el docente; no se adjunta ni almacena en ADC.\n          \n          ×\n        \n        Verificá con tu establecim",
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado vinculo-familiar",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": true
        }
      },
      {
        "stage": "Abrir paso gestion-sie",
        "state": "PASS",
        "actual": {
          "visible": true,
          "reference": "\n        \n          \n            Dictamen realizado por SIE · Ejemplo anonimizado\n            Ejemplo ilustrativo anonimizado. No corresponde al dictamen de esta gestión.\n          \n          ×\n        \n        \n        \n          Cerrar\n        ",
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado gestion-sie",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: ol01",
        "state": "PASS",
        "actual": {
          "file": "OL-01_solicitud-de-licencia.pdf",
          "bytes": 634894,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Guardar y Volver: gestión listada",
        "state": "PASS",
        "actual": "Enfermedad de un miembro del grupo familiar\nÚltimo paso: OL-01 · Hace instantes\n\tEES N°150 \"Carlos A. Zamudio\"\tDocumentación preparada\nGuardado en este dispositivo\t\nContinuar\nMarcar como finalizada\nEliminar"
      },
      {
        "stage": "Marcar finalizada en lista",
        "state": "PASS",
        "actual": "Enfermedad de un miembro del grupo familiar\nÚltimo paso: OL-01 · Hace instantes\n\tEES N°150 \"Carlos A. Zamudio\"\tFinalizada\nGuardado en este dispositivo\t\nRevisar\nReabrir\nEliminar"
      },
      {
        "stage": "Reabrir tras recarga: edición OL-01 conservada",
        "state": "PASS",
        "actual": {
          "expected": "AUDITORIA T044 NO PRESENTAR",
          "obtained": "Enfermedad de un miembro del grupo familiar. AUDITORIA T044 NO PRESENTAR"
        }
      },
      {
        "stage": "Recuperación de gestión y perfil intacto",
        "state": "PASS",
        "actual": {
          "id": "tra01:Enfermedad de un miembro del grupo familiar:1:first",
          "steps": [
            {
              "id": "ol01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "certificado-familiar",
              "done": true,
              "state": "Confirmado por el docente"
            },
            {
              "id": "vinculo-familiar",
              "done": true,
              "state": "Confirmado por el docente"
            },
            {
              "id": "gestion-sie",
              "done": true,
              "state": "Confirmado por el docente"
            }
          ],
          "sameProfile": true
        }
      }
    ],
    "managementId": "tra01:Enfermedad de un miembro del grupo familiar:1:first",
    "steps": [
      {
        "id": "ol01",
        "kind": "form",
        "formId": "ol01"
      },
      {
        "id": "certificado-familiar",
        "kind": "external-doc"
      },
      {
        "id": "vinculo-familiar",
        "kind": "external-doc"
      },
      {
        "id": "gestion-sie",
        "kind": "external-step"
      }
    ],
    "marker": "AUDITORIA T044 NO PRESENTAR"
  },
  {
    "id": "T045",
    "profile": "P06",
    "reason": "Prórroga de licencia por razones de salud",
    "variant": "first",
    "state": "BLOCKED",
    "stages": [
      {
        "stage": "Asistente completo y gestión creada",
        "state": "PASS",
        "actual": {
          "id": "tra01:Prórroga de licencia por razones de salud:1:first",
          "steps": [
            "nota-pedido",
            "ol01",
            "dj01",
            "dj02",
            "historia-clinica",
            "dictamen-junta"
          ],
          "school": "EES N°150 \"Carlos A. Zamudio\""
        }
      },
      {
        "stage": "Abrir paso nota-pedido",
        "state": "PASS",
        "actual": {
          "visible": true,
          "reference": "\n        \n          \n            Nota Pedido de Licencia\n            Modelo editable de ADC. Revisá el texto y el formato requerido por tu institución; firmá en papel. No ingreses diagnósticos ni información clínica.\n          \n          ×\n        \n ",
          "pending": []
        }
      },
      {
        "stage": "Editar nota de solicitud",
        "state": "PASS",
        "actual": "NOTA AUDITORIA T045 NO PRESENTAR"
      },
      {
        "stage": "Preparado/confirmado nota-pedido",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso ol01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": [
            "Encuadre pendiente de verificar: Secretario · Titular.",
            "Completá Desde.",
            "Completá Hasta inclusive.",
            "Completá Ley N.º.",
            "Completá Artículo N.º.",
            "Completá Descripción.",
            "Completá la fecha de presentación; podés usar el calendario."
          ]
        }
      },
      {
        "stage": "Edición de gestión en OL-01",
        "state": "PASS",
        "actual": {
          "marker": "AUDITORIA T045 NO PRESENTAR"
        }
      },
      {
        "stage": "Preparado/confirmado ol01",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso dj01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dj01",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso dj02",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dj02",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso historia-clinica",
        "state": "PASS",
        "actual": {
          "visible": true,
          "reference": "\n        \n          \n            Certificado médico · Imagen de referencia\n            Modelo genérico ilustrativo de referencia visual. Presentá la documentación médica únicamente por los canales oficiales.\n          \n          ×\n        \n        \n ",
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado historia-clinica",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": true
        }
      },
      {
        "stage": "Abrir paso dictamen-junta",
        "state": "PASS",
        "actual": {
          "visible": true,
          "reference": "\n        \n          \n            Dictamen realizado por SIE · Ejemplo anonimizado\n            Ejemplo ilustrativo anonimizado. No corresponde al dictamen de esta gestión.\n          \n          ×\n        \n        \n        \n          Cerrar\n        ",
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dictamen-junta",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": true
        }
      },
      {
        "stage": "Nota editada conserva identidad del perfil",
        "state": "PASS",
        "actual": {
          "dni": "95000006",
          "marker": "NOTA AUDITORIA T045 NO PRESENTAR"
        }
      },
      {
        "stage": "Descarga PDF por interfaz: nota-pedido",
        "state": "PASS",
        "actual": {
          "file": "Nota-pedido-de-licencia.pdf",
          "bytes": 1026,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: ol01",
        "state": "BLOCKED",
        "actual": {
          "blocked": true,
          "message": "No se pudo descargar: Completá en OL-01: Encuadre pendiente de verificar: Secretario · Titular., Completá Ley N.º., Completá Artículo N.º."
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dj01",
        "state": "PASS",
        "actual": {
          "file": "DJ-01_cargos-y-horarios.pdf",
          "bytes": 681205,
          "pages": 2,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dj02",
        "state": "PASS",
        "actual": {
          "file": "DJ-02_declaracion-jurada-licencias.pdf",
          "bytes": 80324,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Guardar y Volver: gestión listada",
        "state": "PASS",
        "actual": "Prórroga de licencia por razones de salud\nÚltimo paso: Nota Pedido de Licencia · Hace instantes\n\tEES N°150 \"Carlos A. Zamudio\"\tEn curso · 5 de 6 pasos\nGuardado en este dispositivo\t\nContinuar\nMarcar como finalizada\nEliminar"
      },
      {
        "stage": "Marcar finalizada en lista",
        "state": "PASS",
        "actual": "Prórroga de licencia por razones de salud\nÚltimo paso: Nota Pedido de Licencia · Hace instantes\n\tEES N°150 \"Carlos A. Zamudio\"\tFinalizada\nGuardado en este dispositivo\t\nRevisar\nReabrir\nEliminar"
      },
      {
        "stage": "Nota propia conservada tras recargar",
        "state": "PASS",
        "actual": {
          "expected": "NOTA AUDITORIA T045 NO PRESENTAR",
          "value": "Romero, Patricia · DNI 95000006\nNOTA AUDITORIA T045 NO PRESENTAR\nSolicitud ficticia de auditoría, no presentar."
        }
      },
      {
        "stage": "Reabrir tras recarga: edición OL-01 conservada",
        "state": "PASS",
        "actual": {
          "expected": "AUDITORIA T045 NO PRESENTAR",
          "obtained": "Prórroga de licencia por razones de salud. AUDITORIA T045 NO PRESENTAR"
        }
      },
      {
        "stage": "Recuperación de gestión y perfil intacto",
        "state": "PASS",
        "actual": {
          "id": "tra01:Prórroga de licencia por razones de salud:1:first",
          "steps": [
            {
              "id": "nota-pedido",
              "done": false,
              "state": "Descarga iniciada"
            },
            {
              "id": "ol01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "dj01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "dj02",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "historia-clinica",
              "done": true,
              "state": "Confirmado por el docente"
            },
            {
              "id": "dictamen-junta",
              "done": true,
              "state": "Confirmado por el docente"
            }
          ],
          "sameProfile": true
        }
      }
    ],
    "managementId": "tra01:Prórroga de licencia por razones de salud:1:first",
    "steps": [
      {
        "id": "nota-pedido",
        "kind": "form",
        "formId": "nota-pedido"
      },
      {
        "id": "ol01",
        "kind": "form",
        "formId": "ol01"
      },
      {
        "id": "dj01",
        "kind": "form",
        "formId": "dj01"
      },
      {
        "id": "dj02",
        "kind": "form",
        "formId": "dj02"
      },
      {
        "id": "historia-clinica",
        "kind": "external-doc"
      },
      {
        "id": "dictamen-junta",
        "kind": "external-step"
      }
    ],
    "noteMarker": "NOTA AUDITORIA T045 NO PRESENTAR",
    "marker": "AUDITORIA T045 NO PRESENTAR"
  },
  {
    "id": "T046",
    "profile": "P06",
    "reason": "Enfermedad de largo tratamiento",
    "variant": "first",
    "state": "PASS",
    "stages": [
      {
        "stage": "Asistente completo y gestión creada",
        "state": "PASS",
        "actual": {
          "id": "c5701d65-a7c2-42a0-b266-941da97227ed",
          "steps": [
            "dl01",
            "ol01",
            "dj01",
            "note",
            "certificate",
            "dictamen"
          ],
          "school": "EES N°150 \"Carlos A. Zamudio\""
        }
      },
      {
        "stage": "Abrir paso dl01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dl01",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso ol01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado ol01",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso dj01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dj01",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso note",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado note",
        "state": "PASS",
        "actual": {
          "externalSimulated": true
        }
      },
      {
        "stage": "Abrir paso certificate",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado certificate",
        "state": "PASS",
        "actual": {
          "externalSimulated": true
        }
      },
      {
        "stage": "Abrir paso dictamen",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dictamen",
        "state": "PASS",
        "actual": {
          "externalSimulated": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dl01:1",
        "state": "PASS",
        "actual": {
          "file": "DL-01_EES-N-150-Carlos-A-Zamudio.pdf",
          "bytes": 164701,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: ol01",
        "state": "PASS",
        "actual": {
          "file": "OL-01_solicitud-de-licencia.pdf",
          "bytes": 634776,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dj01",
        "state": "PASS",
        "actual": {
          "file": "DJ-01_cargos-y-horarios.pdf",
          "bytes": 681206,
          "pages": 2,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: note",
        "state": "PASS",
        "actual": {
          "file": "Nota-solicitud-de-licencia.pdf",
          "bytes": 124395,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Guardar y Volver: gestión listada",
        "state": "PASS",
        "actual": "Enfermedad por largo tratamiento · 14/09/2026 al 18/09/2026\nÚltimo paso: Dictamen médico — SIE · Hace instantes\n\tEES N°150 \"Carlos A. Zamudio\"\tDocumentación preparada\nGuardado en este dispositivo\t\nContinuar\nMarcar como finalizada\nEliminar"
      },
      {
        "stage": "Marcar finalizada en lista",
        "state": "PASS",
        "actual": "Enfermedad por largo tratamiento · 14/09/2026 al 18/09/2026\nÚltimo paso: Dictamen médico — SIE · Hace instantes\n\tEES N°150 \"Carlos A. Zamudio\"\tFinalizada\nGuardado en este dispositivo\t\nRevisar\nReabrir\nEliminar"
      },
      {
        "stage": "Reabrir tras recarga: edición OL-01 conservada",
        "state": "PASS",
        "actual": {
          "expected": "AUDITORIA T046 NO PRESENTAR",
          "obtained": "Enfermedad de largo tratamiento. AUDITORIA T046 NO PRESENTAR"
        }
      },
      {
        "stage": "Recuperación de gestión y perfil intacto",
        "state": "PASS",
        "actual": {
          "id": "c5701d65-a7c2-42a0-b266-941da97227ed",
          "sameProfile": true
        }
      }
    ],
    "managementId": "c5701d65-a7c2-42a0-b266-941da97227ed",
    "steps": [
      {
        "id": "dl01",
        "kind": "form",
        "formId": "dl01"
      },
      {
        "id": "ol01",
        "kind": "form",
        "formId": "ol01"
      },
      {
        "id": "dj01",
        "kind": "form",
        "formId": "dj01"
      },
      {
        "id": "note",
        "kind": "external-doc",
        "formId": null
      },
      {
        "id": "certificate",
        "kind": "external-doc",
        "formId": null
      },
      {
        "id": "dictamen",
        "kind": "external-step",
        "formId": null
      }
    ],
    "marker": "AUDITORIA T046 NO PRESENTAR"
  },
  {
    "id": "T047",
    "profile": "P07",
    "reason": "Enfermedad o lesión común",
    "variant": "first",
    "state": "BLOCKED",
    "stages": [
      {
        "stage": "Asistente completo y gestión creada",
        "state": "PASS",
        "actual": {
          "id": "illness:1:2026-09-14:2026-09-18",
          "steps": [
            "dl01",
            "ol01",
            "dj01",
            "certificado",
            "dictamen-sie"
          ],
          "school": "ADC TEST - Escuela Técnica N° 906 (FICTICIA)"
        }
      },
      {
        "stage": "Abrir paso dl01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dl01",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso ol01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Edición de gestión en OL-01",
        "state": "PASS",
        "actual": {
          "marker": "AUDITORIA T047 NO PRESENTAR"
        }
      },
      {
        "stage": "Preparado/confirmado ol01",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso dj01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dj01",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso certificado",
        "state": "PASS",
        "actual": {
          "visible": true,
          "reference": "\n        \n          \n            Certificado médico · Imagen de referencia\n            Modelo genérico ilustrativo de referencia visual. Verificá siempre los requisitos reales con tu institución.\n          \n          ×\n        \n        \n        \n    ",
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado certificado",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": true
        }
      },
      {
        "stage": "Abrir paso dictamen-sie",
        "state": "PASS",
        "actual": {
          "visible": true,
          "reference": "\n        \n          \n            Dictamen realizado por SIE · Ejemplo anonimizado\n            Ejemplo ilustrativo anonimizado. No corresponde al dictamen de esta gestión.\n          \n          ×\n        \n        \n        \n          Cerrar\n        ",
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dictamen-sie",
        "state": "PASS",
        "actual": {
          "done": "true",
          "externalSimulated": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dl01",
        "state": "PASS",
        "actual": {
          "file": "DL-01_ADC-TEST-Escuela-Tecnica-N-906-FICTICIA.pdf",
          "bytes": 165277,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: ol01",
        "state": "PASS",
        "actual": {
          "file": "OL-01_solicitud-de-licencia.pdf",
          "bytes": 635058,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dj01",
        "state": "PASS",
        "actual": {
          "file": "DJ-01_cargos-y-horarios.pdf",
          "bytes": 682681,
          "pages": 2,
          "identity": true
        }
      },
      {
        "stage": "Guardar y Volver: gestión listada",
        "state": "PASS",
        "actual": "Enfermedad o lesión común · 14/09/2026 al 18/09/2026\nÚltimo paso: DJ-01 · Hace instantes\n\tADC TEST - Escuela Técnica N° 906 (FICTICIA)\tDocumentación preparada\nGuardado en este dispositivo\t\nContinuar\nMarcar como finalizada\nEliminar"
      },
      {
        "stage": "Marcar finalizada en lista",
        "state": "PASS",
        "actual": "Enfermedad o lesión común · 14/09/2026 al 18/09/2026\nÚltimo paso: DJ-01 · Hace instantes\n\tADC TEST - Escuela Técnica N° 906 (FICTICIA)\tFinalizada\nGuardado en este dispositivo\t\nRevisar\nReabrir\nEliminar"
      },
      {
        "stage": "Interrupción de herramientas",
        "state": "BLOCKED",
        "actual": "Límite de tiempo; repetir el caso sin atribuir defecto a ADC."
      }
    ],
    "managementId": "illness:1:2026-09-14:2026-09-18",
    "steps": [
      {
        "id": "dl01",
        "kind": "form",
        "formId": "dl01"
      },
      {
        "id": "ol01",
        "kind": "form",
        "formId": "ol01"
      },
      {
        "id": "dj01",
        "kind": "form",
        "formId": "dj01"
      },
      {
        "id": "certificado",
        "kind": "external-doc"
      },
      {
        "id": "dictamen-sie",
        "kind": "external-step"
      }
    ],
    "marker": "AUDITORIA T047 NO PRESENTAR"
  },
  {
    "id": "T048",
    "profile": "P07",
    "reason": "Enfermedad o lesión común",
    "variant": "first",
    "state": "PASS",
    "stages": [
      {
        "stage": "Asistente completo y gestión creada",
        "state": "PASS",
        "actual": {
          "id": "illness:1:2026-09-14:2026-09-18",
          "steps": [
            "dl01",
            "ol01",
            "dj01",
            "certificado",
            "dictamen-sie"
          ]
        }
      },
      {
        "stage": "Abrir paso dl01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dl01",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso ol01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado ol01",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso dj01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dj01",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso certificado",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado certificado",
        "state": "PASS",
        "actual": {
          "externalSimulated": true
        }
      },
      {
        "stage": "Abrir paso dictamen-sie",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dictamen-sie",
        "state": "PASS",
        "actual": {
          "externalSimulated": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dl01",
        "state": "PASS",
        "actual": {
          "file": "DL-01_ADC-TEST-Escuela-Tecnica-N-906-FICTICIA.pdf",
          "bytes": 165277,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: ol01",
        "state": "PASS",
        "actual": {
          "file": "OL-01_solicitud-de-licencia.pdf",
          "bytes": 635058,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dj01",
        "state": "PASS",
        "actual": {
          "file": "DJ-01_cargos-y-horarios.pdf",
          "bytes": 682681,
          "pages": 2,
          "identity": true
        }
      },
      {
        "stage": "Guardar y Volver: gestión listada",
        "state": "PASS",
        "actual": "Enfermedad o lesión común · 14/09/2026 al 18/09/2026\nÚltimo paso: DJ-01 · Hace instantes\n\tADC TEST - Escuela Técnica N° 906 (FICTICIA)\tDocumentación preparada\nGuardado en este dispositivo\t\nContinuar\nMarcar como finalizada\nEliminar"
      },
      {
        "stage": "Marcar finalizada en lista",
        "state": "PASS",
        "actual": "Enfermedad o lesión común · 14/09/2026 al 18/09/2026\nÚltimo paso: DJ-01 · Hace instantes\n\tADC TEST - Escuela Técnica N° 906 (FICTICIA)\tFinalizada\nGuardado en este dispositivo\t\nRevisar\nReabrir\nEliminar"
      },
      {
        "stage": "Reabrir tras recarga: edición OL-01 conservada",
        "state": "PASS",
        "actual": {
          "expected": "AUDITORIA T048 NO PRESENTAR",
          "obtained": "Enfermedad o lesión común. AUDITORIA T048 NO PRESENTAR"
        }
      },
      {
        "stage": "Recuperación de gestión y perfil intacto",
        "state": "PASS",
        "actual": {
          "id": "illness:1:2026-09-14:2026-09-18",
          "steps": [
            {
              "id": "dl01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "ol01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "dj01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "certificado",
              "done": true,
              "state": "Confirmado por el docente"
            },
            {
              "id": "dictamen-sie",
              "done": true,
              "state": "Confirmado por el docente"
            }
          ],
          "sameProfile": true
        }
      }
    ],
    "managementId": "illness:1:2026-09-14:2026-09-18",
    "steps": [
      {
        "id": "dl01",
        "kind": "form",
        "formId": "dl01"
      },
      {
        "id": "ol01",
        "kind": "form",
        "formId": "ol01"
      },
      {
        "id": "dj01",
        "kind": "form",
        "formId": "dj01"
      },
      {
        "id": "certificado",
        "kind": "external-doc"
      },
      {
        "id": "dictamen-sie",
        "kind": "external-step"
      }
    ],
    "marker": "AUDITORIA T048 NO PRESENTAR"
  },
  {
    "id": "T049",
    "profile": "P07",
    "reason": "Inasistencias (justificada)",
    "variant": "first",
    "state": "PASS",
    "stages": [
      {
        "stage": "Asistente completo y gestión creada",
        "state": "PASS",
        "actual": {
          "id": "tra01:Inasistencias (justificada):1:2026-09-14",
          "steps": [
            "dl01"
          ]
        }
      },
      {
        "stage": "Abrir paso dl01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dl01",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dl01",
        "state": "PASS",
        "actual": {
          "file": "DL-01_ADC-TEST-Escuela-Tecnica-N-906-FICTICIA.pdf",
          "bytes": 164744,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Guardar y Volver: gestión listada",
        "state": "PASS",
        "actual": "Inasistencias (justificada) · 14/09/2026\nÚltimo paso: DL-01 · Hace instantes\n\tADC TEST - Escuela Técnica N° 906 (FICTICIA)\tDocumentación preparada\nGuardado en este dispositivo\t\nContinuar\nMarcar como finalizada\nEliminar"
      },
      {
        "stage": "Marcar finalizada en lista",
        "state": "PASS",
        "actual": "Inasistencias (justificada) · 14/09/2026\nÚltimo paso: DL-01 · Hace instantes\n\tADC TEST - Escuela Técnica N° 906 (FICTICIA)\tFinalizada\nGuardado en este dispositivo\t\nRevisar\nReabrir\nEliminar"
      },
      {
        "stage": "Recuperación de gestión y perfil intacto",
        "state": "PASS",
        "actual": {
          "id": "tra01:Inasistencias (justificada):1:2026-09-14",
          "steps": [
            {
              "id": "dl01",
              "done": true,
              "state": "Preparado"
            }
          ],
          "sameProfile": true
        }
      }
    ],
    "managementId": "tra01:Inasistencias (justificada):1:2026-09-14",
    "steps": [
      {
        "id": "dl01",
        "kind": "form",
        "formId": "dl01"
      }
    ]
  },
  {
    "id": "T050",
    "profile": "P07",
    "reason": "Exámenes",
    "variant": "first",
    "state": "PASS",
    "stages": [
      {
        "stage": "Asistente completo y gestión creada",
        "state": "PASS",
        "actual": {
          "id": "tra01:Exámenes:1:first",
          "steps": [
            "nota-examen",
            "dl01",
            "ol01",
            "dj02",
            "constancia-examen"
          ]
        }
      },
      {
        "stage": "Abrir paso nota-examen",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado nota-examen",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso dl01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dl01",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso ol01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado ol01",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso dj02",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dj02",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso constancia-examen",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado constancia-examen",
        "state": "PASS",
        "actual": {
          "externalSimulated": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: nota-examen",
        "state": "PASS",
        "actual": {
          "file": "Nota-solicitud-licencia-examenes.pdf",
          "bytes": 113076,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dl01",
        "state": "PASS",
        "actual": {
          "file": "DL-01_ADC-TEST-Escuela-Tecnica-N-906-FICTICIA.pdf",
          "bytes": 165262,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: ol01",
        "state": "PASS",
        "actual": {
          "file": "OL-01_solicitud-de-licencia.pdf",
          "bytes": 635042,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dj02",
        "state": "PASS",
        "actual": {
          "file": "DJ-02_declaracion-jurada-licencias.pdf",
          "bytes": 80356,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Guardar y Volver: gestión listada",
        "state": "PASS",
        "actual": "Exámenes · 14/09/2026 al 18/09/2026\nÚltimo paso: DJ-02 · Hace instantes\n\tADC TEST - Escuela Técnica N° 906 (FICTICIA)\tDocumentación preparada\nGuardado en este dispositivo\t\nContinuar\nMarcar como finalizada\nEliminar"
      },
      {
        "stage": "Marcar finalizada en lista",
        "state": "PASS",
        "actual": "Exámenes · 14/09/2026 al 18/09/2026\nÚltimo paso: DJ-02 · Hace instantes\n\tADC TEST - Escuela Técnica N° 906 (FICTICIA)\tFinalizada\nGuardado en este dispositivo\t\nRevisar\nReabrir\nEliminar"
      },
      {
        "stage": "Reabrir tras recarga: edición OL-01 conservada",
        "state": "PASS",
        "actual": {
          "expected": "AUDITORIA T050 NO PRESENTAR",
          "obtained": "Exámenes. AUDITORIA T050 NO PRESENTAR"
        }
      },
      {
        "stage": "Recuperación de gestión y perfil intacto",
        "state": "PASS",
        "actual": {
          "id": "tra01:Exámenes:1:first",
          "steps": [
            {
              "id": "nota-examen",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "dl01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "ol01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "dj02",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "constancia-examen",
              "done": true,
              "state": "Confirmado por el docente"
            }
          ],
          "sameProfile": true
        }
      }
    ],
    "managementId": "tra01:Exámenes:1:first",
    "steps": [
      {
        "id": "nota-examen",
        "kind": "form",
        "formId": "nota-examen"
      },
      {
        "id": "dl01",
        "kind": "form",
        "formId": "dl01"
      },
      {
        "id": "ol01",
        "kind": "form",
        "formId": "ol01"
      },
      {
        "id": "dj02",
        "kind": "form",
        "formId": "dj02"
      },
      {
        "id": "constancia-examen",
        "kind": "external-doc"
      }
    ],
    "marker": "AUDITORIA T050 NO PRESENTAR"
  },
  {
    "id": "T051",
    "profile": "P07",
    "reason": "Duelo",
    "variant": "first",
    "state": "PASS",
    "stages": [
      {
        "stage": "Asistente completo y gestión creada",
        "state": "PASS",
        "actual": {
          "id": "tra01:Duelo:1:first",
          "steps": [
            "nota-duelo",
            "dl01",
            "dj02",
            "certificado-defuncion"
          ]
        }
      },
      {
        "stage": "Abrir paso nota-duelo",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado nota-duelo",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso dl01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dl01",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso dj02",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dj02",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso certificado-defuncion",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado certificado-defuncion",
        "state": "PASS",
        "actual": {
          "externalSimulated": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: nota-duelo",
        "state": "PASS",
        "actual": {
          "file": "Nota-solicitud-licencia-duelo.pdf",
          "bytes": 3977,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dl01",
        "state": "PASS",
        "actual": {
          "file": "DL-01_ADC-TEST-Escuela-Tecnica-N-906-FICTICIA.pdf",
          "bytes": 165246,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dj02",
        "state": "PASS",
        "actual": {
          "file": "DJ-02_declaracion-jurada-licencias.pdf",
          "bytes": 80356,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Guardar y Volver: gestión listada",
        "state": "PASS",
        "actual": "Duelo · 14/09/2026 al 15/09/2026\nÚltimo paso: DJ-02 · Hace instantes\n\tADC TEST - Escuela Técnica N° 906 (FICTICIA)\tDocumentación preparada\nGuardado en este dispositivo\t\nContinuar\nMarcar como finalizada\nEliminar"
      },
      {
        "stage": "Marcar finalizada en lista",
        "state": "PASS",
        "actual": "Duelo · 14/09/2026 al 15/09/2026\nÚltimo paso: DJ-02 · Hace instantes\n\tADC TEST - Escuela Técnica N° 906 (FICTICIA)\tFinalizada\nGuardado en este dispositivo\t\nRevisar\nReabrir\nEliminar"
      },
      {
        "stage": "Recuperación de gestión y perfil intacto",
        "state": "PASS",
        "actual": {
          "id": "tra01:Duelo:1:first",
          "steps": [
            {
              "id": "nota-duelo",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "dl01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "dj02",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "certificado-defuncion",
              "done": true,
              "state": "Confirmado por el docente"
            }
          ],
          "sameProfile": true
        }
      }
    ],
    "managementId": "tra01:Duelo:1:first",
    "steps": [
      {
        "id": "nota-duelo",
        "kind": "form",
        "formId": "nota-duelo"
      },
      {
        "id": "dl01",
        "kind": "form",
        "formId": "dl01"
      },
      {
        "id": "dj02",
        "kind": "form",
        "formId": "dj02"
      },
      {
        "id": "certificado-defuncion",
        "kind": "external-doc"
      }
    ]
  },
  {
    "id": "T052",
    "profile": "P07",
    "reason": "Enfermedad de un miembro del grupo familiar",
    "variant": "first",
    "state": "PASS",
    "stages": [
      {
        "stage": "Asistente completo y gestión creada",
        "state": "PASS",
        "actual": {
          "id": "tra01:Enfermedad de un miembro del grupo familiar:1:first",
          "steps": [
            "ol01",
            "certificado-familiar",
            "vinculo-familiar",
            "gestion-sie"
          ]
        }
      },
      {
        "stage": "Abrir paso ol01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": [
            "Completá Desde.",
            "Completá Hasta inclusive.",
            "Completá Apellido del pariente.",
            "Completá Nombres del pariente.",
            "Completá DNI del pariente.",
            "Completá Sexo del pariente: Masculino.",
            "Completá Domicilio del pariente.",
            "Completá Parentesco.",
            "Completá la fecha de presentación; podés usar el calendario."
          ]
        }
      },
      {
        "stage": "Preparado/confirmado ol01",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso certificado-familiar",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado certificado-familiar",
        "state": "PASS",
        "actual": {
          "externalSimulated": true
        }
      },
      {
        "stage": "Abrir paso vinculo-familiar",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado vinculo-familiar",
        "state": "PASS",
        "actual": {
          "externalSimulated": true
        }
      },
      {
        "stage": "Abrir paso gestion-sie",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado gestion-sie",
        "state": "PASS",
        "actual": {
          "externalSimulated": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: ol01",
        "state": "PASS",
        "actual": {
          "file": "OL-01_solicitud-de-licencia.pdf",
          "bytes": 635086,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Guardar y Volver: gestión listada",
        "state": "PASS",
        "actual": "Enfermedad de un miembro del grupo familiar\nÚltimo paso: OL-01 · Hace instantes\n\tADC TEST - Escuela Técnica N° 906 (FICTICIA)\tDocumentación preparada\nGuardado en este dispositivo\t\nContinuar\nMarcar como finalizada\nEliminar"
      },
      {
        "stage": "Marcar finalizada en lista",
        "state": "PASS",
        "actual": "Enfermedad de un miembro del grupo familiar\nÚltimo paso: OL-01 · Hace instantes\n\tADC TEST - Escuela Técnica N° 906 (FICTICIA)\tFinalizada\nGuardado en este dispositivo\t\nRevisar\nReabrir\nEliminar"
      },
      {
        "stage": "Reabrir tras recarga: edición OL-01 conservada",
        "state": "PASS",
        "actual": {
          "expected": "AUDITORIA T052 NO PRESENTAR",
          "obtained": "Enfermedad de un miembro del grupo familiar. AUDITORIA T052 NO PRESENTAR"
        }
      },
      {
        "stage": "Recuperación de gestión y perfil intacto",
        "state": "PASS",
        "actual": {
          "id": "tra01:Enfermedad de un miembro del grupo familiar:1:first",
          "steps": [
            {
              "id": "ol01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "certificado-familiar",
              "done": true,
              "state": "Confirmado por el docente"
            },
            {
              "id": "vinculo-familiar",
              "done": true,
              "state": "Confirmado por el docente"
            },
            {
              "id": "gestion-sie",
              "done": true,
              "state": "Confirmado por el docente"
            }
          ],
          "sameProfile": true
        }
      }
    ],
    "managementId": "tra01:Enfermedad de un miembro del grupo familiar:1:first",
    "steps": [
      {
        "id": "ol01",
        "kind": "form",
        "formId": "ol01"
      },
      {
        "id": "certificado-familiar",
        "kind": "external-doc"
      },
      {
        "id": "vinculo-familiar",
        "kind": "external-doc"
      },
      {
        "id": "gestion-sie",
        "kind": "external-step"
      }
    ],
    "marker": "AUDITORIA T052 NO PRESENTAR"
  },
  {
    "id": "T053",
    "profile": "P07",
    "reason": "Prórroga de licencia por razones de salud",
    "variant": "first",
    "state": "BLOCKED",
    "stages": [
      {
        "stage": "Asistente completo y gestión creada",
        "state": "PASS",
        "actual": {
          "id": "tra01:Prórroga de licencia por razones de salud:1:first",
          "steps": [
            "nota-pedido",
            "ol01",
            "dj01",
            "dj02",
            "historia-clinica",
            "dictamen-junta"
          ]
        }
      },
      {
        "stage": "Abrir paso nota-pedido",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado nota-pedido",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso ol01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": [
            "Encuadre pendiente de verificar: Auxiliar de trabajos prácticos · Interino; Tecnología de los Materiales · 4° 2.ª · Interino.",
            "Completá Desde.",
            "Completá Hasta inclusive.",
            "Completá Ley N.º.",
            "Completá Artículo N.º.",
            "Completá Descripción.",
            "Completá la fecha de presentación; podés usar el calendario."
          ]
        }
      },
      {
        "stage": "Preparado/confirmado ol01",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso dj01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dj01",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso dj02",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dj02",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso historia-clinica",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado historia-clinica",
        "state": "PASS",
        "actual": {
          "externalSimulated": true
        }
      },
      {
        "stage": "Abrir paso dictamen-junta",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dictamen-junta",
        "state": "PASS",
        "actual": {
          "externalSimulated": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: nota-pedido",
        "state": "PASS",
        "actual": {
          "file": "Nota-pedido-de-licencia.pdf",
          "bytes": 1002,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: ol01",
        "state": "BLOCKED",
        "actual": {
          "blocked": true,
          "message": "No se pudo descargar: Completá en OL-01: Encuadre pendiente de verificar: Auxiliar de trabajos prácticos · Interino; Tecnología de los Materiales · 4° 2.ª · Interino., Completá Ley N.º., Completá Artículo N.º."
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dj01",
        "state": "PASS",
        "actual": {
          "file": "DJ-01_cargos-y-horarios.pdf",
          "bytes": 682684,
          "pages": 2,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dj02",
        "state": "PASS",
        "actual": {
          "file": "DJ-02_declaracion-jurada-licencias.pdf",
          "bytes": 80356,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Guardar y Volver: gestión listada",
        "state": "PASS",
        "actual": "Prórroga de licencia por razones de salud\nÚltimo paso: DJ-02 · Hace instantes\n\tADC TEST - Escuela Técnica N° 906 (FICTICIA)\tDocumentación preparada\nGuardado en este dispositivo\t\nContinuar\nMarcar como finalizada\nEliminar"
      },
      {
        "stage": "Marcar finalizada en lista",
        "state": "PASS",
        "actual": "Prórroga de licencia por razones de salud\nÚltimo paso: DJ-02 · Hace instantes\n\tADC TEST - Escuela Técnica N° 906 (FICTICIA)\tFinalizada\nGuardado en este dispositivo\t\nRevisar\nReabrir\nEliminar"
      },
      {
        "stage": "Reabrir tras recarga: edición OL-01 conservada",
        "state": "PASS",
        "actual": {
          "expected": "AUDITORIA T053 NO PRESENTAR",
          "obtained": "Prórroga de licencia por razones de salud. AUDITORIA T053 NO PRESENTAR"
        }
      },
      {
        "stage": "Recuperación de gestión y perfil intacto",
        "state": "PASS",
        "actual": {
          "id": "tra01:Prórroga de licencia por razones de salud:1:first",
          "steps": [
            {
              "id": "nota-pedido",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "ol01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "dj01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "dj02",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "historia-clinica",
              "done": true,
              "state": "Confirmado por el docente"
            },
            {
              "id": "dictamen-junta",
              "done": true,
              "state": "Confirmado por el docente"
            }
          ],
          "sameProfile": true
        }
      }
    ],
    "managementId": "tra01:Prórroga de licencia por razones de salud:1:first",
    "steps": [
      {
        "id": "nota-pedido",
        "kind": "form",
        "formId": "nota-pedido"
      },
      {
        "id": "ol01",
        "kind": "form",
        "formId": "ol01"
      },
      {
        "id": "dj01",
        "kind": "form",
        "formId": "dj01"
      },
      {
        "id": "dj02",
        "kind": "form",
        "formId": "dj02"
      },
      {
        "id": "historia-clinica",
        "kind": "external-doc"
      },
      {
        "id": "dictamen-junta",
        "kind": "external-step"
      }
    ],
    "noteMarker": "NOTA DE AUDITORIA T053",
    "marker": "AUDITORIA T053 NO PRESENTAR"
  },
  {
    "id": "T054",
    "profile": "P07",
    "reason": "Enfermedad de largo tratamiento",
    "variant": "first",
    "state": "PASS",
    "stages": [
      {
        "stage": "Asistente completo y gestión creada",
        "state": "PASS",
        "actual": {
          "id": "637ded32-9951-4b6f-979b-96a47cbd1d69",
          "steps": [
            "dl01",
            "ol01",
            "dj01",
            "note",
            "certificate",
            "dictamen"
          ]
        }
      },
      {
        "stage": "Abrir paso dl01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dl01",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso ol01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado ol01",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso dj01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dj01",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso note",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado note",
        "state": "PASS",
        "actual": {
          "externalSimulated": true
        }
      },
      {
        "stage": "Abrir paso certificate",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado certificate",
        "state": "PASS",
        "actual": {
          "externalSimulated": true
        }
      },
      {
        "stage": "Abrir paso dictamen",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dictamen",
        "state": "PASS",
        "actual": {
          "externalSimulated": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dl01:1",
        "state": "PASS",
        "actual": {
          "file": "DL-01_ADC-TEST-Escuela-Tecnica-N-906-FICTICIA.pdf",
          "bytes": 165272,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: ol01",
        "state": "PASS",
        "actual": {
          "file": "OL-01_solicitud-de-licencia.pdf",
          "bytes": 634970,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dj01",
        "state": "PASS",
        "actual": {
          "file": "DJ-01_cargos-y-horarios.pdf",
          "bytes": 682681,
          "pages": 2,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: note",
        "state": "PASS",
        "actual": {
          "file": "Nota-solicitud-de-licencia.pdf",
          "bytes": 124401,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Guardar y Volver: gestión listada",
        "state": "PASS",
        "actual": "Enfermedad por largo tratamiento · 14/09/2026 al 18/09/2026\nÚltimo paso: Dictamen médico — SIE · Hace instantes\n\tADC TEST - Escuela Técnica N° 906 (FICTICIA)\tDocumentación preparada\nGuardado en este dispositivo\t\nContinuar\nMarcar como finalizada\nEliminar"
      },
      {
        "stage": "Marcar finalizada en lista",
        "state": "PASS",
        "actual": "Enfermedad por largo tratamiento · 14/09/2026 al 18/09/2026\nÚltimo paso: Dictamen médico — SIE · Hace instantes\n\tADC TEST - Escuela Técnica N° 906 (FICTICIA)\tFinalizada\nGuardado en este dispositivo\t\nRevisar\nReabrir\nEliminar"
      },
      {
        "stage": "Reabrir tras recarga: edición OL-01 conservada",
        "state": "PASS",
        "actual": {
          "expected": "AUDITORIA T054 NO PRESENTAR",
          "obtained": "Enfermedad de largo tratamiento. AUDITORIA T054 NO PRESENTAR"
        }
      },
      {
        "stage": "Recuperación de gestión y perfil intacto",
        "state": "PASS",
        "actual": {
          "id": "637ded32-9951-4b6f-979b-96a47cbd1d69",
          "sameProfile": true
        }
      }
    ],
    "managementId": "637ded32-9951-4b6f-979b-96a47cbd1d69",
    "steps": [
      {
        "id": "dl01",
        "kind": "form",
        "formId": "dl01"
      },
      {
        "id": "ol01",
        "kind": "form",
        "formId": "ol01"
      },
      {
        "id": "dj01",
        "kind": "form",
        "formId": "dj01"
      },
      {
        "id": "note",
        "kind": "external-doc",
        "formId": null
      },
      {
        "id": "certificate",
        "kind": "external-doc",
        "formId": null
      },
      {
        "id": "dictamen",
        "kind": "external-step",
        "formId": null
      }
    ],
    "marker": "AUDITORIA T054 NO PRESENTAR"
  },
  {
    "id": "T055",
    "profile": "P08",
    "reason": "Enfermedad o lesión común",
    "variant": "first",
    "state": "PASS",
    "stages": [
      {
        "stage": "Asistente completo y gestión creada",
        "state": "PASS",
        "actual": {
          "id": "illness:1:2026-09-14:2026-09-18",
          "steps": [
            "dl01",
            "ol01",
            "dj01",
            "certificado",
            "dictamen-sie"
          ]
        }
      },
      {
        "stage": "Abrir paso dl01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dl01",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso ol01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado ol01",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso dj01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dj01",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso certificado",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado certificado",
        "state": "PASS",
        "actual": {
          "externalSimulated": true
        }
      },
      {
        "stage": "Abrir paso dictamen-sie",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dictamen-sie",
        "state": "PASS",
        "actual": {
          "externalSimulated": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dl01",
        "state": "PASS",
        "actual": {
          "file": "DL-01_ADC-TEST-Biblioteca-Escolar-N-907-FICTICIA.pdf",
          "bytes": 164685,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: ol01",
        "state": "PASS",
        "actual": {
          "file": "OL-01_solicitud-de-licencia.pdf",
          "bytes": 634775,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dj01",
        "state": "PASS",
        "actual": {
          "file": "DJ-01_cargos-y-horarios.pdf",
          "bytes": 682440,
          "pages": 2,
          "identity": true
        }
      },
      {
        "stage": "Guardar y Volver: gestión listada",
        "state": "PASS",
        "actual": "Enfermedad o lesión común · 14/09/2026 al 18/09/2026\nÚltimo paso: DJ-01 · Hace instantes\n\tADC TEST - Biblioteca Escolar N° 907 (FICTICIA)\tDocumentación preparada\nGuardado en este dispositivo\t\nContinuar\nMarcar como finalizada\nEliminar"
      },
      {
        "stage": "Marcar finalizada en lista",
        "state": "PASS",
        "actual": "Enfermedad o lesión común · 14/09/2026 al 18/09/2026\nÚltimo paso: DJ-01 · Hace instantes\n\tADC TEST - Biblioteca Escolar N° 907 (FICTICIA)\tFinalizada\nGuardado en este dispositivo\t\nRevisar\nReabrir\nEliminar"
      },
      {
        "stage": "Reabrir tras recarga: edición OL-01 conservada",
        "state": "PASS",
        "actual": {
          "expected": "AUDITORIA T055 NO PRESENTAR",
          "obtained": "Enfermedad o lesión común. AUDITORIA T055 NO PRESENTAR"
        }
      },
      {
        "stage": "Recuperación de gestión y perfil intacto",
        "state": "PASS",
        "actual": {
          "id": "illness:1:2026-09-14:2026-09-18",
          "steps": [
            {
              "id": "dl01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "ol01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "dj01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "certificado",
              "done": true,
              "state": "Confirmado por el docente"
            },
            {
              "id": "dictamen-sie",
              "done": true,
              "state": "Confirmado por el docente"
            }
          ],
          "sameProfile": true
        }
      }
    ],
    "managementId": "illness:1:2026-09-14:2026-09-18",
    "steps": [
      {
        "id": "dl01",
        "kind": "form",
        "formId": "dl01"
      },
      {
        "id": "ol01",
        "kind": "form",
        "formId": "ol01"
      },
      {
        "id": "dj01",
        "kind": "form",
        "formId": "dj01"
      },
      {
        "id": "certificado",
        "kind": "external-doc"
      },
      {
        "id": "dictamen-sie",
        "kind": "external-step"
      }
    ],
    "marker": "AUDITORIA T055 NO PRESENTAR"
  },
  {
    "id": "T056",
    "profile": "P08",
    "reason": "Inasistencias (justificada)",
    "variant": "first",
    "state": "PASS",
    "stages": [
      {
        "stage": "Asistente completo y gestión creada",
        "state": "PASS",
        "actual": {
          "id": "tra01:Inasistencias (justificada):1:2026-09-14",
          "steps": [
            "dl01"
          ]
        }
      },
      {
        "stage": "Abrir paso dl01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dl01",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dl01",
        "state": "PASS",
        "actual": {
          "file": "DL-01_ADC-TEST-Biblioteca-Escolar-N-907-FICTICIA.pdf",
          "bytes": 164694,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Guardar y Volver: gestión listada",
        "state": "PASS",
        "actual": "Inasistencias (justificada) · 14/09/2026\nÚltimo paso: DL-01 · Hace instantes\n\tADC TEST - Biblioteca Escolar N° 907 (FICTICIA)\tDocumentación preparada\nGuardado en este dispositivo\t\nContinuar\nMarcar como finalizada\nEliminar"
      },
      {
        "stage": "Marcar finalizada en lista",
        "state": "PASS",
        "actual": "Inasistencias (justificada) · 14/09/2026\nÚltimo paso: DL-01 · Hace instantes\n\tADC TEST - Biblioteca Escolar N° 907 (FICTICIA)\tFinalizada\nGuardado en este dispositivo\t\nRevisar\nReabrir\nEliminar"
      },
      {
        "stage": "Recuperación de gestión y perfil intacto",
        "state": "PASS",
        "actual": {
          "id": "tra01:Inasistencias (justificada):1:2026-09-14",
          "steps": [
            {
              "id": "dl01",
              "done": true,
              "state": "Preparado"
            }
          ],
          "sameProfile": true
        }
      }
    ],
    "managementId": "tra01:Inasistencias (justificada):1:2026-09-14",
    "steps": [
      {
        "id": "dl01",
        "kind": "form",
        "formId": "dl01"
      }
    ]
  },
  {
    "id": "T057",
    "profile": "P08",
    "reason": "Exámenes",
    "variant": "first",
    "state": "PASS",
    "stages": [
      {
        "stage": "Asistente completo y gestión creada",
        "state": "PASS",
        "actual": {
          "id": "tra01:Exámenes:1:first",
          "steps": [
            "nota-examen",
            "dl01",
            "ol01",
            "dj02",
            "constancia-examen"
          ]
        }
      },
      {
        "stage": "Abrir paso nota-examen",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado nota-examen",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso dl01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dl01",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso ol01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado ol01",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso dj02",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dj02",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso constancia-examen",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado constancia-examen",
        "state": "PASS",
        "actual": {
          "externalSimulated": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: nota-examen",
        "state": "PASS",
        "actual": {
          "file": "Nota-solicitud-licencia-examenes.pdf",
          "bytes": 113072,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dl01",
        "state": "PASS",
        "actual": {
          "file": "DL-01_ADC-TEST-Biblioteca-Escolar-N-907-FICTICIA.pdf",
          "bytes": 164666,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: ol01",
        "state": "PASS",
        "actual": {
          "file": "OL-01_solicitud-de-licencia.pdf",
          "bytes": 634751,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dj02",
        "state": "PASS",
        "actual": {
          "file": "DJ-02_declaracion-jurada-licencias.pdf",
          "bytes": 80356,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Guardar y Volver: gestión listada",
        "state": "PASS",
        "actual": "Exámenes · 14/09/2026 al 18/09/2026\nÚltimo paso: DJ-02 · Hace instantes\n\tADC TEST - Biblioteca Escolar N° 907 (FICTICIA)\tDocumentación preparada\nGuardado en este dispositivo\t\nContinuar\nMarcar como finalizada\nEliminar"
      },
      {
        "stage": "Marcar finalizada en lista",
        "state": "PASS",
        "actual": "Exámenes · 14/09/2026 al 18/09/2026\nÚltimo paso: DJ-02 · Hace instantes\n\tADC TEST - Biblioteca Escolar N° 907 (FICTICIA)\tFinalizada\nGuardado en este dispositivo\t\nRevisar\nReabrir\nEliminar"
      },
      {
        "stage": "Reabrir tras recarga: edición OL-01 conservada",
        "state": "PASS",
        "actual": {
          "expected": "AUDITORIA T057 NO PRESENTAR",
          "obtained": "Exámenes. AUDITORIA T057 NO PRESENTAR"
        }
      },
      {
        "stage": "Recuperación de gestión y perfil intacto",
        "state": "PASS",
        "actual": {
          "id": "tra01:Exámenes:1:first",
          "steps": [
            {
              "id": "nota-examen",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "dl01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "ol01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "dj02",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "constancia-examen",
              "done": true,
              "state": "Confirmado por el docente"
            }
          ],
          "sameProfile": true
        }
      }
    ],
    "managementId": "tra01:Exámenes:1:first",
    "steps": [
      {
        "id": "nota-examen",
        "kind": "form",
        "formId": "nota-examen"
      },
      {
        "id": "dl01",
        "kind": "form",
        "formId": "dl01"
      },
      {
        "id": "ol01",
        "kind": "form",
        "formId": "ol01"
      },
      {
        "id": "dj02",
        "kind": "form",
        "formId": "dj02"
      },
      {
        "id": "constancia-examen",
        "kind": "external-doc"
      }
    ],
    "marker": "AUDITORIA T057 NO PRESENTAR"
  },
  {
    "id": "T058",
    "profile": "P08",
    "reason": "Duelo",
    "variant": "first",
    "state": "PASS",
    "stages": [
      {
        "stage": "Asistente completo y gestión creada",
        "state": "PASS",
        "actual": {
          "id": "tra01:Duelo:1:first",
          "steps": [
            "nota-duelo",
            "dl01",
            "dj02",
            "certificado-defuncion"
          ]
        }
      },
      {
        "stage": "Abrir paso nota-duelo",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado nota-duelo",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso dl01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dl01",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso dj02",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dj02",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso certificado-defuncion",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado certificado-defuncion",
        "state": "PASS",
        "actual": {
          "externalSimulated": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: nota-duelo",
        "state": "PASS",
        "actual": {
          "file": "Nota-solicitud-licencia-duelo.pdf",
          "bytes": 3705,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dl01",
        "state": "PASS",
        "actual": {
          "file": "DL-01_ADC-TEST-Biblioteca-Escolar-N-907-FICTICIA.pdf",
          "bytes": 164660,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dj02",
        "state": "PASS",
        "actual": {
          "file": "DJ-02_declaracion-jurada-licencias.pdf",
          "bytes": 80356,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Guardar y Volver: gestión listada",
        "state": "PASS",
        "actual": "Duelo · 14/09/2026 al 15/09/2026\nÚltimo paso: DJ-02 · Hace instantes\n\tADC TEST - Biblioteca Escolar N° 907 (FICTICIA)\tDocumentación preparada\nGuardado en este dispositivo\t\nContinuar\nMarcar como finalizada\nEliminar"
      },
      {
        "stage": "Marcar finalizada en lista",
        "state": "PASS",
        "actual": "Duelo · 14/09/2026 al 15/09/2026\nÚltimo paso: DJ-02 · Hace instantes\n\tADC TEST - Biblioteca Escolar N° 907 (FICTICIA)\tFinalizada\nGuardado en este dispositivo\t\nRevisar\nReabrir\nEliminar"
      },
      {
        "stage": "Recuperación de gestión y perfil intacto",
        "state": "PASS",
        "actual": {
          "id": "tra01:Duelo:1:first",
          "steps": [
            {
              "id": "nota-duelo",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "dl01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "dj02",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "certificado-defuncion",
              "done": true,
              "state": "Confirmado por el docente"
            }
          ],
          "sameProfile": true
        }
      }
    ],
    "managementId": "tra01:Duelo:1:first",
    "steps": [
      {
        "id": "nota-duelo",
        "kind": "form",
        "formId": "nota-duelo"
      },
      {
        "id": "dl01",
        "kind": "form",
        "formId": "dl01"
      },
      {
        "id": "dj02",
        "kind": "form",
        "formId": "dj02"
      },
      {
        "id": "certificado-defuncion",
        "kind": "external-doc"
      }
    ]
  },
  {
    "id": "T059",
    "profile": "P08",
    "reason": "Enfermedad de un miembro del grupo familiar",
    "variant": "first",
    "state": "PASS",
    "stages": [
      {
        "stage": "Asistente completo y gestión creada",
        "state": "PASS",
        "actual": {
          "id": "tra01:Enfermedad de un miembro del grupo familiar:1:first",
          "steps": [
            "ol01",
            "certificado-familiar",
            "vinculo-familiar",
            "gestion-sie"
          ]
        }
      },
      {
        "stage": "Abrir paso ol01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": [
            "Completá Desde.",
            "Completá Hasta inclusive.",
            "Completá Apellido del pariente.",
            "Completá Nombres del pariente.",
            "Completá DNI del pariente.",
            "Completá Sexo del pariente: Masculino.",
            "Completá Domicilio del pariente.",
            "Completá Parentesco.",
            "Completá la fecha de presentación; podés usar el calendario."
          ]
        }
      },
      {
        "stage": "Preparado/confirmado ol01",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso certificado-familiar",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado certificado-familiar",
        "state": "PASS",
        "actual": {
          "externalSimulated": true
        }
      },
      {
        "stage": "Abrir paso vinculo-familiar",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado vinculo-familiar",
        "state": "PASS",
        "actual": {
          "externalSimulated": true
        }
      },
      {
        "stage": "Abrir paso gestion-sie",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado gestion-sie",
        "state": "PASS",
        "actual": {
          "externalSimulated": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: ol01",
        "state": "PASS",
        "actual": {
          "file": "OL-01_solicitud-de-licencia.pdf",
          "bytes": 634894,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Guardar y Volver: gestión listada",
        "state": "PASS",
        "actual": "Enfermedad de un miembro del grupo familiar\nÚltimo paso: OL-01 · Hace instantes\n\tADC TEST - Biblioteca Escolar N° 907 (FICTICIA)\tDocumentación preparada\nGuardado en este dispositivo\t\nContinuar\nMarcar como finalizada\nEliminar"
      },
      {
        "stage": "Marcar finalizada en lista",
        "state": "PASS",
        "actual": "Enfermedad de un miembro del grupo familiar\nÚltimo paso: OL-01 · Hace instantes\n\tADC TEST - Biblioteca Escolar N° 907 (FICTICIA)\tFinalizada\nGuardado en este dispositivo\t\nRevisar\nReabrir\nEliminar"
      },
      {
        "stage": "Reabrir tras recarga: edición OL-01 conservada",
        "state": "PASS",
        "actual": {
          "expected": "AUDITORIA T059 NO PRESENTAR",
          "obtained": "Enfermedad de un miembro del grupo familiar. AUDITORIA T059 NO PRESENTAR"
        }
      },
      {
        "stage": "Recuperación de gestión y perfil intacto",
        "state": "PASS",
        "actual": {
          "id": "tra01:Enfermedad de un miembro del grupo familiar:1:first",
          "steps": [
            {
              "id": "ol01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "certificado-familiar",
              "done": true,
              "state": "Confirmado por el docente"
            },
            {
              "id": "vinculo-familiar",
              "done": true,
              "state": "Confirmado por el docente"
            },
            {
              "id": "gestion-sie",
              "done": true,
              "state": "Confirmado por el docente"
            }
          ],
          "sameProfile": true
        }
      }
    ],
    "managementId": "tra01:Enfermedad de un miembro del grupo familiar:1:first",
    "steps": [
      {
        "id": "ol01",
        "kind": "form",
        "formId": "ol01"
      },
      {
        "id": "certificado-familiar",
        "kind": "external-doc"
      },
      {
        "id": "vinculo-familiar",
        "kind": "external-doc"
      },
      {
        "id": "gestion-sie",
        "kind": "external-step"
      }
    ],
    "marker": "AUDITORIA T059 NO PRESENTAR"
  },
  {
    "id": "T060",
    "profile": "P08",
    "reason": "Prórroga de licencia por razones de salud",
    "variant": "first",
    "state": "BLOCKED",
    "stages": [
      {
        "stage": "Asistente completo y gestión creada",
        "state": "PASS",
        "actual": {
          "id": "tra01:Prórroga de licencia por razones de salud:1:first",
          "steps": [
            "nota-pedido",
            "ol01",
            "dj01",
            "dj02",
            "historia-clinica",
            "dictamen-junta"
          ]
        }
      },
      {
        "stage": "Abrir paso nota-pedido",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado nota-pedido",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso ol01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": [
            "Encuadre pendiente de verificar: Bibliotecario · Titular.",
            "Completá Desde.",
            "Completá Hasta inclusive.",
            "Completá Ley N.º.",
            "Completá Artículo N.º.",
            "Completá Descripción.",
            "Completá la fecha de presentación; podés usar el calendario."
          ]
        }
      },
      {
        "stage": "Preparado/confirmado ol01",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso dj01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dj01",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso dj02",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dj02",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso historia-clinica",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado historia-clinica",
        "state": "PASS",
        "actual": {
          "externalSimulated": true
        }
      },
      {
        "stage": "Abrir paso dictamen-junta",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dictamen-junta",
        "state": "PASS",
        "actual": {
          "externalSimulated": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: nota-pedido",
        "state": "PASS",
        "actual": {
          "file": "Nota-pedido-de-licencia.pdf",
          "bytes": 998,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: ol01",
        "state": "BLOCKED",
        "actual": {
          "blocked": true,
          "message": "No se pudo descargar: Completá en OL-01: Encuadre pendiente de verificar: Bibliotecario · Titular., Completá Ley N.º., Completá Artículo N.º."
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dj01",
        "state": "PASS",
        "actual": {
          "file": "DJ-01_cargos-y-horarios.pdf",
          "bytes": 682440,
          "pages": 2,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dj02",
        "state": "PASS",
        "actual": {
          "file": "DJ-02_declaracion-jurada-licencias.pdf",
          "bytes": 80356,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Guardar y Volver: gestión listada",
        "state": "PASS",
        "actual": "Prórroga de licencia por razones de salud\nÚltimo paso: DJ-02 · Hace instantes\n\tADC TEST - Biblioteca Escolar N° 907 (FICTICIA)\tDocumentación preparada\nGuardado en este dispositivo\t\nContinuar\nMarcar como finalizada\nEliminar"
      },
      {
        "stage": "Marcar finalizada en lista",
        "state": "PASS",
        "actual": "Prórroga de licencia por razones de salud\nÚltimo paso: DJ-02 · Hace instantes\n\tADC TEST - Biblioteca Escolar N° 907 (FICTICIA)\tFinalizada\nGuardado en este dispositivo\t\nRevisar\nReabrir\nEliminar"
      },
      {
        "stage": "Reabrir tras recarga: edición OL-01 conservada",
        "state": "PASS",
        "actual": {
          "expected": "AUDITORIA T060 NO PRESENTAR",
          "obtained": "Prórroga de licencia por razones de salud. AUDITORIA T060 NO PRESENTAR"
        }
      },
      {
        "stage": "Recuperación de gestión y perfil intacto",
        "state": "PASS",
        "actual": {
          "id": "tra01:Prórroga de licencia por razones de salud:1:first",
          "steps": [
            {
              "id": "nota-pedido",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "ol01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "dj01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "dj02",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "historia-clinica",
              "done": true,
              "state": "Confirmado por el docente"
            },
            {
              "id": "dictamen-junta",
              "done": true,
              "state": "Confirmado por el docente"
            }
          ],
          "sameProfile": true
        }
      }
    ],
    "managementId": "tra01:Prórroga de licencia por razones de salud:1:first",
    "steps": [
      {
        "id": "nota-pedido",
        "kind": "form",
        "formId": "nota-pedido"
      },
      {
        "id": "ol01",
        "kind": "form",
        "formId": "ol01"
      },
      {
        "id": "dj01",
        "kind": "form",
        "formId": "dj01"
      },
      {
        "id": "dj02",
        "kind": "form",
        "formId": "dj02"
      },
      {
        "id": "historia-clinica",
        "kind": "external-doc"
      },
      {
        "id": "dictamen-junta",
        "kind": "external-step"
      }
    ],
    "noteMarker": "NOTA DE AUDITORIA T060",
    "marker": "AUDITORIA T060 NO PRESENTAR"
  },
  {
    "id": "T061",
    "profile": "P08",
    "reason": "Enfermedad de largo tratamiento",
    "variant": "first",
    "state": "PASS",
    "stages": [
      {
        "stage": "Asistente completo y gestión creada",
        "state": "PASS",
        "actual": {
          "id": "29d42618-c0cb-4a4d-ab1c-0e4bb4409c15",
          "steps": [
            "dl01",
            "ol01",
            "dj01",
            "note",
            "certificate",
            "dictamen"
          ]
        }
      },
      {
        "stage": "Abrir paso dl01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dl01",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso ol01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado ol01",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso dj01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dj01",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso note",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado note",
        "state": "PASS",
        "actual": {
          "externalSimulated": true
        }
      },
      {
        "stage": "Abrir paso certificate",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado certificate",
        "state": "PASS",
        "actual": {
          "externalSimulated": true
        }
      },
      {
        "stage": "Abrir paso dictamen",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dictamen",
        "state": "PASS",
        "actual": {
          "externalSimulated": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dl01:1",
        "state": "PASS",
        "actual": {
          "file": "DL-01_ADC-TEST-Biblioteca-Escolar-N-907-FICTICIA.pdf",
          "bytes": 164685,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: ol01",
        "state": "PASS",
        "actual": {
          "file": "OL-01_solicitud-de-licencia.pdf",
          "bytes": 634775,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dj01",
        "state": "PASS",
        "actual": {
          "file": "DJ-01_cargos-y-horarios.pdf",
          "bytes": 682440,
          "pages": 2,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: note",
        "state": "PASS",
        "actual": {
          "file": "Nota-solicitud-de-licencia.pdf",
          "bytes": 124398,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Guardar y Volver: gestión listada",
        "state": "PASS",
        "actual": "Enfermedad por largo tratamiento · 14/09/2026 al 18/09/2026\nÚltimo paso: Dictamen médico — SIE · Hace instantes\n\tADC TEST - Biblioteca Escolar N° 907 (FICTICIA)\tDocumentación preparada\nGuardado en este dispositivo\t\nContinuar\nMarcar como finalizada\nEliminar"
      },
      {
        "stage": "Marcar finalizada en lista",
        "state": "PASS",
        "actual": "Enfermedad por largo tratamiento · 14/09/2026 al 18/09/2026\nÚltimo paso: Dictamen médico — SIE · Hace instantes\n\tADC TEST - Biblioteca Escolar N° 907 (FICTICIA)\tFinalizada\nGuardado en este dispositivo\t\nRevisar\nReabrir\nEliminar"
      },
      {
        "stage": "Reabrir tras recarga: edición OL-01 conservada",
        "state": "PASS",
        "actual": {
          "expected": "AUDITORIA T061 NO PRESENTAR",
          "obtained": "Enfermedad de largo tratamiento. AUDITORIA T061 NO PRESENTAR"
        }
      },
      {
        "stage": "Recuperación de gestión y perfil intacto",
        "state": "PASS",
        "actual": {
          "id": "29d42618-c0cb-4a4d-ab1c-0e4bb4409c15",
          "sameProfile": true
        }
      }
    ],
    "managementId": "29d42618-c0cb-4a4d-ab1c-0e4bb4409c15",
    "steps": [
      {
        "id": "dl01",
        "kind": "form",
        "formId": "dl01"
      },
      {
        "id": "ol01",
        "kind": "form",
        "formId": "ol01"
      },
      {
        "id": "dj01",
        "kind": "form",
        "formId": "dj01"
      },
      {
        "id": "note",
        "kind": "external-doc",
        "formId": null
      },
      {
        "id": "certificate",
        "kind": "external-doc",
        "formId": null
      },
      {
        "id": "dictamen",
        "kind": "external-step",
        "formId": null
      }
    ],
    "marker": "AUDITORIA T061 NO PRESENTAR"
  },
  {
    "id": "T062",
    "profile": "P09",
    "reason": "Enfermedad o lesión común",
    "variant": "first",
    "state": "BLOCKED",
    "stages": [
      {
        "stage": "Asistente completo y gestión creada",
        "state": "PASS",
        "actual": {
          "id": "illness:1:2026-09-14:2026-09-18",
          "steps": [
            "dl01",
            "ol01",
            "dj01",
            "certificado",
            "dictamen-sie"
          ]
        }
      },
      {
        "stage": "Abrir paso dl01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dl01",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso ol01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado ol01",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso dj01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": [
            "Fecha de alta — 3° 1.ª — Falta completar."
          ]
        }
      },
      {
        "stage": "Preparado/confirmado dj01",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso certificado",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado certificado",
        "state": "PASS",
        "actual": {
          "externalSimulated": true
        }
      },
      {
        "stage": "Abrir paso dictamen-sie",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dictamen-sie",
        "state": "PASS",
        "actual": {
          "externalSimulated": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dl01",
        "state": "PASS",
        "actual": {
          "file": "DL-01_IES-San-Fernando-Rey.pdf",
          "bytes": 164708,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: ol01",
        "state": "PASS",
        "actual": {
          "file": "OL-01_solicitud-de-licencia.pdf",
          "bytes": 634745,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dj01",
        "state": "BLOCKED",
        "actual": "page.waitForFunction: Timeout 6000ms exceeded."
      },
      {
        "stage": "Limitación o error de recorrido",
        "state": "BLOCKED",
        "actual": "locator.click: Timeout 2000ms exceeded."
      }
    ],
    "managementId": "illness:1:2026-09-14:2026-09-18",
    "steps": [
      {
        "id": "dl01",
        "kind": "form",
        "formId": "dl01"
      },
      {
        "id": "ol01",
        "kind": "form",
        "formId": "ol01"
      },
      {
        "id": "dj01",
        "kind": "form",
        "formId": "dj01"
      },
      {
        "id": "certificado",
        "kind": "external-doc"
      },
      {
        "id": "dictamen-sie",
        "kind": "external-step"
      }
    ],
    "marker": "AUDITORIA T062 NO PRESENTAR"
  },
  {
    "id": "T063",
    "profile": "P09",
    "reason": "Inasistencias (justificada)",
    "variant": "first",
    "state": "PASS",
    "stages": [
      {
        "stage": "Asistente completo y gestión creada",
        "state": "PASS",
        "actual": {
          "id": "tra01:Inasistencias (justificada):1:2026-09-14",
          "steps": [
            "dl01"
          ]
        }
      },
      {
        "stage": "Abrir paso dl01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dl01",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dl01",
        "state": "PASS",
        "actual": {
          "file": "DL-01_IES-San-Fernando-Rey.pdf",
          "bytes": 164717,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Guardar y Volver: gestión listada",
        "state": "PASS",
        "actual": "Inasistencias (justificada) · 14/09/2026\nÚltimo paso: DL-01 · Hace instantes\n\tIES \"San Fernando Rey\"\tDocumentación preparada\nGuardado en este dispositivo\t\nContinuar\nMarcar como finalizada\nEliminar"
      },
      {
        "stage": "Marcar finalizada en lista",
        "state": "PASS",
        "actual": "Inasistencias (justificada) · 14/09/2026\nÚltimo paso: DL-01 · Hace instantes\n\tIES \"San Fernando Rey\"\tFinalizada\nGuardado en este dispositivo\t\nRevisar\nReabrir\nEliminar"
      },
      {
        "stage": "Recuperación de gestión y perfil intacto",
        "state": "PASS",
        "actual": {
          "id": "tra01:Inasistencias (justificada):1:2026-09-14",
          "steps": [
            {
              "id": "dl01",
              "done": true,
              "state": "Preparado"
            }
          ],
          "sameProfile": true
        }
      }
    ],
    "managementId": "tra01:Inasistencias (justificada):1:2026-09-14",
    "steps": [
      {
        "id": "dl01",
        "kind": "form",
        "formId": "dl01"
      }
    ]
  },
  {
    "id": "T064",
    "profile": "P09",
    "reason": "Exámenes",
    "variant": "first",
    "state": "PASS",
    "stages": [
      {
        "stage": "Asistente completo y gestión creada",
        "state": "PASS",
        "actual": {
          "id": "tra01:Exámenes:1:first",
          "steps": [
            "nota-examen",
            "dl01",
            "ol01",
            "dj02",
            "constancia-examen"
          ]
        }
      },
      {
        "stage": "Abrir paso nota-examen",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado nota-examen",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso dl01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dl01",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso ol01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado ol01",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso dj02",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dj02",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso constancia-examen",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado constancia-examen",
        "state": "PASS",
        "actual": {
          "externalSimulated": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: nota-examen",
        "state": "PASS",
        "actual": {
          "file": "Nota-solicitud-licencia-examenes.pdf",
          "bytes": 113046,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dl01",
        "state": "PASS",
        "actual": {
          "file": "DL-01_IES-San-Fernando-Rey.pdf",
          "bytes": 164694,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: ol01",
        "state": "PASS",
        "actual": {
          "file": "OL-01_solicitud-de-licencia.pdf",
          "bytes": 634727,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dj02",
        "state": "PASS",
        "actual": {
          "file": "DJ-02_declaracion-jurada-licencias.pdf",
          "bytes": 80325,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Guardar y Volver: gestión listada",
        "state": "PASS",
        "actual": "Exámenes · 14/09/2026 al 18/09/2026\nÚltimo paso: DJ-02 · Hace instantes\n\tIES \"San Fernando Rey\"\tDocumentación preparada\nGuardado en este dispositivo\t\nContinuar\nMarcar como finalizada\nEliminar"
      },
      {
        "stage": "Marcar finalizada en lista",
        "state": "PASS",
        "actual": "Exámenes · 14/09/2026 al 18/09/2026\nÚltimo paso: DJ-02 · Hace instantes\n\tIES \"San Fernando Rey\"\tFinalizada\nGuardado en este dispositivo\t\nRevisar\nReabrir\nEliminar"
      },
      {
        "stage": "Reabrir tras recarga: edición OL-01 conservada",
        "state": "PASS",
        "actual": {
          "expected": "AUDITORIA T064 NO PRESENTAR",
          "obtained": "Exámenes. AUDITORIA T064 NO PRESENTAR"
        }
      },
      {
        "stage": "Recuperación de gestión y perfil intacto",
        "state": "PASS",
        "actual": {
          "id": "tra01:Exámenes:1:first",
          "steps": [
            {
              "id": "nota-examen",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "dl01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "ol01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "dj02",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "constancia-examen",
              "done": true,
              "state": "Confirmado por el docente"
            }
          ],
          "sameProfile": true
        }
      }
    ],
    "managementId": "tra01:Exámenes:1:first",
    "steps": [
      {
        "id": "nota-examen",
        "kind": "form",
        "formId": "nota-examen"
      },
      {
        "id": "dl01",
        "kind": "form",
        "formId": "dl01"
      },
      {
        "id": "ol01",
        "kind": "form",
        "formId": "ol01"
      },
      {
        "id": "dj02",
        "kind": "form",
        "formId": "dj02"
      },
      {
        "id": "constancia-examen",
        "kind": "external-doc"
      }
    ],
    "marker": "AUDITORIA T064 NO PRESENTAR"
  },
  {
    "id": "T065",
    "profile": "P09",
    "reason": "Duelo",
    "variant": "first",
    "state": "PASS",
    "stages": [
      {
        "stage": "Asistente completo y gestión creada",
        "state": "PASS",
        "actual": {
          "id": "tra01:Duelo:1:first",
          "steps": [
            "nota-duelo",
            "dl01",
            "dj02",
            "certificado-defuncion"
          ]
        }
      },
      {
        "stage": "Abrir paso nota-duelo",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado nota-duelo",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso dl01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dl01",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso dj02",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dj02",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso certificado-defuncion",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado certificado-defuncion",
        "state": "PASS",
        "actual": {
          "externalSimulated": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: nota-duelo",
        "state": "PASS",
        "actual": {
          "file": "Nota-solicitud-licencia-duelo.pdf",
          "bytes": 3649,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dl01",
        "state": "PASS",
        "actual": {
          "file": "DL-01_IES-San-Fernando-Rey.pdf",
          "bytes": 164685,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dj02",
        "state": "PASS",
        "actual": {
          "file": "DJ-02_declaracion-jurada-licencias.pdf",
          "bytes": 80325,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Guardar y Volver: gestión listada",
        "state": "PASS",
        "actual": "Duelo · 14/09/2026 al 15/09/2026\nÚltimo paso: DJ-02 · Hace instantes\n\tIES \"San Fernando Rey\"\tDocumentación preparada\nGuardado en este dispositivo\t\nContinuar\nMarcar como finalizada\nEliminar"
      },
      {
        "stage": "Marcar finalizada en lista",
        "state": "PASS",
        "actual": "Duelo · 14/09/2026 al 15/09/2026\nÚltimo paso: DJ-02 · Hace instantes\n\tIES \"San Fernando Rey\"\tFinalizada\nGuardado en este dispositivo\t\nRevisar\nReabrir\nEliminar"
      },
      {
        "stage": "Recuperación de gestión y perfil intacto",
        "state": "PASS",
        "actual": {
          "id": "tra01:Duelo:1:first",
          "steps": [
            {
              "id": "nota-duelo",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "dl01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "dj02",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "certificado-defuncion",
              "done": true,
              "state": "Confirmado por el docente"
            }
          ],
          "sameProfile": true
        }
      }
    ],
    "managementId": "tra01:Duelo:1:first",
    "steps": [
      {
        "id": "nota-duelo",
        "kind": "form",
        "formId": "nota-duelo"
      },
      {
        "id": "dl01",
        "kind": "form",
        "formId": "dl01"
      },
      {
        "id": "dj02",
        "kind": "form",
        "formId": "dj02"
      },
      {
        "id": "certificado-defuncion",
        "kind": "external-doc"
      }
    ]
  },
  {
    "id": "T066",
    "profile": "P09",
    "reason": "Enfermedad de un miembro del grupo familiar",
    "variant": "first",
    "state": "PASS",
    "stages": [
      {
        "stage": "Asistente completo y gestión creada",
        "state": "PASS",
        "actual": {
          "id": "tra01:Enfermedad de un miembro del grupo familiar:1:first",
          "steps": [
            "ol01",
            "certificado-familiar",
            "vinculo-familiar",
            "gestion-sie"
          ]
        }
      },
      {
        "stage": "Abrir paso ol01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": [
            "Completá Desde.",
            "Completá Hasta inclusive.",
            "Completá Apellido del pariente.",
            "Completá Nombres del pariente.",
            "Completá DNI del pariente.",
            "Completá Sexo del pariente: Masculino.",
            "Completá Domicilio del pariente.",
            "Completá Parentesco.",
            "Completá la fecha de presentación; podés usar el calendario."
          ]
        }
      },
      {
        "stage": "Preparado/confirmado ol01",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso certificado-familiar",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado certificado-familiar",
        "state": "PASS",
        "actual": {
          "externalSimulated": true
        }
      },
      {
        "stage": "Abrir paso vinculo-familiar",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado vinculo-familiar",
        "state": "PASS",
        "actual": {
          "externalSimulated": true
        }
      },
      {
        "stage": "Abrir paso gestion-sie",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado gestion-sie",
        "state": "PASS",
        "actual": {
          "externalSimulated": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: ol01",
        "state": "PASS",
        "actual": {
          "file": "OL-01_solicitud-de-licencia.pdf",
          "bytes": 634878,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Guardar y Volver: gestión listada",
        "state": "PASS",
        "actual": "Enfermedad de un miembro del grupo familiar\nÚltimo paso: OL-01 · Hace instantes\n\tIES \"San Fernando Rey\"\tDocumentación preparada\nGuardado en este dispositivo\t\nContinuar\nMarcar como finalizada\nEliminar"
      },
      {
        "stage": "Marcar finalizada en lista",
        "state": "PASS",
        "actual": "Enfermedad de un miembro del grupo familiar\nÚltimo paso: OL-01 · Hace instantes\n\tIES \"San Fernando Rey\"\tFinalizada\nGuardado en este dispositivo\t\nRevisar\nReabrir\nEliminar"
      },
      {
        "stage": "Reabrir tras recarga: edición OL-01 conservada",
        "state": "PASS",
        "actual": {
          "expected": "AUDITORIA T066 NO PRESENTAR",
          "obtained": "Enfermedad de un miembro del grupo familiar. AUDITORIA T066 NO PRESENTAR"
        }
      },
      {
        "stage": "Recuperación de gestión y perfil intacto",
        "state": "PASS",
        "actual": {
          "id": "tra01:Enfermedad de un miembro del grupo familiar:1:first",
          "steps": [
            {
              "id": "ol01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "certificado-familiar",
              "done": true,
              "state": "Confirmado por el docente"
            },
            {
              "id": "vinculo-familiar",
              "done": true,
              "state": "Confirmado por el docente"
            },
            {
              "id": "gestion-sie",
              "done": true,
              "state": "Confirmado por el docente"
            }
          ],
          "sameProfile": true
        }
      }
    ],
    "managementId": "tra01:Enfermedad de un miembro del grupo familiar:1:first",
    "steps": [
      {
        "id": "ol01",
        "kind": "form",
        "formId": "ol01"
      },
      {
        "id": "certificado-familiar",
        "kind": "external-doc"
      },
      {
        "id": "vinculo-familiar",
        "kind": "external-doc"
      },
      {
        "id": "gestion-sie",
        "kind": "external-step"
      }
    ],
    "marker": "AUDITORIA T066 NO PRESENTAR"
  },
  {
    "id": "T067",
    "profile": "P09",
    "reason": "Prórroga de licencia por razones de salud",
    "variant": "first",
    "state": "BLOCKED",
    "stages": [
      {
        "stage": "Asistente completo y gestión creada",
        "state": "PASS",
        "actual": {
          "id": "tra01:Prórroga de licencia por razones de salud:1:first",
          "steps": [
            "nota-pedido",
            "ol01",
            "dj01",
            "dj02",
            "historia-clinica",
            "dictamen-junta"
          ]
        }
      },
      {
        "stage": "Abrir paso nota-pedido",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado nota-pedido",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso ol01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": [
            "Encuadre pendiente de verificar: Rector · Titular.",
            "Completá Desde.",
            "Completá Hasta inclusive.",
            "Completá Ley N.º.",
            "Completá Artículo N.º.",
            "Completá Descripción.",
            "Completá la fecha de presentación; podés usar el calendario."
          ]
        }
      },
      {
        "stage": "Preparado/confirmado ol01",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso dj01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": [
            "Fecha de alta — 3° 1.ª — Falta completar."
          ]
        }
      },
      {
        "stage": "Preparado/confirmado dj01",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso dj02",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dj02",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso historia-clinica",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado historia-clinica",
        "state": "PASS",
        "actual": {
          "externalSimulated": true
        }
      },
      {
        "stage": "Abrir paso dictamen-junta",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dictamen-junta",
        "state": "PASS",
        "actual": {
          "externalSimulated": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: nota-pedido",
        "state": "PASS",
        "actual": {
          "file": "Nota-pedido-de-licencia.pdf",
          "bytes": 998,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: ol01",
        "state": "BLOCKED",
        "actual": {
          "blocked": true,
          "message": "No se pudo descargar: Completá en OL-01: Encuadre pendiente de verificar: Rector · Titular., Completá Ley N.º., Completá Artículo N.º."
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dj01",
        "state": "BLOCKED",
        "actual": "page.waitForFunction: Timeout 6000ms exceeded."
      },
      {
        "stage": "Descarga PDF por interfaz: dj02",
        "state": "BLOCKED",
        "actual": "locator.click: Timeout 2000ms exceeded."
      },
      {
        "stage": "Limitación o error de recorrido",
        "state": "BLOCKED",
        "actual": "locator.click: Timeout 2000ms exceeded."
      }
    ],
    "managementId": "tra01:Prórroga de licencia por razones de salud:1:first",
    "steps": [
      {
        "id": "nota-pedido",
        "kind": "form",
        "formId": "nota-pedido"
      },
      {
        "id": "ol01",
        "kind": "form",
        "formId": "ol01"
      },
      {
        "id": "dj01",
        "kind": "form",
        "formId": "dj01"
      },
      {
        "id": "dj02",
        "kind": "form",
        "formId": "dj02"
      },
      {
        "id": "historia-clinica",
        "kind": "external-doc"
      },
      {
        "id": "dictamen-junta",
        "kind": "external-step"
      }
    ],
    "noteMarker": "NOTA DE AUDITORIA T067",
    "marker": "AUDITORIA T067 NO PRESENTAR"
  },
  {
    "id": "T068",
    "profile": "P09",
    "reason": "Enfermedad de largo tratamiento",
    "variant": "first",
    "state": "BLOCKED",
    "stages": [
      {
        "stage": "Asistente completo y gestión creada",
        "state": "PASS",
        "actual": {
          "id": "482fa36b-3438-44de-a41e-7307afd20ade",
          "steps": [
            "dl01",
            "ol01",
            "dj01",
            "note",
            "certificate",
            "dictamen"
          ]
        }
      },
      {
        "stage": "Abrir paso dl01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dl01",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso ol01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado ol01",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso dj01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": [
            "Fecha de alta — 3° 1.ª — Falta completar."
          ]
        }
      },
      {
        "stage": "Preparado/confirmado dj01",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso note",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado note",
        "state": "PASS",
        "actual": {
          "externalSimulated": true
        }
      },
      {
        "stage": "Abrir paso certificate",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado certificate",
        "state": "PASS",
        "actual": {
          "externalSimulated": true
        }
      },
      {
        "stage": "Abrir paso dictamen",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dictamen",
        "state": "PASS",
        "actual": {
          "externalSimulated": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dl01:1",
        "state": "PASS",
        "actual": {
          "file": "DL-01_IES-San-Fernando-Rey.pdf",
          "bytes": 164709,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: ol01",
        "state": "PASS",
        "actual": {
          "file": "OL-01_solicitud-de-licencia.pdf",
          "bytes": 634745,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dj01",
        "state": "BLOCKED",
        "actual": "page.waitForFunction: Timeout 6000ms exceeded."
      },
      {
        "stage": "Aviso DJ-01 y cancelación sin forzar salida",
        "state": "PASS",
        "actual": "Verificá esta información antes de continuar\n\nEncontramos datos que necesitan revisión en tu declaración jurada. Podés ir a corregirlos o continuar con los datos actuales.\n\nFecha de alta — 3° 1.ª — Falta completar.\nCorregir\nIr a corregir\nContinuar\nCancelar"
      },
      {
        "stage": "Descarga PDF por interfaz: note",
        "state": "PASS",
        "actual": {
          "file": "Nota-solicitud-de-licencia.pdf",
          "bytes": 124384,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Guardar y Volver: gestión listada",
        "state": "PASS",
        "actual": "Enfermedad por largo tratamiento · 14/09/2026 al 18/09/2026\nÚltimo paso: Dictamen médico — SIE · Hace instantes\n\tIES \"San Fernando Rey\"\tDocumentación preparada\nGuardado en este dispositivo\t\nContinuar\nMarcar como finalizada\nEliminar"
      },
      {
        "stage": "Marcar finalizada en lista",
        "state": "PASS",
        "actual": "Enfermedad por largo tratamiento · 14/09/2026 al 18/09/2026\nÚltimo paso: Dictamen médico — SIE · Hace instantes\n\tIES \"San Fernando Rey\"\tFinalizada\nGuardado en este dispositivo\t\nRevisar\nReabrir\nEliminar"
      },
      {
        "stage": "Reabrir tras recarga: edición OL-01 conservada",
        "state": "PASS",
        "actual": {
          "expected": "AUDITORIA T068 NO PRESENTAR",
          "obtained": "Enfermedad de largo tratamiento. AUDITORIA T068 NO PRESENTAR"
        }
      },
      {
        "stage": "Recuperación de gestión y perfil intacto",
        "state": "PASS",
        "actual": {
          "id": "482fa36b-3438-44de-a41e-7307afd20ade",
          "sameProfile": true
        }
      }
    ],
    "managementId": "482fa36b-3438-44de-a41e-7307afd20ade",
    "steps": [
      {
        "id": "dl01",
        "kind": "form",
        "formId": "dl01"
      },
      {
        "id": "ol01",
        "kind": "form",
        "formId": "ol01"
      },
      {
        "id": "dj01",
        "kind": "form",
        "formId": "dj01"
      },
      {
        "id": "note",
        "kind": "external-doc",
        "formId": null
      },
      {
        "id": "certificate",
        "kind": "external-doc",
        "formId": null
      },
      {
        "id": "dictamen",
        "kind": "external-step",
        "formId": null
      }
    ],
    "marker": "AUDITORIA T068 NO PRESENTAR"
  },
  {
    "id": "T069",
    "profile": "P10",
    "reason": "Enfermedad o lesión común",
    "variant": "first",
    "state": "BLOCKED",
    "stages": [
      {
        "stage": "Asistente completo y gestión creada",
        "state": "PASS",
        "actual": {
          "id": "illness:1:2026-09-14:2026-09-18",
          "steps": [
            {
              "id": "dl01",
              "kind": "form",
              "formId": "dl01"
            },
            {
              "id": "ol01",
              "kind": "form",
              "formId": "ol01"
            },
            {
              "id": "dj01",
              "kind": "form",
              "formId": "dj01"
            },
            {
              "id": "certificado",
              "kind": "external-doc"
            },
            {
              "id": "dictamen-sie",
              "kind": "external-step"
            }
          ]
        }
      },
      {
        "stage": "Abrir paso dl01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dl01",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso ol01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado ol01",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso dj01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": [],
          "conflicts": [
            {
              "type": "overlap",
              "minutes": 40
            },
            {
              "type": "overlap",
              "minutes": 40
            }
          ]
        }
      },
      {
        "stage": "Preparado/confirmado dj01",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso certificado",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado certificado",
        "state": "PASS",
        "actual": {
          "externalSimulated": true
        }
      },
      {
        "stage": "Abrir paso dictamen-sie",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dictamen-sie",
        "state": "PASS",
        "actual": {
          "externalSimulated": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dl01",
        "state": "PASS",
        "actual": {
          "file": "DL-01_EES-N-150-Carlos-A-Zamudio.pdf",
          "bytes": 164750,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: ol01",
        "state": "PASS",
        "actual": {
          "file": "OL-01_solicitud-de-licencia.pdf",
          "bytes": 634915,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dj01",
        "state": "PASS",
        "actual": {
          "file": "DJ-01_cargos-y-horarios.pdf",
          "bytes": 684268,
          "pages": 2,
          "identity": true
        }
      },
      {
        "stage": "Guardar y Volver: gestión listada",
        "state": "PASS",
        "actual": "Enfermedad o lesión común · 14/09/2026 al 18/09/2026\nÚltimo paso: DJ-01 · Hace instantes\n\tEES N°150 \"Carlos A. Zamudio\"\tDocumentación preparada\nGuardado en este dispositivo\t\nContinuar\nMarcar como finalizada\nEliminar"
      },
      {
        "stage": "Marcar finalizada en lista",
        "state": "PASS",
        "actual": "Enfermedad o lesión común · 14/09/2026 al 18/09/2026\nÚltimo paso: DJ-01 · Hace instantes\n\tEES N°150 \"Carlos A. Zamudio\"\tFinalizada\nGuardado en este dispositivo\t\nRevisar\nReabrir\nEliminar"
      },
      {
        "stage": "Limitación o error de recorrido",
        "state": "BLOCKED",
        "actual": "page.reload: Timeout 2000ms exceeded."
      }
    ],
    "managementId": "illness:1:2026-09-14:2026-09-18",
    "steps": [
      {
        "id": "dl01",
        "kind": "form",
        "formId": "dl01"
      },
      {
        "id": "ol01",
        "kind": "form",
        "formId": "ol01"
      },
      {
        "id": "dj01",
        "kind": "form",
        "formId": "dj01"
      },
      {
        "id": "certificado",
        "kind": "external-doc"
      },
      {
        "id": "dictamen-sie",
        "kind": "external-step"
      }
    ],
    "marker": "AUDITORIA T069 NO PRESENTAR"
  },
  {
    "id": "T070",
    "profile": "P10",
    "reason": "Inasistencias (justificada)",
    "variant": "first",
    "state": "PASS",
    "stages": [
      {
        "stage": "Asistente completo y gestión creada",
        "state": "PASS",
        "actual": {
          "id": "tra01:Inasistencias (justificada):1:2026-09-14",
          "steps": [
            {
              "id": "dl01",
              "kind": "form",
              "formId": "dl01"
            }
          ]
        }
      },
      {
        "stage": "Abrir paso dl01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dl01",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dl01",
        "state": "PASS",
        "actual": {
          "file": "DL-01_EES-N-150-Carlos-A-Zamudio.pdf",
          "bytes": 164756,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Guardar y Volver: gestión listada",
        "state": "PASS",
        "actual": "Inasistencias (justificada) · 14/09/2026\nÚltimo paso: DL-01 · Hace instantes\n\tEES N°150 \"Carlos A. Zamudio\"\tDocumentación preparada\nGuardado en este dispositivo\t\nContinuar\nMarcar como finalizada\nEliminar"
      },
      {
        "stage": "Marcar finalizada en lista",
        "state": "PASS",
        "actual": "Inasistencias (justificada) · 14/09/2026\nÚltimo paso: DL-01 · Hace instantes\n\tEES N°150 \"Carlos A. Zamudio\"\tFinalizada\nGuardado en este dispositivo\t\nRevisar\nReabrir\nEliminar"
      },
      {
        "stage": "Recuperación de gestión y perfil intacto",
        "state": "PASS",
        "actual": {
          "id": "tra01:Inasistencias (justificada):1:2026-09-14",
          "steps": [
            {
              "id": "dl01",
              "done": true,
              "state": "Preparado"
            }
          ],
          "sameProfile": true
        }
      }
    ],
    "managementId": "tra01:Inasistencias (justificada):1:2026-09-14",
    "steps": [
      {
        "id": "dl01",
        "kind": "form",
        "formId": "dl01"
      }
    ]
  },
  {
    "id": "T071",
    "profile": "P10",
    "reason": "Exámenes",
    "variant": "first",
    "state": "PASS",
    "stages": [
      {
        "stage": "Asistente completo y gestión creada",
        "state": "PASS",
        "actual": {
          "id": "tra01:Exámenes:1:first",
          "steps": [
            {
              "id": "nota-examen",
              "kind": "form",
              "formId": "nota-examen"
            },
            {
              "id": "dl01",
              "kind": "form",
              "formId": "dl01"
            },
            {
              "id": "ol01",
              "kind": "form",
              "formId": "ol01"
            },
            {
              "id": "dj02",
              "kind": "form",
              "formId": "dj02"
            },
            {
              "id": "constancia-examen",
              "kind": "external-doc"
            }
          ]
        }
      },
      {
        "stage": "Abrir paso nota-examen",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado nota-examen",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso dl01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dl01",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso ol01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado ol01",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso dj02",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dj02",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso constancia-examen",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado constancia-examen",
        "state": "PASS",
        "actual": {
          "externalSimulated": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: nota-examen",
        "state": "PASS",
        "actual": {
          "file": "Nota-solicitud-licencia-examenes.pdf",
          "bytes": 113051,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dl01",
        "state": "PASS",
        "actual": {
          "file": "DL-01_EES-N-150-Carlos-A-Zamudio.pdf",
          "bytes": 164733,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: ol01",
        "state": "PASS",
        "actual": {
          "file": "OL-01_solicitud-de-licencia.pdf",
          "bytes": 634899,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dj02",
        "state": "PASS",
        "actual": {
          "file": "DJ-02_declaracion-jurada-licencias.pdf",
          "bytes": 80322,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Guardar y Volver: gestión listada",
        "state": "PASS",
        "actual": "Exámenes · 14/09/2026 al 18/09/2026\nÚltimo paso: DJ-02 · Hace instantes\n\tEES N°150 \"Carlos A. Zamudio\"\tDocumentación preparada\nGuardado en este dispositivo\t\nContinuar\nMarcar como finalizada\nEliminar"
      },
      {
        "stage": "Marcar finalizada en lista",
        "state": "PASS",
        "actual": "Exámenes · 14/09/2026 al 18/09/2026\nÚltimo paso: DJ-02 · Hace instantes\n\tEES N°150 \"Carlos A. Zamudio\"\tFinalizada\nGuardado en este dispositivo\t\nRevisar\nReabrir\nEliminar"
      },
      {
        "stage": "Reabrir tras recarga: edición OL-01 conservada",
        "state": "PASS",
        "actual": {
          "expected": "AUDITORIA T071 NO PRESENTAR",
          "obtained": "Exámenes. AUDITORIA T071 NO PRESENTAR"
        }
      },
      {
        "stage": "Recuperación de gestión y perfil intacto",
        "state": "PASS",
        "actual": {
          "id": "tra01:Exámenes:1:first",
          "steps": [
            {
              "id": "nota-examen",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "dl01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "ol01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "dj02",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "constancia-examen",
              "done": true,
              "state": "Confirmado por el docente"
            }
          ],
          "sameProfile": true
        }
      }
    ],
    "managementId": "tra01:Exámenes:1:first",
    "steps": [
      {
        "id": "nota-examen",
        "kind": "form",
        "formId": "nota-examen"
      },
      {
        "id": "dl01",
        "kind": "form",
        "formId": "dl01"
      },
      {
        "id": "ol01",
        "kind": "form",
        "formId": "ol01"
      },
      {
        "id": "dj02",
        "kind": "form",
        "formId": "dj02"
      },
      {
        "id": "constancia-examen",
        "kind": "external-doc"
      }
    ],
    "marker": "AUDITORIA T071 NO PRESENTAR"
  },
  {
    "id": "T072",
    "profile": "P10",
    "reason": "Duelo",
    "variant": "first",
    "state": "PASS",
    "stages": [
      {
        "stage": "Asistente completo y gestión creada",
        "state": "PASS",
        "actual": {
          "id": "tra01:Duelo:1:first",
          "steps": [
            {
              "id": "nota-duelo",
              "kind": "form",
              "formId": "nota-duelo"
            },
            {
              "id": "dl01",
              "kind": "form",
              "formId": "dl01"
            },
            {
              "id": "dj02",
              "kind": "form",
              "formId": "dj02"
            },
            {
              "id": "certificado-defuncion",
              "kind": "external-doc"
            }
          ]
        }
      },
      {
        "stage": "Abrir paso nota-duelo",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado nota-duelo",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso dl01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dl01",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso dj02",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dj02",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso certificado-defuncion",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado certificado-defuncion",
        "state": "PASS",
        "actual": {
          "externalSimulated": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: nota-duelo",
        "state": "PASS",
        "actual": {
          "file": "Nota-solicitud-licencia-duelo.pdf",
          "bytes": 3948,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dl01",
        "state": "PASS",
        "actual": {
          "file": "DL-01_EES-N-150-Carlos-A-Zamudio.pdf",
          "bytes": 164725,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dj02",
        "state": "PASS",
        "actual": {
          "file": "DJ-02_declaracion-jurada-licencias.pdf",
          "bytes": 80322,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Guardar y Volver: gestión listada",
        "state": "PASS",
        "actual": "Duelo · 14/09/2026 al 15/09/2026\nÚltimo paso: DJ-02 · Hace instantes\n\tEES N°150 \"Carlos A. Zamudio\"\tDocumentación preparada\nGuardado en este dispositivo\t\nContinuar\nMarcar como finalizada\nEliminar"
      },
      {
        "stage": "Marcar finalizada en lista",
        "state": "PASS",
        "actual": "Duelo · 14/09/2026 al 15/09/2026\nÚltimo paso: DJ-02 · Hace instantes\n\tEES N°150 \"Carlos A. Zamudio\"\tFinalizada\nGuardado en este dispositivo\t\nRevisar\nReabrir\nEliminar"
      },
      {
        "stage": "Recuperación de gestión y perfil intacto",
        "state": "PASS",
        "actual": {
          "id": "tra01:Duelo:1:first",
          "steps": [
            {
              "id": "nota-duelo",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "dl01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "dj02",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "certificado-defuncion",
              "done": true,
              "state": "Confirmado por el docente"
            }
          ],
          "sameProfile": true
        }
      }
    ],
    "managementId": "tra01:Duelo:1:first",
    "steps": [
      {
        "id": "nota-duelo",
        "kind": "form",
        "formId": "nota-duelo"
      },
      {
        "id": "dl01",
        "kind": "form",
        "formId": "dl01"
      },
      {
        "id": "dj02",
        "kind": "form",
        "formId": "dj02"
      },
      {
        "id": "certificado-defuncion",
        "kind": "external-doc"
      }
    ]
  },
  {
    "id": "T073",
    "profile": "P10",
    "reason": "Enfermedad de un miembro del grupo familiar",
    "variant": "first",
    "state": "PASS",
    "stages": [
      {
        "stage": "Asistente completo y gestión creada",
        "state": "PASS",
        "actual": {
          "id": "tra01:Enfermedad de un miembro del grupo familiar:1:first",
          "steps": [
            {
              "id": "ol01",
              "kind": "form",
              "formId": "ol01"
            },
            {
              "id": "certificado-familiar",
              "kind": "external-doc"
            },
            {
              "id": "vinculo-familiar",
              "kind": "external-doc"
            },
            {
              "id": "gestion-sie",
              "kind": "external-step"
            }
          ]
        }
      },
      {
        "stage": "Abrir paso ol01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": [
            "Completá Desde.",
            "Completá Hasta inclusive.",
            "Completá Apellido del pariente.",
            "Completá Nombres del pariente.",
            "Completá DNI del pariente.",
            "Completá Sexo del pariente: Masculino.",
            "Completá Domicilio del pariente.",
            "Completá Parentesco.",
            "Completá la fecha de presentación; podés usar el calendario."
          ]
        }
      },
      {
        "stage": "Preparado/confirmado ol01",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso certificado-familiar",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado certificado-familiar",
        "state": "PASS",
        "actual": {
          "externalSimulated": true
        }
      },
      {
        "stage": "Abrir paso vinculo-familiar",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado vinculo-familiar",
        "state": "PASS",
        "actual": {
          "externalSimulated": true
        }
      },
      {
        "stage": "Abrir paso gestion-sie",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado gestion-sie",
        "state": "PASS",
        "actual": {
          "externalSimulated": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: ol01",
        "state": "PASS",
        "actual": {
          "file": "OL-01_solicitud-de-licencia.pdf",
          "bytes": 634945,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Guardar y Volver: gestión listada",
        "state": "PASS",
        "actual": "Enfermedad de un miembro del grupo familiar\nÚltimo paso: OL-01 · Hace instantes\n\tEES N°150 \"Carlos A. Zamudio\"\tDocumentación preparada\nGuardado en este dispositivo\t\nContinuar\nMarcar como finalizada\nEliminar"
      },
      {
        "stage": "Marcar finalizada en lista",
        "state": "PASS",
        "actual": "Enfermedad de un miembro del grupo familiar\nÚltimo paso: OL-01 · Hace instantes\n\tEES N°150 \"Carlos A. Zamudio\"\tFinalizada\nGuardado en este dispositivo\t\nRevisar\nReabrir\nEliminar"
      },
      {
        "stage": "Reabrir tras recarga: edición OL-01 conservada",
        "state": "PASS",
        "actual": {
          "expected": "AUDITORIA T073 NO PRESENTAR",
          "obtained": "Enfermedad de un miembro del grupo familiar. AUDITORIA T073 NO PRESENTAR"
        }
      },
      {
        "stage": "Recuperación de gestión y perfil intacto",
        "state": "PASS",
        "actual": {
          "id": "tra01:Enfermedad de un miembro del grupo familiar:1:first",
          "steps": [
            {
              "id": "ol01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "certificado-familiar",
              "done": true,
              "state": "Confirmado por el docente"
            },
            {
              "id": "vinculo-familiar",
              "done": true,
              "state": "Confirmado por el docente"
            },
            {
              "id": "gestion-sie",
              "done": true,
              "state": "Confirmado por el docente"
            }
          ],
          "sameProfile": true
        }
      }
    ],
    "managementId": "tra01:Enfermedad de un miembro del grupo familiar:1:first",
    "steps": [
      {
        "id": "ol01",
        "kind": "form",
        "formId": "ol01"
      },
      {
        "id": "certificado-familiar",
        "kind": "external-doc"
      },
      {
        "id": "vinculo-familiar",
        "kind": "external-doc"
      },
      {
        "id": "gestion-sie",
        "kind": "external-step"
      }
    ],
    "marker": "AUDITORIA T073 NO PRESENTAR"
  },
  {
    "id": "T074",
    "profile": "P10",
    "reason": "Prórroga de licencia por razones de salud",
    "variant": "first",
    "state": "BLOCKED",
    "stages": [
      {
        "stage": "Asistente completo y gestión creada",
        "state": "PASS",
        "actual": {
          "id": "tra01:Prórroga de licencia por razones de salud:1:first",
          "steps": [
            {
              "id": "nota-pedido",
              "kind": "form",
              "formId": "nota-pedido"
            },
            {
              "id": "ol01",
              "kind": "form",
              "formId": "ol01"
            },
            {
              "id": "dj01",
              "kind": "form",
              "formId": "dj01"
            },
            {
              "id": "dj02",
              "kind": "form",
              "formId": "dj02"
            },
            {
              "id": "historia-clinica",
              "kind": "external-doc"
            },
            {
              "id": "dictamen-junta",
              "kind": "external-step"
            }
          ]
        }
      },
      {
        "stage": "Abrir paso nota-pedido",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado nota-pedido",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso ol01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": [
            "Encuadre pendiente de verificar: Lengua Extranjera Inglés · 3° 1.ª · Titular.",
            "Completá Desde.",
            "Completá Hasta inclusive.",
            "Completá Ley N.º.",
            "Completá Artículo N.º.",
            "Completá Descripción.",
            "Completá la fecha de presentación; podés usar el calendario."
          ]
        }
      },
      {
        "stage": "Preparado/confirmado ol01",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso dj01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": [],
          "conflicts": [
            {
              "type": "overlap",
              "minutes": 40
            },
            {
              "type": "overlap",
              "minutes": 40
            }
          ]
        }
      },
      {
        "stage": "Preparado/confirmado dj01",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso dj02",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dj02",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso historia-clinica",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado historia-clinica",
        "state": "PASS",
        "actual": {
          "externalSimulated": true
        }
      },
      {
        "stage": "Abrir paso dictamen-junta",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dictamen-junta",
        "state": "PASS",
        "actual": {
          "externalSimulated": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: nota-pedido",
        "state": "PASS",
        "actual": {
          "file": "Nota-pedido-de-licencia.pdf",
          "bytes": 1001,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: ol01",
        "state": "BLOCKED",
        "actual": {
          "blocked": true,
          "message": "No se pudo descargar: Completá en OL-01: Encuadre pendiente de verificar: Lengua Extranjera Inglés · 3° 1.ª · Titular., Completá Ley N.º., Completá Artículo N.º."
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dj01",
        "state": "PASS",
        "actual": {
          "file": "DJ-01_cargos-y-horarios.pdf",
          "bytes": 684268,
          "pages": 2,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dj02",
        "state": "PASS",
        "actual": {
          "file": "DJ-02_declaracion-jurada-licencias.pdf",
          "bytes": 80322,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Guardar y Volver: gestión listada",
        "state": "PASS",
        "actual": "Prórroga de licencia por razones de salud\nÚltimo paso: DJ-02 · Hace instantes\n\tEES N°150 \"Carlos A. Zamudio\"\tDocumentación preparada\nGuardado en este dispositivo\t\nContinuar\nMarcar como finalizada\nEliminar"
      },
      {
        "stage": "Marcar finalizada en lista",
        "state": "PASS",
        "actual": "Prórroga de licencia por razones de salud\nÚltimo paso: DJ-02 · Hace instantes\n\tEES N°150 \"Carlos A. Zamudio\"\tFinalizada\nGuardado en este dispositivo\t\nRevisar\nReabrir\nEliminar"
      },
      {
        "stage": "Reabrir tras recarga: edición OL-01 conservada",
        "state": "PASS",
        "actual": {
          "expected": "AUDITORIA T074 NO PRESENTAR",
          "obtained": "Prórroga de licencia por razones de salud. AUDITORIA T074 NO PRESENTAR"
        }
      },
      {
        "stage": "Recuperación de gestión y perfil intacto",
        "state": "PASS",
        "actual": {
          "id": "tra01:Prórroga de licencia por razones de salud:1:first",
          "steps": [
            {
              "id": "nota-pedido",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "ol01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "dj01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "dj02",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "historia-clinica",
              "done": true,
              "state": "Confirmado por el docente"
            },
            {
              "id": "dictamen-junta",
              "done": true,
              "state": "Confirmado por el docente"
            }
          ],
          "sameProfile": true
        }
      }
    ],
    "managementId": "tra01:Prórroga de licencia por razones de salud:1:first",
    "steps": [
      {
        "id": "nota-pedido",
        "kind": "form",
        "formId": "nota-pedido"
      },
      {
        "id": "ol01",
        "kind": "form",
        "formId": "ol01"
      },
      {
        "id": "dj01",
        "kind": "form",
        "formId": "dj01"
      },
      {
        "id": "dj02",
        "kind": "form",
        "formId": "dj02"
      },
      {
        "id": "historia-clinica",
        "kind": "external-doc"
      },
      {
        "id": "dictamen-junta",
        "kind": "external-step"
      }
    ],
    "noteMarker": "NOTA AUDITORIA T074",
    "marker": "AUDITORIA T074 NO PRESENTAR"
  },
  {
    "id": "T075",
    "profile": "P10",
    "reason": "Enfermedad de largo tratamiento",
    "variant": "first",
    "state": "PASS",
    "stages": [
      {
        "stage": "Asistente completo y gestión creada",
        "state": "PASS",
        "actual": {
          "id": "b496bef3-62bf-4ea2-a99b-e27d024836a9",
          "steps": [
            {
              "id": "dl01",
              "kind": "form",
              "formId": "dl01"
            },
            {
              "id": "ol01",
              "kind": "form",
              "formId": "ol01"
            },
            {
              "id": "dj01",
              "kind": "form",
              "formId": "dj01"
            },
            {
              "id": "note",
              "kind": "external-doc",
              "formId": null
            },
            {
              "id": "certificate",
              "kind": "external-doc",
              "formId": null
            },
            {
              "id": "dictamen",
              "kind": "external-step",
              "formId": null
            }
          ]
        }
      },
      {
        "stage": "Abrir paso dl01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dl01",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso ol01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado ol01",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso dj01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": [],
          "conflicts": [
            {
              "type": "overlap",
              "minutes": 40
            },
            {
              "type": "overlap",
              "minutes": 40
            }
          ]
        }
      },
      {
        "stage": "Preparado/confirmado dj01",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso note",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado note",
        "state": "PASS",
        "actual": {
          "externalSimulated": true
        }
      },
      {
        "stage": "Abrir paso certificate",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado certificate",
        "state": "PASS",
        "actual": {
          "externalSimulated": true
        }
      },
      {
        "stage": "Abrir paso dictamen",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dictamen",
        "state": "PASS",
        "actual": {
          "externalSimulated": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dl01:1",
        "state": "PASS",
        "actual": {
          "file": "DL-01_EES-N-150-Carlos-A-Zamudio.pdf",
          "bytes": 164751,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: ol01",
        "state": "PASS",
        "actual": {
          "file": "OL-01_solicitud-de-licencia.pdf",
          "bytes": 634819,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dj01",
        "state": "PASS",
        "actual": {
          "file": "DJ-01_cargos-y-horarios.pdf",
          "bytes": 684268,
          "pages": 2,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: note",
        "state": "PASS",
        "actual": {
          "file": "Nota-solicitud-de-licencia.pdf",
          "bytes": 124398,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Guardar y Volver: gestión listada",
        "state": "PASS",
        "actual": "Enfermedad por largo tratamiento · 14/09/2026 al 18/09/2026\nÚltimo paso: Dictamen médico — SIE · Hace instantes\n\tEES N°150 \"Carlos A. Zamudio\"\tDocumentación preparada\nGuardado en este dispositivo\t\nContinuar\nMarcar como finalizada\nEliminar"
      },
      {
        "stage": "Marcar finalizada en lista",
        "state": "PASS",
        "actual": "Enfermedad por largo tratamiento · 14/09/2026 al 18/09/2026\nÚltimo paso: Dictamen médico — SIE · Hace instantes\n\tEES N°150 \"Carlos A. Zamudio\"\tFinalizada\nGuardado en este dispositivo\t\nRevisar\nReabrir\nEliminar"
      },
      {
        "stage": "Reabrir tras recarga: edición OL-01 conservada",
        "state": "PASS",
        "actual": {
          "expected": "AUDITORIA T075 NO PRESENTAR",
          "obtained": "Enfermedad de largo tratamiento. AUDITORIA T075 NO PRESENTAR"
        }
      },
      {
        "stage": "Recuperación de gestión y perfil intacto",
        "state": "PASS",
        "actual": {
          "id": "b496bef3-62bf-4ea2-a99b-e27d024836a9",
          "sameProfile": true
        }
      }
    ],
    "managementId": "b496bef3-62bf-4ea2-a99b-e27d024836a9",
    "steps": [
      {
        "id": "dl01",
        "kind": "form",
        "formId": "dl01"
      },
      {
        "id": "ol01",
        "kind": "form",
        "formId": "ol01"
      },
      {
        "id": "dj01",
        "kind": "form",
        "formId": "dj01"
      },
      {
        "id": "note",
        "kind": "external-doc",
        "formId": null
      },
      {
        "id": "certificate",
        "kind": "external-doc",
        "formId": null
      },
      {
        "id": "dictamen",
        "kind": "external-step",
        "formId": null
      }
    ],
    "marker": "AUDITORIA T075 NO PRESENTAR"
  },
  {
    "id": "T076",
    "profile": "P10",
    "reason": "Enfermedad o lesión común",
    "variant": "first",
    "state": "PASS",
    "stages": [
      {
        "stage": "Asistente completo y gestión creada",
        "state": "PASS",
        "actual": {
          "id": "illness:1:2026-09-14:2026-09-18",
          "steps": [
            {
              "id": "dl01",
              "kind": "form",
              "formId": "dl01"
            },
            {
              "id": "ol01",
              "kind": "form",
              "formId": "ol01"
            },
            {
              "id": "dj01",
              "kind": "form",
              "formId": "dj01"
            },
            {
              "id": "certificado",
              "kind": "external-doc"
            },
            {
              "id": "dictamen-sie",
              "kind": "external-step"
            }
          ]
        }
      },
      {
        "stage": "Abrir paso dl01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dl01",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso ol01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado ol01",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso dj01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": [],
          "conflicts": [
            {
              "type": "overlap",
              "minutes": 40
            },
            {
              "type": "overlap",
              "minutes": 40
            }
          ]
        }
      },
      {
        "stage": "Preparado/confirmado dj01",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso certificado",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado certificado",
        "state": "PASS",
        "actual": {
          "externalSimulated": true
        }
      },
      {
        "stage": "Abrir paso dictamen-sie",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dictamen-sie",
        "state": "PASS",
        "actual": {
          "externalSimulated": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dl01",
        "state": "PASS",
        "actual": {
          "file": "DL-01_EES-N-150-Carlos-A-Zamudio.pdf",
          "bytes": 164750,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: ol01",
        "state": "PASS",
        "actual": {
          "file": "OL-01_solicitud-de-licencia.pdf",
          "bytes": 634915,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dj01",
        "state": "PASS",
        "actual": {
          "file": "DJ-01_cargos-y-horarios.pdf",
          "bytes": 684268,
          "pages": 2,
          "identity": true
        }
      },
      {
        "stage": "Guardar y Volver: gestión listada",
        "state": "PASS",
        "actual": "Enfermedad o lesión común · 14/09/2026 al 18/09/2026\nÚltimo paso: DJ-01 · Hace instantes\n\tEES N°150 \"Carlos A. Zamudio\"\tDocumentación preparada\nGuardado en este dispositivo\t\nContinuar\nMarcar como finalizada\nEliminar"
      },
      {
        "stage": "Marcar finalizada en lista",
        "state": "PASS",
        "actual": "Enfermedad o lesión común · 14/09/2026 al 18/09/2026\nÚltimo paso: DJ-01 · Hace instantes\n\tEES N°150 \"Carlos A. Zamudio\"\tFinalizada\nGuardado en este dispositivo\t\nRevisar\nReabrir\nEliminar"
      },
      {
        "stage": "Reabrir tras recarga: edición OL-01 conservada",
        "state": "PASS",
        "actual": {
          "expected": "AUDITORIA T076 NO PRESENTAR",
          "obtained": "Enfermedad o lesión común. AUDITORIA T076 NO PRESENTAR"
        }
      },
      {
        "stage": "Recuperación de gestión y perfil intacto",
        "state": "PASS",
        "actual": {
          "id": "illness:1:2026-09-14:2026-09-18",
          "steps": [
            {
              "id": "dl01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "ol01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "dj01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "certificado",
              "done": true,
              "state": "Confirmado por el docente"
            },
            {
              "id": "dictamen-sie",
              "done": true,
              "state": "Confirmado por el docente"
            }
          ],
          "sameProfile": true
        }
      }
    ],
    "managementId": "illness:1:2026-09-14:2026-09-18",
    "steps": [
      {
        "id": "dl01",
        "kind": "form",
        "formId": "dl01"
      },
      {
        "id": "ol01",
        "kind": "form",
        "formId": "ol01"
      },
      {
        "id": "dj01",
        "kind": "form",
        "formId": "dj01"
      },
      {
        "id": "certificado",
        "kind": "external-doc"
      },
      {
        "id": "dictamen-sie",
        "kind": "external-step"
      }
    ],
    "marker": "AUDITORIA T076 NO PRESENTAR"
  },
  {
    "id": "T077",
    "profile": "P01",
    "reason": "Prórroga de licencia por razones de salud",
    "variant": "first",
    "state": "BLOCKED",
    "stages": [
      {
        "stage": "Asistente completo y gestión creada",
        "state": "PASS",
        "actual": {
          "id": "tra01:Prórroga de licencia por razones de salud:1:first",
          "steps": [
            {
              "id": "nota-pedido",
              "kind": "form",
              "formId": "nota-pedido"
            },
            {
              "id": "ol01",
              "kind": "form",
              "formId": "ol01"
            },
            {
              "id": "dj01",
              "kind": "form",
              "formId": "dj01"
            },
            {
              "id": "dj02",
              "kind": "form",
              "formId": "dj02"
            },
            {
              "id": "historia-clinica",
              "kind": "external-doc"
            },
            {
              "id": "dictamen-junta",
              "kind": "external-step"
            }
          ]
        }
      },
      {
        "stage": "Abrir paso nota-pedido",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado nota-pedido",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso ol01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": [
            "Encuadre pendiente de verificar: Maestro de sección · Titular.",
            "Completá Desde.",
            "Completá Hasta inclusive.",
            "Completá Ley N.º.",
            "Completá Artículo N.º.",
            "Completá Descripción.",
            "Completá la fecha de presentación; podés usar el calendario."
          ]
        }
      },
      {
        "stage": "Preparado/confirmado ol01",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso dj01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": [],
          "conflicts": []
        }
      },
      {
        "stage": "Preparado/confirmado dj01",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso dj02",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dj02",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso historia-clinica",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado historia-clinica",
        "state": "PASS",
        "actual": {
          "externalSimulated": true
        }
      },
      {
        "stage": "Abrir paso dictamen-junta",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dictamen-junta",
        "state": "PASS",
        "actual": {
          "externalSimulated": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: nota-pedido",
        "state": "PASS",
        "actual": {
          "file": "Nota-pedido-de-licencia.pdf",
          "bytes": 998,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: ol01",
        "state": "BLOCKED",
        "actual": {
          "blocked": true,
          "message": "No se pudo descargar: Completá en OL-01: Encuadre pendiente de verificar: Maestro de sección · Titular., Completá Ley N.º., Completá Artículo N.º."
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dj01",
        "state": "PASS",
        "actual": {
          "file": "DJ-01_cargos-y-horarios.pdf",
          "bytes": 681717,
          "pages": 2,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dj02",
        "state": "PASS",
        "actual": {
          "file": "DJ-02_declaracion-jurada-licencias.pdf",
          "bytes": 80374,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Guardar y Volver: gestión listada",
        "state": "PASS",
        "actual": "Prórroga de licencia por razones de salud\nÚltimo paso: DJ-02 · Hace instantes\n\tADC TEST - Jardín de Infantes N° 901 (FICTICIO)\tDocumentación preparada\nGuardado en este dispositivo\t\nContinuar\nMarcar como finalizada\nEliminar"
      },
      {
        "stage": "Marcar finalizada en lista",
        "state": "PASS",
        "actual": "Prórroga de licencia por razones de salud\nÚltimo paso: DJ-02 · Hace instantes\n\tADC TEST - Jardín de Infantes N° 901 (FICTICIO)\tFinalizada\nGuardado en este dispositivo\t\nRevisar\nReabrir\nEliminar"
      },
      {
        "stage": "Reabrir tras recarga: edición OL-01 conservada",
        "state": "PASS",
        "actual": {
          "expected": "AUDITORIA T077 NO PRESENTAR",
          "obtained": "Prórroga de licencia por razones de salud. AUDITORIA T077 NO PRESENTAR"
        }
      },
      {
        "stage": "Recuperación de gestión y perfil intacto",
        "state": "PASS",
        "actual": {
          "id": "tra01:Prórroga de licencia por razones de salud:1:first",
          "steps": [
            {
              "id": "nota-pedido",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "ol01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "dj01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "dj02",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "historia-clinica",
              "done": true,
              "state": "Confirmado por el docente"
            },
            {
              "id": "dictamen-junta",
              "done": true,
              "state": "Confirmado por el docente"
            }
          ],
          "sameProfile": true
        }
      }
    ],
    "managementId": "tra01:Prórroga de licencia por razones de salud:1:first",
    "steps": [
      {
        "id": "nota-pedido",
        "kind": "form",
        "formId": "nota-pedido"
      },
      {
        "id": "ol01",
        "kind": "form",
        "formId": "ol01"
      },
      {
        "id": "dj01",
        "kind": "form",
        "formId": "dj01"
      },
      {
        "id": "dj02",
        "kind": "form",
        "formId": "dj02"
      },
      {
        "id": "historia-clinica",
        "kind": "external-doc"
      },
      {
        "id": "dictamen-junta",
        "kind": "external-step"
      }
    ],
    "noteMarker": "NOTA AUDITORIA T077",
    "marker": "AUDITORIA T077 NO PRESENTAR"
  },
  {
    "id": "T078",
    "profile": "P09",
    "reason": "Enfermedad o lesión común",
    "variant": "first",
    "state": "BLOCKED",
    "stages": [
      {
        "stage": "Asistente completo y gestión creada",
        "state": "PASS",
        "actual": {
          "id": "illness:1:2026-09-14:2026-09-18",
          "steps": [
            {
              "id": "dl01",
              "kind": "form",
              "formId": "dl01"
            },
            {
              "id": "ol01",
              "kind": "form",
              "formId": "ol01"
            },
            {
              "id": "dj01",
              "kind": "form",
              "formId": "dj01"
            },
            {
              "id": "certificado",
              "kind": "external-doc"
            },
            {
              "id": "dictamen-sie",
              "kind": "external-step"
            }
          ]
        }
      },
      {
        "stage": "Abrir paso dl01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dl01",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso ol01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado ol01",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso dj01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": [
            "Fecha de alta — 3° 1.ª — Falta completar."
          ],
          "conflicts": []
        }
      },
      {
        "stage": "Preparado/confirmado dj01",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso certificado",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado certificado",
        "state": "PASS",
        "actual": {
          "externalSimulated": true
        }
      },
      {
        "stage": "Abrir paso dictamen-sie",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dictamen-sie",
        "state": "PASS",
        "actual": {
          "externalSimulated": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dl01",
        "state": "PASS",
        "actual": {
          "file": "DL-01_IES-San-Fernando-Rey.pdf",
          "bytes": 164708,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: ol01",
        "state": "PASS",
        "actual": {
          "file": "OL-01_solicitud-de-licencia.pdf",
          "bytes": 634745,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dj01",
        "state": "BLOCKED",
        "actual": {
          "blocked": true,
          "message": "Verificá esta información antes de continuarEncontramos datos que necesitan revisión en tu declaración jurada. Podés ir a corregirlos o continuar con los datos actuales.Fecha de alta — 3° 1.ª — Falta completar.CorregirIr a corregirContinuarCancelar"
        }
      },
      {
        "stage": "Guardar y Volver: gestión listada",
        "state": "PASS",
        "actual": "Enfermedad o lesión común · 14/09/2026 al 18/09/2026\nÚltimo paso: DJ-01 · Hace instantes\n\tIES \"San Fernando Rey\"\tDocumentación preparada\nGuardado en este dispositivo\t\nContinuar\nMarcar como finalizada\nEliminar"
      },
      {
        "stage": "Marcar finalizada en lista",
        "state": "PASS",
        "actual": "Enfermedad o lesión común · 14/09/2026 al 18/09/2026\nÚltimo paso: DJ-01 · Hace instantes\n\tIES \"San Fernando Rey\"\tFinalizada\nGuardado en este dispositivo\t\nRevisar\nReabrir\nEliminar"
      },
      {
        "stage": "Reabrir tras recarga: edición OL-01 conservada",
        "state": "PASS",
        "actual": {
          "expected": "AUDITORIA T078 NO PRESENTAR",
          "obtained": "Enfermedad o lesión común. AUDITORIA T078 NO PRESENTAR"
        }
      },
      {
        "stage": "Recuperación de gestión y perfil intacto",
        "state": "PASS",
        "actual": {
          "id": "illness:1:2026-09-14:2026-09-18",
          "steps": [
            {
              "id": "dl01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "ol01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "dj01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "certificado",
              "done": true,
              "state": "Confirmado por el docente"
            },
            {
              "id": "dictamen-sie",
              "done": true,
              "state": "Confirmado por el docente"
            }
          ],
          "sameProfile": true
        }
      }
    ],
    "managementId": "illness:1:2026-09-14:2026-09-18",
    "steps": [
      {
        "id": "dl01",
        "kind": "form",
        "formId": "dl01"
      },
      {
        "id": "ol01",
        "kind": "form",
        "formId": "ol01"
      },
      {
        "id": "dj01",
        "kind": "form",
        "formId": "dj01"
      },
      {
        "id": "certificado",
        "kind": "external-doc"
      },
      {
        "id": "dictamen-sie",
        "kind": "external-step"
      }
    ],
    "marker": "AUDITORIA T078 NO PRESENTAR"
  },
  {
    "id": "T079",
    "profile": "P09",
    "reason": "Prórroga de licencia por razones de salud",
    "variant": "first",
    "state": "BLOCKED",
    "stages": [
      {
        "stage": "Asistente completo y gestión creada",
        "state": "PASS",
        "actual": {
          "id": "tra01:Prórroga de licencia por razones de salud:1:first",
          "steps": [
            {
              "id": "nota-pedido",
              "kind": "form",
              "formId": "nota-pedido"
            },
            {
              "id": "ol01",
              "kind": "form",
              "formId": "ol01"
            },
            {
              "id": "dj01",
              "kind": "form",
              "formId": "dj01"
            },
            {
              "id": "dj02",
              "kind": "form",
              "formId": "dj02"
            },
            {
              "id": "historia-clinica",
              "kind": "external-doc"
            },
            {
              "id": "dictamen-junta",
              "kind": "external-step"
            }
          ]
        }
      },
      {
        "stage": "Abrir paso nota-pedido",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado nota-pedido",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso ol01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": [
            "Encuadre pendiente de verificar: Rector · Titular.",
            "Completá Desde.",
            "Completá Hasta inclusive.",
            "Completá Ley N.º.",
            "Completá Artículo N.º.",
            "Completá Descripción.",
            "Completá la fecha de presentación; podés usar el calendario."
          ]
        }
      },
      {
        "stage": "Preparado/confirmado ol01",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso dj01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": [
            "Fecha de alta — 3° 1.ª — Falta completar."
          ],
          "conflicts": []
        }
      },
      {
        "stage": "Preparado/confirmado dj01",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso dj02",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dj02",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso historia-clinica",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado historia-clinica",
        "state": "PASS",
        "actual": {
          "externalSimulated": true
        }
      },
      {
        "stage": "Abrir paso dictamen-junta",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dictamen-junta",
        "state": "PASS",
        "actual": {
          "externalSimulated": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: nota-pedido",
        "state": "PASS",
        "actual": {
          "file": "Nota-pedido-de-licencia.pdf",
          "bytes": 996,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: ol01",
        "state": "BLOCKED",
        "actual": {
          "blocked": true,
          "message": "No se pudo descargar: Completá en OL-01: Encuadre pendiente de verificar: Rector · Titular., Completá Ley N.º., Completá Artículo N.º."
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dj01",
        "state": "BLOCKED",
        "actual": {
          "blocked": true,
          "message": "Verificá esta información antes de continuarEncontramos datos que necesitan revisión en tu declaración jurada. Podés ir a corregirlos o continuar con los datos actuales.Fecha de alta — 3° 1.ª — Falta completar.CorregirIr a corregirContinuarCancelar"
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dj02",
        "state": "PASS",
        "actual": {
          "file": "DJ-02_declaracion-jurada-licencias.pdf",
          "bytes": 80325,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Guardar y Volver: gestión listada",
        "state": "PASS",
        "actual": "Prórroga de licencia por razones de salud\nÚltimo paso: DJ-02 · Hace instantes\n\tIES \"San Fernando Rey\"\tDocumentación preparada\nGuardado en este dispositivo\t\nContinuar\nMarcar como finalizada\nEliminar"
      },
      {
        "stage": "Marcar finalizada en lista",
        "state": "PASS",
        "actual": "Prórroga de licencia por razones de salud\nÚltimo paso: DJ-02 · Hace instantes\n\tIES \"San Fernando Rey\"\tFinalizada\nGuardado en este dispositivo\t\nRevisar\nReabrir\nEliminar"
      },
      {
        "stage": "Reabrir tras recarga: edición OL-01 conservada",
        "state": "PASS",
        "actual": {
          "expected": "AUDITORIA T079 NO PRESENTAR",
          "obtained": "Prórroga de licencia por razones de salud. AUDITORIA T079 NO PRESENTAR"
        }
      },
      {
        "stage": "Recuperación de gestión y perfil intacto",
        "state": "PASS",
        "actual": {
          "id": "tra01:Prórroga de licencia por razones de salud:1:first",
          "steps": [
            {
              "id": "nota-pedido",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "ol01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "dj01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "dj02",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "historia-clinica",
              "done": true,
              "state": "Confirmado por el docente"
            },
            {
              "id": "dictamen-junta",
              "done": true,
              "state": "Confirmado por el docente"
            }
          ],
          "sameProfile": true
        }
      }
    ],
    "managementId": "tra01:Prórroga de licencia por razones de salud:1:first",
    "steps": [
      {
        "id": "nota-pedido",
        "kind": "form",
        "formId": "nota-pedido"
      },
      {
        "id": "ol01",
        "kind": "form",
        "formId": "ol01"
      },
      {
        "id": "dj01",
        "kind": "form",
        "formId": "dj01"
      },
      {
        "id": "dj02",
        "kind": "form",
        "formId": "dj02"
      },
      {
        "id": "historia-clinica",
        "kind": "external-doc"
      },
      {
        "id": "dictamen-junta",
        "kind": "external-step"
      }
    ],
    "noteMarker": "NOTA AUDITORIA T079",
    "marker": "AUDITORIA T079 NO PRESENTAR"
  },
  {
    "id": "T080",
    "profile": "P01",
    "reason": "Enfermedad o lesión común",
    "variant": "first",
    "state": "PASS",
    "stages": [
      {
        "stage": "Asistente completo y gestión creada",
        "state": "PASS",
        "actual": {
          "id": "illness:1:2026-09-14:2026-09-18",
          "steps": [
            {
              "id": "dl01",
              "kind": "form",
              "formId": "dl01"
            },
            {
              "id": "ol01",
              "kind": "form",
              "formId": "ol01"
            },
            {
              "id": "dj01",
              "kind": "form",
              "formId": "dj01"
            },
            {
              "id": "certificado",
              "kind": "external-doc"
            },
            {
              "id": "dictamen-sie",
              "kind": "external-step"
            }
          ]
        }
      },
      {
        "stage": "Abrir paso dl01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dl01",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso ol01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado ol01",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso dj01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": [],
          "conflicts": []
        }
      },
      {
        "stage": "Preparado/confirmado dj01",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso certificado",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado certificado",
        "state": "PASS",
        "actual": {
          "externalSimulated": true
        }
      },
      {
        "stage": "Abrir paso dictamen-sie",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dictamen-sie",
        "state": "PASS",
        "actual": {
          "externalSimulated": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dl01",
        "state": "PASS",
        "actual": {
          "file": "DL-01_ADC-TEST-Jardin-de-Infantes-N-901-FICTICIO.pdf",
          "bytes": 164697,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: ol01",
        "state": "PASS",
        "actual": {
          "file": "OL-01_solicitud-de-licencia.pdf",
          "bytes": 634794,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dj01",
        "state": "PASS",
        "actual": {
          "file": "DJ-01_cargos-y-horarios.pdf",
          "bytes": 681717,
          "pages": 2,
          "identity": true
        }
      },
      {
        "stage": "Guardar y Volver: gestión listada",
        "state": "PASS",
        "actual": "Enfermedad o lesión común · 14/09/2026 al 18/09/2026\nÚltimo paso: DJ-01 · Hace instantes\n\tADC TEST - Jardín de Infantes N° 901 (FICTICIO)\tDocumentación preparada\nGuardado en este dispositivo\t\nContinuar\nMarcar como finalizada\nEliminar"
      },
      {
        "stage": "Marcar finalizada en lista",
        "state": "PASS",
        "actual": "Enfermedad o lesión común · 14/09/2026 al 18/09/2026\nÚltimo paso: DJ-01 · Hace instantes\n\tADC TEST - Jardín de Infantes N° 901 (FICTICIO)\tFinalizada\nGuardado en este dispositivo\t\nRevisar\nReabrir\nEliminar"
      },
      {
        "stage": "Reabrir tras recarga: edición OL-01 conservada",
        "state": "PASS",
        "actual": {
          "expected": "AUDITORIA T080 NO PRESENTAR",
          "obtained": "Enfermedad o lesión común. AUDITORIA T080 NO PRESENTAR"
        }
      },
      {
        "stage": "Recuperación de gestión y perfil intacto",
        "state": "PASS",
        "actual": {
          "id": "illness:1:2026-09-14:2026-09-18",
          "steps": [
            {
              "id": "dl01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "ol01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "dj01",
              "done": true,
              "state": "Preparado"
            },
            {
              "id": "certificado",
              "done": true,
              "state": "Confirmado por el docente"
            },
            {
              "id": "dictamen-sie",
              "done": true,
              "state": "Confirmado por el docente"
            }
          ],
          "sameProfile": true
        }
      }
    ],
    "managementId": "illness:1:2026-09-14:2026-09-18",
    "steps": [
      {
        "id": "dl01",
        "kind": "form",
        "formId": "dl01"
      },
      {
        "id": "ol01",
        "kind": "form",
        "formId": "ol01"
      },
      {
        "id": "dj01",
        "kind": "form",
        "formId": "dj01"
      },
      {
        "id": "certificado",
        "kind": "external-doc"
      },
      {
        "id": "dictamen-sie",
        "kind": "external-step"
      }
    ],
    "marker": "AUDITORIA T080 NO PRESENTAR"
  },
  {
    "id": "T081",
    "profile": "P09",
    "reason": "Enfermedad de largo tratamiento",
    "variant": "first",
    "state": "BLOCKED",
    "stages": [
      {
        "stage": "Asistente completo y gestión creada",
        "state": "PASS",
        "actual": {
          "id": "53eef4a0-d667-4b9e-9379-7e5c26aaa7b5",
          "steps": [
            {
              "id": "dl01",
              "kind": "form",
              "formId": "dl01"
            },
            {
              "id": "ol01",
              "kind": "form",
              "formId": "ol01"
            },
            {
              "id": "dj01",
              "kind": "form",
              "formId": "dj01"
            },
            {
              "id": "note",
              "kind": "external-doc",
              "formId": null
            },
            {
              "id": "certificate",
              "kind": "external-doc",
              "formId": null
            },
            {
              "id": "dictamen",
              "kind": "external-step",
              "formId": null
            }
          ]
        }
      },
      {
        "stage": "Abrir paso dl01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dl01",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso ol01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado ol01",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso dj01",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": [
            "Fecha de alta — 3° 1.ª — Falta completar."
          ],
          "conflicts": []
        }
      },
      {
        "stage": "Preparado/confirmado dj01",
        "state": "PASS",
        "actual": {
          "externalSimulated": false
        }
      },
      {
        "stage": "Abrir paso note",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado note",
        "state": "PASS",
        "actual": {
          "externalSimulated": true
        }
      },
      {
        "stage": "Abrir paso certificate",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado certificate",
        "state": "PASS",
        "actual": {
          "externalSimulated": true
        }
      },
      {
        "stage": "Abrir paso dictamen",
        "state": "PASS",
        "actual": {
          "visible": true,
          "pending": []
        }
      },
      {
        "stage": "Preparado/confirmado dictamen",
        "state": "PASS",
        "actual": {
          "externalSimulated": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dl01:1",
        "state": "PASS",
        "actual": {
          "file": "DL-01_IES-San-Fernando-Rey.pdf",
          "bytes": 164709,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: ol01",
        "state": "PASS",
        "actual": {
          "file": "OL-01_solicitud-de-licencia.pdf",
          "bytes": 634745,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Descarga PDF por interfaz: dj01",
        "state": "BLOCKED",
        "actual": {
          "blocked": true,
          "message": "Verificá esta información antes de continuarEncontramos datos que necesitan revisión en tu declaración jurada. Podés ir a corregirlos o continuar con los datos actuales.Fecha de alta — 3° 1.ª — Falta completar.CorregirIr a corregirContinuarCancelar"
        }
      },
      {
        "stage": "Descarga PDF por interfaz: note",
        "state": "PASS",
        "actual": {
          "file": "Nota-solicitud-de-licencia.pdf",
          "bytes": 124384,
          "pages": 1,
          "identity": true
        }
      },
      {
        "stage": "Guardar y Volver: gestión listada",
        "state": "PASS",
        "actual": "Enfermedad por largo tratamiento · 14/09/2026 al 18/09/2026\nÚltimo paso: Dictamen médico — SIE · Hace instantes\n\tIES \"San Fernando Rey\"\tDocumentación preparada\nGuardado en este dispositivo\t\nContinuar\nMarcar como finalizada\nEliminar"
      },
      {
        "stage": "Marcar finalizada en lista",
        "state": "PASS",
        "actual": "Enfermedad por largo tratamiento · 14/09/2026 al 18/09/2026\nÚltimo paso: Dictamen médico — SIE · Hace instantes\n\tIES \"San Fernando Rey\"\tFinalizada\nGuardado en este dispositivo\t\nRevisar\nReabrir\nEliminar"
      },
      {
        "stage": "Reabrir tras recarga: edición OL-01 conservada",
        "state": "PASS",
        "actual": {
          "expected": "AUDITORIA T081 NO PRESENTAR",
          "obtained": "Enfermedad de largo tratamiento. AUDITORIA T081 NO PRESENTAR"
        }
      },
      {
        "stage": "Recuperación de gestión y perfil intacto",
        "state": "PASS",
        "actual": {
          "id": "53eef4a0-d667-4b9e-9379-7e5c26aaa7b5",
          "sameProfile": true
        }
      }
    ],
    "managementId": "53eef4a0-d667-4b9e-9379-7e5c26aaa7b5",
    "steps": [
      {
        "id": "dl01",
        "kind": "form",
        "formId": "dl01"
      },
      {
        "id": "ol01",
        "kind": "form",
        "formId": "ol01"
      },
      {
        "id": "dj01",
        "kind": "form",
        "formId": "dj01"
      },
      {
        "id": "note",
        "kind": "external-doc",
        "formId": null
      },
      {
        "id": "certificate",
        "kind": "external-doc",
        "formId": null
      },
      {
        "id": "dictamen",
        "kind": "external-step",
        "formId": null
      }
    ],
    "marker": "AUDITORIA T081 NO PRESENTAR"
  }
]
```
