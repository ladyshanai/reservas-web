export const catalogKeys = {
  /** Prefix of every catalog query: invalidating it refreshes offerings, slots and rates. */
  all: ['offerings'] as const,
  offerings: ['offerings', 'list'] as const,
  slots: (offeringId: number, from: string, to: string) =>
    ['offerings', offeringId, 'slots', from, to] as const,
  rates: (offeringId: number) => ['offerings', offeringId, 'rates'] as const,
  calendar: (offeringId: number) => ['offerings', offeringId, 'calendar'] as const,
}
