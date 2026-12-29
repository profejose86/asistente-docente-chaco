# Inicio — fachada vigente

## Regla vigente desde el 29/12/2026

La fachada publicada es la única referencia visual válida para producción, demos, vistas locales y pruebas. Se monta siempre, sin depender del parámetro `adc-inicio`; los valores históricos `1` y `0` no cambian la apariencia. La cabecera anterior permanece oculta únicamente como soporte técnico de referencias de arranque y ADC Studio. No representa una alternativa visual autorizada. Las menciones posteriores a activación opcional o «modo clásico» se conservan como historial y quedan sustituidas por esta decisión.

Los controles de cuenta y Admin siguen sujetos a autenticación y autorización reales. Para comparar diseños se igualan pantalla, perfil ficticio, tema, resolución y preferencias; no se añaden franjas a las capturas. No se cambian estilos de la fachada aprobada ni plantillas PDF.

## Pronóstico meteorológico (03/12/2026)

Integración autorizada de Open-Meteo en `interfaz/inicio-clima.js` y `interfaz/inicio-clima.css`, montada después del registro histórico del editor. Conserva la fachada y las tarjetas actuales; no implementa todavía la distribución completa de la nueva imagen. No modifica formularios, navegación ni clientes Supabase.

Muestra Resistencia inicialmente y permite buscar localidades pobladas de Chaco mediante la API de geocodificación del mismo proveedor. La respuesta real usa «Provincia del Chaco», además se admite «Chaco». Sólo transmite el nombre buscado o coordenadas públicas de la localidad: no envía perfil, cuenta o instituciones ni solicita geolocalización. Localidad y caché permanecen en memoria durante esta página; no se sincronizan ni persisten.

Consulta al abrir Inicio, al volver a la pestaña o recuperar conexión, reutilizando respuestas menores de 30 minutos; revisa cada 30 minutos únicamente con Inicio visible. Solicitudes con cancelación y límite de 12 segundos. Ante fallo conserva los datos de esa localidad y señala su desactualización; sin respuesta previa no muestra valores de ejemplo. Incluye estado actual, sensación, viento, mínimas/máximas, probabilidad de lluvia, seis horas y siete días. Hora de consulta en Argentina. Open-Meteo tiene atribución visible; el enlace al SMN abre las alertas oficiales, cuya ingestión automática queda pendiente. No se transforma probabilidad de lluvia en alerta oficial.

Condiciones consultadas: https://open-meteo.com/en/pricing y https://open-meteo.com/en/docs. El endpoint sin clave es para uso no comercial y tiene límites; antes de un uso comercial se debe contratar la modalidad correspondiente o cambiar de proveedor. No se contrataron servicios ni se publicaron estos cambios.

Verificación: prueba Playwright `tests/inicio-clima.test.cjs` con respuestas controladas para localidad, exclusión de otras provincias/aeropuertos, caché, fallos con/sin datos previos, siete días, seis horas y anchos 320/390/768/1440 en Light/Dark. Se revisaron capturas de celular oscuro y escritorio claro. También aprobaron las regresiones de Inicio y menú de cuenta y `architecture:check`. Consulta real del endpoint de pronóstico: zona horaria Argentina, siete días/168 horas; geocodificación real de Villa Ángela comprobada. Esto no acredita precisión meteorológica local, alertas del SMN integradas ni funcionamiento publicado.

Fecha: 23/11/2026. Rama creada y activada por pedido del propietario: `inicio`, desde HEAD `407052bd6bdc99f2b3e47abba658e3efca09b200`. Se conservaron los cambios locales anteriores; crear la rama no equivale a un commit ni a un respaldo adicional. No se hizo commit, push o publicación.

## Referencia preservada

El HTML aportado se conserva íntegro en [prototipos/inicio-original.html](prototipos/inicio-original.html), SHA-256 `a4f69a00f74fbff8ac26ca5db14c0ee3a75a85cd20170e044b5e7e5dfbf72129`. No se depende de la disponibilidad del chat o del enlace externo para recuperar esta referencia.

El original contiene Tailwind por CDN, tipografía remota, un nombre ficticio, conteos fijos, datos de ejemplo y funciones simuladas de guardado, revisión, impresión y pantalla completa. Es material de diseño, no una implementación funcional aprobada. No se ejecuta dentro de ADC ni se publica con sus recursos web.

## Adaptación local

Se reutilizan los colores azul marino `#0B192C`, naranja `#D66824` y azul `#144D9C`, la cabecera, el saludo y la distribución de tres tarjetas: Perfil Docente, Mis trámites y Mi agenda. Se mantiene una presentación cercana, legible y profesional. El CSS está limitado a `body.adc-inicio-shell`; no se incorpora Tailwind ni un framework.

`assets/js/interfaz/inicio.js` sólo se activa con `adc-inicio=1`. Monta después del registro histórico del editor, conserva IDs y controles existentes y delega la navegación en `tab`. La nueva cabecera se monta separada de la anterior para no heredar sus medidas guardadas. En esta vista se reutilizan el selector de tema y el menú de cuenta existentes; la cabecera anterior se oculta únicamente durante la prueba. La guardia de autenticación no se modifica.

La bienvenida usa el nombre actual del perfil mediante `textContent` o «profe» si no hay nombre. El contador se obtiene del catálogo existente; las instituciones se cuentan desde `inst`. No se inventan borradores DJ-01, recordatorios, verificación de identidad ni estado de sincronización. Los enlaces abren las secciones existentes, sin copiar formularios protegidos.

El menú de cuenta se monta en `document.body` para escapar del `overflow:auto` que pueden tener las medidas guardadas de `.adc-start-masthead`. Conserva sus nodos y acciones; se posiciona con `fixed` desde el avatar, se ajusta al viewport y se cierra al seleccionar, hacer clic afuera o presionar Escape. Su apertura no cambia la altura ni el desplazamiento del encabezado. `tests/cuenta-menu.test.cjs` cubre Light/Dark, móvil, teclado, reposición y conservación de las acciones.

La pestaña **Mis trámites 2** es una sección independiente de prueba. Conecta INCAPACIDAD con `adcMotor01Pilot` y su persistencia/guardado comprobado, sin otro visor, iframe de aplicación ni almacenamiento nuevo. No presenta el visor maestro como terminado y todavía no incorpora BD-02. Las salidas continúan pasando por la barrera de guardado del piloto; un fallo conserva el documento activo. El catálogo habitual sigue en Mis trámites.

## Revisar localmente

Ejecutar `node tools/inicio-preview.cjs` con el Node instalado. Reutiliza `tools/motor01-preview.cjs` y escucha sólo en loopback, sin compilar ni escribir configuración:

`http://127.0.0.1:8913/adc/index.html?adc-preview=1&adc-inicio=1&adc-motor01=incapacidad`

Este puerto tiene almacenamiento de navegador separado del piloto de `8912` y de producción. Usar datos ficticios. El parámetro de Inicio no autentica ni omite la sesión en modo Supabase. Sin `adc-inicio=1` se conserva la presentación habitual.

## Verificación

`tests/inicio.test.cjs` comprueba: referencia por hash, activación exclusiva por parámetro, saludo real, tarjetas, navegación a perfil/calendario/catálogo/Mis trámites 2, tema y menú de cuenta reutilizados, conservación de borradores y bloqueo de salida ante cuota simulada. Inspecciona 320/390/768/1024/1440 px en claro/oscuro, comprueba ausencia de desborde/superposición y genera capturas en un temporal. Se inspeccionan visualmente escritorio y celular.

Los resultados corresponden a datos ficticios y servicios locales, no a cuentas remotas, dispositivos físicos ni una publicación. Los módulos y dependencias nuevos se incluyen en el mapa con la herramienta existente. La integración permanente al Inicio de la aplicación requiere revisión del propietario; no se activa globalmente la fachada por esta prueba.

Resultado del 23/11/2026: **20 pruebas seleccionadas aprobadas, cero fallos**. `node --test --test-concurrency=1 tests/inicio.test.cjs tests/motor01-piloto.test.cjs tests/arquitectura.test.cjs tests/pdf-campos.test.cjs tests/sincronizacion.test.cjs` aprobó 18. En una copia temporal, `node --test --test-concurrency=1 tests/perfil-normal.test.cjs tests/incapacidad-pdf.test.cjs` aprobó 2; se evita escribir capturas históricas sobre el proyecto. Se utilizó el Node existente, sin instalar dependencias. `architecture:check` mediante `node tools/auditar-arquitectura.cjs --check` y `git diff --check` aprobaron. Se inspeccionaron las capturas de escritorio claro y celular oscuro, corrigiendo la cabecera heredada y la superposición de pestañas antes de la validación final. No se ejecutó la suite completa ni se recompiló Supabase: su fuente no cambió.

Selector de tema (23/11/2026): la fachada muestra sol, Modo claro, interruptor azul y Modo oscuro con luna. Reutiliza el mismo control, eventos y clave adc-login-theme. En pantallas angostas ocupa una fila propia. Verificado con teclado y en cinco anchos, sin modificar el acceso habitual ni los formularios.

Actualización del selector de tema (27/11/2026): se restauró el botón compartido Light/Dark de la pantalla de ingreso (`#adcSharedThemeContent` y `selector-tema.css`) quitando la sobreescritura visual de `inicio.js` e `inicio.css`, manteniendo `position:static;margin:0` dentro de `.adc-start-tools`, el soporte por teclado, la clave `adc-login-theme` y el diseño responsivo.

Retiro visual de Mis trámites (1) (27/11/2026): en `body.adc-inicio-shell` se oculta `#adcTramitesToggle` y `#adcTramitesMenu`, se renombra visiblemente «Mis trámites 2» (`#adcTabTramites2`, `#adcTramites2Title` y botón de retorno) a «Mis trámites» y se redirigen los accesos y `tab('tramites')` hacia `tramites2` (grilla móvil de 2×2 para 4 pestañas). `#adcTramitesMenu` permanece en el DOM para compatibilidad del arranque histórico, índices `base-*` de ADC Studio y modo clásico (`adc-inicio=0`).

## Nuevo Inicio — revisión local del 03/12/2026

Rama: `prueba-inicio-docente`. Sin commit, push, publicación ni migraciones. Se conservaron los cambios previos de clima y documentación. Se mantiene Modo Candado: no se habilitan herramientas de edición restringidas ni se modifican formularios protegidos.

Distribución: encabezado completo; grilla 32/40/28; bienvenida sobre izquierda y centro; próxima clase izquierda; accesos centro; clima, recomendación y día no laborable a la derecha; noticias abajo a todo el ancho. Tablet usa dos columnas y celular apila los bloques principales antes de los complementarios. No se usaron las líneas rojas como bordes. Se reutiliza el logo original disponible (difiere del logotipo ilustrativo de las imágenes), tema y menú de trámites actuales.

`inicio-dia.js` adapta `inst`, `entries`, `djIntervals`, `djPeriods`, `adcOLCalendarClosed`, `adcOLCalendarCoverage`, catálogo escolar y navegación existente. Usa hora Argentina, vigencias, clases en curso y solapamientos; limita la búsqueda al calendario disponible 2026. El detalle selecciona la fecha real en Agenda y muestra el contexto institucional. No agrega una agenda nueva. Noticias: conectar la futura fuente a `adcInicioDay.setNews([{title,source,date,description,url}])`; admite HTTPS, elimina URLs duplicadas y tiene desplazamiento manual, controles, teclado y táctil. No hay ingestión ni publicaciones ficticias.

Open-Meteo se reutiliza con caché en memoria de 30 minutos, búsqueda por localidad de la institución, consulta horaria, estados de error y atribución. Documentación comprobada: https://open-meteo.com/en/docs. Recomendación explícita: probabilidad horaria >=50 % durante el intervalo de clase sugiere paraguas; no se denomina alerta oficial. Sin cobertura horaria o con datos vencidos se informa la limitación. No hay credenciales nuevas ni almacenamiento sincronizable nuevo.

Verificación local: `inicio-dia.test.cjs`, `inicio.test.cjs`, `inicio-clima.test.cjs`, `cuenta-menu.test.cjs`, `notificaciones-campana.test.cjs`, `navegacion.test.cjs`, `ol01-guia.test.cjs`, `dl01-interfaz.test.cjs`, `dj01-vpi-maestro.test.cjs`, `dj02-vpi-prueba.test.cjs`. Fixtures locales; no prueba online de cuentas o precisión meteorológica. Sin suite completa ni recompilación Supabase porque no cambió su fuente. Capturas 390/768/1440, Light/Dark, en `artifacts/inicio/`; prueba de desborde adicional a 320. Comparación visual: posiciones y jerarquía coinciden con el boceto; sin ilustración paisajística ni noticias de ejemplo.

Pendientes para aprobación final: fuente editorial de noticias; cobertura de calendarios posteriores a 2026; pruebas físicas de dispositivos y online. La selección manual de localidad se limita a esta visita. Las pruebas históricas se actualizaron sólo por la nueva bienvenida y cantidad/disposición de accesos.

Cierre de integración: se agregó el acceso de lectura `adcRequestCalendarView.eventsForInstitution` al calendario existente para consultar eventos locales por alcance sin duplicar reglas. El próximo evento combina esa consulta con el catálogo escolar y conserva aplicación a confirmar. La guía busca primero controles de horarios disponibles y usa un dato institucional si todavía no existe un intervalo. El saludo consulta metadata de la cuenta con el cliente existente cuando falta nombre en perfil. Ajustes reutiliza su control y conserva su visibilidad bajo Candado. El cambio de cuenta invalida el contexto de clase y el caché meteorológico. Capturas reproducibles con `node tools/inicio-capturas.cjs`.

Saludo (03/12/2026): se incorporó la imagen aportada assets/img/acceso/image-gen-3.png, alineada a la derecha y al pie de la bienvenida, con adaptación móvil y contraste Dark. El saludo personalizado conserva la manito 👋🏽. Prueba de Inicio y architecture:check aprobadas; capturas locales regeneradas.

Publicación autorizada el 03/12/2026: el propietario pidió commit, push y publicación del nuevo Inicio con ilustración y saludo 👋🏽. Se excluyen y conservan los cambios locales independientes de DJ-01. La publicación usa main y el workflow Pages existente, sin cambios remotos en Supabase. Verificación previa: 26 pruebas CI aprobadas, architecture:check y regresiones de Inicio/formularios. El resultado remoto debe comprobarse mediante Actions y build-info.json.

Fondo interior (03/12/2026): por pedido del propietario se conectaron fondo-escolar-light.png y fondo-escolar-dark.png desde interfaz/fondo.css para todas las secciones internas, con imagen fija y cobertura del viewport según data-theme. Login sin cambios. Se conservan superficies opacas de tarjetas y documentos y se limita a pantalla, sin modificar impresión. Verificados fondos en ocho destinos internos con ambos temas, anchos 390/1440 sin desborde; pruebas Inicio/cuenta y architecture:check aprobadas. Cambio local, todavía sin publicación.

Fondo aprobado y publicación autorizada (03/12/2026): mosaico de 340 × 340 px repetido, aproximadamente 18–24 repeticiones en 1920 × 1080, con las imágenes Light/Dark aportadas por el propietario. Se sustituye la cobertura ampliada inicial por este tamaño aprobado. Se conserva el selector y la preferencia histórica; sin cambios a la interfaz del login ni a documentos imprimibles. Publicación desde main; cambios independientes DJ-01 excluidos.

Subsolapas Mis trámites (03/12/2026, revisión local): se sustituye el desplegable por una fila persistente fuera del encabezado principal, seguida por breadcrumb de 12 px. Orden aprobado: Trámite Nuevo (búsqueda actual), Trámite paso a paso (selector de motivo y asistente existente), Catálogo de Formularios y Mis Borradores. Se conservan navegación, guardas y almacenamiento; en móvil se organiza en 2 × 2. La fila permanece en los documentos del recorrido y se oculta al ir a otras secciones. El asistente reutiliza su diálogo, preguntas y sesiones. Prueba de navegación cubre cuatro opciones, teclado, breadcrumb, borradores y rechazo de salida por cuota. La prueba de búsqueda excluye sólo los textos dinámicos de clima/recomendación al comparar el HTML de Inicio. Cambios locales sin publicar.
