import { useMutation, type UseMutationOptions } from '@tanstack/react-query'
import { useRef } from 'react'

type SingleMutationOptions<TResult, TVariables> = Omit<
  UseMutationOptions<TResult, Error, TVariables>,
  'mutationFn'
> & { readonly mutationFn: (variables: TVariables) => Promise<TResult> }

/**
 * useMutation whose mutate does nothing while the request is running. The loading state only disables
 * a button on the next render, so a very fast double click would send the request twice.
 */
export function useSingleMutation<TResult, TVariables>({
  mutationFn,
  ...options
}: SingleMutationOptions<TResult, TVariables>) {
  const isRunning = useRef(false)
  const mutation = useMutation<TResult, Error, TVariables>({
    ...options,
    mutationFn: (variables) =>
      mutationFn(variables).finally(() => {
        isRunning.current = false
      }),
  })
  const mutate: typeof mutation.mutate = (...args) => {
    if (isRunning.current) return
    isRunning.current = true
    mutation.mutate(...args)
  }
  return { ...mutation, mutate }
}
