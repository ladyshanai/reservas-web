import { useQueryClient } from '@tanstack/react-query'
import { ApiError } from '../../../shared/api'
import type { PaymentMethod } from '../../../shared/booking/paymentMethods'
import { refreshCompany, useCompany } from '../../company'

const NONE: readonly PaymentMethod[] = []

/** Empty while it is not known: then the API decides. */
export function usePaymentMethods(): readonly PaymentMethod[] {
  return useCompany().data?.paymentMethods ?? NONE
}

/** The company may have changed its methods with the form open: asks for them again so it shows the new ones. */
export function useRefreshPaymentMethods(): (error: unknown) => void {
  const queryClient = useQueryClient()
  return (error) => {
    if (error instanceof ApiError && error.fieldErrors.paymentMethod) {
      void refreshCompany(queryClient)
    }
  }
}
