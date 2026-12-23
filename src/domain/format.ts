import type { Size } from './types.ts'

const mxn = new Intl.NumberFormat('es-MX', {
  style: 'currency',
  currency: 'MXN',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

/** Texto cuando un modelo aún no tiene precio confirmado. */
export const PRICE_PENDING = 'Precio por confirmar'
/** Texto para subtotales/totales con alguna pieza sin precio. */
export const TOTAL_PENDING = 'Por confirmar en chat'

/** 1499 -> "$1,499.00 MXN" (formato estable, sin depender del locale del navegador) */
export function formatMXN(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0
  // Intl puede usar "MX$" o espacios especiales según el motor; normalizamos.
  const n = mxn.format(safe).replace(/[^\d.,-]/g, '')
  return `$${n} MXN`
}

/** Versión corta para tarjetas: "$1,499" */
export function formatMXNShort(amount: number): string {
  return `$${Math.round(amount).toLocaleString('en-US')}`
}

/** Precio unitario o "Precio por confirmar" si es null. */
export function formatPrice(price: number | null): string {
  return price === null ? PRICE_PENDING : formatMXN(price)
}

/** 30x32 · W30 · T7 · T.30 (como aparecen en las etiquetas del catálogo). */
export function sizeLabel(size: Size): string {
  switch (size.type) {
    case 'wl':
      return `${size.waist}x${size.length}`
    case 'waist':
      return `W${size.waist}`
    case 'dama':
      return `T${size.n}`
    case 'ae':
      return `T.${size.n}`
  }
}

/** Clave compacta de talla para SKU: 30x32 -> "3032", W30 -> "W30", T7 -> "T7", T.30 -> "T30" */
export function sizeKey(size: Size): string {
  switch (size.type) {
    case 'wl':
      return `${size.waist}${size.length}`
    case 'waist':
      return `W${size.waist}`
    case 'dama':
    case 'ae':
      return `T${size.n}`
  }
}
