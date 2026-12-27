import { describe, expect, it } from 'vitest'
import { wrapText } from './image/renderReceipt'
import { createReceipt, describeReceipt, hasReceipt, shortName } from './receipt'
import type { ReceiptBooking } from './types'

const booking: ReceiptBooking = {
  code: '33YMZCEX',
  status: 'CONFIRMED',
  service: 'Puerta a puerta',
  customerName: 'Ana María Pérez',
  date: '2026-12-14',
  time: '03:00:00',
  route: 'Rojas a Capital',
  quantity: { label: 'Lugares', value: '2' },
  price: 30000,
  payment: 'APPROVED',
}

function receiptOf(overrides: Partial<ReceiptBooking> = {}) {
  return createReceipt(
    { ...booking, ...overrides },
    {
      issuer: { name: 'Traslados del Sur', logoUrl: null, initials: 'TS', contact: [] },
      origin: 'https://reservas.example',
      now: new Date(2026, 11, 10, 18, 5),
    },
  )
}

function valueOf(label: string, overrides: Partial<ReceiptBooking> = {}) {
  return receiptOf(overrides).rows.find((row) => row.label === label)?.value
}

describe('createReceipt', () => {
  it('writes out the booking for its company', () => {
    const receipt = receiptOf()

    expect(receipt.code).toBe('33YM ZCEX')
    expect(receipt.status).toBe('Confirmada')
    expect(receipt.fileName).toBe('Reserva-TS-33YMZCEX.png')
    expect(receipt.issuedAt).toBe('10/12/2026 a las 18:05')
    expect(receipt.rows.map(({ label }) => label)).toEqual([
      'Titular',
      'Servicio',
      'Fecha',
      'Hora',
      'Recorrido',
      'Lugares',
      'Importe',
      'Pago',
    ])
    expect(valueOf('Fecha')).toBe('Lunes 14/12/2026')
    expect(valueOf('Importe')).toMatch(/30\.000/)
  })

  it.each([
    ['APPROVED', 'Pagado'],
    [null, 'Sin pago registrado'],
    ['PENDING', 'Sin pago registrado'],
    ['EXPIRED', 'Sin pago registrado'],
    ['TO_REFUND', 'Consultá con la empresa'],
    ['REFUNDED', 'Consultá con la empresa'],
    ['DISPUTED', 'Consultá con la empresa'],
    ['COMPANY', 'A coordinar con la empresa'],
  ] as const)('a confirmed booking with payment %s says «%s»', (payment, expected) => {
    expect(valueOf('Pago', { payment })).toBe(expected)
  })

  it('links to the public status, with nothing but the code', () => {
    expect(receiptOf().statusUrl).toBe('https://reservas.example/mi-reserva#codigo=33YMZCEX')
  })

  it('the message to send has neither the customer nor the money', () => {
    const { message } = receiptOf()

    expect(message).toContain('Reserva 33YM ZCEX en Traslados del Sur')
    expect(message).toContain('Estado al 10/12/2026 a las 18:05: Confirmada')
    expect(message).toContain('https://reservas.example/mi-reserva#codigo=33YMZCEX')
    expect(message).not.toMatch(/Ana|30\.000|Pagado/)
  })

  it('leaves out what the booking does not have', () => {
    const labels = receiptOf({ time: null, route: null, price: null }).rows.map((row) => row.label)

    expect(labels).not.toEqual(expect.arrayContaining(['Hora']))
    expect(labels).not.toEqual(expect.arrayContaining(['Recorrido']))
    expect(labels).not.toEqual(expect.arrayContaining(['Importe']))
  })

  it('is also told in words', () => {
    expect(describeReceipt(receiptOf())).toMatch(/33YM ZCEX.*Estado: Confirmada.*Pago: Pagado/)
  })
})

describe('shortName', () => {
  it.each([
    ['Ana Pérez', 'Ana P.'],
    ['  ana   maría  pérez ', 'ana P.'],
    ['Ana', 'Ana'],
    ['José Ñandú', 'José Ñ.'],
  ])('%s -> %s', (name, expected) => {
    expect(shortName(name)).toBe(expected)
  })
})

describe('hasReceipt', () => {
  it('only a booking that stands has one', () => {
    expect((['CONFIRMED', 'PICKED_UP', 'COMPLETED'] as const).every(hasReceipt)).toBe(true)
    expect(
      (
        ['REQUESTED', 'QUOTED', 'PENDING_PAYMENT', 'REJECTED', 'CANCELLED', 'EXPIRED'] as const
      ).some(hasReceipt),
    ).toBe(false)
  })
})

describe('wrapText', () => {
  const widthOf = (text: string) => text.length

  it('fills each line and breaks a word that does not fit alone', () => {
    expect(wrapText('uno dos tres', 7, widthOf)).toEqual(['uno dos', 'tres'])
    expect(wrapText('a abcdefghij', 4, widthOf)).toEqual(['a', 'abcd', 'efgh', 'ij'])
  })
})
