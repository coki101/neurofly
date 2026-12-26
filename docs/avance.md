# Registro de entrega — Neurofly web

## 26 de diciembre de 2026: recuperación del arranque web

- Incidencia: pantalla estática «Loading the connectome…» en el sitio Render.
- Diagnóstico: el HTML y los 73 módulos de la publicación inicial coincidían byte a byte con una compilación local. El mensaje era también el marcador inicial de HTML, por lo que un fallo al importar un módulo no tenía retroalimentación visible; el cargador web original descargaba los datos secuencialmente mediante XHR síncrono, sin límite temporal explícito.
- Cambios: entrada web mínima con error de importación y botón de reintento; descarga del manifiesto y archivos reales por `fetch` con hasta cuatro descargas simultáneas, límite temporal y un reintento, comprobación de tamaños, barra con porcentaje/MB y errores explícitos. El ensamblado y los hashes científicos se mantienen. No se modifican los datos, el modelo neuronal, las condiciones de uso ni la interfaz principal.
- Pruebas ejecutadas localmente: `npm --prefix windows run webtest`, `node windows/tools/check-i18n.mjs --strict`, `npm --prefix windows run web:build`. El nuevo test HTTP usa los datos verdaderos y el worker de producción, comprueba los tres modelos byte por byte contra Electron, detecta y reintenta una respuesta truncada y verifica el progreso y paralelismo (4). Las pruebas anteriores también pasan.
- Pendiente: comprobación visual/WebGL completa en un navegador físico; el binario Chromium del entorno de pruebas no está disponible. La causa exacta de la sesión del usuario no puede determinarse sin la consola del navegador.

## Reproducir

```sh
npm ci --prefix windows --omit=dev --ignore-scripts
npm --prefix windows run webtest
node windows/tools/check-i18n.mjs --strict
npm --prefix windows run web:build
node windows/tools/serve-web.mjs
```

Render: Static Site, rama `main`, directorio de publicación `mobile/www`; no requiere GitHub Actions ni servidor de pago.

## Identidad NeuroFly — 26 de diciembre de 2026

- Nueva marca visible: NeuroFly. Logotipo original vectorial en formato horizontal, símbolo NF, PNG transparente, favicon PNG de 32 px e ICO multirresolución (16–256 px). Los archivos nuevos están en `windows/assets/brand/` y se publican con el build web.
- Se actualizaron título, metadatos de pestaña, cabecera, inicio, móvil, diálogo de términos, exportaciones, marcas de fotografías y recursos de escritorio. Los identificadores internos de almacenamiento se conservan para no perder preferencias y partidas. Los textos legales, licencias, autores, datos y sus avisos de atribución se mantienen intactos.
- Validación: `npm --prefix windows run webtest`, `npm --prefix windows run web:build`, `node windows/tools/check-i18n.mjs --strict`, `node windows/test/saveiotest.js` (11 comprobaciones). Los tests confirman título, enlaces de iconos, nuevos recursos y conservación del aviso de copyright original. El PNG se revisó visualmente a 32 px y el logo en tamaño completo; no se realizó prueba gráfica integral de Electron ni empaquetado Windows en este entorno.

## 26 de diciembre de 2026 — Prompt 1/3 · sistema visual y recursos landing

**Rama:** landing-development, desde main bcd1164e2b8559c163198310e38e4eee11611aa1. Se conserva main; sin GitHub Actions, sin nuevo despliegue Render y sin modificaciones del simulador, modelos, rutas, licencia, copyright o datos. Render se comprobó en solo lectura: Static Site, rama main, previews desactivadas.

### Entrega
- `windows/assets/neurofly/`: 127 recursos inventariados (124 gráficos decodificados y 3 componentes), 19,032,247 bytes, más `assets-manifest.json`. 14 fuentes artísticas independientes: hero escritorio y móvil; hábitat, cerebro, investigación, economía; roadmap horizontal y vertical; fly/brain transparentes y ambiente aislados; pipeta y neurona móvil; fondo social. Exportaciones WebP/AVIF, masters nativos, variantes de hasta 3840 px de ancho, Open Graph, banner, identidad NF, iconos, texturas y animaciones opt-in. Recursos de marca existentes del simulador no se sustituyeron.
- Documentación: `docs/design-system.md`, `docs/assets-manifest.md`, este registro. Todos los recursos llevan atributos de procedencia, licencia/ausencia de licencia separada, dimensiones, peso y SHA-256 en el manifiesto JSON. No se incluyeron las referencias privadas.
- Test: `windows/test/neurofly-assets-test.mjs`, comprobación del inventario y ciclo de vida de parallax. Sin dependencias runtime nuevas. Sharp/ImageMagick del entorno de edición se usaron fuera de la aplicación para conversiones y QA, no se añadieron al package/lockfile.
- Se revisaron las dos maquetas (desktop 1024×1536, móvil 724×2172) y se inspeccionaron los 14 masters con escala de revisión: estética macro científica, verde/cian, fondo oscuro, partículas y texturas; arte original, no resultados científicos. La identidad NF se revisó a 16 px y logo en tamaño horizontal, Open Graph comprobado visualmente. Composiciones con diferencias naturales de una ilustración original respecto de la referencia (posición/tamaño de la mosca, ramificación del cerebro y luz); el ajuste de layout y composición con texto HTML se reserva para la fase 2.

### Pruebas y resultados reales
| Prueba | Resultado |
|---|---|
| npm ci --prefix windows --omit=dev --ignore-scripts | PASS, Three.js instalado; sin incorporar dependencias al proyecto |
| npm --prefix windows run web:build | PASS, 74 módulos, 16 ficheros de datos (30.1 MB), 57 de anatomía (78.7 MB) |
| npm --prefix windows run webtest | PASS; huellas SHA256 y cargador HTTP/worker de los tres modelos reales; bytes idénticos al escritorio; respuesta truncada reintentada |
| npm --prefix windows test | NO COMPLETO: pretest se detiene por ENOENT en windows/assets/connectomes/hemibrain-v1.2.json. Confirmado que el archivo no existe en el árbol original main. Las comprobaciones anteriores al fallo pasaron, incluidas traducciones, hábitat, world edits, bodyfeedback, cache, eye readback, journal y recording package. |
| 26 scripts de la cadena test ejecutados individualmente (webbuildtest ya se ejecutó vía webtest) | 26 PASS, 0 FAIL, incluido run-models, science, sensory, mechanics, experiments, history, display, locomotor, save, vision, etc. |
| node windows/test/specimenservicetest.js y node windows/test/swctest.js | Ambos PASS, comprobaciones tras el punto de fallo del pretest |
| python3 -m unittest discover -s tests -v | 17 PASS |
| Decodificación local Sharp/ImageMagick | 124 archivos gráficos abiertos; se verificaron dimensiones, canales alpha, frames ICO y píxeles transparentes 0→255 en logotipo, NF 16, fly y brain. |
| node windows/test/neurofly-assets-test.mjs | PASS, 127 recursos, 14 fuentes, formatos, hashes, tamaños, reduced motion y teardown de parallax |
| Producción (solo lectura) | GET https://neurofly.onrender.com/ HTTP 200, título NeuroFly; en Chrome se observó arranque hasta el diálogo original Before you start, términos no aceptados por cuenta del usuario. No se cambió la publicación. |

### Limitaciones / siguiente fase
- La generación de origen produce 1024–2172 px según el aspecto. Las salidas de ancho 3840 px se reescalaron desde esos masters; no se afirma que sean renders nativos 4K. Revisar a 1:1 en pantallas 4K en fase 2.
- Falta el fixture hemibrain (preexistente), no se inventó ni se descargó nada que alterase el dataset. Resolver su adquisición autorizada por separado si se requiere npm test completo. La app y el worker de sus tres modelos pasan webtest.
- No se ejecutó E2E gráfico post-consentimiento ni prueba Electron; el Chromium local del entorno tiene launcher sin binario, y la página pública requiere consentimiento de términos. No se certifican FPS ni rendimiento WebGL en dispositivos físicos. El kit es de recursos y animaciones base: falta integrar las visuales reales, hacer revisión visual responsive de la landing y resolver rig/oclusión realista del ala.
- El sistema económico, token, Research-to-Earn y roadmap siguen siendo propuestas condicionadas a licencias y financiación. No autorizar comercialización ni mostrar datos ilustrativos como medidos.
- En fase 2: crear portada responsive, conectar explícitamente la app sin cambiar su código interno, incorporar el kit a la salida del build, cargar assets responsivos de forma selectiva, crear configuración de CA/redes sin inventar direcciones, activar animaciones con fallback estático y evaluar visualmente con las dos referencias. Mantener avisos de atribución y términos, realizar E2E con consentimiento autorizado. Sin publicación antes de la orden correspondiente.
