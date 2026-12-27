import { MapPinOff } from 'lucide-react'
import { useEffect } from 'react'
import { Card, EmptyState } from '../shared/ui'

/** An address of nobody, or of a company that is suspended: the same answer for both. */
export function UnknownCompanyPage() {
  useEffect(() => {
    document.title = 'Empresa no encontrada'
  }, [])
  return (
    <main className="flex min-h-dvh items-center px-4">
      <div className="mx-auto w-full max-w-xl">
        <Card>
          <h1 className="sr-only">Empresa no encontrada</h1>
          <EmptyState
            icon={MapPinOff}
            title="No encontramos esta empresa"
            description="Revisá que la dirección esté bien escrita, o pedísela a la empresa."
          />
        </Card>
      </div>
    </main>
  )
}
