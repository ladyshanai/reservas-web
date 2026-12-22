import { apiRequest } from '../../../../shared/api'
import type { AffectedBooking } from '../../types'
import type {
  BlockedDays,
  BlockedPeriod,
  DayOfWeek,
  NewBlockedPeriod,
  Rate,
  Schedule,
  ScheduleChange,
  ScheduleValues,
} from '../types'

const BASE = '/admin'

// ---------------------------------------------------------------- blocked periods

/** Current and future blocks. */
export function getBlockedPeriods(signal?: AbortSignal): Promise<BlockedPeriod[]> {
  return apiRequest<BlockedPeriod[]>(`${BASE}/blocked-periods`, { signal })
}

/** Bookings that must be cancelled before blocking those days. Changes nothing. */
export function getBookingsInTheWay(
  { startDate, endDate, offeringId }: BlockedDays,
  signal?: AbortSignal,
): Promise<AffectedBooking[]> {
  const query = new URLSearchParams({ startDate, endDate })
  if (offeringId !== undefined) query.set('offeringId', String(offeringId))
  return apiRequest<AffectedBooking[]>(`${BASE}/blocked-periods/affected-bookings?${query}`, {
    signal,
  })
}

export function createBlockedPeriod(period: NewBlockedPeriod): Promise<BlockedPeriod> {
  return apiRequest<BlockedPeriod>(`${BASE}/blocked-periods`, { method: 'POST', body: period })
}

export function deleteBlockedPeriod(periodId: number): Promise<unknown> {
  return apiRequest<unknown>(`${BASE}/blocked-periods/${periodId}`, { method: 'DELETE' })
}

// ---------------------------------------------------------------- rates

/** Every rate of the offering, newest first. Rates are never edited: a new one replaces it. */
export function getRateHistory(offeringId: number, signal?: AbortSignal): Promise<Rate[]> {
  return apiRequest<Rate[]>(`${BASE}/offerings/${offeringId}/rates`, { signal })
}

export function createRate(
  offeringId: number,
  rate: { readonly variant: string; readonly amount: number; readonly validFrom: string },
): Promise<Rate> {
  return apiRequest<Rate>(`${BASE}/offerings/${offeringId}/rates`, { method: 'POST', body: rate })
}

// ---------------------------------------------------------------- schedules

export function getSchedules(offeringId: number, signal?: AbortSignal): Promise<Schedule[]> {
  return apiRequest<Schedule[]>(`${BASE}/offerings/${offeringId}/schedules`, { signal })
}

export function createSchedule(
  offeringId: number,
  schedule: ScheduleValues & { readonly dayOfWeek: DayOfWeek },
): Promise<Schedule> {
  return apiRequest<Schedule>(`${BASE}/offerings/${offeringId}/schedules`, {
    method: 'POST',
    body: schedule,
  })
}

/** Moves every future departure of the rule; answers with the customers to tell. */
export function updateSchedule(
  scheduleId: number,
  values: ScheduleValues,
): Promise<ScheduleChange> {
  return apiRequest<ScheduleChange>(`${BASE}/schedules/${scheduleId}`, {
    method: 'PUT',
    body: values,
  })
}

export function setScheduleActive(scheduleId: number, active: boolean): Promise<ScheduleChange> {
  return apiRequest<ScheduleChange>(`${BASE}/schedules/${scheduleId}`, {
    method: 'PATCH',
    body: { active },
  })
}
