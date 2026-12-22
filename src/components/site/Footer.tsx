import { A } from '@/components/site/ui'
import { ThemeToggle } from '@/components/site/ThemeToggle'
import { siteConfig } from '@/lib/constants'

const { github, linkedin, email } = siteConfig.links

// On every page, centred at the foot like a book's colophon: one sentence
// saying where to find Oriol, its links underlined like any in the text, and
// under it the mode switch, where a book prints its page number. On phones
// the sentence wraps to two even lines. Its space above and below is full
// in a window 800 pixels tall (812 on a phone) and shrinks to 24px as the
// window gets shorter, so Home still fits in one screen. On a phone on its
// side the switch sits after the sentence, on the same line.
export function Footer() {
  return (
    <footer className="flex flex-col items-center gap-4 px-side pb-[clamp(24px,calc(6svh_-_9px),40px)] pt-[clamp(24px,calc(16svh_-_66px),64px)] text-center text-caption text-muted sm:pb-[clamp(24px,calc(16svh_-_72px),56px)] sm:pt-[clamp(24px,calc(24svh_-_96px),96px)] short:flex-row short:justify-center short:gap-3 short:!py-3">
      <p className="text-balance">
        Find me on <A href={github}>GitHub</A> and <A href={linkedin}>LinkedIn</A>, or email{' '}
        <A href={`mailto:${email}`}>{email}</A>.
      </p>
      <ThemeToggle />
    </footer>
  )
}
