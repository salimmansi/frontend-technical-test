import type { AppProps } from 'next/app'
import { ConversationsProvider } from '../context/ConversationsContext'
import type { NextPageWithLayout } from '../types/page'
import { getLoggedUserId } from '../utils/getLoggedUserId'
import '../styles/globals.css'

// Default way to get a logged user
export const loggedUserId = getLoggedUserId()

type AppPropsWithLayout = AppProps & { Component: NextPageWithLayout }

export default function App({ Component, pageProps }: AppPropsWithLayout) {
  const getLayout = Component.getLayout ?? ((page) => page)

  return (
    <ConversationsProvider userId={loggedUserId}>
      {getLayout(<Component {...pageProps} />)}
    </ConversationsProvider>
  )
}
