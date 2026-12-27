import { defineFlow, defineProject } from './schema'

export default defineProject({
  title: 'Lantern',
  description: 'A tool that shows firefighters the inside of a burning home while they’re still on the way.',
  tags: ['Python', 'Next.js', 'FastAPI', 'OpenAI'],
  link: 'https://github.com/omorros/Lantern',
  slug: 'lantern',
  lastModified: '2026-12-25',
  category: 'hackathon',
  event: '{Tech: Europe} × VEED Hackathon · London',
  date: '2026-08-22',
  caseStudy: {
    thumbnail: { src: '/images/lantern/team-veed.jpg', alt: 'The three Lantern teammates with their arms around each other under the VEED neon sign' },
    cardImage: { src: '/images/lantern/team-veed.jpg', alt: 'The three Lantern teammates with their arms around each other under the VEED neon sign' },
    photos: [
      { src: '/images/lantern/presenting.jpg', alt: 'Presenting Lantern beside a screen showing photos of a building’s rooms' },
      { src: '/images/lantern/team-building.jpg', alt: 'The team building Lantern around a table of laptops and drinks' },
      { src: '/images/lantern/h-company.jpg', alt: 'With Abai, a friend from H Company who was at the hackathon, both giving a thumbs up' },
      { src: '/images/lantern/working.jpg', alt: 'Working on Lantern on a laptop during the hackathon' },
    ],
    story: {
      insight: 'Know the building before you go through the door.',
      facts: [
        { label: 'Stack', value: 'Python, FastAPI, Next.js, OpenAI, H Company, fal' },
      ],
      context:
        'When firefighters get to a burning home, they often don’t know what it looks like inside. During the 999 call, Lantern sends an H Company agent to property sites like Rightmove to get the floor plan and the photos of the home. Then it turns them into a short video of the way in, so the crew can plan in the truck. In [one experiment](https://doi.org/10.3390/fire8030114), firefighters who had a floor plan showing where the person was found them in a third less time.',
      walkthrough: {
        name: 'Lantern',
        note: 'The call and the address are made up. The photos are from a real listing.',
        steps: [
          {
            title: 'It listens to the 999 call',
            text: 'While the caller talks, it picks out what the crew needs to know.',
            image: { src: '/images/lantern/call.jpg', alt: 'Lantern’s dispatch screen with the caller’s words, and the address, the fire and the person inside marked in red under them' },
            points: [
              { text: 'Where the house is', at: [44.8, 39.1] },
              { text: 'Where the fire started', at: [59, 52] },
              { text: 'Who’s still inside', at: [42.9, 64.3] },
            ],
          },
          {
            title: 'It finds the home online',
            text: 'An H Company agent searches Rightmove like a person would, finds the listing and saves the photos and the floor plan.',
            image: { src: '/images/lantern/listing-photos.jpg', alt: 'Photos of the home from its listing, with the front, the living room, the garden, a bedroom and the kitchen' },
            points: [
              { text: 'The front, to know which door', at: [18.9, 24.1] },
              { text: 'The kitchen, where the fire is', at: [45.4, 55.1] },
            ],
          },
          {
            title: 'The crew sees the way in',
            text: 'It makes a 10-second video from the street to the fire, to watch in the truck.',
            image: { src: '/images/lantern/video-page.jpg', alt: 'Lantern’s video page as the video reaches the kitchen, with the photos of the home open in the corner' },
            points: [
              { text: 'The video, arriving at the kitchen', at: [50, 12] },
              { text: 'The photos stay one tap away', at: [62, 35] },
            ],
          },
        ],
      },
      flow: defineFlow({
        tones: {
          call: { mark: 'bar' },
          building: { mark: 'dot' },
          brief: { mark: 'dot' },
        },
        nodes: [
          { id: 'stt', label: 'Speech to text', note: 'OpenAI writes down the 999 call', detail: 'gpt-4o-mini-transcribe', live: '“The kitchen’s on fire.”', say: 'OpenAI writes down the 999 call as it happens.', tone: 'call', col: 0, row: 1, service: true },
          { id: 'extract', label: 'Key details', note: 'GLiNER2 picks out the address, the fire and who’s inside', detail: 'on Pioneer', live: 'Casualty: front bedroom', say: 'GLiNER2 picks out the address, where the fire is and who’s inside.', tone: 'call', col: 1, row: 1, service: true },
          { id: 'agent', label: 'Listing agent', note: 'H Company’s Holo searches Rightmove in a real browser', detail: 'Holo 3.1 · Playwright', live: '12 photos and a floor plan', say: 'With the address, an H Company agent finds the home on Rightmove, while an LLM reads the street from Google Maps.', tone: 'building', col: 2, row: 0 },
          { id: 'outside', label: 'Street view', note: 'An LLM reads the front of the house from Google Maps', detail: 'gpt-5', live: 'Terraced house, 2 storeys', tone: 'building', col: 2, row: 2 },
          { id: 'rooms', label: 'Room map', note: 'Turns the floor plan into rooms and doors', detail: 'gpt-5 points · code draws', live: '9 rooms', say: 'The floor plan becomes a map of the rooms and the doors between them.', tone: 'building', col: 3, row: 0 },
          { id: 'route', label: 'Route', note: 'From the street to the person inside', detail: 'along the room map', live: 'In through the front door', say: 'It plans the way in, from the street to the person inside.', tone: 'brief', col: 3, row: 1 },
          { id: 'director', label: 'Camera directions', note: 'An LLM reads the floor plan and writes the shot', detail: 'gpt-5', say: 'An LLM reads the floor plan and writes the directions for the camera.', tone: 'brief', col: 4, row: 1 },
          { id: 'video', label: 'Video', note: 'Kling makes one shot from the street to the fire', detail: 'Kling O1 on fal', live: '10s video ready', say: 'Kling, on fal, makes one video from the street to the fire.', tone: 'brief', col: 4, row: 2, service: true, focal: true },
        ],
        edges: [
          ['stt', 'extract'],
          ['extract', 'agent'],
          ['extract', 'outside'],
          ['extract', 'route'],
          ['agent', 'rooms'],
          ['rooms', 'route'],
          ['outside', 'route'],
          ['route', 'director'],
          ['director', 'video'],
        ],
        // On a phone the street reader and the listing agent share a row,
        // the room map sits under the agent at half the width, and the
        // address line runs straight down the gap between them into Route.
        phone: {
          outside: { col: 0, row: 2 },
          agent: { col: 1, row: 2 },
          rooms: { col: 1, row: 3 },
          route: { col: 0, row: 4 },
          director: { col: 0, row: 5 },
          video: { col: 0, row: 6 },
        },
      }),
      team: [
        { name: 'Mykyta Yakivets', url: 'https://www.linkedin.com/in/mykyta-yakivets/' },
        { name: 'Bill', url: 'https://www.linkedin.com/in/ton-hoang-nguyen/' },
      ],
      technical:
        'None of us had worked with video generation before, and it was the hardest part to get right. We started with one clip per doorway, but listings rarely show hallways or stairs, so most of the route had no photo to work from. We switched to a single 10-second shot. It starts on a real photo of the front of the house and ends on a real photo of the room with the fire, so the model only makes up the walk between them. An LLM reads the floor plan and writes the camera directions. The first videos still didn’t make sense. One had a firefighter standing in the hallway, even though the prompt ruled people out. The model doesn’t support negative prompts, so naming something we didn’t want made it more likely to appear. Describing the scene we wanted, instead of what to leave out, worked much better.',
    },
    awards: [
      {
        title: 'Overall Winner - {Tech: Europe} \u00d7 VEED Hackathon',
        prizes: ['Overall Winner'],
        description: 'First place overall at the {Tech: Europe} \u00d7 VEED Summer Lock-In in London.',
      },
      {
        title: 'Best Use of fal',
        prizes: ['Best Use of fal'],
        description: 'A second prize at the same event. The video of the way in is made on fal.',
      },
    ],
  },
})
