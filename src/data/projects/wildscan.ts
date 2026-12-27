import { defineFlow, defineProject } from './schema'

export default defineProject({
  title: 'WILDSCAN',
  description: 'A tool that screens online marketplace listings for wildlife trafficking and shows where every point of each risk score came from.',
  tags: ['Python', 'LangGraph', 'Next.js', 'PostGIS'],
  link: 'https://github.com/omorros/WILDSCAN',
  slug: 'wildscan',
  lastModified: '2026-12-25',
  category: 'hackathon',
  event: 'Unicorn Mafia × Techbible Hack Night · London',
  date: '2026-03-30',
  caseStudy: {
    thumbnail: { src: '/images/wildscan/screen-results.jpg', alt: 'The WILDSCAN command centre after a scan, with scored listings down the left and red, amber and yellow pins across a map of Thailand', screen: true },
    story: {
      insight: 'Protected wildlife is listed openly online, in words a simple search misses.',
      facts: [
        { label: 'Stack', value: 'Python, LangGraph, PostGIS, Next.js, GPT-4o, Claude' },
      ],
      context:
        'Elephant ivory and tiger parts are protected by CITES, the treaty on wildlife trade, yet they are listed openly on ordinary marketplaces. The listings are in local languages and nobody can read them all. WILDSCAN reads each listing and its photos, checks the species against the treaty and past seizures, and gives it a risk score. Bright Data’s proxies let us open Facebook Marketplace as it looks in Thailand, Vietnam and nearby countries, and we tested WILDSCAN on 193 real listings from Thailand.',
      walkthrough: {
        name: 'WILDSCAN',
        note: 'The listings are real, scraped with Bright Data from Facebook Marketplace and Kaidee the day before. The pins are spread across Thai cities, not placed at the sellers. The brief is sample text.',
        steps: [
          {
            title: 'Scan a marketplace',
            text: 'For the demo, the scan loads 193 Thai listings we had already scraped and scored, riskiest first.',
            image: { src: '/images/wildscan/screen-results.jpg', alt: 'The WILDSCAN command centre after a scan, with scored listings down the left and red, amber and yellow pins across a map of Thailand', screen: true },
            points: [
              { text: 'Each listing with its score', at: [22.6, 19.6] },
              { text: '32 alerts, coloured by score', at: [64.5, 68] },
            ],
          },
          {
            title: 'Open a listing',
            text: 'Each one shows its photo, its score and the signals behind it.',
            image: { src: '/images/wildscan/screen-detail.jpg', alt: 'A listing titled Genuine ivory open beside the map, with a photo of two tusks, a score of 81, a red alert and a bar for each signal', screen: true },
            points: [
              { text: 'The photo from the listing', at: [78.5, 24] },
              { text: 'The score, out of 100', at: [82, 36.5] },
              { text: 'The points each signal gave', at: [93, 41.4] },
            ],
          },
          {
            title: 'Ask for a brief',
            text: 'An LLM writes up the case for the investigator, who can then ask it questions.',
            image: { src: '/images/wildscan/screen-brief.jpg', alt: 'The same listing scrolled down to its intelligence brief, with a summary, three pieces of evidence, recommended actions and a box to ask questions', screen: true },
            points: [
              { text: 'What was found', at: [81, 50.3] },
              { text: 'What to do next', at: [90.5, 81.6] },
              { text: 'Questions about the case', at: [81.5, 91.4] },
            ],
          },
        ],
      },
      flow: defineFlow({
        tones: {
          listing: { mark: 'dot' },
          words: { mark: 'bar' },
          photo: { mark: 'dot' },
          risk: { mark: 'dot' },
        },
        nodes: [
          { id: 'scrape', label: 'Scraper', note: 'Bright Data’s Web MCP and proxies fetch the marketplace pages', detail: 'scrape_as_html', say: 'Bright Data’s Web MCP fetches the marketplace pages.', tone: 'listing', col: 0, row: 0, service: true },
          { id: 'triage', label: 'Triage', note: 'Keeps code words and risky categories', detail: 'string match · no model', steps: ['word list checked', 'category checked'], say: 'Triage keeps the listings with a code word or a risky category.', tone: 'listing', col: 1, row: 0 },
          { id: 'linguist', label: 'Code words', note: 'Our word list first. GPT-4o translates, Claude judges unclear ones', detail: 'exact, disguised and fuzzy matches', steps: ['code word matched'], live: '“Genuine ivory”', say: 'The text is matched against our code word list while GPT-4o looks at the photos.', tone: 'words', col: 2, row: 0 },
          { id: 'vision', label: 'Photo check', note: 'GPT-4o looks for wildlife products in the photos', detail: 'up to 3 photos', live: 'Image 12/12', tone: 'photo', col: 2, row: 1 },
          { id: 'species', label: 'Species check', note: 'Treaty status and past seizures, from our own tables', detail: 'PostgreSQL lookups', steps: ['species matched'], live: 'CITES 25/25', say: 'The species is looked up in our own tables of treaty status and past seizures.', tone: 'risk', col: 3, row: 0 },
          { id: 'score', label: 'Risk score', note: 'Adds up the points, with no model', detail: 'red from 80', live: '81 RED ALERT', say: 'Plain arithmetic adds up the points into a score.', tone: 'risk', col: 4, row: 0, focal: true },
          { id: 'brief', label: 'Intel brief', note: 'Claude writes it when the investigator asks', detail: 'Claude Sonnet · with chat', steps: ['summary', 'key evidence', 'recommended actions'], say: 'When the investigator asks, Claude writes a brief on the case.', tone: 'risk', col: 4, row: 1 },
        ],
        edges: [
          ['scrape', 'triage'],
          ['triage', 'linguist', 'words'],
          ['triage', 'vision', 'photo'],
          ['linguist', 'species'],
          ['vision', 'species'],
          ['species', 'score'],
          ['score', 'brief'],
        ],
      }),
      team: [
        { name: 'Joan Torres Gordo', url: 'https://www.linkedin.com/in/joan-torres-gordo-274887272/' },
      ],
      technical:
        'The Thai word for ivory also appears in the names of a timber and a plant, so on words alone “genuine ivory” and “ivory wood” both scored 56. We run two checks side by side in a LangGraph graph. One matches the text against our code word list. The other sends the photos to a vision model, which saw tusks in one listing and planks in the other. The score adds up the points from every check, plus five when the words and the photo agree. The tusks rose to 81, a red alert, and the planks stopped at 64.',
    },
    awards: [
      {
        title: 'Overall Winner - Unicorn Mafia \u00d7 Techbible Hack Night',
        prizes: ['Overall Winner'],
        description: 'First place overall at the hack night in London. We entered the Web MCP Agents track, sponsored by Bright Data.',
      },
    ],
  },
})
