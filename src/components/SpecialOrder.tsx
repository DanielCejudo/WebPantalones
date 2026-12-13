import { motion } from 'motion/react'
import { useId, useState } from 'react'
import type { FormEvent } from 'react'
import { Search } from 'lucide-react'
import { products } from '../config/catalog.ts'
import { fitGuide } from '../config/fits.ts'
import { EMPTY_SPECIAL, validateSpecialRequest } from '../domain/index.ts'
import type { FieldErrors, SpecialRequest } from '../domain/index.ts'

interface Props {
  onSubmit: (req: SpecialRequest) => void
}

const modelOptions = [...new Set(products.map((p) => `${p.modelCode} ${p.name}`))]
const washOptions = [...new Set(products.flatMap((p) => p.washes.map((w) => w.name)))]
const fitOptions = [...fitGuide.map((f) => `${f.name} (${f.modelCode})`), 'Slim taper', 'Bootcut', 'Skinny', 'Otro']

export function SpecialOrder({ onSubmit }: Props) {
  const uid = useId()
  const [req, setReq] = useState<SpecialRequest>(EMPTY_SPECIAL)
  const [errors, setErrors] = useState<FieldErrors<SpecialRequest>>({})

  const set = <K extends keyof SpecialRequest>(k: K, v: SpecialRequest[K]) => setReq((r) => ({ ...r, [k]: v }))
  const err = (k: keyof SpecialRequest) =>
    errors[k] ? (
      <p className="field__error" id={`${uid}-${k}-err`}>
        {errors[k]}
      </p>
    ) : null
  const aria = (k: keyof SpecialRequest) => ({
    'aria-invalid': !!errors[k],
    'aria-describedby': errors[k] ? `${uid}-${k}-err` : undefined,
  })

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const r = validateSpecialRequest(req)
    setErrors(r.errors)
    if (!r.valid) {
      const first = Object.keys(r.errors)[0]
      e.currentTarget.querySelector<HTMLElement>(`[name="${first}"]`)?.focus()
      return
    }
    onSubmit(req)
  }

  return (
    <section className="section special" id="especial" aria-labelledby="special-title">
      <div className="special__intro">
        <p className="eyebrow mono">04 — Pedido especial</p>
        <h2 id="special-title" className="display section__title">
          ¿No está tu <em>talla</em>?
        </h2>
        <p className="section__lede">
          Buscamos cortes, lavados y medidas fuera de existencia: W27 a W44, largos L28 a L36 y ediciones de archivo. Te
          respondemos por WhatsApp con opciones y tiempos.
        </p>
        <ul className="special__steps mono">
          <li>
            <span>01</span> Cuéntanos qué buscas
          </li>
          <li>
            <span>02</span> Te cotizamos en el chat
          </li>
          <li>
            <span>03</span> Apartamos y enviamos
          </li>
        </ul>
      </div>
      <form className="special__form" onSubmit={submit} noValidate>
        <div className="field">
          <label htmlFor={`${uid}-model`}>Modelo</label>
          <input id={`${uid}-model`} name="model" list={`${uid}-models`} placeholder="Ej. 501® Original, 550™…" value={req.model} onChange={(e) => set('model', e.target.value)} {...aria('model')} />
          <datalist id={`${uid}-models`}>
            {modelOptions.map((m) => (
              <option key={m} value={m} />
            ))}
          </datalist>
          {err('model')}
        </div>
        <div className="field">
          <label htmlFor={`${uid}-fit`}>Corte</label>
          <select id={`${uid}-fit`} name="fit" value={req.fit} onChange={(e) => set('fit', e.target.value)}>
            <option value="">Sin preferencia</option>
            {fitOptions.map((f) => (
              <option key={f}>{f}</option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor={`${uid}-wash`}>Lavado o color</label>
          <input id={`${uid}-wash`} name="wash" list={`${uid}-washes`} placeholder="Ej. Rinse, negro, claro…" value={req.wash} onChange={(e) => set('wash', e.target.value)} />
          <datalist id={`${uid}-washes`}>
            {washOptions.map((w) => (
              <option key={w} value={w} />
            ))}
          </datalist>
        </div>
        <div className="field-row">
          <div className="field">
            <label htmlFor={`${uid}-w`}>Cintura (W)</label>
            <input id={`${uid}-w`} name="waist" inputMode="numeric" placeholder="32" value={req.waist} onChange={(e) => set('waist', e.target.value.replace(/\D/g, '').slice(0, 2))} {...aria('waist')} />
            {err('waist')}
          </div>
          <div className="field">
            <label htmlFor={`${uid}-l`}>Largo (L)</label>
            <input id={`${uid}-l`} name="length" inputMode="numeric" placeholder="32" value={req.length} onChange={(e) => set('length', e.target.value.replace(/\D/g, '').slice(0, 2))} {...aria('length')} />
            {err('length')}
          </div>
        </div>
        <div className="field">
          <label htmlFor={`${uid}-name`}>
            Nombre <span className="opt-tag">opcional</span>
          </label>
          <input id={`${uid}-name`} name="name" autoComplete="name" value={req.name} onChange={(e) => set('name', e.target.value)} {...aria('name')} />
          {err('name')}
        </div>
        <div className="field">
          <label htmlFor={`${uid}-notes`}>
            Detalles <span className="opt-tag">opcional</span>
          </label>
          <textarea id={`${uid}-notes`} name="notes" rows={3} placeholder="Ej. lo necesito para una boda en 3 semanas." value={req.notes} onChange={(e) => set('notes', e.target.value)} {...aria('notes')} />
          {err('notes')}
        </div>
        <p className="fineprint">Indica al menos el modelo o el corte. Disponibilidad y precio se confirman en el chat.</p>
        <motion.button type="submit" className="btn btn--red btn--block" whileTap={{ scale: 0.97 }}>
          <Search size={18} aria-hidden="true" /> Solicitar búsqueda por WhatsApp
        </motion.button>
      </form>
    </section>
  )
}
