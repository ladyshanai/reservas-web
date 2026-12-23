import { useQueryClient, type QueryKey } from '@tanstack/react-query'
import { ApiError } from '../api'
import { useSingleMutation } from '../hooks/useSingleMutation'
import { useBookingRequest, type SendBooking } from './useBookingRequest'

/**
 * Creates a booking once, whatever happens to the connection, and refreshes the availability after it:
 * seats and days change on success and on failure (someone else may have taken them).
 */
export function useCreateBooking<TBody, TResult>(
  send: SendBooking<TBody, TResult>,
  availabilityKey: QueryKey,
) {
  const queryClient = useQueryClient()
  const sendOnce = useBookingRequest(send)
  return useSingleMutation({
    mutationFn: sendOnce,
    onSettled: (_created, error) => {
      // Nobody knows if it was booked: refreshing would show the customer's own seat or day as taken
      // and close the form, right when they need to send it again.
      if (error instanceof ApiError && error.isOutcomeUnknown) return
      // Not returned on purpose: waiting for it could close the form (the seat or day is taken now)
      // before the customer gets to see their code.
      void queryClient.invalidateQueries({ queryKey: availabilityKey })
    },
  })
}
