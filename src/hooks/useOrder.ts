import { useCallback, useEffect, useMemo, useState } from 'react'
import { products } from '../config/catalog.ts'
import {
  addToCart,
  cartTotals,
  decrement,
  increment,
  itemCount,
  loadCart,
  removeFromCart,
  resolveCart,
  saveCart,
} from '../domain/index.ts'
import type { CartLine, StorageLike } from '../domain/index.ts'

export function browserStorage(): StorageLike | undefined {
  try {
    return typeof window !== 'undefined' ? window.localStorage : undefined
  } catch {
    return undefined
  }
}

const knownSkus = new Set(products.flatMap((p) => p.variants.map((v) => v.sku)))

/** Estado del pedido: delega toda la lógica en src/domain y persiste en localStorage. */
export function useOrder() {
  const [cart, setCart] = useState<CartLine[]>(() => loadCart(browserStorage(), knownSkus))

  useEffect(() => {
    saveCart(browserStorage(), cart)
  }, [cart])

  const lines = useMemo(() => resolveCart(cart, products), [cart])

  return {
    cart,
    lines,
    count: itemCount(cart),
    totals: cartTotals(lines),
    add: useCallback((sku: string, qty = 1, tone?: string) => setCart((c) => addToCart(c, sku, qty, tone)), []),
    // inc/dec/remove reciben la clave de línea (SKU + tono): ResolvedLine.key
    inc: useCallback((key: string) => setCart((c) => increment(c, key)), []),
    dec: useCallback((key: string) => setCart((c) => decrement(c, key)), []),
    remove: useCallback((key: string) => setCart((c) => removeFromCart(c, key)), []),
    clear: useCallback(() => setCart([]), []),
  }
}

export type OrderApi = ReturnType<typeof useOrder>
