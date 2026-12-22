import type { GetStaticPaths, GetStaticProps, NextPage } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import IC27Footer from '@/components/ic27/IC27Footer'
import IC27Header from '@/components/ic27/IC27Header'
import CustomHead from '@/components/utils/CustomHead'
import { ic27Councils } from '@/data/ic27'
import page from '@/styles/IC27.module.scss'
import styles from '@/styles/IC27Council.module.scss'

// Council pages (/IC27/press, /IC27/unhcr, /IC27/itu, /IC27/security-council).
// All of their content comes from ic27Councils in src/data/ic27.ts.

const STAR = "/image/png/IC'27/elements/star.png"

/** Reminder of missing content. Never shown on the live site. */
const Missing = ({ children }: { children: string }) =>
  process.env.NODE_ENV === 'development' ? <p className={styles.missing}>TO ADD: {children}</p> : null

const showEmpty = process.env.NODE_ENV === 'development'

const CouncilPage: NextPage<{ slug: string }> = ({ slug }) => {
  const council = ic27Councils.find((item) => item.slug === slug)!
  const others = ic27Councils.filter((item) => item.slug !== slug)
  const { topics, chairs, photos } = council

  return (
    <>
      <CustomHead title={`${council.fullName} | NIMUN'27`} description={council.description} />

      <main className={page.page}>
        <IC27Header subpage />

        {/* Hero */}
        <section className={styles.hero}>
          <div className={styles.heroCopy}>
            <Link href="/IC27#councils" className={styles.back}>
              <span aria-hidden="true">←</span> ALL COUNCILS
            </Link>
            <div className={styles.badges}>
              <b>{council.number}</b>
              {council.level && <span>{council.level}</span>}
            </div>
            <h1 className={council.name.length > 5 ? styles.longName : undefined}>
              {council.highlight ? council.name.replace(council.highlight, '') : council.name}
              {council.highlight && <b>{council.highlight}</b>}
            </h1>
            <p className={styles.fullName}>{council.fullName}</p>
            <p className={styles.description}>{council.description}</p>
            <ul className={styles.keywords}>
              {council.keywords.map((keyword) => (
                <li key={keyword}>{keyword}</li>
              ))}
            </ul>
          </div>

          <div className={styles.emblem}>
            {council.logo && (
              <span className={styles.emblemLogo}>
                <Image src={council.logo} alt={`${council.fullName} emblem`} fill priority sizes="(max-width: 900px) 60vw, 30vw" />
              </span>
            )}
            <span className={styles.emblemStar} aria-hidden="true">
              <Image src={STAR} alt="" fill sizes="64px" />
            </span>
          </div>
        </section>

        {/* Topics and study guide */}
        {(topics.length > 0 || council.studyGuideUrl || showEmpty) && (
          <section className={styles.section} aria-labelledby="council-topics">
            <h2 id="council-topics">
              ON THE <b>AGENDA</b>
            </h2>
            {topics.length > 0 ? (
              <ol className={styles.topics}>
                {topics.map((topic, index) => (
                  <li key={topic}>
                    <small aria-hidden="true">{String(index + 1).padStart(2, '0')}</small>
                    {topic}
                  </li>
                ))}
              </ol>
            ) : (
              <Missing>topics</Missing>
            )}
            {council.studyGuideUrl ? (
              <a href={council.studyGuideUrl} target="_blank" rel="noopener noreferrer" className={page.registerButton}>
                STUDY GUIDE
              </a>
            ) : (
              <Missing>study guide link</Missing>
            )}
          </section>
        )}

        {/* Chairs */}
        {(chairs.length > 0 || showEmpty) && (
          <section className={styles.section} aria-labelledby="council-chairs">
            <h2 id="council-chairs">
              THE <b>CHAIRS</b>
            </h2>
            {chairs.length > 0 ? (
              <div className={styles.chairs}>
                {chairs.map((chair) => (
                  <article className={styles.chair} key={chair.name}>
                    {chair.photo && (
                      <div className={styles.chairPhoto}>
                        <Image src={chair.photo} alt={chair.name} fill sizes="(max-width: 600px) 100vw, 380px" />
                      </div>
                    )}
                    <h3>{chair.name}</h3>
                    <p>{chair.role}</p>
                  </article>
                ))}
              </div>
            ) : (
              <Missing>chair names, roles and portraits</Missing>
            )}
          </section>
        )}

        {/* Photos */}
        {(photos.length > 0 || showEmpty) && (
          <section className={styles.section} aria-labelledby="council-photos">
            <h2 id="council-photos">
              COUNCIL IN <b>FOCUS</b>
            </h2>
            {photos.length > 0 ? (
              <div className={styles.photos}>
                {photos.map((photo) => (
                  <div className={styles.photo} key={photo.src}>
                    <Image src={photo.src} alt={photo.alt} fill sizes="(max-width: 900px) 100vw, 50vw" />
                  </div>
                ))}
              </div>
            ) : (
              <Missing>council photos</Missing>
            )}
          </section>
        )}

        {/* Other councils */}
        <section className={styles.section} aria-labelledby="other-councils">
          <h2 id="other-councils">
            OTHER <b>COUNCILS</b>
          </h2>
          <div className={styles.others}>
            {others.map((other) => (
              <Link href={`/IC27/${other.slug}`} className={styles.other} key={other.slug}>
                {other.logo && (
                  <span className={styles.otherLogo}>
                    <Image src={other.logo} alt="" fill sizes="72px" />
                  </span>
                )}
                <span>{other.name}</span>
              </Link>
            ))}
          </div>
        </section>

        <IC27Footer />
      </main>
    </>
  )
}

export const getStaticPaths: GetStaticPaths = () => ({
  paths: ic27Councils.map(({ slug }) => ({ params: { slug } })),
  fallback: false,
})

export const getStaticProps: GetStaticProps<{ slug: string }> = ({ params }) => ({
  props: { slug: String(params?.slug) },
})

export default CouncilPage
