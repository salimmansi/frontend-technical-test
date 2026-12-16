import { useState } from 'react'
import { useThemePreference } from '../../hooks/useThemePreference'
import { nextPreference, type ThemePreference } from '../../theme/theme'
import styles from './ThemeToggle.module.css'

const LABELS: Record<ThemePreference, string> = {
  system: 'automatique',
  light: 'clair',
  dark: 'sombre',
}

const ICONS: Record<ThemePreference, string> = {
  // monitor
  system: 'M4 4h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-6v2h3v2H7v-2h3v-2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zm0 2v10h16V6H4z',
  // sun
  light:
    'M12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10zM11 1h2v3h-2V1zm0 19h2v3h-2v-3zM1 11h3v2H1v-2zm19 0h3v2h-3v-2zM4.22 5.64l1.42-1.42 2.12 2.12-1.42 1.42-2.12-2.12zm12.02 12.02 1.42-1.42 2.12 2.12-1.42 1.42-2.12-2.12zM4.22 18.36l2.12-2.12 1.42 1.42-2.12 2.12-1.42-1.42zM16.24 6.34l2.12-2.12 1.42 1.42-2.12 2.12-1.42-1.42z',
  // moon
  dark: 'M12.3 2a9 9 0 1 0 9.7 11.6A7.5 7.5 0 0 1 12.3 2z',
}

/**
 * One button that cycles automatique → clair → sombre.
 * A single 44px button fits the mobile header, where a 3-option switch would not.
 * Its accessible name says the current setting and what a press does; the change
 * is announced through a polite live region.
 */
export function ThemeToggle() {
  const [preference, setPreference] = useThemePreference()
  const [announcement, setAnnouncement] = useState('')
  const next = nextPreference(preference)

  return (
    <>
      <button
        type="button"
        className={styles.toggle}
        onClick={() => {
          setPreference(next)
          setAnnouncement(`Thème ${LABELS[next]}`)
        }}
        aria-label={`Thème ${LABELS[preference]}. Passer au thème ${LABELS[next]}`}
        title={`Thème ${LABELS[preference]}`}
        data-preference={preference}
      >
        <svg
          key={preference}
          // Animate only after a press, not when hydration swaps in the saved setting.
          className={announcement ? styles.icon : undefined}
          viewBox="0 0 24 24"
          width="20"
          height="20"
          aria-hidden="true"
          focusable="false"
        >
          <path fill="currentColor" d={ICONS[preference]} />
        </svg>
      </button>
      <span className="visually-hidden" role="status">
        {announcement}
      </span>
    </>
  )
}
