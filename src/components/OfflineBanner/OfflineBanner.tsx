import { useOnlineStatus } from '../../hooks/useOnlineStatus'
import styles from './OfflineBanner.module.css'

/** Global banner shown while the browser is offline. */
export function OfflineBanner() {
  const isOnline = useOnlineStatus()

  // The live region is always in the DOM so screen readers reliably announce changes.
  return (
    <div role="status" aria-live="polite" className={styles.wrapper}>
      {!isOnline && (
        <p className={styles.banner}>
          Vous êtes hors ligne. Vos conversations se mettront à jour dès le retour de la connexion.
        </p>
      )}
    </div>
  )
}
