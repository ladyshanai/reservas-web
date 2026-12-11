import { Navigate, type RouteObject } from 'react-router'
import {
  ADMIN_EXCLUSIVE_TRIPS_PATH,
  ADMIN_PARCELS_PATH,
  ADMIN_PATH,
  AdminExclusiveTripsPage,
  AdminLayout,
  AdminParcelsPage,
  AgendaPage,
  BLOCKED_PERIODS_PATH,
  BlockedPeriodsTab,
  RATES_PATH,
  RatesTab,
  SCHEDULES_PATH,
  SETTINGS_PATH,
  SchedulesTab,
  SettingsLayout,
} from '../features/admin'
import {
  LOGIN_PATH,
  LoginPage,
  REGISTER_PATH,
  RedirectIfAuthenticated,
  RegisterPage,
  RequireAuth,
} from '../features/auth'
import {
  MY_BOOKINGS_PATH,
  MyBookingsPage,
  NEW_BOOKING_PATH,
  NewBookingPage,
} from '../features/bookings'
import { NEW_EXCLUSIVE_TRIP_PATH, NewExclusiveTripPage } from '../features/exclusiveTrips'
import { NEW_PARCEL_PATH, NewParcelPage } from '../features/parcels'
import { HomeByRole } from './HomeByRole'
import { RootLayout } from './RootLayout'

export const routes: RouteObject[] = [
  {
    element: <RootLayout />,
    children: [
      {
        path: LOGIN_PATH,
        element: (
          <RedirectIfAuthenticated>
            <LoginPage />
          </RedirectIfAuthenticated>
        ),
      },
      {
        path: REGISTER_PATH,
        element: (
          <RedirectIfAuthenticated>
            <RegisterPage />
          </RedirectIfAuthenticated>
        ),
      },
      { path: '/', element: <HomeByRole /> },
      {
        path: NEW_BOOKING_PATH,
        element: (
          <RequireAuth>
            <NewBookingPage />
          </RequireAuth>
        ),
      },
      {
        path: NEW_PARCEL_PATH,
        element: (
          <RequireAuth>
            <NewParcelPage />
          </RequireAuth>
        ),
      },
      {
        path: NEW_EXCLUSIVE_TRIP_PATH,
        element: (
          <RequireAuth>
            <NewExclusiveTripPage />
          </RequireAuth>
        ),
      },
      {
        path: MY_BOOKINGS_PATH,
        element: (
          <RequireAuth>
            <MyBookingsPage />
          </RequireAuth>
        ),
      },
      {
        element: (
          <RequireAuth role="ADMIN">
            <AdminLayout />
          </RequireAuth>
        ),
        children: [
          { path: ADMIN_PATH, element: <AgendaPage /> },
          { path: ADMIN_PARCELS_PATH, element: <AdminParcelsPage /> },
          { path: ADMIN_EXCLUSIVE_TRIPS_PATH, element: <AdminExclusiveTripsPage /> },
          {
            path: SETTINGS_PATH,
            element: <SettingsLayout />,
            children: [
              { index: true, element: <Navigate to={BLOCKED_PERIODS_PATH} replace /> },
              { path: BLOCKED_PERIODS_PATH, element: <BlockedPeriodsTab /> },
              { path: RATES_PATH, element: <RatesTab /> },
              { path: SCHEDULES_PATH, element: <SchedulesTab /> },
            ],
          },
        ],
      },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
]
