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
import { SKU, catalog, ctx } from './fixtures.ts'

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
    assert.equal(validateSpecialRequest({ ...EMPTY_SPECIAL, model: '514', waist: '50', length: '32' }).valid, true)
  })
})

describe('mensaje y URL de WhatsApp', () => {
  const priced = resolveCart(addToCart(addToCart([], SKU.p32, 2), SKU.p30), catalog)
  const mixed = resolveCart(addToCart(addToCart([], SKU.p32, 2), SKU.d7, 1, 'Azul claro'), catalog)
  const allPending = resolveCart(addToCart([], SKU.ae30, 1, 'Negro'), catalog)

  it('incluye marca, modelo, corte, SKU, talla, tono, cantidad, subtotal y entrega', () => {
    const msg = buildOrderMessage(priced, { ...base, customerName: 'Ana', notes: '¿Largo 30 o 32?', timing: 'fecha', date: '2026-12-20' }, ctx)
    for (const expected of [
      'Hola, Tienda Test.',
      '[VISTA PREVIA]',
      '1) Levi’s 501 Original — Corte recto de botones',
      `SKU: ${SKU.p32}`,
      'Talla: 32x32 | Tono: sin preferencia',
      'Cantidad: 2 x $1,499.00 MXN = $2,998.00 MXN',
      'Talla: 30x32',
      '*Subtotal de productos (3 piezas): $4,497.00 MXN*',
      'Envío: por confirmar',
      'Nombre: Ana',
      'Modalidad: Envío a domicilio',
      'Ciudad / zona / CP: 06700',
      'Fecha: Para el 20/12/2026',
      'Observaciones: ¿Largo 30 o 32?',
    ]) {
      assert.ok(msg.includes(expected), `falta: ${expected}\n---\n${msg}`)
    }
    assert.ok(!msg.includes('Por confirmar en chat'))
  })

  it('lleva la preferencia de tono de cada prenda', () => {
    const msg = buildOrderMessage(mixed, base, ctx)
    assert.ok(msg.includes('Talla: T7 | Tono: Azul claro'), msg)
    assert.ok(msg.includes('Talla: 32x32 | Tono: sin preferencia'), msg)
  })

  it('con alguna pieza sin precio: total "Por confirmar en chat" y subtotal parcial', () => {
    const msg = buildOrderMessage(mixed, base, ctx)
    assert.ok(msg.includes('2) Levi’s 721 High Rise Skinny — Corte skinny tiro alto'), msg)
    assert.ok(msg.includes('Cantidad: 1 x Precio por confirmar'), msg)
    assert.ok(msg.includes('*Subtotal de productos (3 piezas): Por confirmar en chat*'), msg)
    assert.ok(msg.includes('Piezas con precio: $2,998.00 MXN · 1 pieza con precio por confirmar.'), msg)
  })

  it('sin ningún precio no muestra montos en cero', () => {
    const msg = buildOrderMessage(allPending, base, ctx)
    assert.ok(msg.includes('American Eagle Skinny Stretch · Caballero'), msg)
    assert.ok(msg.includes('Talla: T.30 | Tono: Negro'), msg)
    assert.ok(msg.includes('*Subtotal de productos (1 pieza): Por confirmar en chat*'), msg)
    assert.ok(!msg.includes('$0.00'), msg)
  })

  it('en recolección muestra el punto y no la zona', () => {
    const msg = buildOrderMessage(priced, { ...EMPTY_CHECKOUT, mode: 'recoleccion', pickupPoint: 'tienda-centro', location: 'zzz' }, ctx)
    assert.ok(msg.includes('Punto de recolección: Tienda Centro'))
    assert.ok(!msg.includes('zzz'))
    assert.ok(msg.includes('Fecha: Lo antes posible'))
  })

  it('genera el mensaje de una sola prenda (con precio y pendiente)', () => {
    const one = resolveCart([{ sku: SKU.p30, qty: 1, tone: 'Gris' }], catalog)[0]
    const msg = buildSingleItemMessage(one, ctx)
    assert.ok(msg.includes(`SKU: ${SKU.p30}`))
    assert.ok(msg.includes('Talla: 30x32 | Tono: Gris'))
    assert.ok(msg.includes('*Subtotal (1 pieza): $1,499.00 MXN*'))
    const msg2 = buildSingleItemMessage(allPending[0], ctx)
    assert.ok(msg2.includes('*Subtotal (1 pieza): Por confirmar en chat*'), msg2)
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
    const msg = 'Hola & adiós\n32x32 · Tono: azul / negro #1 · Precio por confirmar'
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
