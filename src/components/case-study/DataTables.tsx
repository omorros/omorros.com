import { Column, SectionTitle } from '@/components/site/ui'
import type { Project } from '@/data/projects'
import { SECTION } from './StoryBody'

// Result tables, such as model comparisons, set like a printed table: caption
// size, hairline rules in the underline colour, old-style figures that line
// up in their columns, and no stripes or boxes. The first column names the
// row, and the figures after it sit right, so their digits line up.
//
// On a phone the first column takes most of the width ('EfficientNetB0',
// 'YOLOv8s + EfficientNetB0'), which pushed the last figure column out of
// sight and squeezed the headers to four lines. So below 640px each row's
// name moves onto a line of its own above its figures, and the figures get
// the whole width. The name row is a row group header, so a screen reader
// still pairs each figure with its row. The first figure column then starts
// at the edge, a figure keeps its number and unit together but a word before
// it ('about') can wrap above it, and a long header can break where its data
// marks it with a soft hyphen ('Param-eters'), so the table fits a 320px
// phone. If a table is ever still too wide, it
// scrolls inside itself, never the page, and runs to the screen's edge so
// the cut-off column shows there is more.
// A number and the unit after it never part: '56.9 MB', '24.8 h'.
const figure = (cell: string) => cell.replace(/(\d) /g, '$1\u00a0')

export function DataTables({ tables }: { tables: NonNullable<Project['caseStudy']['tables']> }) {
  return (
    <Column>
      {tables.map((t, n) => (
        <section key={t.title} className={SECTION}>
          <SectionTitle id={`table-${n + 1}`}>{t.title}</SectionTitle>
          <div className="-mx-6 mt-[.7em] overflow-x-auto px-6 sm:mx-0 sm:px-0">
            <table
              aria-labelledby={`table-${n + 1}`}
              className="w-full border-collapse text-caption [font-variant-numeric:oldstyle-nums_tabular-nums]"
            >
              <thead>
                <tr className="border-b border-under">
                  {t.headers.map((h, j) => (
                    <th
                      key={h}
                      scope="col"
                      className={`pb-2 align-bottom font-normal text-muted ${j === 0 ? 'pr-3 text-left max-sm:hidden sm:pr-4' : `${j === 1 ? 'max-sm:pl-0' : 'pl-3'} text-right sm:pl-4`}`}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              {t.rows.map((row, i) => (
                <tbody key={i}>
                  {/* Phones only: the row's name on its own line, across
                      every figure column. */}
                  <tr className="sm:hidden">
                    <th scope="rowgroup" colSpan={row.length - 1} className="pt-2 text-left font-normal">
                      {row[0]}
                    </th>
                  </tr>
                  <tr className="border-b border-under">
                    {row.map((cell, j) =>
                      j === 0 ? (
                        <th key={j} scope="row" className="py-2 pr-3 text-left align-top font-normal max-sm:hidden sm:pr-4">
                          {cell}
                        </th>
                      ) : (
                        <td key={j} className={`pb-2 text-right align-top sm:whitespace-nowrap sm:py-2 sm:pl-4 ${j === 1 ? 'max-sm:pl-0' : 'pl-3'}`}>
                          {figure(cell)}
                        </td>
                      ),
                    )}
                  </tr>
                </tbody>
              ))}
            </table>
          </div>
        </section>
      ))}
    </Column>
  )
}
