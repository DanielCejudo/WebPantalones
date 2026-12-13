import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useId, useRef } from 'react'
import type { ReactNode, RefObject } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { useFocusTrap } from '../hooks/useFocusTrap.ts'

interface DialogProps {
  open: boolean
  onClose: () => void
  title: ReactNode
  /** Texto accesible si el título visual es decorativo */
  variant?: 'modal' | 'drawer' | 'sheet'
  className?: string
  children: ReactNode
  headerExtra?: ReactNode
  initialFocus?: RefObject<HTMLElement | null>
  hideTitle?: boolean
}

export function Dialog(props: DialogProps) {
  return createPortal(<AnimatePresence>{props.open && <DialogPanel {...props} />}</AnimatePresence>, document.body)
}

const ease = [0.22, 1, 0.36, 1] as const

function DialogPanel({ onClose, title, variant = 'modal', className = '', children, headerExtra, initialFocus, hideTitle }: DialogProps) {
  const ref = useRef<HTMLDivElement>(null)
  const titleId = useId()
  const reduce = useReducedMotion()
  useFocusTrap(ref, { onEscape: onClose, initialFocus })

  const panelMotion =
    variant === 'drawer'
      ? { initial: { x: reduce ? 0 : '100%', opacity: reduce ? 0 : 1 }, animate: { x: 0, opacity: 1 }, exit: { x: reduce ? 0 : '100%', opacity: reduce ? 0 : 1 } }
      : { initial: { y: reduce ? 0 : 40, opacity: 0, scale: reduce ? 1 : 0.98 }, animate: { y: 0, opacity: 1, scale: 1 }, exit: { y: reduce ? 0 : 24, opacity: 0, scale: reduce ? 1 : 0.98 } }

  return (
    <div className={`dialog-root dialog-root--${variant}`}>
      <motion.div
        className="dialog-backdrop"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.25 }}
        onClick={onClose}
        aria-hidden="true"
      />
      <motion.div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={`dialog dialog--${variant} ${className}`}
        {...panelMotion}
        transition={{ duration: reduce ? 0.15 : 0.45, ease }}
      >
        <header className="dialog__header">
          <h2 id={titleId} className={hideTitle ? 'sr-only' : 'dialog__title'}>
            {title}
          </h2>
          {headerExtra}
          <motion.button
            type="button"
            className="icon-btn dialog__close"
            onClick={onClose}
            aria-label="Cerrar"
            whileTap={{ scale: 0.9 }}
          >
            <X size={20} aria-hidden="true" />
          </motion.button>
        </header>
        <div className="dialog__body">{children}</div>
      </motion.div>
    </div>
  )
}
