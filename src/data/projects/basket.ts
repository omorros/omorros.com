import { defineFlow, defineProject } from './schema'

export default defineProject({
  title: 'Basket',
  description: 'A tool that tells a brand when a change to a product’s recipe sets off a spike in complaints online.',
  tags: ['Python', 'Tavily', 'ClickHouse', 'Next.js'],
  link: 'https://github.com/omorros/Basket',
  slug: 'basket',
  lastModified: '2026-12-25',
  category: 'hackathon',
  event: 'Tokens LDN Multi-Agent Hackathon · London',
  date: '2026-06-26',
  caseStudy: {
    thumbnail: { src: '/images/basket/demo.jpg', alt: 'Presenting Basket to a full room at the Tokens LDN Multi-Agent Hackathon' },
    cardImage: { src: '/images/basket/demo.jpg', alt: 'Presenting Basket to a full room at the Tokens LDN Multi-Agent Hackathon' },
    story: {
      insight: 'Catch a recipe backlash in week two, not in the quarterly review.',
      facts: [
        { label: 'Stack', value: 'Python, FastAPI, Tavily, Prometheux, ClickHouse, Next.js' },
      ],
      context:
        'When a brand changes a recipe, the people who notice say so online within days. Basket is built to catch that in the second week, long before a quarterly sales review would. It takes a product name and uses Tavily to search the news for when the recipe changed and for the complaints since. Then it counts them week by week and writes a sourced alert when they spike.',
      walkthrough: {
        name: 'Basket',
        note: 'For these screens the app replayed its built-in sample for this product. In use it searches live news.',
        steps: [
          {
            title: 'Type a product name',
            text: 'We tested it on Reese’s Peanut Butter Cups, whose recipe change made the news in February 2026.',
            image: { src: '/images/basket/screen-search.jpg', alt: 'Basket’s home page with one search box, filled in with Reese’s Peanut Butter Cups' },
            points: [
              { text: 'The only thing it asks for', at: [52, 61.4] },
            ],
          },
          {
            title: 'Five agents run in turn',
            text: 'Each agent does one job and hands its result to the next.',
            image: { src: '/images/basket/screen-agents.jpg', alt: 'A list of five steps with the tool each runs on, where the first two are ticked and the third is running' },
            points: [
              { text: 'Tavily finds the date and the complaints', at: [70.5, 62.4] },
              { text: 'Rules written for Prometheux sort them', at: [67.5, 73.4] },
              { text: 'ClickHouse counts them by week', at: [68, 78.9] },
            ],
          },
          {
            title: 'The spike, with its sources',
            text: 'It shows how far complaints rose after the change and links each one to where it was said.',
            image: { src: '/images/basket/screen-spike.jpg', alt: 'A result saying complaints rose three times after the February change, above a weekly bar chart that peaks at the end of March' },
            points: [
              { text: 'How far complaints rose', at: [65, 3.6] },
              { text: 'When the recipe changed', at: [33, 52] },
              { text: 'The worst week', at: [56.5, 49] },
            ],
          },
        ],
      },
      flow: defineFlow({
        tones: {
          query: { mark: 'bar' },
          mentions: { mark: 'bar' },
          date: { mark: 'dot' },
          complaints: { mark: 'bar' },
          alert: { mark: 'dot' },
        },
        nodes: [
          { id: 'orch', label: 'Orchestrator', note: 'Takes a product name and runs the agents', detail: 'FastAPI · GET /run', say: 'The orchestrator takes a product name and runs the agents in turn.', tone: 'query', col: 0, row: 0 },
          { id: 'tavily', label: 'Tavily', note: 'Searches live news and the web', detail: 'advanced depth · dated results', say: 'Tavily searches live news and the web.', tone: 'mentions', col: 1, row: 0, service: true, focal: true },
          { id: 'date', label: 'Date finder', note: 'The earliest news story gives the change date', detail: 'news from the last 270 days', steps: ['three news searches', 'earliest date kept'], live: 'Feb 17, 2026', say: 'One agent takes the earliest news story as the date the recipe changed, while another collects the complaints.', tone: 'date', col: 2, row: 0 },
          { id: 'retrieve', label: 'Retriever', note: 'Collects complaints, one per link', detail: 'news and web · last 180 days', steps: ['news', 'the wider web'], tone: 'mentions', col: 2, row: 1 },
          { id: 'classify', label: 'Classifier', note: 'Vadalog rules written for Prometheux sort each one', detail: 'local rules as a fallback', steps: ['product matched', 'complaint phrase found', 'dated after the change'], live: 'Taste', say: 'Rules written for Prometheux sort each complaint by type.', tone: 'complaints', col: 3, row: 1 },
          { id: 'detect', label: 'Spike detector', note: 'ClickHouse counts complaints by week', detail: 'one count per link', steps: ['weekly counts', 'peak against the weeks before'], live: '3× baseline', say: 'ClickHouse counts the complaints by week and compares the peak with the weeks before the change.', tone: 'complaints', col: 4, row: 0 },
          { id: 'publish', label: 'Publisher', note: 'Writes a sourced alert on a real spike, and can post it to Senso', detail: 'from 1.2× the weekly baseline', live: 'Published alert', say: 'On a real spike the publisher writes a sourced alert.', tone: 'alert', col: 4, row: 1 },
        ],
        edges: [
          ['orch', 'tavily'],
          ['tavily', 'date'],
          ['tavily', 'retrieve'],
          ['date', 'classify'],
          ['retrieve', 'classify'],
          ['date', 'detect'],
          ['classify', 'detect'],
          ['detect', 'publish', 'alert'],
        ],
      }),
      team: [
        { name: 'Nicole' },
      ],
      technical:
        'The hard part was putting a date on every complaint. We first planned to replay a recipe change from 2016, but Reddit blocked both ways we had of reading old threads. Tavily’s news results come with a publication date, so we switched to a live case and checked the spike was there before building on it. The change date is the earliest story across three searches, so the heavier coverage that follows can’t push it later. ClickHouse counts each link once and compares the peak week with the average week before the change.',
    },
    awards: [
      {
        title: 'Track Winner - Tokens LDN Multi-Agent Hackathon',
        prizes: ['Track Winner'],
        description: 'First place in the prize for the best use of Tavily’s search API.',
      },
    ],
  },
})
