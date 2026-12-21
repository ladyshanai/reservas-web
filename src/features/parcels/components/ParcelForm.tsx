import { zodResolver } from '@hookform/resolvers/zod'
import { useForm, useWatch } from 'react-hook-form'
import type { ContactChannel, CreatedBooking } from '../../../shared/booking/types'
import { applyFieldErrors } from '../../../shared/forms/applyFieldErrors'
import {
  CUSTOMER_SERVER_FIELDS,
  EMPTY_CUSTOMER,
  toNewCustomer,
} from '../../../shared/forms/customer'
import { CustomerFields } from '../../../shared/forms/CustomerFields'
import { formatLongDate, formatTime } from '../../../shared/format/dates'
import {
  Alert,
  Button,
  CheckboxField,
  RadioGroupField,
  TextAreaField,
  TextField,
} from '../../../shared/ui'
import type { Slot } from '../../catalog'
import { useCreateParcel } from '../hooks/useParcels'
import { PARCEL_SIZE_LABELS, PARCEL_TYPE_LABELS } from '../labels'
import { BasePrices } from './BasePrices'
import { parseAmount } from '../../../shared/forms/fieldRules'
import { parcelSchema, type ParcelFormValues } from '../schemas'

export interface ParcelFormProps {
  readonly slot: Slot
  /** Gets the new booking and where its code was sent. */
  readonly onRequested: (created: CreatedBooking, codeSentBy: ContactChannel) => void
}

const TYPE_OPTIONS = Object.entries(PARCEL_TYPE_LABELS).map(([value, label]) => ({ value, label }))
const SIZE_OPTIONS = Object.entries(PARCEL_SIZE_LABELS).map(([value, label]) => ({ value, label }))

const SERVER_FIELDS = [
  'type',
  'size',
  'description',
  'originAddress',
  'destinationAddress',
  'declaredAmount',
  'senderName',
  'senderPhone',
  'recipientName',
  'recipientPhone',
  ...CUSTOMER_SERVER_FIELDS,
] as const

export function ParcelForm({ slot, onRequested }: ParcelFormProps) {
  const createParcel = useCreateParcel()
  const {
    register,
    handleSubmit,
    setError,
    control,
    formState: { errors },
  } = useForm<ParcelFormValues>({
    resolver: zodResolver(parcelSchema),
    defaultValues: {
      type: 'SHIPMENT',
      description: '',
      originAddress: '',
      destinationAddress: '',
      cashEnvelope: false,
      declaredAmount: '',
      senderName: '',
      senderPhone: '',
      recipientName: '',
      recipientPhone: '',
      customer: EMPTY_CUSTOMER,
    },
  })
  const cashEnvelope = useWatch({ control, name: 'cashEnvelope' })

  const onSubmit = handleSubmit(({ declaredAmount, customer, ...values }) => {
    createParcel.mutate(
      {
        ...values,
        customer: toNewCustomer(customer),
        slotId: slot.id,
        // The backend rejects an amount on a parcel that is not a cash envelope.
        declaredAmount: values.cashEnvelope ? parseAmount(declaredAmount) : undefined,
      },
      {
        onSuccess: (created, request) => onRequested(created, request.customer.notifyBy),
        onError: (error) => applyFieldErrors(error, SERVER_FIELDS, setError),
      },
    )
  })

  return (
    <form className="flex flex-col gap-4" onSubmit={onSubmit} noValidate>
      <h2 className="text-lg font-bold">
        Paquete para el {formatLongDate(slot.date)}, {formatTime(slot.departureTime)}
      </h2>
      {createParcel.isError && <Alert tone="error">{createParcel.error.message}</Alert>}
      <RadioGroupField
        legend="¿Qué necesitás?"
        options={TYPE_OPTIONS}
        error={errors.type?.message}
        {...register('type')}
      />
      <RadioGroupField
        legend="Tamaño aproximado"
        options={SIZE_OPTIONS}
        error={errors.size?.message}
        {...register('size')}
      />
      <BasePrices date={slot.date} />
      <TextAreaField
        label="¿Qué es?"
        hint="Por ejemplo: caja con ropa, documentos, repuesto."
        maxLength={500}
        error={errors.description?.message}
        {...register('description')}
      />
      <TextField
        label="Dirección de origen"
        error={errors.originAddress?.message}
        {...register('originAddress')}
      />
      <TextField
        label="Dirección de destino"
        error={errors.destinationAddress?.message}
        {...register('destinationAddress')}
      />
      <CheckboxField
        label="Es un sobre con dinero"
        hint="Si lo marcás, indicá el monto que lleva."
        {...register('cashEnvelope')}
      />
      {cashEnvelope && (
        <TextField
          label="Monto del sobre"
          inputMode="decimal"
          error={errors.declaredAmount?.message}
          {...register('declaredAmount')}
        />
      )}
      <TextField
        label="Quién entrega"
        autoComplete="name"
        error={errors.senderName?.message}
        {...register('senderName')}
      />
      <TextField
        label="Teléfono de quien entrega"
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        error={errors.senderPhone?.message}
        {...register('senderPhone')}
      />
      <TextField
        label="Quién recibe"
        error={errors.recipientName?.message}
        {...register('recipientName')}
      />
      <TextField
        label="Teléfono de quien recibe"
        type="tel"
        inputMode="tel"
        error={errors.recipientPhone?.message}
        {...register('recipientPhone')}
      />
      <CustomerFields register={register} errors={errors} />
      <p className="text-sm text-slate-600">
        La empresa te va a pasar el precio final. Después de pedirlo vas a poder agregar fotos.
      </p>
      <Button type="submit" isLoading={createParcel.isPending}>
        Pedir cotización
      </Button>
    </form>
  )
}
