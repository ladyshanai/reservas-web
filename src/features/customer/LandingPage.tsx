import { Link } from 'react-router'
import { LOGIN_PATH, REGISTER_PATH } from '../auth'
import { useCompany } from '../company'
import { Alert } from '../../shared/ui'
import { OfferingCard } from './components/OfferingCard'

/** Home page for visitors without a session: the company's services and how to book them. */
export function LandingPage() {
  const { data: company, isPending, isError } = useCompany()
  return (
    <>
      <section className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold">
          {company ? `Bienvenido a ${company.name}` : 'Bienvenido'}
        </h1>
        <p className="text-slate-700">
          Elegí un servicio. Para reservar necesitás una cuenta: se crea en un minuto.
        </p>
        <p className="text-sm">
          ¿Ya tenés cuenta?{' '}
          <Link to={LOGIN_PATH} className="font-semibold text-brand underline">
            Ingresá
          </Link>
        </p>
      </section>
      {isPending && <p className="text-slate-600">Cargando servicios…</p>}
      {isError && (
        <Alert tone="error">
          No pudimos cargar los servicios. Probá de nuevo en unos minutos o{' '}
          <Link to={REGISTER_PATH} className="font-semibold underline">
            creá tu cuenta
          </Link>
          .
        </Alert>
      )}
      {company?.offerings.map((offering) => (
        <OfferingCard key={offering.code} offering={offering} />
      ))}
    </>
  )
}
