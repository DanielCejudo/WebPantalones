import { motion } from 'motion/react'
import type { Product } from '../domain/index.ts'
import { formatMXNShort, priceRange } from '../domain/index.ts'
import { SmartImage } from './SmartImage.tsx'

interface Props {
  product: Product
  onOpen: (id: string) => void
}

const cardVariants = {
  hidden: { opacity: 0, y: 28 },
  show: { opacity: 1, y: 0, transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] as const } },
}

export function ProductCard({ product, onOpen }: Props) {
  const { min, max } = priceRange(product)
  const wash = product.washes[0]
  const available = product.variants.filter((v) => v.available).length
  return (
    <motion.article className="card" variants={cardVariants}>
      <button type="button" className="card__hit" onClick={() => onOpen(product.id)} aria-label={`Ver ${product.modelCode} ${product.name}`}>
        <span className="card__media">
          <SmartImage src={wash.images.front} alt="" className="card__img card__img--front" />
          <SmartImage src={wash.images.silhouette} alt="" className="card__img card__img--alt" />
          {product.isDemo && <span className="demo-badge card__demo">Demo</span>}
          {product.tags?.[0] && <span className="card__tag mono">{product.tags[0]}</span>}
        </span>
      </button>
      <div className="card__body">
        <p className="card__code mono">{product.modelCode}</p>
        <h3 className="card__name">{product.name}</h3>
        <p className="card__fit">
          {product.fitLabel} <span className="mono">· {product.fabric.weightOz} oz</span>
        </p>
        <div className="card__row">
          <p className="card__price mono">
            {min === max ? formatMXNShort(min) : `desde ${formatMXNShort(min)}`}
            <span className="card__currency"> MXN</span>
          </p>
          <ul className="swatches" aria-label={`${product.washes.length} lavados`}>
            {product.washes.map((w) => (
              <li key={w.id} className="swatch" style={{ background: w.swatch }} title={w.name} />
            ))}
          </ul>
        </div>
        {available === 0 && <p className="card__soldout mono">Agotado · pídelo especial</p>}
      </div>
    </motion.article>
  )
}
