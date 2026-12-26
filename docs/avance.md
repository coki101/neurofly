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
