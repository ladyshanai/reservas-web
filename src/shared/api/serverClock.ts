/** Below this it is only the delay of the network, and the header has no fractions of a second. */
const TOLERANCE_MS = 2_000

let offsetMs = 0

/** Learns the server's time from an answer. One that a cache may repeat would tell an old time. */
export function noteServerTime(headers: Headers): void {
  const serverTime = Date.parse(headers.get('Date') ?? '')
  if (Number.isNaN(serverTime) || !headers.get('Cache-Control')?.includes('no-store')) return
  const offset = serverTime - Date.now()
  offsetMs = Math.abs(offset) < TOLERANCE_MS ? 0 : offset
}

/** How far ahead the server's clock is from the one of this device; 0 if it is not known. */
export function clockOffsetMs(): number {
  return offsetMs
}
