import { A } from '@/components/site/ui'
import { ThemeToggle } from '@/components/site/ThemeToggle'
import { siteConfig } from '@/lib/constants'

const { github, linkedin, email } = siteConfig.links

// On every page, centred at the foot like a book's colophon: one sentence
// saying where to find Oriol, its links underlined like any in the text, and
// under it the mode switch, where a book prints its page number. On phones
// the sentence wraps to two even lines.
export function Footer() {
  return (
    <footer className="flex flex-col items-center gap-4 px-side pb-10 pt-16 text-center text-caption text-muted sm:pb-14 sm:pt-24">
      <p className="text-balance">
        Find me on <A href={github}>GitHub</A> and <A href={linkedin}>LinkedIn</A>, or email{' '}
        <A href={`mailto:${email}`}>{email}</A>.
      </p>
      <ThemeToggle />
    </footer>
  )
}
