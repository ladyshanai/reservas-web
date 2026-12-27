export const SETTINGS_PATH = '/admin/configuracion'
export const SERVICES_PATH = `${SETTINGS_PATH}/servicios`
export const BLOCKED_PERIODS_PATH = `${SETTINGS_PATH}/bloqueos`
export const ROUTES_PATH = `${SETTINGS_PATH}/recorridos`
export const RATES_PATH = `${SETTINGS_PATH}/tarifas`
export const SCHEDULES_PATH = `${SETTINGS_PATH}/horarios`
export const BOOKING_RULES_PATH = `${SETTINGS_PATH}/reservas`
export const PAYMENTS_PATH = `${SETTINGS_PATH}/pagos`
export const COMPANY_PATH = `${SETTINGS_PATH}/empresa`
export const TEAM_PATH = `${SETTINGS_PATH}/equipo`
/** Now part of "Empresa": kept for old links. */
export const CONTACT_PATH = `${SETTINGS_PATH}/contacto`

/** Tabs of the settings section, in order (also used by the breadcrumbs). */
export const SETTINGS_TABS = [
  { to: SERVICES_PATH, label: 'Servicios' },
  { to: ROUTES_PATH, label: 'Recorridos' },
  { to: BLOCKED_PERIODS_PATH, label: 'Días bloqueados' },
  { to: RATES_PATH, label: 'Tarifas' },
  { to: SCHEDULES_PATH, label: 'Horarios y cupos' },
  { to: BOOKING_RULES_PATH, label: 'Reservas' },
  { to: PAYMENTS_PATH, label: 'Pagos' },
  { to: COMPANY_PATH, label: 'Empresa' },
  { to: TEAM_PATH, label: 'Equipo' },
] as const

export const OFFERING_PARAM = 'servicio'

/** Prices of one service. */
export function ratesLink(offeringId: number): string {
  return `${RATES_PATH}?${OFFERING_PARAM}=${offeringId}`
}
