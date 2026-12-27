# Case study format: feedback log

Running record of Oriol's feedback and the decisions behind the project page
format, so it can become a `write-case-study` skill and be replicated across
every project. Newest entries at the bottom of the log. Add to it every time
Oriol gives feedback on a project page.

Pilot: TrueVoice (`src/data/projects/truevoice.ts`, `caseStudy.story`),
rendered by `src/components/case-study/StoryBody.tsx` and
`src/components/site/flow-diagram/`. Every project now uses the story format; the
old layout (problem, what I built, what it does) was removed after the
rollout.

## The format, as it stands

Order on the page:

1. Title, then the one-line description. The **insight** ("Patients
   minimise. Voices don't.") stays in the data for search engines but is
   not shown, since the rebrand.
2. **Facts grid**: event, when, result (derived from the project's `event`,
   dates and award prizes, or the award titles when there are no prizes),
   **Team** with each teammate's name linked (LinkedIn or their own site),
   the story's own facts (stack), then code, report and data. Each award's
   description is a grey line under the grid.
3. Hero image: a real photo, ideally the team with the prize.
4. **Why it matters**: two or three plain sentences.
5. **What it looks like**: the scroll walkthrough, three to five steps, each
   with a whole screen in a small browser window that opens large.
6. **How it works**: the diagram, looping with no text or buttons, then one
   **technical paragraph** for engineers.
7. **A story moment** from the build, when there is a real one (TrueVoice:
   "The last ten minutes").
8. Photos, still.
9. "Next project:" with the next project's name.

Since 25 December 2026 this is the format, approved on TrueVoice. Projects
that have not moved over still show **Decisions** and a screenshot gallery.

Optional: **What it isn't**, only for a limit a reader would not assume.
Left out by default (see the rules).

## Rules that came from feedback

- **Team project, not a solo one.** Write "we" throughout. No "My part"
  section, no individual roles, no commit or line counts. Commits are not a
  measure of contribution. Individual parts are for interviews, not the
  page. Teammates are credited by name, linked, in the facts grid.
- **Lead with the insight**, not with "The problem". The old Devpost-style
  problem / what I built / what it does reads like a form. Since the
  rebrand the insight line is not printed, but it still frames the story
  and goes to search engines.
- **Show skill in one technical paragraph.** It replaced the decisions
  section, which Oriol found to be waffle.
- **Real stories are welcome.** Dramatic, true moments from the build (the
  call breaking minutes before the deadline, fixed with five minutes left,
  submitted with a minute to spare, then winning because of it) belong on
  the page, told plainly in the team voice.
- **Only verified facts.** Copy comes from the project's verified notes in
  `~/Developer/personal/progress/projects/extracts/` and the repo, or from
  Oriol directly. Drop anything unmeasured or hard-coded (TrueVoice's
  "under a second", backed only by a hard-coded 842 ms, was removed). Word
  unproven premises carefully: say what the code does, not what was never
  tested.
- **No obvious caveats.** Do not add a limits section that states what any
  hackathon build obviously is (a prototype, no login, not validated). It
  reads as padding and pulls the page down. Use "What it isn't" only for a
  limit a reader would genuinely not assume.
- **No build time.** Some projects took a day, others months of an evening
  or two a month, so "Built in" says nothing useful. Keep the stack and the
  team. The build rejects a "Built in" fact.
- **Teammates as Oriol names them** ("Bill", not the LinkedIn name), linked
  to LinkedIn or their own site. Until Oriol gives a link, the name stands
  alone.
- **No new claims about Oriol** ("my best work came out of hackathons" was
  rejected). Keep Oriol's own wording whenever it is given.
- **Copy style**: plain English, short sentences, no em dashes, no AI
  buzzwords, British spelling.
- **Every project has a card**, now a plate or a row. No pages without
  one: a project Oriol no longer wants shown is dropped fully (file,
  images, every link), not kept as an orphan page.
- **Month and year, verified.** Every project shows when it was built as
  month and year ("April 2026", or "December 2025 to April 2026" for one
  that ran over months), on its page and its plate or row. The date comes
  from the verified notes or the git history, never a guess; with no
  verified month, the year stands alone, unless Oriol picks the month
  (BK-Shoot shows Apr 2021, when it was first shown, by his call).
- **Link every public dataset** a project published, where the page talks
  about it and beside the code link (SnapShelf's test set on Hugging Face).
- **Names as they are.** "Oriol Morros Vilaseca" stays in page titles, and
  "RGC" and "Really Good Culture" stay as the copy has them.
- **Each prize reads as its own win.** Never merge two prize names into one
  phrase ("Cosine and EXO Labs Track Winner" read as one prize). An overall
  win is not a track win: the award line says which track the team entered,
  never that it won that track.

## The diagram archetype (rated 10/10 by Oriol)

Built as our own component, not Mermaid: Mermaid brings a library and a
foreign style. Inspired by a reference video Oriol sent (dark neon pipeline
with colour-coded packets, boxes with inner steps, live state), but kept in
the site's own style. Since the rebrand (2026-12-20) that style is ink on
the page: no panel, no colours and no legend, with red only where the
moment is.

- **Data driven**: `story.flow.nodes` and `story.flow.edges`.
  - Node: `label`, `note` (shown in the box), optional `steps` (appear in
    turn), `live` (what the box shows when the moment reaches it), `say`
    (the narration sentence for its step), `detail` (formats, models,
    limits, printed in mono after the sentence unless the sentence already
    says it), `tone`, grid `col` and `row`, `service` for third-party
    services, `focal` for the box the story turns on, and `onRequest` for a
    step that waits for the reader. `note`, `say` and `live` can differ by
    mode.
  - Edge: `[from, to, tone?]`, tone defaults to the source box's tone.
  - `phone` sets a box's place on phones when the derived one reads badly.
- **Tones** say what travels, as a mark: a short bar for words, a dot for
  everything else.
- **Solid boxes are what we built, dashed are outside services.** The
  diagram prints that key itself, and only when it has a dashed box.
- **The moment**: it plays once when it comes into view. A small red mark
  travels each line and draws a red stroke behind it; the box it reaches
  turns red, its steps and live text appear and stay, and a sentence under
  the diagram says what is happening. It stops before a step on request, or
  at the end, and rests with the path traced. Plain word controls: Pause,
  Back, Next, Replay. Written straight to the DOM.
- **Layout**: a grid read left to right from 768px and top to bottom below
  it; lines are measured from the real boxes and follow the reading
  direction, with right-angle bends. The figure runs wider than the text
  column.
- **Accessibility**: reduced motion means no autoplay, and Back and Next
  swap steps at once. The arrow keys step and space pauses. Screen readers
  hear the narration and get every step as a list.

## Images (from feedback on project cards)

- Card and hero: a real photo, ideally the team with the prize (TrueVoice
  style). Product screenshots go in the gallery at the bottom.
- Keep grids even (two, three or four). Avoid images whose content
  contradicts the product (a fruit photo next to a list of detected items
  that are not in it was removed from SnapShelf).
- Resize to 1600px wide (cover) or 1400px (squares), strip metadata.

## Checks

The pilot's Playwright scripts now live in the repo (`tests/browser/`) and
read the project data, so every project in the story format gets them:
the facts grid, teammates linked, award lines, section names in the right
voice, trade-offs, no "My part", no commit counts, the next project, and
the diagram (every box, no overlaps, fits its frame on laptop and phone,
every box of each mode reached, the key only with a dashed box, no detail
repeating its sentence). TrueVoice's diagram is also checked for how it
plays and copes with interruptions. Every page in the sitemap is also
checked for broken images, missing alt text, console errors and sideways
scroll.

## Log

- 2026-10-25: Asked for research on better ways to present projects than
  problem / what I built / what it does. Chose insight first, at a glance,
  diagram, decisions with trade-offs, limits. Piloted on TrueVoice.
- 2026-10-25: Asked for a diagram like Mermaid but customised to the site.
  First version: static boxes and lines with flowing dots.
- 2026-10-25: Sent a reference video; wanted it more elaborate, still in the
  site's style. Added tones, details, steps, live text, the looping scene,
  the legend and the wide figure. Rated the diagram 10/10.
- 2026-10-25: Told the deadline story; added it as "The last ten minutes"
  and made the call decision's trade-off say it nearly cost the submission.
- 2026-10-25: Gave teammates' LinkedIn profiles to credit them.
- 2026-10-25: No commits, no "My part", tell it as the team's project.
  Teammates moved to the top as the Team fact. "Decisions we made", "we" in
  the story, caption says "what we built".
- 2026-10-25: Asked to keep this log so the format becomes a skill and can
  be rolled out to every project.
- 2026-10-25: Remove "What it isn't": no login and prototype status are
  obvious for a hackathon project. Section made optional and dropped from
  TrueVoice.
- 2026-10-25: Code restructured: one file per project, groups in index.ts,
  validation that fails the build, browser checks in the repo. The event and
  result facts are now derived, after TrueVoice's result had drifted into
  three wordings. Basket's prize reads "Best Use of Tavily, 1st place".
  Solo projects say "I", team projects "we".
- 2026-10-25: The write-case-study skill was written and tested: a fresh
  agent migrating Lantern without it kept unverified award text, linked
  teammates by GitHub handle, invented diagram text and never looked at the
  page; with it, it did none of those.
- 2026-10-25: Lantern reviewed. Show Bill as "Bill". No 3D rooms (the
  Hunyuan World code never merged). No story moment. The H Company photo is
  Abai, a friend who works at H Company and was at the hackathon.
- 2026-10-25: Remove "Built in" from every page: build time varies from one
  day to months. Roll the format out to every project; Oriol reviews them
  all afterwards.
- 2026-10-25: Rolled out to all 15 projects by six agents in parallel, each
  following the skill. Their findings: old pages overstated facts (WILDSCAN's
  500 words in 8 languages were 100 in 5; the CNN page's numbers came from an
  earlier run; Basket has no LLM, so not "five AI agents"), team builds were
  written as "I", and on phones long words spilled out of diagram boxes. The
  diagram now runs edge to edge on phones, the browser checks fail on spilled
  text, and the build fails on unused image files.
- 2026-10-25: WILDSCAN: Oriol wants the landing page screenshot back as the
  cover, as before the rollout. Keep a cover Oriol chose unless he asks to
  change it.
- 2026-10-25: Hamyway City: asked where Jev was. It was in the diagram, but
  not credited on voice, where it checks every promise on a call; the gate
  now names Claude, which the README says scores safety instead of Jev.
  Name each outside service in every box where it really runs.
  Then: draw it too. Voice now has its own line into the Jev box.
- 2026-10-26: SnapShelf: the page only mentioned the 120 kitchen photos.
  The CNNs were trained on three public datasets merged into 120,842 images;
  the 120 photos were the test set. Show every dataset a project used, with
  its role (training or testing).
- 2026-10-26: Show every mode a product has: a tab per mode over one
  diagram. An assessment of the code found five: TrueVoice (telehealth, in
  person), OffBabel (speak, sign), SnapShelf (photo, barcode), Echo (record,
  ask) and Hamyway City (written case, live call). OffBabel: Oriol asked to
  frame it as running inside EXO; only the tutor and its second check run on
  EXO, so the diagram shades those two as an EXO zone and the copy says
  everything else runs beside it on the same Mac.
- 2026-12-13: Dropped the three unlisted projects fully instead of keeping
  orphan pages: their files, images, the unlisted group and every link to
  them. Every project now has a card.
- 2026-12-13: Every project shows month and year, not only the year: on the
  case study, the cards on /projects and /hackathons and the share image.
  `year` became `date` (and `endDate` for builds that ran over months),
  taken from the verified notes or the git history, never guessed. BK-Shoot
  had only the dates it was shown and awarded; Oriol chose Apr 2021, when it
  was first shown.
  The event and award titles lost their year, which now comes from the date.
- 2026-12-13: Link every public dataset a project published. SnapShelf's
  kitchen photo test set is on Hugging Face (CC BY 4.0): linked from the
  Test set fact, beside the code link and in llms.txt.
- 2026-12-13: Oriol reaffirmed no "My part" sections: projects are team
  work, and GitHub shows who contributed what. He keeps "Oriol Morros
  Vilaseca" in page titles and "RGC" / "Really Good Culture" as they are.
- 2026-12-20: The rebrand, approved by Oriol, redrew the page and the
  diagram. The insight line and the meta line are no longer printed, the
  facts grid replaces the at a glance strip, the trade-off shows in grey
  without a label, and Back and the pager became one "Next project:" line.
  The diagram is drawn in ink with one red mark per hop, plays once and
  rests, and prints its own key. Tones lost their colours and legend and
  gained a bar or dot mark; boxes gained `say`, `onRequest` and `focal`.
- 2026-12-20: OffBabel's two track wins printed as "Cosine and EXO Labs
  Track Winner", which read as one prize. Every prize now keeps its own
  name, the Result cell gives each its own line, and the listing pages wrap
  between prizes, never inside one.
- 2026-12-20: TrueVoice's award line said "first place ... in the Voice &
  Medical track", next to "Overall Winner". Oriol: the event had an overall
  winner above the track winners, and TrueVoice won overall after entering
  the Voice & Medical track. The line now says first place overall, built
  for that track.
- 2026-12-23: The long copy does not sound like Oriol and reads as AI. Pages
  become short pitches: anyone understands them, GitHub has the detail.
  Decisions dropped, one technical paragraph added to show skill.
- 2026-12-24: Reference for the walkthrough: javiyawe.es. A first version
  that changed on click was rejected; it scrolls, with the screen pinned in
  a small Mac browser window. Whole screens, not crops. No clips, and no
  animation on the photos at the bottom.
- 2026-12-24: Drawn people in the call looked fake. Use the team's real
  footage inside the real interface.
- 2026-12-24: The compression finding came from Oriol: ask what was hardest
  or most surprising before writing the technical paragraph.
- 2026-12-24: The diagram loops with no Pause or Replay. "An LLM" in the
  text, not Claude. Indigo first in the team. Page approved.
- 2026-12-25: The full-screen call was blurry, since its footage is about
  500 pixels wide. Its step was folded into the doctor's live screen, where
  the same footage is sharp. Never show an image larger than its pixels.
- 2026-12-25: From the About page: what Oriol says to explain is not copy,
  keep it professional, and do not change a layout nobody asked to change.
- 2026-12-25: Lantern: Oriol says the video generation was the hardest part,
  since nobody on the team had done it before, and that there is no story to
  tell, so the page has no moment. The idea to get across: firefighters watch
  it in the truck, on the way.
- 2026-12-25: Lantern: the generated video came off the page. It had a bed
  beside a bathroom sink, and Oriol does not want flawed output shown. A
  still of the video page took its place. Check every frame before using
  generated media. Say plainly how it works (H Company's agent searches
  Rightmove), and name the tools in the diagram.
- 2026-12-25: Lantern: Oriol liked the firefighter in the hallway, but not
  the prompt wording quoted after it ("no people", "deserted"). In the
  technical paragraph, name the technique (negative prompts) instead of
  quoting the prompt.
- 2026-12-25: Oriol asked for all the remaining pages in one go, done in
  parallel: read each repo in depth, name the outside tools in plain sight,
  check that images make sense and do not contradict the text, professional
  wording, brief and super clear.
- 2026-12-25: A phone app's walkthrough sets `bare: true`, a plain frame
  with no browser bar (SnapShelf). Any count on a screen must agree with the
  text (a Hamyway screen said 20 cases where the page said 30).
- 2026-12-26: Oriol's answers on the ten pages. WILDSCAN scraped with Bright
  Data's MCP, and its proxies opened Facebook Marketplace for Thailand,
  Vietnam and other countries. BK-Shoot is told as Oriol's alone, with no
  mention of the co-presenter. OffBabel may say Cosine helped build it (a
  teammate used it, so write "we"). The third person in Echo's photo is from
  Superlinked. The people in the BK-Shoot and OffBabel videos agreed to be
  shown. Oriol is unsure what ran in Basket's demo, so claim only what the
  code shows.
