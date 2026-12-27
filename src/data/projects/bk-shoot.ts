import { defineFlow, defineProject } from './schema'

export default defineProject({
  title: 'BK-Shoot',
  description: 'A sensor box for the basketball hoop that counts baskets and misses and shows the stats live on a phone.',
  tags: ['Arduino', 'C++', 'Android', 'Bluetooth'],
  link: 'https://github.com/omorros/bk-shoot',
  slug: 'bk-shoot',
  lastModified: '2026-12-25',
  category: 'personal',
  date: '2021-04',
  caseStudy: {
    videoUrl: '/images/bk-shoot/testing-crop.mp4',
    videoPoster: '/images/bk-shoot/testing-crop-poster.jpg',
    cardImage: { src: '/images/bk-shoot/card-first.jpg', alt: 'A player shooting in a sports hall, with the BK-Shoot stats on a tablet in the foreground' },
    cardFocus: 'center 35%',
    cardVideo: '/images/bk-shoot/card-once.mp4',
    cardVideoEnd: '/images/bk-shoot/card-last.jpg',
    photos: [
      { src: '/images/bk-shoot/breadboard.jpg', alt: 'An early breadboard prototype with its RGB LED glowing purple next to the Arduino and the Bluetooth module' },
      { src: '/images/bk-shoot/mounted-board.jpg', alt: 'The BK-Shoot electronics fixed to a board: an Arduino, a Bluetooth module, an infrared sensor and a breadboard' },
    ],
    screenshots: [
      { src: '/images/bk-shoot/01_setup_guide.jpg', alt: 'Seven photos of fitting BK-Shoot: the box of electronics, reaching up to the hoop, and the sensors fixed behind the rim' },
    ],
    story: {
      insight: 'A hoop that knows a basket from a miss.',
      facts: [
        { label: 'Stack', value: 'Arduino, C++, Bluetooth, MIT App Inventor, Android' },
      ],
      context:
        'Shooting practice comes down to two numbers, shots taken and shots made. On your own, nobody keeps that count for long. I built BK-Shoot at 15 as a school research project. It’s a box on the hoop that tells a basket from a miss and sends each shot to a phone, so the numbers are there while you’re still shooting.',
      flow: defineFlow({
        tones: {
          signal: { mark: 'dot' },
          shot: { mark: 'dot' },
          session: { mark: 'dot' },
        },
        nodes: [
          { id: 'vib', label: 'Vibration sensor', note: 'Feels the ball hit the rim', say: 'A vibration sensor feels the ball hit the rim, and an infrared sensor sees it drop through.', tone: 'signal', col: 0, row: 0 },
          { id: 'prox', label: 'Proximity sensor', note: 'Infrared, sees the ball go in', detail: 'under 15 cm', tone: 'signal', col: 0, row: 2 },
          { id: 'arduino', label: 'Arduino', note: 'Calls a basket or a miss', detail: 'C++', steps: ['rim hit, wait 1\u00a0s', 'ball seen, basket'], say: 'After a rim hit the Arduino waits one second for the ball. If it drops through it’s a basket, and if not it’s a miss.', tone: 'shot', col: 1, row: 1, focal: true },
          { id: 'bt', label: 'Bluetooth', note: 'An HC-05 sends one digit per shot', detail: 'HC-05 module', steps: ['2 for a basket', '1 for a miss'], say: 'The hoop sends the phone one digit over Bluetooth, and flashes green for a basket or red for a miss.', tone: 'shot', col: 2, row: 1 },
          { id: 'led', label: 'Light and buzzer', note: 'Green for a basket, red for a miss', tone: 'shot', col: 2, row: 2 },
          { id: 'app', label: 'Phone app', note: 'Made in MIT App Inventor', detail: 'Android', steps: ['counts each shot live', 'success rate'], live: 'Baskets: 13', say: 'An Android app made in MIT App Inventor counts each shot as it arrives.', tone: 'shot', col: 3, row: 1 },
          { id: 'history', label: 'Session history', note: 'Saved on the phone, by player', detail: 'TinyDB, CSV export', live: 'Training lasted: 01:06', say: 'Each session is saved on the phone with its player and shot type.', tone: 'session', col: 4, row: 1 },
        ],
        edges: [
          ['vib', 'arduino'],
          ['prox', 'arduino'],
          ['arduino', 'bt'],
          ['arduino', 'led'],
          ['bt', 'app'],
          ['app', 'history', 'session'],
        ],
      }),
      technical:
        'Neither sensor can call a shot alone. An infrared distance sensor at the rim sees a ball drop through but never sees a miss. A vibration sensor feels the ball hit the rim but can’t tell if it went in. So the Arduino waits one second after a rim hit. If the ball passes within 15 cm of the infrared sensor in that second it’s a basket, and if not it’s a miss. A clean shot counts as a basket straight away. A miss that touches nothing isn’t counted.',
    },
    awards: [
      {
        title: 'Honourable Mention - 12th Planter de Sondeigs i Experiments',
        description: 'Menció 4 in the 3rd and 4th ESO category on 28 May 2021, “for combining statistics, Big Data, artificial intelligence and programming with sport”.',
      },
      {
        title: 'Young Photonics Congress - ICFO',
        description: 'Took part with BK-Shoot on 12 April 2021 and received the congress diploma.',
      },
    ],
  },
})
