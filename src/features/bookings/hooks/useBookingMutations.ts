import { useMutation, useQueryClient } from '@tanstack/react-query'
import { createDoorToDoorBooking } from '../api/bookingsApi'
import type { NewDoorToDoorBooking } from '../types'
import { catalogKeys } from '../../catalog'

/** Seats change on both success and failure (someone else may have taken them): always refresh. */
export function useCreateDoorToDoorBooking() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (booking: NewDoorToDoorBooking) => createDoorToDoorBooking(booking),
    onSettled: () => queryClient.invalidateQueries({ queryKey: catalogKeys.all }),
  })
}
