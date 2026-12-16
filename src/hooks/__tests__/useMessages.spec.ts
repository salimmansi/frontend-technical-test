import { act, renderHook, waitFor } from '@testing-library/react'
import { ApiError } from '../../api/client'
import { getMessages, postMessage } from '../../api/messages'
import { messages } from '../../test/fixtures'
import { POLL_INTERVAL_MS, UNSTABLE_AFTER_FAILED_POLLS, useMessages } from '../useMessages'

jest.mock('../../api/messages')
const getMessagesMock = jest.mocked(getMessages)
const postMessageMock = jest.mocked(postMessage)

const setVisibility = (state: DocumentVisibilityState) =>
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => state })

beforeEach(() => {
  getMessagesMock.mockReset().mockResolvedValue(messages)
  postMessageMock.mockReset()
  setVisibility('visible')
})

afterEach(() => {
  jest.useRealTimers()
})

describe('useMessages', () => {
  it('loads the messages of the conversation', async () => {
    const { result } = renderHook(() => useMessages({ conversationId: 1, authorId: 1 }))

    expect(result.current.status).toBe('loading')
    await waitFor(() => expect(result.current.status).toBe('success'))
    expect(result.current.messages.map((m) => m.body)).toEqual([
      'Premier message',
      'Second message',
      'Troisième message',
    ])
    expect(getMessagesMock).toHaveBeenCalledWith(1, expect.any(AbortSignal))
  })

  it('exposes an error state when loading fails', async () => {
    getMessagesMock.mockRejectedValueOnce(new ApiError('http', 'down', 503))
    const { result } = renderHook(() => useMessages({ conversationId: 1, authorId: 1 }))

    await waitFor(() => expect(result.current.status).toBe('error'))
    expect(result.current.error?.status).toBe(503)
  })

  it('displays a sent message immediately, then confirms it', async () => {
    let resolvePost: (value: Awaited<ReturnType<typeof postMessage>>) => void = () => {}
    postMessageMock.mockImplementation(
      (payload) => new Promise((resolve) => (resolvePost = () => resolve({ ...payload, id: 42 }))),
    )
    const onMessageSent = jest.fn()
    const { result } = renderHook(() =>
      useMessages({ conversationId: 1, authorId: 1, onMessageSent }),
    )
    await waitFor(() => expect(result.current.status).toBe('success'))

    act(() => {
      result.current.send('Hello')
    })

    const optimistic = result.current.messages.at(-1)!
    expect(optimistic).toMatchObject({ body: 'Hello', status: 'sending', id: null })
    expect(postMessageMock).toHaveBeenCalledWith(
      expect.objectContaining({ conversationId: 1, authorId: 1, body: 'Hello' }),
    )

    await act(async () => resolvePost({} as never))

    expect(result.current.messages.at(-1)).toMatchObject({
      body: 'Hello',
      status: 'sent',
      id: 42,
      clientId: optimistic.clientId, // same key: the bubble is not re-mounted
    })
    expect(onMessageSent).toHaveBeenCalledWith(expect.objectContaining({ id: 42 }))
  })

  it('marks a message as failed, then lets the user retry or discard it', async () => {
    postMessageMock
      .mockRejectedValueOnce(new ApiError('http', 'down', 503))
      .mockImplementationOnce(async (payload) => ({ ...payload, id: 50 }))
    const { result } = renderHook(() => useMessages({ conversationId: 1, authorId: 1 }))
    await waitFor(() => expect(result.current.status).toBe('success'))

    await act(() => result.current.send('Will fail'))
    const failed = result.current.messages.at(-1)!
    expect(failed.status).toBe('failed')

    await act(() => result.current.retry(failed.clientId))
    expect(result.current.messages.at(-1)).toMatchObject({ status: 'sent', id: 50 })
    expect(postMessageMock).toHaveBeenCalledTimes(2)

    // discard only removes failed messages
    act(() => result.current.discard(failed.clientId))
    expect(result.current.messages).toHaveLength(4)

    postMessageMock.mockRejectedValueOnce(new ApiError('network', 'offline'))
    await act(() => result.current.send('Again'))
    act(() => result.current.discard(result.current.messages.at(-1)!.clientId))
    expect(result.current.messages.map((m) => m.body)).not.toContain('Again')
  })

  it('polls for new messages only while the tab is visible', async () => {
    jest.useFakeTimers()
    const { result } = renderHook(() => useMessages({ conversationId: 1, authorId: 1 }))
    await waitFor(() => expect(result.current.status).toBe('success'))
    expect(getMessagesMock).toHaveBeenCalledTimes(1)

    getMessagesMock.mockResolvedValue([
      ...messages,
      { id: 9, conversationId: 1, timestamp: 1625648700, authorId: 2, body: 'Nouveau' },
    ])
    await act(() => jest.advanceTimersByTimeAsync(POLL_INTERVAL_MS))
    expect(getMessagesMock).toHaveBeenCalledTimes(2)
    expect(result.current.messages.at(-1)?.body).toBe('Nouveau')

    setVisibility('hidden')
    await act(() => jest.advanceTimersByTimeAsync(POLL_INTERVAL_MS * 3))
    expect(getMessagesMock).toHaveBeenCalledTimes(2)
  })

  it('keeps a failed message when a poll refreshes the list', async () => {
    jest.useFakeTimers()
    postMessageMock.mockRejectedValueOnce(new ApiError('network', 'offline'))
    const { result } = renderHook(() => useMessages({ conversationId: 1, authorId: 1 }))
    await waitFor(() => expect(result.current.status).toBe('success'))

    await act(() => result.current.send('Not lost'))
    await act(() => jest.advanceTimersByTimeAsync(POLL_INTERVAL_MS))

    expect(result.current.messages.at(-1)).toMatchObject({ body: 'Not lost', status: 'failed' })
  })

  it('warns when several polls fail in a row, and recovers', async () => {
    jest.useFakeTimers()
    const { result } = renderHook(() => useMessages({ conversationId: 1, authorId: 1 }))
    await waitFor(() => expect(result.current.status).toBe('success'))

    getMessagesMock.mockRejectedValue(new ApiError('http', 'down', 503))
    for (let i = 1; i < UNSTABLE_AFTER_FAILED_POLLS; i++) {
      await act(() => jest.advanceTimersByTimeAsync(POLL_INTERVAL_MS))
    }
    expect(result.current.isConnectionUnstable).toBe(false)

    await act(() => jest.advanceTimersByTimeAsync(POLL_INTERVAL_MS))
    expect(result.current.isConnectionUnstable).toBe(true)
    // messages stay on screen
    expect(result.current.messages).toHaveLength(3)
    expect(result.current.status).toBe('success')

    getMessagesMock.mockResolvedValue(messages)
    await act(() => jest.advanceTimersByTimeAsync(POLL_INTERVAL_MS))
    expect(result.current.isConnectionUnstable).toBe(false)
  })

  it('reloads when the connection comes back', async () => {
    getMessagesMock.mockRejectedValueOnce(new ApiError('network', 'offline'))
    const { result } = renderHook(() => useMessages({ conversationId: 1, authorId: 1 }))
    await waitFor(() => expect(result.current.status).toBe('error'))

    act(() => {
      window.dispatchEvent(new Event('online'))
    })

    await waitFor(() => expect(result.current.status).toBe('success'))
    expect(result.current.messages).toHaveLength(3)
  })

  it('keeps the same array when a poll brings nothing new (no re-render)', async () => {
    jest.useFakeTimers()
    const { result } = renderHook(() => useMessages({ conversationId: 1, authorId: 1 }))
    await waitFor(() => expect(result.current.status).toBe('success'))
    const before = result.current.messages

    await act(() => jest.advanceTimersByTimeAsync(POLL_INTERVAL_MS))

    expect(getMessagesMock).toHaveBeenCalledTimes(2)
    expect(result.current.messages).toBe(before)
  })

  it('keeps stable callbacks when messages change (memoized bubbles stay untouched)', async () => {
    postMessageMock.mockImplementation(async (payload) => ({ ...payload, id: 77 }))
    const { result } = renderHook(() => useMessages({ conversationId: 1, authorId: 1 }))
    await waitFor(() => expect(result.current.status).toBe('success'))
    const { retry, discard, send } = result.current

    await act(() => result.current.send('Nouveau message'))

    expect(result.current.messages).toHaveLength(4)
    expect(result.current.retry).toBe(retry)
    expect(result.current.discard).toBe(discard)
    expect(result.current.send).toBe(send)
  })
})
