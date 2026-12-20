import { A, Column, PageTitle } from '@/components/site/ui'
import { JsonLd } from '@/components/site/JsonLd'
import { createPageMetadata } from '@/lib/metadata'
import { getWebPageJsonLd } from '@/lib/structured-data'

const description =
  "Oriol Morros's open source work: 18 merged pull requests in IBM's MCP Context Forge."

export const metadata = createPageMetadata({
  title: 'Open Source',
  description,
  path: '/open-source',
})

const openSourceJsonLd = getWebPageJsonLd({
  name: 'Open Source | Oriol Morros Vilaseca',
  description,
  path: '/open-source',
})

export default function OpenSourcePage() {
  return (
    <main>
      <JsonLd data={openSourceJsonLd} />
      <Column className="pt-16 sm:pt-[110px]">
        <PageTitle>Open Source</PageTitle>
        <p className="mt-[.5em]">
          I have 18 merged pull requests in{' '}
          <A href="https://github.com/IBM/mcp-context-forge">MCP Context Forge</A>, IBM&apos;s open source gateway for
          the Model Context Protocol, with over 4,000 stars on GitHub.
        </p>
        <p className="mt-[.8em]">
          I&apos;m writing up the case studies for this page. Until then, they live on{' '}
          <A href="https://github.com/omorros/open-source">GitHub</A>.
        </p>
      </Column>
    </main>
  )
}
