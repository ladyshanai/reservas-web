import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  PAYMENT_METHOD_LABELS,
  type PaymentMethod,
} from '../../../../shared/booking/paymentMethods'
import { refreshCompany } from '../../../company'
import { adminKeys } from '../../hooks/useAdmin'
import { getPaymentMethods, updatePaymentMethod } from '../api/paymentMethodsApi'
import type { PaymentMethodValues } from '../types'
import { useSettingsMutation } from './useSettings'

export function usePaymentMethodSettings() {
  return useQuery({
    queryKey: [...adminKeys.all, 'payment-methods'],
    queryFn: ({ signal }) => getPaymentMethods(signal),
  })
}

export function useUpdatePaymentMethod(method: PaymentMethod) {
  const queryClient = useQueryClient()
  return useSettingsMutation(
    (values: PaymentMethodValues) =>
      updatePaymentMethod(method, values).then((saved) => {
        void refreshCompany(queryClient)
        return saved
      }),
    ({ enabled }) => ({
      title: `${PAYMENT_METHOD_LABELS[method]}: cambios guardados`,
      description: enabled
        ? 'Tus clientes lo ven en la web en un minuto.'
        : 'No se ofrece en la web para reservas nuevas.',
    }),
  )
}
