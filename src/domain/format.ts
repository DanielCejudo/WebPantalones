import type { Size } from './types.ts'

const mxn = new Intl.NumberFormat('es-MX', {
  style: 'currency',
  currency: 'MXN',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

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

export function sizeLabel(size: Size): string {
  if (size.type === 'alpha') return size.label
  // length 0 = largo único (shorts)
  return size.length > 0 ? `W${size.waist} L${size.length}` : `W${size.waist}`
}

/** Clave compacta de talla para SKU: W32 L34 -> "3234", M -> "M" */
export function sizeKey(size: Size): string {
  if (size.type === 'alpha') return size.label
  return size.length > 0 ? `${size.waist}${size.length}` : `${size.waist}`
}
