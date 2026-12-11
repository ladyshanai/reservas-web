import type { HTMLAttributes } from 'react'
import { classNames } from './classNames'

export function Card({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={classNames('rounded-xl border border-slate-200 bg-white p-4 shadow-sm', className)}
      {...rest}
    />
  )
}
