import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { formatShortDate } from '../../../../shared/format/dates'
import { formatMoney } from '../../../../shared/format/money'
import { useToast, type ToastOptions } from '../../../../shared/ui'
import { catalogKeys } from '../../../catalog'
import { adminKeys } from '../../hooks/useAdmin'
import {
  createBlockedPeriod,
  createRate,
  createSchedule,
  deleteBlockedPeriod,
  getBlockedPeriods,
  getBookingsInTheWay,
  getRateHistory,
  getSchedules,
  setScheduleActive,
  updateSchedule,
} from '../api/settingsApi'
import { periodLabel } from '../blockedPeriod'
import type {
  BlockedDays,
  DayOfWeek,
  NewBlockedPeriod,
  ScheduleChange,
  ScheduleValues,
} from '../types'

export const settingsKeys = {
  blockedPeriods: [...adminKeys.all, 'blocked-periods'] as const,
  bookingsInTheWay: ({ startDate, endDate, offeringId }: BlockedDays) =>
    [...adminKeys.all, 'bookings-in-the-way', startDate, endDate, offeringId ?? null] as const,
  rates: (offeringId: number) => [...adminKeys.all, 'rates', offeringId] as const,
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

/**
 * Settings change departures, prices and free days: refresh the whole admin panel
 * and the catalog the booking pages read.
 */
function useSettingsMutation<TVariables, TResult>(
  mutationFn: (variables: TVariables) => Promise<TResult>,
  /** Toast after a success; undefined when the page has something longer to say. */
  successToast: (result: TResult) => ToastOptions | undefined,
) {
  const queryClient = useQueryClient()
  const toast = useToast()
  return useMutation({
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

export function useCreateBlockedPeriod() {
  return useSettingsMutation(
    (period: NewBlockedPeriod) => createBlockedPeriod(period),
    (period) => ({ title: 'Días bloqueados', description: periodLabel(period) }),
  )
}

export function useDeleteBlockedPeriod(periodId: number) {
  return useSettingsMutation(
    () => deleteBlockedPeriod(periodId),
    () => ({ title: 'Bloqueo quitado', description: 'Las salidas se volvieron a generar.' }),
  )
}

export function useCreateRate(offeringId: number) {
  return useSettingsMutation(
    (rate: { variant: string; amount: number; validFrom: string }) => createRate(offeringId, rate),
    (rate) => ({
      title: 'Precio cargado',
      description: `${formatMoney(rate.amount, rate.currency)} desde el ${formatShortDate(rate.validFrom)}`,
    }),
  )
}

export function useCreateSchedule(offeringId: number) {
  return useSettingsMutation(
    (schedule: ScheduleValues & { dayOfWeek: DayOfWeek }) => createSchedule(offeringId, schedule),
    () => ({ title: 'Horario agregado', description: 'Sus salidas ya se generaron.' }),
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
