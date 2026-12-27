import type { ReactNode } from 'react'
import {
  PAYMENT_METHOD_LABELS,
  type PaymentDetails,
  type PaymentOptions,
} from '../../../shared/booking/paymentMethods'
import { CopyButton } from '../../../shared/ui'
import { CompanyChat } from './CompanyChat'

export interface DirectPaymentProps {
  readonly bookingCode: string
  readonly options: PaymentOptions
}

/** Where to transfer or how to pay in cash, and the chat of the company to tell it. */
export function DirectPayment({ bookingCode, options: { transfer, cash } }: DirectPaymentProps) {
  return (
    <div className="flex flex-col gap-3">
      {transfer && <TransferDetails details={transfer} />}
      {cash && <CashDetails details={cash} />}
      <p className="text-sm text-ink">La reserva se confirma cuando la empresa registra el pago.</p>
      <CompanyChat bookingCode={bookingCode} isTransfer={transfer !== null} />
    </div>
  )
}

function TransferDetails({ details }: { readonly details: PaymentDetails }) {
  const { holder, alias, account, instructions } = details
  return (
    <MethodDetails title={PAYMENT_METHOD_LABELS.TRANSFER} instructions={instructions}>
      {holder && (alias || account) ? (
        <dl className="flex flex-col gap-1 text-sm text-ink">
          <Row label="Titular" value={holder} />
          {alias && <Row label="Alias" value={alias} copyAs="alias" />}
          {account && <Row label="CBU o CVU" value={account} copyAs="CBU o CVU" />}
        </dl>
      ) : (
        <p className="text-sm text-ink">Pedile a la empresa los datos para transferir.</p>
      )}
    </MethodDetails>
  )
}

function CashDetails({ details: { instructions } }: { readonly details: PaymentDetails }) {
  return (
    <MethodDetails title={PAYMENT_METHOD_LABELS.CASH} instructions={instructions}>
      {!instructions && (
        <p className="text-sm text-ink">Comunicate con la empresa para acordar dónde pagar.</p>
      )}
    </MethodDetails>
  )
}

interface MethodDetailsProps {
  readonly title: string
  readonly instructions: string | null
  readonly children: ReactNode
}

function MethodDetails({ title, instructions, children }: MethodDetailsProps) {
  return (
    <div className="flex flex-col gap-2 rounded-lg border border-line bg-surface p-3">
      <p className="font-semibold text-ink">{title}</p>
      {children}
      {instructions && (
        <p className="text-sm break-words whitespace-pre-line text-ink">{instructions}</p>
      )}
    </div>
  )
}

interface RowProps {
  readonly label: string
  readonly value: string
  readonly copyAs?: string
}

function Row({ label, value, copyAs }: RowProps) {
  return (
    <div>
      <dt className="text-ink-muted">{label}</dt>
      <dd className="flex min-h-8 flex-wrap items-center gap-x-1 font-medium">
        <span className="break-all">{value}</span>
        {copyAs && <CopyButton text={value} what={copyAs} />}
      </dd>
    </div>
  )
}
