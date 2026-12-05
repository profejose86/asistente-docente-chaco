# TRA-01 · Enfermedad por largo tratamiento

Rediseño localizado del flujo `Mis trámites → Trámite Nuevo → Enfermedad por largo tratamiento` (`Enfermedad de largo tratamiento` en clave interna del catálogo), centrado en el visor editable del formulario oficial DL-01 y el panel lateral izquierdo «Tu trámite paso a paso».

## Flujo y arquitectura

1. **Preguntas previas a DL-01 (`assets/js/tramites/largo-tratamiento.js`):**
   El recorrido solicita, en tres pasos, el tipo de solicitud (`Solicitar la licencia por Primera Vez` o `Solicitar una Prórroga o Continuidad`), la institución de presentación y los días/período indicados. La opción de iniciar con «Consultar o continuar una solicitud iniciada» no se ofrece; las gestiones guardadas siguen disponibles con «Retomar gestión».
2. **Confirmación y apertura del visor editable DL-01:**
   Antes de crear la gestión se presenta un resumen de datos personales y de todos los cargos/espacios y horas de la institución seleccionada. Al confirmar, abre el visor oficial **DL-01 — Disposición de Licencia**, reutilizando las plantillas oficiales calibradas (`adcDL01BuildPdf` en `dl01-pdf.js` y `adcDL01ShowPreview` en `dl01-interfaz.js`) y los códigos de referencia del nomenclador interno (`121`–`128`, arts. `309-B 2`, `331-B`, `340-B` en `dl01-reglas.js`).
   - Precarga para la gestión seleccionada: apellido y nombres, DNI, sexo, institución, asignaturas/espacios curriculares, cargos y horas cátedra semanales, situación de revista (`Titular`, `Interino`, `Suplente`) y vigencia (`djPeriods`).
   - Agrupa los cargos dentro del visor en secciones compactas y desplegables por institución (`<details class="adc-long-inst-group">`), sin desplegar grillas extensas de intervalos horarios individuales.
   - Señala datos faltantes o inconsistentes junto al campo correspondiente y permite corregirlos únicamente para la gestión activa sin modificar el Perfil Docente.
3. **Panel lateral izquierdo «Tu trámite paso a paso» (`tra01-recorrido.js` + `largo-tratamiento.css`):**
   Muestra el subtítulo *Enfermedad por largo tratamiento*, barra de avance sobre documentos aplicables y el relevamiento documental en orden:
   1. `DL-01 — Disposición de Licencia`
   2. `OL-01 — Solicitud de Licencia`
   3. `DJ-01 — Declaración Jurada de Cargos y Horarios`
   4. `Nota de solicitud de licencia` (con modelo administrativo que detalla toda la documentación presentada, sin campos clínicos)
   5. `Certificado médico` (guía externa pág. 8 del Instructivo e ilustración orientativa, sin subida de archivos)
   6. `Dictamen médico — SIE` (seguimiento externo del circuito SIE / URM págs. 4–7, sin simular conexión con SIE)
   - Estados por documento: `Pendiente`, `En preparación`, `Preparado`, `Requiere revisión` y `No corresponde` (sólo cuando una regla verificada habilite esa excepción). Se explicita que `Preparado` no equivale a `Presentado` ni `Aprobado`.
4. **Prórrogas y continuidad:**
   Crea una gestión nueva sin alterar la anterior. Vincula automáticamente sólo si existe una única gestión previa para la institución elegida; si no hay una coincidencia única, deja la referencia pendiente en vez de asumir un origen. Reutiliza únicamente los cargos de la institución seleccionada, detecta diferencias respecto del Perfil Docente actual y destaca los datos que requieren revisión.
5. **Navegación jerárquica y diseño adaptable:**
   Actualiza el último segmento de los breadcrumbs (`tramites-navegacion.js`) según el documento activo (`DL-01`, `OL-01`, `DJ-01`, `Nota de solicitud de licencia`, `Certificado médico`, `Dictamen médico — SIE`) y permite volver a pasos previos sin perder cambios. Reutiliza el box compartido «Mi trámite paso a paso», manteniendo contenido y estados propios de largo tratamiento. En escritorio queda a la izquierda del visor y en móvil permanece expandido antes del formulario, igual que en Enfermedad o Lesión Común; conserva Light Mode y Dark Mode.
6. **Ventana final de descarga, impresión y paquete ZIP (`assets/js/documentos/zip-store.js` + `largo-tratamiento.js`):**
   Al marcar todos los pasos aplicables del recorrido como `Preparado`, se abre automáticamente la ventana `Tu documentación está lista` (y se habilita el acceso permanente `Descargar o imprimir formularios` en el panel lateral). Enumera toda la documentación con botones de ícono alineados a la derecha para descargar o imprimir cada formulario individualmente (`DL-01`, `OL-01`, `DJ-01` y `Nota de solicitud de licencia`, identificando como gestión externa el certificado y el dictamen SIE) y al pie permite **Descargar todo como ZIP** mediante `adcZipStore`.

## Persistencia y privacidad

Se mantiene la clave local `adc_tra01_largo_v1` en `adcUserStorage` (`syncable(key) === false`), guardando por separado identificador de gestión, tipo, `originId`, documentos y estados, cargos afectados, campos DL-01, `updatedAt` y `profileSnapshot`, conservando compatibilidad con registros históricos `version: 1` y sin almacenar información clínica sensible.
