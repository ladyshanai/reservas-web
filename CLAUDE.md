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

## Design System

- Los tokens viven en `src/app/theme.css` (colores, tipografía, sombras, transiciones). **En los componentes se usan solo tokens** (`bg-surface`, `text-ink-muted`, `border-line`, `bg-brand`, `text-danger-ink`...). La paleta de Tailwind (`slate-*`, `red-*`...) está apagada a propósito: esas clases no existen.
- Marca por empresa: `--color-brand`, `--color-brand-accent`, `--color-on-brand` y `--color-on-accent` los pisa `useBrandTheme` con los colores de la empresa (validados). Los tonos hover, active y soft se derivan del color de marca. Nunca poner colores de una empresa en el código.
- Texto sobre fondos de marca: `text-on-brand` y `text-on-accent`, nunca `text-white` fijo.
- Texto de estados: `*-ink` (`text-success-ink`, `text-warning-ink`, `text-danger-ink`). `success` y `warning` solos son para iconos y bordes (no llegan a 4.5:1 como texto). `text-ink-muted` no va sobre `bg-surface-muted`.
- Foco visible con la utilidad `focus-ring` (o `focus-ring-inverse` sobre fondos oscuros).
- Radios: controles `rounded-lg`, tarjetas `rounded-xl`, diálogos `rounded-2xl`. Sombras suaves (`shadow-xs`, `shadow-sm`; `shadow-lg` solo para menús y diálogos). Transiciones de 150 a 250 ms; `prefers-reduced-motion` las apaga en forma global.
- Iconos: `lucide-react`. Tipografía: Inter, empaquetada con la app (`@fontsource-variable/inter`), sin servidores de fuentes externos.
- Áreas táctiles de 44 × 44 px como mínimo (`min-h-11`).
- Componentes base en `src/shared/ui` (exportados por `index.ts`): usarlos antes de escribir estilos sueltos. Botones: `Button` / `ButtonLink` / `buttonClasses` (variants primary, secondary, ghost, danger, danger-ghost; las acciones que destruyen algo van con `ConfirmButton`). Formularios: `TextField`, `SearchField`, `TextAreaField`, `SelectField`, `CheckboxField`, `RadioGroupField`, `PasswordField` (con botón para ver la clave), `MoneyField` (con `$`; se lee con `parseAmount`, que acepta `15.000`, y se precarga con `formatAmount`) dentro de `FormSection` (`columns={2}` para campos pareados; pasa a dos columnas según el ancho del formulario, no de la pantalla); errores y ayudas debajo del campo. Contenido: `Card` + `CardHeader`, `PageHeader`, `PageContainer`, `DetailList`, `Badge` / `StatusBadge` (en Paquetes y Exclusivos con las etiquetas de `features/admin/statusLabels.ts`), `Alert`, `EmptyState`, `Spinner`, `Skeleton`, `Modal`, `NavTabs` (pestañas que son páginas), `FilterTabs` (filtro rápido con contador), `Stepper`, `Breadcrumbs`. Avisos de éxito en el panel: `useToast`. Las acciones que escriben usan `useSingleMutation` (`src/shared/hooks`): ignora el segundo clic mientras la primera está en curso. Las que crean una reserva van con `useCreateBooking` (`src/shared/booking`): mandan un identificador, reintentan solas si se pierde la respuesta (el backend devuelve la reserva ya hecha) y actualizan los lugares sin cerrar el formulario antes de mostrar el código.
- Layouts: público en `src/app/layouts/PublicLayout` (y `AuthLayout` para el login); panel en `features/admin/components/shell` (sidebar fija desde `lg`, que se puede contraer a iconos y lo recuerda en `localStorage`; drawer en mobile con la página detrás `inert`). Las secciones del panel se agregan en `features/admin/navigation.ts` (menú y migas de pan salen de ahí). Las tarjetas de listas del panel usan `AdminCardLayout`. En el panel, `PageHeader` y `EmptyState` van con `isCompact`. Inicio (`features/admin/dashboard`) sale de `GET /admin/dashboard`: el backend cuenta y `pendingTasks.ts` solo pone textos y enlaces. Los enlaces a una sección ya filtrada se arman en `features/admin/links.ts`. «Nueva reserva» (`NewBookingDialog`) usa el mismo `DayBooking` de la web pública; `bookedBy` (`CUSTOMER` o `COMPANY`) cambia los textos y apaga el autocompletado, y cada lado pasa su `createBooking`. `RecordPaymentButton` registra un cobro en efectivo o transferencia mientras el pago está pendiente (Puerta a puerta y Exclusivos). `RefundButton` devuelve el total de un pago online cuando la API dice `payment.refundable` (pago «Para devolver», o reserva cancelada que ya estaba pagada) y `PaymentNotice` muestra cómo quedó el dinero, en Puerta a puerta y Exclusivos. `DoorToDoorBookingActions` reúne cobrar, cancelar y devolver una reserva; cancelar no se ofrece si la salida ya partió. En Puerta a puerta, las reservas se agrupan por salida en `features/admin/departures.ts` (agrupación, ocupación y resumen del día, funciones puras); la hora actual sale de `useNow`. Paquetes y Exclusivos usan `BookingListPage` con `useBookingFilters` (estado y página en la URL; la búsqueda no, porque tiene datos personales). Paquetes busca, cuenta y pagina en el backend (`POST /admin/parcel-searches`, `Pagination`), también por fechas (`useDateRangeFilter`: `applied` es lo que va a la API); `CancelParcelButton` cancela un envío confirmado que todavía no se retiró, aunque su salida ya haya pasado; Exclusivos trae la lista completa y la filtra en pantalla (`filterBookings`, `matchesSearch`). El calendario de Puerta a puerta marca los días con reservas (`useBookedDays`) y con salidas (`useDepartureDays`). Paquetes muestra `ParcelTable` desde `xl` y `AdminParcelCard` abajo (`useMediaQuery`). El aviso de éxito de una acción se declara en su hook (`useAdminMutation`), porque el ítem puede salir de la lista al instante. Configuración usa `SettingsColumns` (lista y formulario en dos columnas desde `lg`), `OfferingSelect` para elegir el servicio y reglas puras en `blockedPeriod.ts`, `rateTimeline.ts` y `scheduleGroups.ts`; un bloqueo se confirma en `ConfirmBlockDialog`, que antes muestra las reservas que lo impiden; cambiar la hora o el recorrido de un horario (`scheduleMove`) o desactivarlo se confirma en `ConfirmScheduleDialog`, que antes muestra las reservas que alcanza (cambiar solo el cupo se guarda directo). «Contacto» (`ContactTab`) guarda el WhatsApp y el email de la empresa, que la web pública muestra al pie (`CompanyContact`) solo si están cargados. El pago (`features/payments`) solo sale del sitio hacia Mercado Pago (`checkoutTarget`, `leaveSite`) y pide un email si la reserva no tiene. Si una pantalla falla, las rutas muestran `src/app/ErrorPage` (una por área, para conservar la navegación).
- Fechas: en pantalla `DD/MM/AAAA` (`formatShortDate`, `formatWeekdayDate`) o largas (`formatLongDate`); a la API siempre `YYYY-MM-DD`. Para cargar una fecha se usa `DateField` (con `Controller`) y para una hora `TimeField` (24 h, con `register`), nunca `type="date"` ni `type="time"`: el formato de los controles nativos lo decide el navegador.
- Accesibilidad (WCAG 2.2 AA): toda acción por teclado, un solo `h1` por página sin saltar niveles, estados que no dependan solo del color (icono, texto o forma), nombres accesibles que empiecen con el texto visible.
- Nunca se suben `.env` ni secretos. Todo lo que tiene prefijo `VITE_` llega al navegador y es público.

## Configuración

- `VITE_COMPANY_SLUG`: la empresa que atiende el despliegue. Hay un despliegue por empresa y se lee solo desde `getCompanySlug()`.
- `API_PROXY_TARGET`: el backend al que Vite reenvía `/api` en desarrollo. Así es el mismo origen para la cookie. El puerto 5173 es fijo.

## Comandos

- `npm run dev`, `npm test`, `npm run lint`, `npm run format:check`, `npm run build`.
- En MSW, dentro de `server.use(...)` gana el primer handler que coincide: los overrides van primero. Si llega un pedido sin handler, el test falla.
