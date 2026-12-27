// Types for project data. Each project lives in its own file next to this one
// and is registered in index.ts.

import type { Flow } from '@/components/site/flow-diagram/types'

// Project files import both helpers from here. defineFlow comes from the
// diagram's types, not its index, so project data never pulls in the
// client component.
export { defineFlow } from '@/components/site/flow-diagram/types'

export interface Project {
  title: string
  description: string
  tags: string[]
  link: string
  slug: string
  // Last significant content, structured-data, or link update (YYYY-MM-DD).
  lastModified: string
  category: 'personal' | 'hackathon'
  // Where a hackathon build was made, as 'Name · Place' ('Voice AI Hack ·
  // London'). The month and year come from date.
  event?: string
  // When it was built, as precisely as the verified notes or the git history
  // say: 'YYYY-MM-DD' for a one-day build, 'YYYY-MM', or 'YYYY' alone when no
  // month is verified. Never a guess. Pages show the month and year
  // ('April 2026', see rangeLabel in lib/format.ts).
  date: string
  // The last month of a build that ran over several months ('YYYY-MM').
  endDate?: string
  caseStudy: CaseStudy
}

// An image and its description, which screen readers say aloud and search
// engines read. Describe what is in the picture, not the project.
export interface Img {
  src: string
  alt: string
  // A screen capture rather than a photo, such as a landing page used as the
  // hero. Screens get a hairline frame and are dimmed a little in dark mode
  // (components/site/screen.ts). Gallery screenshots are always screens.
  screen?: boolean
}

// What every case study can show around its body: media, awards, tables.
export interface CaseStudyMedia {
  // Product screens, shown in the gallery at the bottom.
  screenshots?: Img[]
  // Event photos: two, three or four, so the grid stays even.
  photos?: Img[]
  // A short clip that plays when its button is pressed: the demo when there
  // is no YouTube video, or the top of the page when there is no hero image.
  videoUrl?: string
  // The clip's first frame, 16:9 like the clip. It shows with the play
  // button until the clip is pressed.
  videoPoster?: string
  // YouTube demo. Leads the page when there is no thumbnail,
  // otherwise it lands in its own Demo section.
  youtubeId?: string
  // Local poster frame, so nothing loads from YouTube until play.
  youtubePoster?: string
  // The hero at the top of the case study.
  thumbnail?: Img
  // Personal photo shown on the projects cards.
  // Falls back to thumbnail when not set.
  cardImage?: Img
  // Where the card crop centres, as a CSS object-position such as
  // 'center 35%'. A plain value, not a Tailwind class: Tailwind does not scan
  // data files, so classes kept here never reach the CSS. Defaults to center.
  cardFocus?: string
  // Optional short muted clip that plays once on the card instead of a
  // static image. cardImage doubles as its poster frame.
  cardVideo?: string
  // The clip's last frame as a still, shown instead of the clip under reduced
  // motion and once it has played. Only with cardVideo.
  cardVideoEnd?: string
  reportUrl?: string
  // A dataset the project published, linked under the description beside
  // the code. label is the link text ('View the test set on Hugging Face').
  dataset?: { label: string; url: string }
  awards?: {
    // Without the year: cards and the header show the date beside it.
    title: string
    description: string
    // Hackathon prizes this award counts as, in the short form the wins rows
    // and the Result cell show. One award can hold two (OffBabel won two
    // tracks). An award with no prizes, such as a grade, shows its title.
    prizes?: string[]
  }[]
  tables?: {
    title: string
    headers: string[]
    rows: string[][]
  }[]
}

// A case study: the story, with its media, awards and tables around it.
export type CaseStudy = CaseStudyMedia & { story: Story }

// One step of the product, with the screen it happens on.
export interface WalkthroughStep {
  title: string
  // One or two short sentences.
  text: string
  // 16:10. The whole screen, unless the step is about one part of it.
  image: Img
  // Up to three things to look at. `at` is where the number sits on the
  // screen, as percentages from its left and top.
  points?: { text: string; at?: readonly [number, number] }[]
}

export interface Walkthrough {
  // What the browser window around the screens says: the product's address if
  // it is live, its name if not.
  name: string
  // A plain frame with no browser bar, for screens of a phone app.
  bare?: boolean
  steps: WalkthroughStep[]
  // A line under the screens, such as the data being made up.
  note?: string
}

export interface Story {
  // One line that carries the whole idea.
  insight: string
  // The facts grid's own cells beyond the event, dates, result and team,
  // which come from the project (factsCells in derive.ts): 'Stack', and
  // others when they help.
  // No 'Built in': Oriol asked not to show build time. A url links the
  // value, such as a dataset the project published.
  facts: { label: string; value: string; url?: string }[]
  // Why it matters, in two or three sentences. Links are written [text](url).
  context: string
  // The product in three to five steps. A story with one is in the format of
  // December 2026: the walkthrough, a diagram that plays without narration,
  // and `technical` under it, in place of decisions and a gallery. The other
  // projects keep decisions until they move over.
  walkthrough?: Walkthrough
  flow: Flow
  // One paragraph for engineers, under the diagram: the hardest part of the
  // build and how it works.
  technical?: string
  // Teammates, credited by name at the top, linked to LinkedIn or their own
  // site once Oriol gives the link. Projects are told as the team's work: no
  // individual roles or commit counts.
  team?: { name: string; url?: string }[]
  decisions?: { title: string; why: string; tradeoff: string }[]
  // A short story from the build, told in its own section.
  moment?: { title: string; text: string }
  // Only for limits a reader would not assume. Hackathon builds being
  // prototypes without logins goes without saying.
  limits?: string
}

// Gives a project file full type checking where it is written, and keeps its
// slug as a literal so links to it can be checked (see Slug in index.ts).
export function defineProject<const S extends string>(
  project: Project & { slug: S },
): Project & { slug: S } {
  return project
}
