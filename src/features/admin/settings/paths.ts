export const SETTINGS_PATH = '/admin/configuracion'
export const BLOCKED_PERIODS_PATH = `${SETTINGS_PATH}/bloqueos`
export const RATES_PATH = `${SETTINGS_PATH}/tarifas`
export const SCHEDULES_PATH = `${SETTINGS_PATH}/horarios`

/** Tabs of the settings section, in order (also used by the breadcrumbs). */
export const SETTINGS_TABS = [
  { to: BLOCKED_PERIODS_PATH, label: 'Días bloqueados' },
  { to: RATES_PATH, label: 'Tarifas' },
  { to: SCHEDULES_PATH, label: 'Horarios y cupos' },
] as const
