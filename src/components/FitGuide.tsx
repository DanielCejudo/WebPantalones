import { AnimatePresence, motion } from 'motion/react'
import { useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { ArrowRight } from 'lucide-react'
import { BAND_H, CX, WAIST_Y, pantGeometry } from '../art/geometry.ts'
import { fitGuide, lengthGuide, pantShapes, scoreLabels } from '../config/fits.ts'
import type { CategoryId, FitId } from '../domain/index.ts'

const fitToCategory: Partial<Record<FitId, CategoryId>> = {
  straight: 'rectos',
  slim: 'slim',
  relaxed: 'holgados',
  loose: 'holgados',
}

function shapeOf(id: FitId) {
  return pantShapes[id === 'top' ? 'straight' : id]
}

/** Silueta vectorial; la forma se transforma (morph) al cambiar de corte. */
export function FitSilhouette({ fit, ghost, small }: { fit: FitId; ghost?: FitId; small?: boolean }) {
  const s = shapeOf(fit)
  const g = pantGeometry(s)
  const ghostG = ghost ? pantGeometry(shapeOf(ghost)) : null
  return (
    <svg viewBox="40 80 720 880" className={`fit-svg ${small ? 'fit-svg--small' : ''}`} aria-hidden="true">
      {!small && (
        <g className="fit-svg__grid">
          {Array.from({ length: 9 }, (_, i) => (
            <line key={i} x1={40} x2={760} y1={120 + i * 100} y2={120 + i * 100} />
          ))}
        </g>
      )}
      {ghostG && ghost !== fit && <path d={ghostG.outline} className="fit-svg__ghost" />}
      <motion.path
        className="fit-svg__shape"
        initial={false}
        animate={{ d: g.outline }}
        transition={{ type: 'spring', stiffness: 140, damping: 20 }}
      />
      <motion.rect
        className="fit-svg__band"
        initial={false}
        animate={{ x: CX - s.waist, width: s.waist * 2 }}
        y={WAIST_Y}
        height={BAND_H}
        transition={{ type: 'spring', stiffness: 140, damping: 20 }}
      />
      {!small && (
        <motion.line
          className="fit-svg__rise"
          x1={CX + 230}
          x2={CX + 230}
          y1={WAIST_Y}
          initial={false}
          animate={{ y2: g.crotchY }}
        />
      )}
    </svg>
  )
}

interface Props {
  onShowFit: (category: CategoryId) => void
}

export function FitGuide({ onShowFit }: Props) {
  const [active, setActive] = useState<FitId>('straight')
  const tabsRef = useRef<Array<HTMLButtonElement | null>>([])
  const entry = fitGuide.find((f) => f.id === active) ?? fitGuide[0]
  const index = fitGuide.indexOf(entry)

  function onKeyDown(e: KeyboardEvent) {
    const n = fitGuide.length
    let next = -1
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = (index + 1) % n
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = (index - 1 + n) % n
    else if (e.key === 'Home') next = 0
    else if (e.key === 'End') next = n - 1
    if (next < 0) return
    e.preventDefault()
    setActive(fitGuide[next].id)
    tabsRef.current[next]?.focus()
  }

  return (
    <section className="section fits" id="cortes" aria-labelledby="fits-title">
      <div className="section__head">
        <p className="eyebrow mono">01 — Guía de cortes</p>
        <h2 id="fits-title" className="display section__title">
          Encuentra tu <em>caída</em>
        </h2>
        <p className="section__lede">
          Compara tiro, muslo y abertura de bajo. La silueta punteada es el 501® de referencia.
        </p>
      </div>

      <div className="fits__tabs" role="tablist" aria-label="Cortes" onKeyDown={onKeyDown}>
        {fitGuide.map((f, i) => {
          const selected = f.id === active
          return (
            <button
              key={f.id}
              ref={(el) => {
                tabsRef.current[i] = el
              }}
              role="tab"
              id={`fit-tab-${f.id}`}
              aria-selected={selected}
              aria-controls="fit-panel"
              tabIndex={selected ? 0 : -1}
              className={`fits__tab ${selected ? 'is-active' : ''}`}
              onClick={() => setActive(f.id)}
            >
              {selected && <motion.span layoutId="fit-indicator" className="fits__indicator" transition={{ type: 'spring', stiffness: 400, damping: 34 }} />}
              <span className="fits__tab-code mono">{f.modelCode}</span>
              <span className="fits__tab-name">{f.name}</span>
              <span className="fits__tab-mini" aria-hidden="true">
                <FitSilhouette fit={f.id} small />
              </span>
            </button>
          )
        })}
      </div>

      <div className="fits__panel" role="tabpanel" id="fit-panel" aria-labelledby={`fit-tab-${active}`} tabIndex={0}>
        <div className="fits__visual">
          <FitSilhouette fit={active} ghost="straight" />
          <span className="fits__visual-code display" aria-hidden="true">
            {entry.modelCode.replace(/[®™]/g, '')}
          </span>
        </div>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={active}
            className="fits__info"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.3 }}
          >
            <h3 className="fits__name">
              <span className="mono">{entry.modelCode}</span> {entry.name}
            </h3>
            <dl className="spec-list">
              <div>
                <dt>Caída</dt>
                <dd>{entry.drape}</dd>
              </div>
              <div>
                <dt>Tiro</dt>
                <dd>{entry.rise}</dd>
              </div>
              <div>
                <dt>Silueta</dt>
                <dd>{entry.silhouette}</dd>
              </div>
              <div>
                <dt>Muslo / Bajo</dt>
                <dd className="mono">
                  {entry.thigh} · {entry.hem}
                </dd>
              </div>
            </dl>
            <ul className="score-list" aria-label="Comparativa">
              {(Object.keys(scoreLabels) as Array<keyof typeof scoreLabels>).map((k) => (
                <li key={k}>
                  <span>{scoreLabels[k]}</span>
                  <span className="score-bar" role="img" aria-label={`${entry.scores[k]} de 5`}>
                    <motion.span
                      className="score-bar__fill"
                      initial={{ width: 0 }}
                      animate={{ width: `${entry.scores[k] * 20}%` }}
                      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                    />
                  </span>
                </li>
              ))}
            </ul>
            <p className="fits__best">
              <strong>Ideal para:</strong> {entry.bestFor}
            </p>
            <p className="tip">
              <span className="tip__label mono">Consejo de talla</span>
              {entry.sizeTip}
            </p>
            <p className="fits__length mono">
              Largo sugerido: {lengthGuide.map((l) => `${l.height} → ${l.length}`).join(' · ')}
            </p>
            {fitToCategory[entry.id] && (
              <motion.button
                type="button"
                className="btn btn--ink"
                whileHover={{ x: 4 }}
                whileTap={{ scale: 0.96 }}
                onClick={() => onShowFit(fitToCategory[entry.id]!)}
              >
                Ver modelos de este corte <ArrowRight size={18} aria-hidden="true" />
              </motion.button>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  )
}
