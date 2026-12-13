import { findVariantBySku } from './catalog.ts'
import { sizeLabel } from './format.ts'
import type { CartLine, Product, ResolvedLine } from './types.ts'

export const MAX_QTY_PER_LINE = 10

// Operaciones inmutables: cada función devuelve un carrito nuevo.

export function addToCart(cart: CartLine[], sku: string, qty = 1): CartLine[] {
  const add = Math.max(1, Math.floor(qty))
  const existing = cart.find((l) => l.sku === sku)
  if (existing) {
    return cart.map((l) => (l.sku === sku ? { ...l, qty: clampQty(l.qty + add) } : l))
  }
  return [...cart, { sku, qty: clampQty(add) }]
}

/** Fija la cantidad; con 0 o menos elimina la línea. */
export function setQty(cart: CartLine[], sku: string, qty: number): CartLine[] {
  if (!Number.isFinite(qty) || qty <= 0) return removeFromCart(cart, sku)
  return cart.map((l) => (l.sku === sku ? { ...l, qty: clampQty(qty) } : l))
}

export function increment(cart: CartLine[], sku: string): CartLine[] {
  const line = cart.find((l) => l.sku === sku)
  return line ? setQty(cart, sku, line.qty + 1) : cart
}

export function decrement(cart: CartLine[], sku: string): CartLine[] {
  const line = cart.find((l) => l.sku === sku)
  return line ? setQty(cart, sku, line.qty - 1) : cart
}

export function removeFromCart(cart: CartLine[], sku: string): CartLine[] {
  return cart.filter((l) => l.sku !== sku)
}

export function clampQty(qty: number): number {
  return Math.min(MAX_QTY_PER_LINE, Math.max(1, Math.floor(qty)))
}

export function itemCount(cart: CartLine[]): number {
  return cart.reduce((n, l) => n + l.qty, 0)
}

export function isCartEmpty(cart: CartLine[]): boolean {
  return itemCount(cart) === 0
}

/** Une cada línea con su producto/variante. Ignora SKUs que ya no existen. */
export function resolveCart(cart: CartLine[], products: Product[]): ResolvedLine[] {
  const out: ResolvedLine[] = []
  for (const line of cart) {
    const found = findVariantBySku(products, line.sku)
    if (!found) continue
    const { product, variant } = found
    const wash = product.washes.find((w) => w.id === variant.washId)
    out.push({
      sku: variant.sku,
      qty: line.qty,
      productId: product.id,
      modelCode: product.modelCode,
      name: product.name,
      fitLabel: product.fitLabel,
      washName: wash?.name ?? variant.washId,
      sizeLabel: sizeLabel(variant.size),
      unitPrice: variant.price,
      lineTotal: variant.price * line.qty,
      isDemo: product.isDemo,
    })
  }
  return out
}

export function subtotal(lines: ResolvedLine[]): number {
  return lines.reduce((sum, l) => sum + l.unitPrice * l.qty, 0)
}
