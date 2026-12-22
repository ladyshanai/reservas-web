import { z } from 'zod'
import { isIsoDate } from '../../../shared/format/dates'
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

/** Time is optional (exclusive trips agree it per trip); capacity is optional too. */
export const scheduleSchema = z.object({
  departureTime: z.union([z.literal(''), z.string().regex(TIME_PATTERN, 'Indicá una hora válida')]),
  route: z.string().trim().max(80, 'Admite hasta 80 caracteres'),
  capacity: z.union([
    z.literal(''),
    z.string().regex(/^[1-9]\d{0,2}$/, 'Indicá un cupo mayor a cero'),
  ]),
})

export const newScheduleSchema = scheduleSchema.extend({
  dayOfWeek: z.string().regex(/^[1-7]$/, 'Elegí el día'),
})

export type BlockedPeriodValues = z.infer<ReturnType<typeof blockedPeriodSchema>>
export type RateValues = z.infer<ReturnType<typeof rateSchema>>
export type ScheduleFormValues = z.infer<typeof scheduleSchema>
export type NewScheduleFormValues = z.infer<typeof newScheduleSchema>

/** Form strings -> request body: empty fields are left out. */
export function toScheduleValues(values: ScheduleFormValues) {
  return {
    departureTime: values.departureTime || undefined,
    route: values.route.trim() || undefined,
    capacity: values.capacity ? Number(values.capacity) : undefined,
  }
}
