import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { expect, it, vi } from 'vitest'
import { useSingleMutation } from './useSingleMutation'

function wrapper({ children }: { readonly children: ReactNode }) {
  return <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>
}

it('sends once when called twice before rendering, and again once it finished, even failing', async () => {
  const send = vi.fn((fails: boolean) =>
    fails ? Promise.reject(new Error('no')) : Promise.resolve(),
  )
  const { result } = renderHook(() => useSingleMutation({ mutationFn: send }), { wrapper })

  act(() => {
    result.current.mutate(true)
    result.current.mutate(true)
  })
  await waitFor(() => expect(result.current.isError).toBe(true))
  expect(send).toHaveBeenCalledTimes(1)

  act(() => result.current.mutate(false))
  await waitFor(() => expect(result.current.isSuccess).toBe(true))
  expect(send).toHaveBeenCalledTimes(2)
})
