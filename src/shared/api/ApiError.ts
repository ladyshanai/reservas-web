/** Field name -> Spanish message, as sent by the backend for validation errors. */
export type FieldErrors = Readonly<Record<string, string>>

/** Body of an API error (RFC 9457 ProblemDetail) plus the extra properties the backend adds. */
export interface ProblemDetail {
  readonly status?: number
  readonly title?: string
  readonly detail?: string
  readonly errors?: FieldErrors
  readonly [property: string]: unknown
}

/** Status used when the request never reached the server (offline, DNS, CORS...). */
export const NETWORK_ERROR_STATUS = 0

/** Gateway errors: a proxy answered because the backend is down or unreachable. */
export const UNAVAILABLE_STATUSES: ReadonlySet<number> = new Set([502, 503, 504])

/** Error thrown by the HTTP client. `message` is always a Spanish text ready to show to the user. */
export class ApiError extends Error {
  readonly status: number
  readonly title: string
  readonly fieldErrors: FieldErrors
  readonly problem: ProblemDetail

  constructor(status: number, problem: ProblemDetail, fallbackMessage: string) {
    super(problem.detail ?? fallbackMessage)
    this.name = 'ApiError'
    this.status = status
    this.title = problem.title ?? ''
    this.fieldErrors = isFieldErrors(problem.errors) ? problem.errors : {}
    this.problem = problem
  }

  get isUnauthorized(): boolean {
    return this.status === 401
  }

  /**
   * The answer never came: offline, or a proxy that could not reach the backend. The request may have
   * been processed or not, so what the screen shows is still the best guess.
   */
  get isOutcomeUnknown(): boolean {
    return this.isNetworkError || UNAVAILABLE_STATUSES.has(this.status)
  }

  get isNetworkError(): boolean {
    return this.status === NETWORK_ERROR_STATUS
  }
}

function isFieldErrors(value: unknown): value is FieldErrors {
  return (
    typeof value === 'object' &&
    value !== null &&
    Object.values(value).every((message) => typeof message === 'string')
  )
}
