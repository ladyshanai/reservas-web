import { zodResolver } from '@hookform/resolvers/zod'
import { useCallback, useMemo, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { BookingWizard } from '../../../shared/booking/BookingWizard'
import type { DateRange } from '../../../shared/booking/calendar'
import { DepartureStep } from '../../../shared/booking/DepartureStep'
import { formSteps, type FormStep } from '../../../shared/booking/formSteps'
import { TripSummary } from '../../../shared/booking/TripSummary'
import type { ContactChannel, CreatedBooking } from '../../../shared/booking/types'
import { useWizardSteps } from '../../../shared/booking/useWizardSteps'
import { CUSTOMER_SERVER_FIELDS, toNewCustomer } from '../../../shared/forms/customer'
import { CustomerFields } from '../../../shared/forms/CustomerFields'
import { formatTime } from '../../../shared/format/dates'
import { formatMoney } from '../../../shared/format/money'
import { Card, type CardOption } from '../../../shared/ui'
import {
  catalogKeys,
  getOfferingCalendar,
  rateOn,
  useDaySlots,
  useOfferingRates,
  type OfferingRate,
  type Slot,
} from '../../catalog'
import { useMessageChannels } from '../../company'
import { bookLabel, methodToUse, usePaymentMethods, useRefreshPaymentMethods } from '../../payments'
import { createDoorToDoorBooking } from '../api/bookingsApi'
import { useCreateDoorToDoorBooking } from '../hooks/useBookingMutations'
import {
  doorToDoorBookingSchema,
  EMPTY_BOOKING,
  type DoorToDoorBookingFormValues,
} from '../schemas'
import { PassengersStep } from './PassengersStep'
import { ReviewStep } from './ReviewStep'

const STEPS: readonly FormStep<DoorToDoorBookingFormValues>[] = [
  {
    name: 'Fecha y recorrido',
    title: '¿Cuándo viajás?',
    description: 'Tocá un día para ver sus salidas.',
    fields: [],
  },
  {
    name: 'Pasajeros y direcciones',
    title: 'Pasajeros y direcciones',
    fields: ['seats', 'originAddress', 'destinationAddress', 'flightCode'],
  },
  {
    name: 'Datos de contacto',
    title: 'Tus datos',
    description: 'La empresa los usa para coordinar el viaje con vos.',
    fields: CUSTOMER_SERVER_FIELDS,
  },
  { name: 'Revisión y pago', title: 'Revisá tu reserva', fields: ['paymentMethod'] },
]
const LAST_STEP = STEPS.length - 1

function departureOption(slot: Slot, rates: readonly OfferingRate[]): CardOption {
  const rate = rateOn(rates, slot.date, slot)
  const seats = slot.freeSeats === 1 ? '1 lugar' : `${slot.freeSeats} lugares`
  return {
    value: String(slot.id),
    label: `${formatTime(slot.departureTime)} h`,
    description: slot.route ?? undefined,
    detail: rate ? formatMoney(rate.amount, rate.currency) : 'Sin precio',
    note: slot.freeSeats === 0 ? 'Completa' : seats,
    isDisabled: slot.freeSeats === 0 || !rate,
  }
}

/** Why no departure of the day can be chosen; undefined if one can. */
function noDepartureNotice(slots: readonly Slot[], bookableCount: number): string | undefined {
  if (bookableCount > 0) return undefined
  return slots.every(({ freeSeats }) => freeSeats === 0)
    ? 'Ese día ya no tiene salidas con lugar. Elegí otro día.'
    : 'Todavía no hay precio cargado para esta fecha. Probá con otra o consultá a la empresa.'
}

export interface DoorToDoorWizardProps {
  readonly offeringId: number
  /** Last bookable day, counted from today; undefined if it is not known. */
  readonly daysAhead: number | undefined
  /** Most seats the company takes in one booking; undefined if it is not known (the API decides). */
  readonly seatsPerBooking: number | undefined
  /** Gets the new booking and where its code was sent. */
  readonly onBooked: (created: CreatedBooking, codeSentBy: ContactChannel | null) => void
}

/** Door-to-door booking of a customer, in four steps. What they write stays in memory and nowhere else. */
export function DoorToDoorWizard({
  offeringId,
  daysAhead,
  seatsPerBooking,
  onBooked,
}: DoorToDoorWizardProps) {
  const channels = useMessageChannels()
  const methods = usePaymentMethods()
  const refreshMethods = useRefreshPaymentMethods()
  const creation = useCreateDoorToDoorBooking(createDoorToDoorBooking)

  const [date, setDate] = useState<string | null>(null)
  const [chosenSlotId, setChosenSlotId] = useState<number | null>(null)
  const [isDepartureMissing, setIsDepartureMissing] = useState(false)
  const slots = useDaySlots(offeringId, date, { includeFull: true })
  const rates = useOfferingRates(offeringId)

  // Taken from the fresh list: a departure that filled up meanwhile stops being chosen.
  const bookable = (slots.data ?? []).flatMap((slot) => {
    const rate = rateOn(rates.data ?? [], slot.date, slot)
    return slot.freeSeats > 0 && rate ? [{ slot, rate }] : []
  })
  // With a single one there is nothing to choose.
  const slotId = chosenSlotId ?? (bookable.length === 1 ? bookable[0].slot.id : null)
  const departure = bookable.find(({ slot }) => slot.id === slotId) ?? null
  // Once booked its seats are taken, and the next page is already on its way.
  const { current, goNext, goBackTo } = useWizardSteps(departure !== null || creation.isSuccess)

  const freeSeats = departure?.slot.freeSeats ?? 1
  const maxSeats = Math.min(freeSeats, seatsPerBooking ?? freeSeats)
  const schema = useMemo(() => doorToDoorBookingSchema(maxSeats, methods), [maxSeats, methods])
  const form = useForm<DoorToDoorBookingFormValues>({
    resolver: zodResolver(schema),
    defaultValues: EMPTY_BOOKING,
  })
  const { register, isValid, showInvalid, showServerErrors } = formSteps(form, STEPS, goBackTo)
  const chosenMethod = useWatch({ control: form.control, name: 'paymentMethod' })

  const fetchDays = useCallback(
    (range: DateRange, signal: AbortSignal) => getOfferingCalendar(offeringId, range, signal),
    [offeringId],
  )

  const book = form.handleSubmit(({ flightCode, customer, paymentMethod, ...values }) => {
    if (!departure) return
    creation.mutate(
      {
        slotId: departure.slot.id,
        ...values,
        flightCode: flightCode || undefined,
        paymentMethod: methodToUse(methods, paymentMethod),
        customer: toNewCustomer(customer, channels),
      },
      {
        onSuccess: (created, request) => onBooked(created, request.customer.notifyBy ?? null),
        onError: (error) => {
          showServerErrors(error)
          refreshMethods(error)
        },
      },
    )
  }, showInvalid)

  const next = async () => {
    if (current === LAST_STEP) return book()
    if (!departure) return setIsDepartureMissing(true)
    if (await isValid(current)) {
      creation.reset()
      goNext()
    }
  }

  const chooseDate = (isoDate: string) => {
    setDate(isoDate)
    setChosenSlotId(null)
    setIsDepartureMissing(false)
  }

  return (
    <BookingWizard
      steps={STEPS}
      current={current}
      isWide={current === 0}
      onBack={() => goBackTo(current - 1)}
      onNext={() => void next()}
      nextLabel={current === LAST_STEP ? bookLabel(methods, chosenMethod) : undefined}
      isSending={creation.isPending}
      error={creation.error?.message}
    >
      {(current === 1 || current === 2) && departure && (
        <TripSummary
          date={departure.slot.date}
          time={departure.slot.departureTime}
          route={departure.slot.route}
          onChange={() => goBackTo(0)}
        />
      )}
      {current === 0 && (
        <DepartureStep
          source={{ queryKey: catalogKeys.calendar(offeringId), fetchDays, daysAhead }}
          date={date}
          onDateChange={chooseDate}
          description="El precio es por persona."
          options={rates.data && slots.data?.map((slot) => departureOption(slot, rates.data))}
          notice={slots.data && noDepartureNotice(slots.data, bookable.length)}
          loadError={(slots.error ?? rates.error)?.message}
          chosenId={departure?.slot.id ?? null}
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
        <PassengersStep form={form} register={register} maxSeats={maxSeats} {...departure} />
      )}
      {current === 2 && (
        <Card>
          <CustomerFields
            register={register}
            errors={form.formState.errors}
            channels={channels}
            isTitleHidden
          />
        </Card>
      )}
      {current === LAST_STEP && departure && (
        <ReviewStep
          form={form}
          register={register}
          methods={methods}
          channels={channels}
          onEditDeparture={() => goBackTo(0)}
          onEditTrip={() => goBackTo(1)}
          onEditContact={() => goBackTo(2)}
          {...departure}
        />
      )}
    </BookingWizard>
  )
}
