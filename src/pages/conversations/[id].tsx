import Head from 'next/head'
import Link from 'next/link'
import { useRouter } from 'next/router'
import { ConversationView } from '../../components/Conversation/ConversationView'
import { EmptyState } from '../../components/EmptyState/EmptyState'
import { ErrorState } from '../../components/ErrorState/ErrorState'
import { getInboxLayout } from '../../components/InboxLayout/InboxLayout'
import { useConversations } from '../../context/ConversationsContext'
import type { NextPageWithLayout } from '../../types/page'
import { getCorrespondent } from '../../utils/getCorrespondent'
import { getLoggedUserId } from '../../utils/getLoggedUserId'
import { parseId } from '../../utils/parseId'
import styles from '../../components/Conversation/Conversation.module.css'

const NotFound = () => (
  <EmptyState title="Conversation introuvable">
    <p>Cette conversation n&apos;existe pas ou ne vous est pas accessible.</p>
    <Link href="/">Retour aux conversations</Link>
  </EmptyState>
)

const ConversationPage: NextPageWithLayout = () => {
  const { query, isReady } = useRouter()
  const { status, conversations, error, reload } = useConversations()
  const loggedUserId = getLoggedUserId()
  const conversationId = parseId(query.id)

  // Router not hydrated yet (static page): wait before deciding anything.
  if (!isReady) return null
  if (conversationId === null) return <NotFound />

  if (status === 'loading' && conversations.length === 0) {
    return (
      <div className={styles.messagesEmpty} role="status">
        <span className={styles.spinner} aria-hidden="true" />
        <span className="visually-hidden">Chargement de la conversation…</span>
      </div>
    )
  }

  // The list failed: on desktop the sidebar already shows the error (and retries
  // automatically), but on mobile the sidebar is hidden on this route, so the
  // page must show it too, otherwise the user would face a blank screen.
  if (status === 'error') {
    return (
      <div className={styles.mobileOnly}>
        <ErrorState error={error} onRetry={reload} />
      </div>
    )
  }


  // Only conversations of the logged user can be opened: typing another id in the
  // URL doesn't give access to someone else's messages. (Client-side guard for UX:
  // the real authorization check must be done by the API.)
  const conversation = conversations.find(({ id }) => id === conversationId)
  if (!conversation) return <NotFound />

  const { nickname } = getCorrespondent(conversation, loggedUserId)

  return (
    <>
      <Head>
        <title>{`Conversation avec ${nickname} - leboncoin`}</title>
      </Head>
      {/* key: switching conversation resets all local state (draft, errors, scroll) */}
      <ConversationView key={conversation.id} conversation={conversation} loggedUserId={loggedUserId} />
    </>
  )
}

ConversationPage.getLayout = getInboxLayout

export default ConversationPage
