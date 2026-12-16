/**
 * Single entry point for every HTTP call of the app.
 *
 * Safety guards centralised here so no component has to think about them:
 *  - timeout (a hanging server must never freeze the UI)
 *  - cancellation (requests are aborted when the component unmounts)
 *  - retries with exponential backoff, ONLY for idempotent GET requests
 *    (retrying a POST could send the same message twice)
 *  - runtime validation of the response shape (never trust the network)
 *  - one typed error (ApiError) so the UI can show the right message
 */

export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3005'
).replace(/\/+$/, '')

export const DEFAULT_TIMEOUT_MS = 8000
export const DEFAULT_GET_RETRIES = 2
const BACKOFF_BASE_MS = 300

export type ApiErrorKind =
  | 'network' // server unreachable / offline
  | 'timeout' // no answer in time
  | 'http' // server answered with a non-2xx status
  | 'invalid-response' // answer is not what we expect
  | 'aborted' // cancelled by the caller (e.g. unmount) — not a real error

export class ApiError extends Error {
  readonly kind: ApiErrorKind
  readonly status: number | null

  constructor(kind: ApiErrorKind, message: string, status: number | null = null) {
    super(message)
    this.name = 'ApiError'
    this.kind = kind
    this.status = status
  }

  /** Errors worth retrying: the server may be fine a few ms later. */
  get isTransient(): boolean {
    return (
      this.kind === 'network' ||
      this.kind === 'timeout' ||
      (this.kind === 'http' && this.status !== null && this.status >= 500)
    )
  }
}

export type Validator<T> = (data: unknown) => data is T

export interface RequestOptions<T> {
  method?: 'GET' | 'POST' | 'DELETE'
  body?: unknown
  /** Caller signal, typically aborted when the component unmounts. */
  signal?: AbortSignal
  /** Runtime type guard for the response body. */
  validate: Validator<T>
  timeoutMs?: number
  /** Number of extra attempts. Forced to 0 for non-GET requests. */
  retries?: number
}

const sleep = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    if (signal?.aborted) {
      reject(new ApiError('aborted', 'Request aborted'))
      return
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort)
      resolve()
    }, ms)
    const onAbort = () => {
      clearTimeout(timer)
      reject(new ApiError('aborted', 'Request aborted'))
    }
    signal?.addEventListener('abort', onAbort, { once: true })
  })

/** Exponential backoff with jitter: ~300ms, ~600ms, ~1200ms... */
export const backoffDelay = (attempt: number) =>
  BACKOFF_BASE_MS * 2 ** attempt + Math.floor(Math.random() * 100)

async function attempt<T>(url: string, options: RequestOptions<T>): Promise<T> {
  const { method = 'GET', body, signal, validate, timeoutMs = DEFAULT_TIMEOUT_MS } = options

  // One controller per attempt, aborted either by the timeout or by the caller.
  const controller = new AbortController()
  let timedOut = false
  const timer = setTimeout(() => {
    timedOut = true
    controller.abort()
  }, timeoutMs)
  const onCallerAbort = () => controller.abort()
  signal?.addEventListener('abort', onCallerAbort, { once: true })

  try {
    let response: Response
    try {
      response = await fetch(url, {
        method,
        headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
        body: body !== undefined ? JSON.stringify(body) : undefined,
        signal: controller.signal,
      })
    } catch {
      if (timedOut) throw new ApiError('timeout', 'The server took too long to answer')
      if (signal?.aborted) throw new ApiError('aborted', 'Request aborted')
      throw new ApiError('network', 'Unable to reach the server')
    }

    if (!response.ok) {
      throw new ApiError('http', `Server answered ${response.status}`, response.status)
    }

    let data: unknown
    try {
      data = await response.json()
    } catch {
      throw new ApiError('invalid-response', 'Response is not valid JSON', response.status)
    }

    if (!validate(data)) {
      throw new ApiError('invalid-response', 'Unexpected response format', response.status)
    }
    return data
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', onCallerAbort)
  }
}

export async function request<T>(path: string, options: RequestOptions<T>): Promise<T> {
  const method = options.method ?? 'GET'
  const retries = method === 'GET' ? options.retries ?? DEFAULT_GET_RETRIES : 0
  const url = `${API_BASE_URL}${path}`

  for (let attemptIndex = 0; ; attemptIndex++) {
    try {
      return await attempt(url, options)
    } catch (error) {
      const apiError =
        error instanceof ApiError ? error : new ApiError('network', 'Unknown error')
      if (!apiError.isTransient || attemptIndex >= retries) throw apiError
      await sleep(backoffDelay(attemptIndex), options.signal)
    }
  }
}

/** Builds a path segment from an id, refusing anything that is not a positive integer. */
export const idSegment = (id: number): string => {
  if (!Number.isSafeInteger(id) || id <= 0) {
    throw new ApiError('invalid-response', `Invalid id: ${id}`)
  }
  return encodeURIComponent(String(id))
}
