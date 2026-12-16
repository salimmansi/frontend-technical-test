import Head from 'next/head'
import Link from 'next/link'
import { EmptyState } from './EmptyState'
import styles from './EmptyState.module.css'

interface StandalonePageProps {
  title: string
  description: string
  /** Optional English sentence, rendered with lang="en". */
  englishNote?: string
}

/** Full-page message used by the custom 404 / 500 pages. */
export function StandalonePage({ title, description, englishNote }: StandalonePageProps) {
  return (
    <main className={styles.page}>
      <Head>
        <title>{`${title} - leboncoin`}</title>
      </Head>
      <EmptyState title={title}>
        <p>
          {englishNote && <span lang="en">{englishNote} </span>}
          {description}
        </p>
        <Link href="/" className={styles.homeLink}>
          Retour aux messages
        </Link>
      </EmptyState>
    </main>
  )
}
