import { ImageResponse } from 'next/og'

export const size = {
  width: 180,
  height: 180,
}

export const contentType = 'image/png'

// The favicon's letter: the outline of the lowercase o of EB Garamond 500, in
// the same 32 by 32 space as icon.svg. Copy it from there if the glyph changes.
const O =
  'M15.10 29.97Q11.44 29.97 8.45 28.27Q5.47 26.56 3.73 23.61Q2 20.66 2 16.87Q2 14.04 3.09 11.41Q4.18 8.78 6.17 6.66Q8.17 4.54 10.80 3.28Q13.43 2.03 16.45 2.03Q20.24 2.03 23.32 3.86Q26.40 5.69 28.20 8.65Q30.00 11.60 30.00 15.13Q30.00 18.99 28.33 22.39Q26.66 25.79 23.35 27.88Q20.05 29.97 15.10 29.97ZM16.45 27.72Q18.31 27.72 19.79 26.98Q21.27 26.24 22.10 24.70Q22.87 23.22 23.16 21.07Q23.45 18.92 23.45 16.67Q23.45 13.46 22.42 10.64Q21.39 7.81 19.60 6.08Q17.80 4.34 15.36 4.34Q13.88 4.34 12.69 4.83Q11.50 5.31 10.54 6.46Q9.32 7.94 8.94 10.28Q8.55 12.63 8.55 15.39Q8.55 18.47 9.58 21.30Q10.61 24.12 12.37 25.92Q14.14 27.72 16.45 27.72Z'

// Home screen icon: the same o in ink on a full-bleed white square, about
// half the icon wide, so it sits well clear of the corners iOS rounds off.
export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#FFFFFF',
        }}
      >
        <svg width="180" height="180" viewBox="-10 -10 52 52" xmlns="http://www.w3.org/2000/svg">
          <path d={O} fill="#1C1C1C" fillRule="evenodd" />
        </svg>
      </div>
    ),
    {
      ...size,
    },
  )
}
