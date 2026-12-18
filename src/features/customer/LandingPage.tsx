import { Link } from 'react-router'
import { MY_BOOKING_PATH } from '../../shared/routing/paths'
import { useCompany } from '../company'
import { Alert } from '../../shared/ui'
import { OfferingCard } from './components/OfferingCard'

/** Home page of the public layer: the company's services and how to book them. */
export function LandingPage() {
  const { data: company, isPending, isError } = useCompany()
  return (
    <>
      <section className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold">
          {company ? `Bienvenido a ${company.name}` : 'Bienvenido'}
        </h1>
        <p className="text-slate-700">
          Elegí un servicio y reservá en un minuto, sin crear una cuenta.
        </p>
        <p className="text-sm">
          ¿Ya reservaste?{' '}
          <Link to={MY_BOOKING_PATH} className="font-semibold text-brand underline">
            Consultá tu reserva
          </Link>
        </p>
      </section>
      {isPending && <p className="text-slate-600">Cargando servicios…</p>}
      {isError && (
        <Alert tone="error">No pudimos cargar los servicios. Probá de nuevo en unos minutos.</Alert>
      )}
      {company?.offerings.map((offering) => (
        <OfferingCard key={offering.code} offering={offering} />
      ))}
    </>
  )
}
