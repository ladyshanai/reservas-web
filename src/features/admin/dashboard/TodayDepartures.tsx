import { CalendarX, ChevronRight } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { formatTime } from '../../../shared/format/dates'
import { useNow } from '../../../shared/hooks/useNow'
import { Badge, EmptyState } from '../../../shared/ui'
import { OFFERING_CODES } from '../../catalog'
import { OccupancyBar } from '../components/OccupancyBar'
import { hasDeparted } from '../departures'
import { departureLink, exclusiveTripsLink, parcelsLink } from '../links'
import type { DashboardDeparture, DashboardTrip } from './types'

export interface TodayDeparturesProps {
  readonly date: string
  readonly departures: readonly DashboardDeparture[]
  readonly trips: readonly DashboardTrip[]
  /** Where to look for the next ones when there are none today. */
  readonly emptyHint: string
}

interface Row {
  readonly key: string
  readonly time: string
  readonly title: string
  readonly to: string
  readonly detail: ReactNode
}

/** Departures (of passengers and of parcels) and exclusive trips of today, by time. */
export function TodayDepartures({ date, departures, trips, emptyHint }: TodayDeparturesProps) {
  const now = useNow()
  const rows: Row[] = [
    ...departures.map(({ slot, offeringCode, offeringName }) => ({
      key: `slot-${slot.id}`,
      time: slot.departureTime,
      title: slot.route ?? offeringName,
      to:
        offeringCode === OFFERING_CODES.PARCEL
          ? parcelsLink(null, { from: date, to: date })
          : departureLink(date, slot.id),
      detail:
        slot.status === 'CANCELLED' ? (
          <Badge tone="danger">Cancelada</Badge>
        ) : (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            {offeringCode === OFFERING_CODES.PARCEL && <Badge tone="brand">{offeringName}</Badge>}
            {hasDeparted(slot, now) && <Badge>Ya salió</Badge>}
            <OccupancyBar slot={slot} />
          </div>
        ),
    })),
    ...trips.map((trip) => ({
      key: `trip-${trip.id}`,
      time: trip.departureTime,
      title: `${trip.originAddress} → ${trip.destinationAddress}`,
      to: exclusiveTripsLink(null, { from: date, to: date }),
      detail: (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <Badge tone="brand">Exclusivo</Badge>
          <span className="text-xs font-semibold text-ink">
            {trip.passengers === 1 ? '1 pasajero' : `${trip.passengers} pasajeros`}
          </span>
        </div>
      ),
    })),
  ].sort((a, b) => a.time.localeCompare(b.time))

  if (rows.length === 0) {
    return (
      <EmptyState isCompact icon={CalendarX} title="Hoy no hay salidas." description={emptyHint} />
    )
  }
  return (
    <ul className="-mx-4 -mb-4 divide-y divide-line border-t border-line sm:-mx-5 sm:-mb-5">
      {rows.map(({ key, time, title, to, detail }) => (
        <li key={key}>
          <Link
            to={to}
            className="focus-ring flex items-center gap-3 px-4 py-3 text-ink transition-colors hover:bg-surface-muted sm:px-5"
          >
            <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
              <span className="flex min-w-0 items-baseline gap-2.5">
                <span className="text-lg font-semibold tracking-tight tabular-nums">
                  {formatTime(time)}
                </span>{' '}
                <span className="min-w-0 text-sm font-medium">{title}</span>
              </span>{' '}
              <div className="shrink-0">{detail}</div>
            </div>
            <ChevronRight aria-hidden className="size-4 shrink-0 text-ink-muted" />
          </Link>
        </li>
      ))}
    </ul>
  )
}
