import dynamic from 'next/dynamic'
import Image from 'next/image'
import Link from 'next/link'
import { useRef, useState } from 'react'
import Logo from '../../assets/lbc-logo.webp'
import { getLoggedUserId } from '../../utils/getLoggedUserId'
import { ThemeToggle } from '../ThemeToggle/ThemeToggle'
import styles from './AppHeader.module.css'

/*
 * Code splitting: the dialog (and its dependencies) is a separate JS chunk,
 * downloaded only when needed instead of slowing down the first page load.
 */
const loadDialog = () => import('../NewConversationDialog/NewConversationDialog')
const NewConversationDialog = dynamic(() => loadDialog().then((mod) => mod.NewConversationDialog), {
  ssr: false,
})

export function AppHeader() {
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  // Mount the dialog only after the first opening (that's what triggers the download).
  const [hasOpenedDialog, setHasOpenedDialog] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)

  const closeDialog = () => {
    setIsDialogOpen(false)
    // Give focus back to where the user was (keyboard / screen reader users).
    triggerRef.current?.focus()
  }

  return (
    <header className={styles.header}>
      <Link href="/" className={styles.logoLink} aria-label="leboncoin, retour aux messages">
        <Image src={Logo} alt="" width={96} height={30} priority />
      </Link>
      <h1 className={styles.title}>Messages</h1>

      <ThemeToggle />

      <button
        ref={triggerRef}
        type="button"
        className={styles.newButton}
        onClick={() => {
          setHasOpenedDialog(true)
          setIsDialogOpen(true)
        }}
        // Start downloading as soon as the user shows intent: the click feels instant.
        onPointerEnter={loadDialog}
        onFocus={loadDialog}
        aria-haspopup="dialog"
        aria-label="Nouvelle conversation"
      >
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">
          <path fill="currentColor" d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z" />
        </svg>
        <span className={styles.newLabel} aria-hidden="true">
          Nouvelle
        </span>
      </button>

      {hasOpenedDialog && (
        <NewConversationDialog
          open={isDialogOpen}
          onClose={closeDialog}
          loggedUserId={getLoggedUserId()}
        />
      )}
    </header>
  )
}
