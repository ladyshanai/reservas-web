import type { ReactElement } from 'react'
import { Navigate, type RouteObject } from 'react-router'
// Only the paths: the panel itself is loaded apart (see adminPage), so customers never download it.
import {
  ADMIN_DOOR_TO_DOOR_PATH,
  ADMIN_EXCLUSIVE_TRIPS_PATH,
  ADMIN_PARCELS_PATH,
  ADMIN_PATH,
} from '../features/admin/paths'
import {
  BLOCKED_PERIODS_PATH,
  BOOKING_RULES_PATH,
  COMPANY_PATH,
  CONTACT_PATH,
  PAYMENTS_PATH,
  RATES_PATH,
  ROUTES_PATH,
  SCHEDULES_PATH,
  SERVICES_PATH,
  SETTINGS_PATH,
  TEAM_PATH,
} from '../features/admin/settings/paths'
import {
  ACCESS_LINK_PATH,
  ChoosePasswordPage,
  LOGIN_PATH,
  LoginPage,
  RedirectIfAuthenticated,
  RequireAuth,
} from '../features/auth'
import { NEW_BOOKING_PATH, NewBookingPage } from '../features/bookings'
import { NEW_EXCLUSIVE_TRIP_PATH, NewExclusiveTripPage } from '../features/exclusiveTrips'
import {
  BOOKING_CONFIRMED_PATH,
  BookingConfirmationPage,
  MY_BOOKING_PATH,
  MyBookingPage,
  PaymentOutcome,
} from '../features/myBooking'
import { NEW_PARCEL_PATH, NewParcelPage } from '../features/parcels'
import { PAYMENT_RESULT_PATH, PaymentResultPage } from '../features/payments'
import { BookableService, SERVICES } from '../features/services'
import { LandingPage } from '../features/customer/LandingPage'
import { ErrorPage } from './ErrorPage'
import { AuthLayout } from './layouts/AuthLayout'
import { PublicLayout } from './layouts/PublicLayout'
import { AppLoading } from './AppLoading'
import type { PageHandle } from './hooks/usePageTitle'
import { RootLayout } from './RootLayout'

type AdminModule = typeof import('../features/admin')

/** A page of the panel, from a file that is downloaded the first time someone enters it. */
function adminPage(render: (admin: AdminModule) => ReactElement): RouteObject['lazy'] {
  return async () => ({ element: render(await import('../features/admin')) })
}

/** Name of the page for the browser tab. */
function titled(title: string): { handle: PageHandle } {
  return { handle: { title } }
}

export const routes: RouteObject[] = [
  {
    element: <RootLayout />,
    HydrateFallback: AppLoading,
    // Last resort: a layout broke. Below, each area catches its pages and keeps its navigation.
    errorElement: (
      <main className="flex min-h-dvh items-center px-4">
        <ErrorPage homePath="/" />
      </main>
    ),
    children: [
      // Public layer: anyone books and looks up a booking, without an account.
      {
        element: <PublicLayout />,
        children: [
          {
            errorElement: <ErrorPage homePath="/" />,
            children: [
              { path: '/', element: <LandingPage /> },
              {
                path: NEW_BOOKING_PATH,
                ...titled('Reservar viaje'),
                element: (
                  <BookableService code="DOOR_TO_DOOR">
                    <NewBookingPage />
                  </BookableService>
                ),
              },
              {
                path: NEW_PARCEL_PATH,
                ...titled('Enviar o retirar un paquete'),
                element: (
                  <BookableService code="PARCEL">
                    <NewParcelPage />
                  </BookableService>
                ),
              },
              {
                path: NEW_EXCLUSIVE_TRIP_PATH,
                ...titled('Viaje exclusivo'),
                element: (
                  <BookableService code="EXCLUSIVE">
                    <NewExclusiveTripPage />
                  </BookableService>
                ),
              },
              {
                path: BOOKING_CONFIRMED_PATH,
                ...titled('Tu reserva'),
                element: <BookingConfirmationPage />,
              },
              {
                path: PAYMENT_RESULT_PATH,
                ...titled('Resultado del pago'),
                element: (
                  <PaymentResultPage
                    renderOutcome={(code, checkAgain) => (
                      <PaymentOutcome code={code} onCheckAgain={checkAgain} />
                    )}
                  />
                ),
              },
              { path: MY_BOOKING_PATH, ...titled('Mis reservas'), element: <MyBookingPage /> },
            ],
          },
        ],
      },
      // Admin layer: only the company's staff, with its login.
      {
        element: <AuthLayout />,
        children: [
          {
            path: LOGIN_PATH,
            ...titled('Ingresar'),
            element: (
              <RedirectIfAuthenticated>
                <LoginPage />
              </RedirectIfAuthenticated>
            ),
          },
          {
            path: ACCESS_LINK_PATH,
            ...titled('Elegir contraseña'),
            element: <ChoosePasswordPage />,
          },
        ],
      },
      {
        lazy: adminPage(({ AdminShell }) => (
          <RequireAuth>
            <AdminShell />
          </RequireAuth>
        )),
        children: [
          {
            errorElement: <ErrorPage homePath={ADMIN_PATH} />,
            children: [
              {
                path: ADMIN_PATH,
                ...titled('Panel'),
                lazy: adminPage(({ DashboardPage }) => <DashboardPage />),
              },
              {
                path: ADMIN_DOOR_TO_DOOR_PATH,
                ...titled(SERVICES.DOOR_TO_DOOR.panelLabel),
                lazy: adminPage(({ ServiceSection, DoorToDoorPage }) => (
                  <ServiceSection code="DOOR_TO_DOOR">
                    <DoorToDoorPage />
                  </ServiceSection>
                )),
              },
              {
                path: ADMIN_PARCELS_PATH,
                ...titled(SERVICES.PARCEL.panelLabel),
                lazy: adminPage(({ ServiceSection, AdminParcelsPage }) => (
                  <ServiceSection code="PARCEL">
                    <AdminParcelsPage />
                  </ServiceSection>
                )),
              },
              {
                path: ADMIN_EXCLUSIVE_TRIPS_PATH,
                ...titled(SERVICES.EXCLUSIVE.panelLabel),
                lazy: adminPage(({ ServiceSection, AdminExclusiveTripsPage }) => (
                  <ServiceSection code="EXCLUSIVE">
                    <AdminExclusiveTripsPage />
                  </ServiceSection>
                )),
              },
              {
                path: SETTINGS_PATH,
                ...titled('Configuración'),
                lazy: adminPage(({ SettingsLayout }) => (
                  <RequireAuth role="ADMIN">
                    <SettingsLayout />
                  </RequireAuth>
                )),
                children: [
                  { index: true, element: <Navigate to={SERVICES_PATH} replace /> },
                  { path: SERVICES_PATH, lazy: adminPage(({ ServicesTab }) => <ServicesTab />) },
                  { path: ROUTES_PATH, lazy: adminPage(({ RoutesTab }) => <RoutesTab />) },
                  {
                    path: BLOCKED_PERIODS_PATH,
                    lazy: adminPage(({ BlockedPeriodsTab }) => <BlockedPeriodsTab />),
                  },
                  { path: RATES_PATH, lazy: adminPage(({ RatesTab }) => <RatesTab />) },
                  {
                    path: BOOKING_RULES_PATH,
                    lazy: adminPage(({ BookingRulesTab }) => <BookingRulesTab />),
                  },
                  { path: PAYMENTS_PATH, lazy: adminPage(({ PaymentsTab }) => <PaymentsTab />) },
                  { path: COMPANY_PATH, lazy: adminPage(({ CompanyTab }) => <CompanyTab />) },
                  { path: TEAM_PATH, lazy: adminPage(({ TeamTab }) => <TeamTab />) },
                  { path: CONTACT_PATH, element: <Navigate to={COMPANY_PATH} replace /> },
                  { path: SCHEDULES_PATH, lazy: adminPage(({ SchedulesTab }) => <SchedulesTab />) },
                ],
              },
            ],
          },
        ],
      },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
]
