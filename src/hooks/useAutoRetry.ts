import { useCallback, useEffect, useRef, useState } from 'react'

/** Delays between automatic retries. After the last one, only manual retry remains. */
export const AUTO_RETRY_DELAYS_MS = [5_000, 15_000, 30_000]

type Status = 'loading' | 'success' | 'error'

/**
 * Retries a failed load automatically, with a visible countdown.
 *  - growing delays (5s, 15s, 30s) so a struggling server isn't hammered
 *  - ±20% random jitter: with millions of users, clients that failed at the same
 *    moment must not all come back at the same second ("thundering herd")
 *  - gives up after the last delay, resets once a load succeeds
 */
export function useAutoRetry(status: Status, retry: () => void) {
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null)
  const attemptRef = useRef(0)
  const retryRef = useRef(retry)
  retryRef.current = retry

  useEffect(() => {
    if (status === 'success') attemptRef.current = 0
    if (status !== 'error') {
      setSecondsLeft(null)
      return
    }

    const attempt = attemptRef.current
    if (attempt >= AUTO_RETRY_DELAYS_MS.length) {
      setSecondsLeft(null)
      return
    }

    const jitter = 0.8 + Math.random() * 0.4
    const deadline = Date.now() + AUTO_RETRY_DELAYS_MS[attempt] * jitter
    const remaining = () => Math.max(0, Math.ceil((deadline - Date.now()) / 1000))

    setSecondsLeft(remaining())
    const interval = setInterval(() => {
      const left = remaining()
      setSecondsLeft(left)
      if (left === 0) {
        clearInterval(interval)
        attemptRef.current = attempt + 1
        retryRef.current()
      }
    }, 1000)

    return () => clearInterval(interval)
  }, [status])

  const retryNow = useCallback(() => retryRef.current(), [])

  return { secondsLeft, retryNow }
}
