# Actividad de usuarios · Administración

El acceso se incorpora al final del arranque de `index.html`, después del registro histórico del editor. El botón «Admin» se ubica a la derecha del avatar, junto al margen superior derecho; despliega «⚙ Ajustes» y «Actividad de Usuarios». El primer acceso abre el editor existente mediante su tuerquita, verificando también `adcEditorAccess.isAdmin()`, y el segundo abre las tarjetas de actividad. El desplegable admite teclado, Escape y cierre al pulsar afuera; se presenta fuera del encabezado para evitar recortes por sus ajustes visuales. Sólo se muestra tras verificar `adcAuth.user()` y `adcAuth.isAdminUser()`. La navegación queda bloqueada para otras cuentas y las tarjetas se vacían al cambiar o bloquear la cuenta; las respuestas pendientes se descartan. La autorización definitiva reside en la función SQL de informe: requiere el rol `admin` en `app_metadata` y el correo administrativo que ya utiliza ADC. No se concede acceso directo a las tablas a usuarios autenticados ni anónimos.

## Qué se muestra

- Usuarios distintos con accesos o actividad en el período, tiempo activo aproximado acumulado, aperturas observadas y cuentas con señal reciente.
- Tarjetas por cuenta con nombre del perfil mínimo, correo, accesos, tiempo y última señal.
- Cantidades por tipo de evento y últimas 100 acciones, filtrables por usuario. El período admite hasta 31 días, interpretados con la fecha local del navegador.
- Las aperturas de sesión representan visitas autenticadas a ADC, no un historial exhaustivo de autenticaciones de Supabase; una recarga puede iniciar otra visita. No se reconstruye el pasado.

El tiempo se estima por intervalos de 30 segundos únicos por usuario, calculados con hora del servidor. Varias pestañas en el mismo intervalo no suman tiempo doble. Sólo se envían señales mientras ADC está visible y hubo interacción reciente; después de 5 minutos sin interacción se pausa. Cada intervalo puede redondear hasta 30 segundos. «Activo recientemente» significa una señal en los últimos 90 segundos; cerrar una pestaña o perder conexión no garantiza una señal final. No mide conexión permanente, atención exacta ni horas de trabajo.

## Datos y límites

Se registran códigos cerrados para navegación, apertura de formularios, solicitud de vista/descarga/impresión, pasos preparados y errores genéricos. No se envían valores de campos, motivos clínicos, documentos, texto de errores, URLs, teclas, dirección IP ni datos del dispositivo desde este módulo. Los eventos tienen un límite de frecuencia y las cantidades corresponden a eventos registrados; no son un registro forense exhaustivo. Los formularios del catálogo genérico se agrupan como «Formulario del catálogo». Una solicitud de salida no confirma impresión, descarga completada ni presentación administrativa.

`servicios/actividad-usuario.js` no conserva una cola offline ni agrega claves de almacenamiento. Usa el único cliente de `supabaseClient.js` a través de `adcAuth.activity`; cada petición verifica propietario y fija su JWT. Una falla del registro no impide trabajar. Un aviso visible informa el registro mínimo cuando está habilitado. La limpieza de registros anteriores a 90 días se ejecuta al consultar el informe; sin consultas, pueden permanecer hasta la próxima limpieza. Las copias en respaldo del proveedor siguen su política de retención.

## Habilitación

La migración `supabase/migrations/202612090001_adc_activity.sql` crea tablas privadas, índices y tres funciones RPC. Fue aplicada el 09/12/2026 al proyecto configurado `tdjbpgoelqvuoaydinxo`, tras autorización específica del propietario. SHA-256 del SQL aplicado: `935ad1e0adfd4ca3d5a739cda8134c25bc4f3412904bda855f32803ab3aa24ec`. Se verificaron las cuatro tablas con RLS forzado, sin acceso directo de `anon` ni `authenticated`, y las tres funciones con búsqueda de esquema fija. El informe rechazó una cuenta sin rol admin y la llamada RPC sin sesión devolvió HTTP 401. La verificación SQL se revirtió sin guardar datos de prueba y no consultó actividad privada.

La captura queda habilitada en la base (`adc_activity_settings.enabled=true`). El historial empieza al desplegar y utilizar el cliente que incorpora el panel y el recolector. La configuración permite suspender la captura desde administración SQL; el navegador no puede cambiarla. La lectura administrativa sólo muestra actividad realmente almacenada.

Verificación local: `actividad-admin-rls.test.cjs` ejecuta PostgreSQL aislado con cuentas distintas, intentos de acceso anónimo, suplantación de sesión, rol falso en `user_metadata` y deduplicación entre pestañas; `actividad-admin-browser.test.cjs` comprueba tarjetas con fixtures, temas, móvil, navegación protegida y descarte de respuestas de cuentas anteriores; `actividad-usuario.test.cjs` comprueba pausa, privacidad de eventos y cambio de propietario. Las verificaciones remotas anteriores validan estructura y denegaciones de acceso; aún no se probó el recorrido publicado de la nueva solapa.
