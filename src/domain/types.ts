// Tipos de dominio puros: sin React ni DOM. Se pueden reutilizar en un panel
// administrador, una API o pruebas con `node --test`.

export type CategoryId = 'rectos' | 'holgados' | 'slim' | 'chamarras-otros'

export type GarmentKind = 'pant' | 'short' | 'jacket' | 'shirt'

export type FitId = 'straight' | 'regular' | 'slim' | 'slim-taper' | 'relaxed' | 'loose' | 'baggy' | 'top'

export interface ProductImages {
  /** Vista frontal 4:5 */
  front: string
  /** Detalle de tejido / etiqueta 4:5 */
  detail: string
  /** Silueta técnica 4:5 */
  silhouette: string
}

export interface Wash {
  id: string
  name: string
  /** Código corto para el SKU (3 letras) */
  code: string
  /** Color de muestra para el selector */
  swatch: string
  images: ProductImages
}

/** Talla de pantalón W×L o talla alfa para prendas superiores. */
export type Size =
  | { type: 'wl'; waist: number; length: number }
  | { type: 'alpha'; label: 'XS' | 'S' | 'M' | 'L' | 'XL' | 'XXL' }

export interface Variant {
  sku: string
  washId: string
  size: Size
  /** Precio unitario en MXN (entero, pesos) */
  price: number
  available: boolean
}

export interface Fabric {
  /** Onzaje de la mezclilla, ej. 12.5 */
  weightOz: number
  composition: string
  /** Tiro: Bajo / Medio / Alto */
  rise?: string
  notes?: string
}

export interface Product {
  id: string
  /** Código de modelo visible: 501®, 511™ … */
  modelCode: string
  name: string
  category: CategoryId
  kind: GarmentKind
  fit: FitId
  /** Etiqueta legible del corte: "Recto clásico" */
  fitLabel: string
  description: string
  fabric: Fabric
  fitAdvice: string
  washes: Wash[]
  variants: Variant[]
  featured?: boolean
  isDemo: boolean
  tags?: string[]
}

export interface CartLine {
  sku: string
  qty: number
}

/** Línea del carrito con los datos del catálogo ya resueltos. */
export interface ResolvedLine {
  sku: string
  qty: number
  productId: string
  modelCode: string
  name: string
  fitLabel: string
  washName: string
  sizeLabel: string
  unitPrice: number
  lineTotal: number
  isDemo: boolean
}

export type DeliveryMode = 'domicilio' | 'local' | 'recoleccion'

export type TimingPreference = 'asap' | 'esta-semana' | 'fecha'

export interface CheckoutData {
  customerName: string
  timing: TimingPreference
  /** ISO yyyy-mm-dd, obligatorio si timing = 'fecha' */
  date: string
  mode: DeliveryMode | ''
  /** Ciudad, zona o CP. Obligatorio para domicilio y entrega local */
  location: string
  /** Punto de recolección elegido (si mode = recoleccion) */
  pickupPoint: string
  notes: string
}

export type FieldErrors<T> = Partial<Record<keyof T, string>>

export interface ValidationResult<T> {
  valid: boolean
  errors: FieldErrors<T>
}

export interface SpecialRequest {
  name: string
  model: string
  fit: string
  wash: string
  waist: string
  length: string
  notes: string
}
