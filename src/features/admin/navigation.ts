import { Car, DoorOpen, House, Package, Settings, type LucideIcon } from 'lucide-react'
import type { Crumb } from '../../shared/ui/Breadcrumbs'
import {
  ADMIN_DOOR_TO_DOOR_PATH,
  ADMIN_EXCLUSIVE_TRIPS_PATH,
  ADMIN_PARCELS_PATH,
  ADMIN_PATH,
} from './paths'
import { SETTINGS_PATH, SETTINGS_TABS } from './settings/paths'

export interface AdminSection {
  readonly to: string
  readonly label: string
  readonly icon: LucideIcon
  /** Only active on its exact path (the panel's home). */
  readonly end: boolean
}

export interface AdminSectionGroup {
  readonly label: string
  readonly sections: readonly AdminSection[]
}

/** Sections of the company panel, grouped as in the sidebar. */
export const ADMIN_NAVIGATION: readonly AdminSectionGroup[] = [
  {
    label: 'Operaciones',
    sections: [
      { to: ADMIN_PATH, label: 'Inicio', icon: House, end: true },
      { to: ADMIN_DOOR_TO_DOOR_PATH, label: 'Puerta a puerta', icon: DoorOpen, end: false },
      { to: ADMIN_PARCELS_PATH, label: 'Paquetes', icon: Package, end: false },
      { to: ADMIN_EXCLUSIVE_TRIPS_PATH, label: 'Exclusivos', icon: Car, end: false },
    ],
  },
  {
    label: 'Administración',
    sections: [{ to: SETTINGS_PATH, label: 'Configuración', icon: Settings, end: false }],
  },
]

function isWithin(pathname: string, path: string): boolean {
  return pathname === path || pathname.startsWith(`${path}/`)
}

/** "Group / Section / Tab" for the current page; empty when the path is not a known section. */
export function adminBreadcrumbs(pathname: string): Crumb[] {
  for (const group of ADMIN_NAVIGATION) {
    const section = group.sections.find((candidate) =>
      candidate.end ? pathname === candidate.to : isWithin(pathname, candidate.to),
    )
    if (!section) continue
    const tab =
      section.to === SETTINGS_PATH
        ? SETTINGS_TABS.find((item) => isWithin(pathname, item.to))
        : undefined
    return [
      { label: group.label },
      tab ? { label: section.label, to: section.to } : { label: section.label },
      ...(tab ? [{ label: tab.label }] : []),
    ]
  }
  return []
}
