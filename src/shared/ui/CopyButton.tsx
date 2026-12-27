import { Check, Copy } from 'lucide-react'
import { useState } from 'react'
import { buttonClasses } from './buttonStyles'

export interface CopyButtonProps {
  readonly text: string
  /** What is copied, for the name of the button: "alias" → "Copiar alias". */
  readonly what: string
  /** With the word "Copiar", where copying is one of the main actions. */
  readonly isLabelled?: boolean
}

type Result = 'COPIED' | 'FAILED'

/** Copies a short text and says so. If the browser does not let it, the text is still there to select. */
export function CopyButton({ text, what, isLabelled = false }: CopyButtonProps) {
  const [result, setResult] = useState<Result | null>(null)
  const Icon = result === 'COPIED' ? Check : Copy

  const copy = () => {
    // Without https there is no clipboard at all.
    Promise.resolve(navigator.clipboard?.writeText(text) ?? Promise.reject()).then(
      () => setResult('COPIED'),
      () => setResult('FAILED'),
    )
  }

  return (
    <span className="inline-flex items-center gap-2">
      <button
        type="button"
        onClick={copy}
        aria-label={`Copiar ${what}`}
        className={
          isLabelled
            ? buttonClasses({ variant: 'secondary' })
            : 'focus-ring inline-flex size-11 items-center justify-center rounded-lg text-brand transition-colors hover:text-brand-hover'
        }
      >
        <Icon aria-hidden className="size-5" />
        {isLabelled && 'Copiar'}
      </button>
      <span role="status" className="text-sm text-ink empty:hidden">
        {result === 'COPIED' && 'Copiado'}
        {result === 'FAILED' && 'No se pudo copiar'}
      </span>
    </span>
  )
}
