import type { Metadata } from 'next'
import { EB_Garamond } from 'next/font/google'
import { Analytics } from '@vercel/analytics/react'
import { SpeedInsights } from '@vercel/speed-insights/next'
import './globals.css'
import { siteConfig } from '@/lib/constants'
import { getSiteJsonLd } from '@/lib/structured-data'
import { themeScript } from '@/lib/theme'
import { introScript } from '@/lib/marble/intro'
import { JsonLd } from '@/components/site/JsonLd'
import { RunningHead } from '@/components/site/RunningHead'
import { Footer } from '@/components/site/Footer'
import { Endpaper } from '@/components/site/Endpaper'
import { FaviconFrames } from '@/components/site/FaviconFrames'

const garamond = EB_Garamond({
  subsets: ['latin', 'latin-ext'],
  weight: ['400', '500'],
  variable: '--font-garamond',
  display: 'swap',
})

const siteJsonLd = getSiteJsonLd()

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: {
    default: siteConfig.title,
    template: `%s | ${siteConfig.name}`,
  },
  description: siteConfig.description,
  authors: [{ name: siteConfig.name, url: siteConfig.url }],
  creator: siteConfig.name,
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  // The theme script adds the dark class to <html> before React hydrates,
  // hence suppressHydrationWarning. The body is a column at least as tall as
  // the window, and each page's one <main> takes the space left over, so the
  // footer and the marbled endpaper under it sit at the bottom of the window
  // on a short page and simply follow the content on a long one.
  return (
    <html lang="en-GB" className={garamond.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <script dangerouslySetInnerHTML={{ __html: introScript }} />
        <link rel="describedby" href={`${siteConfig.url}/llms.txt`} />
      </head>
      <body className="flex min-h-svh flex-col bg-bg font-serif text-body leading-[1.45] text-ink antialiased [&>main]:flex-1">
        <JsonLd data={siteJsonLd} />
        <RunningHead />
        {children}
        <Footer />
        <Endpaper />
        <FaviconFrames />
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  )
}
