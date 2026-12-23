// CATÁLOGO REAL · Colección Premium Levi’s® × American Eagle · Otoño 2026
// Fuente: CATALOGO_DICIEMBRE.pdf (102 págs.). Fotos extraídas con
// `python scripts/extract-catalog.py "<pdf>"` en public/img/productos/.
//
// Ejecuta `npm test`: la prueba de integridad avisa de SKUs duplicados,
// precios inválidos o fotos que no existen.

import { buildVariants } from '../domain/catalog.ts'
import type { Brand, CategoryId, FitId, Product, Size, Spec } from '../domain/types.ts'

// ===========================================================================
// PRECIOS POR MODELO (MXN, entero, IVA incluido)
// ---------------------------------------------------------------------------
// `null` = "Precio por confirmar". En cuanto el cliente confirme un precio,
// cámbialo aquí (ej. '501-l32': 1499). Aplica a todas las tallas del modelo.
// Cuando estén todos, cambia CATALOG_IS_DEMO a false.
// ===========================================================================
export const PRICES = {
  '501-l32': null,
  '511-l32': null,
  '514-l32': null,
  '505-l32': null,
  '527-l32': null,
  '512': null,
  '501-l30': null,
  '514-l30': null,
  '505-l30': null,
  '514-extra': null,
  '721-dama': null,
  '515-dama': null,
  'ae-skinny': null,
} satisfies Record<string, number | null>

export type ProductId = keyof typeof PRICES

/** Mantener en true hasta cargar precios reales y datos de src/config/store.ts. */
export const CATALOG_IS_DEMO = true

// ===========================================================================

export const categories: Array<{ id: CategoryId | 'todos'; label: string }> = [
  { id: 'todos', label: 'Todo' },
  { id: 'caballero-l32', label: 'Caballero · Largo 32' },
  { id: 'caballero-l30', label: 'Caballero · Largo 30' },
  { id: 'tallas-extra', label: 'Tallas extra' },
  { id: 'dama', label: 'Dama' },
  { id: 'american-eagle', label: 'American Eagle' },
]

const IMG = '/img/productos'

/** Tallas caballero W×L con su foto: /img/productos/<carpeta>/<modelo>-<w>x<l>.webp */
function wl(folder: string, model: string, waists: number[], length: number) {
  return waists.map((waist) => ({
    size: { type: 'wl', waist, length } as Size,
    image: `${IMG}/${folder}/${model}-${waist}x${length}.webp`,
  }))
}

const W32 = [28, 30, 32, 33, 34, 36, 38, 40]
const W30 = [28, 30, 32, 33, 34, 36, 38] // el PDF no trae 40x30

interface Def {
  id: ProductId
  brand?: Brand
  sku: string
  modelCode: string
  name: string
  category: CategoryId
  fit: FitId
  fitLabel: string
  description: string
  specs: Spec[]
  fitAdvice: string
  cover: string
  gallery?: string[]
  sizes: Array<{ size: Size; image: string }>
  featured?: boolean
  tags?: string[]
  note?: string
}

function product(def: Def): Product {
  const { sku, sizes, brand = 'Levi’s', ...rest } = def
  return {
    ...rest,
    brand,
    isDemo: CATALOG_IS_DEMO,
    variants: buildVariants({ skuPrefix: sku, price: PRICES[def.id], sizes }),
  }
}

// Fichas comunes (solo datos que aparecen en el PDF o en las etiquetas de las fotos)
const spec = (label: string, value: string): Spec => ({ label, value })
const S501 = [spec('Corte', 'Recto'), spec('Bragueta', 'Botones')]
const S514 = [spec('Corte', 'Recto'), spec('Bragueta', 'Cierre')]
const S505 = [spec('Corte', 'Recto regular'), spec('Bragueta', 'Cierre')]
const S511 = [spec('Corte', 'Entubado (slim)'), spec('Tela', 'Stretch')]
const S527 = [spec('Corte', 'Ligeramente acampanado para bota')]

const D501 = 'El jean de botones por excelencia: pierna recta de la cadera al bajo. En la foto de cada talla ves los tonos disponibles.'
const D514 = 'Corte recto con bragueta de cierre; queda a la cintura y recto en el muslo. Cada foto muestra los tonos disponibles por talla.'
const D505 = 'Corte recto regular con bragueta de cierre y un poco más de espacio en asiento y muslo. Cada foto muestra los tonos de esa talla.'

export const products: Product[] = [
  // ---------------------------------------------------------------- Largo 32
  product({
    id: '501-l32',
    sku: 'LV-501-L32',
    modelCode: '501',
    name: 'Original',
    category: 'caballero-l32',
    fit: 'recto-botones',
    fitLabel: 'Corte recto de botones',
    description: D501,
    specs: [...S501, spec('Largo', '32')],
    fitAdvice: 'Pide tu talla habitual de cintura.',
    cover: `${IMG}/caballero-l32/501-modelo.webp`,
    sizes: wl('caballero-l32', '501', W32, 32),
    featured: true,
    tags: ['Largo 32'],
  }),
  product({
    id: '511-l32',
    sku: 'LV-511-L32',
    modelCode: '511',
    name: 'Slim',
    category: 'caballero-l32',
    fit: 'slim-stretch',
    fitLabel: 'Corte entubado stretch',
    description: 'Entubado de la cadera al tobillo con mezclilla stretch para moverte con comodidad. Cada foto muestra los tonos de esa talla.',
    specs: [...S511, spec('Largo', '32')],
    fitAdvice: 'Tiene stretch: si estás entre dos tallas, elige la menor.',
    cover: `${IMG}/caballero-l32/511-modelo.webp`,
    sizes: wl('caballero-l32', '511', W32, 32),
    tags: ['Largo 32'],
  }),
  product({
    id: '514-l32',
    sku: 'LV-514-L32',
    modelCode: '514',
    name: 'Straight',
    category: 'caballero-l32',
    fit: 'recto-cierre',
    fitLabel: 'Corte recto de cierre',
    description: D514,
    specs: [...S514, spec('Largo', '32')],
    fitAdvice: 'Pide tu talla habitual de cintura.',
    cover: `${IMG}/caballero-l32/514-modelo.webp`,
    sizes: wl('caballero-l32', '514', W32, 32),
    tags: ['Largo 32'],
  }),
  product({
    id: '505-l32',
    sku: 'LV-505-L32',
    modelCode: '505',
    name: 'Regular',
    category: 'caballero-l32',
    fit: 'recto-cierre',
    fitLabel: 'Corte recto de cierre',
    description: D505,
    specs: [...S505, spec('Largo', '32')],
    fitAdvice: 'Pide tu talla habitual de cintura.',
    cover: `${IMG}/caballero-l32/505-modelo.webp`,
    sizes: wl('caballero-l32', '505', W32, 32),
    tags: ['Largo 32'],
  }),
  product({
    id: '527-l32',
    sku: 'LV-527-L32',
    modelCode: '527',
    name: 'Slim Bootcut',
    category: 'caballero-l32',
    fit: 'bootcut',
    fitLabel: 'Corte ligeramente acampanado para bota',
    description: 'Pierna que se abre ligeramente en el bajo para usarse con bota. Cada foto muestra los tonos disponibles por talla.',
    specs: [...S527, spec('Largo', '32')],
    fitAdvice: 'Pide tu talla habitual de cintura; el bajo cae sobre la bota.',
    cover: `${IMG}/caballero-l32/527-modelo.webp`,
    sizes: wl('caballero-l32', '527', W32, 32),
    featured: true,
    tags: ['Largo 32'],
  }),
  product({
    id: '512',
    sku: 'LV-512',
    modelCode: '512',
    name: 'Slim Taper',
    category: 'caballero-l32',
    fit: 'slim-stretch',
    fitLabel: 'Corte slim entubado stretch',
    description: 'Slim entubado con stretch que se estrecha hacia el tobillo. El catálogo lo muestra en un tono por foto; tallas de cintura 28 a 40.',
    specs: [...S511],
    fitAdvice: 'Tiene stretch: si estás entre dos tallas, elige la menor.',
    cover: `${IMG}/caballero-l32/512-modelo.webp`,
    gallery: [1, 2, 3].map((i) => `${IMG}/caballero-l32/512-${i}.webp`),
    // El PDF no indica foto por talla ni largo: todas las tallas usan la primera foto de la galería.
    sizes: [28, 30, 32, 33, 34, 36, 38, 40].map((waist) => ({
      size: { type: 'waist', waist } as Size,
      image: `${IMG}/caballero-l32/512-1.webp`,
    })),
    note: 'El catálogo no indica el largo: confírmalo en el chat.',
  }),

  // ---------------------------------------------------------------- Largo 30
  product({
    id: '501-l30',
    sku: 'LV-501-L30',
    modelCode: '501',
    name: 'Original',
    category: 'caballero-l30',
    fit: 'recto-botones',
    fitLabel: 'Corte recto de botones',
    description: D501,
    specs: [...S501, spec('Largo', '30')],
    fitAdvice: 'Largo 30: recomendado si mides hasta 1.65 m aprox. o prefieres el bajo sin quiebre.',
    cover: `${IMG}/caballero-l32/501-modelo.webp`,
    sizes: wl('caballero-l30', '501', W30, 30),
    tags: ['Largo 30'],
  }),
  product({
    id: '514-l30',
    sku: 'LV-514-L30',
    modelCode: '514',
    name: 'Straight',
    category: 'caballero-l30',
    fit: 'recto-cierre',
    fitLabel: 'Corte recto de cierre',
    description: D514,
    specs: [...S514, spec('Largo', '30')],
    fitAdvice: 'Largo 30: recomendado si mides hasta 1.65 m aprox. o prefieres el bajo sin quiebre.',
    cover: `${IMG}/caballero-l32/514-modelo.webp`,
    sizes: wl('caballero-l30', '514', W30, 30),
    tags: ['Largo 30'],
  }),
  product({
    id: '505-l30',
    sku: 'LV-505-L30',
    modelCode: '505',
    name: 'Regular',
    category: 'caballero-l30',
    fit: 'recto-cierre',
    fitLabel: 'Corte recto de cierre',
    description: D505,
    specs: [...S505, spec('Largo', '30')],
    fitAdvice: 'Largo 30: recomendado si mides hasta 1.65 m aprox. o prefieres el bajo sin quiebre.',
    cover: `${IMG}/caballero-l32/505-modelo.webp`,
    sizes: wl('caballero-l30', '505', W30, 30),
    tags: ['Largo 30'],
  }),

  // ------------------------------------------------------------ Tallas extra
  product({
    id: '514-extra',
    sku: 'LV-514-XT',
    modelCode: '514',
    name: 'Straight · Tallas extra',
    category: 'tallas-extra',
    fit: 'recto-cierre',
    fitLabel: 'Corte recto de cierre',
    description: 'El 514 recto de cierre en cinturas grandes, de 44 a 50 con largo 32. Cada foto muestra los tonos de esa talla.',
    specs: [...S514, spec('Largo', '32'), spec('Cintura', '44 a 50')],
    fitAdvice: 'Pide tu talla habitual de cintura.',
    cover: `${IMG}/caballero-l32/514-modelo.webp`,
    sizes: wl('tallas-extra', '514', [44, 46, 48, 50], 32), // el PDF no trae foto de 42x32
    featured: true,
    tags: ['Tallas extra'],
  }),

  // -------------------------------------------------------------------- Dama
  product({
    id: '721-dama',
    sku: 'LV-721',
    modelCode: '721',
    name: 'High Rise Skinny',
    category: 'dama',
    fit: 'skinny-dama',
    fitLabel: 'Corte skinny tiro alto (a la cintura)',
    description: 'Skinny de dama con tiro alto que llega a la cintura. Cada foto muestra los tonos disponibles por talla.',
    specs: [spec('Corte', 'Skinny'), spec('Tiro', 'Alto, a la cintura')],
    fitAdvice: 'Ajuste ceñido de la cadera al tobillo; pide tu talla habitual.',
    cover: `${IMG}/dama/721-modelo.webp`,
    sizes: [3, 5, 7, 9, 15, 17].map((n) => ({ size: { type: 'dama', n } as Size, image: `${IMG}/dama/721-t${n}.webp` })),
    featured: true,
    tags: ['Dama'],
  }),
  product({
    id: '515-dama',
    sku: 'LV-515',
    modelCode: '515',
    name: 'Boot Cut',
    category: 'dama',
    fit: 'acampanado-dama',
    fitLabel: 'Corte acampanado de dama',
    description: 'Pierna acampanada de dama. Cada foto muestra los tonos disponibles por talla.',
    specs: [spec('Corte', 'Acampanado (boot cut)')],
    fitAdvice: 'Pide tu talla habitual; el bajo se abre para usarse con botín o tacón.',
    cover: `${IMG}/dama/515-modelo.webp`,
    sizes: [5, 7, 9, 11, 13, 15, 17].map((n) => ({ size: { type: 'dama', n } as Size, image: `${IMG}/dama/515-t${n}.webp` })),
    tags: ['Dama'],
  }),

  // ---------------------------------------------------------- American Eagle
  product({
    id: 'ae-skinny',
    brand: 'American Eagle',
    sku: 'AE-SKINNY',
    modelCode: 'Skinny',
    name: 'Stretch · Caballero',
    category: 'american-eagle',
    fit: 'skinny-ae',
    fitLabel: 'Corte skinny stretch',
    description: 'Jean American Eagle de caballero, corte skinny con stretch. Cada foto muestra los tonos disponibles por talla.',
    specs: [spec('Marca', 'American Eagle'), spec('Corte', 'Skinny'), spec('Tela', 'Stretch')],
    fitAdvice: 'Tiene stretch: si estás entre dos tallas, elige la menor.',
    cover: `${IMG}/ae/ae-modelo.webp`,
    sizes: [28, 30, 32, 34, 36, 38, 40].map((n) => ({ size: { type: 'ae', n } as Size, image: `${IMG}/ae/ae-t${n}.webp` })),
    featured: true,
    tags: ['American Eagle'],
  }),
]

/** Productos de la sección “Piezas icónicas”. */
export const featuredProducts = products.filter((p) => p.featured)

/** Notas editoriales que acompañan a las piezas destacadas. */
export const featuredNotes: Partial<Record<ProductId, string>> = {
  '501-l32': 'El recto de botones que definió el denim, de la cintura 28 a la 40.',
  '527-l32': 'Ligeramente acampanado para bota: el bajo cae limpio sobre el calzado.',
  '514-extra': 'El 514 recto de cierre en cinturas 44, 46, 48 y 50.',
  '721-dama': 'Skinny de tiro alto a la cintura, en tallas de la 3 a la 17.',
  'ae-skinny': 'American Eagle skinny stretch, de la T.28 a la T.40.',
}
