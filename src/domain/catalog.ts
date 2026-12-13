import { sizeKey } from './format.ts'
import type { CategoryId, Product, Size, Variant, Wash } from './types.ts'

// ---------------------------------------------------------------------------
// Construcción de variantes (usado por la configuración de catálogo)
// ---------------------------------------------------------------------------

export interface VariantSpec {
  /** Prefijo de SKU, ej. "DEMO-501" */
  skuPrefix: string
  washes: Array<Pick<Wash, 'id' | 'code'> & { price: number }>
  sizes: Size[]
  /** Devuelve false para marcar una combinación como agotada */
  isAvailable?: (washId: string, size: Size) => boolean
}

/** Expande lavados × tallas en variantes con SKU y precio definidos. */
export function expandVariants(spec: VariantSpec): Variant[] {
  const out: Variant[] = []
  for (const wash of spec.washes) {
    for (const size of spec.sizes) {
      out.push({
        sku: `${spec.skuPrefix}-${wash.code}-${sizeKey(size)}`.toUpperCase(),
        washId: wash.id,
        size,
        price: wash.price,
        available: spec.isAvailable ? spec.isAvailable(wash.id, size) : true,
      })
    }
  }
  return out
}

/** Genera tallas W×L a partir de listas de cintura y largo. */
export function wlSizes(waists: number[], lengths: number[]): Size[] {
  return waists.flatMap((waist) => lengths.map((length) => ({ type: 'wl' as const, waist, length })))
}

// ---------------------------------------------------------------------------
// Consultas
// ---------------------------------------------------------------------------

export type CategoryFilter = CategoryId | 'todos'

/**
 * Filtro rápido de talla. "W32" filtra por cintura; "M" por talla alfa.
 */
export type SizeFilter = string | null

export interface CatalogFilters {
  category: CategoryFilter
  size: SizeFilter
}

export function sizeFilterToken(size: Size): string {
  return size.type === 'wl' ? `W${size.waist}` : size.label
}

export function variantMatchesSizeFilter(v: Variant, filter: SizeFilter): boolean {
  if (!filter) return true
  return sizeFilterToken(v.size) === filter
}

export function filterProducts(products: Product[], filters: CatalogFilters): Product[] {
  return products.filter((p) => {
    if (filters.category !== 'todos' && p.category !== filters.category) return false
    if (filters.size) {
      return p.variants.some((v) => v.available && variantMatchesSizeFilter(v, filters.size))
    }
    return true
  })
}

/** Tokens de talla disponibles (con al menos una variante en existencia), ordenados. */
export function availableSizeTokens(products: Product[]): string[] {
  const waists = new Set<number>()
  const alpha = new Set<string>()
  for (const p of products) {
    for (const v of p.variants) {
      if (!v.available) continue
      if (v.size.type === 'wl') waists.add(v.size.waist)
      else alpha.add(v.size.label)
    }
  }
  const alphaOrder = ['XS', 'S', 'M', 'L', 'XL', 'XXL']
  return [
    ...[...waists].sort((a, b) => a - b).map((w) => `W${w}`),
    ...alphaOrder.filter((a) => alpha.has(a)),
  ]
}

export function priceRange(product: Product): { min: number; max: number } {
  const prices = product.variants.map((v) => v.price)
  return { min: Math.min(...prices), max: Math.max(...prices) }
}

export function findProduct(products: Product[], id: string): Product | undefined {
  return products.find((p) => p.id === id)
}

export function findVariantBySku(
  products: Product[],
  sku: string,
): { product: Product; variant: Variant } | undefined {
  for (const product of products) {
    const variant = product.variants.find((v) => v.sku === sku)
    if (variant) return { product, variant }
  }
  return undefined
}

function sameSize(a: Size, b: Size): boolean {
  if (a.type === 'wl' && b.type === 'wl') return a.waist === b.waist && a.length === b.length
  if (a.type === 'alpha' && b.type === 'alpha') return a.label === b.label
  return false
}

export function findVariant(product: Product, washId: string, size: Size): Variant | undefined {
  return product.variants.find((v) => v.washId === washId && sameSize(v.size, size))
}

export type VariantCheck =
  | { ok: true; variant: Variant }
  | { ok: false; reason: 'no-wash' | 'no-size' | 'not-found' | 'unavailable' }

/** Valida que una selección (lavado + talla) exista y esté disponible. */
export function validateSelection(
  product: Product,
  washId: string | null,
  size: Size | null,
): VariantCheck {
  if (!washId || !product.washes.some((w) => w.id === washId)) return { ok: false, reason: 'no-wash' }
  if (!size) return { ok: false, reason: 'no-size' }
  const variant = findVariant(product, washId, size)
  if (!variant) return { ok: false, reason: 'not-found' }
  if (!variant.available) return { ok: false, reason: 'unavailable' }
  return { ok: true, variant }
}

export const selectionMessages: Record<Exclude<VariantCheck, { ok: true }>['reason'], string> = {
  'no-wash': 'Elige un lavado.',
  'no-size': 'Elige tu talla.',
  'not-found': 'Esa combinación no existe para este modelo.',
  unavailable: 'Esa talla está agotada en este lavado. Pídela en “Pedido especial”.',
}

/** Cinturas y largos de un producto para un lavado, con su disponibilidad. */
export function waistsFor(product: Product, washId: string): Array<{ waist: number; available: boolean }> {
  const map = new Map<number, boolean>()
  for (const v of product.variants) {
    if (v.washId !== washId || v.size.type !== 'wl') continue
    map.set(v.size.waist, (map.get(v.size.waist) ?? false) || v.available)
  }
  return [...map].sort((a, b) => a[0] - b[0]).map(([waist, available]) => ({ waist, available }))
}

export function lengthsFor(
  product: Product,
  washId: string,
  waist: number | null,
): Array<{ length: number; available: boolean }> {
  const map = new Map<number, boolean>()
  for (const v of product.variants) {
    if (v.washId !== washId || v.size.type !== 'wl') continue
    const ok = v.available && (waist === null || v.size.waist === waist)
    map.set(v.size.length, (map.get(v.size.length) ?? false) || ok)
  }
  return [...map].sort((a, b) => a[0] - b[0]).map(([length, available]) => ({ length, available }))
}

export function alphaSizesFor(
  product: Product,
  washId: string,
): Array<{ label: string; available: boolean }> {
  return product.variants
    .filter((v) => v.washId === washId && v.size.type === 'alpha')
    .map((v) => ({ label: v.size.type === 'alpha' ? v.size.label : '', available: v.available }))
}

/** Revisión de integridad del catálogo (útil al cargar inventario real). */
export function auditCatalog(products: Product[]): string[] {
  const problems: string[] = []
  const skus = new Set<string>()
  const ids = new Set<string>()
  for (const p of products) {
    if (ids.has(p.id)) problems.push(`ID de producto duplicado: ${p.id}`)
    ids.add(p.id)
    if (p.variants.length === 0) problems.push(`${p.id} no tiene variantes`)
    for (const v of p.variants) {
      if (skus.has(v.sku)) problems.push(`SKU duplicado: ${v.sku}`)
      skus.add(v.sku)
      if (!(v.price > 0)) problems.push(`Precio inválido en ${v.sku}`)
      if (!p.washes.some((w) => w.id === v.washId)) problems.push(`${v.sku} apunta a un lavado inexistente`)
      if (p.isDemo && !v.sku.startsWith('DEMO-')) problems.push(`${v.sku} es demo pero no inicia con DEMO-`)
    }
  }
  return problems
}
