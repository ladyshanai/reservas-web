import { renderHook } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { ApiError } from '../api'
import { useBookingRequest, type RequestIdentity } from './useBookingRequest'

const lostAnswer = () => new ApiError(0, {}, 'Sin conexión')
const send = vi.fn<(body: { seats: number }, identity?: RequestIdentity) => Promise<string>>()

/** Sends and lets the waits between retries go by. */
async function book(request: ReturnType<typeof renderRequest>, seats = 1) {
  const answer = request({ seats })
  const settled = answer.then(
    (code) => code,
    (error: unknown) => error,
  )
  await vi.runAllTimersAsync()
  return settled
}

function renderRequest() {
  const { result } = renderHook(() => useBookingRequest(send))
  return result.current
}

const sentIds = () => send.mock.calls.map(([, identity]) => identity?.idempotencyKey)
const sentSecrets = () => send.mock.calls.map(([, identity]) => identity?.retrySecret)

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
  send.mockReset()
})

it('sends again by itself, with the same identifier and secret, when the answer is lost', async () => {
  send.mockRejectedValueOnce(lostAnswer()).mockResolvedValueOnce('ABC')

  expect(await book(renderRequest())).toBe('ABC')

  const [first, second] = sentIds()
  expect(first).toMatch(/^[0-9a-f-]{36}$/)
  expect(second).toBe(first)
  const [secret, sameSecret] = sentSecrets()
  expect(secret).toMatch(/^[0-9a-f]{64}$/)
  expect(sameSecret).toBe(secret)
})

it('gives up after two retries, and the customer can send the same request again', async () => {
  const request = renderRequest()
  send.mockRejectedValue(lostAnswer())
  expect(await book(request)).toBeInstanceOf(ApiError)
  expect(send).toHaveBeenCalledTimes(3)

  send.mockResolvedValue('ABC')
  expect(await book(request)).toBe('ABC')
  expect(new Set(sentIds()).size).toBe(1)
})

it('other data is another request', async () => {
  const request = renderRequest()
  send.mockRejectedValue(lostAnswer())
  await book(request, 1)
  send.mockResolvedValue('ABC')
  await book(request, 2)

  expect(new Set(sentIds()).size).toBe(2)
})

it('after a success, the same data is a new booking', async () => {
  const request = renderRequest()
  send.mockResolvedValue('ABC')
  await book(request)
  await book(request)

  expect(new Set(sentIds()).size).toBe(2)
  expect(new Set(sentSecrets()).size).toBe(2)
})

it('does not retry what the backend rejected', async () => {
  send.mockRejectedValue(new ApiError(422, { detail: 'No hay lugares' }, ''))

  await book(renderRequest())

  expect(send).toHaveBeenCalledOnce()
})
