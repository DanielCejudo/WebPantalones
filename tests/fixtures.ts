import { buildVariants } from '../src/domain/catalog.ts'
import type { Product, Size } from '../src/domain/types.ts'
import type { StorageLike } from '../src/domain/storage.ts'

const wl = (waist: number): Size => ({ type: 'wl', waist, length: 32 })

/** Modelo con precio confirmado (1499) y una talla agotada (34x32). */
export const priced: Product = {
  id: 'test-501',
  brand: 'Levi’s',
  modelCode: '501',
  name: 'Original',
  category: 'caballero-l32',
  fit: 'recto-botones',
  fitLabel: 'Corte recto de botones',
  description: '',
  specs: [],
  fitAdvice: '',
  cover: '/img/test/501-modelo.webp',
  isDemo: true,
  variants: buildVariants({
    skuPrefix: 'T-501-L32',
    price: 1499,
    sizes: [30, 32, 34].map((w) => ({ size: wl(w), image: `/img/test/501-${w}x32.webp` })),
    isAvailable: (s) => !(s.type === 'wl' && s.waist === 34),
  }),
}

/** Modelo de dama con precio pendiente (null). */
export const pending: Product = {
  id: 'test-721',
  brand: 'Levi’s',
  modelCode: '721',
  name: 'High Rise Skinny',
  category: 'dama',
  fit: 'skinny-dama',
  fitLabel: 'Corte skinny tiro alto',
  description: '',
  specs: [],
  fitAdvice: '',
  cover: '/img/test/721-modelo.webp',
  isDemo: true,
  variants: buildVariants({
    skuPrefix: 'T-721',
    price: null,
    sizes: [7, 5].map((n) => ({ size: { type: 'dama', n }, image: `/img/test/721-t${n}.webp` })),
  }),
}

/** American Eagle (precio pendiente) y un modelo solo-cintura (512). */
export const ae: Product = {
  ...pending,
  id: 'test-ae',
  brand: 'American Eagle',
  modelCode: 'Skinny',
  name: 'Stretch · Caballero',
  category: 'american-eagle',
  fit: 'skinny-ae',
  fitLabel: 'Corte skinny stretch',
  cover: '/img/test/ae-modelo.webp',
  variants: buildVariants({
    skuPrefix: 'T-AE',
    price: null,
    sizes: [30, 32].map((n) => ({ size: { type: 'ae', n }, image: `/img/test/ae-t${n}.webp` })),
  }),
}

export const waistOnly: Product = {
  ...priced,
  id: 'test-512',
  modelCode: '512',
  fit: 'slim-stretch',
  variants: buildVariants({
    skuPrefix: 'T-512',
    price: 1299,
    sizes: [{ size: { type: 'waist', waist: 33 }, image: '/img/test/512-1.webp' }],
  }),
}

export const catalog = [priced, pending, ae, waistOnly]

export const SKU = {
  p30: 'T-501-L32-3032', // 1499
  p32: 'T-501-L32-3232', // 1499
  p34: 'T-501-L32-3432', // agotado
  d7: 'T-721-T7', // pendiente
  ae30: 'T-AE-T30', // pendiente
}

export class MemoryStorage implements StorageLike {
  data = new Map<string, string>()
  getItem(k: string) {
    return this.data.has(k) ? (this.data.get(k) as string) : null
  }
  setItem(k: string, v: string) {
    this.data.set(k, v)
  }
  removeItem(k: string) {
    this.data.delete(k)
  }
}

export const ctx = {
  storeName: 'Tienda Test',
  modeLabels: { domicilio: 'Envío a domicilio', local: 'Entrega local', recoleccion: 'Recolección en punto' },
  pickupLabels: { 'tienda-centro': 'Tienda Centro' },
}
