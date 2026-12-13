import { useCallback, useEffect, useMemo, useState } from 'react'
import { products } from '../config/catalog.ts'
import {
  addToCart,
  decrement,
  increment,
  itemCount,
  loadCart,
  removeFromCart,
  resolveCart,
  saveCart,
  subtotal,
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
    subtotal: subtotal(lines),
    add: useCallback((sku: string, qty = 1) => setCart((c) => addToCart(c, sku, qty)), []),
    inc: useCallback((sku: string) => setCart((c) => increment(c, sku)), []),
    dec: useCallback((sku: string) => setCart((c) => decrement(c, sku)), []),
    remove: useCallback((sku: string) => setCart((c) => removeFromCart(c, sku)), []),
    clear: useCallback(() => setCart([]), []),
  }
}

export type OrderApi = ReturnType<typeof useOrder>
