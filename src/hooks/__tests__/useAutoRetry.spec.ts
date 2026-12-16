import { act, renderHook } from '@testing-library/react'
import { AUTO_RETRY_DELAYS_MS, useAutoRetry } from '../useAutoRetry'

type Status = 'loading' | 'success' | 'error'

beforeEach(() => {
  jest.useFakeTimers()
  jest.spyOn(Math, 'random').mockReturnValue(0.5) // jitter factor = 1
})

afterEach(() => {
  jest.useRealTimers()
  jest.restoreAllMocks()
})

const setup = (initialStatus: Status) => {
  const retry = jest.fn()
  const hook = renderHook(({ status }) => useAutoRetry(status, retry), {
    initialProps: { status: initialStatus },
  })
  return { retry, ...hook }
}

describe('useAutoRetry', () => {
  it('does nothing while there is no error', () => {
    const { result, retry } = setup('success')
    act(() => jest.advanceTimersByTime(60_000))
    expect(result.current.secondsLeft).toBeNull()
    expect(retry).not.toHaveBeenCalled()
  })

  it('counts down then retries', () => {
    const { result, retry } = setup('error')
    expect(result.current.secondsLeft).toBe(5)

    act(() => jest.advanceTimersByTime(2000))
    expect(result.current.secondsLeft).toBe(3)

    act(() => jest.advanceTimersByTime(3000))
    expect(retry).toHaveBeenCalledTimes(1)
  })

  it('uses growing delays and gives up after the last one', () => {
    const { result, retry, rerender } = setup('error')

    AUTO_RETRY_DELAYS_MS.forEach((delay, index) => {
      act(() => jest.advanceTimersByTime(delay))
      expect(retry).toHaveBeenCalledTimes(index + 1)
      // the retry fails again
      rerender({ status: 'loading' })
      rerender({ status: 'error' })
    })

    expect(result.current.secondsLeft).toBeNull()
    act(() => jest.advanceTimersByTime(120_000))
    expect(retry).toHaveBeenCalledTimes(AUTO_RETRY_DELAYS_MS.length)
  })

  it('starts again from the shortest delay after a success', () => {
    const { result, rerender } = setup('error')
    act(() => jest.advanceTimersByTime(5000))
    rerender({ status: 'error' as Status })
    rerender({ status: 'loading' })
    rerender({ status: 'error' })
    expect(result.current.secondsLeft).toBe(15)

    rerender({ status: 'success' })
    rerender({ status: 'error' })
    expect(result.current.secondsLeft).toBe(5)
  })

  it('lets the user retry immediately', () => {
    const { result, retry } = setup('error')
    act(() => result.current.retryNow())
    expect(retry).toHaveBeenCalledTimes(1)
  })
})
