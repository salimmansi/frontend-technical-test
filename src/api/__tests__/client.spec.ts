import { ApiError, API_BASE_URL, idSegment, request } from '../client'
import { arrayOf, isMessage } from '../validators'

const validMessage = { id: 1, conversationId: 1, authorId: 1, timestamp: 1625637849, body: 'Hello' }

const jsonResponse = (data: unknown, status = 200) =>
  ({ ok: status >= 200 && status < 300, status, json: async () => data }) as Response

/** fetch that never answers, but rejects like the real one when aborted */
const hangingFetch = (_url: RequestInfo | URL, init?: RequestInit) =>
  new Promise<Response>((_resolve, reject) => {
    init?.signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')))
  })

const fetchMock = jest.fn()

beforeEach(() => {
  jest.useFakeTimers()
  fetchMock.mockReset()
  global.fetch = fetchMock
})

afterEach(() => {
  jest.useRealTimers()
})

describe('request', () => {
  it('returns validated data on success', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse([validMessage]))

    await expect(request('/messages/1', { validate: arrayOf(isMessage) })).resolves.toEqual([
      validMessage,
    ])
    expect(fetchMock).toHaveBeenCalledWith(
      `${API_BASE_URL}/messages/1`,
      expect.objectContaining({ method: 'GET' }),
    )
  })

  it('sends a JSON body for POST requests', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ id: 3 }))

    await request('/messages/1', {
      method: 'POST',
      body: { body: 'hi' },
      validate: (d): d is unknown => true,
    })

    const [, init] = fetchMock.mock.calls[0]
    expect(init.body).toBe(JSON.stringify({ body: 'hi' }))
    expect(init.headers).toEqual({ 'Content-Type': 'application/json' })
  })

  it('rejects with invalid-response when the shape is unexpected', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse([{ id: 'not-a-number' }]))

    await expect(
      request('/messages/1', { validate: arrayOf(isMessage) }),
    ).rejects.toMatchObject({ kind: 'invalid-response' })
  })

  it('does not retry client errors (4xx)', async () => {
    fetchMock.mockResolvedValue(jsonResponse({}, 404))

    await expect(
      request('/messages/1', { validate: arrayOf(isMessage) }),
    ).rejects.toMatchObject({ kind: 'http', status: 404 })
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('retries GET requests on 5xx then succeeds', async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse({}, 503))
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockResolvedValueOnce(jsonResponse([validMessage]))

    const promise = request('/messages/1', { validate: arrayOf(isMessage) })
    await jest.runAllTimersAsync()

    await expect(promise).resolves.toEqual([validMessage])
    expect(fetchMock).toHaveBeenCalledTimes(3)
  })

  it('gives up after the allowed number of retries', async () => {
    fetchMock.mockResolvedValue(jsonResponse({}, 503))

    const promise = request('/messages/1', { validate: arrayOf(isMessage), retries: 2 })
    const assertion = expect(promise).rejects.toMatchObject({ kind: 'http', status: 503 })
    await jest.runAllTimersAsync()

    await assertion
    expect(fetchMock).toHaveBeenCalledTimes(3)
  })

  it('never retries POST requests (avoids duplicated messages)', async () => {
    fetchMock.mockResolvedValue(jsonResponse({}, 503))

    await expect(
      request('/messages/1', { method: 'POST', body: {}, validate: arrayOf(isMessage), retries: 5 }),
    ).rejects.toMatchObject({ status: 503 })
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('maps network failures to a network error', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'))

    const promise = request('/messages/1', { validate: arrayOf(isMessage), retries: 0 })
    await expect(promise).rejects.toMatchObject({ kind: 'network' })
  })

  it('times out when the server hangs', async () => {
    fetchMock.mockImplementation(hangingFetch)

    const promise = request('/messages/1', {
      validate: arrayOf(isMessage),
      timeoutMs: 1000,
      retries: 0,
    })
    const assertion = expect(promise).rejects.toMatchObject({ kind: 'timeout' })
    await jest.advanceTimersByTimeAsync(1000)

    await assertion
  })

  it('reports an aborted error when the caller cancels', async () => {
    fetchMock.mockImplementation(hangingFetch)
    const controller = new AbortController()

    const promise = request('/messages/1', { validate: arrayOf(isMessage), signal: controller.signal })
    controller.abort()

    await expect(promise).rejects.toMatchObject({ kind: 'aborted' })
  })
})

describe('ApiError.isTransient', () => {
  it.each([
    [new ApiError('network', ''), true],
    [new ApiError('timeout', ''), true],
    [new ApiError('http', '', 503), true],
    [new ApiError('http', '', 400), false],
    [new ApiError('invalid-response', ''), false],
    [new ApiError('aborted', ''), false],
  ])('%#: %s -> %s', (error, expected) => {
    expect(error.isTransient).toBe(expected)
  })
})

describe('idSegment', () => {
  it('accepts positive integers', () => {
    expect(idSegment(42)).toBe('42')
  })

  it.each([0, -1, 1.5, NaN, Infinity])('rejects %s', (value) => {
    expect(() => idSegment(value)).toThrow(ApiError)
  })
})
