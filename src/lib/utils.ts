import { type ClassValue, clsx } from 'clsx'
import { extendTailwindMerge } from 'tailwind-merge'

// tailwind-merge has to know the site's own type sizes. Otherwise it reads
// text-caption as a colour and drops it when a colour such as text-muted
// follows it.
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      'font-size': [{ text: ['body', 'caption', 'section', 'display'] }],
    },
  },
})

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// Lifted from syedsubhan.in/lib/utils - fires a haptic vibration on supported devices.
// Used everywhere a click/nav happens (5 = tap, 10 = nav, 15+ = emphasis).
export function triggerHaptic(pattern: number | number[] = 10) {
  if (typeof window !== 'undefined' && window.navigator?.vibrate) {
    window.navigator.vibrate(pattern)
  }
}
