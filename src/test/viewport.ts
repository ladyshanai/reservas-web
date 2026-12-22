import { vi } from 'vitest'

/** Every media query matches from now on, until the end of the test (jsdom is 1024 px wide). */
export function showWideScreen() {
  const matchMedia = window.matchMedia.bind(window)
  vi.spyOn(window, 'matchMedia').mockImplementation((query) =>
    Object.defineProperty(matchMedia(query), 'matches', { value: true }),
  )
}
