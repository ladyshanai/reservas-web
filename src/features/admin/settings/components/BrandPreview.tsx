import type { CSSProperties } from 'react'
import { brandTokens, CompanyLogo } from '../../../company'
import type { CompanyProfile } from '../types'

/** A piece of the website with the name and colors being edited. Only to look at: nothing in it can be used. */
export function BrandPreview({ name, logoUrl, primaryColor, secondaryColor }: CompanyProfile) {
  // Overrides the theme for this box only; a missing color keeps the one in use.
  const tokens = Object.fromEntries(
    Object.entries(brandTokens({ primaryColor, secondaryColor })).filter(([, value]) => value),
  ) as CSSProperties
  return (
    <figure className="flex flex-col gap-2">
      <figcaption className="text-sm font-medium text-ink">Así se va a ver</figcaption>
      <div
        aria-hidden="true"
        style={tokens}
        className="flex flex-col gap-4 rounded-lg border border-line bg-canvas p-4"
      >
        <div className="flex min-w-0 items-center gap-3">
          <CompanyLogo company={{ name, logoUrl }} />
          <span className="truncate font-semibold tracking-tight text-ink">{name}</span>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <span className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-on-brand">
            Reservar
          </span>
          <span className="text-sm font-medium text-brand underline">Ver mi reserva</span>
        </div>
      </div>
    </figure>
  )
}
