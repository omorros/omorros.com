import { Column, SectionTitle } from '@/components/site/ui'
import type { Project } from '@/data/projects'
import { SECTION } from './StoryBody'

// Result tables, such as model comparisons, set like a printed table: caption
// size, hairline rules in the underline colour, old-style figures that line
// up in their columns, and no stripes or boxes. The first column names the
// row, and the figures after it sit right, so their digits line up. A table
// too wide for a phone scrolls inside itself, never the page, and runs to the
// screen's edge there, so the cut-off column shows there is more.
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
                      className={`pb-2 align-bottom font-normal text-muted ${j === 0 ? 'pr-3 text-left sm:pr-4' : 'pl-3 text-right sm:pl-4'}`}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {t.rows.map((row, i) => (
                  <tr key={i} className="border-b border-under">
                    {row.map((cell, j) =>
                      j === 0 ? (
                        <th key={j} scope="row" className="py-2 pr-3 text-left align-top font-normal sm:pr-4">
                          {cell}
                        </th>
                      ) : (
                        <td key={j} className="whitespace-nowrap py-2 pl-3 text-right align-top sm:pl-4">
                          {cell}
                        </td>
                      ),
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}
    </Column>
  )
}
