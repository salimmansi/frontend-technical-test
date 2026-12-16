import { useId, useLayoutEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { MESSAGE_MAX_LENGTH, validateMessage } from '../../utils/validateMessage'
import styles from './Conversation.module.css'

interface MessageComposerProps {
  onSend: (body: string) => void
  recipientName: string
}

/** The counter appears when the user gets close to the limit. */
const COUNTER_THRESHOLD = MESSAGE_MAX_LENGTH * 0.8
const MAX_HEIGHT_PX = 160

export function MessageComposer({ onSend, recipientName }: MessageComposerProps) {
  const [value, setValue] = useState('')
  const [error, setError] = useState<string | null>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const errorId = useId()
  const counterId = useId()
  const inputId = useId()

  const isEmpty = value.trim().length === 0
  const isTooLong = value.length > MESSAGE_MAX_LENGTH

  // Auto-grow the textarea with its content, up to a max height.
  useLayoutEffect(() => {
    const textarea = textareaRef.current
    if (!textarea) return
    textarea.style.height = 'auto'
    textarea.style.height = `${Math.min(textarea.scrollHeight, MAX_HEIGHT_PX)}px`
  }, [value])

  const submit = () => {
    const result = validateMessage(value)
    if (!result.ok) {
      setError(result.error)
      return
    }
    // Clearing synchronously also protects against double submits (Enter key repeat).
    setValue('')
    setError(null)
    onSend(result.value)
    textareaRef.current?.focus()
  }

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    submit()
  }

  // Enter sends, Shift+Enter adds a new line. Ignore Enter while an IME is composing
  // (Japanese, Chinese... keyboards use Enter to confirm a character).
  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault()
      if (!isEmpty) submit()
    }
  }

  const describedBy = [error ? errorId : null, value.length >= COUNTER_THRESHOLD ? counterId : null]
    .filter(Boolean)
    .join(' ')

  return (
    <form className={styles.composer} onSubmit={handleSubmit}>
      <div className={styles.composerField}>
        <label htmlFor={inputId} className="visually-hidden">
          Message à {recipientName}
        </label>
        <textarea
          id={inputId}
          ref={textareaRef}
          className={styles.textarea}
          rows={1}
          placeholder="Écrire un message"
          value={value}
          onChange={(event) => {
            setValue(event.target.value)
            if (error) setError(null)
          }}
          onKeyDown={handleKeyDown}
          aria-invalid={isTooLong || undefined}
          aria-describedby={describedBy || undefined}
        />
        <button
          type="submit"
          className={styles.sendButton}
          disabled={isEmpty || isTooLong}
          aria-label="Envoyer le message"
        >
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
            <path fill="currentColor" d="M3.4 20.4 21 12 3.4 3.6 3.4 10l12.6 2-12.6 2z" />
          </svg>
        </button>
      </div>
      {value.length >= COUNTER_THRESHOLD && (
        <p id={counterId} className={`${styles.counter} ${isTooLong ? styles.counterError : ''}`}>
          {value.length} / {MESSAGE_MAX_LENGTH}
        </p>
      )}
      {error && (
        <p id={errorId} className={styles.composerError} role="alert">
          {error}
        </p>
      )}
    </form>
  )
}
