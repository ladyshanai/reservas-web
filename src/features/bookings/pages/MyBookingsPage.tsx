import { Link, useLocation } from 'react-router'
import { readNotice } from '../../../shared/routing/notice'
import { Alert } from '../../../shared/ui'
import { MyExclusiveTripsSection, useMyExclusiveTrips } from '../../exclusiveTrips'
import { MyParcelsSection, useMyParcels } from '../../parcels'
import { BookingCard } from '../components/BookingCard'
import { useMyBookings } from '../hooks/useBookingQueries'
import { NEW_BOOKING_PATH } from '../paths'

/** Everything the customer booked: parcels, exclusive trips (both quoted) and regular trips. */
export function MyBookingsPage() {
  const location = useLocation()
  const bookings = useMyBookings()
  const parcels = useMyParcels()
  const exclusiveTrips = useMyExclusiveTrips()
  const notice = readNotice(location.state)

  // Parcels and exclusive trips have their own richer cards; the generic list shows the rest.
  const ownCardBookingIds = new Set([
    ...(parcels.data ?? []).map((parcel) => parcel.bookingId),
    ...(exclusiveTrips.data ?? []).map((trip) => trip.bookingId),
  ])
  const trips = bookings.data?.filter((booking) => !ownCardBookingIds.has(booking.id))
  const isLoading = bookings.isPending || parcels.isPending || exclusiveTrips.isPending
  const isEmpty =
    !isLoading &&
    trips?.length === 0 &&
    parcels.data?.length === 0 &&
    exclusiveTrips.data?.length === 0

  return (
    <div className="flex flex-col gap-4">
      <Link to="/" className="text-brand underline">
        Volver
      </Link>
      <h1 className="text-xl font-bold">Mis reservas</h1>

      {notice && <Alert tone="success">{notice}</Alert>}
      {isLoading && <p className="text-slate-600">Cargando reservas…</p>}
      {bookings.isError && <Alert tone="error">{bookings.error.message}</Alert>}
      {isEmpty && (
        <p className="text-slate-600">
          Todavía no tenés reservas.{' '}
          <Link to={NEW_BOOKING_PATH} className="font-semibold text-brand underline">
            Reservá un viaje
          </Link>
        </p>
      )}

      {!isLoading && (
        <>
          <MyParcelsSection />
          <MyExclusiveTripsSection />
          {trips && trips.length > 0 && (
            <section aria-labelledby="my-trips-title" className="flex flex-col gap-3">
              <h2 id="my-trips-title" className="text-lg font-bold">
                Viajes
              </h2>
              {trips.map((booking) => (
                <BookingCard key={booking.id} booking={booking} />
              ))}
            </section>
          )}
        </>
      )}
    </div>
  )
}
