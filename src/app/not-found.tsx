import { Contents } from '@/components/site/Contents'
import { Column, PageTitle } from '@/components/site/ui'

// A page that does not exist points to the ones that do, with the same
// contents rows as Home.
export default function NotFound() {
  return (
    <main>
      <Column className="pt-16 sm:pt-[110px]">
        <PageTitle>Nothing here</PageTitle>
        <p className="mt-[.5em]">This page does not exist. These do:</p>
        <Contents className="mt-[2em]" />
      </Column>
    </main>
  )
}
