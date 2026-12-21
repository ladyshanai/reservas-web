export interface SkipLinkProps {
  /** Id of the main content. */
  readonly targetId: string
}

/** First tab stop of every layout: jumps over the header and the menu straight to the content. */
export function SkipLink({ targetId }: SkipLinkProps) {
  return (
    <a
      href={`#${targetId}`}
      className="focus-ring sr-only z-50 rounded-lg bg-surface px-4 py-2 font-semibold text-brand shadow-md focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
    >
      Saltar al contenido
    </a>
  )
}
