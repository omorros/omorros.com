import { defineFlow, defineProject } from './schema'

export default defineProject({
  title: 'Echo',
  description: 'A recorder for the meeting table that turns what was said into notes, action items and answers you can ask for later.',
  tags: ['Python', 'C++', 'ESP32-S3', 'FastAPI'],
  link: 'https://github.com/omorros/Echo',
  slug: 'echo',
  lastModified: '2026-12-25',
  category: 'hackathon',
  event: 'Superlinked × Alibaba Cloud Qwen Hackathon · London',
  date: '2026-08-14',
  caseStudy: {
    thumbnail: { src: '/images/echo/winners.jpg', alt: 'Holding the Echo prizes, a DJI mic and Alibaba Cloud merchandise, with someone from the Superlinked team, in front of the Qwen and Alibaba Cloud banners' },
    cardImage: { src: '/images/echo/winners.jpg', alt: 'Holding the Echo prizes, a DJI mic and Alibaba Cloud merchandise, with someone from the Superlinked team, in front of the Qwen and Alibaba Cloud banners' },
    youtubeId: 'Gh3SKQ_0ZHw',
    youtubePoster: '/images/echo/demo-poster-crop.jpg',
    photos: [
      { src: '/images/echo/device-screen.jpg', alt: 'The Echo recorder on the hackathon table: a microphone, a button, a dial and a small screen showing IDLE and the Engineering agent' },
      { src: '/images/echo/alibaba-office.jpg', alt: 'The entrance to the Alibaba office in London, where the hackathon ran' },
      { src: '/images/echo/visitor-pass.jpg', alt: 'A visitor pass for the Alibaba office dated 14 August 2026' },
    ],
    screenshots: [
      { src: '/images/echo/dashboard-meetings.jpg', alt: 'The Echo dashboard: a search or ask bar above four meetings, each with a short summary' },
      { src: '/images/echo/dashboard-notes.jpg', alt: 'Notes for a sprint planning meeting: a summary, one decision and three action items, each with the speaker who owns it' },
    ],
    story: {
      insight: 'One button on the table, and every meeting becomes something you can ask about later.',
      facts: [
        { label: 'Stack', value: 'ESP32-S3, Python, FastAPI, React, Superlinked SIE, Qwen' },
      ],
      context: 'A week after a meeting, it’s hard to say what was decided and who agreed to do what. Echo is a small recorder that sits on the table. Press its button and the meeting comes back as a transcript split by speaker, with a summary and the action items. Later you can ask a question and get an answer drawn from past meetings. We built it at Alibaba’s office in London.',
      flow: defineFlow({
        modes: {
          record: { label: 'Record', note: 'Press once on the device, and the meeting becomes notes, decisions and owners.' },
          ask: { label: 'Ask', note: 'Type a question on the dashboard, and it answers from past meetings, with sources.' },
        },
        tones: {
          audio: { mark: 'dot' },
          words: { mark: 'bar' },
          notes: { mark: 'bar' },
          answer: { mark: 'bar' },
        },
        nodes: [
          { id: 'device', label: 'Recorder', note: 'An ESP32-S3 with a mic, a button and a dial', detail: '16 kHz mono over a WebSocket', live: 'REC 00:42', say: 'Press the button and the recorder streams the meeting to the backend.', tone: 'audio', col: 0, row: 0, modes: ['record'] },
          { id: 'question', label: 'Question', note: 'Typed on the dashboard', detail: 'Search or ask anything', say: 'A question is typed on the dashboard.', tone: 'answer', col: 0, row: 0, modes: ['ask'] },
          { id: 'backend', label: 'Backend', note: 'FastAPI keeps each meeting in SQLite', detail: 'WebSocket · REST', say: { record: 'The backend stores the recording.', ask: 'The backend takes the question.' }, tone: 'audio', col: 1, row: 0 },
          { id: 'asr', label: 'Speech to text', note: 'Qwen Omni on Alibaba Cloud splits the speakers', detail: 'qwen3.5-omni-flash', say: 'Qwen Omni on Alibaba Cloud writes the transcript and splits it by speaker.', tone: 'words', col: 2, row: 0, service: true, focal: true, modes: ['record'] },
          { id: 'sie', label: 'Notes', note: 'Qwen models on Superlinked SIE', detail: 'Qwen3.6-27B or Qwen3.5-4B, by agent', steps: ['notes', 'action items', 'embedding'], say: 'Qwen models on Superlinked’s inference engine write the notes and find the action items.', tone: 'notes', col: 3, row: 0, service: true, modes: ['record'] },
          { id: 'page', label: 'Meeting page', note: 'Summary, decisions and owners', detail: 'React dashboard', live: 'Own the announcement (Speaker 1)', say: 'The meeting page shows the summary, the decisions and who owns each action.', tone: 'notes', col: 4, row: 0, modes: ['record'] },
          { id: 'search', label: 'Search', note: 'Qwen embeddings and reranker on Superlinked SIE', detail: 'meaning 60, recency 25, topics 15', live: '99% match', say: 'Superlinked’s inference engine finds the meetings that match.', tone: 'answer', col: 2, row: 0, service: true, modes: ['ask'] },
          { id: 'answer', label: 'Answer', note: 'Qwen Max on Alibaba Cloud reads the top five meetings', detail: 'qwen3.8-max', live: 'Sources: Sprint planning, Payments update', say: 'Qwen Max on Alibaba Cloud answers from the top five meetings and names them.', tone: 'answer', col: 3, row: 0, service: true, modes: ['ask'] },
        ],
        edges: [
          ['device', 'backend'],
          ['question', 'backend', 'answer'],
          ['backend', 'asr'],
          ['asr', 'sie'],
          ['sie', 'page'],
          ['backend', 'search', 'answer'],
          ['search', 'answer'],
        ],
      }),
      team: [
        { name: 'Mykyta Yakivets', url: 'https://www.linkedin.com/in/mykyta-yakivets/' },
      ],
      technical:
        'The hardest part was telling the speakers apart. A small microphone on a table hears the nearest person loudly and everyone else faintly, so the speech model would give the whole meeting to one voice. We normalise the volume of the recording before sending it. If 25 seconds or more still come back as one speaker, we transcribe again with a prompt that expects several people, and keep the second answer only if it finds them. The notes and the search run on Superlinked’s inference engine and fall back to Alibaba Cloud if a call fails.',
    },
    awards: [
      {
        title: 'Track Winner - Superlinked \u00d7 Alibaba Cloud Qwen',
        prizes: ['Track Winner'],
        description: 'Won at Alibaba’s office in London on 14 August 2026.',
      },
    ],
  },
})
