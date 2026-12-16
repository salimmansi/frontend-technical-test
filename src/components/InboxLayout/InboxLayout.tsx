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
 *
 * The whole inbox is the <main> landmark: on mobile, "/" hides the conversation
 * pane, and a page must always expose exactly one visible <main>.
 */
export function InboxLayout({ children }: { children: ReactNode }) {
  const { query } = useRouter()
  const activeConversationId = parseId(query.id)
  const hasSelection = activeConversationId !== null

  return (
    <main className={`${styles.layout} ${hasSelection ? styles.hasSelection : ''}`}>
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
      {/* Skip link target. tabIndex -1: lets the skip link move focus here */}
      <div id="main-content" tabIndex={-1} className={styles.main}>
        {children}
      </div>
    </main>
  )
}

export const getInboxLayout = (page: ReactNode) => <InboxLayout>{page}</InboxLayout>
