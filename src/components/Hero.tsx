import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react'
import type { MotionValue } from 'motion/react'
import { useRef } from 'react'
import { ArrowDown, ArrowRight } from 'lucide-react'
import { products } from '../config/catalog.ts'
import { store } from '../config/store.ts'
import { findProduct, priceTeaser } from '../domain/index.ts'
import { SmartImage } from './SmartImage.tsx'

// Portada: 501 al centro, 721 Dama y American Eagle a los lados (fotos reales del catálogo).
const hero = findProduct(products, '501-l32') ?? products[0]
const sideLeft = findProduct(products, '721-dama') ?? hero
const sideRight = findProduct(products, 'ae-skinny') ?? hero

interface Props {
  onOpenProduct: (id: string) => void
}

export function Hero({ onOpenProduct }: Props) {
  const reduce = useReducedMotion()
  return reduce ? <StaticHero onOpenProduct={onOpenProduct} /> : <ScrollHero onOpenProduct={onOpenProduct} />
}

function Ctas() {
  return (
    <div className="hero__ctas">
      <motion.a href="#catalogo" className="btn btn--red" whileHover={{ y: -2 }} whileTap={{ scale: 0.96 }}>
        Ver catálogo <ArrowRight size={18} aria-hidden="true" />
      </motion.a>
      <motion.a href="#cortes" className="btn btn--paper" whileHover={{ y: -2 }} whileTap={{ scale: 0.96 }}>
        Guía de cortes
      </motion.a>
    </div>
  )
}

function Kicker() {
  return (
    <p className="hero__kicker mono">
      <span>{store.tagline}</span>
      <span aria-hidden="true">·</span>
      <span>Colección Premium · Otoño 2026</span>
    </p>
  )
}

function Cards({ spread, onOpenProduct }: { spread?: MotionValue<number>; onOpenProduct: (id: string) => void }) {
  const fallback = useMotionValue(1)
  const s = spread ?? fallback
  const leftX = useTransform(s, [0, 1], ['0%', '-62%'])
  const rightX = useTransform(s, [0, 1], ['0%', '62%'])
  const leftR = useTransform(s, [0, 1], [0, -7])
  const rightR = useTransform(s, [0, 1], [0, 6])
  const sideOpacity = useTransform(s, [0, 0.25], [0, 1])

  return (
    <div className="hero__cards">
      <motion.div className="hero__card hero__card--side" style={{ x: leftX, rotate: leftR, opacity: sideOpacity }} aria-hidden="true">
        <SmartImage src={sideLeft.cover} alt="" eager />
      </motion.div>
      <motion.div className="hero__card hero__card--side" style={{ x: rightX, rotate: rightR, opacity: sideOpacity }} aria-hidden="true">
        <SmartImage src={sideRight.cover} alt="" eager />
      </motion.div>
      <button type="button" className="hero__card hero__card--main" onClick={() => onOpenProduct(hero.id)}>
        <SmartImage src={hero.cover} alt={`${hero.brand} ${hero.modelCode} ${hero.name}: ${hero.fitLabel.toLowerCase()}`} eager />
        <span className="hero__card-caption mono">
          <span>
            {hero.modelCode} {hero.name}
          </span>
          <span>{priceTeaser(hero)}</span>
        </span>
      </button>
    </div>
  )
}

function ScrollHero({ onOpenProduct }: Props) {
  const ref = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] })
  const p = useSpring(scrollYProgress, { stiffness: 120, damping: 28, mass: 0.4 })

  // Marco editorial que se expande: de tarjeta a pantalla completa.
  const top = useTransform(p, [0, 0.6], [48, 0])
  const side = useTransform(p, [0, 0.6], [26, 0])
  const bottom = useTransform(p, [0, 0.6], [7, 0])
  const radius = useTransform(p, [0, 0.6], [14, 0])
  const clip = useMotionTemplate`inset(${top}% ${side}% ${bottom}% ${side}% round ${radius}px)`

  // Capas de profundidad
  const lineA = useTransform(p, [0, 1], ['0%', '-28%'])
  const lineB = useTransform(p, [0, 1], ['0%', '22%'])
  const headlineOpacity = useTransform(p, [0.35, 0.6], [1, 0.15])
  const innerScale = useTransform(p, [0, 0.6], [0.78, 1])
  // Centra la pieza dentro del marco inicial y la acompaña mientras se expande
  const innerY = useTransform(p, [0, 0.6], ['17svh', '0svh'])
  const spread = useTransform(p, [0.35, 0.85], [0, 1])
  const tagY1 = useTransform(p, [0, 1], [0, -160])
  const tagY2 = useTransform(p, [0, 1], [0, -260])
  const innerTitleY = useTransform(p, [0.45, 0.8], [60, 0])
  const innerTitleOpacity = useTransform(p, [0.45, 0.75], [0, 1])
  const cueOpacity = useTransform(p, [0, 0.12], [1, 0])

  return (
    <section ref={ref} className="hero hero--scroll" id="top" aria-label="Portada">
      <div className="hero__sticky">
        <motion.div className="hero__headline" style={{ opacity: headlineOpacity }}>
          <Kicker />
          <h1 className="display hero__title">
            <motion.span style={{ x: lineA }}>Hecho para</motion.span>
            <motion.span style={{ x: lineB }} className="hero__title-outline">
              durar<em>.</em>
            </motion.span>
          </h1>
        </motion.div>

        <motion.div className="hero__frame" style={{ clipPath: clip }}>
          <div className="hero__denim" aria-hidden="true" />
          <motion.div className="hero__inner" style={{ scale: innerScale, y: innerY }}>
            <motion.p className="hero__inner-title display" style={{ y: innerTitleY, opacity: innerTitleOpacity }} aria-hidden="true">
              {hero.modelCode}<sup>®</sup>
            </motion.p>
            <Cards spread={spread} onOpenProduct={onOpenProduct} />
          </motion.div>
          <motion.span className="hero__tag hero__tag--oz mono" style={{ y: tagY1 }} aria-hidden="true">
            {products.length} MODELOS · LEVI’S® × AE
          </motion.span>
          <motion.span className="hero__tag hero__tag--red mono" style={{ y: tagY2 }} aria-hidden="true">
            W28 — W50
          </motion.span>
        </motion.div>

        <Ctas />
        <motion.p className="hero__cue mono" style={{ opacity: cueOpacity }} aria-hidden="true">
          <ArrowDown size={14} /> Desliza
        </motion.p>
      </div>
    </section>
  )
}

function StaticHero({ onOpenProduct }: Props) {
  return (
    <section className="hero hero--static" id="top" aria-label="Portada">
      <div className="hero__headline">
        <Kicker />
        <h1 className="display hero__title">
          <span>Hecho para</span>
          <span className="hero__title-outline">
            durar<em>.</em>
          </span>
        </h1>
      </div>
      <div className="hero__frame hero__frame--static">
        <div className="hero__denim" aria-hidden="true" />
        <div className="hero__inner">
          <p className="hero__inner-title display" aria-hidden="true">
            {hero.modelCode}<sup>®</sup>
          </p>
          <Cards onOpenProduct={onOpenProduct} />
        </div>
      </div>
      <Ctas />
    </section>
  )
}
