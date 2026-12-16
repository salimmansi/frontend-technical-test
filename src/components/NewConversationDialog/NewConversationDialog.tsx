import { useRouter } from 'next/router'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { useConversations } from '../../context/ConversationsContext'
import { useUsers } from '../../hooks/useUsers'
import type { User } from '../../types/user'
import { describeError } from '../../utils/describeError'
import { getCorrespondent } from '../../utils/getCorrespondent'
import { Avatar } from '../Avatar/Avatar'
import { ErrorState } from '../ErrorState/ErrorState'
import { ApiError } from '../../api/client'
import styles from './NewConversationDialog.module.css'

interface NewConversationDialogProps {
  open: boolean
  onClose: () => void
  loggedUserId: User['id']
}

/**
 * Native <dialog> opened with showModal(): focus trap, Escape key, backdrop and
 * "inert" background come from the browser, no library needed.
 */
export function NewConversationDialog({ open, onClose, loggedUserId }: NewConversationDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open && !dialog.open) {
      dialog.showModal()
      // showModal() focuses the first button (close): start on the search field instead.
      dialog.querySelector<HTMLElement>('[data-autofocus]')?.focus()
    }
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-labelledby={titleId}
      onClose={onClose}
      // Click on the backdrop (outside the panel) closes the dialog.
      onClick={(event) => {
        if (event.target === dialogRef.current) dialogRef.current?.close()
      }}
    >
      {/* Mounted only while open: the content state (search, errors) resets each time. */}
      {open && <DialogContent titleId={titleId} onClose={onClose} loggedUserId={loggedUserId} />}
    </dialog>
  )
}

interface DialogContentProps {
  titleId: string
  onClose: () => void
  loggedUserId: User['id']
}

function DialogContent({ titleId, onClose, loggedUserId }: DialogContentProps) {
  const router = useRouter()
  const { conversations, createConversation } = useConversations()
  const { status, users, error, reload } = useUsers(true)
  const [query, setQuery] = useState('')
  const [isCreating, setIsCreating] = useState(false)
  const [createError, setCreateError] = useState<string | null>(null)
  // A ref (not only state) blocks a double click before React re-renders.
  const creatingRef = useRef(false)

  // correspondent id -> existing conversation id, to avoid duplicates.
  const existingByUser = useMemo(() => {
    const map = new Map<User['id'], number>()
    for (const conversation of conversations) {
      map.set(getCorrespondent(conversation, loggedUserId).id, conversation.id)
    }
    return map
  }, [conversations, loggedUserId])

  const me = users.find(({ id }) => id === loggedUserId)

  const candidates = useMemo(() => {
    const search = query.trim().toLocaleLowerCase('fr')
    return users
      .filter(({ id }) => id !== loggedUserId)
      .filter(({ nickname }) => nickname.toLocaleLowerCase('fr').includes(search))
      .sort((a, b) => a.nickname.localeCompare(b.nickname, 'fr'))
  }, [users, query, loggedUserId])

  const select = async (user: User) => {
    const existingId = existingByUser.get(user.id)
    if (existingId !== undefined) {
      onClose()
      router.push(`/conversations/${existingId}`)
      return
    }
    if (creatingRef.current || !me) return

    creatingRef.current = true
    setIsCreating(true)
    setCreateError(null)
    try {
      const conversation = await createConversation(me, user)
      onClose()
      router.push(`/conversations/${conversation.id}`)
    } catch (err) {
      const { title } = describeError(err instanceof ApiError ? err : null)
      setCreateError(`Impossible de créer la conversation. ${title}.`)
    } finally {
      creatingRef.current = false
      setIsCreating(false)
    }
  }

  return (
    <div className={styles.panel}>
      <div className={styles.header}>
        <h2 id={titleId} className={styles.title}>
          Nouvelle conversation
        </h2>
        <button type="button" className={styles.close} onClick={onClose} aria-label="Fermer">
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
            <path
              fill="currentColor"
              d="m19 6.4-1.4-1.4-5.6 5.6L6.4 5 5 6.4l5.6 5.6L5 17.6 6.4 19l5.6-5.6 5.6 5.6 1.4-1.4-5.6-5.6z"
            />
          </svg>
        </button>
      </div>

      <label className={styles.searchLabel}>
        <span className="visually-hidden">Rechercher un utilisateur</span>
        <input
          type="search"
          className={styles.search}
          placeholder="Rechercher un utilisateur"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          data-autofocus
        />
      </label>

      {createError && (
        <p className={styles.error} role="alert">
          {createError}
        </p>
      )}

      <div className={styles.body} aria-busy={status === 'loading' || isCreating}>
        {status === 'loading' && (
          <p className={styles.info} role="status">
            Chargement des utilisateurs…
          </p>
        )}

        {status === 'error' && <ErrorState error={error} onRetry={reload} />}

        {status === 'success' && candidates.length === 0 && (
          <p className={styles.info}>Aucun utilisateur trouvé.</p>
        )}

        {status === 'success' && candidates.length > 0 && (
          <ul className={styles.list}>
            {candidates.map((user) => {
              const hasConversation = existingByUser.has(user.id)
              return (
                <li key={user.id}>
                  <button
                    type="button"
                    className={styles.user}
                    onClick={() => select(user)}
                    disabled={isCreating}
                  >
                    <Avatar userId={user.id} nickname={user.nickname} />
                    <span className={styles.nickname}>{user.nickname}</span>
                    {hasConversation && <span className={styles.tag}>Conversation existante</span>}
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </div>
  )
}
