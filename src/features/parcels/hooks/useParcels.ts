import { useQuery } from '@tanstack/react-query'
import { useCreateBooking } from '../../../shared/booking/useCreateBooking'
import { createParcel, getParcelSlots } from '../api/parcelsApi'

export const parcelKeys = {
  all: ['parcels'] as const,
  slots: (date: string | null) => ['parcels', 'slots', date] as const,
  calendar: ['parcels', 'calendar'] as const,
}

/** Departures of a day; nothing until there is one. */
export function useParcelSlots(date: string | null) {
  return useQuery({
    queryKey: parcelKeys.slots(date),
    queryFn: ({ signal }) => getParcelSlots(date!, signal),
    enabled: date !== null,
  })
}

export function useCreateParcel() {
  return useCreateBooking(createParcel, parcelKeys.all)
}
