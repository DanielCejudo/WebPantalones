import { findVariantBySku } from './catalog.ts'
import { sizeLabel } from './format.ts'
import type { CartLine, Product, ResolvedLine, Totals } from './types.ts'

export const MAX_QTY_PER_LINE = 10
export const TONE_MAX = 40

/** Sugerencias de tono que se ven en las fotos del catálogo. */
export const TONE_SUGGESTIONS = ['Negro', 'Azul oscuro', 'Azul medio', 'Azul claro', 'Gris'] as const

/** Limpia el texto de tono: sin espacios repetidos y con longitud máxima. */
export function normalizeTone(tone: string | undefined | null): string {
  return (tone ?? '').replace(/\s+/g, ' ').trim().slice(0, TONE_MAX)
}

/**
 * Identidad de una línea: el mismo SKU con distinto tono son líneas separadas
 * (p. ej. 1 en negro y 1 en azul claro de la misma talla).
 */
export function lineKey(sku: string, tone?: string): string {
  const t = normalizeTone(tone).toLowerCase()
  return t ? `${sku}|${t}` : sku
}

const keyOf = (l: CartLine) => lineKey(l.sku, l.tone)

// Operaciones inmutables: cada función devuelve un carrito nuevo.

export function addToCart(cart: CartLine[], sku: string, qty = 1, tone?: string): CartLine[] {
  const add = Math.max(1, Math.floor(qty))
  const key = lineKey(sku, tone)
  if (cart.some((l) => keyOf(l) === key)) {
    return cart.map((l) => (keyOf(l) === key ? { ...l, qty: clampQty(l.qty + add) } : l))
  }
  const t = normalizeTone(tone)
  return [...cart, t ? { sku, qty: clampQty(add), tone: t } : { sku, qty: clampQty(add) }]
}

/** Fija la cantidad de una línea (por su clave); con 0 o menos la elimina. */
export function setQty(cart: CartLine[], key: string, qty: number): CartLine[] {
  if (!Number.isFinite(qty) || qty <= 0) return removeFromCart(cart, key)
  return cart.map((l) => (keyOf(l) === key ? { ...l, qty: clampQty(qty) } : l))
}

export function increment(cart: CartLine[], key: string): CartLine[] {
  const line = cart.find((l) => keyOf(l) === key)
  return line ? setQty(cart, key, line.qty + 1) : cart
}

export function decrement(cart: CartLine[], key: string): CartLine[] {
  const line = cart.find((l) => keyOf(l) === key)
  return line ? setQty(cart, key, line.qty - 1) : cart
}

export function removeFromCart(cart: CartLine[], key: string): CartLine[] {
  return cart.filter((l) => keyOf(l) !== key)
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
    const tone = normalizeTone(line.tone)
    out.push({
      key: lineKey(variant.sku, tone),
      sku: variant.sku,
      qty: line.qty,
      tone,
      productId: product.id,
      brand: product.brand,
      modelCode: product.modelCode,
      name: product.name,
      fitLabel: product.fitLabel,
      sizeLabel: sizeLabel(variant.size),
      image: variant.image,
      unitPrice: variant.price,
      lineTotal: variant.price === null ? null : variant.price * line.qty,
      isDemo: product.isDemo,
    })
  }
  return out
}

/** Suma solo de las piezas con precio confirmado. */
export function subtotal(lines: ResolvedLine[]): number {
  return lines.reduce((sum, l) => sum + (l.unitPrice ?? 0) * l.qty, 0)
}

/** Totales del pedido distinguiendo piezas con y sin precio. */
export function cartTotals(lines: ResolvedLine[]): Totals {
  const pieces = lines.reduce((n, l) => n + l.qty, 0)
  const pendingPieces = lines.reduce((n, l) => n + (l.unitPrice === null ? l.qty : 0), 0)
  return { pieces, pricedAmount: subtotal(lines), pendingPieces, complete: pendingPieces === 0 }
}
