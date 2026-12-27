import { apiRequest } from '../../../../shared/api'
import type {
  AdminOffering,
  AffectedBooking,
  OfferingBookingRules,
  OfferingStatus,
} from '../../types'
import type {
  BlockedDays,
  BlockedPeriod,
  CompanyBookingRules,
  CompanyContact,
  CompanyHome,
  CompanyProfile,
  CompanyProfileValues,
  DayOfWeek,
  NewBlockedPeriod,
  NewRate,
  Rate,
  Schedule,
  ScheduleChange,
  ScheduleValues,
} from '../types'

const BASE = '/admin'

// ---------------------------------------------------------------- services

export function changeOfferingStatus(
  offeringId: number,
  status: OfferingStatus,
): Promise<AdminOffering> {
  return apiRequest<AdminOffering>(`${BASE}/offerings/${offeringId}`, {
    method: 'PATCH',
    body: { status },
  })
}

/** shared: it travels on the departures of another service; if not, on its own. Only while disabled. */
export function changeDepartures(offeringId: number, shared: boolean): Promise<AdminOffering> {
  return apiRequest<AdminOffering>(`${BASE}/offerings/${offeringId}/departures`, {
    method: 'PUT',
    body: { shared },
  })
}

/** What the website says about it; empty goes back to the general text. */
export function describeOffering(offeringId: number, description: string): Promise<AdminOffering> {
  return apiRequest<AdminOffering>(`${BASE}/offerings/${offeringId}/description`, {
    method: 'PUT',
    body: { description },
  })
}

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

export function createRate(offeringId: number, rate: NewRate): Promise<Rate> {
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

/** Active bookings on the future departures of the rule. Changes nothing. */
export function getScheduleBookings(
  scheduleId: number,
  signal?: AbortSignal,
): Promise<AffectedBooking[]> {
  return apiRequest<AffectedBooking[]>(`${BASE}/schedules/${scheduleId}/affected-bookings`, {
    signal,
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

// ---------------------------------------------------------------- booking rules

export function getBookingRules(signal?: AbortSignal): Promise<CompanyBookingRules> {
  return apiRequest<CompanyBookingRules>(`${BASE}/company/booking-rules`, { signal })
}

export function updateBookingRules(rules: CompanyBookingRules): Promise<CompanyBookingRules> {
  return apiRequest<CompanyBookingRules>(`${BASE}/company/booking-rules`, {
    method: 'PUT',
    body: rules,
  })
}

export function updateOfferingRules(
  offeringId: number,
  rules: OfferingBookingRules,
): Promise<OfferingBookingRules> {
  return apiRequest<OfferingBookingRules>(`${BASE}/offerings/${offeringId}/booking-rules`, {
    method: 'PUT',
    body: rules,
  })
}

// ---------------------------------------------------------------- brand

export function getCompanyProfile(signal?: AbortSignal): Promise<CompanyProfile> {
  return apiRequest<CompanyProfile>(`${BASE}/company/profile`, { signal })
}

export function updateCompanyProfile(profile: CompanyProfileValues): Promise<CompanyProfile> {
  return apiRequest<CompanyProfile>(`${BASE}/company/profile`, { method: 'PUT', body: profile })
}

export function uploadLogo(file: File): Promise<CompanyProfile> {
  const form = new FormData()
  form.append('logo', file)
  return apiRequest<CompanyProfile>(`${BASE}/company/logo`, { method: 'PUT', body: form })
}

export function removeLogo(): Promise<CompanyProfile> {
  return apiRequest<CompanyProfile>(`${BASE}/company/logo`, { method: 'DELETE' })
}

// ---------------------------------------------------------------- texts of the website

export function getCompanyHome(signal?: AbortSignal): Promise<CompanyHome> {
  return apiRequest<CompanyHome>(`${BASE}/company/home`, { signal })
}

/** Replaces both; an empty one goes back to the general text. */
export function updateCompanyHome(texts: {
  readonly tagline: string
  readonly terms: string
}): Promise<CompanyHome> {
  return apiRequest<CompanyHome>(`${BASE}/company/home`, { method: 'PUT', body: texts })
}

// ---------------------------------------------------------------- contact

export function getCompanyContact(signal?: AbortSignal): Promise<CompanyContact> {
  return apiRequest<CompanyContact>(`${BASE}/company/contact`, { signal })
}

/** Replaces both; an empty one stops being shown. */
export function updateCompanyContact(contact: {
  readonly whatsapp: string
  readonly email: string
}): Promise<CompanyContact> {
  return apiRequest<CompanyContact>(`${BASE}/company/contact`, { method: 'PUT', body: contact })
}
