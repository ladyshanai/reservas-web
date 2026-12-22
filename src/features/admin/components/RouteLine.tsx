import { MapPin } from 'lucide-react'

export interface RouteLineProps {
  readonly origin: string
  readonly destination: string
}

/** Origin above destination, joined by a line: which address comes first is seen at a glance. */
export function RouteLine({ origin, destination }: RouteLineProps) {
  return (
    <dl className="flex flex-col text-sm">
      <div className="relative pb-3 pl-7">
        <dt className="text-xs text-ink-muted">
          <span
            aria-hidden
            className="absolute top-1 left-[3px] size-2.5 rounded-full border-2 border-brand"
          />
          <span aria-hidden className="absolute top-4.5 bottom-0 left-[7px] w-0.5 bg-brand-muted" />
          Origen
        </dt>
        <dd className="font-medium break-words text-ink">{origin}</dd>
      </div>
      <div className="relative pl-7">
        <dt className="text-xs text-ink-muted">
          <MapPin aria-hidden className="absolute top-0.5 left-0 size-4 text-brand" />
          Destino
        </dt>
        <dd className="font-medium break-words text-ink">{destination}</dd>
      </div>
    </dl>
  )
}
