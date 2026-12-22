import { siteConfig } from '@/lib/constants'
import { createPageMetadata } from '@/lib/metadata'
import { getHomeJsonLd } from '@/lib/structured-data'
import { Contents } from '@/components/site/Contents'
import { Intro } from '@/components/site/Intro'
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
// column. The layout lets main fill the window above the footer and the
// endpaper, so they sit at the bottom of the window, and the space left over
// goes above and below the column: shared evenly on a phone, six parts above
// to one below on a wider screen. A shorter window takes it from there first,
// so the page does not scroll. A phone on its side is too short for the
// column, so there it opens like a spread: the greeting and intro on the
// left, the contents on the right. Only a window shorter than that scrolls,
// and the footer stays under the rows instead of covering them.
export default function Page() {
  return (
    <main className="flex flex-col">
      <JsonLd data={homeJsonLd} />
      <Intro />
      <div className="min-h-6 flex-1 sm:flex-[6] short:!flex-1" />
      <div className="mx-auto w-[min(540px,calc(100%_-_48px))] short:grid short:w-[min(880px,calc(100%_-_96px))] short:grid-cols-2 short:items-center short:gap-x-12">
        <div>
          <PageTitle className="text-center">Hola!</PageTitle>
          <p className="mt-[.8em] text-pretty text-center">
            I’m <A href="/about">Oriol Morros</A>, an AI engineer in London, building retail intelligence tools at
            RGC.
          </p>
        </div>
        <Contents className="mt-[2em] short:mt-0" />
      </div>
      <div className="flex-1" />
    </main>
  )
}
