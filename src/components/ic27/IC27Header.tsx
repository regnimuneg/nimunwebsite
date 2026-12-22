import Link from 'next/link'
import { useEffect, useState } from 'react'
import styles from '@/styles/IC27.module.scss'

const navLinks = [
  { href: '/', label: 'HOME' },
  { href: '/MissionHistory', label: 'ABOUT US' },
  { href: '#councils', label: 'COUNCILS' },
  { href: '#packages', label: 'PACKAGES' },
  { href: '#faq', label: 'FAQ' },
  { href: '#contact', label: 'CONTACT' },
  { href: '/merch', label: 'MERCH' },
  { href: 'https://portal.nimuneg.org', label: 'PORTAL', external: true },
]

/** Sticky header of the IC'27 pages. Section links (#councils...) point to the IC'27 page from its subpages. */
export default function IC27Header({ subpage = false }: { subpage?: boolean }) {
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    if (!menuOpen) return
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && setMenuOpen(false)
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = ''
      window.removeEventListener('keydown', onKey)
    }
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
        id="ic27-nav"
        className={menuOpen ? `${styles.nav} ${styles.navOpen}` : styles.nav}
        aria-label="Main navigation"
      >
        {navLinks.map((link, index) => {
          const number = <small aria-hidden="true">{String(index + 1).padStart(2, '0')}</small>
          return link.external ? (
            <a
              key={link.label}
              href={link.href}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setMenuOpen(false)}
            >
              {number}
              {link.label}
            </a>
          ) : (
            <Link
              key={link.label}
              href={subpage && link.href.startsWith('#') && link.href !== '#contact' ? `/IC27${link.href}` : link.href}
              onClick={() => setMenuOpen(false)}
            >
              {number}
              {link.label}
            </Link>
          )
        })}
        <Link href="/apply" className={styles.navApply} onClick={() => setMenuOpen(false)}>
          APPLY NOW
        </Link>
      </nav>

      <Link href="/apply" className={styles.applyTop}>
        APPLY NOW
      </Link>

      <button
        type="button"
        className={menuOpen ? `${styles.menuButton} ${styles.menuButtonOpen}` : styles.menuButton}
        aria-label={menuOpen ? 'Close menu' : 'Open menu'}
        aria-expanded={menuOpen}
        aria-controls="ic27-nav"
        onClick={() => setMenuOpen((open) => !open)}
      >
        <span />
        <span />
        <span />
      </button>
    </header>
  )
}
