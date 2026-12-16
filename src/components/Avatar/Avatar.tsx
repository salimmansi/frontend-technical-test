import styles from './Avatar.module.css'

// All colors keep a >= 4.5:1 contrast with white text.
const COLORS = ['#c0392b', '#1f6fd1', '#00796b', '#7b1fa2', '#ad5700', '#37474f'] as const

interface AvatarProps {
  userId: number
  nickname: string
  size?: 'md' | 'lg'
}

/**
 * Initial on a colored circle (like the sketches).
 * The color derives from the user id, so one person always has the same color.
 * Decorative: the name is always written next to it, so it's hidden from screen readers.
 */
export function Avatar({ userId, nickname, size = 'md' }: AvatarProps) {
  const initial = nickname.trim().charAt(0).toUpperCase() || '?'
  const color = COLORS[Math.abs(userId) % COLORS.length]

  return (
    <span
      className={`${styles.avatar} ${styles[size]}`}
      style={{ backgroundColor: color }}
      aria-hidden="true"
    >
      {initial}
    </span>
  )
}
