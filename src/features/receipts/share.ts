import { whatsappUrl } from '../../shared/format/phone'

/** The device can send this file to another app (Android, iPhone, Windows and Mac; not Firefox, nor without https). */
export function canShareFile(file: File): boolean {
  return typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })
}

/**
 * Opens the share menu of the device. Nobody tells us whether it was sent in the end, so neither do we.
 * Closing the menu is not an error.
 */
export async function shareFile(file: File, text: string): Promise<void> {
  try {
    await navigator.share({ files: [file], text })
  } catch (error) {
    if (!(error instanceof DOMException && error.name === 'AbortError')) throw error
  }
}

/**
 * WhatsApp with the message written, in the chat of that phone; without a phone, whoever opens it picks the chat.
 * Opening it sends nothing, and it cannot carry the image.
 */
export function whatsappMessageUrl(text: string, phone?: string): string {
  const chat = (phone && whatsappUrl(phone)) || 'https://wa.me/'
  return `${chat}?text=${encodeURIComponent(text)}`
}
