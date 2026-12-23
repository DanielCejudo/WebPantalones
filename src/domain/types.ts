// Tipos de dominio puros: sin React ni DOM. Se pueden reutilizar en un panel
// administrador, una API o pruebas con `node --test`.

/** Líneas del catálogo real (CATALOGO_DICIEMBRE.pdf). */
export type CategoryId = 'caballero-l32' | 'caballero-l30' | 'tallas-extra' | 'dama' | 'american-eagle'

export type Brand = 'Levi’s' | 'American Eagle'

/** Cortes reales del catálogo (ver src/config/fits.ts). */
export type FitId =
  | 'recto-botones' // 501
  | 'recto-cierre' // 514 / 505
  | 'slim-stretch' // 511 / 512
  | 'bootcut' // 527
  | 'skinny-dama' // 721
  | 'acampanado-dama' // 515
  | 'skinny-ae' // American Eagle

/**
 * Talla tal como viene en el PDF:
 *  - wl:    cintura × largo de caballero (30x32)
 *  - waist: solo cintura, sin largo confirmado (512)
 *  - dama:  talla numérica de dama (T7)
 *  - ae:    talla American Eagle (T.30)
 */
export type Size =
  | { type: 'wl'; waist: number; length: number }
  | { type: 'waist'; waist: number }
  | { type: 'dama'; n: number }
  | { type: 'ae'; n: number }

export interface Variant {
  sku: string
  size: Size
  /** Precio unitario en MXN (entero). `null` = precio por confirmar con el cliente. */
  price: number | null
  /** Foto real de esta talla (muestra todos los tonos disponibles). */
  image: string
  available: boolean
}

export interface Spec {
  label: string
  value: string
}

export interface Product {
  id: string
  brand: Brand
  /** Código de modelo visible: 501, 721, Skinny … */
  modelCode: string
  name: string
  category: CategoryId
  fit: FitId
  /** Etiqueta legible del corte, con el texto del PDF: "Corte recto de botones" */
  fitLabel: string
  description: string
  /** Datos de ficha (solo los que aparecen en el catálogo). */
  specs: Spec[]
  fitAdvice: string
  /** Foto de cuerpo completo del modelo. */
  cover: string
  /** Fotos extra comunes a todas las tallas (p. ej. 512). */
  gallery?: string[]
  variants: Variant[]
  featured?: boolean
  /** true mientras falten precios reales y datos de tienda. */
  isDemo: boolean
  tags?: string[]
  /** Aviso visible en la ficha (p. ej. "Largo por confirmar en chat"). */
  note?: string
}

export interface CartLine {
  sku: string
  qty: number
  /** Tono / preferencia que el comprador vio en la foto (opcional). */
  tone?: string
}

/** Línea del carrito con los datos del catálogo ya resueltos. */
export interface ResolvedLine {
  /** Identidad de la línea: SKU + tono */
  key: string
  sku: string
  qty: number
  tone: string
  productId: string
  brand: Brand
  modelCode: string
  name: string
  fitLabel: string
  sizeLabel: string
  image: string
  unitPrice: number | null
  lineTotal: number | null
  isDemo: boolean
}

export interface Totals {
  pieces: number
  /** Suma de las piezas que sí tienen precio */
  pricedAmount: number
  /** Piezas sin precio confirmado */
  pendingPieces: number
  /** true si todas las piezas tienen precio */
  complete: boolean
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
