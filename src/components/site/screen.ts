// Screen captures, unlike photos, get a hairline frame: a white product
// screen on the white page, or a dark one on the dark page, would otherwise
// lose its edge. The frame is `under` in light mode and the stronger `line`
// in dark mode, where `under` barely shows against a black screen. In dark
// mode the capture is also dimmed a little, so a white screen does not glare
// on the dark page. Photos are left as they are.
export const SCREEN = 'border border-under dark:border-line dark:brightness-[.9]'

// The same frame for a box that crops a capture inside it, such as a plate:
// the border goes on the box and the dimming on the image.
export const SCREEN_BOX = 'border border-under dark:border-line'
export const SCREEN_IMAGE = 'dark:brightness-[.9]'
