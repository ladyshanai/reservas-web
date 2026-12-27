import { Alert, Button } from '../../../shared/ui'

export interface CompanyUnavailableProps {
  /** The caller's `refetch`: with a query of its own this would ask again just by appearing. */
  readonly onRetry: () => void
}

/** What a public page shows when the company could not be loaded: what happened and how to try again. */
export function CompanyUnavailable({ onRetry }: CompanyUnavailableProps) {
  return (
    <>
      <h1 className="text-3xl font-bold tracking-tight wrap-anywhere text-balance sm:text-4xl">
        Reservas online
      </h1>
      <Alert tone="error" title="No pudimos cargar los servicios.">
        <div className="flex flex-col items-start gap-3">
          <span>Revisá tu conexión y probá de nuevo.</span>
          <Button variant="secondary" onClick={onRetry}>
            Reintentar
          </Button>
        </div>
      </Alert>
    </>
  )
}
