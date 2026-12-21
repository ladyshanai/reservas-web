import type { LucideIcon } from 'lucide-react'
import { Link, type LinkProps } from 'react-router'
import { buttonClasses, type ButtonStyle } from './buttonStyles'
import { classNames } from './classNames'

export interface ButtonLinkProps extends LinkProps, ButtonStyle {
  /** Icon before the text (decorative). */
  readonly icon?: LucideIcon
  /** Icon after the text, e.g. an arrow (decorative). */
  readonly trailingIcon?: LucideIcon
}

/** Navigation that looks like a button (it is still a link for assistive technologies). */
export function ButtonLink({
  variant,
  size,
  fullWidth,
  icon: Icon,
  trailingIcon: TrailingIcon,
  className,
  children,
  ...rest
}: ButtonLinkProps) {
  return (
    <Link className={classNames(buttonClasses({ variant, size, fullWidth }), className)} {...rest}>
      {Icon && <Icon aria-hidden className="size-4 shrink-0" />}
      {children}
      {TrailingIcon && <TrailingIcon aria-hidden className="size-4 shrink-0" />}
    </Link>
  )
}
