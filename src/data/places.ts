import { rangeLabel, sinceLabel } from '@/lib/format'

// The places Oriol has lived, newest first, as the About page shows them. Home
// counts them for its About row.

export interface Place {
  name: string
  // The year he moved there ('YYYY').
  from: string
  // The year he left. Left out for where he lives now.
  to?: string
  img: { src: string; alt: string }
  // Where a square crop centres, as a CSS object-position such as 'center
  // 60%'. Defaults to the centre.
  focus?: string
}

export const places: Place[] = [
  {
    name: 'London',
    from: '2026',
    img: { src: '/images/life/london.jpg', alt: 'London' },
  },
  {
    name: 'Cambridge',
    from: '2023',
    to: '2026',
    img: { src: '/images/life/cambridge.jpg', alt: 'Cambridge' },
    focus: 'center 60%',
  },
  {
    name: 'Manresa',
    from: '2005',
    to: '2023',
    img: { src: '/images/life/manresa.jpg', alt: 'Manresa' },
    // A centred square cuts the old bridge's arches at the right edge and
    // leaves the cathedral off to one side. This crop, the one Home used,
    // centres the cathedral and keeps the whole bridge.
    focus: '90% center',
  },
]

// The caption beside each photo: 'since 2026', '2023 to 2026'.
export function placeYears(p: Place): string {
  return p.to ? rangeLabel(p.from, p.to) : sinceLabel(p.from)
}
