import { AnimatePresence, motion } from 'motion/react'
import { useId, useState } from 'react'
import { Maximize2, Minus, MessageCircle, Plus, ShoppingBag } from 'lucide-react'
import { products } from '../config/catalog.ts'
import { cutImage } from '../config/cuts.ts'
import { fitGuide, lengthGuide } from '../config/fits.ts'
import {
  MAX_QTY_PER_LINE,
  PRICE_PENDING,
  TONE_MAX,
  TONE_SUGGESTIONS,
  formatMXN,
  imageForSize,
  resolveCart,
  selectionMessages,
  sizeLabel,
  sizesFor,
  validateSelection,
} from '../domain/index.ts'
import type { Product, ResolvedLine, Size } from '../domain/index.ts'
import { Dialog } from './Dialog.tsx'
import { Lightbox } from './Lightbox.tsx'
import type { LightboxImage } from './Lightbox.tsx'
import { SmartImage } from './SmartImage.tsx'

interface Props {
  product: Product | null
  onClose: () => void
  onAdd: (sku: string, qty: number, tone: string) => void
  onOrderSingle: (line: ResolvedLine) => void
}

export function ProductModal({ product, onClose, onAdd, onOrderSingle }: Props) {
  return (
    <Dialog
      open={!!product}
      onClose={onClose}
      title={product ? `${product.brand} ${product.modelCode} ${product.name}` : ''}
      hideTitle
      className="product-modal"
    >
      {product && <ProductDetail key={product.id} product={product} onAdd={onAdd} onOrderSingle={onOrderSingle} />}
    </Dialog>
  )
}

interface View extends LightboxImage {
  id: string
  label: string
}

/** Vistas de la galería: foto de la talla elegida (o del modelo), modelo, galería y silueta. */
function viewsFor(product: Product, size: Size | null): View[] {
  const name = `${product.brand} ${product.modelCode} ${product.name}`
  const main = imageForSize(product, size)
  const views: View[] = [
    size
      ? { id: 'size', label: `Talla ${sizeLabel(size)}`, src: main, alt: `${name}, talla ${sizeLabel(size)}: tonos disponibles en esta talla` }
      : { id: 'cover', label: 'Modelo', src: product.cover, alt: `${name}: foto del modelo completo` },
  ]
  if (size) views.push({ id: 'cover', label: 'Modelo', src: product.cover, alt: `${name}: foto del modelo completo` })
  product.gallery?.forEach((src, i) => {
    if (src !== main) views.push({ id: `g${i}`, label: `Foto ${i + 1}`, src, alt: `${name}: foto ${i + 1} del catálogo` })
  })
  views.push({ id: 'cut', label: 'Silueta', src: cutImage(product.fit), alt: `Silueta ilustrativa del ${product.fitLabel.toLowerCase()}` })
  return views
}

function ProductDetail({ product, onAdd, onOrderSingle }: Omit<Props, 'product' | 'onClose'> & { product: Product }) {
  const uid = useId()
  const [size, setSize] = useState<Size | null>(null)
  const [viewId, setViewId] = useState('size')
  const [tone, setTone] = useState('')
  const [qty, setQty] = useState(1)
  const [zoomAt, setZoomAt] = useState<number | null>(null)
  const [message, setMessage] = useState<{ tone: 'error' | 'ok'; text: string } | null>(null)

  const sizes = sizesFor(product)
  const views = viewsFor(product, size)
  const viewIndex = Math.max(0, views.findIndex((v) => v.id === viewId))
  const view = views[viewIndex]

  const check = validateSelection(product, size)
  const price = check.ok ? check.variant.price : (product.variants[0]?.price ?? null)
  const guide = fitGuide.find((f) => f.id === product.fit)
  const isWL = product.variants[0]?.size.type === 'wl'
  const line = check.ok ? (resolveCart([{ sku: check.variant.sku, qty, tone }], products)[0] ?? null) : null

  function chooseSize(s: Size) {
    setSize(s)
    // La foto principal cambia automáticamente a la foto real de esa talla.
    setViewId('size')
    setMessage(null)
  }

  function act(kind: 'add' | 'single') {
    if (!check.ok || !line) {
      setMessage({ tone: 'error', text: selectionMessages[check.ok ? 'no-size' : check.reason] })
      return
    }
    if (kind === 'add') {
      onAdd(line.sku, qty, tone)
      setMessage({ tone: 'ok', text: `Agregado a Tu pedido: ${line.sizeLabel}${line.tone ? ` · ${line.tone}` : ''}` })
    } else {
      onOrderSingle(line)
    }
  }

  return (
    <div className="pd">
      <div className="pd__gallery">
        <div className="pd__stage">
          <AnimatePresence mode="wait" initial={false}>
            <motion.button
              type="button"
              key={view.src}
              className="pd__stage-img"
              initial={{ opacity: 0, scale: 1.02 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
              onClick={() => setZoomAt(viewIndex)}
              aria-label={`Ampliar foto: ${view.label}`}
            >
              <SmartImage src={view.src} alt={view.alt} eager />
            </motion.button>
          </AnimatePresence>
          <span className="pd__zoom-hint mono" aria-hidden="true">
            <Maximize2 size={14} /> Ampliar
          </span>
          {product.isDemo && <span className="demo-badge pd__demo">Vista previa</span>}
        </div>
        <p className="pd__stage-caption mono" aria-live="polite">
          {size ? `Foto real de la talla ${sizeLabel(size)} · todos los tonos que ves están en esta talla` : 'Elige tu talla para ver la foto real con sus tonos'}
        </p>
        <div className="pd__thumbs" role="group" aria-label="Fotos del producto">
          {views.map((v) => (
            <motion.button
              key={v.id}
              type="button"
              className={`pd__thumb ${v.id === view.id ? 'is-active' : ''}`}
              aria-pressed={v.id === view.id}
              aria-label={v.label}
              onClick={() => setViewId(v.id)}
              whileTap={{ scale: 0.94 }}
            >
              <SmartImage src={v.src} alt="" />
              <span className="pd__thumb-label mono">{v.label}</span>
            </motion.button>
          ))}
        </div>
      </div>

      <div className="pd__info">
        <p className="pd__code mono">
          {product.brand} · {product.modelCode} · {product.fitLabel}
          {product.isDemo && <span className="demo-badge">Vista previa</span>}
        </p>
        <h3 className="pd__name display">{product.name}</h3>
        <div className="pd__price-row">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.p
              key={String(price)}
              className={`pd__price mono ${price === null ? 'is-pending' : ''}`}
              initial={{ y: 14, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -14, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 380, damping: 30 }}
              aria-live="polite"
            >
              {price === null ? (
                <>
                  {PRICE_PENDING}
                  <span className="pd__price-sub">$ — MXN · confirmar en chat</span>
                </>
              ) : (
                formatMXN(price)
              )}
            </motion.p>
          </AnimatePresence>
          <p className="pd__sku mono" aria-live="polite">
            {check.ok ? `SKU ${check.variant.sku}` : 'Elige talla para ver SKU'}
          </p>
        </div>
        <p className="pd__desc">{product.description}</p>

        {product.specs.length > 0 && (
          <dl className="fabric">
            {product.specs.map((s) => (
              <div key={s.label}>
                <dt className="mono">{s.label}</dt>
                <dd>{s.value}</dd>
              </div>
            ))}
          </dl>
        )}

        <fieldset className="opt">
          <legend className="opt__legend mono">
            Talla <span>{size ? sizeLabel(size) : '—'}</span>
          </legend>
          <div className="opt__row opt__row--sizes">
            {sizes.map((s) => (
              <SizeOption
                key={s.label}
                name={`${uid}-size`}
                label={s.label}
                checked={!!size && sizeLabel(size) === s.label}
                disabled={!s.available}
                onSelect={() => chooseSize(s.size)}
              />
            ))}
          </div>
          {product.note && <p className="opt__note">{product.note}</p>}
        </fieldset>
        {size && !check.ok && check.reason === 'unavailable' && (
          <p className="pd__warn" role="status">
            {selectionMessages.unavailable}
          </p>
        )}

        <div className="opt tone">
          <label className="opt__legend mono" htmlFor={`${uid}-tone`}>
            Tono / preferencia <span className="opt-tag">opcional</span>
          </label>
          <p className="tone__help" id={`${uid}-tone-help`}>
            ¿Cuál de los tonos de la foto quieres apartar? Lo confirmamos en el chat.
          </p>
          <div className="tone__chips" role="group" aria-label="Sugerencias de tono">
            {TONE_SUGGESTIONS.map((t) => {
              const active = tone.trim().toLowerCase() === t.toLowerCase()
              return (
                <motion.button
                  key={t}
                  type="button"
                  className={`size-chip ${active ? 'is-active' : ''}`}
                  aria-pressed={active}
                  onClick={() => setTone(active ? '' : t)}
                  whileTap={{ scale: 0.92 }}
                >
                  {t}
                </motion.button>
              )
            })}
          </div>
          <input
            id={`${uid}-tone`}
            type="text"
            className="tone__input"
            maxLength={TONE_MAX}
            placeholder="Ej. azul oscuro con parche café"
            value={tone}
            onChange={(e) => setTone(e.target.value)}
            aria-describedby={`${uid}-tone-help`}
            autoComplete="off"
          />
        </div>

        <aside className="tip" aria-label="Recomendación de ajuste">
          <span className="tip__label mono">Recomendación de ajuste</span>
          {product.fitAdvice}
          {guide && <> {guide.sizeTip}</>}
          {isWL && (
            <span className="tip__lengths mono">
              {lengthGuide.map((l) => (
                <span key={l.length}>
                  {l.height}: <strong>{l.length}</strong>
                </span>
              ))}
            </span>
          )}
        </aside>

        <div className="pd__buy">
          <div className="stepper" role="group" aria-label="Cantidad">
            <motion.button type="button" whileTap={{ scale: 0.85 }} onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="Restar una" disabled={qty <= 1}>
              <Minus size={16} aria-hidden="true" />
            </motion.button>
            <output className="mono" aria-live="polite" aria-label={`Cantidad ${qty}`}>
              {qty}
            </output>
            <motion.button type="button" whileTap={{ scale: 0.85 }} onClick={() => setQty((q) => Math.min(MAX_QTY_PER_LINE, q + 1))} aria-label="Sumar una" disabled={qty >= MAX_QTY_PER_LINE}>
              <Plus size={16} aria-hidden="true" />
            </motion.button>
          </div>
          <motion.button type="button" className="btn btn--ink btn--grow" whileTap={{ scale: 0.97 }} onClick={() => act('add')}>
            <ShoppingBag size={18} aria-hidden="true" /> Agregar a Tu pedido
          </motion.button>
        </div>
        <motion.button type="button" className="btn btn--wa btn--block" whileTap={{ scale: 0.97 }} onClick={() => act('single')}>
          <MessageCircle size={18} aria-hidden="true" /> Pedir solo este por WhatsApp
        </motion.button>
        <div className="pd__msg" aria-live="assertive">
          <AnimatePresence>
            {message && (
              <motion.p
                key={message.text}
                className={`pd__msg-text is-${message.tone}`}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
              >
                {message.text}
              </motion.p>
            )}
          </AnimatePresence>
        </div>
        <p className="fineprint">Precio, disponibilidad exacta del tono y costo de envío se confirman en el chat.</p>
      </div>

      <Lightbox images={views} index={zoomAt} onIndexChange={setZoomAt} onClose={() => setZoomAt(null)} title={`${product.modelCode} ${product.name}`} />
    </div>
  )
}

function SizeOption({
  name,
  label,
  checked,
  disabled,
  onSelect,
}: {
  name: string
  label: string
  checked: boolean
  disabled: boolean
  onSelect: () => void
}) {
  return (
    <label className={`size-opt mono ${checked ? 'is-active' : ''} ${disabled ? 'is-disabled' : ''}`}>
      <input type="radio" name={name} checked={checked} disabled={disabled} onChange={onSelect} className="sr-only" />
      <motion.span whileTap={disabled ? undefined : { scale: 0.9 }}>{label}</motion.span>
      {disabled && <span className="sr-only"> (agotado)</span>}
    </label>
  )
}
