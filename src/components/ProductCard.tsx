import { motion } from 'motion/react'
import type { Product } from '../domain/index.ts'
import { priceRange, priceTeaser, sizesFor } from '../domain/index.ts'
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
  const sizes = sizesFor(product)
  const available = sizes.filter((s) => s.available)
  const altImage = product.variants[0]?.image ?? product.cover
  const range = priceRange(product)
  const first = available[0]?.label
  const last = available[available.length - 1]?.label
  return (
    <motion.article className="card" variants={cardVariants}>
      <button type="button" className="card__hit" onClick={() => onOpen(product.id)} aria-label={`Ver ${product.brand} ${product.modelCode} ${product.name}`}>
        <span className="card__media">
          <SmartImage src={product.cover} alt="" className="card__img card__img--front" />
          <SmartImage src={altImage} alt="" className="card__img card__img--alt" />
          {product.isDemo && <span className="demo-badge card__demo">Vista previa</span>}
          {product.tags?.[0] && <span className="card__tag mono">{product.tags[0]}</span>}
        </span>
      </button>
      <div className="card__body">
        <p className="card__code mono">
          {product.brand} · {product.modelCode}
        </p>
        <h3 className="card__name">{product.name}</h3>
        <p className="card__fit">{product.fitLabel}</p>
        <div className="card__row">
          <p className={`card__price mono ${range ? '' : 'is-pending'}`}>
            {priceTeaser(product)}
            {range && <span className="card__currency"> MXN</span>}
          </p>
          {first && (
            <p className="card__sizes mono" aria-label={`${available.length} tallas, de ${first} a ${last}`}>
              {first === last ? first : `${first} – ${last}`}
            </p>
          )}
        </div>
        {available.length === 0 && <p className="card__soldout mono">Agotado · pídelo especial</p>}
      </div>
    </motion.article>
  )
}
