import { http, HttpResponse } from 'msw'
import type { AdminOffering } from '../features/admin/types'
import type { CurrentUser } from '../features/auth'

export const API = '/api/v1'

export const admin: CurrentUser = { id: 2, name: 'Carlos', role: 'ADMIN' }
export const operator: CurrentUser = { id: 3, name: 'Marta', role: 'OPERATOR' }

export function problem(status: number, detail: string, extra: Record<string, unknown> = {}) {
  return HttpResponse.json(
    { status, title: 'Error', detail, ...extra },
    { status, headers: { 'Content-Type': 'application/problem+json' } },
  )
}

export const csrfHandler = http.get(`${API}/csrf-token`, () => {
  document.cookie = 'XSRF-TOKEN=test-csrf; path=/'
  return new HttpResponse(null, { status: 204 })
})

export const anonymous = http.get(`${API}/users/me`, () =>
  problem(401, 'Iniciá sesión para continuar.'),
)

export function loggedInAs(user: CurrentUser) {
  return http.get(`${API}/users/me`, () => HttpResponse.json(user))
}

/** "Primeros pasos", all done unless told otherwise. */
export function setupSteps(changes: Partial<Record<string, boolean>> = {}) {
  return http.get(`${API}/admin/company/setup`, () =>
    HttpResponse.json({
      brand: true,
      contact: true,
      routes: true,
      services: true,
      schedules: true,
      rates: true,
      payments: true,
      ...changes,
    }),
  )
}

/** "Inicio" with nothing today and nothing pending. */
export const quietDashboard = {
  date: '2026-12-14',
  today: { departureCount: 0, confirmedPassengers: 0, departures: [], exclusiveTrips: [] },
  pending: {
    parcelsToQuote: 0,
    doorToDoorPayments: 0,
    firstDoorToDoorPaymentDate: null,
    exclusiveTripPayments: 0,
    doorToDoorRefunds: 0,
    firstDoorToDoorRefundDate: null,
    exclusiveTripRefunds: 0,
    doorToDoorCancelledPaid: 0,
    firstDoorToDoorCancelledPaidDate: null,
    exclusiveTripCancelledPaid: 0,
    lateParcelPickups: 0,
    lateParcelDeliveries: 0,
    unfinishedTrips: 0,
    tripsToReview: 0,
    paymentAccountToReconnect: false,
    offeringsWithoutRate: [],
    directPayments: [],
  },
}

export const emptyDashboard = http.get(`${API}/admin/dashboard`, () =>
  HttpResponse.json(quietDashboard),
)

/** "Puerta a puerta" with no bookings nor departures, whatever the day. */
export const emptyDoorToDoor = [
  http.get(`${API}/admin/door-to-door-bookings`, () => HttpResponse.json([])),
  http.get(`${API}/admin/door-to-door-bookings/days`, () => HttpResponse.json([])),
  http.get(`${API}/admin/agenda`, ({ request }) =>
    HttpResponse.json({
      date: new URL(request.url).searchParams.get('date'),
      slots: [],
      exclusiveTrips: [],
    }),
  ),
  http.get(`${API}/public/companies/test-company/offerings/1/calendar`, () =>
    HttpResponse.json([]),
  ),
]

/** Brand and catalog of the test company (what visitors see on the home page). */
export const company = {
  slug: 'test-company',
  name: 'CS viajes y comisiones',
  logoUrl: null,
  primaryColor: '#0548B0',
  secondaryColor: '#FDE718',
  whatsapp: null,
  email: null,
  tagline: null,
  terms: null,
  cancellationNoticeHours: 0,
  paymentMethods: ['ONLINE'],
  messageChannels: [] as string[],
  offerings: [
    {
      code: 'PARCEL',
      name: 'Paquetería',
      description: null,
      pricingMode: 'QUOTED',
      travelsWith: 'Puerta a puerta',
      windowDays: 60,
      maxSeats: 10,
      price: { amount: 3000, currency: 'ARS' },
      priceVaries: true,
      schedules: [],
    },
    {
      code: 'DOOR_TO_DOOR',
      name: 'Puerta a puerta',
      description: null,
      pricingMode: 'FIXED',
      travelsWith: null,
      windowDays: 60,
      maxSeats: 10,
      price: { amount: 15000, currency: 'ARS' },
      priceVaries: false,
      schedules: [
        { dayOfWeek: 1, departureTime: '03:00:00', route: 'Rojas a Capital' },
        { dayOfWeek: 1, departureTime: '16:00:00', route: 'Capital a Rojas' },
        { dayOfWeek: 3, departureTime: '03:00:00', route: 'Rojas a Capital' },
        { dayOfWeek: 3, departureTime: '16:00:00', route: 'Capital a Rojas' },
        { dayOfWeek: 5, departureTime: '03:00:00', route: 'Rojas a Capital' },
        { dayOfWeek: 5, departureTime: '16:00:00', route: 'Capital a Rojas' },
      ],
    },
    {
      code: 'EXCLUSIVE',
      name: 'Viaje exclusivo',
      description: null,
      pricingMode: 'FIXED',
      travelsWith: null,
      windowDays: 90,
      maxSeats: 10,
      price: { amount: 90000, currency: 'ARS' },
      priceVaries: false,
      schedules: [
        { dayOfWeek: 2, departureTime: null, route: null },
        { dayOfWeek: 7, departureTime: null, route: null },
      ],
    },
  ],
} as const

/** The services of the test company as its panel sees them, all enabled unless told otherwise. */
export function adminOfferings(changes: Partial<Record<string, Partial<AdminOffering>>> = {}) {
  const base = {
    status: 'ENABLED',
    description: null,
    baseOfferingId: null,
    shareableOfferingId: null,
    unfinishedBookings: 0,
    owedRefunds: 0,
    cancelledAndPaid: 0,
    bookingRules: { windowDays: 60, minNoticeHours: 0, maxSeats: 10 },
  } as const
  const offerings: AdminOffering[] = [
    {
      ...base,
      id: 2,
      code: 'PARCEL',
      name: 'Paquetería',
      pricingMode: 'QUOTED',
      baseOfferingId: 1,
      shareableOfferingId: 1,
      bookingRules: null,
    },
    { ...base, id: 1, code: 'DOOR_TO_DOOR', name: 'Puerta a puerta', pricingMode: 'FIXED' },
    { ...base, id: 3, code: 'EXCLUSIVE', name: 'Viaje exclusivo', pricingMode: 'FIXED' },
  ]
  return offerings.map((offering) => ({ ...offering, ...changes[offering.code] }))
}

export const companyServices = http.get(`${API}/admin/offerings`, () =>
  HttpResponse.json(adminOfferings()),
)

export const publicCompany = http.get(`${API}/public/companies/test-company`, () =>
  HttpResponse.json(company),
)

/** The same company once it has a provider that really sends messages. */
export function companyThatSendsBy(...messageChannels: string[]) {
  return http.get(`${API}/public/companies/test-company`, () =>
    HttpResponse.json({ ...company, messageChannels }),
  )
}
