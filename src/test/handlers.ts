import { http, HttpResponse } from 'msw'

export const API = '/api/v1'

export const customer = { id: 1, name: 'Ana Pérez', role: 'CUSTOMER' } as const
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

export function loggedInAs(user: typeof customer | typeof admin) {
  return http.get(`${API}/users/me`, () => HttpResponse.json(user))
}

export const noParcels = http.get(`${API}/parcels`, () => HttpResponse.json([]))
export const noExclusiveTrips = http.get(`${API}/exclusive-trips`, () => HttpResponse.json([]))

/** Customer without quoted requests (the "Mis reservas" page always asks for them). */
export const noQuotedRequests = [noParcels, noExclusiveTrips]

/** Admin agenda with nothing on the requested day. */
export const emptyAgenda = http.get(`${API}/admin/agenda`, ({ request }) =>
  HttpResponse.json({
    date: new URL(request.url).searchParams.get('date'),
    slots: [],
    exclusiveTrips: [],
  }),
)

/** Brand and catalog of the test company (what visitors see on the home page). */
export const company = {
  slug: 'test-company',
  name: 'CS viajes y comisiones',
  logoUrl: null,
  primaryColor: '#0548B0',
  secondaryColor: '#FDE718',
  offerings: [
    {
      code: 'PARCEL',
      name: 'Paquetería',
      pricingMode: 'QUOTED',
      travelsWith: 'Puerta a puerta',
      price: null,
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
      pricingMode: 'QUOTED',
      travelsWith: null,
      price: null,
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
