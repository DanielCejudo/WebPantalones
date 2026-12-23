import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import {
  auditCatalog,
  availableSizeTokens,
  filterProducts,
  findVariantBySku,
  imageForSize,
  priceRange,
  priceTeaser,
  sizeGroups,
  sizesFor,
  validateSelection,
} from '../src/domain/catalog.ts'
import { formatMXN, formatPrice, sizeLabel } from '../src/domain/format.ts'
import { CATALOG_IS_DEMO, PRICES, categories, products } from '../src/config/catalog.ts'
import { cutImage } from '../src/config/cuts.ts'
import { fitGuide } from '../src/config/fits.ts'
import type { Product } from '../src/domain/types.ts'
import { SKU, ae, catalog, pending, priced, waistOnly } from './fixtures.ts'

const publicDir = join(import.meta.dirname, '..', 'public')

describe('variantes', () => {
  it('genera un SKU, una foto y el precio del modelo por talla', () => {
    assert.equal(priced.variants.length, 3)
    const v = findVariantBySku(catalog, SKU.p32)
    assert.ok(v)
    assert.equal(v.variant.price, 1499)
    assert.equal(v.variant.image, '/img/test/501-32x32.webp')
    assert.equal(sizeLabel(v.variant.size), '32x32')
  })

  it('admite precio pendiente (null) en todas las tallas del modelo', () => {
    assert.ok(pending.variants.every((v) => v.price === null))
    assert.equal(findVariantBySku(catalog, SKU.d7)?.variant.price, null)
  })

  it('valida la selección de talla', () => {
    assert.deepEqual(validateSelection(priced, null), { ok: false, reason: 'no-size' })
    assert.deepEqual(validateSelection(priced, { type: 'wl', waist: 40, length: 32 }), { ok: false, reason: 'not-found' })
    assert.deepEqual(validateSelection(priced, { type: 'wl', waist: 32, length: 30 }), { ok: false, reason: 'not-found' })
    assert.deepEqual(validateSelection(priced, { type: 'wl', waist: 34, length: 32 }), { ok: false, reason: 'unavailable' })
    const ok = validateSelection(pending, { type: 'dama', n: 7 })
    assert.equal(ok.ok, true)
    assert.equal(ok.ok && ok.variant.sku, SKU.d7)
    // misma cifra en otro sistema de talla no coincide
    assert.deepEqual(validateSelection(ae, { type: 'dama', n: 30 }), { ok: false, reason: 'not-found' })
  })

  it('ordena las tallas y marca disponibilidad', () => {
    assert.deepEqual(
      sizesFor(pending).map((s) => s.label),
      ['T5', 'T7'],
    )
    assert.deepEqual(
      sizesFor(priced).map((s) => [s.label, s.available]),
      [
        ['30x32', true],
        ['32x32', true],
        ['34x32', false],
      ],
    )
  })
})

describe('foto por talla', () => {
  it('sin talla muestra la foto del modelo', () => {
    assert.equal(imageForSize(priced, null), priced.cover)
  })
  it('al cambiar la talla cambia la foto principal a la de esa talla', () => {
    const a = imageForSize(priced, { type: 'wl', waist: 30, length: 32 })
    const b = imageForSize(priced, { type: 'wl', waist: 32, length: 32 })
    assert.equal(a, '/img/test/501-30x32.webp')
    assert.equal(b, '/img/test/501-32x32.webp')
    assert.notEqual(a, b)
    assert.equal(imageForSize(ae, { type: 'ae', n: 32 }), '/img/test/ae-t32.webp')
  })
  it('una talla inexistente vuelve a la foto del modelo', () => {
    assert.equal(imageForSize(priced, { type: 'wl', waist: 50, length: 32 }), priced.cover)
  })
})

describe('filtros de catálogo', () => {
  it('filtra por categoría y por corte', () => {
    assert.deepEqual(filterProducts(catalog, { category: 'dama', size: null }).map((p) => p.id), ['test-721'])
    assert.equal(filterProducts(catalog, { category: 'todos', size: null }).length, 4)
    assert.equal(filterProducts(catalog, { category: 'tallas-extra', size: null }).length, 0)
    assert.deepEqual(filterProducts(catalog, { category: 'todos', size: null, fit: 'skinny-ae' }).map((p) => p.id), ['test-ae'])
  })

  it('filtra por talla disponible en cada sistema (W, T y T.)', () => {
    assert.deepEqual(filterProducts(catalog, { category: 'todos', size: 'W32' }).map((p) => p.id), ['test-501'])
    assert.deepEqual(filterProducts(catalog, { category: 'todos', size: 'W33' }).map((p) => p.id), ['test-512'])
    assert.deepEqual(filterProducts(catalog, { category: 'todos', size: 'T7' }).map((p) => p.id), ['test-721'])
    assert.deepEqual(filterProducts(catalog, { category: 'todos', size: 'T.30' }).map((p) => p.id), ['test-ae'])
    // 34x32 está agotada
    assert.equal(filterProducts(catalog, { category: 'todos', size: 'W34' }).length, 0)
  })

  it('agrupa las tallas con existencia: caballero, dama y American Eagle', () => {
    assert.deepEqual(sizeGroups(catalog), [
      { id: 'caballero', label: 'Caballero · cintura', tokens: ['W30', 'W32', 'W33'] },
      { id: 'dama', label: 'Dama', tokens: ['T5', 'T7'] },
      { id: 'ae', label: 'American Eagle', tokens: ['T.30', 'T.32'] },
    ])
    assert.deepEqual(availableSizeTokens([pending]), ['T5', 'T7'])
  })
})

describe('precios', () => {
  it('rango de precio solo con precios confirmados', () => {
    assert.deepEqual(priceRange(priced), { min: 1499, max: 1499 })
    assert.equal(priceRange(pending), null)
  })
  it('texto de tarjeta', () => {
    assert.equal(priceTeaser(priced), '$1,499')
    assert.equal(priceTeaser(pending), 'Precio por confirmar')
    const mixed: Product = { ...priced, variants: [...priced.variants, { ...pending.variants[0], sku: 'X' }] }
    assert.equal(priceTeaser(mixed), 'desde $1,499')
  })
  it('formatea MXN y precio pendiente', () => {
    assert.equal(formatMXN(1499), '$1,499.00 MXN')
    assert.equal(formatMXN(12345.5), '$12,345.50 MXN')
    assert.equal(formatMXN(Number.NaN), '$0.00 MXN')
    assert.equal(formatPrice(1499), '$1,499.00 MXN')
    assert.equal(formatPrice(null), 'Precio por confirmar')
  })
  it('etiquetas de talla como en el catálogo', () => {
    assert.equal(sizeLabel({ type: 'wl', waist: 36, length: 30 }), '36x30')
    assert.equal(sizeLabel({ type: 'waist', waist: 33 }), 'W33')
    assert.equal(sizeLabel({ type: 'dama', n: 15 }), 'T15')
    assert.equal(sizeLabel({ type: 'ae', n: 28 }), 'T.28')
  })
  it('la auditoría acepta null pero rechaza precios ≤ 0 o no enteros', () => {
    assert.deepEqual(auditCatalog(catalog), [])
    const bad = (price: number) => ({ ...priced, id: `b${price}`, variants: [{ ...priced.variants[0], sku: `B${price}`, price }] })
    assert.ok(auditCatalog([bad(0)]).some((m) => m.startsWith('Precio inválido')))
    assert.ok(auditCatalog([bad(99.5)]).some((m) => m.startsWith('Precio inválido')))
  })
  it('detecta SKUs y tallas duplicadas', () => {
    assert.ok(auditCatalog([priced, { ...priced, id: 'otro' }]).some((m) => m.startsWith('SKU duplicado')))
    const dupSize = { ...waistOnly, variants: [waistOnly.variants[0], { ...waistOnly.variants[0], sku: 'Z' }] }
    assert.ok(auditCatalog([dupSize]).some((m) => m.includes('repite la talla')))
  })
})

describe('catálogo real (src/config, CATALOGO_DICIEMBRE.pdf)', () => {
  const byId = (id: string) => {
    const p = products.find((x) => x.id === id)
    assert.ok(p, id)
    return p
  }
  const labels = (id: string) => sizesFor(byId(id)).map((s) => s.label)
  const L32 = ['28x32', '30x32', '32x32', '33x32', '34x32', '36x32', '38x32', '40x32']
  const L30 = ['28x30', '30x30', '32x30', '33x30', '34x30', '36x30', '38x30']

  it('pasa la auditoría de integridad', () => {
    assert.deepEqual(auditCatalog(products), [])
  })

  it('tiene exactamente las tallas del PDF', () => {
    for (const id of ['501-l32', '511-l32', '514-l32', '505-l32', '527-l32']) assert.deepEqual(labels(id), L32, id)
    for (const id of ['501-l30', '514-l30', '505-l30']) assert.deepEqual(labels(id), L30, id)
    assert.deepEqual(labels('512'), ['W28', 'W30', 'W32', 'W33', 'W34', 'W36', 'W38', 'W40'])
    assert.deepEqual(labels('514-extra'), ['44x32', '46x32', '48x32', '50x32'])
    assert.deepEqual(labels('721-dama'), ['T3', 'T5', 'T7', 'T9', 'T15', 'T17'])
    assert.deepEqual(labels('515-dama'), ['T5', 'T7', 'T9', 'T11', 'T13', 'T15', 'T17'])
    assert.deepEqual(labels('ae-skinny'), ['T.28', 'T.30', 'T.32', 'T.34', 'T.36', 'T.38', 'T.40'])
    assert.equal(products.length, 13)
  })

  it('cada talla apunta a su foto real y todas las fotos existen en public/', () => {
    for (const p of products) {
      for (const src of [p.cover, ...(p.gallery ?? []), ...p.variants.map((v) => v.image)]) {
        assert.match(src, /^\/img\/productos\/.+\.webp$/, src)
        assert.ok(existsSync(join(publicDir, src)), `no existe ${src}`)
      }
    }
    assert.equal(byId('514-l30').variants.find((v) => sizeLabel(v.size) === '36x30')?.image, '/img/productos/caballero-l30/514-36x30.webp')
    assert.equal(byId('721-dama').variants.find((v) => sizeLabel(v.size) === 'T7')?.image, '/img/productos/dama/721-t7.webp')
    assert.equal(byId('512').gallery?.length, 3)
  })

  it('usa solo las líneas del PDF (sin categorías ficticias)', () => {
    assert.deepEqual(
      categories.map((c) => c.id),
      ['todos', 'caballero-l32', 'caballero-l30', 'tallas-extra', 'dama', 'american-eagle'],
    )
    for (const c of categories.slice(1)) {
      assert.ok(filterProducts(products, { category: c.id, size: null }).length > 0, c.id)
    }
  })

  it('no inventa precios: cada precio es null o un entero positivo definido en PRICES', () => {
    for (const p of products) {
      const configured = PRICES[p.id as keyof typeof PRICES]
      assert.notEqual(configured, undefined, `${p.id} no está en PRICES`)
      for (const v of p.variants) assert.equal(v.price, configured, v.sku)
    }
  })

  it('sigue marcado como vista previa mientras falten precios', () => {
    const allPriced = products.every((p) => p.variants.every((v) => v.price !== null))
    if (!allPriced) assert.equal(CATALOG_IS_DEMO, true)
    for (const p of products) assert.equal(p.isDemo, CATALOG_IS_DEMO)
  })

  it('la guía de cortes cubre todos los cortes y sus siluetas existen', () => {
    const fits = new Set(products.map((p) => p.fit))
    assert.deepEqual(new Set(fitGuide.map((f) => f.id)), fits)
    for (const f of fits) assert.ok(existsSync(join(publicDir, cutImage(f))), `falta ${cutImage(f)} (npm run art)`)
  })
})
