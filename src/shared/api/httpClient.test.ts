import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from './ApiError'
import { apiRequest } from './httpClient'

const fetchMock = vi.fn<typeof fetch>()

function jsonResponse(body: unknown, status = 200, contentType = 'application/json'): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': contentType } })
}

function setCsrfCookie(value: string) {
  document.cookie = `XSRF-TOKEN=${value}; path=/`
}

function clearCsrfCookie() {
  document.cookie = 'XSRF-TOKEN=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT'
}

function requestAt(index: number): { url: string; init: RequestInit } {
  const [url, init] = fetchMock.mock.calls[index]
  return { url: String(url), init: init ?? {} }
}

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  fetchMock.mockReset()
  vi.unstubAllGlobals()
  clearCsrfCookie()
})

describe('apiRequest', () => {
  it('sends GET requests with the session cookie and without CSRF header', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ id: 1 }))

    const result = await apiRequest<{ id: number }>('/users/me')

    expect(result).toEqual({ id: 1 })
    const { url, init } = requestAt(0)
    expect(url).toBe('/api/v1/users/me')
    expect(init.credentials).toBe('same-origin')
    expect(new Headers(init.headers).has('X-XSRF-TOKEN')).toBe(false)
  })

  it('adds the CSRF token from the cookie and sends the body as JSON', async () => {
    setCsrfCookie('token-123')
    fetchMock.mockResolvedValueOnce(jsonResponse({ id: 7 }, 201))

    await apiRequest('/bookings', { method: 'POST', body: { seats: 2 } })

    const { init } = requestAt(0)
    const headers = new Headers(init.headers)
    expect(init.method).toBe('POST')
    expect(headers.get('X-XSRF-TOKEN')).toBe('token-123')
    expect(headers.get('Content-Type')).toBe('application/json')
    expect(init.body).toBe('{"seats":2}')
  })

  it('asks for a CSRF token first when the cookie is missing', async () => {
    fetchMock
      .mockImplementationOnce(async () => {
        setCsrfCookie('fresh-token')
        return new Response(null, { status: 204 })
      })
      .mockResolvedValueOnce(new Response(null, { status: 204 }))

    const result = await apiRequest('/sessions/current', { method: 'DELETE' })

    expect(result).toBeUndefined()
    expect(requestAt(0).url).toBe('/api/v1/csrf-token')
    expect(new Headers(requestAt(1).init.headers).get('X-XSRF-TOKEN')).toBe('fresh-token')
  })

  it('sends it again, once, when another answer changed the CSRF cookie meanwhile', async () => {
    setCsrfCookie('old-token')
    const refuseWithNewCookie = async () => {
      setCsrfCookie(`token-${fetchMock.mock.calls.length}`)
      return jsonResponse({}, 403)
    }
    fetchMock
      .mockImplementationOnce(refuseWithNewCookie)
      .mockResolvedValueOnce(jsonResponse({ id: 7 }, 201))
      .mockImplementation(refuseWithNewCookie)

    await expect(apiRequest('/bookings', { method: 'POST' })).resolves.toEqual({ id: 7 })
    expect(new Headers(requestAt(1).init.headers).get('X-XSRF-TOKEN')).toBe('token-1')

    await expect(apiRequest('/bookings', { method: 'POST' })).rejects.toMatchObject({ status: 403 })
    expect(fetchMock).toHaveBeenCalledTimes(4)
  })

  it('does not repeat a request that was refused for another reason', async () => {
    setCsrfCookie('token-123')
    fetchMock.mockResolvedValueOnce(jsonResponse({}, 403))

    await expect(apiRequest('/bookings', { method: 'POST' })).rejects.toMatchObject({ status: 403 })
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('lets the browser set the multipart Content-Type for FormData', async () => {
    setCsrfCookie('token-123')
    fetchMock.mockResolvedValueOnce(jsonResponse({ id: 3 }, 201))
    const form = new FormData()
    form.append('photo', new Blob(['x'], { type: 'image/png' }), 'photo.png')

    await apiRequest('/parcels/1/photos', { method: 'POST', body: form })

    const { init } = requestAt(0)
    expect(init.body).toBe(form)
    expect(new Headers(init.headers).has('Content-Type')).toBe(false)
  })

  it('turns a ProblemDetail into an ApiError with the Spanish message and field errors', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse(
        {
          status: 400,
          title: 'Pedido inválido',
          detail: 'Hay datos inválidos en el pedido.',
          errors: { phone: 'El teléfono es obligatorio.' },
        },
        400,
        'application/problem+json',
      ),
    )

    const error = await apiRequest('/users').catch((caught: unknown) => caught)

    expect(error).toBeInstanceOf(ApiError)
    const apiError = error as ApiError
    expect(apiError.status).toBe(400)
    expect(apiError.title).toBe('Pedido inválido')
    expect(apiError.message).toBe('Hay datos inválidos en el pedido.')
    expect(apiError.fieldErrors).toEqual({ phone: 'El teléfono es obligatorio.' })
  })

  it('uses a generic Spanish message when the error has no JSON body', async () => {
    fetchMock.mockResolvedValueOnce(new Response('Internal error', { status: 500 }))

    const error = (await apiRequest('/offerings').catch((caught: unknown) => caught)) as ApiError

    expect(error.status).toBe(500)
    expect(error.message).toBe('Ocurrió un error. Intentá de nuevo más tarde.')
  })

  it.each([502, 503, 504])('explains that the server is unreachable on %i', async (status) => {
    fetchMock.mockResolvedValueOnce(new Response('Bad gateway', { status }))

    const error = (await apiRequest('/offerings').catch((caught: unknown) => caught)) as ApiError

    expect(error.status).toBe(status)
    expect(error.message).toBe(
      'No se pudo conectar con el servidor. Intentá de nuevo en unos minutos.',
    )
  })

  it('reports network failures as ApiError with status 0', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'))

    const error = (await apiRequest('/offerings').catch((caught: unknown) => caught)) as ApiError

    expect(error.isNetworkError).toBe(true)
    expect(error.message).toBe('No se pudo conectar con el servidor. Revisá tu conexión.')
  })
})
