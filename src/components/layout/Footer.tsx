import { footer } from '@/data/footer'
import styles from '@/styles/layout/Footer.module.scss'

export default function Footer() {
  return (
    <>
      <div className={styles.footer}>
        <div className={styles.copyrights}>
          <span className={styles.name} />
          <span className={styles.container}>{footer.text}</span>
        </div>
      </div>
    </>
  )
}
