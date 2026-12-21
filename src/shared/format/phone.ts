/** Shows only the last 4 digits of a phone, e.g. "••••8616", so the screen never repeats the whole number. */
export function maskPhone(phone: string): string {
  return `••••${phone.replace(/\D/g, '').slice(-4)}`
}
