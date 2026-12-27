import { Copy, Download, MessageCircle, Share2 } from 'lucide-react'
import { useState } from 'react'
import { whatsappUrl } from '../../../shared/format/phone'
import { Alert, Button } from '../../../shared/ui'
import { buttonClasses } from '../../../shared/ui/buttonStyles'
import { classNames } from '../../../shared/ui/classNames'
import { useObjectUrl } from '../../../shared/hooks/useObjectUrl'
import type { ReceiptImage } from '../hooks/useReceipt'
import { describeReceipt } from '../receipt'
import { canShareFile, shareFile, whatsappMessageUrl } from '../share'

type Notice = { readonly tone: 'success' | 'error'; readonly text: string }

interface ReceiptPreviewProps extends ReceiptImage {
  /** Of the customer, when it is the company who writes: WhatsApp opens in their chat. */
  readonly customerPhone?: string
}

/** The image itself, the same that is downloaded, and the ways to keep it or pass it on. */
export function ReceiptPreview({ receipt, file, customerPhone }: ReceiptPreviewProps) {
  const imageUrl = useObjectUrl(file)
  const [notice, setNotice] = useState<Notice | null>(null)
  const whatsappLabel =
    customerPhone === undefined ? 'Escribir por WhatsApp' : 'Escribirle por WhatsApp'
  const hasNoChat = customerPhone !== undefined && whatsappUrl(customerPhone) === null
  const canShare = canShareFile(file)

  const share = () => {
    setNotice(null)
    shareFile(file, receipt.message).catch(() =>
      setNotice({
        tone: 'error',
        text: 'No pudimos abrir el menú para compartir. Guardá el comprobante y mandalo desde ahí.',
      }),
    )
  }
  const copy = () => {
    setNotice(null)
    // Without https there is no clipboard at all.
    Promise.resolve(navigator.clipboard?.writeText(receipt.message) ?? Promise.reject()).then(
      () => setNotice({ tone: 'success', text: 'Datos copiados.' }),
      () => setNotice({ tone: 'error', text: 'Este navegador no deja copiar los datos.' }),
    )
  }

  return (
    <>
      {imageUrl && (
        <img
          src={imageUrl}
          alt={describeReceipt(receipt)}
          className="mx-auto w-full max-w-xs rounded-xl border border-line shadow-sm"
        />
      )}
      <div role="status" className="empty:hidden">
        {notice && <Alert tone={notice.tone}>{notice.text}</Alert>}
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        <a
          href={imageUrl}
          download={receipt.fileName}
          className={classNames(
            buttonClasses({ variant: 'primary', fullWidth: true }),
            'sm:col-span-2',
          )}
        >
          <Download aria-hidden className="size-4 shrink-0" />
          Guardar comprobante
        </a>
        {canShare && (
          <Button variant="secondary" fullWidth icon={Share2} onClick={share}>
            Compartir
          </Button>
        )}
        <a
          href={whatsappMessageUrl(receipt.message, customerPhone)}
          target="_blank"
          rel="noopener noreferrer"
          className={buttonClasses({ variant: 'secondary', fullWidth: true })}
        >
          <MessageCircle aria-hidden className="size-4 shrink-0" />
          {whatsappLabel}
        </a>
        <Button variant="secondary" fullWidth icon={Copy} onClick={copy}>
          Copiar datos
        </Button>
      </div>
      <p className="text-sm text-ink-muted">
        «{whatsappLabel}»{' '}
        {customerPhone !== undefined && !hasNoChat && 'abre el chat del cliente y '}lleva solo el
        texto: la imagen la adjuntás vos en el chat.
        {hasNoChat &&
          ' El teléfono de la reserva no es un celular argentino: elegí el chat en WhatsApp.'}
        {!canShare && ' Si la descarga no empieza, mantené apretada la imagen y guardala.'}
      </p>
    </>
  )
}
