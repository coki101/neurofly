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

## 26 de diciembre de 2026 — Prompt 2/3 · landing e integración con el simulador

**Rama:** `landing-development`, sobre el commit de Prompt 1 `d1ef2d8d369b3107354af2d7c3f91074c6f7fec5`. Se revisaron el README, las instrucciones AGENTS.md facilitadas por el propietario (no existe AGENTS.md versionado en la base), el sistema de diseño, inventario, licencias y las dos maquetas privadas (1024×1536 y 724×2172). No se incluyen las maquetas originales en Git. No se toca main, Render ni GitHub Actions.

### Implementación
- `windows/landing/index.html`: portada independiente, semántica y en inglés; header responsive, hash navigation, hero con narrativa y catalizador, dos CTAs, métricas derivadas, cuatro tarjetas enlazadas, Research-to-Earn, detalle de ingresos potenciales, roadmap 2027, footer con licencias y atribución original. Estado Genesis del simulador existente, no de la nueva landing; el resto de etapas se marcan Planned.
- `windows/landing/site.css`, `site.mjs`: composición responsive, parallax de profundidad aparente, pulsaciones sinápticas, impulsos animados, partículas, brillo y microdesplazamiento del ala, animación escalonada, tarjetas iluminadas con el puntero, contadores y línea neuronal horizontal/vertical; pausa por visibilidad, preferencias de movimiento reducido, alternativa estática sin WebGL. Header con menú teclado/Escape, foco visible, skip link, cierre al seleccionar enlace. Hero de 100svh incluido el header en escritorio; altura natural en móviles.
- `windows/landing/site-config.mjs`: configuración central única de CA, ticker, compra y X. Sin contrato ni perfil suministrado: CA: NOT ANNOUNCED, Token planned, Copy CA/BUY-IN desactivados e iconos X informativos, no enlaces falsos. Si se configura en el futuro, se valida la forma de una clave Solana (Base58, 32 bytes), se muestra completa, se copia con Clipboard API y se acepta sólo un enlace HTTPS Pump.fun o Jupiter que contenga exactamente el CA. Validar propiedad y autenticidad antes de configurar: una forma válida no acredita token, titularidad ni permisos.
- `windows/tools/build-platform.mjs`: build público de dos entradas; genera métricas desde el modelo real y protocolos en compilación; incluye kit original y SEO/OG/favicon; utiliza sin modificar el build original para `/app/index.html`, añade únicamente base de rutas y enlace de regreso en el HTML web generado. `windows/landing/app-return.css`: estilo de enlace de retorno.
- `windows/package.json` y `windows/tools/serve-web.mjs`: scripts `web:build` de plataforma y `web:build:studio` original; vista previa con índices de directorio y MIME correctos. No se añadieron dependencias runtime ni se cambió lockfile, funciones internas del simulador, modelos, experimentos, almacenamiento ni datos científicos. El ensayo usa Chromium y Playwright Core instalados sólo en el entorno de QA.
- `windows/test/landing-platform-test.mjs`, `landing-ui-test.mjs`: tests reproducibles de rutas, datos, configuración, recursos, UI y arranque real. `docs/render-static.md`: ajuste exacto de publicación y rewrite, no aplicado. `docs/screenshots/`: evidencias reales de ejecución, no imágenes de referencia.

### Recursos y comparación visual
Se utilizaron los recursos independientes del Prompt 1 (`windows/assets/neurofly/`): marca NF SVG/PNG/ICO, hero desktop y móvil AVIF/WebP, terrario, connectome artístico, estación y pipeta de investigación, red de economía y neurona móvil, texturas del roadmap horizontal/vertical, nodos e iconos, Open Graph. Los recursos fuera de hero cargan lazy; variantes adaptadas por tamaño y WebP como fallback AVIF. Másters y variantes se conservan según inventario, sin nuevos recortes de las maquetas. No se hace pasar arte por datos científicos.
- Escritorio: se reprodujo la jerarquía (logo/navegación, texto a la izquierda y mosca/cerebro a la derecha, métricas horizontales, cuatro tarjetas, panel económico, cronología y atribución). Se ajustó alto de hero a exactamente un viewport en las cinco resoluciones de escritorio verificadas, contraste de texto, escalado a 4K y alineación de nodos.
- Móvil: composición específica, menú desplegable, titular en cuatro líneas, métricas 2×2, tarjetas 2×2, flujo de contribuciones y roadmap vertical. La fuente del mockup es simulada por el arte de referencia, se utiliza la pila tipográfica de diseño del kit. La mosca y los detalles neuronales difieren necesariamente al ser originales; los textos de seguridad, atribución, catalizador y estados futuros ocupan espacio adicional respecto de la maqueta.
- El efecto de ala consiste en microdesplazar una capa de la ilustración original con máscara suave; no es una malla anatómica animada. La landing usa CSS/SVG/JS ligeros, no un motor 3D adicional. El simulador mantiene Three.js y WebGL originales. Los recursos 3840 px son versiones reescaladas del Prompt 1, no renders nativos 4K.

### Evidencias reproducibles
| Prueba | Resultado ejecutado |
|---|---|
| `npm --prefix windows run web:build` | PASS: raíz independiente, app con 74 módulos, 16 ficheros de datos, 57 archivos de anatomía. |
| `npm --prefix windows run webtest` | PASS: hashes de 16 archivos, datos reales idénticos al escritorio en mixed/male/female, truncamiento reintentado, 4 descargas simultáneas. |
| `node windows/test/neurofly-assets-test.mjs` | PASS: 127 archivos, 14 fuentes originales, integridad, formatos, lifecycle de parallax. |
| `npm --prefix windows run landing:test` | PASS: vínculos internos/recursos, 6 secciones, métricas reales, CA seguro, /app y /app/ y recarga directa, HTTP y MIME, licencia y los 3 modelos reales por worker anidado. |
| Chromium 158, vista responsive | PASS 9/9; 12 imágenes por resolución cargadas, cero fallos de recurso/consola y cero desbordamientos horizontales/texto en los elementos comprobados. Cero solicitudes de módulos o datos del simulador en portada. Las cinco resoluciones de escritorio cumplen altura hero + header igual al viewport (tolerancia 3 px). |
| Chromium 158, interacciones | PASS: menú móvil, navegación a investigación y roadmap, Escape, foco, detalle modelo comercial, parallax con puntero, capa de ala, CTA a /app, términos originales sin aceptar en sesión fresca. |
| Chromium 158, simulador real | PASS: carga directa y recarga de /app con fixture de consentimiento **únicamente local y desechable**; 7.270 neuronas, 784.219 conexiones, modelo mixed, canvas hábitat y cerebro, paneles originales y retorno a portada. Sin errores de consola/red. Captura tras cerrar la guía original con Start exploring. |
| Cadena completa `npm test` | No certificada: fallo preexistente del fixture hemibrain (documentado en Prompt 1), no se modificó ni se inventó el archivo. Suite web y tests nuevos sí ejecutados. |

**Métricas verificadas:** 7.270 neuronas cerebrales y 784.219 conexiones corresponden al subgrafo modelado de FlyWire FAFB v783 (mixed); 3 modelos y 10 protocolos provienen del código. No son las cifras del cerebro completo de Drosophila. En el ensayo WebGL por software hubo primera carga y recarga completadas; las marcas de tiempo están en app-report.json, no son benchmarks de producción.

Resoluciones verificadas: 360×800, 390×844, 430×932, 768×1024, 1280×720, 1440×900, 1920×1080, 2560×1440, 3840×2160.

### Capturas reales (Chromium local, no Render)
- Escritorio [primera pantalla 1440×900](screenshots/landing-1440x900-viewport.jpg), [página completa](screenshots/landing-1440x900-full.jpg).
- Móvil [primera pantalla 390×844](screenshots/landing-390x844-viewport.jpg), [página completa](screenshots/landing-390x844-full.jpg).
- [Primera pantalla 3840×2160](screenshots/landing-3840x2160-viewport.jpg).
- [Simulador original abierto en /app](screenshots/app-1440x900.jpg).
- Informes de ejecución: [responsive](screenshots/responsive-report.json), [simulador](screenshots/app-report.json).

### Reproducir
```sh
npm ci --prefix windows --omit=dev --ignore-scripts
npm --prefix windows run web:build
npm --prefix windows run landing:test
npm --prefix windows run webtest
node windows/test/neurofly-assets-test.mjs
node windows/tools/serve-web.mjs 8790
# Vista previa: http://127.0.0.1:8790/ y /app
```

Para QA navegador: instalar playwright-core y disponer de un Chromium compatible (sin añadir dependencias de ejecución a la landing). Variables opcionales `NEUROFLY_BROWSER_EXECUTABLE` (ruta al binario), `NEUROFLY_PLAYWRIGHT_MODULE` (ruta absoluta a index.mjs de playwright-core), `NEUROFLY_SCREENSHOTS` (destino). Ejecutar después del build:

```sh
node windows/test/landing-ui-test.mjs
node windows/test/landing-ui-test.mjs --app
```

El ensayo anterior usó Playwright Core 1.58.2 y Chromium 158.0.8127.0 (SwiftShader); la app usa los datos verdaderos y el consentimiento local desechable no altera los términos de la app ni la cuenta del propietario.

### Pendientes para Prompt 3
- Confirmar CA, ticker, compra y perfil X oficiales si existen; sin configuración siguen desactivados.
- No se ejecutó prueba en GPU física, Safari/iOS, Electron ni auditoría integral de accesibilidad/seguridad. Las nueve resoluciones se probaron en Chromium a DPR 1; falta comprobar rendimiento real en hardware con otras densidades. No se declara cumplimiento WCAG completo.
- No se autoriza actividad comercial, token ni recompensas. Código PolyForm Noncommercial 1.0.0; FlyWire FAFB CC BY-NC 4.0, se mantienen atribuciones. La eventual economía depende de financiación, validación y permisos; no se implementaron pagos, wallets ni contratos.
- Resolver fixture hemibrain autorizado si se exige la suite global, y confirmar reglas CDN de `/app` en la publicación definitiva según `docs/render-static.md`.
- **Pendiente de Prompt 3: integración en main y publicación en Render.** No se ejecutaron esas operaciones.
