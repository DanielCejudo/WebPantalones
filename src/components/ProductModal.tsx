import { AnimatePresence, motion } from 'motion/react'
import { useId, useState } from 'react'
import { Minus, MessageCircle, Plus, ShoppingBag } from 'lucide-react'
import { products } from '../config/catalog.ts'
import { fitGuide, lengthGuide } from '../config/fits.ts'
import {
  MAX_QTY_PER_LINE,
  alphaSizesFor,
  formatMXN,
  lengthsFor,
  resolveCart,
  selectionMessages,
  validateSelection,
  waistsFor,
} from '../domain/index.ts'
import type { Product, ResolvedLine, Size } from '../domain/index.ts'
import { Dialog } from './Dialog.tsx'
import { SmartImage } from './SmartImage.tsx'

interface Props {
  product: Product | null
  onClose: () => void
  onAdd: (sku: string, qty: number) => void
  onOrderSingle: (line: ResolvedLine) => void
}

export function ProductModal({ product, onClose, onAdd, onOrderSingle }: Props) {
  return (
    <Dialog
      open={!!product}
      onClose={onClose}
      title={product ? `${product.modelCode} ${product.name}` : ''}
      hideTitle
      className="product-modal"
    >
      {product && <ProductDetail key={product.id} product={product} onAdd={onAdd} onOrderSingle={onOrderSingle} />}
    </Dialog>
  )
}

const VIEWS = [
  { id: 'front', label: 'Frente' },
  { id: 'detail', label: 'Tejido y etiqueta' },
  { id: 'silhouette', label: 'Silueta' },
] as const

type ViewId = (typeof VIEWS)[number]['id']

function ProductDetail({ product, onAdd, onOrderSingle }: Omit<Props, 'product' | 'onClose'> & { product: Product }) {
  const uid = useId()
  const [washId, setWashId] = useState(product.washes[0].id)
  const [waist, setWaist] = useState<number | null>(null)
  const [length, setLength] = useState<number | null>(null)
  const [alpha, setAlpha] = useState<string | null>(null)
  const [qty, setQty] = useState(1)
  const [view, setView] = useState<ViewId>('front')
  const [message, setMessage] = useState<{ tone: 'error' | 'ok'; text: string } | null>(null)

  const isWL = product.variants[0]?.size.type === 'wl'
  const wash = product.washes.find((w) => w.id === washId) ?? product.washes[0]
  const waists = waistsFor(product, washId)
  const lengths = lengthsFor(product, washId, waist)
  const singleLength = isWL && lengths.length === 1
  const alphas = alphaSizesFor(product, washId)

  const size: Size | null = isWL
    ? waist !== null && (length !== null || singleLength)
      ? { type: 'wl', waist, length: singleLength ? lengths[0].length : (length as number) }
      : null
    : alpha
      ? ({ type: 'alpha', label: alpha } as Size)
      : null

  const check = validateSelection(product, washId, size)
  const washPrice = product.variants.find((v) => v.washId === washId)?.price ?? 0
  const price = check.ok ? check.variant.price : washPrice
  const guide = fitGuide.find((f) => f.id === product.fit)

  const line = check.ok ? (resolveCart([{ sku: check.variant.sku, qty }], products)[0] ?? null) : null

  function changeWash(id: string) {
    setWashId(id)
    setMessage(null)
  }

  function act(kind: 'add' | 'single') {
    if (!check.ok || !line) {
      setMessage({ tone: 'error', text: selectionMessages[check.ok ? 'no-size' : check.reason] })
      return
    }
    if (kind === 'add') {
      onAdd(line.sku, qty)
      setMessage({ tone: 'ok', text: `Agregado a Tu pedido: ${line.sizeLabel} · ${line.washName}` })
    } else {
      onOrderSingle(line)
    }
  }

  return (
    <div className="pd">
      <div className="pd__gallery">
        <div className="pd__stage">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={`${washId}-${view}`}
              className="pd__stage-img"
              initial={{ opacity: 0, scale: 1.03 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
            >
              <SmartImage
                src={wash.images[view]}
                alt={`${product.modelCode} ${product.name}, ${wash.name}: ${VIEWS.find((v) => v.id === view)?.label}`}
                eager
              />
            </motion.div>
          </AnimatePresence>
          {product.isDemo && <span className="demo-badge pd__demo">Demo · imagen ilustrativa</span>}
        </div>
        <div className="pd__thumbs" role="group" aria-label="Vistas del producto">
          {VIEWS.map((v) => (
            <motion.button
              key={v.id}
              type="button"
              className={`pd__thumb ${view === v.id ? 'is-active' : ''}`}
              aria-pressed={view === v.id}
              aria-label={v.label}
              onClick={() => setView(v.id)}
              whileTap={{ scale: 0.94 }}
            >
              <SmartImage src={wash.images[v.id]} alt="" />
              <span className="pd__thumb-label mono">{v.label}</span>
            </motion.button>
          ))}
        </div>
      </div>

      <div className="pd__info">
        <p className="pd__code mono">
          {product.modelCode} · {product.fitLabel}
          {product.isDemo && <span className="demo-badge">Demo</span>}
        </p>
        <h3 className="pd__name display">{product.name}</h3>
        <div className="pd__price-row">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.p
              key={price}
              className="pd__price mono"
              initial={{ y: 14, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -14, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 380, damping: 30 }}
              aria-live="polite"
            >
              {formatMXN(price)}
            </motion.p>
          </AnimatePresence>
          <p className="pd__sku mono" aria-live="polite">
            {check.ok ? `SKU ${check.variant.sku}` : 'Elige talla para ver SKU'}
          </p>
        </div>
        <p className="pd__desc">{product.description}</p>

        <dl className="fabric">
          <div>
            <dt className="mono">Onzaje</dt>
            <dd>{product.fabric.weightOz} oz</dd>
          </div>
          <div>
            <dt className="mono">Composición</dt>
            <dd>{product.fabric.composition}</dd>
          </div>
          {product.fabric.rise && (
            <div>
              <dt className="mono">Tiro</dt>
              <dd>{product.fabric.rise}</dd>
            </div>
          )}
          {product.fabric.notes && (
            <div>
              <dt className="mono">Nota</dt>
              <dd>{product.fabric.notes}</dd>
            </div>
          )}
        </dl>

        <fieldset className="opt">
          <legend className="opt__legend mono">
            Lavado <span>{wash.name}</span>
          </legend>
          <div className="opt__row">
            {product.washes.map((w) => (
              <label key={w.id} className={`wash ${w.id === washId ? 'is-active' : ''}`}>
                <input type="radio" name={`${uid}-wash`} value={w.id} checked={w.id === washId} onChange={() => changeWash(w.id)} className="sr-only" />
                <motion.span className="wash__dot" style={{ background: w.swatch }} whileTap={{ scale: 0.85 }} aria-hidden="true" />
                <span className="sr-only">{w.name}</span>
              </label>
            ))}
          </div>
        </fieldset>

        {isWL ? (
          <>
            <fieldset className="opt">
              <legend className="opt__legend mono">
                Cintura (W) <span>{waist ? `W${waist}` : '—'}</span>
              </legend>
              <div className="opt__row opt__row--sizes">
                {waists.map((w) => (
                  <SizeOption
                    key={w.waist}
                    name={`${uid}-w`}
                    label={`W${w.waist}`}
                    checked={waist === w.waist}
                    disabled={!w.available}
                    onSelect={() => {
                      setWaist(w.waist)
                      setMessage(null)
                    }}
                  />
                ))}
              </div>
            </fieldset>
            {!singleLength && (
              <fieldset className="opt">
                <legend className="opt__legend mono">
                  Largo (L) <span>{length ? `L${length}` : '—'}</span>
                </legend>
                <div className="opt__row opt__row--sizes">
                  {lengths.map((l) => (
                    <SizeOption
                      key={l.length}
                      name={`${uid}-l`}
                      label={`L${l.length}`}
                      checked={length === l.length}
                      disabled={!l.available}
                      onSelect={() => {
                        setLength(l.length)
                        setMessage(null)
                      }}
                    />
                  ))}
                </div>
              </fieldset>
            )}
          </>
        ) : (
          <fieldset className="opt">
            <legend className="opt__legend mono">
              Talla <span>{alpha ?? '—'}</span>
            </legend>
            <div className="opt__row opt__row--sizes">
              {alphas.map((a) => (
                <SizeOption
                  key={a.label}
                  name={`${uid}-a`}
                  label={a.label}
                  checked={alpha === a.label}
                  disabled={!a.available}
                  onSelect={() => {
                    setAlpha(a.label)
                    setMessage(null)
                  }}
                />
              ))}
            </div>
          </fieldset>
        )}
        {size && !check.ok && check.reason === 'unavailable' && (
          <p className="pd__warn" role="status">
            {selectionMessages.unavailable}
          </p>
        )}

        <aside className="tip" aria-label="Recomendación de ajuste">
          <span className="tip__label mono">Recomendación de ajuste</span>
          {product.fitAdvice}
          {guide && <> {guide.sizeTip}</>}
          {isWL && !singleLength && (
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
        <p className="fineprint">La disponibilidad exacta y el costo de envío se confirman en el chat.</p>
      </div>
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
