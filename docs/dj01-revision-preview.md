# Propuesta local de revisión de DJ-01

La integración real del visor compartido se documenta en [revisión con el perfil](dj01-revision-perfil.md). El propietario aprobó reemplazar la presentación extensa de tarjetas por avisos y popups sobre el formulario. Esta página conserva la segunda propuesta visual con datos ficticios; la aplicación usa los datos reales y sus acciones compartidas.

Inicio: `node tools/dj01-revision-preview.cjs`. Abrir `http://127.0.0.1:8772/revision-dj01`.

La vista utiliza el PDF oficial, `adcDJ01Casilleros` y su geometría, sin modificar el formulario productivo. Presenta datos ficticios y tres situaciones: un horario diferente, un cargo sin coincidencia en el perfil y otro pendiente de incorporar. Ciruela identifica las filas por revisar; naranja identifica únicamente los horarios diferentes. No hay una hoja ni un listado de tarjetas de verificación.

Cada fila marcada tiene un botón «!»; el horario naranja también abre el popup. El cargo ausente aparece como un pequeño acceso «Cargo sin incluir» dentro de una fila vacía, sin incorporarlo automáticamente. Un contador discreto permite iniciar la revisión. Los popups muestran sólo el caso seleccionado, ofrecen corregir, editar en el mismo lugar o confirmar, y permiten pasar al aviso siguiente. Una confirmación breve deja el formulario a la vista. En celular el popup se acomoda abajo, con foco contenido, cierre y Escape. La navegación por avisos no cambia los datos.

Sólo «Verificar en Mi Perfil Docente» abre la simulación del cargo del perfil. Volver conserva la edición de la declaración. Guardar en esta simulación modifica únicamente el perfil ficticio en memoria y devuelve al mismo formulario. El prototipo no ejecuta la navegación ni el guardado reales de la aplicación. Las marcas y los popups se excluyen de impresión.

No implementa todavía comparación automática, vigencia ni asociación de cargos reales. No lee datos docentes, no guarda borradores, no utiliza Supabase y no incorpora recursos a las entradas productivas. El almacenamiento requerido por el renderer se adapta en memoria sólo dentro de esta página aislada. El servidor reutiliza la entrega de recursos de `dev-server.cjs` y escucha únicamente en loopback. La página permanece fuera del artefacto publicado, dentro de `tools/`.

Verificación local con navegador automatizado: renderer oficial, fondo PDF, apertura desde marcas/contador, cierre con Escape, edición de horario en popup, corrección y confirmación de las tres situaciones, restablecimiento, perfil ficticio con retorno sin pérdida de datos, impresión sin marcas y popup contenido en viewport de 390 × 844 px. La planilla conserva desplazamiento horizontal. No acredita comparación con un perfil real ni exportación PDF nueva.
