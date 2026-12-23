import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useState } from 'react'
import type { KeyboardEvent } from 'react'
import { ChevronLeft, ChevronRight, ZoomIn, ZoomOut } from 'lucide-react'
import { Dialog } from './Dialog.tsx'
import { SmartImage } from './SmartImage.tsx'

export interface LightboxImage {
  src: string
  alt: string
  label: string
}

interface Props {
  images: LightboxImage[]
  /** Índice abierto, o null si está cerrado */
  index: number | null
  onIndexChange: (i: number) => void
  onClose: () => void
  title: string
}

/**
 * Visor ampliado accesible: se monta sobre el detalle (trampa de foco
 * anidada), Escape cierra y devuelve el foco, ←/→ cambian de foto y el zoom
 * 2× permite revisar tonos, parches y la etiqueta de talla.
 */
export function Lightbox({ images, index, onIndexChange, onClose, title }: Props) {
  const open = index !== null && images.length > 0
  const current = open ? images[Math.min(index, images.length - 1)] : null
  return (
    <Dialog
      open={open}
      onClose={onClose}
      className="lightbox"
      title={
        current ? (
          <>
            {title} <span className="mono lightbox__count">· {current.label}</span>
          </>
        ) : (
          ''
        )
      }
    >
      {open && current && (
        <LightboxBody key={current.src} images={images} index={index} current={current} onIndexChange={onIndexChange} />
      )}
    </Dialog>
  )
}

function LightboxBody({
  images,
  index,
  current,
  onIndexChange,
}: {
  images: LightboxImage[]
  index: number
  current: LightboxImage
  onIndexChange: (i: number) => void
}) {
  const [zoomed, setZoomed] = useState(false)
  const reduce = useReducedMotion()
  const n = images.length
  const go = (delta: number) => onIndexChange((index + delta + n) % n)

  function onKeyDown(e: KeyboardEvent) {
    if (n < 2) return
    if (e.key === 'ArrowRight') {
      e.preventDefault()
      go(1)
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault()
      go(-1)
    }
  }

  return (
    <div className="lightbox__body" onKeyDown={onKeyDown}>
      <div className={`lightbox__viewport ${zoomed ? 'is-zoomed' : ''}`} tabIndex={zoomed ? 0 : -1} aria-label={zoomed ? 'Foto ampliada: desplázate para recorrerla' : undefined}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={`${current.src}-${zoomed}`}
            className="lightbox__frame"
            initial={{ opacity: 0, scale: reduce ? 1 : 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduce ? 0.1 : 0.25 }}
          >
            <SmartImage
              src={current.src}
              alt={current.alt}
              eager
              className="lightbox__img"
              onClick={() => setZoomed((z) => !z)}
            />
          </motion.div>
        </AnimatePresence>
      </div>
      <div className="lightbox__bar">
        {n > 1 && (
          <motion.button type="button" className="icon-btn" onClick={() => go(-1)} aria-label="Foto anterior" whileTap={{ scale: 0.9 }}>
            <ChevronLeft size={20} aria-hidden="true" />
          </motion.button>
        )}
        <motion.button
          type="button"
          className="btn btn--line lightbox__zoom"
          onClick={() => setZoomed((z) => !z)}
          aria-pressed={zoomed}
          whileTap={{ scale: 0.95 }}
        >
          {zoomed ? <ZoomOut size={18} aria-hidden="true" /> : <ZoomIn size={18} aria-hidden="true" />}
          {zoomed ? 'Alejar' : 'Acercar 2×'}
        </motion.button>
        {n > 1 && (
          <motion.button type="button" className="icon-btn" onClick={() => go(1)} aria-label="Foto siguiente" whileTap={{ scale: 0.9 }}>
            <ChevronRight size={20} aria-hidden="true" />
          </motion.button>
        )}
      </div>
      <p className="fineprint lightbox__hint">
        {n > 1 ? `${index + 1} de ${n} · usa ← → para cambiar de foto · ` : ''}Esc para cerrar
      </p>
    </div>
  )
}
