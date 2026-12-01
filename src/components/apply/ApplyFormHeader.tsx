import Link from 'next/link'
import { useEffect, useState } from 'react'
import styles from '@/styles/apply/ApplyIC27.module.scss'

const NAV_LINKS = [
  { href: '/', label: 'HOME' },
  { href: '/MissionHistory', label: 'ABOUT US' },
  { href: '/IC27', label: 'CONFERENCE' },
  { href: '/#contact', label: 'CONTACT US' },
  { href: '/merch', label: 'MERCH' },
  { href: 'https://portal.nimuneg.org', label: 'PORTAL', external: true },
]

export default function ApplyFormHeader() {
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    if (!menuOpen) return
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && setMenuOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [menuOpen])

  return (
    <header className={styles.header}>
      <Link href="/" className={styles.brand} aria-label="NIMUN home">
        <span className={styles.brandCorner} aria-hidden="true" />
        <span>NIMUN</span>
        <b>27</b>
      </Link>

      <div className={styles.brandLine} aria-hidden="true" />

      <nav
        id="apply-nav"
        className={menuOpen ? `${styles.nav} ${styles.navOpen}` : styles.nav}
        aria-label="Main navigation"
      >
        {NAV_LINKS.map((link) =>
          link.external ? (
            <a key={link.label} href={link.href} target="_blank" rel="noopener noreferrer" onClick={() => setMenuOpen(false)}>
              {link.label}
            </a>
          ) : (
            <Link key={link.label} href={link.href} onClick={() => setMenuOpen(false)}>
              {link.label}
            </Link>
          )
        )}
      </nav>

      <Link href="/apply" className={styles.applyTop}>
        APPLY NOW
      </Link>

      <button
        type="button"
        className={styles.menuButton}
        aria-label={menuOpen ? 'Close menu' : 'Open menu'}
        aria-expanded={menuOpen}
        aria-controls="apply-nav"
        onClick={() => setMenuOpen((open) => !open)}
      >
        <span />
        <span />
        <span />
      </button>
    </header>
  )
}
