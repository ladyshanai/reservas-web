import { RotateCw, TriangleAlert } from 'lucide-react'
import { Button, ButtonLink, Card, EmptyState } from '../shared/ui'

export interface ErrorPageProps {
  /** Where "Volver al inicio" goes: the home of the area that failed. */
  readonly homePath: string
}

/**
 * What a route shows when its page breaks. It gives no technical detail (the router already logs
 * the error to the console) and uses no data, so it cannot fail for the same reason.
 */
export function ErrorPage({ homePath }: ErrorPageProps) {
  return (
    <div role="alert" className="mx-auto w-full max-w-xl">
      <Card>
        <h1 className="sr-only">Error</h1>
        <EmptyState
          icon={TriangleAlert}
          title="Algo salió mal"
          description="No pudimos mostrar esta pantalla. Recargala o volvé al inicio."
          action={
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button icon={RotateCw} onClick={() => window.location.reload()}>
                Recargar
              </Button>
              <ButtonLink to={homePath} variant="secondary">
                Volver al inicio
              </ButtonLink>
            </div>
          }
        />
      </Card>
    </div>
  )
}
