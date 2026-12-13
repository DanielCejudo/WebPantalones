import { expandVariants, wlSizes } from '../src/domain/catalog.ts'
import type { Product, Size } from '../src/domain/types.ts'
import type { StorageLike } from '../src/domain/storage.ts'

const img = { front: '/f.svg', detail: '/d.svg', silhouette: '/s.svg' }

export const jeans: Product = {
  id: 'test-501',
  modelCode: '501®',
  name: 'Original',
  category: 'rectos',
  kind: 'pant',
  fit: 'straight',
  fitLabel: 'Recto clásico',
  description: '',
  fabric: { weightOz: 12.5, composition: '100 % algodón', rise: 'Medio' },
  fitAdvice: '',
  isDemo: true,
  washes: [
    { id: 'stone', name: 'Medium Stonewash', code: 'STW', swatch: '#3F5E8C', images: img },
    { id: 'rinse', name: 'Rinse', code: 'RIN', swatch: '#1B2440', images: img },
  ],
  variants: expandVariants({
    skuPrefix: 'DEMO-501',
    washes: [
      { id: 'stone', code: 'STW', price: 1499 },
      { id: 'rinse', code: 'RIN', price: 1599 },
    ],
    sizes: wlSizes([30, 32], [30, 32]),
    // W30 L30 en rinse está agotado
    isAvailable: (wash, s) => !(wash === 'rinse' && s.type === 'wl' && s.waist === 30 && s.length === 30),
  }),
}

const alpha = (label: 'S' | 'M' | 'L'): Size => ({ type: 'alpha', label })

export const jacket: Product = {
  id: 'test-trk',
  modelCode: 'Type III',
  name: 'Trucker',
  category: 'chamarras-otros',
  kind: 'jacket',
  fit: 'top',
  fitLabel: 'Chamarra regular',
  description: '',
  fabric: { weightOz: 12, composition: '100 % algodón' },
  fitAdvice: '',
  isDemo: true,
  washes: [{ id: 'stone', name: 'Medium Stonewash', code: 'STW', swatch: '#3F5E8C', images: img }],
  variants: expandVariants({
    skuPrefix: 'DEMO-TRK',
    washes: [{ id: 'stone', code: 'STW', price: 2199 }],
    sizes: [alpha('S'), alpha('M'), alpha('L')],
    isAvailable: (_w, s) => !(s.type === 'alpha' && s.label === 'L'),
  }),
}

export const catalog = [jeans, jacket]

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
