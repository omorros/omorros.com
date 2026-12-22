import { DotRow } from '@/components/site/DotRow'
import { JsonLd } from '@/components/site/JsonLd'
import { Linked } from '@/components/site/Linked'
import { A, Column, PageTitle } from '@/components/site/ui'
import { roles, type Role } from '@/data/work'
import { siteConfig } from '@/lib/constants'
import { rangeLabel, sinceLabel, tenure } from '@/lib/format'
import { createPageMetadata } from '@/lib/metadata'
import { getWebPageJsonLd } from '@/lib/structured-data'

const description =
  'What Oriol Morros works on: AI engineering at Really Good Culture, and the road there.'

// Time in each role counts up to this month, so the page renders again every
// hour to keep it current.
export const revalidate = 3600

export const metadata = createPageMetadata({
  title: 'Work',
  description,
  path: '/work',
})

const workJsonLd = getWebPageJsonLd({
  name: 'Work | Oriol Morros Vilaseca',
  description,
  path: '/work',
})

// One role: the company and its dates on a dotted row, the job title and how
// long it lasted in grey, then Oriol's sentence about it. Work with no job
// title has no second line.
function RoleEntry({ role, now }: { role: Role; now: Date }) {
  return (
    <section>
      <DotRow
        name={<h2 className="font-medium">{role.company}</h2>}
        value={role.end ? rangeLabel(role.start, role.end) : sinceLabel(role.start)}
      />
      {role.role && (
        <p className="mt-[.1em] text-muted">
          {role.role}, {tenure(role.start, role.end, now)}
        </p>
      )}
      <p className="mt-[.35em]">
        <Linked text={role.body} />
      </p>
      {role.more && (
        <p className="mt-[.4em] text-caption">
          <A href={role.more.href}>{role.more.label}</A>
        </p>
      )}
    </section>
  )
}

export default function WorkPage() {
  const now = new Date()

  return (
    <main>
      <JsonLd data={workJsonLd} />
      <Column className="pt-16 sm:pt-[110px]">
        <PageTitle>Work</PageTitle>
        <p className="mt-[.5em]">I’m an AI engineer at Really Good Culture in London.</p>
      </Column>

      <Column className="mt-12 space-y-9 sm:mt-16 sm:space-y-11">
        {roles.map((role) => (
          <RoleEntry key={role.company} role={role} now={now} />
        ))}
      </Column>

      <Column className="mt-12 sm:mt-16">
        <p>
          More detail on <A href={siteConfig.links.linkedin}>LinkedIn</A>.
        </p>
      </Column>
    </main>
  )
}
