import { AnimatePresence, motion, useMotionValueEvent, useScroll } from 'motion/react'
import { useState } from 'react'
import { ShoppingBag } from 'lucide-react'
import { store } from '../config/store.ts'

interface Props {
  count: number
  onOpenOrder: () => void
}

const links = [
  { href: '#cortes', label: 'Cortes' },
  { href: '#iconicos', label: 'Icónicos' },
  { href: '#catalogo', label: 'Catálogo' },
  { href: '#especial', label: 'Pedido especial' },
  { href: '#info', label: 'Envíos' },
]

export function Header({ count, onOpenOrder }: Props) {
  const { scrollY } = useScroll()
  const [solid, setSolid] = useState(false)
  useMotionValueEvent(scrollY, 'change', (y) => setSolid(y > 40))

  return (
    <header className={`site-header ${solid ? 'is-solid' : ''}`}>
      <a className="skip-link" href="#catalogo">
        Saltar al catálogo
      </a>
      <a href="#top" className="brand" aria-label={`${store.name}, inicio`}>
        <span className="brand__tab" aria-hidden="true" />
        <span className="brand__name">{store.name}</span>
        {store.isDemo && <span className="demo-badge">Demo</span>}
      </a>
      <nav aria-label="Secciones" className="site-nav">
        <ul>
          {links.map((l) => (
            <li key={l.href}>
              <a href={l.href}>{l.label}</a>
            </li>
          ))}
        </ul>
      </nav>
      <motion.button
        type="button"
        className="order-btn"
        onClick={onOpenOrder}
        whileTap={{ scale: 0.94 }}
        aria-label={`Tu pedido, ${count} ${count === 1 ? 'prenda' : 'prendas'}`}
      >
        <ShoppingBag size={18} aria-hidden="true" />
        <span className="order-btn__label">Tu pedido</span>
        <span className="order-btn__count" aria-hidden="true">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={count}
              initial={{ y: -12, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 12, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 500, damping: 30 }}
            >
              {count}
            </motion.span>
          </AnimatePresence>
        </span>
      </motion.button>
    </header>
  )
}
