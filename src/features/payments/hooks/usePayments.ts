import { useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router'
import { leaveSite } from '../../../shared/routing/leaveSite'
import { useSingleMutation } from '../../../shared/hooks/useSingleMutation'
import { accessState } from '../../../shared/booking/confirmation'
import type { BookingAccess } from '../../../shared/booking/types'
import { confirmPayment, startCheckout } from '../api/paymentsApi'
import { checkoutTarget } from '../checkoutTarget'

const UNEXPECTED_CHECKOUT = 'No pudimos abrir la página de pago. Probá de nuevo en unos minutos.'

/** Starts the payment and takes the customer to the payment page. */
export function useStartCheckout(access: BookingAccess) {
  const navigate = useNavigate()
  return useSingleMutation({
    mutationFn: async (email?: string) => {
      const target = checkoutTarget((await startCheckout(access, email)).checkoutUrl)
      if (target === null) {
        throw new Error(UNEXPECTED_CHECKOUT)
      }
      if (target.kind === 'MERCADO_PAGO') {
        await leaveSite(target.url)
        return null
      }
      return target.path
    },
    // The access travels in the history state, so the result page can open the booking (never stored).
    onSuccess: (path) =>
      path === null ? undefined : navigate(path, { state: accessState(access) }),
  })
}

/** Asks the backend to check the payment; a confirmed booking changes what "Mi reserva" shows. */
export function useConfirmPayment() {
  const queryClient = useQueryClient()
  return useSingleMutation({
    mutationFn: (code: string) => confirmPayment(code),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['my-booking'] }),
  })
}
