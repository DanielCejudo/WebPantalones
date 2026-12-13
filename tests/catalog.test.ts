import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  auditCatalog,
  availableSizeTokens,
  filterProducts,
  findVariantBySku,
  lengthsFor,
  priceRange,
  validateSelection,
  waistsFor,
} from '../src/domain/catalog.ts'
import { formatMXN, sizeLabel } from '../src/domain/format.ts'
import { products } from '../src/config/catalog.ts'
import { catalog, jacket, jeans } from './fixtures.ts'

describe('variantes', () => {
  it('genera un SKU y precio por cada lavado × talla', () => {
    assert.equal(jeans.variants.length, 2 * 4)
    const v = findVariantBySku(catalog, 'DEMO-501-STW-3232')
    assert.ok(v)
    assert.equal(v.variant.price, 1499)
    assert.equal(sizeLabel(v.variant.size), 'W32 L32')
    assert.equal(findVariantBySku(catalog, 'DEMO-501-RIN-3030')?.variant.price, 1599)
  })

  it('valida la selección de lavado y talla', () => {
    assert.deepEqual(validateSelection(jeans, null, null), { ok: false, reason: 'no-wash' })
    assert.deepEqual(validateSelection(jeans, 'stone', null), { ok: false, reason: 'no-size' })
    assert.deepEqual(validateSelection(jeans, 'nope', { type: 'wl', waist: 32, length: 32 }), { ok: false, reason: 'no-wash' })
    assert.deepEqual(validateSelection(jeans, 'stone', { type: 'wl', waist: 40, length: 32 }), { ok: false, reason: 'not-found' })
    assert.deepEqual(validateSelection(jeans, 'rinse', { type: 'wl', waist: 30, length: 30 }), { ok: false, reason: 'unavailable' })
    const ok = validateSelection(jeans, 'rinse', { type: 'wl', waist: 32, length: 30 })
    assert.equal(ok.ok, true)
    assert.equal(ok.ok && ok.variant.sku, 'DEMO-501-RIN-3230')
    assert.equal(ok.ok && ok.variant.price, 1599)
  })

  it('el precio cambia según el lavado elegido', () => {
    const stone = validateSelection(jeans, 'stone', { type: 'wl', waist: 32, length: 32 })
    const rinse = validateSelection(jeans, 'rinse', { type: 'wl', waist: 32, length: 32 })
    assert.ok(stone.ok && rinse.ok)
    assert.notEqual(stone.variant.price, rinse.variant.price)
    assert.deepEqual(priceRange(jeans), { min: 1499, max: 1599 })
  })

  it('marca disponibilidad de cintura y largo por lavado', () => {
    assert.deepEqual(waistsFor(jeans, 'rinse'), [
      { waist: 30, available: true },
      { waist: 32, available: true },
    ])
    assert.deepEqual(lengthsFor(jeans, 'rinse', 30), [
      { length: 30, available: false },
      { length: 32, available: true },
    ])
  })

  it('valida tallas alfa (chamarras)', () => {
    assert.equal(validateSelection(jacket, 'stone', { type: 'alpha', label: 'M' }).ok, true)
    assert.deepEqual(validateSelection(jacket, 'stone', { type: 'alpha', label: 'L' }), { ok: false, reason: 'unavailable' })
  })
})

describe('filtros de catálogo', () => {
  it('filtra por categoría', () => {
    assert.deepEqual(filterProducts(catalog, { category: 'rectos', size: null }).map((p) => p.id), ['test-501'])
    assert.equal(filterProducts(catalog, { category: 'todos', size: null }).length, 2)
    assert.equal(filterProducts(catalog, { category: 'slim', size: null }).length, 0)
  })

  it('filtra por talla disponible', () => {
    assert.deepEqual(filterProducts(catalog, { category: 'todos', size: 'W32' }).map((p) => p.id), ['test-501'])
    assert.deepEqual(filterProducts(catalog, { category: 'todos', size: 'M' }).map((p) => p.id), ['test-trk'])
    // L está agotada en todos los lavados
    assert.equal(filterProducts(catalog, { category: 'todos', size: 'L' }).length, 0)
  })

  it('lista solo tallas con existencia, ordenadas', () => {
    assert.deepEqual(availableSizeTokens(catalog), ['W30', 'W32', 'S', 'M'])
  })
})

describe('formato', () => {
  it('formatea MXN con separador de miles y dos decimales', () => {
    assert.equal(formatMXN(1499), '$1,499.00 MXN')
    assert.equal(formatMXN(12345.5), '$12,345.50 MXN')
    assert.equal(formatMXN(0), '$0.00 MXN')
    assert.equal(formatMXN(Number.NaN), '$0.00 MXN')
  })
})

describe('catálogo de muestra (src/config)', () => {
  it('no tiene SKUs duplicados ni precios inválidos', () => {
    assert.deepEqual(auditCatalog(products), [])
  })
  it('todos los productos están marcados como demo con SKU DEMO-', () => {
    for (const p of products) {
      assert.equal(p.isDemo, true)
      for (const v of p.variants) assert.match(v.sku, /^DEMO-/)
    }
  })
  it('cubre las categorías del filtro', () => {
    for (const c of ['rectos', 'holgados', 'slim', 'chamarras-otros'] as const) {
      assert.ok(filterProducts(products, { category: c, size: null }).length > 0, c)
    }
  })
  it('detecta SKUs duplicados', () => {
    const dup = { ...jeans, id: 'otro' }
    assert.ok(auditCatalog([jeans, dup]).some((m) => m.startsWith('SKU duplicado')))
  })
})
