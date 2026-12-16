import Head from 'next/head'
import { EmptyState } from '../components/EmptyState/EmptyState'
import { getInboxLayout } from '../components/InboxLayout/InboxLayout'
import type { NextPageWithLayout } from '../types/page'

/**
 * "/" — the list itself lives in the layout's sidebar.
 * This content is the right pane, only visible on desktop.
 */
const Home: NextPageWithLayout = () => (
  <>
    <Head>
      <title>Messages - leboncoin</title>
      <meta
        key="description"
        name="description"
        content="Vos conversations leboncoin : échangez avec les acheteurs et les vendeurs."
      />
    </Head>
    <EmptyState title="Sélectionnez une conversation">
      <p>Choisissez une conversation dans la liste pour afficher vos messages.</p>
    </EmptyState>
  </>
)

Home.getLayout = getInboxLayout

export default Home
