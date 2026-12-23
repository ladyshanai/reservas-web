import type { AdminParcel } from '../types'
import { Card } from '../../../shared/ui'
import { ParcelTableRow } from './ParcelTableRow'

const HEADER_CLASSES = 'px-4 py-2.5 font-medium'

/** Parcels on wide screens: one row each, with its action at the end and the rest in a detail row. */
export function ParcelTable({ items }: { readonly items: readonly AdminParcel[] }) {
  return (
    <Card padding="none" className="overflow-hidden">
      <table className="w-full table-fixed text-left text-sm text-ink">
        <caption className="sr-only">Paquetes</caption>
        <thead className="border-b border-line bg-canvas text-xs text-ink-muted">
          <tr>
            <th scope="col" className={`${HEADER_CLASSES} w-[21%]`}>
              Cliente
            </th>
            <th scope="col" className={`${HEADER_CLASSES} w-[18%]`}>
              Paquete
            </th>
            <th scope="col" className={HEADER_CLASSES}>
              Salida y recorrido
            </th>
            <th scope="col" className={`${HEADER_CLASSES} w-[14%]`}>
              Estado y precio
            </th>
            <th scope="col" className={`${HEADER_CLASSES} w-60 text-right`}>
              Acción
            </th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <ParcelTableRow key={item.parcel.id} item={item} />
          ))}
        </tbody>
      </table>
    </Card>
  )
}
