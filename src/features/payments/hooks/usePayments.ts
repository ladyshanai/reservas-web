import { useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router'
import { MY_BOOKING_KEY } from '../../../shared/booking/myBookingKey'
import { leaveSite } from '../../../shared/routing/leaveSite'
import { useSingleMutation } from '../../../shared/hooks/useSingleMutation'
import { confirmPayment, startCheckout } from '../api/paymentsApi'
import { checkoutTarget } from '../checkoutTarget'

const UNEXPECTED_CHECKOUT = 'No pudimos abrir la página de pago. Probá de nuevo en unos minutos.'

/** Starts the payment and takes the customer to the payment page. */
export function useStartCheckout(code: string) {
  const navigate = useNavigate()
  return useSingleMutation({
    mutationFn: async (email?: string) => {
      const target = checkoutTarget((await startCheckout(code, email)).checkoutUrl)
      if (target === null) {
        throw new Error(UNEXPECTED_CHECKOUT)
      }
      if (target.kind === 'MERCADO_PAGO') {
        await leaveSite(target.url)
        return null
      }
      return target.path
    },
    onSuccess: (path) => (path === null ? undefined : navigate(path)),
  })
}

/** Asks the backend to check the payment; its answer changes what "Mis reservas" shows. */
export function useConfirmPayment() {
  const queryClient = useQueryClient()
  return useSingleMutation({
    mutationFn: (code: string) => confirmPayment(code),
    // Also when there was no payment: checking it may have changed the booking.
    onSettled: () => queryClient.invalidateQueries({ queryKey: MY_BOOKING_KEY }),
  })
}
