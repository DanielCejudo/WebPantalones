import { motion } from 'motion/react'
import { ArrowUpRight } from 'lucide-react'
import { featuredNotes, featuredProducts } from '../config/catalog.ts'
import { priceRange, priceTeaser } from '../domain/index.ts'
import type { ProductId } from '../config/catalog.ts'
import { SmartImage } from './SmartImage.tsx'

interface Props {
  onOpen: (id: string) => void
}

export function Featured({ onOpen }: Props) {
  return (
    <section className="section featured" id="iconicos" aria-labelledby="featured-title">
      <div className="section__head">
        <p className="eyebrow mono">02 — Selección</p>
        <h2 id="featured-title" className="display section__title">
          Piezas <em>icónicas</em>
        </h2>
      </div>
      <motion.ol
        className="featured__list"
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, amount: 0.15 }}
        variants={{ show: { transition: { staggerChildren: 0.12 } } }}
      >
        {featuredProducts.map((p, i) => {
          const range = priceRange(p)
          return (
            <motion.li
              key={p.id}
              className="feature"
              variants={{ hidden: { opacity: 0, y: 40 }, show: { opacity: 1, y: 0, transition: { duration: 0.7, ease: [0.22, 1, 0.36, 1] } } }}
            >
              <span className="feature__index display" aria-hidden="true">
                {String(i + 1).padStart(2, '0')}
              </span>
              <div className="feature__media">
                <SmartImage src={p.cover} alt={`${p.brand} ${p.modelCode} ${p.name}: foto del modelo`} />
              </div>
              <div className="feature__text">
                <p className="mono feature__code">
                  {p.brand} · {p.modelCode} {p.isDemo && <span className="demo-badge">Vista previa</span>}
                </p>
                <h3 className="feature__name">{p.name}</h3>
                <p className="feature__note">{featuredNotes[p.id as ProductId] ?? p.description}</p>
                <p className={`mono feature__price ${range ? '' : 'is-pending'}`}>
                  {priceTeaser(p)}
                  {range && ' MXN'}
                </p>
                <motion.button
                  type="button"
                  className="btn btn--line"
                  onClick={() => onOpen(p.id)}
                  whileHover={{ x: 4 }}
                  whileTap={{ scale: 0.96 }}
                >
                  Ver detalle <ArrowUpRight size={18} aria-hidden="true" />
                </motion.button>
              </div>
            </motion.li>
          )
        })}
      </motion.ol>
    </section>
  )
}
