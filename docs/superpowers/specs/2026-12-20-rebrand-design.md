# omorros.com rebrand: design spec

Date: 2026-12-20. Branch: `rebrand`. Status: written for Oriol's review.

## 1. Why, and what success looks like

The current site is too close to samselikoff.com, the site that inspired it, and an earlier redesign attempt produced generic, AI-looking directions. This rebrand gives omorros.com a look that is clearly Oriol's: white, quiet, set in one serif, built around a contents page, with the animated project diagrams as the one bold thing.

Success means:

- Every piece of current content is still on the site, in Oriol's words.
- Nothing on the page matches the AI tells catalogued in `reports/Avoiding AI look in web design.md`: no cream paper, no tracked capital labels, no middot meta lines, no numbered sections, no card shadows, no load animations.
- Light and dark mode are equally good.
- Lighthouse mobile stays at 100 for performance, accessibility and SEO on `/`, `/projects` and a case study, as it is today.

Every page below was mocked up and approved in the brainstorm companion between 2026-12-16 and 2026-12-20, except where a section says "default". Defaults are my proposals for the small pieces we did not mock: change any of them in review.

## 2. Approach

Three ways to build it:

1. **Restyle in place.** Swap colours, fonts and classes inside the current components. Quickest, but the samselikoff skeleton (cards with shadows, the nav, the back link, the meta line) survives under new paint, which is the problem we are solving.
2. **New presentation layer on the current data layer (chosen).** Keep `src/data` (projects, journal, hackathons, derive, validate), the routes, metadata, structured data, sitemap and llms.txt. Replace `src/components/site` and `src/components/case-study` with a small new set of components, and rewrite each page file against them.
3. **Start a new app and port the data.** Most freedom, but it throws away working SEO plumbing, tests and the Lighthouse scores for no design gain.

Option 2 keeps everything that works and replaces everything that looks borrowed. Data changes are small and listed in section 9.

## 3. Design system

### Colour

| Token | Light | Dark | Use |
|---|---|---|---|
| `bg` | `#FFFFFF` | `#0E0E0E` | page |
| `ink` | `#1C1C1C` | `#E8E8E6` | text, headings, diagram boxes |
| `muted` | `#6F6F6F` | `#8C8C8C` | secondary text, captions, leaders |
| `under` | `#CFCFCF` | `#3D3D3D` | link underlines at rest, table rules |
| `line` | `#B4B4B4` | `#4C4C4C` | diagram lines not yet travelled |
| `well` | `#EFEFEF` | `#1A1A1A` | image placeholders, diagram zones |
| `red` | `#A4262C` | `#E06A5E` | diagrams only: the active box, the travelling mark |

Red appears nowhere outside a diagram. There is no blue, no gradient, no tint on the page and no grain.

Contrast: `muted` on `bg` is about 5.0:1 in light and 5.7:1 in dark, both above WCAG AA for small text.

### Type

One family: EB Garamond, weights 400 and 500, self-hosted through `next/font/google`. Inter and the Noto Sans social cards go.

| Role | Desktop | Phone | Weight |
|---|---|---|---|
| Body | 22px | 19px | 400 |
| Index page titles (Projects, Work, Journal, About, Hackathons), Home "Hola!", contents rows, decision titles | 22px | 19px | 500 for titles |
| Case study section headings | 28px | 25px | 400 |
| Case study and story titles, the wins claim on Projects | 34px | 30px | 400 |
| Captions, running head, footer, facts grid, plate text | 18px | 16 to 17px | 400 |

Line height 1.45. Kerning and common ligatures on. Figures in dates and counts are old-style and tabular. No italics for labels, no small caps, no capitals tracking, no bold beyond 500.

Literal machine values inside diagrams (`distress: high`) use the system monospace stack (`ui-monospace, SF Mono, Menlo, Consolas`), with no web font.

### Layout

- Text column: 620px wide, centred. Wide media: 960px (the About gallery is 860px). Both shrink to the viewport minus 24px each side on phones.
- Running head and footer sit 160px in from each side at 1280px wide, scaling down to 24px on phones.
- Sections are separated by space alone: 96px on desktop, 64px on phones. No rules, no dividers.

### The dotted row

The site's signature, used on Home, Projects, Work, About captions and Hackathons: a name on the left, a dotted leader, and a number or date on the right in `muted`, like a printed contents page.

- The leader is a row of small round dots (radial gradient, 8px apart, 55% opacity), decorative and hidden from screen readers.
- When a title is too long for one line, its dots and date wrap together onto the next line. A date never wraps on its own.

### Plates

Photos sit on the page with no shadow, no card, no hover zoom and a 2px corner radius. Under each: a dotted row (name and month), then one or two lines of 18px text. Hovering a plate underlines its name, nothing else.

### Links and controls

- Links in running text: 1px underline in `under`, turning `ink` on hover over 150ms. Hover effects only apply where a real pointer exists (`hover: hover` and `pointer: fine`).
- Navigation words (running head, footer, contents rows) have no underline at rest and underline on hover.
- Focus: a 2px `ink` outline, 3px offset, on every focusable thing.
- Buttons inside the site (diagram controls, the Dark word) are plain text, never boxes or pills.

### Running head and footer

- **Running head** on every page except Home: "Oriol Morros" on the left, linking home; Projects, Work and Journal on the right in `muted`. The current section is `ink` with a 1px underline. `/projects`, `/projects/*` and `/hackathons` belong to Projects. `/work` and `/open-source` belong to Work. `/journal/*` belongs to Journal. `/about` underlines nothing. The back links go.
- **Footer** on every page: GitHub ↗, LinkedIn ↗ and hola@omorros.com on the left, the word Dark (or Light) on the right, all 18px `muted`.

### Dark mode

- First visit follows the system setting. The footer word switches it and the choice is remembered in `localStorage`.
- A small inline script in `<head>` applies the mode before first paint, so a reload never flashes the wrong colours.
- Colours cross-fade over 150ms when switched, instantly with reduced motion.
- **Default:** the night mode easter egg (three clicks on the logo, or typing "night", with the violet wave field) is removed, since real dark mode replaces it. `NightMode`, `NightField` and `lib/night.ts` go.

### Motion rules

- Nothing animates on load. No fades, no slide-ins, no staggered reveals.
- Things move only when they carry meaning: the diagrams, the BK-Shoot cover video, the 150ms underline and colour changes.
- Anything that moves on its own plays once and then rests. Nothing loops.
- With `prefers-reduced-motion`, nothing moves on its own. Diagrams step instantly and the cover video shows a still.

## 4. Pages

### Home `/`

One screen, no scrolling on desktop or phone. A 540px column, centred, starting about a fifth of the way down:

- "Hola!" (22px, 500, centred)
- "I'm Oriol Morros, an AI engineer in London, building retail intelligence tools at RGC." with "Oriol Morros" linking to `/about`.
- Four dotted rows: Projects 12, Work 6, Journal 3, About 3. Each number is counted from the data at build time, never typed: projects across all groups, roles on the Work page, journal stories, places on About.
- The footer, pinned to the bottom of the screen. If the window is too short, the page scrolls normally and nothing is cut off.

The home photo, the social icon row and the three section cards go.

### About `/about` (new)

- Title "About", then Oriol's Life copy word for word: "I grew up in Manresa, a small city near Barcelona, and moved to England in 2023 for university." and "Now I live in London and absolutely love it here!"
- An 860px gallery, all three photos always visible: London wide on top at 3:2, then Cambridge and Manresa side by side at 1:1 (Cambridge cropped at centre 60%). On phones they stack.
- Captions are dotted rows: London, since 2026; Cambridge, 2023 to 2026; Manresa, 2005 to 2023.
- Photos are the current `/images/life/*.jpg`. Added to the sitemap with its own metadata.

### Projects `/projects`

- Title "Projects", then both intro paragraphs word for word, including the links to SnapShelf and the hackathons page.
- **Plates**, two across at 3:2: TrueVoice, Lantern, WILDSCAN, OffBabel, SnapShelf, BK-Shoot. Each shows name, month and year, and its description.
- **BK-Shoot's cover is its video.** The current `card.mp4` is cropped to 585 by 390 from (108, 0), which removes the pink caption baked into the clip. It is served at that size, muted, without sound, at about 640 KB.
  - It plays once when 60% of it is on screen, then rests on its last frame (the jump shot, with the stats on the tablet). Hovering replays it.
  - Until it plays, the first frame shows as an optimised image. It downloads only when the plate nears the screen. With reduced motion or Save-Data, only the last frame shows as a still.
  - Built by adapting the current `CardVideo` and `useAutoplayInView`.
- **Wins.**
  - Heading "Nine wins at seven hackathons" (34px). The numbers are counted from the data and written as words.
  - Under it, "All of them in 2026." in `muted`, worded from the data's years.
  - Then one dotted row per build, with its prize on the right: Lantern, Overall Winner and Best Use of fal; TrueVoice, Overall Winner; WILDSCAN, Overall Winner; OffBabel, Cosine and EXO Labs Track Winner; Echo, Track Winner; Basket, Track Winner; Hamyway City, People's Choice.
  - The order is overall wins first, then track wins, then public votes. Within each, more prizes come first, then the newest.
  - Every row links to its case study. On phones the prize sits under the name, without dots.
- **More projects:** dotted rows with month and year and the description under each: CNN Architecture Comparison, Wikipedia Scraper, University Library System.
- The ASCII "9" and the wins ticker (`HackathonWinsCta`) go.

### Hackathons `/hackathons`

- Title "Hackathons", then "Nine wins at seven hackathons in London, all in 2026." (counted from the data).
- Seven plates, all the same size, two across at 3:2, in the wins order above. Hamyway City sits alone on the last row.
- Under each plate: name with month and year, the prize in `ink`, and the event name in `muted` without "London".

### Case study `/projects/[slug]`

The header, top to bottom:

- **Title** (34px), then the description (22px).
- **Facts grid:** three across on desktop and two on phones, each a `muted` label over an `ink` value, 18px. The cells, in order, each only when the project has it:
  - Event ("Voice AI Hack, London")
  - When (the month and year, or "December 2025 to April 2026")
  - Result (prizes joined with "and")
  - Team (names linked as now)
  - Stack, and any other story facts
  - Code (GitHub ↗)
  - Report ↗
  - Data ↗
- **Default:** an award's description (for example Basket's "First place in the prize for the best use of Tavily's search API.") shows as one `muted` 18px line under the grid, only when present.
- **The bold insight line** ("Patients minimise. Voices don't.") is not shown. The approved mock had no insight line, but it stays in the data, so say if you want it back.

Then the body, in today's order:

- **Hero:** photo or video at 960px.
- **Story:**
  - "Why it matters"
  - "How it works", which holds the diagram (section 5)
  - "Decisions we made" or "Decisions I made": each title in 500, the reason in `ink`, the trade-off in `muted`
  - the moment
  - "What it isn't"
- **Media:** Demo, Photos and Gallery. Photo pairs line up at the same height, with captions at 18px `muted`.
- **Data tables:** 18px, hairline rules in `under`, old-style tabular figures, no stripes, no boxes.
- **Closing lines:** "The full engineering is on GitHub." stays. The pager becomes a single line: "Next project: Lantern".

### Work `/work`

- Title "Work", then "I'm an AI engineer at Really Good Culture in London."
- One block per role, newest end date first, as today:
  - Line 1: a dotted row with the company and its dates on the right: "since July 2026", "May to September 2026", "April 2025 to June 2026", "February to April 2026", "2020 to 2023".
  - Line 2, in `muted`: the role and time there ("AI Engineer, 6 months"), counted from today in London as now, with the hourly refresh kept.
  - Then Oriol's sentence, word for word, with its links. IBM keeps its "Case studies" link to `/open-source`.
- Ends with "More detail on LinkedIn."
- Roles move from the page file into `src/data/work.ts`, so Home can count them.
- No "More" or expanding detail (parked, see section 10).

### Open source `/open-source`

**Default:** restyled only. Title and both paragraphs stay as they are, under the Work section in the running head.

### Journal `/journal`

- Title "Journal", then the intro word for word.
- Three square plates in a row at 960px: EAT HACK, 1.5M Followers, Basketball. Each has its title (18px `ink`) and tagline (18px `muted`), and they stack on phones.
- The 1.5M Followers card stays the profile screenshot.

### Journal story `/journal/[slug]`

- **Title** (34px), with the title sticker beside it, rotated as in the data (128px wide, 88px on phones).
- **Tagline** under the title.
- **Video,** when there is one: a still at 960px with a plain round play button, and nothing plays until it is pressed. Caption under it.
- **Body paragraphs** at 620px.
- **Photos** at 960px: wide photos take a row, the rest pair up at equal height, with no shadows. Click to enlarge stays (`ZoomImage`), with no hover zoom. Then `bodyAfter`, `photosAfter` and its caption, as now.
- **Margin stickers.** They sit beside the text only, positioned against the body block so they never cover a photo. They show only where the margins fit them and are hidden on phones. Stickers are the one thing on the site with a shadow: a faint 1px drop shadow, because their white cut edge disappears on a white page without it.
- **Closing line:** "Next story: 1.5M Followers".

### 404

**Default:** running head, title "Nothing here", "This page does not exist. These do:", then the same four dotted rows as Home.

### Travel `/journal/travel`

**Default:** untouched. It stays hidden and unlinked until it gets its own design.

### Icons and share cards

**Default:**

- **Favicon:** an SVG lowercase "o" in EB Garamond, drawn as a path, `ink` on `bg`, with a dark variant through `prefers-color-scheme`. The Apple icon is the same letter as a PNG.
- **Site share card:** white, "Oriol Morros" in EB Garamond 500, the intro line under it in `muted`.
- **Project share cards:** project title and description in EB Garamond on white.

## 5. Diagrams

The animation stays: it is the main point of the case studies. What changes is how it is drawn and how it moves. The approved TrueVoice mock is the reference.

### Drawing

- Drawn on the page: no grid, no panel, no shadow, no glow, no legend of colours.
- Boxes have a 1px `ink` outline and a 3px corner radius. Outside services use a dashed outline. Focal boxes get a slightly heavier edge.
- A sentence under the diagram explains the two kinds: "Solid boxes are what we built, dashed ones are outside services." It reads "I built" when the project has no team.
- Lines are 1px with right-angle bends and rounded corners, ending in small solid arrowheads. Lines not yet travelled are `line`. Travelled lines turn `ink`.
- Labels are EB Garamond 18px (16px on phones). Live text inside a box is 16px, with literal machine values in monospace.
- Zones (like what runs on one machine) are a `well` fill with a 16px `muted` label, with no border.

### Colour

Red marks only where the moment is: the box it has reached and the line it is travelling. The final box stays red at rest.

### Motion

- One small red mark travels each line: a short bar when the line carries words, a dot for everything else. Lines that leave a box together travel together.
- A red stroke draws along the line behind the mark.
- Each hop takes 0.6 to 1.0 seconds, scaled by length, with slow in and slow out.
- Each step holds for 1.7 seconds, long enough to read its sentence.
- When the moment arrives, the box's live text appears and stays, so the finished diagram tells the whole story.
- A box with inner steps shows them one after another.

### Playing

- It plays once when 60% of the diagram is on screen, then rests with the path traced.
- It stops before any step marked "on request". The reader starts that step with a text control named in the data. TrueVoice's report step reads "Ask for the report", because the real product writes the report only when the doctor asks.
- **Controls** under the diagram, as plain words: Pause/Play, Back, Next, Replay, plus the on-request control when it applies.
- **Keyboard:** the diagram can take focus, the arrow keys step instantly and space pauses.
- **Narration:** a sentence under the diagram changes with each step and is announced politely to screen readers.
  - Before play, it is the mode's note (or the diagram's caption when there are no modes).
  - At each step, it is the arriving box's note, followed by its technical detail when it has one.
- **Modes** are plain words above the diagram ("Telehealth", "In person"), with the current one underlined. Switching hides the boxes the mode does not use and replays the path.
- **Reduced motion:** no autoplay. Back and Next swap steps instantly, and nothing travels.
- **Screen readers** also get the full sequence of steps as a list.

### Phones

The diagram is redrawn top to bottom, never shrunk. By default the phone layout turns the desktop grid on its side: columns become rows. A project can set its own phone positions when the derived one reads badly, as TrueVoice does to keep Speechmatics and Thymia side by side.

### Data changes (`src/components/site/flow-diagram/types.ts`)

- Tones lose `swatch` and gain a mark shape (`'bar' | 'dot'`). Tone labels and the colour legend go.
- Nodes gain `onRequest?: string`, the control's label for a step that waits for the reader.
- `note` can differ per mode, as `live` already can.
- Flows gain optional per-layout positions to override the derived ones.
- All twelve project diagrams (every file in `src/data/projects/` that calls `defineFlow`) move to the new fields and are checked on desktop and phone, in light and dark.

## 6. Accessibility

- Contrast meets WCAG AA in both modes (section 3).
- Every moving thing can be paused or never starts: the diagram controls, and the BK-Shoot video, which plays once and stops within 15 seconds.
- Dotted leaders, stickers and the diagram drawing are hidden from screen readers. The diagram's meaning comes through the narration and the step list.
- Every image keeps its current alt text.
- Focus is always visible. The diagram, the Dark word and every control work from the keyboard.
- The page language stays `en-GB`.

## 7. Performance

- Fonts are self-hosted by `next/font`, with a size-adjusted fallback so text does not jump when the font arrives.
- Images go through `next/image` with `sizes` matched to the new widths.
- The BK-Shoot video is the last plate and loads only near the screen, so it never affects first load.
- The diagram's script loads with the case study as now. The only other client JavaScript is the Dark word, image zoom, video play buttons and the BK-Shoot cover.
- Target: Lighthouse mobile 100 for performance, accessibility and SEO on `/`, `/projects` and `/projects/truevoice`, and no layout shift from fonts, images or video.

## 8. Testing

- **Unit (`node --test`):**
  - the date wording ("since July 2026", "May to September 2026", "2020 to 2023")
  - time in role
  - home counts
  - the wins ranking
  - numbers as words
  - event names without places
  - the facts grid cells per project
- **Browser (Playwright):**
  - every page renders its title and running head, with the right section underlined
  - Dark mode follows the system, switches, is remembered and does not flash on reload
  - the diagram autoplays once, stops before "Ask for the report", pauses, steps with arrow keys, and never autoplays with reduced motion
  - the BK-Shoot video plays once and rests, and shows a still with reduced motion
  - the wins order
  - the 404 rows
- `back-link.spec.ts` and `night-mode.spec.ts` are removed with the features they test. `hackathon-wins.spec.ts` and `case-study.spec.ts` are rewritten for the new markup.
- **Visual check:** screenshots of every page at 390px and 1280px, light and dark, compared against the approved mocks.
- **Lighthouse** on the three pages in section 7.

## 9. Content and data changes made in the build

- `src/data/projects/basket.ts`: the prize becomes "Track Winner" (Oriol's call; the case study explains Tavily).
- `src/data/work.ts` (new): the six roles, moved from `src/app/work/page.tsx`.
- About data: the three places with years and photos, for the page and the Home count.
- `bk-shoot.ts`: `cardVideo` points to the cropped clip.
- The flow diagram fields in section 5.
- Event strings keep their internal `'Name · Place'` format, so validation and the event count are unchanged, but nothing prints the separator any more.

## 10. Copy for Oriol to settle (not blocking the build)

- **IBM pull requests:** Work and Open Source say "18 merged pull requests". The latest CV says 13, the number GitHub shows under his name. I'd use 13.
- **Patterns the research flags in the case study copy:** 13 "X, not Y" phrases, exactly three decisions on every project, one caption repeated across pages, and the insight lines like "Patients minimise. Voices don't." Rewording them is his call.

## 11. Parked for later

- A personal touch for Home (the research suggests one hand-made piece if Home is centred). After the build.
- More detail on the Really Good Culture and Eli roles, in a different shape from a More/Less toggle, once he has written it.
- The travel map page.
- One consistent photo grade across the project plates, which currently mix team photos, screenshots and hardware.

## 12. Out of scope

New content, new sections in the nav (it stays Projects, Work, Journal), changes to metadata, titles ("Oriol Morros Vilaseca" stays), structured data, analytics or hosting.
