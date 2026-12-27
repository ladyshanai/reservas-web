import { House, Settings, type LucideIcon } from 'lucide-react'
import type { Crumb } from '../../shared/ui/Breadcrumbs'
import { SERVICE_LIST, type ServiceCode } from '../services'
import { ADMIN_PATH } from './paths'
import { SETTINGS_PATH, SETTINGS_TABS } from './settings/paths'

export interface AdminSection {
  readonly to: string
  readonly label: string
  readonly icon: LucideIcon
  /** Only active on its exact path (the panel's home). */
  readonly end: boolean
  /** Not for operators. */
  readonly isAdminOnly?: boolean
  /** The service it is about: only in the menu while the company has it on. */
  readonly service?: ServiceCode
}

export interface AdminSectionGroup {
  readonly label: string
  readonly sections: readonly AdminSection[]
}

/** Every section of the panel, grouped as in the sidebar. */
export const ADMIN_NAVIGATION: readonly AdminSectionGroup[] = [
  {
    label: 'Operaciones',
    sections: [
      { to: ADMIN_PATH, label: 'Inicio', icon: House, end: true },
      ...SERVICE_LIST.map(({ code, panelPath, panelLabel, icon }) => ({
        to: panelPath,
        label: panelLabel,
        icon,
        end: false,
        service: code,
      })),
    ],
  },
  {
    label: 'Administración',
    sections: [
      { to: SETTINGS_PATH, label: 'Configuración', icon: Settings, end: false, isAdminOnly: true },
    ],
  },
]

/** The menu of one person: without the services their company does not have on, nor what is not for their role. */
export function navigationFor(
  isServiceVisible: (code: ServiceCode) => boolean,
  isAdmin: boolean,
): readonly AdminSectionGroup[] {
  return ADMIN_NAVIGATION.map((group) => ({
    ...group,
    sections: group.sections.filter(
      ({ service, isAdminOnly }) =>
        (!service || isServiceVisible(service)) && (!isAdminOnly || isAdmin),
    ),
  })).filter(({ sections }) => sections.length > 0)
}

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
