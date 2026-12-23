/** Shows only the last 4 digits of a phone, e.g. "••••8616", so the screen never repeats the whole number. */
export function maskPhone(phone: string): string {
  return `••••${phone.replace(/\D/g, '').slice(-4)}`
}

// Same rules as the backend (ArgentinePhoneFormat): the backend is the one that decides, this only
// lets the customer fix the number before sending it.
const ALLOWED_CHARACTERS = /^[0-9 +()-]{1,30}$/
const NATIONAL_NUMBER = /^[1-3][0-9]{9}$/
const NATIONAL_DIGITS = 10
const LOCAL_MOBILE_PREFIX = '15'
const BUENOS_AIRES = '11'
/** Area codes of 3 digits (ENACOM numbering plan); "11" has 2 and every other one has 4. */
const THREE_DIGIT_AREA_CODES = new Set([
  '220',
  '221',
  '223',
  '230',
  '236',
  '237',
  '249',
  '260',
  '261',
  '263',
  '264',
  '266',
  '280',
  '291',
  '294',
  '297',
  '298',
  '299',
  '341',
  '342',
  '343',
  '345',
  '348',
  '351',
  '353',
  '358',
  '362',
  '364',
  '370',
  '376',
  '379',
  '380',
  '381',
  '383',
  '385',
  '387',
  '388',
])

/**
 * An Argentine mobile as area code + number, 10 digits ("+54 9 2475 15 40-8616" → "2475408616"),
 * or null when it is not one (no area code, another country...).
 */
export function toNationalPhone(phone: string): string | null {
  const typed = phone.trim()
  if (!ALLOWED_CHARACTERS.test(typed)) {
    return null
  }
  let digits = typed.replace(/\D/g, '')
  const international = typed.startsWith('+') || digits.startsWith('00')
  if (digits.startsWith('00')) {
    digits = digits.slice(2)
  }
  // Area codes start with 1, 2 or 3, so a leading "54" in a longer number is always the country code.
  if (digits.startsWith('54') && (international || digits.length > NATIONAL_DIGITS)) {
    digits = digits.slice(2)
  } else if (international) {
    return null
  }
  digits = withoutPrefix(withoutPrefix(digits, '0'), '9')
  if (digits.length === NATIONAL_DIGITS + LOCAL_MOBILE_PREFIX.length) {
    digits = withoutLocalMobilePrefix(digits)
  }
  return NATIONAL_NUMBER.test(digits) ? digits : null
}

/** Opens a WhatsApp chat: +54 9 before the area code, as Argentine mobiles need. Null if it is not one. */
export function whatsappUrl(phone: string): string | null {
  const national = toNationalPhone(phone)
  return national && `https://wa.me/549${national}`
}

function withoutPrefix(digits: string, prefix: string): string {
  return digits.startsWith(prefix) ? digits.slice(prefix.length) : digits
}

/** "2475 15 408616" → "2475 408616". The "15" goes right after the area code. */
function withoutLocalMobilePrefix(digits: string): string {
  const areaCodeLength = digits.startsWith(BUENOS_AIRES)
    ? BUENOS_AIRES.length
    : THREE_DIGIT_AREA_CODES.has(digits.slice(0, 3))
      ? 3
      : 4
  if (digits.startsWith(LOCAL_MOBILE_PREFIX, areaCodeLength)) {
    return removeAt(digits, areaCodeLength)
  }
  // An area code missing from the table: accept the "15" only where there is no doubt about it.
  const candidates = new Set<string>()
  for (let position = BUENOS_AIRES.length; position <= 4; position++) {
    if (digits.startsWith(LOCAL_MOBILE_PREFIX, position)) {
      candidates.add(removeAt(digits, position))
    }
  }
  return candidates.size === 1 ? [...candidates][0] : digits
}

function removeAt(digits: string, position: number): string {
  return digits.slice(0, position) + digits.slice(position + LOCAL_MOBILE_PREFIX.length)
}
