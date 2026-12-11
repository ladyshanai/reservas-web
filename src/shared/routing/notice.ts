/** One-time message passed in the navigation state (e.g. "booking confirmed"). */
export interface NoticeState {
  readonly notice: string
}

export function noticeState(notice: string): NoticeState {
  return { notice }
}

export function readNotice(state: unknown): string | null {
  if (typeof state === 'object' && state !== null && 'notice' in state) {
    const notice = (state as { notice: unknown }).notice
    return typeof notice === 'string' ? notice : null
  }
  return null
}
