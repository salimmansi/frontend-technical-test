import { Head, Html, Main, NextScript } from 'next/document'
import { THEME_COLORS } from '../theme/theme'
import { themeScript } from '../theme/themeScript'

export default function Document() {
  return (
    <Html lang="fr">
      <Head>
        {/* Updated by the theme script / toggle. Lives here, outside next/head,
            so client navigations never reset it. */}
        <meta name="theme-color" content={THEME_COLORS.light} />
        {/* Must run before the body is painted: sets <html data-theme>. */}
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </Head>
      <body>
        <Main />
        <NextScript />
      </body>
    </Html>
  )
}
