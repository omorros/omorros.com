import { defineFlow, defineProject } from './schema'

export default defineProject({
  title: 'OffBabel',
  description: 'An offline robot tutor for practising spoken Spanish or English and four letters of British Sign Language fingerspelling.',
  tags: ['Python', 'React', 'Local LLM', 'MediaPipe'],
  link: 'https://github.com/omorros/OffBabel',
  slug: 'offbabel',
  lastModified: '2026-12-25',
  category: 'hackathon',
  event: 'Localhost: On-Device Agent Hackathon · London',
  date: '2026-06-20',
  caseStudy: {
    thumbnail: { src: '/images/offbabel/presenting.jpg', alt: 'Presenting OffBabel with a microphone while Bill runs the demo on a laptop, the Reachy Mini robot on a stool beside the projected home screen' },
    cardImage: { src: '/images/offbabel/robot.jpg', alt: 'The Reachy Mini robot between two laptops on a table in the hackathon room' },
    videoUrl: '/images/offbabel/bsl-test.mp4',
    videoPoster: '/images/offbabel/bsl-test-poster.jpg',
    story: {
      insight: 'Practise speaking or fingerspelling with a tutor that never goes online.',
      facts: [
        { label: 'Stack', value: 'Python, React, EXO, Gemma 4, faster-whisper, MediaPipe' },
        { label: 'Platform', value: 'Reachy Mini and one Mac, offline' },
      ],
      context:
        'Speaking a language is hard to practise alone, because you need someone to answer and to point out your mistakes. OffBabel is a tutor on a Reachy Mini robot that you talk to in Spanish or English. A second mode reads British Sign Language fingerspelling from the robot’s camera, for the four letters we trained it on. The LLM runs on EXO on one Mac, so it all works with the internet off.',
      walkthrough: {
        name: 'OffBabel',
        note: 'The conversation is made up for these screens, with no robot or model connected. The video further down is the real robot in sign mode.',
        steps: [
          {
            title: 'Pick a language and a mode',
            text: 'One screen starts a spoken lesson or a signing one.',
            image: { src: '/images/offbabel/screen-home.jpg', alt: 'OffBabel home screen with a language picker and two cards, Speak and Sign' },
            points: [
              { text: 'The language to practise', at: [34.8, 55.6] },
              { text: 'Talk with the robot', at: [46.5, 64] },
              { text: 'Fingerspell to its camera', at: [77, 64] },
            ],
          },
          {
            title: 'The robot starts the conversation',
            text: 'Reachy asks a question out loud and the screen shows it with an English translation.',
            image: { src: '/images/offbabel/screen-greeting.jpg', alt: 'Speak mode in a Spanish greetings lesson, with Reachy’s question ¡Hola! Soy Reachy. ¿Cómo te llamas? and its English translation' },
            points: [
              { text: 'What Reachy says', at: [26, 53.5] },
              { text: 'The same line in English', at: [35.8, 58.7] },
              { text: 'It listens for a pause, with no button to hold', at: [30, 77.3] },
            ],
          },
          {
            title: 'It corrects your mistakes',
            text: 'The reply keeps the lesson going and the correction sits under it.',
            image: { src: '/images/offbabel/screen-correction.jpg', alt: 'Speak mode after the learner said estoy de Barcelona, with Reachy’s reply and the correction soy de Barcelona under it' },
            points: [
              { text: 'What it heard you say', at: [31.5, 44.5] },
              { text: 'The mistake and the right form', at: [33, 64.2] },
              { text: 'Lesson goals met so far', at: [60, 37.3] },
            ],
          },
          {
            title: 'It remembers what to review',
            text: 'Every mistake stays on the device and comes back later for review.',
            image: { src: '/images/offbabel/screen-progress.jpg', alt: 'Progress page with a one day streak, one phrase due to review, speaking at 17% and signing at 25%, and estoy de Barcelona marked as missed once' },
            points: [
              { text: 'The phrase you got wrong', at: [21.5, 84.6] },
              { text: 'Progress in each mode', at: [21.5, 56.5] },
              { text: 'A review sheet to save as a PDF', at: [63, 12.5] },
            ],
          },
        ],
      },
      flow: defineFlow({
        modes: {
          speak: { label: 'Speak', note: 'Talk to Reachy in Spanish or English, and the tutor answers out loud.' },
          sign: { label: 'Sign', note: 'Fingerspell A, B, G or W, the four letters we trained, to Reachy’s camera.' },
        },
        tones: {
          audio: { mark: 'dot' },
          words: { mark: 'bar' },
          hands: { mark: 'dot' },
          progress: { mark: 'dot' },
        },
        nodes: [
          { id: 'mic', label: 'Laptop mic', note: 'Hands-free, no button to hold', detail: '16 kHz · 30 ms blocks', tone: 'audio', col: 0, row: 0, modes: ['speak'] },
          { id: 'listen', label: 'Listener', note: 'faster-whisper transcribes after a pause', detail: 'small model · int8 · on the Mac', live: '“…y estoy de Barcelona.”', tone: 'words', col: 1, row: 0, modes: ['speak'] },
          { id: 'tutor', label: 'Tutor', note: 'Gemma 4 on EXO replies, translates and corrects', detail: 'Gemma 4 E2B · 4-bit', live: '¡Encantado, Alex!', steps: ['reply', 'translation', 'correction'], tone: 'words', col: 2, row: 0, modes: ['speak'] },
          { id: 'check', label: 'Second check', note: 'Rereads your sentence if nothing was corrected', detail: 'same model', live: 'estoy de Barcelona → soy de Barcelona', tone: 'words', col: 2, row: 1, modes: ['speak'] },
          { id: 'robot', label: 'Reachy Mini', note: 'Says the reply in a macOS voice', detail: 'say · ffmpeg · robot speaker', live: 'Speaking', tone: 'words', col: 3, row: 0, modes: ['speak'] },
          { id: 'camera', label: 'Reachy’s camera', note: 'Watches your hands', detail: 'MJPEG over SSH · webcam backup', tone: 'hands', col: 0, row: 1, modes: ['sign'] },
          { id: 'sign', label: 'Sign reader', note: 'MediaPipe finds the hands, our classifier names the letter', detail: '126 numbers · KNN · A, B, G, W', steps: ['hands found', '12 frames agree'], live: 'Got it', tone: 'hands', col: 1, row: 1, modes: ['sign'] },
          { id: 'memory', label: 'Memory', note: 'SQLite keeps every hit and miss', detail: 'Leitner, 5 boxes', live: { speak: 'missed 1x' }, tone: 'progress', col: 3, row: 1 },
          { id: 'progress', label: 'Progress', note: 'What to review, on screen or as a PDF', detail: 'streak · mastery · review sheet', live: { speak: '1 due to review', sign: '25% mastered' }, tone: 'progress', col: 4, row: 1 },
        ],
        edges: [
          ['mic', 'listen'],
          ['listen', 'tutor'],
          ['tutor', 'robot'],
          ['tutor', 'check'],
          ['check', 'memory', 'progress'],
          ['camera', 'sign'],
          ['sign', 'memory', 'progress'],
          ['memory', 'progress'],
        ],
        zones: [{ label: 'EXO', nodes: ['tutor', 'check'] }],
        caption: 'Every box runs on one Mac or the robot, offline. The shaded zone runs on EXO.',
      }),
      team: [
        { name: 'Bill', url: 'https://www.linkedin.com/in/ton-hoang-nguyen/' },
      ],
      technical:
        'The tutor is a small LLM running on EXO on the Mac. In one answer it has to write a reply, an English translation and any correction, as JSON. EXO accepts the JSON mode setting but ignores it, so we parse every answer ourselves and repair what is broken. The model also used up its tokens thinking and returned nothing, so we switch reasoning off. With three jobs at once it often missed a mistake, so when no correction comes back a second call checks only the learner’s last sentence.',
    },
    awards: [
      {
        title: 'Cosine Track Winner and EXO Labs Track Winner - On-Device Agent Hackathon',
        prizes: ['Cosine Track Winner', 'EXO Labs Track Winner'],
        description: 'OffBabel won two of the event’s tracks, Cosine and EXO Labs. We built parts of it with Cosine and ran the LLM on EXO.',
      },
    ],
  },
})
