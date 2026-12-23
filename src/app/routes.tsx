import { Navigate, type RouteObject } from 'react-router'
import {
  ADMIN_DOOR_TO_DOOR_PATH,
  ADMIN_EXCLUSIVE_TRIPS_PATH,
  ADMIN_PARCELS_PATH,
  ADMIN_PATH,
  AdminExclusiveTripsPage,
  AdminShell,
  AdminParcelsPage,
  DashboardPage,
  DoorToDoorPage,
  BLOCKED_PERIODS_PATH,
  BlockedPeriodsTab,
  RATES_PATH,
  ContactTab,
  CONTACT_PATH,
  RatesTab,
  SCHEDULES_PATH,
  SETTINGS_PATH,
  SchedulesTab,
  SettingsLayout,
} from '../features/admin'
import { LOGIN_PATH, LoginPage, RedirectIfAuthenticated, RequireAuth } from '../features/auth'
import { NEW_BOOKING_PATH, NewBookingPage } from '../features/bookings'
import { NEW_EXCLUSIVE_TRIP_PATH, NewExclusiveTripPage } from '../features/exclusiveTrips'
import {
  BOOKING_CONFIRMED_PATH,
  BookingConfirmationPage,
  MY_BOOKING_PATH,
  MyBookingPage,
} from '../features/myBooking'
import { NEW_PARCEL_PATH, NewParcelPage } from '../features/parcels'
import { PAYMENT_RESULT_PATH, PaymentResultPage } from '../features/payments'
import { LandingPage } from '../features/customer/LandingPage'
import { ErrorPage } from './ErrorPage'
import { AuthLayout } from './layouts/AuthLayout'
import { PublicLayout } from './layouts/PublicLayout'
import { RootLayout } from './RootLayout'

export const routes: RouteObject[] = [
  {
    element: <RootLayout />,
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
              { path: NEW_BOOKING_PATH, element: <NewBookingPage /> },
              { path: NEW_PARCEL_PATH, element: <NewParcelPage /> },
              { path: NEW_EXCLUSIVE_TRIP_PATH, element: <NewExclusiveTripPage /> },
              { path: BOOKING_CONFIRMED_PATH, element: <BookingConfirmationPage /> },
              { path: PAYMENT_RESULT_PATH, element: <PaymentResultPage /> },
              { path: MY_BOOKING_PATH, element: <MyBookingPage /> },
            ],
          },
        ],
      },
      // Admin layer: only the company, with its login.
      {
        element: <AuthLayout />,
        children: [
          {
            path: LOGIN_PATH,
            element: (
              <RedirectIfAuthenticated>
                <LoginPage />
              </RedirectIfAuthenticated>
            ),
          },
        ],
      },
      {
        element: (
          <RequireAuth role="ADMIN">
            <AdminShell />
          </RequireAuth>
        ),
        children: [
          {
            errorElement: <ErrorPage homePath={ADMIN_PATH} />,
            children: [
              { path: ADMIN_PATH, element: <DashboardPage /> },
              { path: ADMIN_DOOR_TO_DOOR_PATH, element: <DoorToDoorPage /> },
              { path: ADMIN_PARCELS_PATH, element: <AdminParcelsPage /> },
              { path: ADMIN_EXCLUSIVE_TRIPS_PATH, element: <AdminExclusiveTripsPage /> },
              {
                path: SETTINGS_PATH,
                element: <SettingsLayout />,
                children: [
                  { index: true, element: <Navigate to={BLOCKED_PERIODS_PATH} replace /> },
                  { path: BLOCKED_PERIODS_PATH, element: <BlockedPeriodsTab /> },
                  { path: RATES_PATH, element: <RatesTab /> },
                  { path: CONTACT_PATH, element: <ContactTab /> },
                  { path: SCHEDULES_PATH, element: <SchedulesTab /> },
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
