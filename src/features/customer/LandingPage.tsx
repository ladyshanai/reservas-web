import type { ReactNode } from 'react'
import { MY_BOOKING_PATH } from '../../shared/routing/paths'
import { ButtonLink, Skeleton } from '../../shared/ui'
import { classNames } from '../../shared/ui/classNames'
import { CompanyUnavailable, useCompany, type PublicCompany } from '../company'
import { HelpSection } from './components/HelpSection'
import { HowToBook } from './components/HowToBook'
import { OfferingCard } from './components/OfferingCard'
import { TrustList } from './components/TrustList'
import { serviceDays } from './scheduleSummary'

/** Home page of the public layer: one question, and a card for each thing that can be booked. */
export function LandingPage() {
  const { data: company, isPending, refetch } = useCompany()
  if (isPending) return <LoadingHome />
  if (!company) return <CompanyUnavailable onRetry={() => void refetch()} />
  if (company.offerings.length === 0) return <ClosedHome company={company} />
  return <Home company={company} />
}

function Home({ company }: { readonly company: PublicCompany }) {
  const { offerings } = company
  return (
    <div className="flex flex-col gap-6 md:gap-8">
      <ServiceChoice>
        <CardGrid count={offerings.length}>
          {offerings.map((offering) => (
            <OfferingCard
              key={offering.code}
              offering={offering}
              days={serviceDays(offering, offerings)}
            />
          ))}
        </CardGrid>
      </ServiceChoice>
      <TrustList company={company} />
      <HowToBook />
      <HelpSection whatsapp={company.whatsapp} />
    </div>
  )
}

/** The same title and places as the page, so that nothing moves when the services arrive. */
function LoadingHome() {
  return (
    <ServiceChoice>
      <p role="status" className="sr-only">
        Cargando servicios…
      </p>
      <CardGrid count={3}>
        {[0, 1, 2].map((index) => (
          <Skeleton key={index} className="h-52 rounded-xl lg:h-88" />
        ))}
      </CardGrid>
    </ServiceChoice>
  )
}

function ClosedHome({ company }: { readonly company: PublicCompany }) {
  return (
    <div className="flex flex-col gap-6 md:gap-8">
      <div className="flex flex-col gap-4">
        <h1 className={TITLE_CLASSES}>Reservas online de {company.name}</h1>
        <p className="text-lg text-ink-muted">Por el momento no estamos tomando reservas nuevas.</p>
        <ButtonLink to={MY_BOOKING_PATH} size="lg" className="self-start">
          Consultá tu reserva
        </ButtonLink>
      </div>
      <HelpSection whatsapp={company.whatsapp} />
    </div>
  )
}

const TITLE_CLASSES = 'text-2xl font-bold tracking-tight wrap-anywhere text-balance md:text-4xl'

function ServiceChoice({ children }: { readonly children: ReactNode }) {
  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <div className="flex flex-col gap-1">
        <h1 className={TITLE_CLASSES}>¿Qué necesitás hacer?</h1>
        <p className="text-ink-muted md:text-lg">Elegí un servicio para comenzar tu reserva.</p>
      </div>
      {children}
    </div>
  )
}

/** One below the other until three fit side by side; a company with fewer services gets wider cards. */
function CardGrid({ count, children }: { readonly count: number; readonly children: ReactNode }) {
  return (
    <div
      className={classNames(
        'grid gap-2.5 md:gap-4 lg:gap-5',
        count === 1 && 'lg:max-w-xl',
        count === 2 && 'lg:grid-cols-2',
        count > 2 && 'lg:grid-cols-3',
      )}
    >
      {children}
    </div>
  )
}
