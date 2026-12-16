import { useRouter } from 'next/router'
import type { ReactNode } from 'react'
import { getLoggedUserId } from '../../utils/getLoggedUserId'
import { parseId } from '../../utils/parseId'
import { AppHeader } from '../AppHeader/AppHeader'
import { ConversationList } from '../ConversationList/ConversationList'
import styles from './InboxLayout.module.css'

/**
 * Two panes: conversation list (sidebar) + current page (main).
 *  - desktop (>= 768px): both panes side by side
 *  - mobile: only one pane, chosen from the route
 *    ("/" shows the list, "/conversations/:id" shows the conversation)
 * Pages opt in with `getLayout`, so this component (and the list inside)
 * is NOT re-mounted when navigating from one conversation to another.
 */
export function InboxLayout({ children }: { children: ReactNode }) {
  const { query } = useRouter()
  const activeConversationId = parseId(query.id)
  const hasSelection = activeConversationId !== null

  return (
    <div className={`${styles.layout} ${hasSelection ? styles.hasSelection : ''}`}>
      <a href="#main-content" className="skip-link">
        Aller au contenu principal
      </a>
      <nav className={styles.sidebar} aria-label="Conversations">
        <AppHeader />
        <ConversationList
          loggedUserId={getLoggedUserId()}
          activeConversationId={activeConversationId}
        />
      </nav>
      {/* tabIndex -1: lets the skip link move focus here */}
      <main id="main-content" tabIndex={-1} className={styles.main}>
        {children}
      </main>
    </div>
  )
}

export const getInboxLayout = (page: ReactNode) => <InboxLayout>{page}</InboxLayout>
