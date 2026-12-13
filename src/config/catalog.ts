// CATÁLOGO DE MUESTRA
// ---------------------------------------------------------------------------
// Para cargar el inventario real:
//  1. Cambia `isDemo` a false y el prefijo de SKU (DEMO-…) por tus códigos.
//  2. Sustituye `images` de cada lavado por las rutas de tus fotos
//     (por ejemplo /img/productos/501-stonewash-frente.jpg en /public).
//  3. Define existencias con `isAvailable` o reemplaza `variants` por un arreglo
//     explícito { sku, washId, size, price, available } (p. ej. exportado de tu POS).
// Ejecuta `npm test`: la prueba de integridad avisa de SKUs duplicados o precios inválidos.

import { expandVariants, wlSizes } from '../domain/catalog.ts'
import type { CategoryId, Product, ProductImages, Size, Wash } from '../domain/types.ts'

export const categories: Array<{ id: CategoryId | 'todos'; label: string }> = [
  { id: 'todos', label: 'Todo' },
  { id: 'rectos', label: 'Rectos' },
  { id: 'holgados', label: 'Holgados / Baggy' },
  { id: 'slim', label: 'Slim & Taper' },
  { id: 'chamarras-otros', label: 'Chamarras y otros' },
]

/** Rutas de las ilustraciones demo generadas por `npm run art`. */
export function demoArt(productId: string, washId: string): ProductImages {
  const base = `/img/demo/${productId}-${washId}`
  return { front: `${base}-front.svg`, detail: `${base}-detail.svg`, silhouette: `${base}-silhouette.svg` }
}

const WASHES = {
  rinse: { name: 'Rinse · Índigo crudo', code: 'RIN', swatch: '#1B2440' },
  dark: { name: 'Dark Stonewash', code: 'DKS', swatch: '#26375C' },
  stone: { name: 'Medium Stonewash', code: 'STW', swatch: '#3F5E8C' },
  light: { name: 'Light Vintage', code: 'LTV', swatch: '#7D9BC2' },
  bleach: { name: 'Bleach Out', code: 'BLC', swatch: '#A9C0DC' },
  black: { name: 'Black Rinse', code: 'BLK', swatch: '#1E1E24' },
  ecru: { name: 'Ecru Natural', code: 'ECR', swatch: '#E3D9C3' },
} as const

type WashKey = keyof typeof WASHES

function washes(productId: string, keys: WashKey[]): Wash[] {
  return keys.map((k) => ({ id: k, ...WASHES[k], images: demoArt(productId, k) }))
}

/** Existencia simulada determinista (~15 % agotado) para la demo. */
function demoStock(seed: string) {
  return (washId: string, size: Size) => {
    const key = `${seed}|${washId}|${size.type === 'wl' ? `${size.waist}x${size.length}` : size.label}`
    let h = 2166136261
    for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619)
    return (h >>> 0) % 100 >= 15
  }
}

const PANT_SIZES = wlSizes([28, 29, 30, 31, 32, 33, 34, 36, 38], [30, 32, 34])
const WIDE_SIZES = wlSizes([28, 30, 31, 32, 33, 34, 36, 38], [30, 32, 34])
const ALPHA: Size[] = (['S', 'M', 'L', 'XL'] as const).map((label) => ({ type: 'alpha', label }))

interface Def extends Omit<Product, 'washes' | 'variants' | 'isDemo'> {
  sku: string
  washes: Array<[WashKey, number]>
  sizes: Size[]
}

function product(def: Def): Product {
  const { sku, washes: w, sizes, ...rest } = def
  return {
    ...rest,
    isDemo: true,
    washes: washes(def.id, w.map(([k]) => k)),
    variants: expandVariants({
      skuPrefix: `DEMO-${sku}`,
      washes: w.map(([k, price]) => ({ id: k, code: WASHES[k].code, price })),
      sizes,
      isAvailable: demoStock(def.id),
    }),
  }
}

export const products: Product[] = [
  product({
    id: '501-original',
    sku: '501',
    modelCode: '501®',
    name: 'Original',
    category: 'rectos',
    kind: 'pant',
    fit: 'straight',
    fitLabel: 'Recto clásico',
    description:
      'El jean de botones que definió el denim. Pierna recta, bragueta de botones y remaches de cobre en los puntos de tensión.',
    fabric: { weightOz: 12.5, composition: '100 % algodón', rise: 'Medio', notes: 'Sin elastano · cede con el uso' },
    fitAdvice: 'Talla habitual. Al ser 100 % algodón se amolda a tu cuerpo en las primeras puestas.',
    featured: true,
    tags: ['Bragueta de botones', 'Icono'],
    washes: [['stone', 1499], ['rinse', 1599], ['black', 1599], ['light', 1499]],
    sizes: PANT_SIZES,
  }),
  product({
    id: '501-93',
    sku: '501-93',
    modelCode: '501® ’93',
    name: 'Straight ’93',
    category: 'rectos',
    kind: 'pant',
    fit: 'straight',
    fitLabel: 'Recto noventero',
    description: 'Reedición de archivo con tiro un poco más alto y pierna más amplia que el 501® actual.',
    fabric: { weightOz: 13, composition: '100 % algodón', rise: 'Medio-alto' },
    fitAdvice: 'Más holgado en muslo que el 501® Original; si dudas, elige tu talla habitual.',
    tags: ['Archivo'],
    washes: [['light', 1799], ['dark', 1799]],
    sizes: PANT_SIZES,
  }),
  product({
    id: '505-regular',
    sku: '505',
    modelCode: '505™',
    name: 'Regular',
    category: 'rectos',
    kind: 'pant',
    fit: 'regular',
    fitLabel: 'Recto regular',
    description: 'Corte recto con bragueta de cierre y un poco más de espacio en asiento y muslo.',
    fabric: { weightOz: 12, composition: '99 % algodón, 1 % elastano', rise: 'Medio' },
    fitAdvice: 'Cómodo desde el primer día; talla habitual.',
    washes: [['dark', 1399], ['stone', 1399]],
    sizes: PANT_SIZES,
  }),
  product({
    id: '511-slim',
    sku: '511',
    modelCode: '511™',
    name: 'Slim',
    category: 'slim',
    kind: 'pant',
    fit: 'slim',
    fitLabel: 'Slim',
    description: 'Ajustado de la cadera al tobillo sin ser skinny. Mezclilla con stretch para moverte.',
    fabric: { weightOz: 11.5, composition: '99 % algodón, 1 % elastano', rise: 'Medio-bajo', notes: 'Stretch' },
    fitAdvice: 'Si estás entre dos tallas, elige la menor: el elastano cede.',
    featured: true,
    washes: [['dark', 1299], ['black', 1299], ['stone', 1299]],
    sizes: PANT_SIZES,
  }),
  product({
    id: '512-slim-taper',
    sku: '512',
    modelCode: '512™',
    name: 'Slim Taper',
    category: 'slim',
    kind: 'pant',
    fit: 'slim-taper',
    fitLabel: 'Slim taper',
    description: 'Muslo cómodo y pierna que se estrecha marcadamente hacia el tobillo.',
    fabric: { weightOz: 11.5, composition: '99 % algodón, 1 % elastano', rise: 'Medio' },
    fitAdvice: 'Ideal con largo L30–L32 para que el bajo no arrugue de más.',
    washes: [['rinse', 1399], ['light', 1399]],
    sizes: PANT_SIZES,
  }),
  product({
    id: '550-relaxed',
    sku: '550',
    modelCode: '550™',
    name: 'Relaxed',
    category: 'holgados',
    kind: 'pant',
    fit: 'relaxed',
    fitLabel: 'Relaxed',
    description: 'Holgura en asiento y muslo con pierna ligeramente cónica. Comodidad clásica de los 90.',
    fabric: { weightOz: 13, composition: '100 % algodón', rise: 'Medio-alto' },
    fitAdvice: 'Talla habitual. Para un look más amplio, sube una talla y usa cinturón.',
    washes: [['stone', 1449], ['bleach', 1449]],
    sizes: WIDE_SIZES,
  }),
  product({
    id: '568-stay-loose',
    sku: '568',
    modelCode: '568™',
    name: 'Stay Loose',
    category: 'holgados',
    kind: 'pant',
    fit: 'loose',
    fitLabel: 'Holgado',
    description: 'Pierna amplia y recta con tiro alto. Volumen moderno con quiebre en el bajo.',
    fabric: { weightOz: 12.5, composition: '100 % algodón', rise: 'Alto' },
    fitAdvice: 'Elige tu cintura habitual y un largo extra (+2) si quieres que se acumule en el tenis.',
    featured: true,
    tags: ['Nuevo'],
    washes: [['light', 1599], ['rinse', 1699], ['ecru', 1699]],
    sizes: WIDE_SIZES,
  }),
  product({
    id: '578-baggy',
    sku: '578',
    modelCode: '578™',
    name: 'Baggy',
    category: 'holgados',
    kind: 'pant',
    fit: 'baggy',
    fitLabel: 'Baggy',
    description: 'El corte más amplio: asiento holgado y pierna ancha de principio a fin.',
    fabric: { weightOz: 13.5, composition: '100 % algodón', rise: 'Alto' },
    fitAdvice: 'Puedes bajar una talla de cintura; el volumen se mantiene.',
    washes: [['bleach', 1699], ['black', 1699]],
    sizes: WIDE_SIZES,
  }),
  product({
    id: 'trucker',
    sku: 'TRK',
    modelCode: 'Type III',
    name: 'Trucker Jacket',
    category: 'chamarras-otros',
    kind: 'jacket',
    fit: 'top',
    fitLabel: 'Chamarra regular',
    description: 'La chamarra de mezclilla clásica: bolsas de pecho con cartera, costuras en V y botones metálicos.',
    fabric: { weightOz: 12, composition: '100 % algodón' },
    fitAdvice: 'Corte regular: tu talla de playera. Para usarla sobre sudadera, sube una talla.',
    featured: true,
    washes: [['stone', 2199], ['rinse', 2299], ['black', 2299]],
    sizes: ALPHA,
  }),
  product({
    id: 'sherpa-trucker',
    sku: 'SHP',
    modelCode: 'Sherpa',
    name: 'Sherpa Trucker',
    category: 'chamarras-otros',
    kind: 'jacket',
    fit: 'top',
    fitLabel: 'Chamarra forrada',
    description: 'Trucker con forro y cuello de sherpa para el frío. Más amplia en pecho.',
    fabric: { weightOz: 12, composition: 'Exterior 100 % algodón · forro poliéster', notes: 'Forro sherpa' },
    fitAdvice: 'El forro ocupa espacio: talla habitual o una más si usas suéter grueso.',
    washes: [['dark', 2899], ['light', 2899]],
    sizes: ALPHA,
  }),
  product({
    id: 'western-shirt',
    sku: 'WST',
    modelCode: 'Barstow',
    name: 'Camisa Western',
    category: 'chamarras-otros',
    kind: 'shirt',
    fit: 'top',
    fitLabel: 'Camisa western',
    description: 'Camisa de mezclilla ligera con canesú western y broches de presión.',
    fabric: { weightOz: 6.5, composition: '100 % algodón' },
    fitAdvice: 'Corte estándar; si te gusta suelta, sube una talla.',
    washes: [['light', 1299], ['dark', 1299]],
    sizes: ALPHA,
  }),
  product({
    id: '501-short',
    sku: '501S',
    modelCode: '501®',
    name: 'Short',
    category: 'chamarras-otros',
    kind: 'short',
    fit: 'straight',
    fitLabel: 'Short recto',
    description: 'El 501® convertido en short con bajo deshilachado y largo a medio muslo.',
    fabric: { weightOz: 12.5, composition: '100 % algodón', rise: 'Medio' },
    fitAdvice: 'Talla de cintura habitual (el largo es único).',
    washes: [['light', 899], ['bleach', 899]],
    // Largo 0 = largo único (se muestra solo la cintura)
    sizes: wlSizes([28, 30, 31, 32, 33, 34, 36], [0]),
  }),
]

/** Productos de la sección “Piezas icónicas”. */
export const featuredProducts = products.filter((p) => p.featured)

/** Notas editoriales que acompañan a las piezas destacadas. */
export const featuredNotes: Record<string, string> = {
  '501-original': 'Desde 1873 la referencia del jean recto. Algodón sin elastano que envejece contigo.',
  '568-stay-loose': 'Volumen limpio, tiro alto y quiebre en el bajo: la silueta de esta temporada.',
  '511-slim': 'El slim que no aprieta: stretch discreto y pierna estrecha.',
  trucker: 'La chamarra que va con todo. Costuras en V y botones metálicos.',
}
