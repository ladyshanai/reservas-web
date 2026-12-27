import { useState } from 'react'
import { useForm, useWatch, type Path } from 'react-hook-form'
import { BookingWizard } from '../../../shared/booking/BookingWizard'
import { DepartureStep } from '../../../shared/booking/DepartureStep'
import { formSteps, type FormStep } from '../../../shared/booking/formSteps'
import { TripSummary } from '../../../shared/booking/TripSummary'
import type { ContactChannel, CreatedBooking } from '../../../shared/booking/types'
import { useWizardSteps } from '../../../shared/booking/useWizardSteps'
import { CUSTOMER_SERVER_FIELDS } from '../../../shared/forms/customer'
import { formatTime } from '../../../shared/format/dates'
import type { CardOption } from '../../../shared/ui'
import { useMessageChannels } from '../../company'
import { getParcelCalendar } from '../api/parcelsApi'
import { useSendParcelPhotos } from '../hooks/useParcelPhotos'
import { parcelKeys, useCreateParcel, useParcelSlots } from '../hooks/useParcels'
import {
  EMPTY_PARCEL,
  parcelResolver,
  toNewParcel,
  type ParcelFormValues,
  type ParcelValues,
  type Requester,
} from '../schemas'
import type { ParcelSlot } from '../types'
import { ContactsStep } from './ContactsStep'
import { ParcelReviewStep } from './ParcelReviewStep'
import { ParcelStep } from './ParcelStep'

const SENDER = ['senderName', 'senderPhone'] as const
const RECIPIENT = ['recipientName', 'recipientPhone'] as const

/** What the third step asks, from top to bottom: whoever asks writes their own data only once. */
const CONTACT_FIELDS: Record<Requester, readonly Path<ParcelFormValues>[]> = {
  SENDER: [...CUSTOMER_SERVER_FIELDS, 'originAddress', ...RECIPIENT, 'destinationAddress'],
  RECIPIENT: [...SENDER, 'originAddress', ...CUSTOMER_SERVER_FIELDS, 'destinationAddress'],
  OTHER: [
    ...CUSTOMER_SERVER_FIELDS,
    ...SENDER,
    'originAddress',
    ...RECIPIENT,
    'destinationAddress',
  ],
}

function parcelSteps(requester: Requester): readonly FormStep<ParcelFormValues>[] {
  return [
    {
      name: 'Fecha y recorrido',
      title: '¿Qué día viaja el paquete?',
      description: 'Tocá un día para ver sus salidas.',
      fields: [],
    },
    {
      name: 'Información del paquete',
      title: '¿Qué llevamos?',
      fields: ['type', 'size', 'description', 'cashEnvelope', 'declaredAmount'],
    },
    {
      name: 'Origen, destino y contactos',
      title: 'Origen, destino y contactos',
      fields: CONTACT_FIELDS[requester],
    },
    { name: 'Revisión y solicitud de cotización', title: 'Revisá tu pedido', fields: [] },
  ]
}
const LAST_STEP = 3

function departureOption({ id, departureTime, route, takesParcels }: ParcelSlot): CardOption {
  return {
    value: String(id),
    label: `${formatTime(departureTime)} h`,
    description: route ?? undefined,
    note: takesParcels ? undefined : 'Cerrada',
    isDisabled: !takesParcels,
  }
}

export interface ParcelWizardProps {
  /** Last bookable day, counted from today; undefined if it is not known. */
  readonly daysAhead: number | undefined
  /** Gets the new request and where its code was sent. */
  readonly onRequested: (created: CreatedBooking, codeSentBy: ContactChannel | null) => void
}

/** Request of a parcel, in four steps. What the customer writes and their photos stay in memory. */
export function ParcelWizard({ daysAhead, onRequested }: ParcelWizardProps) {
  const channels = useMessageChannels()
  const creation = useCreateParcel()
  const sendPhotos = useSendParcelPhotos()

  const [date, setDate] = useState<string | null>(null)
  const [chosenSlotId, setChosenSlotId] = useState<number | null>(null)
  const [isDepartureMissing, setIsDepartureMissing] = useState(false)
  const [photos, setPhotos] = useState<readonly File[]>([])
  const slots = useParcelSlots(date)

  // Taken from the fresh list: a departure the company closes meanwhile stops being chosen.
  const open = (slots.data ?? []).filter(({ takesParcels }) => takesParcels)
  // With a single one there is nothing to choose.
  const slotId = chosenSlotId ?? (open.length === 1 ? open[0].id : null)
  const departure = open.find(({ id }) => id === slotId) ?? null
  // Once asked for, the next page is already on its way.
  const { current, goNext, goBackTo } = useWizardSteps(departure !== null || creation.isSuccess)

  const form = useForm<ParcelFormValues, unknown, ParcelValues>({
    resolver: parcelResolver,
    defaultValues: EMPTY_PARCEL,
  })
  const requester = useWatch({ control: form.control, name: 'requester' })
  const steps = parcelSteps(requester)
  const { register, isValid, showInvalid, showServerErrors } = formSteps(form, steps, goBackTo)

  const request = form.handleSubmit((values) => {
    if (!departure) return
    creation.mutate(toNewParcel(values, departure.id, channels), {
      onSuccess: (created, { customer }) => {
        sendPhotos(created.booking.code, photos)
        onRequested(created, customer.notifyBy ?? null)
      },
      onError: showServerErrors,
    })
  }, showInvalid)

  const next = async () => {
    if (current === LAST_STEP) return request()
    if (!departure) return setIsDepartureMissing(true)
    if (await isValid(current)) {
      creation.reset()
      goNext()
    }
  }

  return (
    <BookingWizard
      steps={steps}
      current={current}
      isWide={current === 0}
      onBack={() => goBackTo(current - 1)}
      onNext={() => void next()}
      nextLabel={current === LAST_STEP ? 'Pedir cotización' : undefined}
      isSending={creation.isPending}
      error={creation.error?.message}
    >
      {(current === 1 || current === 2) && departure && (
        <TripSummary
          date={departure.date}
          time={departure.departureTime}
          route={departure.route}
          onChange={() => goBackTo(0)}
        />
      )}
      {current === 0 && (
        <DepartureStep
          source={{ queryKey: parcelKeys.calendar, fetchDays: getParcelCalendar, daysAhead }}
          date={date}
          onDateChange={(isoDate) => {
            setDate(isoDate)
            setChosenSlotId(null)
            setIsDepartureMissing(false)
          }}
          description="La empresa te pasa el precio antes de confirmar."
          options={slots.data?.map(departureOption)}
          notice={
            slots.data && open.length === 0
              ? 'Ese día ya no se reciben paquetes. Elegí otro día.'
              : undefined
          }
          loadError={slots.error?.message}
          chosenId={departure?.id ?? null}
          onChoose={(id) => {
            setChosenSlotId(id)
            setIsDepartureMissing(false)
          }}
          error={
            isDepartureMissing
              ? `Elegí ${date ? 'una salida' : 'un día'} para continuar.`
              : undefined
          }
        />
      )}
      {current === 1 && departure && (
        <ParcelStep
          form={form}
          register={register}
          departure={departure}
          photos={{ photos, onChange: setPhotos }}
        />
      )}
      {current === 2 && <ContactsStep form={form} register={register} channels={channels} />}
      {current === LAST_STEP && departure && (
        <ParcelReviewStep
          values={form.getValues()}
          departure={departure}
          photoCount={photos.length}
          channels={channels}
          onEditDeparture={() => goBackTo(0)}
          onEditParcel={() => goBackTo(1)}
          onEditContacts={() => goBackTo(2)}
        />
      )}
    </BookingWizard>
  )
}
