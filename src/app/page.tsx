import { siteConfig } from '@/lib/constants'
import { createPageMetadata } from '@/lib/metadata'
import { getHomeJsonLd } from '@/lib/structured-data'
import { Contents } from '@/components/site/Contents'
import { JsonLd } from '@/components/site/JsonLd'
import { A, PageTitle } from '@/components/site/ui'

export const metadata = createPageMetadata({
  title: siteConfig.title,
  description: siteConfig.description,
  path: '/',
  absoluteTitle: true,
  kind: 'profile',
})

const homeJsonLd = getHomeJsonLd()

// Home is one screen: the greeting, the intro and the contents, in a 540px
// column a fifth of the way down. The layout lets main fill the window above
// the footer, so the footer sits at the bottom of the window. The footer stays
// in the normal flow, so a window too short for it all scrolls, and the
// footer stays under the rows instead of covering them.
export default function Page() {
  return (
    <main>
      <JsonLd data={homeJsonLd} />
      <div className="mx-auto w-[min(540px,calc(100%_-_48px))] pt-[16vh] sm:pt-[22vh]">
        <PageTitle className="text-center">Hola!</PageTitle>
        <p className="mt-[.8em] text-pretty text-center">
          I’m <A href="/about">Oriol Morros</A>, an AI engineer in London, building retail intelligence tools at
          RGC.
        </p>
        <Contents className="mt-[2em]" />
      </div>
    </main>
  )
}
