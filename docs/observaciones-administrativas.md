# Observaciones administrativas · ADM-LIC-01

## Aplicación autorizada

La migración `supabase/migrations/202612150001_adc_admin_notes.sql` crea dos tablas: `adc_admin_notes` (última observación por cuenta y motivo) y `adc_admin_notes_history` (revisiones anteriores). No cambia datos, reglas ni políticas de las tablas docentes. El propietario autorizó expresamente aplicarla y publicar el cliente el 15/12/2026. Se aplicó en el proyecto configurado `tdjbpgoelqvuoaydinxo`: ambas tablas tienen RLS, sin acceso directo para `anon` ni `authenticated`; las dos RPC permiten ejecución autenticada, bloquean la anónima y verifican el permiso administrativo internamente. No se crearon observaciones de prueba remotas.

Sólo se permiten dos RPC: lectura y escritura con revisión esperada. Ambas verifican `auth.uid()`, rol `app_metadata.adc_role = admin` y el correo administrativo ya utilizado por ADC. Se fija `search_path`, se habilita RLS y se revoca acceso directo a las tablas incluso para usuarios autenticados. No hay lectura entre propietarios ni permiso anónimo; los metadatos editables por el usuario no autorizan acceso. Se reutilizan el cliente Supabase único y `syncSession`, que fija identidad y JWT por petición.

## Guardado, conflictos y recuperación

El administrador edita una observación de hasta 20.000 caracteres y pulsa **Guardar observaciones**. La escritura usa CAS por motivo: una revisión antigua no puede reemplazar otra más nueva. La interfaz sólo confirma guardado después de releer y verificar el resultado. Si detecta conflicto, mantiene el texto local y permite comparar la versión remota; adoptar su revisión exige una acción explícita antes de volver a guardar. No existe upsert global.

Cada edición conserva además un borrador por cuenta mediante `adcUserStorage`, con clave lógica `adc_admin_license_note_v1:ADM-LIC-NNN`. Se clasifica como sólo local y se excluye de la sincronización docente. El respaldo se verifica tras escribir y hereda el control de revisiones entre pestañas. Una falla de cuota no se anuncia como guardado. Los borradores incompletos no se suben automáticamente. No hay sincronización en segundo plano de notas administrativas.

Las revisiones anteriores se conservan en la segunda tabla; la interfaz ofrece las últimas 20 en **Versiones anteriores**. Para recuperar una versión, se puede copiar su texto y guardarlo como una nueva revisión. No se eliminan revisiones previas. Los respaldos locales permanecen separados por cuenta; bloquear o cambiar de cuenta vacía el contenido visible sin borrar los registros durables. No registrar datos médicos personales.

Si el servicio no está disponible, la interfaz informa el problema y no anuncia disponibilidad entre dispositivos. Las observaciones de la versión temporal anterior sólo existían en memoria: los textos que ya se perdieron por recarga no pueden recuperarse.

## Verificación

`admin-notes-rls.test.cjs` aplica la migración en PostgreSQL aislado mediante PGlite y comprueba autorización, aislamiento, CAS, historial, límites y bloqueo anónimo. `admin-notes.test.cjs` simula dos dispositivos, conflictos, red y almacenamiento fallidos. La prueba del navegador comprueba edición, guardado verificado, recuperación tras recarga y comparación explícita de conflictos con servicios simulados. La verificación remota posterior a la migración consultó el esquema y los permisos; no se probó una sesión administrativa real ni una escritura de observaciones personales.
