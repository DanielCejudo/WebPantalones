import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useId, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Info, MessageCircle, Minus, Plus, Trash2 } from 'lucide-react'
import { deliveryModes, localZones, pickupPoints } from '../config/store.ts'
import {
  EMPTY_CHECKOUT,
  MAX_QTY_PER_LINE,
  NOTES_MAX,
  PRICE_PENDING,
  TOTAL_PENDING,
  formatMXN,
  formatPrice,
  loadCheckout,
  requiresLocation,
  saveCheckout,
  todayISO,
  validateCheckout,
} from '../domain/index.ts'
import type { CheckoutData, FieldErrors } from '../domain/index.ts'
import { browserStorage } from '../hooks/useOrder.ts'
import type { OrderApi } from '../hooks/useOrder.ts'
import { Dialog } from './Dialog.tsx'
import { SmartImage } from './SmartImage.tsx'

interface Props {
  open: boolean
  onClose: () => void
  order: OrderApi
  onSubmit: (checkout: CheckoutData) => void
}

export function OrderDrawer({ open, onClose, order, onSubmit }: Props) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      variant="drawer"
      className="order"
      title={
        <>
          Tu pedido <span className="order__count mono">{order.count}</span>
        </>
      }
    >
      <OrderContent order={order} onSubmit={onSubmit} onClose={onClose} />
    </Dialog>
  )
}

function OrderContent({ order, onSubmit, onClose }: Omit<Props, 'open'>) {
  const uid = useId()
  const formRef = useRef<HTMLFormElement>(null)
  const [data, setData] = useState<CheckoutData>(() => loadCheckout(browserStorage(), EMPTY_CHECKOUT))
  const [errors, setErrors] = useState<FieldErrors<CheckoutData>>({})
  const [submitted, setSubmitted] = useState(false)
  const [confirmClear, setConfirmClear] = useState(false)
  const today = todayISO()
  const rules = { today, pickupPoints: pickupPoints.map((p) => p.id) }

  useEffect(() => {
    saveCheckout(browserStorage(), data)
  }, [data])

  function update<K extends keyof CheckoutData>(key: K, value: CheckoutData[K]) {
    const next = { ...data, [key]: value }
    setData(next)
    if (submitted) setErrors(validateCheckout(next, rules).errors)
  }

  function submit(e: FormEvent) {
    e.preventDefault()
    setSubmitted(true)
    const result = validateCheckout(data, rules)
    setErrors(result.errors)
    if (!result.valid) {
      const first = Object.keys(result.errors)[0]
      requestAnimationFrame(() => {
        formRef.current?.querySelector<HTMLElement>(`[data-field="${first}"]`)?.focus()
      })
      return
    }
    onSubmit(data)
  }

  const err = (k: keyof CheckoutData) =>
    errors[k] ? (
      <p className="field__error" id={`${uid}-${k}-err`}>
        {errors[k]}
      </p>
    ) : null
  const describedBy = (k: keyof CheckoutData) => (errors[k] ? `${uid}-${k}-err` : undefined)

  if (order.lines.length === 0) {
    return (
      <div className="order__empty">
        <p className="display order__empty-title">Aún no hay prendas</p>
        <p>Elige un modelo y tu talla en el catálogo y agrégalo aquí.</p>
        <a className="btn btn--ink" href="#catalogo" onClick={onClose}>
          Ir al catálogo
        </a>
      </div>
    )
  }

  return (
    <div className="order__content">
      <ul className="order__lines" aria-label="Prendas en tu pedido">
        <AnimatePresence initial={false}>
          {order.lines.map((l) => (
            <motion.li
              key={l.key}
              className="line"
              layout
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0, transition: { duration: 0.25 } }}
            >
              <div className="line__inner">
                <div className="line__img">
                  <SmartImage src={l.image} alt="" />
                </div>
                <div className="line__info">
                  <p className="line__name">
                    <span className="mono">
                      {l.brand} {l.modelCode}
                    </span>{' '}
                    {l.name}
                  </p>
                  <p className="line__meta">
                    {l.fitLabel} · Talla <strong className="mono">{l.sizeLabel}</strong>
                    {l.tone && (
                      <>
                        {' '}
                        · Tono: <strong>{l.tone}</strong>
                      </>
                    )}
                  </p>
                  <p className="line__sku mono">{l.sku}</p>
                  <div className="line__row">
                    <div className="stepper stepper--sm" role="group" aria-label={`Cantidad de ${l.modelCode} ${l.name} ${l.sizeLabel}${l.tone ? ` ${l.tone}` : ''}`}>
                      <motion.button type="button" whileTap={{ scale: 0.85 }} onClick={() => order.dec(l.key)} aria-label={l.qty === 1 ? 'Quitar prenda' : 'Restar una'}>
                        <Minus size={14} aria-hidden="true" />
                      </motion.button>
                      <output className="mono">{l.qty}</output>
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.85 }}
                        onClick={() => order.inc(l.key)}
                        aria-label="Sumar una"
                        disabled={l.qty >= MAX_QTY_PER_LINE}
                      >
                        <Plus size={14} aria-hidden="true" />
                      </motion.button>
                    </div>
                    <div className="line__prices mono">
                      {l.unitPrice === null ? (
                        <span className="line__total is-pending">{PRICE_PENDING}</span>
                      ) : (
                        <>
                          <span className="line__unit">{formatPrice(l.unitPrice)} c/u</span>
                          <span className="line__total">{formatMXN(l.lineTotal ?? 0)}</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>
                <motion.button
                  type="button"
                  className="icon-btn line__remove"
                  onClick={() => order.remove(l.key)}
                  aria-label={`Eliminar ${l.modelCode} ${l.name} ${l.sizeLabel}${l.tone ? ` ${l.tone}` : ''}`}
                  whileTap={{ scale: 0.85 }}
                >
                  <Trash2 size={16} aria-hidden="true" />
                </motion.button>
              </div>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>

      <div className="order__subtotal">
        <span>Subtotal de productos</span>
        <motion.strong
          key={`${order.totals.pricedAmount}-${order.totals.pendingPieces}`}
          className={`mono ${order.totals.complete ? '' : 'is-pending'}`}
          initial={{ opacity: 0.4 }}
          animate={{ opacity: 1 }}
        >
          {order.totals.complete ? formatMXN(order.totals.pricedAmount) : TOTAL_PENDING}
        </motion.strong>
      </div>
      {!order.totals.complete && (
        <p className="order__pending mono">
          {order.totals.pricedAmount > 0
            ? `${formatMXN(order.totals.pricedAmount)} de piezas con precio · ${order.totals.pendingPieces} con precio por confirmar`
            : 'Los precios de esta colección se confirman en el chat de WhatsApp.'}
        </p>
      )}
      <div className="order__clear">
        {confirmClear ? (
          <>
            <span>¿Vaciar todo el pedido?</span>
            <button type="button" className="link-btn" onClick={() => order.clear()}>
              Sí, vaciar
            </button>
            <button type="button" className="link-btn" onClick={() => setConfirmClear(false)}>
              Cancelar
            </button>
          </>
        ) : (
          <button type="button" className="link-btn" onClick={() => setConfirmClear(true)}>
            Vaciar pedido
          </button>
        )}
      </div>

      <form ref={formRef} className="checkout" onSubmit={submit} noValidate>
        <h3 className="checkout__title mono">Datos de entrega</h3>

        <fieldset className="field" aria-describedby={describedBy('mode')}>
          <legend>
            Modalidad <span className="req">*</span>
          </legend>
          <div className="mode-list">
            {deliveryModes.map((m, i) => (
              <label key={m.id} className={`mode ${data.mode === m.id ? 'is-active' : ''}`}>
                <input
                  type="radio"
                  name={`${uid}-mode`}
                  value={m.id}
                  checked={data.mode === m.id}
                  onChange={() => update('mode', m.id)}
                  data-field={i === 0 ? 'mode' : undefined}
                />
                <span>
                  <strong>{m.label}</strong>
                  <small>{m.description}</small>
                </span>
              </label>
            ))}
          </div>
          {err('mode')}
        </fieldset>

        <AnimatePresence initial={false}>
          {requiresLocation(data.mode) && (
            <motion.div key="loc" className="field" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
              <label htmlFor={`${uid}-loc`}>
                {data.mode === 'local' ? 'Zona de entrega' : 'Ciudad o código postal'} <span className="req">*</span>
              </label>
              <input
                id={`${uid}-loc`}
                data-field="location"
                type="text"
                autoComplete={data.mode === 'domicilio' ? 'postal-code' : 'off'}
                list={data.mode === 'local' ? `${uid}-zones` : undefined}
                placeholder={data.mode === 'local' ? 'Ej. Roma / Condesa' : 'Ej. 06700 o Guadalajara'}
                value={data.location}
                onChange={(e) => update('location', e.target.value)}
                aria-invalid={!!errors.location}
                aria-describedby={describedBy('location')}
                required
              />
              <datalist id={`${uid}-zones`}>
                {localZones.map((z) => (
                  <option key={z} value={z} />
                ))}
              </datalist>
              {err('location')}
            </motion.div>
          )}
          {data.mode === 'recoleccion' && (
            <motion.div key="pick" className="field" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
              <label htmlFor={`${uid}-pick`}>
                Punto de recolección <span className="req">*</span>
              </label>
              <select
                id={`${uid}-pick`}
                data-field="pickupPoint"
                value={data.pickupPoint}
                onChange={(e) => update('pickupPoint', e.target.value)}
                aria-invalid={!!errors.pickupPoint}
                aria-describedby={describedBy('pickupPoint')}
              >
                <option value="">Elige un punto…</option>
                {pickupPoints.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label} — {p.detail}
                  </option>
                ))}
              </select>
              {err('pickupPoint')}
            </motion.div>
          )}
        </AnimatePresence>

        <fieldset className="field">
          <legend>¿Para cuándo?</legend>
          <div className="seg" role="presentation">
            {(
              [
                ['asap', 'Lo antes posible'],
                ['esta-semana', 'Esta semana'],
                ['fecha', 'Fecha específica'],
              ] as const
            ).map(([id, label]) => (
              <label key={id} className={`seg__opt ${data.timing === id ? 'is-active' : ''}`}>
                <input type="radio" name={`${uid}-timing`} checked={data.timing === id} onChange={() => update('timing', id)} className="sr-only" />
                {data.timing === id && <motion.span layoutId={`${uid}-seg`} className="seg__pill" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
                <span className="seg__label">{label}</span>
              </label>
            ))}
          </div>
        </fieldset>
        {data.timing === 'fecha' && (
          <div className="field">
            <label htmlFor={`${uid}-date`}>
              Fecha deseada <span className="req">*</span>
            </label>
            <input
              id={`${uid}-date`}
              data-field="date"
              type="date"
              min={today}
              value={data.date}
              onChange={(e) => update('date', e.target.value)}
              aria-invalid={!!errors.date}
              aria-describedby={describedBy('date')}
            />
            {err('date')}
          </div>
        )}

        <div className="field">
          <label htmlFor={`${uid}-name`}>
            Nombre <span className="opt-tag">opcional</span>
          </label>
          <input
            id={`${uid}-name`}
            data-field="customerName"
            type="text"
            autoComplete="name"
            value={data.customerName}
            onChange={(e) => update('customerName', e.target.value)}
            aria-invalid={!!errors.customerName}
            aria-describedby={describedBy('customerName')}
          />
          {err('customerName')}
        </div>

        <div className="field">
          <label htmlFor={`${uid}-notes`}>
            Observaciones <span className="opt-tag">opcional</span>
          </label>
          <textarea
            id={`${uid}-notes`}
            data-field="notes"
            rows={3}
            maxLength={NOTES_MAX + 50}
            placeholder="Ej. Mido 1.68 m, ¿me recomiendan largo 30 o 32? Duda sobre el ajuste en cintura."
            value={data.notes}
            onChange={(e) => update('notes', e.target.value)}
            aria-invalid={!!errors.notes}
            aria-describedby={`${uid}-notes-count ${describedBy('notes') ?? ''}`.trim()}
          />
          <p className={`field__count mono ${data.notes.length > NOTES_MAX ? 'is-over' : ''}`} id={`${uid}-notes-count`}>
            {data.notes.length}/{NOTES_MAX}
          </p>
          {err('notes')}
        </div>

        <p className="notice" id={`${uid}-notice`}>
          <Info size={16} aria-hidden="true" />
          <span>
            El <strong>precio</strong>, la <strong>disponibilidad de talla y tono</strong> y el <strong>costo de envío</strong> se confirman directamente en el chat
            de WhatsApp. Tu pedido seguirá guardado aquí.
          </span>
        </p>
        <motion.button type="submit" className="btn btn--wa btn--block btn--lg" whileTap={{ scale: 0.97 }} aria-describedby={`${uid}-notice`}>
          <MessageCircle size={20} aria-hidden="true" /> Continuar por WhatsApp
        </motion.button>
      </form>
    </div>
  )
}
