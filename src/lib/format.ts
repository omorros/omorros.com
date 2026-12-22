// Dates, spans of time and small numbers in words, as every page prints them.
// Dates come in as the data stores them: 'YYYY-MM-DD', 'YYYY-MM' or 'YYYY'.

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]

function monthName(date: string) {
  return MONTHS[Number(date.slice(5, 7)) - 1]
}

// 'April 2026' from '2026-04-18' or '2026-04', and '2021' from '2021'. A
// non-breaking space keeps the month with its year when a line wraps.
export function monthYear(date: string): string {
  const [year, month] = date.split('-')
  return month ? `${monthName(date)}\u00a0${year}` : year
}

// From one date to another, naming a shared year once: 'November to December
// 2025', 'December 2025 to April 2026', '2020 to 2023'. With no end, or an end
// in the same month, it is just the start.
export function rangeLabel(start: string, end?: string): string {
  const from = monthYear(start)
  if (!end || monthYear(end) === from) return from
  const sameYear = start.length >= 7 && end.length >= 7 && start.slice(0, 4) === end.slice(0, 4)
  return `${sameYear ? monthName(start) : from} to ${monthYear(end)}`
}

// Something still going on: 'since July 2026', 'since 2026'.
export function sinceLabel(start: string): string {
  return `since ${monthYear(start)}`
}

// Months since year 0, so two months can be subtracted.
function monthIndex(value: string) {
  const match = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(value)
  if (!match) throw new Error(`Invalid tenure month: ${value}`)
  return Number(match[1]) * 12 + Number(match[2]) - 1
}

// The month it is in London at that moment, which is what Oriol means by
// "now": on the last night of a month, UTC can still be a month behind.
function londonMonthIndex(now: Date) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/London',
    year: 'numeric',
    month: '2-digit',
  }).formatToParts(now)
  const year = Number(parts.find((part) => part.type === 'year')?.value)
  const month = Number(parts.find((part) => part.type === 'month')?.value)
  return year * 12 + month - 1
}

// Time in a role in whole months, counting both the first and the last month:
// '6 months', '1 year 3 months'. A role with no end runs to this month in
// London. Both ends need a month ('YYYY-MM'): a role dated by years alone has
// no honest length, so it throws rather than guess.
export function tenure(start: string, end: string | undefined, now: Date): string {
  const first = monthIndex(start)
  const last = end ? monthIndex(end) : londonMonthIndex(now)
  if (last < first) throw new Error(`Tenure ends before it starts: ${start}`)
  const total = last - first + 1
  const years = Math.floor(total / 12)
  const months = total % 12
  const parts: string[] = []
  if (years) parts.push(`${years} ${years === 1 ? 'year' : 'years'}`)
  if (months) parts.push(`${months} ${months === 1 ? 'month' : 'months'}`)
  return parts.join(' ')
}

const WORDS = [
  'zero',
  'one',
  'two',
  'three',
  'four',
  'five',
  'six',
  'seven',
  'eight',
  'nine',
  'ten',
  'eleven',
  'twelve',
  'thirteen',
  'fourteen',
  'fifteen',
  'sixteen',
  'seventeen',
  'eighteen',
  'nineteen',
  'twenty',
]

// 'nine' for 9. Numbers past twenty read better as digits in running text.
export function numberWord(n: number): string {
  return WORDS[n] ?? String(n)
}

// 'Nine wins' from 'nine wins', for a counted phrase that opens a sentence.
export function capitalise(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1)
}

// Text in the narrow facts grid and the lines under it, with the places a
// line must not break made fast, so a narrow cell never strands half a name.
// A hyphen inside a word, as in GPT-4o, ESP32-S3, faster-whisper and
// On-Device, becomes a non-breaking hyphen. A number keeps the word beside it
// ('14 classes', 'Java 17', '14 August 2026'), and a bracket keeps the word
// before it ('Grade (80%)'). Only the printed text changes: the data keeps
// its plain spaces and hyphens.
export function keepTogether(text: string): string {
  return text
    .replace(/(?<=[A-Za-z\d])-(?=[A-Za-z\d])/g, '‑')
    .replace(/(?<=\d) (?=[A-Za-z])|(?<=[A-Za-z]) (?=\d)| (?=\()/g, ' ')
}

// A person's name on one line, so 'Lu Min' never splits between two.
export function oneLine(name: string): string {
  return name.replaceAll(' ', ' ')
}
