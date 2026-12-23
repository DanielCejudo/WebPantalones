import { motion } from 'motion/react'
import { Clock, MapPin, Package, RefreshCw, Truck } from 'lucide-react'
import { pickupPoints, shippingInfo, store } from '../config/store.ts'

const cards = [
  { icon: Package, ...shippingInfo.national },
  { icon: Truck, ...shippingInfo.local },
  { icon: RefreshCw, ...shippingInfo.exchanges },
]

export function InfoSection() {
  return (
    <section className="section info" id="info" aria-labelledby="info-title">
      <div className="section__head">
        <p className="eyebrow mono">05 — Envíos y tienda</p>
        <h2 id="info-title" className="display section__title">
          Del taller a tu <em>puerta</em>
        </h2>
      </div>
      <motion.div
        className="info__grid"
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, amount: 0.2 }}
        variants={{ show: { transition: { staggerChildren: 0.1 } } }}
      >
        {cards.map(({ icon: Icon, title, body, points }) => (
          <motion.article
            key={title}
            className="info-card"
            variants={{ hidden: { opacity: 0, y: 24 }, show: { opacity: 1, y: 0 } }}
          >
            <Icon size={22} aria-hidden="true" className="info-card__icon" />
            <h3>{title}</h3>
            <p>{body}</p>
            <ul className="mono">
              {points.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          </motion.article>
        ))}
      </motion.div>
      <div className="info__store">
        <div>
          <h3 className="info__h">
            <Clock size={18} aria-hidden="true" /> Horarios
          </h3>
          <dl className="hours">
            {store.hours.map((h) => (
              <div key={h.days}>
                <dt>{h.days}</dt>
                <dd className="mono">{h.time}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div>
          <h3 className="info__h">
            <MapPin size={18} aria-hidden="true" /> Tienda y recolección
          </h3>
          <p>{store.address}</p>
          <ul className="info__points">
            {pickupPoints.map((p) => (
              <li key={p.id}>
                {p.label} <span className="mono">· {p.detail}</span>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="info__h">Contacto</h3>
          <ul className="info__contact mono">
            <li>WhatsApp: {store.whatsapp ? store.whatsapp : 'por configurar (demo)'}</li>
            <li>{store.email}</li>
            <li>{store.instagram}</li>
          </ul>
        </div>
      </div>
    </section>
  )
}

export function Footer() {
  return (
    <footer className="site-footer">
      <p className="site-footer__brand display">{store.name}</p>
      <p className="site-footer__legal">{store.legal}</p>
      <p className="mono site-footer__meta">
        Precios en MXN · por confirmar en chat · <span className="demo-badge">Vista previa</span>
      </p>
    </footer>
  )
}
