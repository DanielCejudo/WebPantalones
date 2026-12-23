import { PRICE_PENDING, formatMXNShort, sizeKey, sizeLabel } from './format.ts'
import type { CategoryId, FitId, Product, Size, Variant } from './types.ts'

// ---------------------------------------------------------------------------
// Construcción de variantes (usado por la configuración de catálogo)
// ---------------------------------------------------------------------------

export interface VariantSpec {
  /** Prefijo de SKU, ej. "LV-501-L32" */
  skuPrefix: string
  /** Precio del modelo en MXN, o null mientras no esté confirmado */
  price: number | null
  /** Tallas con la foto real de cada una */
  sizes: Array<{ size: Size; image: string }>
  /** Devuelve false para marcar una talla como agotada */
  isAvailable?: (size: Size) => boolean
}

/** Una variante (SKU) por talla; todas comparten el precio del modelo. */
export function buildVariants(spec: VariantSpec): Variant[] {
  return spec.sizes.map(({ size, image }) => ({
    sku: `${spec.skuPrefix}-${sizeKey(size)}`.toUpperCase(),
    size,
    price: spec.price,
    image,
    available: spec.isAvailable ? spec.isAvailable(size) : true,
  }))
}

// ---------------------------------------------------------------------------
// Consultas
// ---------------------------------------------------------------------------

export type CategoryFilter = CategoryId | 'todos'

/** Filtro rápido de talla: "W32" (cintura de caballero), "T7" (dama) o "T.30" (American Eagle). */
export type SizeFilter = string | null

export interface CatalogFilters {
  category: CategoryFilter
  size: SizeFilter
  /** Corte elegido desde la guía de cortes */
  fit?: FitId | null
}

export function sizeFilterToken(size: Size): string {
  switch (size.type) {
    case 'wl':
    case 'waist':
      return `W${size.waist}`
    case 'dama':
      return `T${size.n}`
    case 'ae':
      return `T.${size.n}`
  }
}

export function variantMatchesSizeFilter(v: Variant, filter: SizeFilter): boolean {
  if (!filter) return true
  return sizeFilterToken(v.size) === filter
}

export function filterProducts(products: Product[], filters: CatalogFilters): Product[] {
  return products.filter((p) => {
    if (filters.category !== 'todos' && p.category !== filters.category) return false
    if (filters.fit && p.fit !== filters.fit) return false
    if (filters.size) return p.variants.some((v) => v.available && variantMatchesSizeFilter(v, filters.size))
    return true
  })
}

export type SizeGroupId = 'caballero' | 'dama' | 'ae'

export interface SizeGroup {
  id: SizeGroupId
  label: string
  tokens: string[]
}

const GROUP_LABELS: Record<SizeGroupId, string> = {
  caballero: 'Caballero · cintura',
  dama: 'Dama',
  ae: 'American Eagle',
}

function groupOf(size: Size): SizeGroupId {
  return size.type === 'dama' ? 'dama' : size.type === 'ae' ? 'ae' : 'caballero'
}

function sizeNumber(size: Size): number {
  return size.type === 'wl' || size.type === 'waist' ? size.waist : size.n
}

/**
 * Tallas con existencia agrupadas (Caballero W28…W50, Dama T3…T17,
 * American Eagle T.28…T.40), ordenadas. Solo devuelve grupos con tallas.
 */
export function sizeGroups(products: Product[]): SizeGroup[] {
  const map = new Map<SizeGroupId, Map<string, number>>()
  for (const p of products) {
    for (const v of p.variants) {
      if (!v.available) continue
      const g = groupOf(v.size)
      if (!map.has(g)) map.set(g, new Map())
      map.get(g)!.set(sizeFilterToken(v.size), sizeNumber(v.size))
    }
  }
  return (['caballero', 'dama', 'ae'] as const)
    .filter((id) => map.has(id))
    .map((id) => ({
      id,
      label: GROUP_LABELS[id],
      tokens: [...map.get(id)!].sort((a, b) => a[1] - b[1]).map(([t]) => t),
    }))
}

/** Lista plana de tokens de talla con existencia, en el orden de los grupos. */
export function availableSizeTokens(products: Product[]): string[] {
  return sizeGroups(products).flatMap((g) => g.tokens)
}

/** Rango de precios confirmados, o null si ninguna talla tiene precio. */
export function priceRange(product: Product): { min: number; max: number } | null {
  const prices = product.variants.map((v) => v.price).filter((p): p is number => p !== null)
  if (prices.length === 0) return null
  return { min: Math.min(...prices), max: Math.max(...prices) }
}

/** Texto corto de precio para tarjetas: "$1,499" · "desde $1,299" · "Precio por confirmar". */
export function priceTeaser(product: Product): string {
  const range = priceRange(product)
  if (!range) return PRICE_PENDING
  return range.min === range.max && !hasPendingPrice(product) ? formatMXNShort(range.min) : `desde ${formatMXNShort(range.min)}`
}

/** true si alguna talla del modelo no tiene precio confirmado. */
export function hasPendingPrice(product: Product): boolean {
  return product.variants.some((v) => v.price === null)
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

export function sameSize(a: Size, b: Size): boolean {
  return sizeKey(a) === sizeKey(b) && a.type === b.type
}

export function findVariant(product: Product, size: Size): Variant | undefined {
  return product.variants.find((v) => sameSize(v.size, size))
}

/** Foto principal: la de la talla elegida o, sin talla, la foto del modelo. */
export function imageForSize(product: Product, size: Size | null): string {
  if (!size) return product.cover
  return findVariant(product, size)?.image ?? product.cover
}

export type VariantCheck =
  | { ok: true; variant: Variant }
  | { ok: false; reason: 'no-size' | 'not-found' | 'unavailable' }

/** Valida que la talla elegida exista y esté disponible. */
export function validateSelection(product: Product, size: Size | null): VariantCheck {
  if (!size) return { ok: false, reason: 'no-size' }
  const variant = findVariant(product, size)
  if (!variant) return { ok: false, reason: 'not-found' }
  if (!variant.available) return { ok: false, reason: 'unavailable' }
  return { ok: true, variant }
}

export const selectionMessages: Record<Exclude<VariantCheck, { ok: true }>['reason'], string> = {
  'no-size': 'Elige tu talla.',
  'not-found': 'Esa talla no existe para este modelo.',
  unavailable: 'Esa talla está agotada. Pídela en “Pedido especial”.',
}

/** Tallas de un producto con su etiqueta y disponibilidad, en orden. */
export function sizesFor(product: Product): Array<{ size: Size; label: string; available: boolean }> {
  return [...product.variants]
    .sort((a, b) => sizeNumber(a.size) - sizeNumber(b.size))
    .map((v) => ({ size: v.size, label: sizeLabel(v.size), available: v.available }))
}

/** Revisión de integridad del catálogo (útil al cargar precios e inventario). */
export function auditCatalog(products: Product[]): string[] {
  const problems: string[] = []
  const skus = new Set<string>()
  const ids = new Set<string>()
  for (const p of products) {
    if (ids.has(p.id)) problems.push(`ID de producto duplicado: ${p.id}`)
    ids.add(p.id)
    if (p.variants.length === 0) problems.push(`${p.id} no tiene variantes`)
    if (!p.cover) problems.push(`${p.id} no tiene foto de modelo`)
    const sizes = new Set<string>()
    for (const v of p.variants) {
      if (skus.has(v.sku)) problems.push(`SKU duplicado: ${v.sku}`)
      skus.add(v.sku)
      const key = `${v.size.type}:${sizeKey(v.size)}`
      if (sizes.has(key)) problems.push(`${p.id} repite la talla ${sizeLabel(v.size)}`)
      sizes.add(key)
      if (v.price !== null && !(Number.isInteger(v.price) && v.price > 0)) {
        problems.push(`Precio inválido en ${v.sku}: usa un entero mayor a 0 o null (por confirmar)`)
      }
      if (!v.image) problems.push(`${v.sku} no tiene foto`)
    }
  }
  return problems
}
