# Documentación de Asistente Docente Chaco (ADC)

Índice de referencia para ubicar rápidamente la documentación activa, las fuentes normativas y el archivo histórico del proyecto.

## 1. Arquitectura y Contratos Vigentes
- [arquitectura-auditoria.md](arquitectura-auditoria.md) — Auditoría razonada de módulos, reglas y límites.
- [arquitectura-mapa.md](arquitectura-mapa.md) — Mapa vivo de entradas, scripts, CSS y dependencias (generado con `npm run architecture:audit`).
- [estructura.md](estructura.md) — Estructura general del repositorio y componentes principales.
- [publicacion-online.md](publicacion-online.md) — Empaquetado y publicación en GitHub Pages (`tools/publicar.cjs`).
- [sincronizacion-usuarios.md](sincronizacion-usuarios.md) y [supabase-staging.md](supabase-staging.md) — Persistencia por cuenta (`adcUserStorage`), sincronización CAS y staging de Supabase.
- [adc-studio.md](adc-studio.md) y [editor-local.md](editor-local.md) — ADC Studio, puente local y guardado atómico de ajustes.

## 2. Módulos Funcionales y Trámites
- [inicio-fachada.md](inicio-fachada.md) — Pantalla de Inicio («Mi día docente»).
- [calendario-niveles.md](calendario-niveles.md) — Calendario escolar oficial y niveles educativos.
- [mt2-01.md](mt2-01.md) y [mt2-visor-compartido.md](mt2-visor-compartido.md) — Mis Trámites 2, catálogo, buscador y visor compartido.
- [ol01-revision.md](ol01-revision.md) y [ol01-contexto-recorrido.md](ol01-contexto-recorrido.md) — Formulario oficial `OL-01` e integración en recorridos.
- [tra01-largo-tratamiento.md](tra01-largo-tratamiento.md) — Recorrido `TRA-01` de Enfermedad por Largo Tratamiento.
- [motor01-contrato-apertura-guardado-cierre.md](motor01-contrato-apertura-guardado-cierre.md) — Contratos `VPI-01`, `ACC1` y Motor-01.
- [formularios-pdf-preparados.md](formularios-pdf-preparados.md) — Esquemas de formularios oficiales preparados.

## 3. Referencias Normativas
- [referencias/Nomenclatura.pdf](referencias/Nomenclatura.pdf) — Nomenclador oficial de licencias y permisos docentes del Chaco.
- [referencias/nomenclatura-licencias.md](referencias/nomenclatura-licencias.md) y [referencias/nomenclatura-licencias.json](referencias/nomenclatura-licencias.json) — Extracción estructurada del Nomenclador.

## 4. Archivo Histórico y Prototipos de Referencia
- [archivo/REVIEW_ADC_v60.md](archivo/REVIEW_ADC_v60.md) — Revisión histórica de la versión v60.
- [prototipos/inicio-original.html](prototipos/inicio-original.html) — Prototipo base de Inicio (conservado como referencia de pruebas automatizadas).
- [structure-manifest.json](structure-manifest.json) — Extracción histórica de una migración previa (no describe la arquitectura actual).
