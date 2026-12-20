// The layout every share card uses, drawn by next/og at 1200 by 630: a title
// in ink and one line under it in muted, left aligned on white, with the
// site's colours and EB Garamond from ogFonts(). No frame and no photo, so it
// reads like the site's own pages.

const INK = '#1C1C1C'
const MUTED = '#6F6F6F'

export function ShareCard({ title, line }: { title: string; line?: string }) {
  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        padding: 96,
        background: '#FFFFFF',
        fontFamily: 'EB Garamond',
      }}
    >
      <div style={{ display: 'flex', fontSize: 72, fontWeight: 500, lineHeight: 1.2, color: INK }}>
        {title}
      </div>
      {line && (
        <div
          style={{
            display: 'flex',
            marginTop: 28,
            fontSize: 34,
            lineHeight: 1.45,
            color: MUTED,
            // Even lines, so a sentence never ends on one stranded word.
            textWrap: 'balance',
          }}
        >
          {line}
        </div>
      )}
    </div>
  )
}
