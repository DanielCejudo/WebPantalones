import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  MAX_QTY_PER_LINE,
  addToCart,
  decrement,
  increment,
  isCartEmpty,
  itemCount,
  removeFromCart,
  resolveCart,
  setQty,
  subtotal,
} from '../src/domain/cart.ts'
import { CART_KEY, clearCart, loadCart, loadCheckout, saveCart, saveCheckout } from '../src/domain/storage.ts'
import { EMPTY_CHECKOUT } from '../src/domain/checkout.ts'
import type { CartLine } from '../src/domain/types.ts'
import { MemoryStorage, catalog } from './fixtures.ts'

const A = 'DEMO-501-STW-3232' // 1499
const B = 'DEMO-501-RIN-3230' // 1599
const J = 'DEMO-TRK-STW-M' // 2199

describe('carrito vacío', () => {
  it('no tiene piezas ni subtotal', () => {
    const empty: CartLine[] = []
    assert.equal(isCartEmpty(empty), true)
    assert.equal(itemCount(empty), 0)
    assert.equal(subtotal(resolveCart(empty, catalog)), 0)
  })
  it('incrementar/decrementar un SKU inexistente no cambia nada', () => {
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

describe('subtotales', () => {
  it('calcula precio unitario, total por línea y subtotal en MXN', () => {
    let c = addToCart([], A, 2)
    c = addToCart(c, B)
    c = addToCart(c, J)
    const lines = resolveCart(c, catalog)
    assert.equal(lines.length, 3)
    assert.equal(lines[0].unitPrice, 1499)
    assert.equal(lines[0].lineTotal, 2998)
    assert.equal(lines[0].sizeLabel, 'W32 L32')
    assert.equal(lines[0].washName, 'Medium Stonewash')
    assert.equal(lines[2].sizeLabel, 'M')
    assert.equal(subtotal(lines), 2998 + 1599 + 2199)
  })
  it('ignora SKUs que ya no existen en el catálogo', () => {
    const lines = resolveCart([{ sku: 'DEMO-NO-EXISTE', qty: 1 }, { sku: A, qty: 1 }], catalog)
    assert.deepEqual(lines.map((l) => l.sku), [A])
  })
})

describe('persistencia en storage', () => {
  it('guarda y recupera el pedido', () => {
    const s = new MemoryStorage()
    const c = addToCart(addToCart([], A, 2), J)
    saveCart(s, c)
    assert.deepEqual(loadCart(s), c)
  })
  it('devuelve vacío sin storage, sin datos o con JSON corrupto', () => {
    assert.deepEqual(loadCart(undefined), [])
    const s = new MemoryStorage()
    assert.deepEqual(loadCart(s), [])
    s.setItem(CART_KEY, '{no es json')
    assert.deepEqual(loadCart(s), [])
    s.setItem(CART_KEY, JSON.stringify({ version: 99, lines: [{ sku: A, qty: 1 }] }))
    assert.deepEqual(loadCart(s), [])
  })
  it('descarta líneas inválidas, SKUs desconocidos y une duplicados', () => {
    const s = new MemoryStorage()
    s.setItem(
      CART_KEY,
      JSON.stringify({
        version: 1,
        lines: [
          { sku: A, qty: 2 },
          { sku: A, qty: 1 },
          { sku: 'DEMO-VIEJO', qty: 1 },
          { sku: B, qty: -3 },
          { sku: 42, qty: 1 },
          null,
          { sku: J, qty: 999 },
        ],
      }),
    )
    const known = new Set(catalog.flatMap((p) => p.variants.map((v) => v.sku)))
    assert.deepEqual(loadCart(s, known), [
      { sku: A, qty: 3 },
      { sku: J, qty: MAX_QTY_PER_LINE },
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
