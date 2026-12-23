import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  MAX_QTY_PER_LINE,
  TONE_MAX,
  addToCart,
  cartTotals,
  decrement,
  increment,
  isCartEmpty,
  itemCount,
  lineKey,
  normalizeTone,
  removeFromCart,
  resolveCart,
  setQty,
  subtotal,
} from '../src/domain/cart.ts'
import { CART_KEY, clearCart, loadCart, loadCheckout, saveCart, saveCheckout } from '../src/domain/storage.ts'
import { EMPTY_CHECKOUT } from '../src/domain/checkout.ts'
import type { CartLine } from '../src/domain/types.ts'
import { MemoryStorage, SKU, catalog } from './fixtures.ts'

const A = SKU.p32 // 1499
const B = SKU.p30 // 1499
const D = SKU.d7 // precio pendiente

describe('carrito vacío', () => {
  it('no tiene piezas, subtotal ni piezas pendientes', () => {
    const empty: CartLine[] = []
    assert.equal(isCartEmpty(empty), true)
    assert.equal(itemCount(empty), 0)
    const lines = resolveCart(empty, catalog)
    assert.equal(subtotal(lines), 0)
    assert.deepEqual(cartTotals(lines), { pieces: 0, pricedAmount: 0, pendingPieces: 0, complete: true })
  })
  it('incrementar/decrementar una línea inexistente no cambia nada', () => {
    assert.deepEqual(increment([], A), [])
    assert.deepEqual(decrement([], A), [])
  })
})

describe('cantidades', () => {
  it('agrega y acumula la misma variante', () => {
    let c = addToCart([], A)
    c = addToCart(c, A, 2)
    assert.deepEqual(c, [{ sku: A, qty: 3 }])
  })
  it('separa variantes distintas', () => {
    const c = addToCart(addToCart([], A), B)
    assert.equal(c.length, 2)
    assert.equal(itemCount(c), 2)
  })
  it('incrementa, decrementa y elimina al llegar a 0', () => {
    let c = addToCart([], A)
    c = increment(c, A)
    assert.equal(c[0].qty, 2)
    c = decrement(c, A)
    assert.equal(c[0].qty, 1)
    c = decrement(c, A)
    assert.deepEqual(c, [])
  })
  it('limita la cantidad máxima por línea', () => {
    let c = addToCart([], A, 50)
    assert.equal(c[0].qty, MAX_QTY_PER_LINE)
    c = increment(c, A)
    assert.equal(c[0].qty, MAX_QTY_PER_LINE)
    assert.equal(setQty(c, A, 3)[0].qty, 3)
    assert.deepEqual(setQty(c, A, 0), [])
    assert.deepEqual(setQty(c, A, Number.NaN), [])
  })
  it('elimina prendas', () => {
    const c = addToCart(addToCart([], A), B)
    assert.deepEqual(removeFromCart(c, A), [{ sku: B, qty: 1 }])
  })
  it('no muta el carrito original', () => {
    const c = Object.freeze([{ sku: A, qty: 1 }]) as CartLine[]
    increment(c, A)
    assert.equal(c[0].qty, 1)
  })
})

describe('tono / preferencia', () => {
  it('normaliza el texto del tono', () => {
    assert.equal(normalizeTone('  azul   oscuro  '), 'azul oscuro')
    assert.equal(normalizeTone(undefined), '')
    assert.equal(normalizeTone('x'.repeat(80)).length, TONE_MAX)
  })
  it('la misma talla con distinto tono son líneas separadas; mismo tono se acumula', () => {
    let c = addToCart([], D, 1, 'Negro')
    c = addToCart(c, D, 1, 'Azul claro')
    c = addToCart(c, D, 2, ' negro ')
    assert.deepEqual(c, [
      { sku: D, qty: 3, tone: 'Negro' },
      { sku: D, qty: 1, tone: 'Azul claro' },
    ])
  })
  it('incrementa y elimina por clave de línea (SKU + tono)', () => {
    let c = addToCart(addToCart([], D, 1, 'Negro'), D)
    const negro = lineKey(D, 'Negro')
    c = increment(c, negro)
    assert.deepEqual(c, [
      { sku: D, qty: 2, tone: 'Negro' },
      { sku: D, qty: 1 },
    ])
    assert.deepEqual(removeFromCart(c, negro), [{ sku: D, qty: 1 }])
    assert.deepEqual(removeFromCart(c, D), [{ sku: D, qty: 2, tone: 'Negro' }])
  })
  it('resuelve el tono y la foto de la talla en cada línea', () => {
    const [line] = resolveCart([{ sku: A, qty: 1, tone: 'Azul oscuro' }], catalog)
    assert.equal(line.tone, 'Azul oscuro')
    assert.equal(line.key, lineKey(A, 'Azul oscuro'))
    assert.equal(line.image, '/img/test/501-32x32.webp')
    assert.equal(line.sizeLabel, '32x32')
  })
})

describe('subtotales con precios pendientes', () => {
  it('con todos los precios: subtotal completo en MXN', () => {
    const lines = resolveCart(addToCart(addToCart([], A, 2), B), catalog)
    assert.equal(lines[0].unitPrice, 1499)
    assert.equal(lines[0].lineTotal, 2998)
    assert.deepEqual(cartTotals(lines), { pieces: 3, pricedAmount: 4497, pendingPieces: 0, complete: true })
  })
  it('una variante sin precio deja el total incompleto y suma solo las que tienen precio', () => {
    const lines = resolveCart(addToCart(addToCart([], A, 2), D, 3), catalog)
    const pendingLine = lines.find((l) => l.sku === D)
    assert.ok(pendingLine)
    assert.equal(pendingLine.unitPrice, null)
    assert.equal(pendingLine.lineTotal, null)
    assert.equal(subtotal(lines), 2998)
    assert.deepEqual(cartTotals(lines), { pieces: 5, pricedAmount: 2998, pendingPieces: 3, complete: false })
  })
  it('ignora SKUs que ya no existen en el catálogo', () => {
    const lines = resolveCart([{ sku: 'DEMO-501-STW-3232', qty: 1 }, { sku: A, qty: 1 }], catalog)
    assert.deepEqual(lines.map((l) => l.sku), [A])
  })
})

describe('persistencia en storage', () => {
  it('guarda y recupera el pedido con tonos', () => {
    const s = new MemoryStorage()
    const c = addToCart(addToCart([], A, 2), D, 1, 'Negro')
    saveCart(s, c)
    assert.deepEqual(loadCart(s), c)
    assert.equal(JSON.parse(s.getItem(CART_KEY) ?? '{}').version, 2)
  })
  it('devuelve vacío sin storage, sin datos, con JSON corrupto o versión vieja (demo v1)', () => {
    assert.deepEqual(loadCart(undefined), [])
    const s = new MemoryStorage()
    assert.deepEqual(loadCart(s), [])
    s.setItem(CART_KEY, '{no es json')
    assert.deepEqual(loadCart(s), [])
    s.setItem(CART_KEY, JSON.stringify({ version: 1, lines: [{ sku: A, qty: 1 }] }))
    assert.deepEqual(loadCart(s), [])
  })
  it('descarta líneas inválidas, SKUs desconocidos y une duplicados por SKU + tono', () => {
    const s = new MemoryStorage()
    s.setItem(
      CART_KEY,
      JSON.stringify({
        version: 2,
        lines: [
          { sku: A, qty: 2 },
          { sku: A, qty: 1 },
          { sku: D, qty: 1, tone: 'Negro' },
          { sku: D, qty: 1, tone: 'negro' },
          { sku: D, qty: 1, tone: 42 },
          { sku: 'DEMO-VIEJO', qty: 1 },
          { sku: B, qty: -3 },
          { sku: 42, qty: 1 },
          null,
          { sku: SKU.ae30, qty: 999 },
        ],
      }),
    )
    const known = new Set(catalog.flatMap((p) => p.variants.map((v) => v.sku)))
    assert.deepEqual(loadCart(s, known), [
      { sku: A, qty: 3 },
      { sku: D, qty: 2, tone: 'Negro' },
      { sku: D, qty: 1 },
      { sku: SKU.ae30, qty: MAX_QTY_PER_LINE },
    ])
  })
  it('tolera un storage que lanza errores', () => {
    const broken = {
      getItem() {
        throw new Error('bloqueado')
      },
      setItem() {
        throw new Error('lleno')
      },
      removeItem() {
        throw new Error('x')
      },
    }
    assert.deepEqual(loadCart(broken), [])
    assert.doesNotThrow(() => saveCart(broken, [{ sku: A, qty: 1 }]))
    assert.doesNotThrow(() => clearCart(broken))
  })
  it('limpia el pedido', () => {
    const s = new MemoryStorage()
    saveCart(s, [{ sku: A, qty: 1 }])
    clearCart(s)
    assert.deepEqual(loadCart(s), [])
  })
  it('recuerda los datos de entrega y conserva solo campos conocidos', () => {
    const s = new MemoryStorage()
    saveCheckout(s, { ...EMPTY_CHECKOUT, mode: 'local', location: 'Roma' })
    const loaded = loadCheckout(s, EMPTY_CHECKOUT)
    assert.equal(loaded.mode, 'local')
    assert.equal(loaded.location, 'Roma')
    s.setItem('catalogo-denim:entrega:v1', JSON.stringify({ mode: 5, evil: 'x' }))
    assert.deepEqual(loadCheckout(s, EMPTY_CHECKOUT), EMPTY_CHECKOUT)
  })
})
