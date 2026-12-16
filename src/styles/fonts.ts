import { Plus_Jakarta_Sans } from 'next/font/google'

/*
 * Plus Jakarta Sans, through next/font:
 * - downloaded at build time and served from our own domain (no request to Google
 *   at runtime, nothing to leak, nothing to block);
 * - one variable file covers every weight (200–800);
 * - "latin" only: French accents, œ, « » and € are included;
 * - preloaded, and next/font generates a size-adjusted fallback (Arial tuned to the
 *   same metrics), so swapping fonts doesn't move the layout (CLS stays 0).
 */
export const fontSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  display: 'swap',
  fallback: ['system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
})
