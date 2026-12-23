import { z } from 'zod'
import { isIsoDate } from '../../../shared/format/dates'
import { toNationalPhone } from '../../../shared/format/phone'
import { INVALID_CUSTOMER_PHONE, optionalEmail } from '../../../shared/forms/customer'
import { isValidAmount, requiredText } from '../../../shared/forms/fieldRules'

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

const departureTime = z.string().regex(TIME_PATTERN, 'Indicá una hora válida')
const capacity = z.string().regex(/^[1-9]\d{0,2}$/, 'Indicá un cupo mayor a cero')

/** A fixed departure needs time and capacity; without one, the time is agreed per trip. */
export function scheduleSchema(hasFixedTime: boolean) {
  return z.object({
    departureTime: hasFixedTime ? departureTime : z.literal(''),
    route: z.string().trim().max(80, 'Admite hasta 80 caracteres'),
    capacity: hasFixedTime ? capacity : z.union([z.literal(''), capacity]),
  })
}

export function newScheduleSchema(hasFixedTime: boolean) {
  return scheduleSchema(hasFixedTime).extend({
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

export type ContactFormValues = z.infer<typeof contactSchema>
export type BlockedPeriodValues = z.infer<ReturnType<typeof blockedPeriodSchema>>
export type RateValues = z.infer<ReturnType<typeof rateSchema>>
export type ScheduleFormValues = z.infer<ReturnType<typeof scheduleSchema>>
export type NewScheduleFormValues = z.infer<ReturnType<typeof newScheduleSchema>>

/** Form strings -> request body: empty fields are left out. */
export function toScheduleValues(values: ScheduleFormValues) {
  return {
    departureTime: values.departureTime || undefined,
    route: values.route.trim() || undefined,
    capacity: values.capacity ? Number(values.capacity) : undefined,
  }
}
