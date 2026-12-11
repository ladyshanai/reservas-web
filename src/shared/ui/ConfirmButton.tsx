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
}

/** Two-step action in place (no browser dialogs): first click asks, second click confirms. */
export function ConfirmButton({
  label,
  question,
  confirmLabel,
  onConfirm,
  isLoading = false,
  variant = 'secondary',
}: ConfirmButtonProps) {
  const [isAsking, setIsAsking] = useState(false)

  if (!isAsking) {
    return (
      <Button variant={variant} onClick={() => setIsAsking(true)}>
        {label}
      </Button>
    )
  }
  return (
    <div className="flex flex-col gap-2">
      <p className="font-medium">{question}</p>
      <div className="flex gap-2">
        <Button
          variant="danger"
          isLoading={isLoading}
          onClick={() => {
            onConfirm()
            setIsAsking(false)
          }}
        >
          {confirmLabel}
        </Button>
        <Button variant="secondary" onClick={() => setIsAsking(false)}>
          No
        </Button>
      </div>
    </div>
  )
}
