# Corroboración de feriados y cobros

La tarea de Pages ejecuta la revisión todos los días a las 07:00, 12:00 y 18:00 de Argentina y en cada publicación. GitHub puede demorar el inicio: se registra la hora efectiva, no se inventa una revisión a las 07:00 exactas. `tools/revisar-slides.cjs` genera `dist/assets/datos/slides-revision.json` después del control existente de PDFs del calendario. Se publica el informe sin hacer commits automáticos ni modificar fechas aprobadas. Inicio consulta el informe cada cinco minutos y al ingresar, no los sitios externos desde cada navegador.

Las consultas de fuentes se ejecutan en el job Linux `fuentes`; el build existente sigue en Windows y recibe ambos informes como artefactos del mismo workflow. El transporte HTTPS es compartido con el calendario: si Node no puede consultar la fuente, se prueba curl con los certificados del sistema. No se desactiva TLS y cada redirección se valida antes de solicitarla. Los timeouts y bloqueos persistentes se publican como errores de verificación.

## Qué se comprueba

Se reutiliza el catálogo real de Inicio para enumerar los slides públicos, incluidos los ocultos, las localidades y los niveles disponibles. Se comparan encabezado, concepto, detalle, fuente, texto del enlace, fecha inicial, fin de vigencia, fecha del calendario y alcance. Los borradores personales y eventos privados de los docentes no se suben al monitor; una ficha sin contexto público queda sin confirmar.

Se consultan el JSON anual de feriados nacionales, el índice del calendario escolar y sus PDFs ya controlados, las cinco primeras páginas de noticias del Gobierno del Chaco y el banco. Se descubren enlaces nuevos y se extraen fechas, importes, horarios y expresiones de cancelación/postergación como **propuestas para revisar**, no como hechos aprobados. Los documentos normativos nuevos o modificados provocan una advertencia. Una fuente que desaparece no se interpreta como cancelación.

La cobertura es explícitamente acotada: páginas no consultadas, comunicados exclusivamente municipales, redes sociales y novedades fuera de las fuentes oficiales registradas no se consideran comprobados. Los asuetos locales no pueden figurar como verificados sin corroboración municipal. La falta de conectividad o los límites de consulta tampoco equivalen a ausencia de cambios. El banco puede rechazar consultas automatizadas; en ese caso se informa el fallo y no se anuncia verificación completa del cronograma.

## Estados y revisión humana

- **Verificado:** el administrador cotejó todos los campos con una fuente oficial específica; la versión del documento y el contenido mostrado siguen coincidiendo y la búsqueda de novedades está disponible. Una URL que responde 200 o un hash coincidente por sí solos no bastan.
- **Cambio detectado:** cambió la fuente, el contenido manual o el conjunto de novedades revisadas.
- **No confirmado:** falta una revisión inicial, una fuente específica o contexto suficiente. Las estimaciones de cobro se muestran con fecha pendiente de confirmación.
- **No se pudo verificar:** falló una fuente necesaria, el informe está ausente o tiene más de 30 horas.

Cada tarjeta muestra estado y, si existe, última verificación exitosa; el detalle completo está en el título accesible y en Slides. Un fallo conserva la última fecha exitosa y no la reemplaza con la del intento fallido. El informe mantiene las últimas 30 tandas de cambios, conservadas desde el informe público previo. Si no se puede recuperar ese informe anterior, no se inventa un historial ni una última verificación.

En «Corroborar datos y revisar novedades» el administrador compara datos publicados y pendientes, lee el extracto y abre la fuente completa. Puede escoger una fuente descubierta, corregir el texto y confirmar expresamente el cotejo de fechas, importes, destinatarios y condiciones. «Descartar cambio» conserva la advertencia y no declara los datos corroborados. Confirmaciones y rechazos usan el campo opcional `reviews` de la operación histórica `homeSlides`, el mismo historial, borrador, CAS y publicación de Studio. Los cambios requieren Publicar selección. Ninguna tarea remota sobrescribe ediciones del administrador ni publica automáticamente una interpretación normativa.

## Límites y seguridad

La revisión de PDF usa el hash observado por la tarea de calendario en las tres horas anteriores; no afirma extraer o interpretar jurídicamente su contenido. La aprobación inicial requiere lectura humana. Una novedad ambigua o una discrepancia permanece pendiente. Tampoco se garantiza disponibilidad de sitios externos ni detección instantánea entre ejecuciones.

El cliente compartido `servicios/revision-slides.js` valida dominios, vigencia del informe y correspondencia de contenido y revisiones. Las consultas del job usan sólo HTTPS, dominios oficiales enumerados, redirecciones controladas, límite de tamaño, concurrencia y presupuesto acotados, y dos intentos por fallo. No hay secretos ni clientes Supabase nuevos. Los reportes contienen sólo los datos editoriales públicos. Los metadatos de revisión se validan en el contrato del proyecto y sobreviven a Deshacer/recarga. Un cambio de cuenta detiene las operaciones visuales de revisión.

`tests/slides-revision.test.cjs` prueba confirmación explícita, campos, eventos ocultos, nuevas postergaciones, edición manual, fallos, caducidad, enlaces y redirecciones, programación e historial. La prueba de Chrome de Slides simula aprobación y publicación y comprueba los estados Verificado/Cambio detectado desde otra cuenta. Las pruebas con fixtures no acreditan disponibilidad online de cada fuente: las consultas reales y el resultado del despliegue se informan por separado.
