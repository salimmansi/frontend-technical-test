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
      <meta name="description" content="Consultez et envoyez vos messages leboncoin." />
    </Head>
    <EmptyState title="Sélectionnez une conversation">
      <p>Choisissez une conversation dans la liste pour afficher vos messages.</p>
    </EmptyState>
  </>
)

Home.getLayout = getInboxLayout

export default Home
