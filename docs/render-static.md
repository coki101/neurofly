# Render Static Site — preparación para Prompt 3

**No aplicar todavía.** La fase 2 sólo modifica `landing-development`. El servicio público existente y su rama `main` se conservan.

## Ajustes para la publicación posterior autorizada

| Campo | Valor |
|---|---|
| Servicio | Static Site existente NeuroFly |
| Rama (después de aprobar e integrar) | `main` |
| Root Directory | Raíz del repositorio |
| Build command | `npm ci --prefix windows --omit=dev --ignore-scripts && npm --prefix windows run web:build` |
| Publish directory | `mobile/www` |
| Redirects/Rewrites | Rewrite exacto de `/app` a `/app/index.html` |

En el panel de Render, añadir la regla de rewrite al servicio existente, **no crear otro servicio ni sincronizar un Blueprint en esta fase**. Representación YAML orientativa de la regla:

```yaml
routes:
  - type: rewrite
    source: /app
    destination: /app/index.html
```

`/app/` debe servir el index del directorio; si el CDN no lo sirve, añadir otra regla exacta `/app/` → `/app/index.html`. No usar un catch-all `/*` → `/index.html`: esta plataforma no es una SPA de ruta única, y los faltantes de datos, módulos, anatomía y licencias deben devolver 404 reales. No aplicar políticas cross-origin restrictivas globalmente sin probar WebGL y el worker original.

La salida contiene dos entradas (`index.html` y `app/index.html`). El HTML de la app tiene `<base href="/app/">`, por lo tanto los módulos, el manifiesto, los datos, el worker y los archivos originales conservan sus rutas relativas en ambos accesos. La landing usa recursos absolutos bajo `/assets/neurofly/`; no importa Three.js ni el connectome. No hay backend ni cambios de datos.

## Checklist de publicación (no ejecutado en esta fase)

1. Confirmar las licencias y permisos, el resultado de QA, los valores oficiales opcionales de `windows/landing/site-config.mjs`, y la aprobación del propietario. No anunciar un token ni actividad comercial sin autorización.
2. Integrar la rama de trabajo y configurar sólo la ruta del simulador en el Static Site existente.
3. Ejecutar el build en Render y verificar el commit desplegado.
4. Abrir `/`, `/app`, `/app/` y recargar; comprobar que `/app/data/manifest.json`, módulos JS, recursos gráficos y las licencias responden con MIME correctos y que los recursos inexistentes dan 404.
5. Con el consentimiento explícito de los términos originales, completar el arranque en navegador real y comprobar visualización, controles y experimentos. Revisar consola y red.
6. Si un problema obliga a revertir, restaurar la publicación anterior y sus reglas originales; no alterar los datos científicos.

La ruta exacta se probó en el servidor local de previsualización, pero la configuración CDN y el arranque en producción de la **nueva** plataforma quedan pendientes de la fase 3. No se usa GitHub Actions.
