# reservas-web

Frontend web (mobile-first) de la app de reservas. Habla con `reservas-api`.
Vite + React + TypeScript, React Router, TanStack Query, react-hook-form + zod, Tailwind 4.
Tests con Vitest, Testing Library y MSW.

## Forma de trabajo (obligatoria)

- No se escribe código sin la aprobación de Pau en cada paso: primero se propone el paso, se espera el OK y recién ahí se escribe.
- Al terminar cada paso se entrega un resumen con la explicación de lo hecho.
- Se responde en español.

## Reglas de código

- **SOLID, KISS, DRY y YAGNI.**
- **Seguridad como prioridad.** El backend es el que controla el acceso, y los guards del front son solo de usabilidad. Las redirecciones después del login pasan siempre por `safeRedirectPath`. Los datos que vienen de la API se validan antes de usarlos en estilos o URLs (colores, logo). No se usa `dangerouslySetInnerHTML`.
- **Código en inglés** (carpetas, componentes, tipos, funciones). **Textos de la UI en español.**
- **Errores controlados:** todo pedido pasa por `shared/api` (`apiRequest`). Los errores llegan como `ApiError`, con el mensaje en español del `ProblemDetail` del backend. Los errores por campo se muestran debajo de cada campo (`applyFieldErrors`).
- **Carpetas ordenadas:**
  - `src/app`: router, layout raíz y query client.
  - `src/features/<tema>`: `api/`, `hooks/`, `components/`, `pages/`, `types.ts`, `schemas.ts`, `paths.ts` e `index.ts`. Otros módulos importan solo desde el `index.ts`.
  - `src/shared`: lo que usan dos o más features (`api`, `ui`, `format`, `forms`, `routing`, `booking`, `hooks`, `config`).
  - `src/test`: handlers de MSW y `renderApp`.
- Las reglas del negocio (días, horarios, cupos, precios) vienen de la API, nunca fijas en el código.
- Nunca se suben `.env` ni secretos. Todo lo que tiene prefijo `VITE_` llega al navegador y es público.

## Configuración

- `VITE_COMPANY_SLUG`: la empresa que atiende el despliegue. Hay un despliegue por empresa y se lee solo desde `getCompanySlug()`.
- `API_PROXY_TARGET`: el backend al que Vite reenvía `/api` en desarrollo. Así es el mismo origen para la cookie. El puerto 5173 es fijo.

## Comandos

- `npm run dev`, `npm test`, `npm run lint`, `npm run format:check`, `npm run build`.
- En MSW, dentro de `server.use(...)` gana el primer handler que coincide: los overrides van primero. Si llega un pedido sin handler, el test falla.
