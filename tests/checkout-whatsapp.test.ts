import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { EMPTY_CHECKOUT, EMPTY_SPECIAL, todayISO, validateCheckout, validateSpecialRequest } from '../src/domain/checkout.ts'
import { addToCart, resolveCart } from '../src/domain/cart.ts'
import {
  buildOrderMessage,
  buildSingleItemMessage,
  buildSpecialRequestMessage,
  buildWhatsAppUrl,
  formatDateMX,
  normalizePhone,
} from '../src/domain/whatsapp.ts'
import type { CheckoutData } from '../src/domain/types.ts'
import { catalog, ctx } from './fixtures.ts'

const rules = { today: '2026-12-13', pickupPoints: ['tienda-centro'] }
const base: CheckoutData = { ...EMPTY_CHECKOUT, mode: 'domicilio', location: '06700' }

describe('validación del formulario de entrega', () => {
  it('acepta un envío a domicilio con CP', () => {
    assert.deepEqual(validateCheckout(base, rules), { valid: true, errors: {} })
  })
  it('exige modalidad', () => {
    const r = validateCheckout({ ...EMPTY_CHECKOUT }, rules)
    assert.equal(r.valid, false)
    assert.ok(r.errors.mode)
  })
  it('exige ciudad/CP para envío y entrega local', () => {
    for (const mode of ['domicilio', 'local'] as const) {
      const r = validateCheckout({ ...base, mode, location: '   ' }, rules)
      assert.ok(r.errors.location, mode)
    }
    assert.ok(validateCheckout({ ...base, location: '123' }, rules).errors.location, 'CP de 3 dígitos')
    assert.ok(validateCheckout({ ...base, location: 'ab' }, rules).errors.location, 'muy corto')
    assert.equal(validateCheckout({ ...base, mode: 'local', location: 'Roma / Condesa' }, rules).valid, true)
    assert.equal(validateCheckout({ ...base, location: 'Guadalajara, Jal.' }, rules).valid, true)
  })
  it('para recolección no exige CP pero sí un punto válido', () => {
    const r = validateCheckout({ ...EMPTY_CHECKOUT, mode: 'recoleccion' }, rules)
    assert.ok(r.errors.pickupPoint)
    assert.equal(r.errors.location, undefined)
    assert.equal(validateCheckout({ ...EMPTY_CHECKOUT, mode: 'recoleccion', pickupPoint: 'tienda-centro' }, rules).valid, true)
    assert.ok(validateCheckout({ ...EMPTY_CHECKOUT, mode: 'recoleccion', pickupPoint: 'inventado' }, rules).errors.pickupPoint)
  })
  it('valida la fecha específica', () => {
    assert.ok(validateCheckout({ ...base, timing: 'fecha', date: '' }, rules).errors.date)
    assert.ok(validateCheckout({ ...base, timing: 'fecha', date: '2026-12-01' }, rules).errors.date, 'pasada')
    assert.equal(validateCheckout({ ...base, timing: 'fecha', date: '2026-12-13' }, rules).valid, true, 'hoy')
    assert.equal(validateCheckout({ ...base, timing: 'fecha', date: '2027-01-05' }, rules).valid, true)
    // si no es "fecha", la fecha se ignora
    assert.equal(validateCheckout({ ...base, timing: 'asap', date: 'basura' }, rules).valid, true)
  })
  it('limita observaciones y nombre', () => {
    assert.ok(validateCheckout({ ...base, notes: 'x'.repeat(401) }, rules).errors.notes)
    assert.ok(validateCheckout({ ...base, customerName: 'x'.repeat(61) }, rules).errors.customerName)
  })
  it('todayISO usa la fecha local', () => {
    assert.equal(todayISO(new Date(2026, 0, 5, 23, 59)), '2026-01-05')
  })
})

describe('validación de pedido especial', () => {
  it('exige modelo o corte', () => {
    assert.ok(validateSpecialRequest(EMPTY_SPECIAL).errors.model)
    assert.equal(validateSpecialRequest({ ...EMPTY_SPECIAL, fit: 'Baggy' }).valid, true)
  })
  it('valida rangos de talla', () => {
    const r = validateSpecialRequest({ ...EMPTY_SPECIAL, model: '501', waist: '60', length: '20' })
    assert.ok(r.errors.waist)
    assert.ok(r.errors.length)
    assert.equal(validateSpecialRequest({ ...EMPTY_SPECIAL, model: '501', waist: '44', length: '36' }).valid, true)
  })
})

describe('mensaje y URL de WhatsApp', () => {
  const lines = resolveCart(addToCart(addToCart([], 'DEMO-501-STW-3232', 2), 'DEMO-TRK-STW-M'), catalog)

  it('incluye SKU, modelo, corte/lavado, talla, cantidad, precios, subtotal y entrega', () => {
    const msg = buildOrderMessage(lines, { ...base, customerName: 'Ana', notes: '¿L32 o L34?', timing: 'fecha', date: '2026-12-20' }, ctx)
    for (const expected of [
      'Hola, Tienda Test.',
      '[DEMO]',
      '1) 501® Original — Recto clásico',
      'SKU: DEMO-501-STW-3232',
      'Lavado: Medium Stonewash | Talla: W32 L32',
      'Cantidad: 2 x $1,499.00 MXN = $2,998.00 MXN',
      '2) Type III Trucker — Chamarra regular',
      'SKU: DEMO-TRK-STW-M',
      'Talla: M',
      'Subtotal de productos (3 piezas): $5,197.00 MXN',
      'Envío: por confirmar',
      'Nombre: Ana',
      'Modalidad: Envío a domicilio',
      'Ciudad / zona / CP: 06700',
      'Fecha: Para el 20/12/2026',
      'Observaciones: ¿L32 o L34?',
    ]) {
      assert.ok(msg.includes(expected), `falta: ${expected}\n---\n${msg}`)
    }
  })

  it('en recolección muestra el punto y no la zona', () => {
    const msg = buildOrderMessage(lines, { ...EMPTY_CHECKOUT, mode: 'recoleccion', pickupPoint: 'tienda-centro', location: 'zzz' }, ctx)
    assert.ok(msg.includes('Punto de recolección: Tienda Centro'))
    assert.ok(!msg.includes('zzz'))
    assert.ok(msg.includes('Fecha: Lo antes posible'))
  })

  it('genera el mensaje de una sola prenda', () => {
    const one = resolveCart([{ sku: 'DEMO-501-RIN-3230', qty: 1 }], catalog)[0]
    const msg = buildSingleItemMessage(one, ctx)
    assert.ok(msg.includes('SKU: DEMO-501-RIN-3230'))
    assert.ok(msg.includes('Talla: W32 L30'))
    assert.ok(msg.includes('Subtotal: $1,599.00 MXN'))
  })

  it('genera el mensaje de pedido especial', () => {
    const msg = buildSpecialRequestMessage({ ...EMPTY_SPECIAL, model: '505™', waist: '40', length: '30', wash: 'Negro' }, ctx)
    assert.ok(msg.includes('Modelo: 505™'))
    assert.ok(msg.includes('Talla: W40 L30'))
    assert.ok(msg.includes('Lavado / color: Negro'))
  })

  it('normaliza teléfonos y no inventa números', () => {
    assert.equal(normalizePhone('55 1234 5678'), '525512345678')
    assert.equal(normalizePhone('+52 1 55 1234 5678'), '5215512345678')
    assert.equal(normalizePhone(''), '')
    assert.equal(normalizePhone(undefined), '')
    assert.equal(normalizePhone('12345'), '')
  })

  it('construye la URL wa.me con el texto codificado, o null sin teléfono', () => {
    const msg = 'Hola & adiós\nW32 L32 · $1,499.00 MXN #1'
    const url = buildWhatsAppUrl('5512345678', msg)
    assert.ok(url)
    assert.ok(url.startsWith('https://wa.me/525512345678?text='))
    const parsed = new URL(url)
    assert.equal(parsed.searchParams.get('text'), msg)
    assert.equal(buildWhatsAppUrl('', msg), null)
    assert.equal(buildWhatsAppUrl(null, msg), null)
  })

  it('formatea fechas dd/mm/aaaa', () => {
    assert.equal(formatDateMX('2026-03-09'), '09/03/2026')
  })
})
