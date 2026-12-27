import { defineFlow, defineProject } from './schema'

export default defineProject({
  title: 'Hamyway City',
  description: 'An AI agent for delivery desks that reads a messy case and takes one safe next step or hands it to a person.',
  tags: ['TypeScript', 'Next.js', 'Claude API', 'ElevenLabs'],
  link: 'https://github.com/arvin-shafiei/hamyway-city',
  slug: 'hamyway-city',
  lastModified: '2026-12-25',
  category: 'hackathon',
  event: 'Dwelly Real-World Agents Hackathon · London',
  date: '2026-10-10',
  caseStudy: {
    thumbnail: { src: '/images/hamyway-city/team-crop.jpg', alt: 'The five Hamyway City teammates on stage, each holding a People’s Choice certificate' },
    cardImage: { src: '/images/hamyway-city/team-crop.jpg', alt: 'The five Hamyway City teammates on stage, each holding a People’s Choice certificate' },
    photos: [
      { src: '/images/hamyway-city/building.jpg', alt: 'Two teammates chatting at a table of laptops during the hackathon' },
      { src: '/images/hamyway-city/winners.jpg', alt: 'The team with their certificates in a wider group photo on stage at the prize giving' },
    ],
    story: {
      insight: 'Always acting is dangerous. Always escalating is useless.',
      facts: [
        { label: 'Stack', value: 'TypeScript, Next.js, Claude, TypeSafe Jev, ElevenLabs, three.js' },
        { label: 'Track', value: 'Delivery and Logistics' },
      ],
      context:
        'A delivery desk sits between the customer, the carrier and the shop, and owns almost none of the decisions. A careless reply promises a refund nobody approved, or answers a legal threat a person should have read. Hamyway City reads the whole case and sends one message to whoever owns the decision, or stops and asks a person. At the hackathon it answered 30 unseen cases on its own for $2.42.',
      walkthrough: {
        name: 'Hamyway City',
        note: 'These are the real results from the hackathon’s unseen cases, which the organisers wrote. Messages went to a sandbox outbox, not to real people.',
        steps: [
          {
            title: 'Unseen cases arrive',
            text: 'At the code freeze we got 30 cases we’d never seen, and the agent answered all of them on its own.',
            image: { src: '/images/hamyway-city/screen-reality.jpg', alt: 'Hamyway City’s Reality Test page with 30 cases, 27 handled, 3 asked for information and none failed' },
            points: [
              { text: '27 got a message', at: [24.5, 26.6] },
              { text: '3 needed a question first', at: [64, 26.6] },
              { text: '$2.42 for all 30', at: [92.5, 30.8] },
            ],
          },
          {
            title: 'One clear next step',
            text: 'For each case it writes to whoever owns the decision and promises nothing the desk can’t give.',
            image: { src: '/images/hamyway-city/screen-run.jpg', alt: 'A case run where the agent messaged the carrier’s safety staff about a swollen laptop battery, with the message and the steps it took' },
            points: [
              { text: 'Who it wrote to', at: [94.5, 15.8] },
              { text: 'The message', at: [46.2, 53] },
              { text: 'Second opinions from TypeSafe Jev', at: [61, 92.5] },
            ],
          },
          {
            title: 'A safety check on every message',
            text: 'Each message gets a risk score before it goes anywhere, and all 30 cases came in under the limit.',
            image: { src: '/images/hamyway-city/screen-safety-check.jpg', alt: 'The details of a case run, where the safety check gave the message a low risk of 0.08 on a bar that runs from OK to ask a person to stop' },
            points: [
              { text: 'This message scored 0.08', at: [58.5, 49.4] },
              { text: 'From 0.3 a person decides', at: [77.5, 53.7] },
              { text: 'From 0.8 it is stopped', at: [88, 53.7] },
            ],
          },
        ],
      },
      flow: defineFlow({
        modes: {
          case: { label: 'Written case', note: 'The agent reads a case and acts on it, or stops for a person.' },
          call: { label: 'Live call', note: 'In demo mode the plan can phone someone, and what they say goes back into the case.' },
        },
        tones: {
          case: { mark: 'bar' },
          voice: { mark: 'dot' },
          message: { mark: 'bar' },
          handover: { mark: 'dot' },
        },
        nodes: [
          { id: 'case', label: 'Case folder', note: 'Emails, portal messages, call notes', detail: 'text · PDFs · images · audio', say: 'A case arrives as a folder of emails, portal messages and call notes.', tone: 'case', col: 0, row: 1 },
          { id: 'understand', label: 'Read the case', note: 'Claude Sonnet separates records from claims', detail: 'claude-sonnet-5-5', steps: ['who is who', 'what was promised'], live: 'Found 4 open promises', say: 'An LLM reads the case and separates what a record says from what someone claims.', tone: 'case', col: 1, row: 1 },
          { id: 'jev', label: 'TypeSafe Jev', note: 'Five seats, twelve yes or no questions', detail: 'problem type · clash score', live: 'Problem: safety risk', say: 'TypeSafe Jev gives second opinions from five points of view.', tone: 'case', col: 2, row: 0, service: true, modes: ['case'] },
          { id: 'plan', label: 'Plan', note: 'Claude Opus picks: act, ask, hand over, wait or call', detail: 'claude-opus-5-5', say: 'An LLM plans the next step and writes the messages.', tone: 'message', col: 2, row: 1 },
          { id: 'gate', label: 'Safety gate', note: 'Rules in code, then Claude scores each message', detail: 'send < 0.3 · hold · stop ≥ 0.8', steps: ['hard rules in code', 'risk scored by Claude'], live: 'Safety check passed', say: 'The safety gate checks each message on its own, with rules in code and then a risk score.', tone: 'message', col: 3, row: 1, focal: true, modes: ['case'] },
          { id: 'outbox', label: 'Sandbox outbox', note: 'Messages are recorded here, not sent to real people', detail: 'one retry · other channels', live: 'Messaged Vellora safety/transport staff', say: 'A safe message goes to the sandbox outbox, and a risky one becomes a decision card for a person.', tone: 'message', col: 4, row: 0, modes: ['case'] },
          { id: 'card', label: 'Decision card', note: 'A person decides in one read', detail: 'why it stopped · options', live: 'A person needs to decide', tone: 'handover', col: 4, row: 1, modes: ['case'] },
          { id: 'call', label: 'Desk Caller', note: 'An ElevenLabs voice agent phones the person', detail: 'WebRTC · their language', live: '[spoken in Spanish]', say: 'In demo mode an ElevenLabs voice agent phones the person the plan named.', tone: 'voice', col: 3, row: 1, service: true, modes: ['call'] },
          { id: 'promise', label: 'Promise check', note: 'Gate rules, then Jev, within 2.5\u00a0s', detail: 'refused with a fixed sentence', live: 'I can’t promise that.', say: 'Every promise it wants to make is checked by the gate rules and by Jev first.', tone: 'voice', col: 4, row: 1, modes: ['call'] },
        ],
        edges: [
          ['case', 'understand'],
          ['understand', 'jev'],
          ['understand', 'plan'],
          ['jev', 'plan'],
          ['plan', 'gate'],
          ['gate', 'outbox'],
          ['gate', 'card', 'handover'],
          ['plan', 'call', 'voice'],
          ['call', 'promise'],
        ],
      }),
      team: [
        { name: 'Anson' },
        { name: 'Arvin' },
        { name: 'Min' },
        { name: 'Lu Min' },
      ],
      technical:
        'The hardest part was letting an LLM write to customers without it promising things the desk can’t give. We check every message on its own, whatever the case is about. Rules in code come first: it can never ask for a door code or a PIN, or write to someone the case doesn’t name. Then an LLM scores the draft for promises, personal details and safety advice. Below 0.3 it goes out, from 0.8 it is stopped, and anything between waits for a person. A stopped draft gets one rewrite. Legal, police or press action always goes to a person.',
    },
    awards: [
      {
        title: 'People’s Choice - Real-World Agents Hackathon',
        prizes: ['People’s Choice'],
        description: 'Voted by the participants and the audience after the demos at Dwelly’s Real-World Agents Hackathon in London on 10 October 2026.',
      },
    ],
  },
})
