# CI/CD para Geolytic-sot

Esta guía resume cómo funcionan los workflows agregados en GitHub Actions y qué parámetros ajustar para distintos entornos.

## Pipeline (`.github/workflows/ci.yml`)
- Disparadores: `push` a `main` y cualquier `pull_request`.
- Entorno: `ubuntu-latest`, Node `16` (Angular 13 es compatible). Variables globales: `CI=true`.
- Pasos:
  1) `npm ci` (instalación limpia y reproducible con `package-lock.json`).
  2) Tests: `npx ng test --watch=false --browsers=ChromeHeadless --code-coverage --source-map=false` (Karma en modo headless; genera cobertura).
  3) Build: `npx ng build --configuration production` (usa reemplazo de `environment.ts` -> `environment.prod.ts`).
  4) Artefacto: se sube `dist/geolytic` como `dist-geolytic` para usar en despliegues posteriores.

## Variables y configuraciones
- `NODE_VERSION` (env en el workflow): cambiar si migras de Angular/Node. Hoy: `16`.
- API backend: el código importa `environment.prod` en `AuthService`, por lo que el `api` de `src/environments/environment.prod.ts` se usa siempre. Si necesitas apuntar a otro endpoint en CI/CD, ajusta ese archivo o corrige el import para usar `environment.ts` + reemplazos por configuración.
- Navegador: el workflow usa `ChromeHeadless` (incluido en `ubuntu-latest` con `karma-chrome-launcher`).

## Cómo correr lo mismo localmente
```bash
npm ci
npx ng test --watch=false --browsers=ChromeHeadless --code-coverage --source-map=false
npx ng build --configuration production
```

## Personalización rápida
- Solo build (sin tests) para un job de CD: elimina el paso de test o sepáralo en otro job.
- Diferentes entornos: crea configuraciones adicionales en `angular.json` y apúntalas con `--configuration <nombre>`; agrega los reemplazos de archivos de `environment`.
- Despliegue: agrega un segundo job que descargue el artefacto `dist-geolytic` y lo publique en tu hosting (Pages, S3/CloudFront, Firebase, etc.).

## Notas y pendientes
- No hay lint ni e2e configurados; si los agregas, incorpora pasos adicionales en el workflow.
- Revisa la dependencia del endpoint fijo en `AuthService` antes de usar múltiples ambientes.***

