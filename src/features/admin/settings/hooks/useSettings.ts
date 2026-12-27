import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useSingleMutation } from '../../../../shared/hooks/useSingleMutation'
import { formatShortDate } from '../../../../shared/format/dates'
import { formatMoney } from '../../../../shared/format/money'
import { useToast, type ToastOptions } from '../../../../shared/ui'
import { catalogKeys } from '../../../catalog'
import { companyKey, refreshCompany, type PublicCompany } from '../../../company'
import { adminKeys } from '../../hooks/useAdmin'
import {
  changeDepartures,
  changeOfferingStatus,
  createBlockedPeriod,
  createRate,
  createSchedule,
  deleteBlockedPeriod,
  describeOffering,
  getBlockedPeriods,
  getBookingRules,
  getBookingsInTheWay,
  getCompanyContact,
  getCompanyHome,
  getCompanyProfile,
  getRateHistory,
  getScheduleBookings,
  getSchedules,
  removeLogo,
  setScheduleActive,
  updateBookingRules,
  updateCompanyContact,
  updateCompanyHome,
  updateCompanyProfile,
  updateOfferingRules,
  updateSchedule,
  uploadLogo,
} from '../api/settingsApi'
import type { AdminOffering, OfferingBookingRules, OfferingStatus } from '../../types'
import { periodLabel } from '../blockedPeriod'
import type {
  BlockedDays,
  CompanyBookingRules,
  CompanyProfile,
  CompanyProfileValues,
  DayOfWeek,
  NewBlockedPeriod,
  NewRate,
  ScheduleChange,
  ScheduleValues,
} from '../types'

export const settingsKeys = {
  blockedPeriods: [...adminKeys.all, 'blocked-periods'] as const,
  bookingRules: [...adminKeys.all, 'booking-rules'] as const,
  bookingsInTheWay: ({ startDate, endDate, offeringId }: BlockedDays) =>
    [...adminKeys.all, 'bookings-in-the-way', startDate, endDate, offeringId ?? null] as const,
  contact: [...adminKeys.all, 'contact'] as const,
  home: [...adminKeys.all, 'home'] as const,
  profile: [...adminKeys.all, 'profile'] as const,
  rates: (offeringId: number) => [...adminKeys.all, 'rates', offeringId] as const,
  scheduleBookings: (scheduleId: number) =>
    [...adminKeys.all, 'schedule-bookings', scheduleId] as const,
  schedules: (offeringId: number) => [...adminKeys.all, 'schedules', offeringId] as const,
}

export function useBlockedPeriods() {
  return useQuery({
    queryKey: settingsKeys.blockedPeriods,
    queryFn: ({ signal }) => getBlockedPeriods(signal),
  })
}

/** Always asks again: a booking may have arrived since the last time. */
export function useBookingsInTheWay(days: BlockedDays) {
  return useQuery({
    queryKey: settingsKeys.bookingsInTheWay(days),
    queryFn: ({ signal }) => getBookingsInTheWay(days, signal),
    staleTime: 0,
    gcTime: 0,
  })
}

export function useRateHistory(offeringId: number | null) {
  return useQuery({
    queryKey: settingsKeys.rates(offeringId ?? 0),
    queryFn: ({ signal }) => getRateHistory(offeringId!, signal),
    enabled: offeringId !== null,
  })
}

export function useSchedules(offeringId: number | null) {
  return useQuery({
    queryKey: settingsKeys.schedules(offeringId ?? 0),
    queryFn: ({ signal }) => getSchedules(offeringId!, signal),
    enabled: offeringId !== null,
  })
}

/** Always asks again: a booking may have arrived since the last time. */
export function useScheduleBookings(scheduleId: number) {
  return useQuery({
    queryKey: settingsKeys.scheduleBookings(scheduleId),
    queryFn: ({ signal }) => getScheduleBookings(scheduleId, signal),
    staleTime: 0,
    gcTime: 0,
  })
}

/**
 * Settings change departures, prices and free days: refresh the whole admin panel
 * and the catalog the booking pages read.
 */
export function useSettingsMutation<TVariables, TResult>(
  mutationFn: (variables: TVariables) => Promise<TResult>,
  /** Toast after a success; undefined when the page has something longer to say. */
  successToast: (result: TResult) => ToastOptions | undefined,
) {
  const queryClient = useQueryClient()
  const toast = useToast()
  return useSingleMutation({
    mutationFn,
    onSuccess: (result) => {
      const options = successToast(result)
      if (options) toast.show(options)
    },
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: adminKeys.all }),
        queryClient.invalidateQueries({ queryKey: catalogKeys.all }),
      ]),
  })
}

const STATUS_TOASTS: Record<OfferingStatus, (name: string) => ToastOptions> = {
  ENABLED: (name) => ({
    title: 'Servicio habilitado',
    description: `La web de reservas muestra «${name}» en un minuto.`,
  }),
  CLOSING: (name) => ({
    title: 'Servicio en cierre',
    description: `«${name}» ya no recibe reservas nuevas.`,
  }),
  DISABLED: (name) => ({
    title: 'Servicio deshabilitado',
    description: `«${name}» ya no aparece en el panel. Podés volver a habilitarlo cuando quieras.`,
  }),
}

export function useChangeOfferingStatus(offeringId: number) {
  const queryClient = useQueryClient()
  return useSettingsMutation(
    (status: OfferingStatus) =>
      changeOfferingStatus(offeringId, status).then((saved: AdminOffering) => {
        void refreshCompany(queryClient)
        return saved
      }),
    ({ name, status }) => STATUS_TOASTS[status](name),
  )
}

export function useDescribeOffering(offeringId: number) {
  const queryClient = useQueryClient()
  return useSettingsMutation(
    (description: string) =>
      describeOffering(offeringId, description).then((saved) => {
        void refreshCompany(queryClient)
        return saved
      }),
    () => ({
      title: 'Descripción guardada',
      description: 'La web de reservas la muestra en un minuto.',
    }),
  )
}

/** Whether its parcels travel on the departures of another service or on their own. */
export function useChangeDepartures(offeringId: number) {
  const queryClient = useQueryClient()
  return useSettingsMutation(
    (shared: boolean) =>
      changeDepartures(offeringId, shared).then((saved) => {
        void refreshCompany(queryClient)
        return saved
      }),
    ({ name, baseOfferingId }) =>
      baseOfferingId === null
        ? {
            title: 'Salidas propias',
            description: `Antes de habilitar «${name}», cargale sus horarios.`,
          }
        : { title: 'Salidas compartidas', description: `«${name}» usa las del otro servicio.` },
  )
}

export function useCreateBlockedPeriod() {
  return useSettingsMutation(
    (period: NewBlockedPeriod) => createBlockedPeriod(period),
    (period) => ({ title: 'Días bloqueados', description: periodLabel(period) }),
  )
}

export function useDeleteBlockedPeriod(periodId: number) {
  return useSettingsMutation(
    () => deleteBlockedPeriod(periodId),
    () => ({
      title: 'Bloqueo quitado',
      description: 'Las salidas de esos días vuelven a estar disponibles.',
    }),
  )
}

export function useCreateRate(offeringId: number) {
  return useSettingsMutation(
    (rate: NewRate) => createRate(offeringId, rate),
    (rate) => ({
      title: 'Precio cargado',
      description: `${formatMoney(rate.amount, rate.currency)} desde el ${formatShortDate(rate.validFrom)}`,
    }),
  )
}

export function useCreateSchedule(offeringId: number, hasFixedTime: boolean) {
  return useSettingsMutation(
    (schedule: ScheduleValues & { dayOfWeek: DayOfWeek }) => createSchedule(offeringId, schedule),
    () =>
      hasFixedTime
        ? { title: 'Horario agregado', description: 'Sus salidas ya se generaron.' }
        : { title: 'Día habilitado', description: 'Ya se puede reservar.' },
  )
}

/** With customers to tell, the list stays on the schedule instead. */
function scheduleToast({ affectedBookings }: ScheduleChange): ToastOptions | undefined {
  return affectedBookings.length === 0 ? { title: 'Horario guardado' } : undefined
}

export function useUpdateSchedule(scheduleId: number) {
  return useSettingsMutation(
    (values: ScheduleValues) => updateSchedule(scheduleId, values),
    scheduleToast,
  )
}

export function useSetScheduleActive(scheduleId: number) {
  return useSettingsMutation(
    (active: boolean) => setScheduleActive(scheduleId, active),
    scheduleToast,
  )
}

export function useCompanyContact() {
  return useQuery({
    queryKey: settingsKeys.contact,
    queryFn: ({ signal }) => getCompanyContact(signal),
  })
}

/** Mutation of what visitors see of the company, whose answer already has the new data. */
function useCompanyMutation<TVariables, TResult extends Partial<PublicCompany>>(
  mutationFn: (variables: TVariables) => Promise<TResult>,
  successToast: ToastOptions,
) {
  const queryClient = useQueryClient()
  return useSettingsMutation(
    (variables: TVariables) =>
      mutationFn(variables).then((saved) => {
        // The browser keeps the public company for a minute: asking again would bring the old one.
        queryClient.setQueryData<PublicCompany>(
          companyKey(),
          (company) => company && { ...company, ...saved },
        )
        return saved
      }),
    () => successToast,
  )
}

export function useUpdateCompanyContact() {
  return useCompanyMutation(
    (contact: { whatsapp: string; email: string }) => updateCompanyContact(contact),
    { title: 'Contacto guardado', description: 'La web de reservas lo muestra en un minuto.' },
  )
}

export function useCompanyProfile() {
  return useQuery({
    queryKey: settingsKeys.profile,
    queryFn: ({ signal }) => getCompanyProfile(signal),
  })
}

export function useUpdateCompanyProfile() {
  return useCompanyMutation((profile: CompanyProfileValues) => updateCompanyProfile(profile), {
    title: 'Datos guardados',
    description: 'La web de reservas los muestra en un minuto.',
  })
}

export function useUploadLogo() {
  return useCompanyMutation((file: File): Promise<CompanyProfile> => uploadLogo(file), {
    title: 'Logo guardado',
    description: 'La web de reservas lo muestra en un minuto.',
  })
}

export function useRemoveLogo() {
  return useCompanyMutation<void, CompanyProfile>(() => removeLogo(), {
    title: 'Logo quitado',
    description: 'En su lugar se ven las iniciales de tu empresa.',
  })
}

export function useCompanyHome() {
  return useQuery({
    queryKey: settingsKeys.home,
    queryFn: ({ signal }) => getCompanyHome(signal),
  })
}

export function useUpdateCompanyHome() {
  return useCompanyMutation(
    (texts: { tagline: string; terms: string }) => updateCompanyHome(texts),
    { title: 'Textos guardados', description: 'La web de reservas los muestra en un minuto.' },
  )
}

export function useBookingRules() {
  return useQuery({
    queryKey: settingsKeys.bookingRules,
    queryFn: ({ signal }) => getBookingRules(signal),
  })
}

export function useUpdateBookingRules() {
  const queryClient = useQueryClient()
  return useSettingsMutation(
    (rules: CompanyBookingRules) =>
      updateBookingRules(rules).then((saved) => {
        void refreshCompany(queryClient)
        return saved
      }),
    () => ({
      title: 'Reglas guardadas',
      description: 'Valen para las reservas que se hagan desde ahora.',
    }),
  )
}

export function useUpdateOfferingRules({ id, name }: AdminOffering) {
  const queryClient = useQueryClient()
  return useSettingsMutation(
    (rules: OfferingBookingRules) =>
      updateOfferingRules(id, rules).then((saved) => {
        void refreshCompany(queryClient)
        return saved
      }),
    () => ({ title: 'Reglas guardadas', description: `Ya valen para «${name}».` }),
  )
}
