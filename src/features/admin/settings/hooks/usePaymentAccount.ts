import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { useSingleMutation } from '../../../../shared/hooks/useSingleMutation'
import { leaveSite } from '../../../../shared/routing/leaveSite'
import { refreshCompany } from '../../../company'
import { adminKeys } from '../../hooks/useAdmin'
import {
  disconnectAccount,
  finishConnection,
  getPaymentAccount,
  startConnection,
} from '../api/paymentAccountApi'
import { isConnectionPage } from '../connectionTarget'
import { useSettingsMutation } from './useSettings'

const UNEXPECTED_PAGE =
  'No pudimos abrir la página de Mercado Pago. Probá de nuevo en unos minutos.'

export function usePaymentAccount() {
  return useQuery({
    queryKey: [...adminKeys.all, 'payment-account'],
    queryFn: ({ signal }) => getPaymentAccount(signal),
  })
}

/** Takes the admin to Mercado Pago, which sends them back to this page. */
export function useStartConnection() {
  return useSingleMutation({
    mutationFn: async (currentPassword: string) => {
      const { url } = await startConnection(currentPassword)
      if (!isConnectionPage(url)) throw new Error(UNEXPECTED_PAGE)
      await leaveSite(url)
    },
  })
}

export function useDisconnectAccount() {
  const queryClient = useQueryClient()
  return useSettingsMutation(
    (currentPassword: string) =>
      disconnectAccount(currentPassword).then((account) => {
        void refreshCompany(queryClient)
        return account
      }),
    () => ({
      title: 'Mercado Pago desconectado',
      description: 'La web ya no ofrece pagar online.',
    }),
  )
}

/**
 * What Mercado Pago answered, if the admin comes back from there: "#autorizacion=…&estado=…" is sent to the backend
 * once, and "#conexion=cancelada" means that they did not accept. It is taken out of the address at once, so it
 * does not stay in sight nor in the history.
 */
export function useConnectionAnswer() {
  const { hash, pathname } = useLocation()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [wasCancelled] = useState(() => new URLSearchParams(hash.slice(1)).has('conexion'))
  const { mutate, isPending, error } = useSettingsMutation(
    (answer: Parameters<typeof finishConnection>[0]) =>
      finishConnection(answer).then((account) => {
        void refreshCompany(queryClient)
        return account
      }),
    () => ({
      title: 'Mercado Pago conectado',
      description: 'Los pagos online de tus clientes van a esa cuenta.',
    }),
  )

  useEffect(() => {
    if (hash === '') return
    const answer = new URLSearchParams(hash.slice(1))
    const code = answer.get('autorizacion')
    if (code) mutate({ code, state: answer.get('estado') ?? '' })
    void navigate(pathname, { replace: true })
    // It may run again before the address changes: "mutate" does nothing while the first one is running.
  }, [hash, pathname, navigate, mutate])
  return { isFinishing: isPending, error, wasCancelled }
}
