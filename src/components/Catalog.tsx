import { LayoutGroup, motion } from 'motion/react'
import { useMemo } from 'react'
import { X } from 'lucide-react'
import { categories, products } from '../config/catalog.ts'
import { availableSizeTokens, filterProducts } from '../domain/index.ts'
import type { CatalogFilters } from '../domain/index.ts'
import { ProductCard } from './ProductCard.tsx'

interface Props {
  filters: CatalogFilters
  onChange: (f: CatalogFilters) => void
  onOpen: (id: string) => void
}

export function Catalog({ filters, onChange, onOpen }: Props) {
  const results = useMemo(() => filterProducts(products, filters), [filters])
  // Tallas con existencia dentro de la categoría elegida
  const sizeTokens = useMemo(
    () => availableSizeTokens(filterProducts(products, { category: filters.category, size: null })),
    [filters.category],
  )

  return (
    <section className="section catalog" id="catalogo" aria-labelledby="catalog-title">
      <div className="section__head">
        <p className="eyebrow mono">03 — Catálogo</p>
        <h2 id="catalog-title" className="display section__title">
          Todo el <em>denim</em>
        </h2>
      </div>

      <div className="filters">
        <LayoutGroup id="cats">
          <div className="filters__cats" role="group" aria-label="Filtrar por categoría">
            {categories.map((c) => {
              const active = filters.category === c.id
              return (
                <motion.button
                  key={c.id}
                  type="button"
                  aria-pressed={active}
                  className={`chip-tab ${active ? 'is-active' : ''}`}
                  onClick={() => {
                    const next = { category: c.id, size: filters.size }
                    // Si la talla elegida no existe en la nueva categoría, se limpia.
                    const tokens = availableSizeTokens(filterProducts(products, { category: c.id, size: null }))
                    if (next.size && !tokens.includes(next.size)) next.size = null
                    onChange(next)
                  }}
                  whileTap={{ scale: 0.95 }}
                >
                  {active && <motion.span layoutId="cat-pill" className="chip-tab__pill" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
                  <span className="chip-tab__label">{c.label}</span>
                </motion.button>
              )
            })}
          </div>
        </LayoutGroup>

        <div className="filters__sizes" role="group" aria-label="Filtrar por talla disponible">
          <span className="filters__label mono">Talla</span>
          <div className="filters__size-list">
            {sizeTokens.map((t) => {
              const active = filters.size === t
              return (
                <motion.button
                  key={t}
                  type="button"
                  aria-pressed={active}
                  className={`size-chip mono ${active ? 'is-active' : ''}`}
                  onClick={() => onChange({ ...filters, size: active ? null : t })}
                  whileTap={{ scale: 0.9 }}
                >
                  {t}
                </motion.button>
              )
            })}
          </div>
        </div>
        <p className="filters__count mono" aria-live="polite">
          {results.length} {results.length === 1 ? 'modelo' : 'modelos'}
          {filters.size && (
            <button type="button" className="link-btn" onClick={() => onChange({ ...filters, size: null })}>
              <X size={14} aria-hidden="true" /> Quitar talla {filters.size}
            </button>
          )}
        </p>
      </div>

      <motion.div
        className="grid"
        key={`${filters.category}-${filters.size ?? 'all'}`}
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, amount: 0.05 }}
        variants={{ show: { transition: { staggerChildren: 0.07 } } }}
      >
        {results.map((p) => (
          <ProductCard key={p.id} product={p} onOpen={onOpen} />
        ))}
      </motion.div>
      {results.length === 0 && (
        <div className="empty">
          <p>No hay modelos con esa combinación en existencia.</p>
          <a className="btn btn--line" href="#especial">
            Hacer un pedido especial
          </a>
        </div>
      )}
    </section>
  )
}
