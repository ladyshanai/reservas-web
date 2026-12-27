import { zodResolver } from '@hookform/resolvers/zod'
import { Banknote } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { PAYMENT_METHOD_LABELS, type PaymentMethod } from '../../../shared/booking/paymentMethods'
import { formatMoney } from '../../../shared/format/money'
import { Alert, Button, Modal, RadioGroupField } from '../../../shared/ui'
import { useRecordPayment } from '../hooks/useAdmin'
import { recordPaymentSchema, type RecordPaymentFormValues } from '../schemas'

const METHOD_OPTIONS = [
  { value: 'CASH', label: PAYMENT_METHOD_LABELS.CASH },
  { value: 'TRANSFER', label: PAYMENT_METHOD_LABELS.TRANSFER },
]

export interface RecordPaymentButtonProps {
  readonly bookingId: number
  readonly customerName: string
  /** The whole price: there are no partial payments. */
  readonly amount: number
  /** How the customer said they would pay; null if it is not known. */
  readonly chosenMethod: PaymentMethod | null
}

/** "Registrar cobro" of a booking waiting for its payment; asks how it was paid before confirming it. */
export function RecordPaymentButton(props: RecordPaymentButtonProps) {
  const [isOpen, setOpen] = useState(false)
  return (
    <>
      <Button
        variant="secondary"
        icon={Banknote}
        className="whitespace-nowrap"
        onClick={() => setOpen(true)}
      >
        Registrar cobro
      </Button>
      <Modal
        isOpen={isOpen}
        title="Registrar cobro"
        description={`Reserva de ${props.customerName}.`}
        onClose={() => setOpen(false)}
      >
        <RecordPaymentForm {...props} onDone={() => setOpen(false)} />
      </Modal>
    </>
  )
}

function RecordPaymentForm({
  bookingId,
  amount,
  chosenMethod,
  onDone,
}: RecordPaymentButtonProps & { readonly onDone: () => void }) {
  const payment = useRecordPayment(bookingId)
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RecordPaymentFormValues>({
    resolver: zodResolver(recordPaymentSchema),
    defaultValues: { method: chosenMethod === 'ONLINE' ? undefined : (chosenMethod ?? undefined) },
  })

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={handleSubmit(({ method }) => payment.mutate(method, { onSuccess: onDone }))}
      noValidate
    >
      {payment.isError && <Alert tone="error">{payment.error.message}</Alert>}
      <p className="text-2xl font-semibold tracking-tight text-ink">
        <span className="sr-only">Total a cobrar: </span>
        {formatMoney(amount)}
      </p>
      <RadioGroupField
        legend="¿Cómo pagó el cliente?"
        options={METHOD_OPTIONS}
        error={errors.method?.message}
        {...register('method')}
      />
      <p className="text-sm text-ink-muted">
        Registralo cuando ya tengas el dinero. La reserva queda confirmada por el total y no se
        puede deshacer.
      </p>
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onDone}>
          Volver
        </Button>
        <Button type="submit" isLoading={payment.isPending}>
          Confirmar cobro
        </Button>
      </div>
    </form>
  )
}
