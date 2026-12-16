import type { NextPage } from 'next'
import type { ReactElement, ReactNode } from 'react'

/** A page that can wrap itself in a persistent layout (Next.js pages router pattern). */
export type NextPageWithLayout<P = object> = NextPage<P> & {
  getLayout?: (page: ReactElement) => ReactNode
}
