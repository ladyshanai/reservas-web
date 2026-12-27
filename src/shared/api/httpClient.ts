import {
  ApiError,
  NETWORK_ERROR_STATUS,
  UNAVAILABLE_STATUSES,
  type ProblemDetail,
} from './ApiError'
import { API_BASE_PATH } from './config'
import { CSRF_HEADER_NAME, getCsrfToken, readCsrfToken } from './csrf'
import { noteServerTime } from './serverClock'

type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'

export interface RequestOptions {
  readonly method?: HttpMethod
  /** Plain objects are sent as JSON; FormData is sent as multipart (photo uploads). */
  readonly body?: unknown
  readonly signal?: AbortSignal
  /** How to use the browser's cache; by default, as the backend says. */
  readonly cache?: RequestCache
  /** UUID of the request: sent again with the same one, the backend does not repeat its effect. */
  readonly idempotencyKey?: string
  /** Random secret that proves a repeated request is from who sent the first one. Only in memory, never logged. */
  readonly retrySecret?: string
}

const SAFE_METHODS: ReadonlySet<HttpMethod> = new Set(['GET'])

const NETWORK_ERROR_MESSAGE = 'No se pudo conectar con el servidor. Revisá tu conexión.'
const UNAVAILABLE_MESSAGE = 'No se pudo conectar con el servidor. Intentá de nuevo en unos minutos.'

const UNEXPECTED_ERROR_MESSAGE = 'Ocurrió un error. Intentá de nuevo más tarde.'

/**
 * Single entry point to the backend API.
 * Sends the session cookie, adds the CSRF header to state-changing requests and turns any
 * error into an ApiError with a Spanish message.
 *
 * @param path path relative to /api/v1, starting with "/" (for example "/users/me")
 */
export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const method = options.method ?? 'GET'
  const headers = new Headers({ Accept: 'application/json, application/problem+json' })
  const body = encodeBody(options.body, headers)
  if (options.idempotencyKey) {
    headers.set('Idempotency-Key', options.idempotencyKey)
  }
  if (options.retrySecret) {
    headers.set('Booking-Retry-Secret', options.retrySecret)
  }

  const send = async (canRetry: boolean): Promise<Response> => {
    const csrfToken = SAFE_METHODS.has(method) ? null : await getCsrfToken()
    if (csrfToken) {
      headers.set(CSRF_HEADER_NAME, csrfToken)
    }
    const response = await fetch(`${API_BASE_PATH}${path}`, {
      method,
      headers,
      body,
      signal: options.signal,
      cache: options.cache,
      credentials: 'same-origin',
    })
    // On a first visit every answer brings its own CSRF cookie: one that arrived meanwhile makes the backend refuse
    // this request before doing anything, so it is safe to send it again with the new token.
    const isStaleToken =
      response.status === 403 && csrfToken !== null && readCsrfToken() !== csrfToken
    return isStaleToken && canRetry ? send(false) : response
  }

  let response: Response
  try {
    response = await send(true)
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw error
    }
    throw new ApiError(NETWORK_ERROR_STATUS, {}, NETWORK_ERROR_MESSAGE)
  }

  noteServerTime(response.headers)

  if (!response.ok) {
    const fallback = UNAVAILABLE_STATUSES.has(response.status)
      ? UNAVAILABLE_MESSAGE
      : UNEXPECTED_ERROR_MESSAGE
    throw new ApiError(response.status, await readProblem(response), fallback)
  }
  return readBody<T>(response)
}

function encodeBody(body: unknown, headers: Headers): BodyInit | undefined {
  if (body === undefined) {
    return undefined
  }
  if (body instanceof FormData) {
    // The browser sets the multipart Content-Type with its boundary.
    return body
  }
  headers.set('Content-Type', 'application/json')
  return JSON.stringify(body)
}

async function readBody<T>(response: Response): Promise<T> {
  const text = await response.text()
  // 204 No Content and empty 201 responses have no body.
  return (text ? JSON.parse(text) : undefined) as T
}

async function readProblem(response: Response): Promise<ProblemDetail> {
  const contentType = response.headers.get('Content-Type') ?? ''
  if (!contentType.includes('json')) {
    return {}
  }
  try {
    const parsed: unknown = await response.json()
    return typeof parsed === 'object' && parsed !== null ? (parsed as ProblemDetail) : {}
  } catch {
    return {}
  }
}
