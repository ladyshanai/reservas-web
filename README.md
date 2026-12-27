# reservas-web

Frontend de la app de reservas (React + TypeScript + Vite), solo web y mobile-first.
Consume la API de `reservas-api`.

## Requisitos

- Node.js 20.19+ o 22.12+ (recomendado: la versión LTS actual)
- El backend `reservas-api` corriendo (por defecto en `http://127.0.0.1:8080`)

## Puesta en marcha

```bash
npm install
cp .env.example .env   # la URL del backend y la empresa que se ve en localhost:5173
npm run dev            # abre http://localhost:5173 (otra empresa: http://su-direccion.localhost:5173)
```

En desarrollo, Vite reenvía todo lo que empieza con `/api` al backend. Así el navegador ve
un solo origen y la cookie de sesión (HttpOnly) y el token CSRF funcionan sin configurar CORS.
El puerto 5173 es fijo porque es el origen que el backend permite (`APP_CORS_ORIGIN`).

## Scripts

| Script                 | Qué hace                                   |
| ---------------------- | ------------------------------------------ |
| `npm run dev`          | Servidor de desarrollo                     |
| `npm run build`        | Chequeo de tipos + build de producción     |
| `npm run preview`      | Sirve el build localmente                  |
| `npm run lint`         | Linter (oxlint)                            |
| `npm run typecheck`    | Solo chequeo de tipos                      |
| `npm test`             | Tests (Vitest + Testing Library)           |
| `npm run test:watch`   | Tests en modo watch                        |
| `npm run format`       | Formatea el código con Prettier            |
| `npm run format:check` | Verifica el formato sin modificar archivos |

## Estructura

```
src/
  app/        # arranque de la app: componente raíz, rutas y providers
  features/   # un módulo por funcionalidad (auth, bookings, parcels, exclusive-trips, admin...)
  shared/     # código reutilizable: cliente de la API, componentes de UI, utilidades
  test/       # configuración común de los tests
```

Cada módulo de `features/` agrupa sus componentes, llamadas a la API, tipos y tests.
Las carpetas `features/` y `shared/` se crean a medida que se usan.

## Convenciones

- Código (carpetas, componentes, tipos) en inglés; textos de la interfaz en español.
- Ningún secreto en el frontend: todo lo que llega al navegador es público.
