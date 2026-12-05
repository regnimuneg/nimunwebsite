import styles from '@/styles/landing/Video.module.scss'
import Link from 'next/link'

export default function JuniorsFeature() {
  return (
    <section className={styles.featureSection} aria-labelledby="conference-title">
      <div className={styles.featureBand}>
        <div className={styles.copy}>
          <p className={styles.eyebrow}>International Conference</p>
          <h2 id="conference-title" className={styles.title}>
            OUR 8TH INTERNATIONAL CONFERENCE
          </h2>
          <p className={styles.text}>
            IC&apos;27 brings delegates together to set the standard: four councils, from the
            Security Council to the Press, and days of debate, diplomacy and leadership.
          </p>
        </div>
        <Link href="/IC27" className={styles.link}>
          DISCOVER IC&apos;27
        </Link>
      </div>
    </section>
  )
}
