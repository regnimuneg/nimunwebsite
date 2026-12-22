import Link from 'next/link'
import { FaEnvelope, FaFacebook, FaInstagram, FaLinkedin, FaMapMarkerAlt, FaPhoneAlt } from 'react-icons/fa'
import { ic27Contact } from '@/data/ic27'
import styles from '@/styles/IC27.module.scss'

export default function IC27Footer() {
  return (
    <footer id="contact" className={styles.footer}>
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
  )
}
