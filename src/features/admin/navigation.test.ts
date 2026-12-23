import { describe, expect, it } from 'vitest'
import { adminBreadcrumbs } from './navigation'

describe('adminBreadcrumbs', () => {
  it('names the group and the section', () => {
    expect(adminBreadcrumbs('/admin')).toEqual([{ label: 'Operaciones' }, { label: 'Inicio' }])
    expect(adminBreadcrumbs('/admin/puerta-a-puerta')).toEqual([
      { label: 'Operaciones' },
      { label: 'Puerta a puerta' },
    ])
    expect(adminBreadcrumbs('/admin/paquetes')).toEqual([
      { label: 'Operaciones' },
      { label: 'Paquetes' },
    ])
  })

  it('adds the settings tab, with the section as a link', () => {
    expect(adminBreadcrumbs('/admin/configuracion/tarifas')).toEqual([
      { label: 'Administración' },
      { label: 'Configuración', to: '/admin/configuracion' },
      { label: 'Tarifas' },
    ])
  })

  it('knows nothing of unknown paths', () => {
    expect(adminBreadcrumbs('/admin/otra-cosa')).toEqual([])
    expect(adminBreadcrumbs('/admin/paquetesx')).toEqual([])
  })
})
