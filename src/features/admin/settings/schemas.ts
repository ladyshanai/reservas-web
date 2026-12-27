import { z } from 'zod'
import { isIsoDate } from '../../../shared/format/dates'
import { toNationalPhone } from '../../../shared/format/phone'
import { INVALID_CUSTOMER_PHONE, optionalEmail } from '../../../shared/forms/customer'
import { isReadablePrimary, safeColor } from '../../company'
import { isValidAmount, requiredText } from '../../../shared/forms/fieldRules'
import type { ScheduleKind } from './scheduleKind'

const INVALID_COLOR = 'Escribí un color como #1D4ED8'
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/

/** "today" comes from the caller, so the rule stays pure and testable. */
const dateFrom = (today: string, message: string) =>
  z
    .string()
    .min(1, message)
    .refine(
      (value) => value === '' || isIsoDate(value),
      'Escribí una fecha válida, por ejemplo 24/12/2026',
    )
    .refine((value) => !isIsoDate(value) || value >= today, 'No se pueden usar fechas pasadas')

export function blockedPeriodSchema(today: string) {
  return z
    .object({
      startDate: dateFrom(today, 'Indicá la fecha de inicio'),
      endDate: dateFrom(today, 'Indicá la fecha de fin'),
      reason: requiredText('El motivo es obligatorio', 200),
      offeringId: z.string(),
    })
    .refine((values) => values.endDate >= values.startDate, {
      path: ['endDate'],
      message: 'La fecha de fin no puede ser anterior a la de inicio',
    })
}

export function rateSchema(today: string) {
  return z.object({
    variant: z.string().min(1, 'Elegí el tamaño'),
    amount: z
      .string()
      .refine(isValidAmount, 'Indicá un precio mayor a cero, con hasta 2 decimales'),
    validFrom: dateFrom(today, 'Indicá desde cuándo vale'),
  })
}

export const routeSchema = z.object({
  name: requiredText('El nombre es obligatorio', 80),
  origin: requiredText('El origen es obligatorio', 80),
  destination: requiredText('El destino es obligatorio', 80),
  onRequest: z.boolean(),
})

const departureTime = z.string().regex(TIME_PATTERN, 'Indicá una hora válida')
const capacity = z.string().regex(/^[1-9]\d{0,2}$/, 'Indicá un cupo mayor a cero')

/** A fixed departure needs time and, if it has seats, capacity; without a time, it is agreed per trip. */
export function scheduleSchema({ hasFixedTime, hasSeats }: ScheduleKind) {
  return z.object({
    departureTime: hasFixedTime ? departureTime : z.literal(''),
    /** Id of the route, or "". */
    routeId: z.string(),
    capacity: hasFixedTime && hasSeats ? capacity : z.union([z.literal(''), capacity]),
  })
}

export function newScheduleSchema(kind: ScheduleKind) {
  return scheduleSchema(kind).extend({
    dayOfWeek: z.string().regex(/^[1-7]$/, 'Elegí el día'),
  })
}

/** Both optional: an empty one is not shown to customers. */
export const contactSchema = z.object({
  whatsapp: z
    .string()
    .trim()
    .refine((value) => value === '' || toNationalPhone(value) !== null, INVALID_CUSTOMER_PHONE),
  email: optionalEmail,
})

/** Same limits as the backend. */
function wholeNumber(min: number, max: number) {
  const message = `Indicá un número entre ${min} y ${max}`
  return z.number({ error: message }).int(message).min(min, message).max(max, message)
}

export const bookingRulesSchema = z.object({
  dailyBookingLimit: wholeNumber(1, 20),
  paymentMinutes: wholeNumber(15, 120),
  manualPaymentHours: wholeNumber(1, 72),
  cancellationNoticeHours: wholeNumber(0, 72),
})

export const offeringRulesSchema = z.object({
  windowDays: wholeNumber(1, 90),
  minNoticeHours: wholeNumber(0, 72),
  maxSeats: wholeNumber(1, 10),
})

const color = z.string().refine((value) => safeColor(value) !== null, INVALID_COLOR)

export const profileSchema = z.object({
  name: requiredText('El nombre es obligatorio', 120),
  primaryColor: color.refine(
    (value) => safeColor(value) === null || isReadablePrimary(value),
    'Es muy claro para leerse en la web',
  ),
  secondaryColor: color,
})

/** Every text of the website is optional: an empty one goes back to the general text. */
const optionalText = (max: number) => z.string().trim().max(max, `Usá hasta ${max} caracteres`)

export const homeSchema = z.object({ tagline: optionalText(80), terms: optionalText(1000) })

export const descriptionSchema = z.object({
  // It is read as one paragraph.
  description: optionalText(200).transform((text) => text.replace(/\s*\n\s*/g, ' ')),
})

export type HomeFormValues = z.infer<typeof homeSchema>
export type DescriptionFormValues = z.infer<typeof descriptionSchema>
export type ProfileFormValues = z.infer<typeof profileSchema>
export type ContactFormValues = z.infer<typeof contactSchema>
export type BlockedPeriodValues = z.infer<ReturnType<typeof blockedPeriodSchema>>
export type RateValues = z.infer<ReturnType<typeof rateSchema>>
export type ScheduleFormValues = z.infer<ReturnType<typeof scheduleSchema>>
export type NewScheduleFormValues = z.infer<ReturnType<typeof newScheduleSchema>>

/** Form strings -> request body: empty fields are left out. */
export function toScheduleValues(values: ScheduleFormValues) {
  return {
    departureTime: values.departureTime || undefined,
    routeId: values.routeId ? Number(values.routeId) : undefined,
    capacity: values.capacity ? Number(values.capacity) : undefined,
  }
}
