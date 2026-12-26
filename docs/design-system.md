# NeuroFly — sistema de diseño / fase 1
26 de diciembre de 2026 · rama landing-development · kit aislado, no landing publicada.

## Auditoría previa
Base `bcd1164e2b8559c163198310e38e4eee11611aa1` (main). No existía AGENTS.md versionado en el árbol; se respetaron las instrucciones de desarrollo proporcionadas en la conversación. README.md, LICENSE, THIRD_PARTY_NOTICES.md, data/DATA_LICENSE.md, windows/README.md y windows/package.json revisados.

- Aplicación ES modules, Electron 44.3, Three.js 0.169, HTML/CSS/JavaScript nativos. Sin framework SPA ni empaquetador de frontend. Datos neuronales JSON, modelos y ETL en raíz/data, tests Python y Node.
- Entrada Electron `windows/main.js`, web `windows/renderer/app.html` → `platform/web-bootstrap.js` → `app.js`. Los workers sim-worker/lab-worker y web-data/web-specimen procesan datos. `windows/src/` contiene modelos, motor, datos, física, experimentos, mundo, historia, guardado; `renderer/ui/` y `renderer/view/` contienen interfaz, laboratorio, hábitat, circuitos, inspector, terrario y cerebro.
- El build `windows/tools/build-web.mjs` compone `mobile/www/index.html` con módulos, licencias, recursos de marca antiguos y datasets. La app web actual reside en /. No se modifican este build, sus rutas, el almacenamiento, modelos ni recursos de marca ya utilizados.
- El nuevo kit permanece en `windows/assets/neurofly/`; es la adaptación a la arquitectura real en vez de añadir un directorio public ajeno al proyecto. En fase 2 se copiará como `assets/neurofly/` al build de la landing y se mantendrá una ruta de app separada. No se sirve el kit en producción aún.
- Render (consulta de solo lectura): Static Site neurofly, conectado a main, auto-deploy por commit, previews desactivadas, publishPath mobile/www. No se cambió su configuración.

## Referencias visuales privadas
Se estudiaron las dos maquetas facilitadas, sin copiarlas al repositorio:
- escritorio: 1024 × 1536, header compacto, hero horizontal con composición a derecha, copy a izquierda, banda de métricas, cuatro cards, franja Research-to-Earn, axón horizontal y footer.
- móvil: 724 × 2172, header más compacto, hero vertical con mosca en primer plano y cerebro detrás, botones lado a lado, CA en banda, métricas 2×2, cuatro cards 2×2 con imagen dominante, axón vertical y fondo neuronal.
- Dirección: iluminación ambiental oscura, contraste alto, negro-verde, partículas y filamentos cian. Materiales de cristal y musgo, silueta NF blanca/verde, headline de peso fuerte, tipografía geométrica sintética, líneas finas verdes/cian.

## Tokens
| Token | Valor | Uso |
|---|---|---|
| --nf-background | #080C0D | fondo y fallback |
| --nf-electric | #00FF41 | llamadas a acción, letras FLY, nodos |
| --nf-neural | #56C8FF | filamentos e iluminación complementaria |
| --nf-text | #F5F7FA | título y cuerpo |
| --nf-muted | #94A3A8 | notas y etiquetas |
| --nf-surface | #0B1716 | paneles y capas |
| --nf-line | #356D60 | límites |
| --nf-line-bright | #55E8BD | contorno activo |

Tipografía: Inter si está instalada, fallback Segoe UI/system-ui; no se descarga una fuente ni se añadió licencia de font. Títulos en 700–800, cuerpo 400–500; logo vectorial de contornos propios, no requiere fuentes. Título escritorio recomendado clamp(36px,5.1vw,76px), móvil clamp(32px,8vw,52px). Texto normal 16–18 px, información secundaria no menor de 14 px, min. 44 px hit targets. Gutter clamp(16px,3vw,48px), radios 8–12 px. Usar jerarquía, no saturación de brillo; mantener contraste del texto sobre fondos con gradiente negro.

## Recursos y responsive
Consultar `assets-manifest.md` y el JSON de inventario exacto.
- Desktop: composición 16:9 casi exacta, fly y brain en tercio derecho; reservar 40–43% izquierdo para HTML. Usar source AVIF, fallback WebP, widths 1280/1920/3840, sizes según ancho real de la escena. El master tiene el tamaño nativo de generación, las variantes grandes son exportaciones reescaladas.
- Móvil: composición vertical independiente 4:5 aproximada, fly abajo/derecha y cerebro arriba/derecha, 720/1080/2160. La imagen no es un recorte del hero de escritorio. Debe ajustarse con object-position y gradiente local conservando el insecto, sin recortar el texto.
- Cards: 768/1536 y export 3840 para hábitat/lab/research/economía. Research y economy tienen ilustración móvil independiente. El resto usa composición centrada con dimensiones responsivas. Cargar lazy las cards y el roadmap fuera del viewport.
- Roadmap: desktop ilustración axonal horizontal y móvil fondo vertical; paths SVG y nodo independiente. El orden, fechas, estados y etiquetas son HTML, no texto incrustado.
- Social: OG 1200×630 PNG (compatibilidad), WebP/AVIF; banner 1920×1080 JPEG/WebP/AVIF. No contiene CA ni promesas de ganancias.
- Favicon SVG, PNG/WebP de 16/32/48/192/512, ICO de 16/32/48/192/256 y Apple touch 180×180. El logo no altera el actual del simulador.

## Animación opt-in
`components/tokens.css`, `components/visuals.css` y `components/visuals.mjs` no tienen dependencias y no se importan en el simulador. Usar `.nf-scene`, una imagen ambiente base y capas de imágenes transparentes fly/brain con `data-nf-parallax`; `mountNeuroVisuals(scene)` habilita parallax de puntero y devuelve teardown. Las capas son decorativas (alt vacío) y la composición estática funciona sin JS/WebGL. Las clases nf-node, nf-axon, nf-particle, nf-hologram proporcionan pulsos, impulsos, flotación y luminosidad. Los SVG del axón se pueden inyectar como SVG local inline para animar sus paths, no como una captura.
`icons/wing.svg` es un recurso vectorial independiente para ensayar el movimiento de alas, no una malla anatómica ni el ala de la imagen hiperrealista; la mosca raster tiene alas incluidas y no puede deformarse como modelo 3D real. La articulación natural y oclusión fotorealista necesitarán una malla rigged o capas específicamente registradas en fase 2; no se afirma que exista ya. Para el hero estático la opción preferente es <picture> con AVIF/WebP y composición original; para animación usar las capas aisladas. Sin WebGL hay fallback estático. CSS respeta prefers-reduced-motion y el JS detiene parallax en puntero táctil o movimiento reducido. No se añade Three.js aparte del que ya utiliza el simulador.

## Exactitud y licencia
- Las imágenes de fly, hábitat, cerebro, estaciones, hologramas y economía son representaciones artísticas originales creadas con ImageGen, no visualizaciones del connectome real, anatomía validada, resultados de experimentos ni captura de un tercero. En fase 2, identificar arte como artistic illustration y mostrar métricas con fuente y alcance.
- Las métricas 7,270 neuronas y 784,219 conexiones corresponden al modelo cerebral mixto original documentado en README, no al cerebro completo de la especie. 3 modelos y 10 protocolos se documentan allí. Verificar de nuevo antes de publicar.
- El código NeuroCause conserva PolyForm Noncommercial 1.0.0, Copyright 2026 NeuroCause; FlyWire FAFB v783 CC BY-NC 4.0, otras fuentes según data/DATA_LICENSE.md. Mantener todos los avisos originales y enlaces de atribución. No se declara permiso comercial por haber creado imágenes originales.
- Research-to-Earn, economía, CA/token y las fases 2027 son propuestas, no sistemas activos. Cualquier uso comercial del software/datos o recompensa económica requiere revisar derechos, obtener las autorizaciones y financiación pertinentes, además de aprobación del propietario. No se implementó economía, wallet, CA o compra real; si CA no está confirmado, mostrar Not announced / Token planned y evitar copy/buy inertes o falsos.
