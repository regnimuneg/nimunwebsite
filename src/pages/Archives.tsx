import React, { useRef, useState } from 'react'
import styles from '@/styles/Archives.module.scss'
import Image from 'next/image'

interface Council {
  name: string
  fullName: string
  image: string
  topics?: string[]
  description?: string
  guide?: string
}

interface Conference {
  label: string
  councils: Council[]
}

const conferences: Conference[] = [
  {
    label: 'IC4',
    councils: [
      {
        name: 'ICJ',
        fullName: 'International Court of Justice',
        image: '/image/png/archives/archive-01.jpg',
        topics: [
          'Application of the International Convention on the Elimination of All Forms of Racial Discrimination (Armenia v. Azerbaijan)',
        ],
      },
      {
        name: 'UNSC',
        fullName: 'United Nations Security Council',
        image: '/image/png/archives/archive-03.jpg',
        topics: [
          'The Russian Threats to the Administrative-Territorial Units of the Left Bank of the Dniester',
          'Advancing Towards Complete Nuclear Disarmament',
        ],
      },
      {
        name: 'CCPCJ',
        fullName: 'Commission on Crime Prevention and Criminal Justice',
        image: '/image/png/archives/archive-05.jpg',
        topics: [
          'Prevention of Cybercrimes and Illicit Uses of the Internet',
          'Criminal Justice System Reform',
        ],
      },
      {
        name: 'SOCHUM',
        fullName: 'Social, Humanitarian and Cultural Committee',
        image: '/image/png/archives/archive-06.jpg',
        topics: [
          'State Repression and Political Order',
          'The Departure of Human Capital from Developing Countries',
        ],
      },
      {
        name: 'WHO',
        fullName: 'World Health Organization',
        image: '/image/png/archives/archive-07.jpg',
        topics: ['Bettering Medical Services in Combat Areas', 'Boosting Global Mental Health Care'],
      },
    ],
  },
  {
    label: 'IC5',
    councils: [
      {
        name: 'UNSC',
        fullName: 'United Nations Security Council',
        image: '/image/png/archives/archive-09.jpg',
        topics: [
          'Preventing Further Atrocities through International Intervention in the Congolese Genocide',
          'Addressing Israeli Operations in the Occupied Palestinian Territories Amidst Escalating Tensions in the Gaza Strip and the West Bank',
        ],
        guide: 'https://drive.google.com/file/d/1xBCSoMHRBiMizJZThmbAzqkzylsN0Ci0/view',
      },
      {
        name: 'UNPFII',
        fullName: 'United Nations Permanent Forum on Indigenous Issues',
        image: '/image/png/archives/archive-10.jpg',
        topics: [
          'The Role of States in the Enrichment, Preservation, and Social Inclusivity of Indigenous People and Their Culture',
          "Examining the Effects of State Policies on Indigenous People's Rights to Self-Determination in Cameroon",
        ],
        guide: 'https://drive.google.com/file/d/1nKbKLcx-6dvZCSQns-Fbmc5S30HVRHFJ/view',
      },
      {
        name: 'UNHCR',
        fullName: 'United Nations High Commissioner for Refugees',
        image: '/image/png/archives/archive-11.jpg',
        topics: [
          'Addressing the Multifaceted Challenges of the Global Refugee Crisis and Safeguarding Refugee Rights',
          'Protection of Internally Displaced Persons Within the African Region',
        ],
        guide: 'https://drive.google.com/file/d/1GVOOdo-b5pHwrc2GVNjk9IHI1WSdQIro/view',
      },
    ],
  },
  {
    label: 'IC6',
    councils: [
      {
        name: 'UNSC',
        fullName: 'United Nations Security Council',
        image: '/image/png/archives/archive-04.jpg',
        topics: [
          "The Threat of Terrorism and Secessionism to Somalia's Sovereignty and Stability",
          'Reviewing the Role of UN Peacekeeping Operations (PKOs)',
        ],
        guide: 'https://drive.google.com/file/d/1yJKfyQge-1Nl2HTYhMDmwdAeqZ8rZpV7/view',
      },
      {
        name: 'ITU',
        fullName: 'International Telecommunication Union',
        image: '/image/png/archives/archive-12.jpg',
        topics: [
          'Addressing the Rising Threats of the Cyber Arms Industry',
          'Advancing Global Internet Neutrality During Times of Political Turmoil',
        ],
        guide: 'https://drive.google.com/file/d/1vAikM9jl1NwE3IPxSs3ZnXz3tlzq5GE3/view',
      },
      {
        name: 'OHCHR',
        fullName: 'Office of the High Commissioner for Human Rights',
        image: '/image/png/archives/archive-13.jpg',
        topics: [
          'Addressing Humanitarian Emergencies in Times of Conflict and the Well-Being of Affected Populations',
          'The Evolving Landscape of State Surveillance and Privacy Rights',
        ],
        guide: 'https://drive.google.com/file/d/1My7Sw_HYNKNp0By_edMA7rZpnqvjZQLC/view',
      },
    ],
  },
  {
    label: 'IC7',
    councils: [
      {
        name: 'ICJ',
        fullName: 'International Court of Justice',
        image: '/image/png/archives/archive-08.jpg',
        topics: [
          'Sudan v. UAE: Application of the Convention on the Prevention and Punishment of the Crime of Genocide in Sudan',
        ],
        guide: '/docs/IC7_ICJ_BGP.pdf',
      },
      {
        name: 'HRC',
        fullName: 'United Nations Human Rights Council',
        image: '/image/png/archives/archive-05.jpg',
        topics: [
          'Addressing the Surge in Humanitarian Crises Caused by Migrants',
          'Exploring the Humanitarian Implications Caused by Militias',
        ],
        guide: '/docs/IC7_HRC_BGP.pdf',
      },
      {
        name: 'DISEC',
        fullName: 'Disarmament and International Security Committee',
        image: '/image/png/archives/archive-13.jpg',
        topics: ['Unconventional Warfare', 'The Demilitarization of the Arctic'],
        guide: '/docs/IC7_DISEC_BGP.pdf',
      },
    ],
  },
]

const topicLetter = (index: number) => String.fromCharCode(65 + index)

const CouncilCard = ({ council }: { council: Council }) => (
  <article className={styles.imageCard}>
    <div className={styles.imageWrapper}>
      <Image
        src={council.image}
        alt={`${council.name} session`}
        fill
        sizes="(max-width: 640px) 100vw, (max-width: 1200px) 50vw, 560px"
        quality={75}
        className={styles.conferenceImage}
      />
    </div>
    <div className={styles.cardContent}>
      <h3>{council.name}</h3>
      <p className={styles.fullName}>{council.fullName}</p>
      {council.topics && (
        <ol>
          {council.topics.map((topic, i) => (
            <li key={topic}>
              <b>Topic {topicLetter(i)}:</b> {topic}
            </li>
          ))}
        </ol>
      )}
      {council.description && <p className={styles.description}>{council.description}</p>}
      {council.guide && (
        <div className={styles.links}>
          <a href={council.guide} target="_blank" rel="noopener noreferrer">
            View Background Guide
          </a>
        </div>
      )}
    </div>
  </article>
)

const ConferenceArchives = () => {
  const [selectedTab, setSelectedTab] = useState(conferences.length - 1)
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([])

  // Arrow keys move between tabs (WAI-ARIA tabs pattern)
  const handleTabKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    const last = conferences.length - 1
    let next = -1
    if (e.key === 'ArrowRight') next = index === last ? 0 : index + 1
    else if (e.key === 'ArrowLeft') next = index === 0 ? last : index - 1
    else if (e.key === 'Home') next = 0
    else if (e.key === 'End') next = last
    if (next === -1) return
    e.preventDefault()
    setSelectedTab(next)
    tabRefs.current[next]?.focus()
  }

  return (
    <div className={styles.container} id="Archives">
      {/* Header */}
      <div className={styles.header}>
        <h1 className={styles.title}>Conference Archives</h1>
        <div className={styles.mainPicContainer}>
          <Image
            src="/image/png/archives/archive-02.jpg"
            alt="Delegates in session at a NIMUN conference"
            fill
            priority
            sizes="(max-width: 1200px) 100vw, 1100px"
            className={styles.mainPic}
          />
        </div>
      </div>

      {/* Tabs */}
      <div className={styles.tabsContainer}>
        <div role="tablist" aria-label="conference archives tabs" className={styles.tabs}>
          {conferences.map((conf, i) => (
            <button
              key={conf.label}
              ref={(el) => {
                tabRefs.current[i] = el
              }}
              type="button"
              role="tab"
              id={`conference-tab-${i}`}
              aria-controls={`conference-tabpanel-${i}`}
              aria-selected={selectedTab === i}
              tabIndex={selectedTab === i ? 0 : -1}
              className={`${styles.tab} ${selectedTab === i ? styles.tabSelected : ''}`}
              onClick={() => setSelectedTab(i)}
              onKeyDown={(e) => handleTabKeyDown(e, i)}
            >
              {conf.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tab Panels */}
      {conferences.map((conf, i) => (
        <div
          key={conf.label}
          role="tabpanel"
          hidden={selectedTab !== i}
          id={`conference-tabpanel-${i}`}
          aria-labelledby={`conference-tab-${i}`}
        >
          {selectedTab === i && (
            <div className={styles.conferenceContent}>
              <div className={styles.gridContainer}>
                {conf.councils.map((council) => (
                  <CouncilCard key={council.name} council={council} />
                ))}
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  )
}

export default ConferenceArchives
