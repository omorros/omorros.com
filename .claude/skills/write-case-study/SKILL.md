---
name: write-case-study
description: Use when writing or rewriting a project page on omorros.com (src/data/projects/<slug>.ts), or when Oriol gives feedback on a project page or its diagram.
---

# Writing a case study

Every project page is a short pitch: anyone gets it in a minute, and an
engineer finds one paragraph that shows how good the work is. GitHub holds
the deep detail. TrueVoice (`src/data/projects/truevoice.ts`) is the
reference: read it, and look at its page, before writing. Every fact on the
page has a source. Oriol approves the page before anything is committed.

On the page, in order: title and one line, facts, team photo, **Why it
matters**, **What it looks like** (the scroll walkthrough), **How it works**
(the looping diagram, then the technical paragraph), a true moment, photos.

A small project (Wikipedia Scraper) skips the walkthrough: the diagram and
the technical paragraph are enough.

`FEEDBACK.md` in this folder is the history: each rule here came from Oriol's
feedback, and its Log says why. Read it when a rule seems odd.

## 1. Facts first, copy second

Sources, most trusted first:

1. Oriol, in the conversation.
2. Verified notes: `~/Developer/personal/progress/projects/extracts/` (`hackathon-facts.md`, `projects-facts-2.md`).
3. The project's repo: README, docs, code. Clone it into the scratchpad if it is not on the machine (`git clone git@github.com:omorros/<Repo>.git`).
4. The current page. Its copy is unverified: check every claim, number and award line against 1 to 3 before keeping it.

Build a fact sheet before writing: each fact with its source (`file:line` or
"Oriol said"). No source, no fact. Drop unmeasured numbers, hard-coded demo
values and claims that rest on someone else's study, or say only what the
code does.

Collect what the sources cannot answer as questions for Oriol (section 7).
Always ask for, unless already given:

- Each teammate's name as Oriol wants it shown, and a link (LinkedIn or their own site). A team build always lists its team, because `team` is what makes the page say "we": list the names from the notes, leave `url` out until Oriol gives the link, and never use a GitHub profile as a stand-in.
- A true moment from the build, when the notes have none.
- Which photo shows the team with the prize.
- What was hardest or most surprising to build, for the technical paragraph. TrueVoice's best detail (calls compress the voice) came from Oriol, not the README.

What Oriol says while explaining is background, not copy. Never put a passing
remark on the page because it was said.

## 2. The page, field by field

| Field | Shows as | Write it as |
|---|---|---|
| `description` | Under the title, on cards, in search | One sentence: what it does and for whom, readable by a recruiter. Never starts with the stack. |
| `story.insight` | Not on the page: the structured data search engines read | One sentence that carries the whole idea ("Patients minimise. Voices don't."). |
| `event`, `awards[].prizes` | Event and Result in the facts grid | Derived. Event reads `Name · Place` and shows as "Voice AI Hack, London". Never add Event or Result to `facts` (the build fails). |
| `date`, `endDate` | When in the facts grid, and the date on its plate or row | From the verified notes or the git history, never guessed. `YYYY-MM-DD` for a hackathon day, `YYYY-MM`, or `YYYY` only when no month is verified; `endDate: 'YYYY-MM'` for a build that ran over months. The event and award titles leave the year out. |
| `story.facts` | The rest of the facts grid | Stack (five or six items), plus another fact only when it helps (Dataset, Platform). Never Built in: build time ranges from a day to months of evenings (the build fails). A fact about a public dataset links it (`url`). |
| `story.team` | Team in the facts grid | `{ name, url? }` per teammate. Leave it out for a solo build. It switches the page to "we". |
| `story.context` | Why it matters | Two or three sentences a friend would understand, with one linked source when a number needs it. |
| `story.walkthrough` | What it looks like | Section 5. |
| `story.flow` | How it works | Section 4. |
| `story.technical` | The paragraph under the diagram | One paragraph for engineers: the hardest problem, what we found out, and how we solved it. Real numbers and names from the code. No list of tools. |
| `story.decisions` | Old format only | Remove it when the page moves over: the build fails if it stays beside `walkthrough` or `technical`. |
| `story.moment` | Its own section | Only a true story from Oriol or the notes. None: leave it out and ask. |
| `story.limits` | What it isn't | Almost never: only a limit a reader would not assume. |
| `awards` | Result in the facts grid (the prizes, or every award title when there are none), and each `description` as a grey line under the grid | `title` (no year: the When cell has it), plain `description`, exact prize names in `prizes` (they feed Result, the wins rows and the win count), one per prize, never merged. An overall win is not a track win: say which track the team entered, not that it won it. Verified like everything else. |
| `dataset` | The Data cell in the facts grid, beside Code | Every public dataset the project published (SnapShelf's test set on Hugging Face). `label` is the link text. |

## 3. Voice

It has to sound like Oriol explaining the project to a friend, and still be
professional.

- Team build: "we" throughout. Solo build: "I".
- Short, plain sentences. British spelling. Few commas, hardly any colons, no em dashes, no middots.
- Cut anything the reader can see on the screen or in the diagram.
- "An LLM" in the text, not the model's brand. The real name stays in the Stack fact.
- The project belongs to the team: no "My part", no individual roles, no commit or line counts.
- "Oriol Morros Vilaseca" in page titles, "RGC" and "Really Good Culture" as the copy has them.
- No obvious caveats, and no new claims about Oriol. Keep Oriol's own words when given.

Then read it aloud and rewrite any line with one of these AI habits:

- "Not X, but Y", "more than just", or a sentence that ends on a neat moral.
- Three items in a row for rhythm when one would do.
- Buzzwords: comprehensive, robust, seamless, leverage, powerful, cutting-edge, unlock.
- Title-Case Compound Names for ordinary things.
- A sentence that would fit any other project unchanged.

## 4. The diagram

Import `defineFlow` with `defineProject` from `./schema`.

- Five to eight boxes on a grid of at most 5 columns by 3 rows, read left to right. Lines go to a later column, or down within one. Below 768px the grid turns on its side and reads top to bottom: columns become rows, and the boxes in a row share its width. When a box's derived place reads badly there, give it one in `phone: { <id>: { col, row } }` (TrueVoice keeps Speechmatics and Thymia side by side). Keep every word in a box short enough to fit (the browser checks fail on text that spills out). A non-breaking space keeps a number with its unit (`2\u00a0s`).
- Name the outside tool a box runs on in its visible `note` ("H Company's Holo searches Rightmove"): with `technical` set, `detail` is never shown.
- Solid boxes are what the team built. `service: true` (dashed) marks outside services. `focal: true` gives the box the story turns on a slightly heavier edge.
- Each box: `label` (what it is), `note` (what it does, one line, shown in the box), `steps` (two or three that appear in turn), `live` (what the box puts out when the moment reaches it, as the product really shows it: a transcript line, a score, a status the screen displays), `detail` (formats, models, limits: the narration prints it in mono after the step's sentence, and leaves it out when the sentence already says it).
- With `technical` set, the diagram loops on its own with no text or buttons. `say` is then only read by screen readers, but still write it.
- `say`: the narration sentence for the step the box arrives in. Without one, the narration reads the box's label and note. When several boxes arrive together, one sentence on one of them covers all.
- `onRequest`: only for a step the real product runs when asked (TrueVoice's report, "Ask for the report"). Autoplay stops before it, and the text becomes the control that plays it.
- `tones`: the kinds of thing that travel (TrueVoice: audio, words, voice, flag), each with its `mark`: `'bar'` for a line that carries words, `'dot'` for everything else. A line takes its source box's tone unless it names one. There are no colours and no legend: the diagram is drawn in ink, with red only where the moment is.
- Modes: when a visitor picks between paths that really differ in the code (TrueVoice telehealth or in person, OffBabel speak or sign), declare `modes` (label and a one-line note, in the order the words show) and list on each box the modes it belongs to; boxes that list none are shared. The diagram gets a word per mode above it, hides the boxes the mode does not use and plays only its path. Two stages of one pipeline, or chains that always run together, are not modes. A shared box whose note, sentence or example output differs by mode gives `note`, `say` or `live` per mode (`{ speak: 'missed 1x' }`).
- Zones: `zones: [{ label: 'EXO', nodes: [...] }]` draws a grey area with its label behind boxes that share a place, such as what runs on one machine. The boxes must fill a rectangle of cells on their own.
- The key prints itself on old-format pages only: under a diagram with at least one dashed box it reads "Solid boxes are what we built, dashed ones are outside services." ("I" for a solo build), and with no dashed box it is left out. Never write it into `caption`, which is an optional sentence about the whole diagram, read before it plays.

## 5. The walkthrough

Three to five steps, four is ideal. Each is one moment in using the product:
`title`, one sentence of `text`, a screen, and up to three `points` whose
numbers sit on the screen (`at: [left %, top %]`, beside the thing and never
over its text or a face).

Screenshots never limit the design. Run the project and take new ones:

1. Clone the repo into the scratchpad and run its frontend on a free port. Read what a script does before running it. Never use Oriol's paid keys.
2. Drive it with Playwright (`channel: 'chrome'`) at 1280 by 800, `deviceScaleFactor: 2`, or 1000 by 625 at 2.4 when the interface leaves a lot of empty space. Use the product's own demo mode, or answer its API and WebSocket with `page.route` and `page.routeWebSocket`, sending the shapes its code really reads.
3. Capture whole screens, 16:10, exported at 2400 by 1500 as JPEG. No crops and no screen recordings. A product whose output is a video (Lantern) shows a good frame of it inside its own page.
4. Hide development overlays. Replace a real person's name or home address with a made-up one, on every screen. Leave out a screen where the product got it wrong (Lantern's routes went through walls). Use believable sample data, and say so in the walkthrough's `note`.
5. Look at every screen at full size. Footage or a photo inside it must never be shown larger than its own pixels: TrueVoice's call was sharp in a small tile and blurry when it filled the screen.

Real footage or none: no drawn people, no AI-made or AI-sharpened faces. When
teammates are on screen next to made-up data, tell Oriol to check they are
happy with it. If a project cannot run, tell Oriol what is missing before
falling back to old screenshots.

A changed image gets a new file name, or browsers keep showing the old one.

## 6. Images

- `thumbnail` (hero) and `cardImage`: a real photo, ideally the team with the prize. Open every photo before choosing.
- `photos`: two, three or four event photos, not repeating the hero; a single extra photo is left out, since it cannot make a grid. No `screenshots` gallery: the walkthrough shows the product. Photos never animate.
- Local files only, in `public/images/<slug>/`, resized: `sips --resampleWidth 1600 -s format jpeg -s formatOptions 80 in.png --out out.jpg` (keep the original when that makes it bigger). Strip location data from phone photos. A file the page no longer uses is deleted: the build fails on leftovers.
- Every image gets its own `alt` that describes what is in the picture.
- `cardFocus` (a CSS object-position such as `'center 35%'`) when the plate's crop cuts a face.
- Leave out any image that contradicts the product.

## 7. Check, look, report

`next build` shares `.next` with `npm run dev`: in a checkout where the dev
server runs, build in a git worktree instead.

1. `npx tsc --noEmit` and `npm test`.
2. `npm run build`: runs validation and the file checks. Fix every message.
3. `npm run test:browser`: every story page gets the case study checks.
4. Look at the page yourself, at 1280 and 375 wide, light and dark (Playwright screenshots), and stop at every walkthrough step. The tests prove things fit; only looking shows whether they read well, whether the numbers point at the right thing and whether every image is sharp.

Then give Oriol the local link and wait. Keep the report short: the text as
written, what was dropped from the old page and why, and the questions. One
project at a time. Commit only after Oriol approves: one sentence, no em dashes, no
AI attribution.

## 8. Log feedback

Every piece of feedback Oriol gives on a page goes in `FEEDBACK.md`: a dated
Log line, and a rule in its rules section (and here) when it applies to
every page.

## Common mistakes

| Mistake | Instead |
|---|---|
| Keeping the old page's copy because it was already live | Verify it like new copy; drop what has no source |
| A teammate linked to their GitHub profile | The name alone until Oriol gives a LinkedIn or site |
| `live: 'ADDRESS heard'`, written to fill the box | An output the product really shows |
| Trusting a green test run | Look at both screenshots |
| A moment written from thin evidence | Leave it out and ask Oriol |
| Leaving `team` out of a team build while the links are missing | List the names without `url`; the page would otherwise say "I" |
| A "What it isn't" section by default | Only for a limit nobody would assume |
| Changing a layout Oriol already liked while editing its text | Change only what was asked |
| Cropped or old screenshots because they were there | Run the project and capture whole screens |
