import type { AppProps } from 'next/app'
import Head from 'next/head'
import { ErrorBoundary } from '../components/ErrorBoundary/ErrorBoundary'
import { OfflineBanner } from '../components/OfflineBanner/OfflineBanner'
import { ConversationsProvider } from '../context/ConversationsContext'
import type { NextPageWithLayout } from '../types/page'
import { getLoggedUserId } from '../utils/getLoggedUserId'
import { fontSans } from '../styles/fonts'
import '../styles/globals.css'

// Default way to get a logged user
export const loggedUserId = getLoggedUserId()

type AppPropsWithLayout = AppProps & { Component: NextPageWithLayout }

export default function App({ Component, pageProps }: AppPropsWithLayout) {
  const getLayout = Component.getLayout ?? ((page) => page)

  return (
    <ErrorBoundary>
      <ConversationsProvider userId={loggedUserId}>
        <Head>
          {/*
            viewport-fit=cover: lets env(safe-area-inset-*) work (iPhone home bar / notch).
            interactive-widget=resizes-content: on Android the virtual keyboard shrinks the
            layout instead of covering the message composer.
          */}
          <meta
            name="viewport"
            content="width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content"
          />
        {/* Default for every page; a page can override it (same `key`). */}
        <meta
          key="description"
          name="description"
          content="Consultez et envoyez vos messages leboncoin."
        />
          <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        </Head>
        {/*
          The font is applied here, not in _document: _document runs on the server only,
          so the font's CSS (@font-face + preload) would never reach the browser.
          Everything visible, the <dialog> top layer included, is inside this element.
        */}
        <div className={fontSans.className}>
          <OfflineBanner />
          {getLayout(<Component {...pageProps} />)}
        </div>
      </ConversationsProvider>
    </ErrorBoundary>
  )
}
