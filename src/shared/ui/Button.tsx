import { LoaderCircle, type LucideIcon } from 'lucide-react'
import type { ButtonHTMLAttributes } from 'react'
import { buttonClasses, type ButtonSize, type ButtonVariant } from './buttonStyles'
import { classNames } from './classNames'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  readonly variant?: ButtonVariant
  readonly size?: ButtonSize
  /** Full width always. By default buttons are full width on phones and fit their text from sm up. */
  readonly fullWidth?: boolean
  /** Icon before the text (decorative). */
  readonly icon?: LucideIcon
  /** Disables the button and shows a loading text while a request is running. */
  readonly isLoading?: boolean
}

export function Button({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  icon: Icon,
  isLoading = false,
  type = 'button',
  disabled,
  className,
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || isLoading}
      aria-busy={isLoading || undefined}
      className={classNames(buttonClasses({ variant, size, fullWidth }), className)}
      {...rest}
    >
      {isLoading ? (
        <LoaderCircle aria-hidden className="size-4 shrink-0 animate-spin" />
      ) : (
        Icon && <Icon aria-hidden className="size-4 shrink-0" />
      )}
      {isLoading ? 'Cargando…' : children}
    </button>
  )
}
