import { Spinner } from '../shared/ui'

/** While the first page of the panel is downloaded: nothing else is on screen yet. */
export function AppLoading() {
  return (
    <main className="flex min-h-dvh items-center justify-center px-4">
      <Spinner />
    </main>
  )
}
