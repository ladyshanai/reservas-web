export const catalogKeys = {
  /** Prefix of every catalog query: invalidating it refreshes offerings, slots and rates. */
  all: ['offerings'] as const,
  offerings: ['offerings', 'list'] as const,
  daySlots: (offeringId: number, date: string, includeFull: boolean) =>
    ['offerings', offeringId, 'slots', date, { includeFull }] as const,
  rates: (offeringId: number) => ['offerings', offeringId, 'rates'] as const,
  calendar: (offeringId: number) => ['offerings', offeringId, 'calendar'] as const,
}
