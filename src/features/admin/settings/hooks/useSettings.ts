import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { catalogKeys } from '../../../catalog'
import { adminKeys } from '../../hooks/useAdmin'
import {
  createBlockedPeriod,
  createRate,
  createSchedule,
  deleteBlockedPeriod,
  getBlockedPeriods,
  getRateHistory,
  getSchedules,
  setScheduleActive,
  updateSchedule,
} from '../api/settingsApi'
import type { DayOfWeek, NewBlockedPeriod, ScheduleValues } from '../types'

export const settingsKeys = {
  blockedPeriods: [...adminKeys.all, 'blocked-periods'] as const,
  rates: (offeringId: number) => [...adminKeys.all, 'rates', offeringId] as const,
  schedules: (offeringId: number) => [...adminKeys.all, 'schedules', offeringId] as const,
}

export function useBlockedPeriods() {
  return useQuery({
    queryKey: settingsKeys.blockedPeriods,
    queryFn: ({ signal }) => getBlockedPeriods(signal),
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
) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn,
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: adminKeys.all }),
        queryClient.invalidateQueries({ queryKey: catalogKeys.all }),
      ]),
  })
}

export function useCreateBlockedPeriod() {
  return useSettingsMutation((period: NewBlockedPeriod) => createBlockedPeriod(period))
}

export function useDeleteBlockedPeriod(periodId: number) {
  return useSettingsMutation(() => deleteBlockedPeriod(periodId))
}

export function useCreateRate(offeringId: number) {
  return useSettingsMutation((rate: { variant: string; amount: number; validFrom: string }) =>
    createRate(offeringId, rate),
  )
}

export function useCreateSchedule(offeringId: number) {
  return useSettingsMutation((schedule: ScheduleValues & { dayOfWeek: DayOfWeek }) =>
    createSchedule(offeringId, schedule),
  )
}

export function useUpdateSchedule(scheduleId: number) {
  return useSettingsMutation((values: ScheduleValues) => updateSchedule(scheduleId, values))
}

export function useSetScheduleActive(scheduleId: number) {
  return useSettingsMutation((active: boolean) => setScheduleActive(scheduleId, active))
}
