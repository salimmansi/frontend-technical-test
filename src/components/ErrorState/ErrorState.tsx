import type { ApiError } from '../../api/client'
import { describeError } from '../../utils/describeError'
import styles from './ErrorState.module.css'

interface ErrorStateProps {
  error: ApiError | null
  onRetry: () => void
  /** Seconds before the next automatic retry (null: no automatic retry planned). */
  secondsLeft?: number | null
}

/** Friendly, actionable error used wherever a load can fail. */
export function ErrorState({ error, onRetry, secondsLeft = null }: ErrorStateProps) {
  const { title, description, englishNote } = describeError(error)

  return (
    <div className={styles.errorState}>
      <svg className={styles.icon} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path
          fill="currentColor"
          d="M19.4 10a7.5 7.5 0 0 0-14.2-2A6 6 0 0 0 6 20h13a5 5 0 0 0 .4-10ZM13 17h-2v-2h2v2Zm0-4h-2V8h2v5Z"
        />
      </svg>
      {/* role=alert: announced once by screen readers. The countdown is kept
          outside so it isn't re-announced every second. */}
      <div role="alert">
        <p className={styles.title}>{title}</p>
        <p className={styles.description}>
          {englishNote && <span lang="en">{englishNote} </span>}
          {description}
        </p>
      </div>
      {secondsLeft !== null && (
        <p className={styles.countdown}>Nouvelle tentative dans {secondsLeft} s…</p>
      )}
      <button type="button" className={styles.retry} onClick={onRetry}>
        Réessayer maintenant
      </button>
    </div>
  )
}
