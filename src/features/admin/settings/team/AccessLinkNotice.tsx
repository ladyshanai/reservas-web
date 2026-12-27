import { formatShortDate, toIsoDate } from '../../../../shared/format/dates'
import { Alert, CopyButton } from '../../../../shared/ui'
import type { AccessLink } from './types'

/** The link to hand over. It is shown once: nobody can read it again, only make another. */
export function AccessLinkNotice({
  name,
  link,
}: {
  readonly name: string
  readonly link: AccessLink
}) {
  const expiry = new Date(link.expiresAt)
  const time = expiry.toLocaleTimeString('es-AR', {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  })
  return (
    <Alert tone="success" title={`Enlace para ${name}`}>
      <p>
        Copialo ahora y mandáselo solo a esa persona: con él elige su contraseña. Sirve una vez,
        hasta el {formatShortDate(toIsoDate(expiry))} a las {time}, y no se vuelve a mostrar.
      </p>
      <div className="mt-2 flex items-start gap-1">
        <code className="min-w-0 flex-1 rounded bg-surface px-2 py-1.5 text-xs break-all text-ink select-all">
          {link.url}
        </code>
        <CopyButton text={link.url} what="enlace" />
      </div>
    </Alert>
  )
}
