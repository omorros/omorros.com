import { defineFlow, defineProject } from './schema'

export default defineProject({
  title: 'Wikipedia Scraper',
  description: 'A crawler that follows as many unique Wikipedia links as it can in 20 seconds, with 100 workers sharing one queue.',
  tags: ['Python', 'asyncio', 'aiohttp', 'BeautifulSoup'],
  link: 'https://github.com/omorros/wikipedia_scraper',
  slug: 'wikipedia-scraper',
  lastModified: '2026-12-25',
  category: 'personal',
  date: '2025-12',
  caseStudy: {
    story: {
      insight: 'A crawler mostly waits, so wait on a hundred pages at once.',
      facts: [
        { label: 'Stack', value: 'Python, asyncio, aiohttp, BeautifulSoup' },
      ],
      context: 'A crawler spends most of its time waiting for servers to answer. Opening one page at a time wastes that wait. This one keeps up to 100 requests open at once.',
      flow: defineFlow({
        tones: {
          url: { mark: 'dot' },
          page: { mark: 'dot' },
          links: { mark: 'dot' },
          count: { mark: 'dot' },
        },
        nodes: [
          { id: 'start', label: 'Start page', note: 'www.wikipedia.org', say: 'The crawl starts at the Wikipedia language portal.', tone: 'url', col: 0, row: 0 },
          { id: 'queue', label: 'Shared queue', note: 'Links waiting for a worker', say: 'Every link waits in one shared queue.', tone: 'url', col: 1, row: 0 },
          { id: 'workers', label: '100 workers', note: 'asyncio tasks on one thread', steps: ['take the next link', 'skip it if seen', 'mark it seen'], say: 'A hundred workers take links from the queue and skip any that are already seen.', tone: 'url', col: 2, row: 0, focal: true },
          { id: 'wiki', label: 'Wikipedia', note: 'Sends back the page', live: '200 text/html', say: 'Wikipedia sends back the page.', tone: 'page', col: 3, row: 0, service: true },
          { id: 'filter', label: 'Link filter', note: 'BeautifulSoup finds the links', steps: ['other sites dropped', 'new links queued'], say: 'BeautifulSoup finds the links, and new Wikipedia links go back on the queue.', tone: 'links', col: 4, row: 0 },
          { id: 'seen', label: 'Seen set', note: 'Every link a worker has taken', say: 'Every link a worker takes goes into one shared set.', tone: 'count', col: 2, row: 1 },
          { id: 'result', label: 'Stop at 20\u00a0s', note: 'Prints the count and ten links', say: 'After 20 seconds the workers stop and the program prints the count.', tone: 'count', col: 4, row: 1 },
        ],
        edges: [
          ['start', 'queue'],
          ['queue', 'workers'],
          ['workers', 'wiki'],
          ['wiki', 'filter'],
          ['workers', 'seen'],
          ['seen', 'result'],
        ],
        // The links the filter keeps go back on the queue for the workers.
        loops: [['filter', 'queue']],
      }),
      technical:
        'The workers are asyncio tasks on one thread, so while one waits for Wikipedia the others carry on. The same links turn up on page after page, and two workers must never fetch the same one. Each worker checks the set of seen links and adds to it with no await in between, so no other worker can step in and no lock is needed. Every worker also watches the clock, so the run ends about a second after the deadline.',
    },
  },
})
