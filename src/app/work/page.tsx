import { A, Container, Lead, Spacer, Title } from '@/components/site/ui'
import { JsonLd } from '@/components/site/JsonLd'
import { Linked } from '@/components/site/Linked'
import { roles } from '@/data/work'
import { siteConfig } from '@/lib/constants'
import { capitalise, rangeLabel, sinceLabel, tenure } from '@/lib/format'
import { createPageMetadata } from '@/lib/metadata'
import { getWebPageJsonLd } from '@/lib/structured-data'

const description =
  'What Oriol Morros works on: AI engineering at Really Good Culture, and the road there.'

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

function Entry({
  when,
  role,
  duration,
  title,
  children,
}: {
  when: string
  role?: string
  duration?: string
  title: string
  children: React.ReactNode
}) {
  return (
    <section className="mt-12 md:mt-16">
      <p className="text-sm text-gray-600">
        {when}
        {role && ` · ${role}`}
        {duration && ` · ${duration}`}
      </p>
      <h2 className="mt-1 text-2xl font-semibold text-gray-900">{title}</h2>
      <div className="mt-3 space-y-4 max-w-measure text-lg text-gray-700 md:text-xl">
        {children}
      </div>
    </section>
  )
}

export default function WorkPage() {
  // Time in each role counts up to this month, and revalidate keeps it fresh.
  const now = new Date()

  return (
    <main className="pb-8">
      <JsonLd data={workJsonLd} />
      <Container>
        <Spacer size="xl" />

        <Title>Work</Title>

        <Spacer size="lg" />

        <Lead>
          I’m an AI engineer at Really Good Culture in London.
        </Lead>

        {roles.map((r) => (
          <Entry
            key={r.company}
            when={capitalise(r.end ? rangeLabel(r.start, r.end) : sinceLabel(r.start))}
            role={r.role}
            duration={r.role && tenure(r.start, r.end, now)}
            title={r.company}
          >
            <p>
              <Linked text={r.body} />
            </p>
            {r.more && (
              <p className="text-base">
                <A href={r.more.href}>{r.more.label}</A>
              </p>
            )}
          </Entry>
        ))}

        <div className="mt-16 mb-32 text-lg text-gray-700">
          <p>
            More detail on{' '}
            <A href={siteConfig.links.linkedin}>LinkedIn</A>.
          </p>
        </div>
      </Container>
    </main>
  )
}
