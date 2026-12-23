import { Badge, type BadgeTone } from '../ui'
import { BOOKING_STATUS_LABELS, type BookingStatus } from './bookingStatus'

/** Color family of each status: green done or confirmed, yellow waiting, red ended badly. */
const STATUS_TONES: Record<BookingStatus, BadgeTone> = {
  REQUESTED: 'warning',
  QUOTED: 'brand',
  PENDING_PAYMENT: 'warning',
  CONFIRMED: 'success',
  PICKED_UP: 'brand',
  REJECTED: 'danger',
  CANCELLED: 'neutral',
  EXPIRED: 'neutral',
  COMPLETED: 'success',
}

export interface StatusBadgeProps {
  readonly status: BookingStatus
  /** Other words for each status, where the usual ones do not fit. */
  readonly labels?: Readonly<Record<BookingStatus, string>>
}

export function StatusBadge({ status, labels = BOOKING_STATUS_LABELS }: StatusBadgeProps) {
  return <Badge tone={STATUS_TONES[status]}>{labels[status]}</Badge>
}
