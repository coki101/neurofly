# Inventario de recursos NeuroFly — fase 1
El inventario exacto, verificable y legible por máquina se encuentra en [assets-manifest.json](../windows/assets/neurofly/assets-manifest.json). Cada entrada indica ruta relativa, formato, dimensiones (o frames ICO), bytes, SHA-256, origen, licencia/ausencia de licencia separada y finalidad. El JSON contiene además los 14 masters con dimensiones nativas y hashes de la imagen de origen. Los masters se preservan como WebP de alta calidad a resolución nativa; las salidas 3840 px son reescalados de arte generado, no render fotográfico nativo 4K. AVIF/WebP proporcionan alternativas al navegador. No se incluyeron las maquetas privadas.

| Directorio | Finalidad |
|---|---|
| branding | marca geométrica y NF en formatos SVG, PNG/WebP, ICO y Apple Touch |
| hero | composición escritorio/móvil independiente; capas ambiente, mosca y cerebro |
| habitat | terrario de cristal y hábitat |
| laboratory | representación artística del cerebro, no datos reales |
| research | estación y pipeta móvil |
| economy | concepto de contribuciones futuro y neurona móvil |
| roadmap | textura horizontal/vertical; axones y nodo SVG |
| icons | 12 glyphs y ala ilustrativa |
| textures | partículas y luz volumétrica SVG |
| social | fondo, Open Graph y banner promocional |
| components | tokens CSS, animaciones opt-in y helper de parallax |

**Procedencia:** nuevo arte generado para este proyecto mediante ImageGen y vectores diseñados desde cero; no se usó material recortado de maquetas. El kit es independiente de los datos medidos originales. Ninguna licencia comercial sobre la aplicación/datos se concede o presupone en esta entrega. Las fuentes y sus licencias originales se mantienen intactas; véase [LICENSE](../LICENSE), [DATA_LICENSE.md](../data/DATA_LICENSE.md) y [THIRD_PARTY_NOTICES.md](../THIRD_PARTY_NOTICES.md).

Validación reproducible del árbol y del helper visual:
```sh
node windows/test/neurofly-assets-test.mjs
```
El check verifica la presencia, tamaño, SHA-256 y metadatos declarados; en la entrega se abrieron y decodificaron las imágenes con Sharp/ImageMagick, se comprobaron píxeles transparentes y tamaños del ICO.
