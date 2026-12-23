import {
  ApiError,
  NETWORK_ERROR_STATUS,
  UNAVAILABLE_STATUSES,
  type ProblemDetail,
} from './ApiError'
import { API_BASE_PATH } from './config'
import { CSRF_HEADER_NAME, getCsrfToken } from './csrf'

type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'

export interface RequestOptions {
  readonly method?: HttpMethod
  /** Plain objects are sent as JSON; FormData is sent as multipart (photo uploads). */
  readonly body?: unknown
  readonly signal?: AbortSignal
  /** UUID of the request: sent again with the same one, the backend does not repeat its effect. */
  readonly idempotencyKey?: string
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

  let response: Response
  try {
    if (!SAFE_METHODS.has(method)) {
      const csrfToken = await getCsrfToken()
      if (csrfToken) {
        headers.set(CSRF_HEADER_NAME, csrfToken)
      }
    }
    response = await fetch(`${API_BASE_PATH}${path}`, {
      method,
      headers,
      body,
      signal: options.signal,
      credentials: 'same-origin',
    })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw error
    }
    throw new ApiError(NETWORK_ERROR_STATUS, {}, NETWORK_ERROR_MESSAGE)
  }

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
