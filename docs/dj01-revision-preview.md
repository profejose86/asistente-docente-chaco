# Propuesta local de revisión de DJ-01

La integración real del visor compartido se documenta en [revisión con el perfil](dj01-revision-perfil.md). Esta página conserva únicamente el ejemplo visual ficticio aprobado.

Inicio: `node tools/dj01-revision-preview.cjs`. Abrir `http://127.0.0.1:8772/revision-dj01`.

La vista utiliza el PDF oficial y `adcDJ01Casilleros`, sin modificar el formulario productivo. Presenta datos ficticios y tres situaciones: un horario diferente, un cargo sin coincidencia en el perfil y otro pendiente de incorporar. Ciruela identifica las filas por revisar; naranja identifica únicamente los horarios diferentes. Los botones permiten corregir o confirmar la diferencia en memoria y restablecer el ejemplo. Las marcas se excluyen de impresión.

No implementa todavía comparación automática, vigencia ni asociación de cargos reales. No lee datos docentes, no guarda borradores, no utiliza Supabase y no incorpora recursos a las entradas productivas. El almacenamiento requerido por el renderer se adapta en memoria sólo dentro de esta página aislada. El servidor reutiliza la entrega de recursos de `dev-server.cjs` y escucha únicamente en loopback. La página permanece fuera del artefacto publicado, dentro de `tools/`.

Verificación local: renderer oficial, fondo PDF, corrección y confirmación de las tres situaciones, restablecimiento, diálogo de perfil, marcas excluidas de impresión y viewport de 390 px sin desborde de página (la planilla conserva desplazamiento horizontal). No acredita comparación con un perfil real ni exportación PDF nueva.
