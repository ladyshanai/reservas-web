import { describe, expect, it } from 'vitest'
import { checkoutTarget } from './checkoutTarget'

describe('checkoutTarget', () => {
  it('accepts the pages of this web app and the one of Mercado Pago', () => {
    expect(checkoutTarget('/pago/resultado?codigo=ABC')).toEqual({
      kind: 'INTERNAL',
      path: '/pago/resultado?codigo=ABC',
    })
    const url = 'https://www.mercadopago.com.ar/checkout/v1/redirect?order_id=ORD1'
    expect(checkoutTarget(url)).toEqual({ kind: 'MERCADO_PAGO', url })
  })

  it.each([
    'https://evil.example/pay',
    'http://www.mercadopago.com.ar/checkout',
    'https://www.mercadopago.com.ar.evil.example/checkout',
    'https://www.mercadopago.com.ar@evil.example/checkout',
    'https://www.mercadopago.com.ar:8443/checkout',
    '//evil.example',
    'javascript:alert(1)',
    '',
  ])('rejects %s', (url) => {
    expect(checkoutTarget(url)).toBeNull()
  })
})
