import { http, HttpResponse } from 'msw'

export const API = '/api/v1'

export const admin = { id: 2, name: 'Carlos', role: 'ADMIN' } as const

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

export function loggedInAs(user: typeof admin) {
  return http.get(`${API}/users/me`, () => HttpResponse.json(user))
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
    lateParcelPickups: 0,
    lateParcelDeliveries: 0,
    unfinishedTrips: 0,
    tripsToReview: 0,
    offeringsWithoutRate: [],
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
  http.get(`${API}/public/companies/test-company/offerings`, () => HttpResponse.json([])),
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
  offerings: [
    {
      code: 'PARCEL',
      name: 'Paquetería',
      pricingMode: 'QUOTED',
      travelsWith: 'Puerta a puerta',
      price: { amount: 3000, currency: 'ARS' },
      schedules: [],
    },
    {
      code: 'DOOR_TO_DOOR',
      name: 'Puerta a puerta',
      pricingMode: 'FIXED',
      travelsWith: null,
      price: { amount: 15000, currency: 'ARS' },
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
      pricingMode: 'FIXED',
      travelsWith: null,
      price: { amount: 90000, currency: 'ARS' },
      schedules: [
        { dayOfWeek: 2, departureTime: null, route: null },
        { dayOfWeek: 7, departureTime: null, route: null },
      ],
    },
  ],
} as const

export const publicCompany = http.get(`${API}/public/companies/test-company`, () =>
  HttpResponse.json(company),
)
