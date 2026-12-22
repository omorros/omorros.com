// Oriol's roles, newest end date first, as the Work page lists them. Home
// counts them for its Work row.

export interface Role {
  company: string
  // The job title. Left out for work that had none.
  role?: string
  // 'YYYY-MM', or 'YYYY' for work with no title. Work shows how long each
  // titled role lasted (tenure in lib/format.ts), which needs the months.
  start: string
  // Left out while the role is ongoing.
  end?: string
  // Oriol's sentence about it, word for word. Links are written [text](url)
  // and rendered by Linked (components/site/Linked.tsx).
  body: string
  // A link under the sentence to more on the site.
  more?: { label: string; href: string }
}

export const roles: Role[] = [
  {
    company: 'Really Good Culture',
    role: 'AI Engineer',
    start: '2026-07',
    body: 'Building predictive retail intelligence tools.',
  },
  {
    company: 'Eli by Techbible',
    role: 'Software Engineer',
    start: '2026-05',
    end: '2026-09',
    body: 'Built infrastructure for AI agents to manage SaaS and payments.',
  },
  {
    company: 'University of Cambridge',
    role: 'Digital Technician',
    start: '2025-04',
    end: '2026-06',
    body: 'I diagnosed and fixed hardware, software, and network faults across the university’s machines.',
  },
  {
    company: 'Festival Sant Fruitós',
    role: 'Web Developer',
    start: '2026-02',
    end: '2026-04',
    body: 'I rebuilt the classical music festival’s legacy WordPress site on Next.js and TypeScript, cutting its hosting cost from around €173 to €10 a year. You can visit [the site](https://www.festivalsantfruitos.com/).',
  },
  {
    company: 'IBM MCP Context Forge',
    role: 'Open Source Contributor',
    start: '2026-02',
    end: '2026-04',
    body: 'I have 18 merged pull requests in [MCP Context Forge](https://github.com/IBM/mcp-context-forge), IBM’s open source gateway for the Model Context Protocol, with over 4,000 stars on GitHub.',
    more: { label: 'Case studies', href: '/open-source' },
  },
  {
    company: 'Social media and e-commerce',
    start: '2020',
    end: '2023',
    body: 'Before software, I grew a TikTok to 1.5M followers and built e-commerce businesses with influencers in Spain. [The full story](/journal/social-media).',
  },
]
