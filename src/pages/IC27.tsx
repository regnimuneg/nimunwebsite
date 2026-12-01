import type { NextPage } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useState, useSyncExternalStore } from 'react'
import { FaEnvelope, FaFacebook, FaInstagram, FaLinkedin, FaMapMarkerAlt, FaPhoneAlt } from 'react-icons/fa'
import CustomHead from '@/components/utils/CustomHead'
import styles from '@/styles/IC27.module.scss'
import { TBA, ic27Contact, ic27Councils, ic27Faqs, ic27Packages } from '@/data/ic27'
import { IC27_WAVES, formatWaveDate, getActiveWave } from '@/lib/ic27Waves'

const SITE_URL = 'https://nimuneg.org'
const PAGE_DESCRIPTION =
  "Join NIMUN'27, the Nile International Model United Nations conference in Egypt. Explore the councils, registration waves and international delegate packages, and apply now."
const SHARE_IMAGE = `${SITE_URL}/image/png/IC%2727/images/web/impact-delegate.jpg`

const IMG = "/image/png/IC'27"
const STAR = `${IMG}/elements/star.png`
const STAMP = `${IMG}/elements/blue stamp.png`
const ARC = `${IMG}/elements/Layer 25 copy.png`

const navLinks = [
  { href: '/', label: 'HOME' },
  { href: '/MissionHistory', label: 'ABOUT US' },
  { href: '#councils', label: 'COUNCILS' },
  { href: '#packages', label: 'PACKAGES' },
  { href: '#faq', label: 'FAQ' },
  { href: '#contact', label: 'CONTACT' },
  { href: 'https://portal.nimuneg.org', label: 'PORTAL', external: true },
]

const features = [
  {
    icon: `${IMG}/elements/icon-globe.png`,
    number: '01',
    topTitle: 'LEARN',
    bottomTitle: 'DIPLOMACY',
    copy: 'GAIN A DEEPER UNDERSTANDING OF GLOBAL ISSUES AND HOW TO APPROACH THEM COLLABORATIVELY.',
  },
  {
    icon: `${IMG}/elements/icon-people.png`,
    number: '02',
    topTitle: 'FIND YOUR',
    bottomTitle: 'VOICE',
    copy: 'DEVELOP CRITICAL THINKING, PUBLIC SPEAKING, AND NEGOTIATION SKILLS IN A SUPPORTIVE ENVIRONMENT.',
  },
  {
    icon: `${IMG}/elements/icon-bulb.png`,
    number: '03',
    topTitle: 'LEAD WITH',
    bottomTitle: 'PURPOSE',
    copy: 'BE PART OF A COMMUNITY COMMITTED TO CREATING POSITIVE CHANGE BEYOND THE CONFERENCE.',
  },
]

/** Sizes the outlined council mark to fill its box (cqi = % of the box width) */
const markSize = (mark: string) => `${mark.length <= 2 ? 34 : mark.length === 3 ? 24 : 15.5}cqi`

const noopSubscribe = () => () => {}

const egp = (amount: number) => `${amount.toLocaleString('en-US')} EGP`

/** Renders a name with one word in blue, e.g. SECURITY <b>COUNCIL</b> */
const Highlighted = ({ text, highlight }: { text: string; highlight?: string }) => {
  if (!highlight) return <>{text}</>
  const parts = text.split(highlight)
  return (
    <>
      {parts[0]}
      <b>{highlight}</b>
      {parts.slice(1).join(highlight)}
    </>
  )
}

const IC27: NextPage = () => {
  const [selectedPackage, setSelectedPackage] = useState(ic27Packages[0]!.tab)
  const [menuOpen, setMenuOpen] = useState(false)
  const [openFaq, setOpenFaq] = useState<number | null>(0)
  // Read in the browser only (null on the server) so both render the same HTML
  const activeWave = useSyncExternalStore(
    noopSubscribe,
    () => getActiveWave()?.name ?? 'closed',
    () => null
  )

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

  const packageCards = ic27Packages.find((group) => group.tab === selectedPackage)?.cards ?? []

  return (
    <>
      <CustomHead
        title="NIMUN'27 | Nile International Model United Nations"
        description={PAGE_DESCRIPTION}
        image={SHARE_IMAGE}
        twitterCardType="summary_large_image"
      />

      <main className={styles.page}>
        {/* Top navigation */}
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
                <Link key={link.label} href={link.href} onClick={() => setMenuOpen(false)}>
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

        {/* Hero */}
        <section className={styles.hero}>
          <span className={styles.heroCornerBL} aria-hidden="true" />
          <span className={styles.heroCornerBR} aria-hidden="true" />

          <div className={styles.heroCopy}>
            <p className={styles.heroEyebrow}>NILE INTERNATIONAL MODEL UNITED NATIONS</p>
            <h1>
              <span>NIMUN</span>
              <b>&apos;27</b>
            </h1>
            <h2>
              SETTING THE
              <br />
              STANDARD
            </h2>
            <p className={styles.heroLead}>
              WHERE DIPLOMACY MEETS THE NEXT GENERATION OF GLOBAL LEADERS.
            </p>
            <div className={styles.heroActions}>
              <Link href="/apply" className={styles.registerButton}>
                REGISTER NOW
              </Link>
              <a href="#councils" className={styles.ghostButton}>
                EXPLORE COUNCILS
              </a>
              <span className={styles.blueSparkle} aria-hidden="true">
                <Image src={STAR} alt="" fill sizes="120px" />
              </span>
            </div>
          </div>

          <div className={styles.heroVisual}>
            <div className={styles.blueBurst} aria-hidden="true">
              <Image src={`${IMG}/elements/Deep Blue Eight-Point Starburst.png`} alt="" fill sizes="(max-width: 900px) 70vw, 390px" />
            </div>
            <div className={styles.heroPhoto}>
              <Image
                src={`${IMG}/images/WhatsApp Image 2026-09-29 at 3.28.54 PM.jpeg`}
                alt="Delegates raising their placards during a NIMUN session"
                fill
                priority
                sizes="(max-width: 900px) 100vw, 48vw"
                className={styles.heroImage}
              />
            </div>
            <div className={styles.heroLogo}>
              <Image src={STAMP} alt="NIMUN'27 Setting the Standard emblem" fill sizes="200px" className={styles.roundLogo} />
            </div>
          </div>
        </section>

        {/* About and feature cards */}
        <section className={styles.aboutSection}>
          <div className={styles.aboutTop}>
            <div className={styles.aboutPhoto}>
              <Image
                src={`${IMG}/images/web/about-speaker.jpg`}
                alt="A speaker addressing a NIMUN session"
                fill
                sizes="(max-width: 900px) 100vw, 24vw"
                className={styles.aboutImage}
              />
            </div>

            <div className={styles.aboutRight}>
              <div className={styles.sectionKicker}>
                <span>ABOUT NIMUN</span>
                <i aria-hidden="true" />
              </div>
              <h2 className={styles.aboutTitle}>
                MORE THAN
                <br />A <b>CONFERENCE</b>
              </h2>
              <p className={styles.aboutCopy}>
                NIMUN BRINGS STUDENTS TOGETHER TO DEBATE REAL GLOBAL ISSUES, DRAFT RESOLUTIONS AND
                REPRESENT NATIONS, THE SAME WAY THE UNITED NATIONS DOES.
              </p>
            </div>
          </div>

          <div className={styles.features} aria-label="What you can gain">
            <span className={styles.featuresSparkle} aria-hidden="true">
              <Image src={STAR} alt="" fill sizes="86px" />
            </span>
            {features.map((feature) => (
              <article className={styles.feature} key={feature.number}>
                <div className={styles.featureTop}>
                  <Image src={feature.icon} alt="" width={56} height={56} className={styles.featureIcon} />
                  <span>{feature.number}</span>
                </div>
                <h3>
                  {feature.topTitle}
                  <br />
                  <b>{feature.bottomTitle}</b>
                </h3>
                <p>{feature.copy}</p>
              </article>
            ))}
          </div>
        </section>

        {/* Councils */}
        <section id="councils" className={styles.councils}>
          <div className={styles.sectionHeading}>
            <div className={styles.sectionKicker}>
              <span>COUNCILS</span>
              <i aria-hidden="true" />
            </div>
            <h2>
              EXPLORE THE <b>COUNCILS</b>
            </h2>
            <span className={styles.headingCorner} aria-hidden="true" />
          </div>

          <div className={styles.councilGrid}>
            {ic27Councils.map((council) => (
              <article className={styles.councilCard} key={council.number}>
                <header className={styles.councilTitle}>
                  <b>{council.number}</b>
                  <h3>
                    <Highlighted text={council.name} highlight={council.highlight} />
                  </h3>
                </header>

                <div className={styles.councilMark} aria-hidden="true">
                  <span className={styles.councilMarkText} style={{ fontSize: markSize(council.mark) }}>
                    {council.mark}
                  </span>
                  <span className={styles.councilMarkStar}>
                    <Image src={STAR} alt="" fill sizes="40px" />
                  </span>
                </div>

                <p className={styles.councilFullName}>{council.fullName}</p>

                <dl className={styles.councilInfo}>
                  <div>
                    <dt>TOPIC</dt>
                    <dd className={council.topic === TBA ? styles.tba : undefined}>{council.topic}</dd>
                  </div>
                  <div>
                    <dt>CHAIRS</dt>
                    <dd className={council.chairs === TBA ? styles.tba : undefined}>{council.chairs}</dd>
                  </div>
                </dl>

                {council.studyGuideUrl ? (
                  <a href={council.studyGuideUrl} target="_blank" rel="noopener noreferrer" className={styles.councilGuide}>
                    STUDY GUIDE
                  </a>
                ) : (
                  <span className={`${styles.councilGuide} ${styles.councilGuideDisabled}`}>STUDY GUIDE SOON</span>
                )}
              </article>
            ))}
          </div>
        </section>

        {/* Local registration waves */}
        <section id="waves" className={styles.waves} aria-labelledby="ic27-waves-title">
          <div className={styles.wavesIntro}>
            <div className={styles.sectionKicker}>
              <span>LOCAL DELEGATES</span>
              <i aria-hidden="true" />
            </div>
            <h2 id="ic27-waves-title">
              REGISTRATION <b>WAVES</b>
            </h2>
            <p>
              THE EARLIER YOU REGISTER, THE LESS YOU PAY. SECURE YOUR SEAT WITH A DEPOSIT AND PAY THE
              REST BEFORE YOUR WAVE CLOSES.
            </p>
            <Link href="/apply" className={styles.registerButton}>
              APPLY NOW
            </Link>
          </div>

          <ol className={styles.waveList}>
            {IC27_WAVES.map((wave, index) => {
              const isActive = activeWave === wave.name
              const isPast =
                activeWave === 'closed' ||
                (activeWave !== null && IC27_WAVES.findIndex((w) => w.name === activeWave) > index)
              return (
                <li
                  key={wave.name}
                  className={[styles.wave, isActive && styles.waveActive, isPast && styles.wavePast]
                    .filter(Boolean)
                    .join(' ')}
                >
                  <div className={styles.waveHead}>
                    <span>{wave.name.toUpperCase()}</span>
                    {isActive && <em>OPEN NOW</em>}
                    {isPast && <em>CLOSED</em>}
                  </div>
                  <strong>
                    {wave.fullPayment.toLocaleString('en-US')}
                    <small>EGP</small>
                  </strong>
                  <p>DEPOSIT {egp(wave.deposit)}</p>
                  <p className={styles.waveDeadline}>UNTIL {formatWaveDate(wave.deadline).toUpperCase()}</p>
                </li>
              )
            })}
          </ol>
        </section>

        {/* Impact CTA */}
        <section className={styles.impact}>
          <div className={styles.impactPhoto}>
            <Image
              src={`${IMG}/images/web/impact-delegate.jpg`}
              alt="A delegate smiling during a NIMUN session"
              fill
              sizes="(max-width: 900px) 100vw, 27vw"
              className={styles.impactImage}
            />
          </div>

          <div className={styles.impactSetting}>
            <span className={styles.whiteSparkle} aria-hidden="true">
              <Image src={STAR} alt="" fill sizes="80px" />
            </span>
            <div className={styles.settingTextBox}>
              <span className={styles.settingRule} aria-hidden="true" />
              <p>
                SETTING
                <br />
                THE
                <br />
                STANDARD
              </p>
              <span className={styles.settingRule} aria-hidden="true" />
            </div>
            <span className={styles.whiteSwish} aria-hidden="true">
              <Image src={`${IMG}/elements/element_F3ECE4_transparent.png`} alt="" fill sizes="160px" />
            </span>
          </div>

          <div className={styles.impactCopy}>
            <p className={styles.impactKicker}>BE A PART OF NIMUN</p>
            <h2>
              READY TO MAKE AN <b>IMPACT?</b>
            </h2>
            <p className={styles.impactLead}>JOIN A DIVERSE COMMUNITY OF STUDENTS, LEADERS AND CHANGE-MAKERS.</p>
            <Link href="/apply" className={styles.registerButton}>
              APPLY NOW
            </Link>
            <span className={styles.blueSwish} aria-hidden="true">
              <Image src={ARC} alt="" fill sizes="200px" />
            </span>
          </div>
        </section>

        {/* International packages */}
        <section id="packages" className={styles.packages}>
          <div className={styles.packagesHeading}>
            <span className={styles.packagesSparkleTop} aria-hidden="true">
              <Image src={STAR} alt="" fill sizes="44px" />
            </span>
            <p>CHOOSE YOUR EXPERIENCE</p>
            <h2>
              INTERNATIONAL <b>PACKAGES</b>
            </h2>
          </div>

          <div className={styles.packageTabs} role="tablist" aria-label="International package type">
            {ic27Packages.map(({ tab }) => (
              <button
                type="button"
                role="tab"
                id={`ic27-tab-${tab}`}
                aria-selected={selectedPackage === tab}
                aria-controls="ic27-package-panel"
                className={selectedPackage === tab ? `${styles.packageTab} ${styles.packageTabActive}` : styles.packageTab}
                key={tab}
                onClick={() => setSelectedPackage(tab)}
              >
                {tab}
              </button>
            ))}
          </div>

          <div
            id="ic27-package-panel"
            role="tabpanel"
            aria-labelledby={`ic27-tab-${selectedPackage}`}
            className={styles.packageCards}
            data-count={packageCards.length}
          >
            {packageCards.map((card) => (
              <article className={styles.packageCard} key={`${selectedPackage}-${card.room}`}>
                <div className={styles.packageCardLabel}>{card.room}</div>
                <div className={styles.packageCardContent}>
                  <p className={styles.packageNote}>{card.note}</p>
                  <strong>{card.price}</strong>
                  <p className={styles.perDelegate}>{card.perDelegate ?? ' '}</p>
                  <ul className={styles.packageBenefits}>
                    {card.benefits.map((benefit) => (
                      <li key={benefit}>{benefit}</li>
                    ))}
                  </ul>
                  <Link href="/apply" className={styles.packageApply}>
                    APPLY
                  </Link>
                </div>
              </article>
            ))}
          </div>

          <p className={styles.packagesNote}>
            PRICES IN USD. NOT SURE WHAT &ldquo;OUTINGS&rdquo; COVER OR HOW TO PAY?{' '}
            <a href="#faq">SEE THE FAQ</a>
          </p>
        </section>

        {/* FAQ */}
        <section id="faq" className={styles.faq} aria-labelledby="ic27-faq-title">
          <div className={styles.faqIntro}>
            <div className={styles.sectionKicker}>
              <span>FAQ</span>
              <i aria-hidden="true" />
            </div>
            <h2 id="ic27-faq-title">
              GOOD TO <b>KNOW</b>
            </h2>
            <p>
              STILL HAVE A QUESTION? EMAIL{' '}
              <a href={`mailto:${ic27Contact.email}`}>{ic27Contact.email.toUpperCase()}</a>
            </p>
          </div>
          <div className={styles.faqList}>
            {ic27Faqs.map((faq, index) => {
              const isOpen = openFaq === index
              return (
                <div className={isOpen ? `${styles.faqItem} ${styles.faqItemOpen}` : styles.faqItem} key={faq.question}>
                  <h3>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={`ic27-faq-${index}`}
                      onClick={() => setOpenFaq(isOpen ? null : index)}
                    >
                      <small>{String(index + 1).padStart(2, '0')}</small>
                      <span>{faq.question}</span>
                      <b aria-hidden="true">{isOpen ? '−' : '+'}</b>
                    </button>
                  </h3>
                  <p id={`ic27-faq-${index}`} hidden={!isOpen}>
                    {faq.answer}
                  </p>
                </div>
              )
            })}
          </div>
        </section>

        {/* Footer */}
        <footer id="contact" className={styles.footer}>
          <div className={styles.footerCta}>
            <h2>
              SEE YOU AT <b>NIMUN&apos;27</b>
            </h2>
            <Link href="/apply" className={styles.footerApply}>
              APPLY NOW
            </Link>
            <span className={styles.footerStamp} aria-hidden="true">
              <Image src={STAMP} alt="" fill sizes="220px" />
            </span>
          </div>

          <div className={styles.footerGrid}>
            <div className={styles.footerBrand}>
              <Link href="/" className={styles.footerLogo}>
                NIMUN<b>27</b>
              </Link>
              <p>NILE INTERNATIONAL MODEL UNITED NATIONS</p>
              <div className={styles.footerSocials}>
                <a href={ic27Contact.instagram} target="_blank" rel="noopener noreferrer" aria-label="NIMUN on Instagram">
                  <FaInstagram />
                </a>
                <a href={ic27Contact.linkedin} target="_blank" rel="noopener noreferrer" aria-label="NIMUN on LinkedIn">
                  <FaLinkedin />
                </a>
                <a href={ic27Contact.facebook} target="_blank" rel="noopener noreferrer" aria-label="NIMUN on Facebook">
                  <FaFacebook />
                </a>
              </div>
            </div>

            <nav className={styles.footerLinks} aria-label="Footer">
              <span>EXPLORE</span>
              <Link href="/">HOME</Link>
              <Link href="/MissionHistory">ABOUT US</Link>
              <Link href="/hierarchy">OUR TEAM</Link>
              <Link href="/Archives">ARCHIVES</Link>
              <Link href="/merch">MERCH</Link>
              <a href="https://portal.nimuneg.org" target="_blank" rel="noopener noreferrer">
                PORTAL
              </a>
            </nav>

            <address className={styles.footerContact}>
              <span>CONTACT</span>
              <a href={ic27Contact.phoneHref}>
                <FaPhoneAlt aria-hidden="true" />
                {ic27Contact.phone}
              </a>
              <a href={`mailto:${ic27Contact.email}`}>
                <FaEnvelope aria-hidden="true" />
                {ic27Contact.email}
              </a>
              <p>
                <FaMapMarkerAlt aria-hidden="true" />
                {ic27Contact.address}
              </p>
            </address>
          </div>

          <p className={styles.footerCopy}>© {new Date().getFullYear()} NIMUN. ALL RIGHTS RESERVED.</p>
        </footer>
      </main>
    </>
  )
}

export default IC27
