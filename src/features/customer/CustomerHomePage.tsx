import { Link } from 'react-router'
import { LogoutButton, useCurrentUser } from '../auth'
import { MY_BOOKINGS_PATH, NEW_BOOKING_PATH } from '../bookings'
import { NEW_EXCLUSIVE_TRIP_PATH } from '../exclusiveTrips'
import { NEW_PARCEL_PATH } from '../parcels'
import { Card } from '../../shared/ui'

const LINK_CLASSES =
  'flex min-h-11 items-center justify-center rounded-lg px-4 py-2 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand'

export function CustomerHomePage() {
  const { data: user } = useCurrentUser()
  return (
    <Card className="flex flex-col gap-4">
      <h1 className="text-xl font-bold">Hola, {user?.name}</h1>
      <Link to={NEW_BOOKING_PATH} className={`${LINK_CLASSES} bg-brand text-white`}>
        Reservar viaje
      </Link>
      <Link
        to={NEW_PARCEL_PATH}
        className={`${LINK_CLASSES} border border-brand bg-white text-brand`}
      >
        Enviar o retirar un paquete
      </Link>
      <Link
        to={NEW_EXCLUSIVE_TRIP_PATH}
        className={`${LINK_CLASSES} border border-brand bg-white text-brand`}
      >
        Pedir un viaje exclusivo
      </Link>
      <Link
        to={MY_BOOKINGS_PATH}
        className={`${LINK_CLASSES} border border-brand bg-white text-brand`}
      >
        Mis reservas
      </Link>
      <LogoutButton />
    </Card>
  )
}
