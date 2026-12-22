import { useState } from 'react'
import { Button, type ButtonProps } from './Button'

export interface ConfirmButtonProps {
  /** Text of the first button, e.g. "Cancelar reserva". */
  readonly label: string
  readonly question: string
  readonly confirmLabel: string
  readonly onConfirm: () => void
  readonly isLoading?: boolean
  readonly variant?: ButtonProps['variant']
  readonly icon?: ButtonProps['icon']
  /** For the first button only, e.g. to keep it as wide as its text on phones. */
  readonly className?: string
}

/** Two-step action in place (no browser dialogs): first click asks, second click confirms. */
export function ConfirmButton({
  label,
  question,
  confirmLabel,
  onConfirm,
  isLoading = false,
  variant = 'secondary',
  icon,
  className,
}: ConfirmButtonProps) {
  const [isAsking, setIsAsking] = useState(false)

  if (!isAsking) {
    return (
      <Button variant={variant} icon={icon} className={className} onClick={() => setIsAsking(true)}>
        {label}
      </Button>
    )
  }
  return (
    <div className="flex flex-col gap-3 rounded-lg border border-danger-line bg-danger-soft p-3">
      <p className="text-sm font-medium text-danger-ink">{question}</p>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button
          variant="danger"
          size="sm"
          isLoading={isLoading}
          onClick={() => {
            onConfirm()
            setIsAsking(false)
          }}
        >
          {confirmLabel}
        </Button>
        <Button variant="secondary" size="sm" onClick={() => setIsAsking(false)}>
          No
        </Button>
      </div>
    </div>
  )
}
