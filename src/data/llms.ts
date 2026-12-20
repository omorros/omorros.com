import { HACKATHON_COUNT, HACKATHON_WINS } from '@/data/hackathons'
import { journal } from '@/data/journal'
import { eventName, hackathonProjects, prizes, projects, type Project } from '@/data/projects'
import { siteConfig } from '@/lib/constants'

// The site summary for AI assistants, served at /llms.txt by
// src/app/llms.txt/route.ts, in the format https://llmstxt.org proposes: a
// title, a one-paragraph summary, then sections of links. Edit the prose
// here; the hackathon record, the counts, the projects and the journal come
// from the data, so they never fall behind. /llms-full.txt (llms-full.ts)
// opens with the same summary and adds the full text of every page.

function hackathonRecord() {
  const wins = hackathonProjects.map((p) => `${p.title}, ${prizes(p).join(' and ')} at ${eventName(p)}`)
  return `- Hackathon record (London, 2026), ${HACKATHON_WINS} prizes at ${HACKATHON_COUNT} hackathons: ${wins.join('; ')}.`
}

// One line per project, in page order: featured, wins, then more.
function projectLine(p: Project) {
  const won = prizes(p)
  const description = /[.!?]$/.test(p.description) ? p.description : `${p.description}.`
  const result = won.length > 0 ? ` ${won.join(' and ')} at ${eventName(p)}.` : ''
  const dataset = p.caseStudy.dataset ? ` Published dataset: ${p.caseStudy.dataset.url}` : ''
  return `- [${p.title}](${siteConfig.url}/projects/${p.slug}): ${description}${result}${dataset}`
}

function projectList() {
  return projects.map(projectLine).join('\n')
}

// The title, the summary and the key facts, which both files open with.
export function summary() {
  return `# Oriol Morros Vilaseca

> Personal website of Oriol Morros, an AI engineer in London building retail intelligence tools at Really Good Culture. BSc Software Engineering with First-Class Honours from ARU Cambridge. Grew up in Manresa, near Barcelona, moved to England in 2023.

Key facts:

- Full name: Oriol Morros Vilaseca. Goes by Oriol Morros.
- AI Engineer at Really Good Culture in London (since July 2026).
- BSc (Hons) Software Engineering, First-Class Honours, Anglia Ruskin University Cambridge (2023 to 2026), completed while playing as a basketball scholarship athlete.
- Previously: Software Engineer at Eli by Techbible (May to September 2026), building infrastructure for AI agents to manage SaaS and payments; Digital Technician at the University of Cambridge (April 2025 to June 2026); rebuilt the Festival Sant Fruitós website on Next.js (February to April 2026); 18 merged pull requests in IBM MCP Context Forge, IBM's open source gateway for the Model Context Protocol (February to April 2026).
${hackathonRecord()}
- Hosting: co-hosted EAT HACK, the world's first AI and eating hackathon, with Gianni Austin at Really Good Culture in London on 3 October 2026, with 50 builders selected from over 200 applications and 18 FMCG brand partners.
- Before software (2020 to 2023): grew the Spanish-language TikTok account @uriisss_ to 1.5 million followers and almost 40 million likes, with 86 million video views in the best month, then built e-commerce businesses with influencers in Spain.
- Basketball: seven years in the youth academy of Bàsquet Manresa (ACB club, now BAXI Manresa), competed in Catalan and Spanish national championships and the Minicopa Endesa; scholarship athlete at university in England.
- From Manresa, Catalonia, Spain (2005 to 2023); Cambridge, England (2023 to 2026); London (since 2026).
`
}

// One line per journal story, in page order, with the line under its title.
function journalList() {
  return journal
    .map((e) => `- [${e.title}](${siteConfig.url}/journal/${e.slug})${e.tagline ? `: ${e.tagline}` : ''}`)
    .join('\n')
}

// Where to reach Oriol, which both files end with.
export function contact() {
  return `## Contact

- [Email](mailto:${siteConfig.links.email}): ${siteConfig.links.email}
- [GitHub](${siteConfig.links.github}): github.com/omorros
- [LinkedIn](${siteConfig.links.linkedin}): linkedin.com/in/oriolmorros
- [TikTok](https://www.tiktok.com/@uriisss_): tiktok.com/@uriisss_
`
}

export function llmsTxt() {
  return `${summary()}
## Core pages

- [Home](https://www.omorros.com/): a one-line introduction and links to About, Work, Projects and Journal
- [About](https://www.omorros.com/about): life story, from growing up in Manresa near Barcelona to university in England from 2023 and living in London now, with a photo of each place
- [Work](https://www.omorros.com/work): Really Good Culture, AI agent infrastructure at Eli by Techbible, University of Cambridge, Festival Sant Fruitós, IBM MCP Context Forge
- [Open Source](https://www.omorros.com/open-source): 18 merged pull requests in IBM's MCP Context Forge
- [Projects](https://www.omorros.com/projects): personal projects like SnapShelf and BK-Shoot, plus hackathon builds and wins. Each case study opens with a one-line description and its key facts, then why it matters, a diagram of how it works, and the decisions behind it with their trade-offs
- [Hackathons](https://www.omorros.com/hackathons): ${HACKATHON_WINS} wins at ${HACKATHON_COUNT} hackathons in London in 2026, each with a case study page
- [Journal](https://www.omorros.com/journal): personal stories, like co-hosting EAT HACK, the world's first AI and eating hackathon, at Really Good Culture in October 2026, the TikTok account he grew to 1.5M followers in 2020 to 2023, and playing basketball in Bàsquet Manresa's academy

## Projects

${projectList()}

## Journal

${journalList()}

${contact()}
## Optional

- [Full text](${siteConfig.url}/llms-full.txt): every case study and journal story in full, with the work history, in one plain text file
`
}
