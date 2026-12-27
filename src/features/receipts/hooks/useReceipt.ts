import { useQuery } from '@tanstack/react-query'
import { companyInitials, safeImageUrl, useCompany, type PublicCompany } from '../../company'
import { renderReceipt } from '../image/renderReceipt'
import { createReceipt, hasReceipt } from '../receipt'
import type { Receipt, ReceiptBooking, ReceiptIssuer } from '../types'

export interface ReceiptImage {
  readonly receipt: Receipt
  readonly file: File
}

/** Asks the backend for the booking as it is now; null if this browser may no longer see it. */
export type LoadReceiptBooking = () => Promise<ReceiptBooking | null>

function issuerOf(company: PublicCompany): ReceiptIssuer {
  return {
    name: company.name,
    logoUrl: safeImageUrl(company.logoUrl),
    initials: companyInitials(company.name),
    contact: [company.whatsapp && `WhatsApp ${company.whatsapp}`, company.email].filter(
      (contact): contact is string => Boolean(contact),
    ),
  }
}

/**
 * The receipt of a booking, made again each time it is opened with what the backend says at that moment.
 * Null if the booking no longer has one. It lives in memory only while it is on screen.
 */
export function useReceipt(code: string, load: LoadReceiptBooking) {
  const { data: company, error: companyError } = useCompany()
  const receipt = useQuery({
    queryKey: ['receipt', code],
    queryFn: async (): Promise<ReceiptImage | null> => {
      const booking = await load()
      if (!booking || !hasReceipt(booking.status)) return null
      const written = createReceipt(booking, {
        issuer: issuerOf(company!),
        origin: window.location.origin,
        now: new Date(),
      })
      return { receipt: written, file: await renderReceipt(written) }
    },
    enabled: company !== undefined,
    // An image that cannot be drawn would fail the same way again.
    retry: false,
    staleTime: Infinity,
    gcTime: 0,
  })
  return { ...receipt, error: receipt.error ?? (company ? null : companyError) }
}
