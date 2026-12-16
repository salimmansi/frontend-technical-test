import { useCallback, useEffect, useRef, useState } from 'react'
import { ApiError } from '../api/client'
import { getUsers } from '../api/users'
import type { User } from '../types/user'

export type UsersStatus = 'idle' | 'loading' | 'success' | 'error'

/** Loads the users only when `enabled` (e.g. when the dialog opens). */
export function useUsers(enabled: boolean) {
  const [status, setStatus] = useState<UsersStatus>('idle')
  const [users, setUsers] = useState<User[]>([])
  const [error, setError] = useState<ApiError | null>(null)
  const controllerRef = useRef<AbortController | null>(null)

  const load = useCallback(() => {
    controllerRef.current?.abort()
    const controller = new AbortController()
    controllerRef.current = controller
    setStatus('loading')
    setError(null)

    getUsers(controller.signal)
      .then((data) => {
        setUsers(data)
        setStatus('success')
      })
      .catch((err: unknown) => {
        const apiError = err instanceof ApiError ? err : new ApiError('network', 'Unknown error')
        if (apiError.kind === 'aborted') return
        setError(apiError)
        setStatus('error')
      })
  }, [])

  useEffect(() => {
    if (!enabled) return
    load()
    return () => controllerRef.current?.abort()
  }, [enabled, load])

  return { status, users, error, reload: load }
}
