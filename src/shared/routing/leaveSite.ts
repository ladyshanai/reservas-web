/**
 * Takes the browser to a page of another site. Only for addresses already checked against a fixed list.
 * It waits until the person comes back with the browser's Back button (which may show this page as they
 * left it), so a button stays busy while the other site loads and works again afterwards.
 */
export function leaveSite(url: string): Promise<void> {
  return new Promise((resolve) => {
    window.addEventListener('pageshow', () => resolve(), { once: true })
    window.location.assign(url)
  })
}
