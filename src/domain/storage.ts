import { clampQty, lineKey, normalizeTone } from './cart.ts'
import type { CartLine, CheckoutData } from './types.ts'

/** Subconjunto de la API Storage: permite inyectar localStorage o un mock. */
export interface StorageLike {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

/** v2: catálogo real (SKU por talla + tono). Los pedidos v1 de la demo se descartan. */
export const CART_KEY = 'catalogo-denim:pedido:v2'
const CART_VERSION = 2
export const CHECKOUT_KEY = 'catalogo-denim:entrega:v1'

interface PersistedCart {
  version: typeof CART_VERSION
  lines: CartLine[]
  savedAt: string
}

/**
 * Lee el pedido guardado. Tolera JSON corrupto, versiones viejas y SKUs que
 * ya no existen (si se pasa `knownSkus`).
 */
export function loadCart(storage: StorageLike | undefined, knownSkus?: Set<string>): CartLine[] {
  if (!storage) return []
  let raw: string | null
  try {
    raw = storage.getItem(CART_KEY)
  } catch {
    return []
  }
  if (!raw) return []
  try {
    const data = JSON.parse(raw) as Partial<PersistedCart>
    if (data?.version !== CART_VERSION || !Array.isArray(data.lines)) return []
    const merged = new Map<string, CartLine>()
    for (const l of data.lines) {
      if (!l || typeof l.sku !== 'string' || typeof l.qty !== 'number' || !(l.qty > 0)) continue
      if (knownSkus && !knownSkus.has(l.sku)) continue
      const tone = typeof l.tone === 'string' ? normalizeTone(l.tone) : ''
      const key = lineKey(l.sku, tone)
      const prev = merged.get(key)
      const qty = clampQty((prev?.qty ?? 0) + l.qty)
      // Se conserva el texto del primer tono guardado (las claves ignoran mayúsculas).
      merged.set(key, tone ? { sku: l.sku, qty, tone: prev?.tone ?? tone } : { sku: l.sku, qty })
    }
    return [...merged.values()]
  } catch {
    return []
  }
}

export function saveCart(storage: StorageLike | undefined, lines: CartLine[], now = new Date()): void {
  if (!storage) return
  const payload: PersistedCart = { version: CART_VERSION, lines, savedAt: now.toISOString() }
  try {
    storage.setItem(CART_KEY, JSON.stringify(payload))
  } catch {
    // Almacenamiento lleno o bloqueado: el pedido sigue en memoria.
  }
}

export function clearCart(storage: StorageLike | undefined): void {
  try {
    storage?.removeItem(CART_KEY)
  } catch {
    /* ignorar */
  }
}

/** Datos de entrega: se recuerdan para no volver a escribirlos. */
export function loadCheckout(storage: StorageLike | undefined, fallback: CheckoutData): CheckoutData {
  try {
    const raw = storage?.getItem(CHECKOUT_KEY)
    if (!raw) return fallback
    const data = JSON.parse(raw) as Partial<CheckoutData>
    const merged = { ...fallback }
    for (const key of Object.keys(fallback) as Array<keyof CheckoutData>) {
      const v = data[key]
      if (typeof v === 'string') (merged as Record<string, string>)[key] = v
    }
    return merged
  } catch {
    return fallback
  }
}

export function saveCheckout(storage: StorageLike | undefined, data: CheckoutData): void {
  try {
    storage?.setItem(CHECKOUT_KEY, JSON.stringify(data))
  } catch {
    /* ignorar */
  }
}
