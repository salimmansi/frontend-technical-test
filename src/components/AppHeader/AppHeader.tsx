import Image from 'next/image'
import Link from 'next/link'
import Logo from '../../assets/lbc-logo.webp'
import styles from './AppHeader.module.css'

export function AppHeader() {
  return (
    <header className={styles.header}>
      <Link href="/" className={styles.logoLink} aria-label="leboncoin, retour aux messages">
        <Image src={Logo} alt="" width={96} height={30} priority />
      </Link>
      <h1 className={styles.title}>Messages</h1>
    </header>
  )
}
