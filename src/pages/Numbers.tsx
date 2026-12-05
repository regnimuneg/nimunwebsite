import Image from 'next/image'
import styles from '@/styles/Numbers.module.scss'

const Numbers = () => {
  return (
    <div className={styles.container}>
      <div className={styles.heroImageContainer}>
        <Image
          src="/image/png/NumbersGroup.png"
          alt="NIMUN Group"
          fill
          className={styles.heroImage}
          priority
        />
      </div>
      <h1 className={styles.heading}>By the Numbers</h1>

      {/* ///////////////////////////////// */}
      <div className={styles.descriptionContainer}>
        <Image src="/image/png/logobig.png" alt="NIMUN Logo" width={300} height={300} />
        <hr aria-hidden className={`${styles.muiDivider} ${styles.muiDividerVertical} ${styles.divider}`} />
        <p className={`${styles.muiBody1} ${styles.heading}`} style={{ textAlign: 'center' }}>
          NIMUN is a premier platform for diplomacy and international dialogue, bringing together
          students from across the globe to engage in meaningful discussions on pressing global
          issues. By fostering collaboration and cultural exchange, NIMUN equips the next generation
          of leaders with the skills and perspectives needed to navigate a complex world.
        </p>
      </div>

      {/* ///////////////////////////////// */}
      <div className={styles.annualConferencesContainer}>
        <hr aria-hidden className={`${styles.muiDivider} ${styles.sideDivider}`} />
        <h3 className={styles.muiH3}>NIMUN holds 2 annual conferences</h3>
        <hr aria-hidden className={`${styles.muiDivider} ${styles.sideDivider}`} />
      </div>
      <div className={styles.boxesContainer}>
        <div className={styles.box}>JUNIORS CONFERENCE</div>
        <div className={styles.box}>INTERNATIONAL CONFERENCE</div>
      </div>

      <div className={styles.detailsContainer}>
        <h3 className={styles.muiH3}> With Participants From</h3>
        <div className={`${styles.decorativeLine} ${styles.animateLine}`}></div>
        <br></br>

        <div className={styles.Statistics}>
          <hr aria-hidden className={`${styles.muiDivider} ${styles.StatDivider}`} />
          <p className={`${styles.muiBody1} ${styles.StatText}`}>
            NIMUN’s annual international conference is a celebration of diversity and diplomacy,
            welcoming participants from over 25 universities and 12 countries, including the UK,
            France, and Morocco. With delegates representing five continents, the conference offers
            a truly global experience, providing a space for young leaders to collaborate, debate,
            and propose innovative solutions to today’s challenges.{' '}
          </p>
          <div className={styles.StatItem}>
            <p className={`${styles.muiBody1} ${styles.StatNumber}`}>12</p>
            <p className={`${styles.muiBody1} ${styles.StatLabel}`}>Countries</p>
          </div>
          <Image src="/image/png/earth.png" alt="world" width={200} height={180} />
        </div>
        <div className={styles.Statistics}>
          <Image src="/image/png/building.png" alt="Building" width={200} height={180} />
          <div className={styles.StatItem}>
            <p className={`${styles.muiBody1} ${styles.StatNumber}`}>25+</p>
            <p className={`${styles.muiBody1} ${styles.StatLabel}`}>Universities</p>
          </div>
          <hr aria-hidden className={`${styles.muiDivider} ${styles.StatDivider}`} />
          <p className={`${styles.muiBody1} ${styles.StatText}`}>
            JNIMUN, our junior Model United Nations conference, is dedicated to empowering high
            school students from over 20 schools. Designed as an introduction to the world of
            diplomacy and global affairs, JNIMUN provides young participants with a unique
            opportunity to develop their public speaking, negotiation, and leadership skills in a
            dynamic and supportive environment.
          </p>
        </div>
      </div>
      {/* ///////////////////////////////// */}
      <Image
        src="/image/png/EgySkyl.png"
        alt="Skyline"
        width={2880}
        height={532}
        sizes="100vw"
        className={styles.skyline}
      />
    </div>
  )
}

export default Numbers
