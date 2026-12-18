const VALID_CODE = /^[2-9A-HJKMNP-Z]{8}$/

/** "33ymzcex", "33YM-ZCEX" or "33YM ZCEX" → "33YMZCEX"; null if it cannot be a booking code. */
export function normalizeBookingCode(input: string): string | null {
  const code = input.replace(/[\s-]/g, '').toUpperCase()
  return VALID_CODE.test(code) ? code : null
}

/** Easier to read aloud or copy by hand: "33YM ZCEX". */
export function formatBookingCode(code: string): string {
  return code.length === 8 ? `${code.slice(0, 4)} ${code.slice(4)}` : code
}
