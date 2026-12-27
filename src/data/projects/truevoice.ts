import { defineFlow, defineProject } from './schema'

export default defineProject({
  title: 'TrueVoice',
  description: 'A platform that listens during medical consultations and flags when a patient sounds worse than their words say.',
  tags: ['TypeScript', 'Next.js', 'Python', 'Claude API'],
  link: 'https://github.com/omorros/TrueVoice',
  slug: 'truevoice',
  lastModified: '2026-12-25',
  category: 'hackathon',
  event: 'Voice AI Hack · London',
  date: '2026-04-18',
  caseStudy: {
    thumbnail: { src: '/images/truevoice/team-check.jpg', alt: 'The TrueVoice team holding the £1,500 Voice AI Hack winner’s cheque' },
    cardImage: { src: '/images/truevoice/team-check.jpg', alt: 'The TrueVoice team holding the £1,500 Voice AI Hack winner’s cheque' },
    photos: [
      { src: '/images/truevoice/presenting.jpg', alt: 'The TrueVoice team presenting to the room at Voice AI Hack' },
      { src: '/images/truevoice/credits.jpg', alt: 'The winner’s cheque on the floor next to a card for prize credits' },
    ],
    story: {
      insight: "Patients minimise. Voices don't.",
      facts: [
        { label: 'Stack', value: 'Python, FastAPI, WebRTC, Next.js, Claude' },
      ],
      context:
        'People often tell their doctor they’re fine when they’re not. In a [UK study of 190 patients](https://doi.org/10.1093/fampra/cmy023), more than 1 in 5 appointments ended without the patient mentioning a symptom they’d planned to bring up. TrueVoice listens to what the patient says and how their voice sounds, and tells the doctor when the two don’t match.',
      walkthrough: {
        name: 'TrueVoice',
        note: 'That’s us in the call, from the hackathon. The words and scores are made up for the demo.',
        steps: [
          {
            title: 'Start the appointment',
            text: 'It works over a video call, or with one laptop on the desk.',
            image: { src: '/images/truevoice/screen-start.jpg', alt: 'TrueVoice start screen with a button for a video call and one for an in-person appointment' },
            points: [
              { text: 'Patient and doctor on their own devices', at: [26, 74] },
              { text: 'Both in the same room', at: [74, 74] },
            ],
          },
          {
            title: 'It listens during the call',
            text: 'They talk on a video call we built ourselves, and the words and the voice both come in live.',
            image: { src: '/images/truevoice/call-words.jpg', alt: 'The doctor’s live screen with the video call, the patient saying “I’m fine, honestly” and voice scores where fatigue and sleep issues are in red' },
            points: [
              { text: 'Our own video call, made with WebRTC', at: [73.2, 13] },
              { text: 'What the patient says', at: [65.8, 33.4] },
              { text: 'How their voice sounds, from audio the call hasn’t compressed', at: [22, 80] },
            ],
          },
          {
            title: 'It spots the gap',
            text: 'The patient says they’re fine but their voice sounds tired, so the doctor gets a flag.',
            image: { src: '/images/truevoice/call-flag.jpg', alt: 'A red flag under the video call with the patient’s words, a high fatigue score and a short note for the doctor' },
            points: [
              { text: 'The words that didn’t match', at: [72.6, 65] },
              { text: 'What their voice showed', at: [72.6, 78] },
              { text: 'A short note written by an LLM', at: [72.6, 88] },
            ],
          },
          {
            title: 'The doctor gets a report',
            text: 'Every moment that didn’t match ends up on one page.',
            image: { src: '/images/truevoice/screen-report.jpg', alt: 'Report page with two gaps, each with the patient’s words beside their voice scores, and an overall risk score of 85' },
            points: [
              { text: 'The patient’s exact words', at: [25, 50.6] },
              { text: 'The voice scores behind them', at: [69, 43.8] },
              { text: 'An overall risk score', at: [65.5, 24.5] },
            ],
          },
        ],
      },
      flow: defineFlow({
        modes: {
          telehealth: { label: 'Telehealth', note: 'Patient and doctor join a video call, each from their own device.' },
          inperson: { label: 'In person', note: 'One laptop on the desk listens to the whole appointment.' },
        },
        tones: {
          audio: { mark: 'dot' },
          words: { mark: 'bar' },
          voice: { mark: 'dot' },
          flag: { mark: 'dot' },
        },
        nodes: [
          { id: 'call', label: 'Video call', note: 'Patient and doctor on their own devices', detail: 'WebRTC · STUN and TURN', live: 'Connecting…', say: 'The patient and doctor join a video call.', tone: 'audio', col: 0, row: 0, modes: ['telehealth'] },
          { id: 'room', label: 'Laptop mic', note: 'One mic on the desk for both voices', detail: 'audio only', say: 'One laptop mic on the desk hears both voices.', tone: 'audio', col: 0, row: 2, modes: ['inperson'] },
          { id: 'api', label: 'Backend', note: 'Sends the audio to both', detail: 'FastAPI · 16 kHz · 40 ms frames', say: 'The audio goes to two services at the same time.', tone: 'audio', col: 1, row: 1 },
          { id: 'stt', label: 'Speechmatics', note: 'Live medical transcript', detail: 'who spoke: by device, or by voice', live: '“I’m fine, honestly.”',
            say: {
              telehealth: 'Speechmatics writes down what’s said, and Thymia listens to how it’s said.',
              inperson: 'Speechmatics writes down what’s said and tells the two voices apart, and Thymia listens to how it’s said.',
            },
            tone: 'words', col: 2, row: 0, service: true },
          { id: 'voice', label: 'Thymia', note: 'Signals in the voice', detail: 'Helios · Apollo · Psyche', live: 'distress: high', tone: 'voice', col: 2, row: 2, service: true },
          { id: 'match', label: 'Mismatch check', note: 'Both within a minute', steps: ['phrase matched', 'voice over threshold'], say: 'If the patient says “I’m fine” but their voice shows distress within the same minute, it raises a flag.', tone: 'flag', col: 3, row: 1, focal: true },
          { id: 'gp', label: 'Doctor’s screen', note: 'A live flag with a note', detail: 'Claude Haiku · 2\u00a0s limit', live: 'Says fine, sounds distressed', say: 'The doctor sees the flag on screen, with a short note from an LLM.', tone: 'flag', col: 4, row: 1, focal: true },
          { id: 'report', label: 'Report', note: 'When the doctor asks', detail: 'Claude Sonnet', live: 'Summary ready', say: 'When the doctor asks, an LLM writes the summary.', tone: 'flag', col: 4, row: 2 },
        ],
        edges: [
          ['call', 'api'],
          ['room', 'api'],
          ['api', 'stt', 'words'],
          ['api', 'voice', 'voice'],
          ['stt', 'match'],
          ['voice', 'match'],
          ['match', 'gp'],
          ['gp', 'report'],
        ],
        phone: { report: { col: 1, row: 5 } },
      }),
      technical:
        'We built the video call ourselves with WebRTC. Then we found out that calls compress the audio, and that strips out the detail in the voice that Thymia needs. So we built a second path: each browser also sends uncompressed audio straight to our FastAPI backend over a WebSocket, and the backend streams it to Speechmatics and Thymia at the same time. The transcript comes back a word or two at a time, so we search the last 12 seconds of speech for phrases like “I’m fine” and check them against the voice scores from the last minute. Our own code decides when to raise a flag. An LLM writes the note for the doctor, and if it takes longer than two seconds, we show a standard one instead.',
      team: [
        { name: 'Indigo Luksch', url: 'https://www.linkedin.com/in/indigo-luksch-85925b234/' },
        { name: 'Joan Torres Gordo', url: 'https://www.linkedin.com/in/joan-torres-gordo-274887272/' },
      ],
      moment: {
        title: 'The last ten minutes',
        text: 'Minutes before the deadline, the video call stopped working. We got it back with about five minutes left, but we still hadn’t recorded the demo. We recorded it, uploaded it and submitted with about a minute to go. We ended up winning the whole thing.',
      },
    },
    awards: [
      {
        title: 'Overall Winner - Voice AI Hack London',
        prizes: ['Overall Winner'],
        description: 'First place overall, across the whole event. We built it for the Voice & Medical track, sponsored by Thymia and Speechmatics.'
      }
    ]
  }
})
