import { CalendarCheck, ClipboardList, Ticket } from 'lucide-react'
import { Link } from 'react-router'
import { MY_BOOKING_PATH } from '../../shared/routing/paths'
import { useCompany } from '../company'
import { Alert, PageContainer, Skeleton, Spinner } from '../../shared/ui'
import { OfferingCard } from './components/OfferingCard'

/** How booking works, in the same order as the booking pages. */
const HOW_IT_WORKS = [
  { icon: CalendarCheck, title: 'Elegí el día', text: 'Mirá en el calendario qué días hay lugar.' },
  { icon: ClipboardList, title: 'Completá tus datos', text: 'Sin crear una cuenta ni contraseña.' },
  { icon: Ticket, title: 'Recibí tu código', text: 'Con él consultás o cancelás tu reserva.' },
] as const

/** Home page of the public layer: the company's services and how to book them. */
export function LandingPage() {
  const { data: company, isPending, isError } = useCompany()
  const isTakingBookings = company?.offerings.length !== 0
  return (
    <PageContainer width="wide">
      <section className="flex flex-col gap-3 text-center sm:py-4">
        <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
          {company ? `Bienvenido a ${company.name}` : 'Bienvenido'}
        </h1>
        <p className="mx-auto max-w-xl text-lg text-ink-muted text-pretty">
          {isTakingBookings
            ? 'Elegí un servicio y reservá en un minuto, sin crear una cuenta.'
            : 'Por el momento no estamos tomando reservas nuevas.'}
        </p>
        <p className="text-sm text-ink-muted">
          ¿Ya reservaste?{' '}
          <Link
            to={MY_BOOKING_PATH}
            className="focus-ring rounded font-semibold text-brand underline underline-offset-4 hover:text-brand-hover"
          >
            Consultá tu reserva
          </Link>
        </p>
      </section>

      {isPending && (
        <div className="flex flex-col gap-4">
          <Spinner label="Cargando servicios…" />
          <div className="grid gap-4 md:grid-cols-3">
            {[0, 1, 2].map((index) => (
              <Skeleton key={index} className="h-56 rounded-xl" />
            ))}
          </div>
        </div>
      )}
      {isError && (
        <Alert tone="error">No pudimos cargar los servicios. Probá de nuevo en unos minutos.</Alert>
      )}
      {company && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {company.offerings.map((offering) => (
            <OfferingCard key={offering.code} offering={offering} />
          ))}
        </div>
      )}

      {isTakingBookings && <HowItWorks />}
    </PageContainer>
  )
}

function HowItWorks() {
  return (
    <section aria-labelledby="how-it-works" className="flex flex-col gap-4 pt-4">
      <h2 id="how-it-works" className="text-center text-lg font-semibold tracking-tight">
        ¿Cómo funciona?
      </h2>
      <ol className="grid gap-4 sm:grid-cols-3">
        {HOW_IT_WORKS.map(({ icon: Icon, title, text }, index) => (
          <li
            key={title}
            className="flex items-start gap-3 rounded-xl border border-line bg-surface p-4"
          >
            <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-brand-accent text-on-accent">
              <Icon aria-hidden className="size-5" />
            </span>
            <div className="flex flex-col gap-0.5">
              <p className="font-semibold">
                <span className="sr-only">Paso {index + 1}: </span>
                {title}
              </p>
              <p className="text-sm text-ink-muted">{text}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}
