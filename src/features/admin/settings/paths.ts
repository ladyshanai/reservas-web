export const SETTINGS_PATH = '/admin/configuracion'
export const BLOCKED_PERIODS_PATH = `${SETTINGS_PATH}/bloqueos`
export const RATES_PATH = `${SETTINGS_PATH}/tarifas`
export const SCHEDULES_PATH = `${SETTINGS_PATH}/horarios`
export const CONTACT_PATH = `${SETTINGS_PATH}/contacto`

/** Tabs of the settings section, in order (also used by the breadcrumbs). */
export const SETTINGS_TABS = [
  { to: BLOCKED_PERIODS_PATH, label: 'Días bloqueados' },
  { to: RATES_PATH, label: 'Tarifas' },
  { to: SCHEDULES_PATH, label: 'Horarios y cupos' },
  { to: CONTACT_PATH, label: 'Contacto' },
] as const

export const OFFERING_PARAM = 'servicio'

/** Prices of one service. */
export function ratesLink(offeringId: number): string {
  return `${RATES_PATH}?${OFFERING_PARAM}=${offeringId}`
}
