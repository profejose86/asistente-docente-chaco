# DJ-01: revisión con Mi Perfil Docente

La revisión se integra en `tramites/dj01-casilleros.js` y su CSS compartido, dentro de `#djPreview`. El acceso directo y los procedimientos que abren DJ-01 utilizan este mismo visor. No se modifican los módulos de navegación, los paneles laterales ni sus acciones, pasos o progreso.

Se comparan las correcciones de los casilleros con los datos de origen vigentes del formulario. La fila se marca en ciruela suave; sólo los días de lunes a viernes que difieren reciben borde naranja. Las equivalencias de formato de horas y fechas no generan diferencias. Los avisos existentes de superposición y cantidad de horas conservan sus colores, detalles y acciones; el contorno naranja identifica una diferencia con el perfil cuando ambos avisos coinciden.

Los avisos distinguen datos diferentes, filas manuales sin cargo de origen, filas vaciadas y cargos del perfil no seleccionados. Para estos últimos se solicita revisar si corresponde incluirlos: no se infiere vigencia ni obligación legal. Las reglas particulares de traslado se comparan con su contexto y no se consideran errores por sí mismas.

Usar datos del perfil retira exclusivamente las correcciones de la fila indicada; quitar una fila manual retira sus datos manuales; incorporar un cargo reutiliza `djSelect`. Revisar perfil usa la navegación existente y sus guardas. No se modifican automáticamente los datos del perfil. La sincronización histórica de fechas Desde/Hasta permanece intacta; su comparación utiliza la fuente vigente para no avisar contra una captura anterior a esa sincronización.

Confirmar una diferencia sólo retira sus marcas para la revisión actual: conserva los datos y permite volver a revisarla. La confirmación dura en memoria, se invalida al editar los datos comparados o cambiar cuenta/contexto, y no agrega almacenamiento, historial ni sincronización. Recargar pide revisar de nuevo. Los avisos no bloquean las salidas ni alteran la validación existente.

Los resaltados y las tarjetas no se exportan al PDF y se ocultan en impresión. Las copias de Historial y Borradores conservan su comportamiento sin nuevas tarjetas de comparación. Se mantienen el PDF oficial, sus dos páginas, los IDs de casilleros, las claves, las correcciones no afectadas y el orden de scripts.

Pruebas locales: `tests/dj01-profile-review.test.cjs`, con casos de normalización, omisiones, filas manuales, confirmación/reapertura, impresión, PDF de dos páginas, historial, contexto de traslado y aislamiento de confirmaciones. `tests/support/dj01-profile-review.cjs` verifica el visor real tanto directamente como desde las pruebas de Enfermedad común y Largo tratamiento; compara el HTML de sus paneles antes/después de marcar y confirmar. Son fixtures ficticios, sin comprobación con cuentas reales.

La regresión relacionada ejecutó 13 pruebas: 11 aprobadas y dos fallidas de `dj01-casilleros.test.cjs` (referencia del domicilio en revisión de Hoja 2 y visibilidad del resumen del perfil). Ambas fallas se reprodujeron sirviendo el JS y CSS de HEAD anterior, sin sustituir los archivos de trabajo. No se corrigen funciones ajenas como parte de esta integración. Las 41 pruebas de CI aprobaron.
