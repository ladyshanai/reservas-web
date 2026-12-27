import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { clockOffsetMs, noteServerTime } from './serverClock'

function answer(date: string, cacheControl = 'no-cache, no-store') {
  return new Headers({ Date: new Date(date).toUTCString(), 'Cache-Control': cacheControl })
}

describe('server clock', () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: new Date('2026-12-27T12:00:00.900Z') })
  })
  afterEach(() => {
    noteServerTime(answer('2026-12-27T12:00:00Z'))
    vi.useRealTimers()
  })

  it('tells how wrong the clock of the device is', () => {
    noteServerTime(answer('2026-12-27T12:10:00Z'))
    expect(clockOffsetMs()).toBe(10 * 60_000 - 900)
  })

  it('ignores the delay of the network', () => {
    noteServerTime(answer('2026-12-27T12:00:00Z'))
    expect(clockOffsetMs()).toBe(0)
  })

  it('does not learn from an answer that a cache may repeat, nor from one without the time', () => {
    noteServerTime(answer('2026-12-27T10:00:00Z', 'max-age=60'))
    noteServerTime(new Headers({ 'Cache-Control': 'no-store' }))
    expect(clockOffsetMs()).toBe(0)
  })
})
