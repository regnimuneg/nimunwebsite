import Image from 'next/image'
import { MdMenu } from 'react-icons/md'
import Menu from '@/components/layout/Menu'
import { useRouter } from 'next/router'
import useWindowSize from '@/lib/useWindowSize'
import styles from '@/styles/layout/Header.module.scss'
import React, { useState } from 'react'
import { createPortal } from 'react-dom'
import Link from 'next/link'

function RightSideElements() {
  return (
    <div className={styles.rightSideContainer}>
      <Link href="/apply" className={styles.applyButton}>
        APPLY NOW
      </Link>
    </div>
  )
}

export default function Header(): JSX.Element {
  const containerRef = React.useRef<HTMLDivElement>(null)
  const isMobile = useWindowSize(1050) // Tablet and mobile breakpoint
  // Keep track of scroll state for potential minor adjustments (e.g., shadow), even if background stays transparent
  const [isScrolling, setIsScrolling] = React.useState(false)
  const [drawerOpen, setDrawerOpen] = useState(false)
  // The drawer is portalled to <body> (like the old MUI Drawer) so the header's
  // backdrop-filter/transform can't trap its position: fixed.
  const [portalReady, setPortalReady] = useState(false)
  React.useEffect(() => setPortalReady(true), [])
  const router = useRouter()
  const [isHomePage, setIsHomePage] = useState(false)

  React.useEffect(() => {
    setIsHomePage(router.pathname === '/')
  }, [router.pathname])

  React.useEffect(() => {
    const handleScroll = () => {
      setIsScrolling(window.scrollY > 50)
    }
    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  const handleLogoClick = (e: React.MouseEvent) => {
    if (isHomePage) {
      e.preventDefault()
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  // Lock page scroll and allow Escape to close while the mobile drawer is open
  React.useEffect(() => {
    if (!drawerOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawerOpen(false)
    }
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = ''
      window.removeEventListener('keydown', onKey)
    }
  }, [drawerOpen])

  return (
    <>
      {/* Apply stick class based on scroll, but SCSS will control appearance */}
      <header className={`${styles.header} ${isScrolling ? styles.stick : ''}`} ref={containerRef}>
        <div className={styles.fix}>
          {/* Left side container: Logo + Main Nav */}
          <div className={styles.leftSideContainer}>
            <a
              href={isHomePage ? '#top' : '/'}
              onClick={handleLogoClick}
              className={styles.logoWrapper}
              aria-label="Nile International Model United Nations Home"
            >
              <Image
                src="/image/png/logo_white.png"
                alt="NIMUN Logo"
                width={100}
                height={100}
                className={styles.headerLogo}
                priority
              />
              <div className={styles.logoTextWrapper}>
                <span className={styles.brandTitle}>NIMUN</span>
                <span className={styles.brandSubtitle}>
                  Nile International Model United Nations
                </span>
              </div>
            </a>
            {/* Render Menu component only on desktop, directly after logo */}
            {!isMobile && <Menu />}
          </div>

          {/* Right side elements / Mobile hamburger */}
          {isMobile ? (
            <>
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                className={styles.hamburgerButton}
                aria-label="Open menu"
                aria-expanded={drawerOpen}
              >
                <MdMenu size={24} aria-hidden />
              </button>
              {portalReady &&
                createPortal(
                  <div
                    className={`${styles.drawerRoot} ${drawerOpen ? styles.drawerOpen : ''}`}
                    aria-hidden={!drawerOpen}
                  >
                    <div className={styles.drawerBackdrop} onClick={() => setDrawerOpen(false)} />
                    <div
                      className={styles.drawerPaper}
                      role="dialog"
                      aria-modal="true"
                      aria-label="Navigation menu"
                    >
                      <div className={styles.drawerContent}>
                        <button
                          type="button"
                          className={styles.backButton}
                          onClick={() => setDrawerOpen(false)}
                        >
                          ← Back
                        </button>
                        <Menu onNavigate={() => setDrawerOpen(false)} />
                        <RightSideElements />
                      </div>
                    </div>
                  </div>,
                  document.body
                )}
            </>
          ) : (
            // Render RightSideElements directly on desktop
            <RightSideElements />
          )}
        </div>
      </header>
    </>
  )
}
