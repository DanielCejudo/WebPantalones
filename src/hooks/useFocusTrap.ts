import { useEffect, useRef } from 'react'
import type { RefObject } from 'react'

const FOCUSABLE = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',')

/** Pila de trampas activas: solo la superior responde al teclado (modales anidados). */
const stack: symbol[] = []
let scrollLocks = 0

function focusables(root: HTMLElement): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
    (el) => !el.hasAttribute('inert') && el.getClientRects().length > 0,
  )
}

interface Options {
  onEscape: () => void
  initialFocus?: RefObject<HTMLElement | null>
}

/**
 * Trampa de foco: Tab/Shift+Tab ciclan dentro del contenedor, Escape cierra y
 * al desmontar el foco vuelve al elemento que abrió el panel. También bloquea
 * el scroll del documento mientras está activo.
 */
export function useFocusTrap(ref: RefObject<HTMLElement | null>, { onEscape, initialFocus }: Options) {
  const onEscapeRef = useRef(onEscape)
  const initialFocusRef = useRef(initialFocus)
  useEffect(() => {
    onEscapeRef.current = onEscape
  }, [onEscape])

  useEffect(() => {
    const id = Symbol('trap')
    stack.push(id)
    const returnTo = document.activeElement as HTMLElement | null

    scrollLocks++
    const html = document.documentElement
    if (scrollLocks === 1) {
      const scrollbar = window.innerWidth - html.clientWidth
      html.style.setProperty('--scrollbar-comp', `${scrollbar}px`)
      html.classList.add('is-locked')
    }

    const raf = requestAnimationFrame(() => {
      const root = ref.current
      if (!root) return
      const target = initialFocusRef.current?.current ?? focusables(root)[0] ?? root
      target.focus({ preventScroll: true })
    })

    function onKey(e: KeyboardEvent) {
      if (stack[stack.length - 1] !== id) return
      const root = ref.current
      if (!root) return
      if (e.key === 'Escape') {
        e.preventDefault()
        onEscapeRef.current()
        return
      }
      if (e.key !== 'Tab') return
      const items = focusables(root)
      if (items.length === 0) {
        e.preventDefault()
        root.focus()
        return
      }
      const first = items[0]
      const last = items[items.length - 1]
      const active = document.activeElement as HTMLElement | null
      const inside = active && root.contains(active)
      if (e.shiftKey && (active === first || !inside)) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && (active === last || !inside)) {
        e.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKey)

    return () => {
      cancelAnimationFrame(raf)
      document.removeEventListener('keydown', onKey)
      const i = stack.indexOf(id)
      if (i >= 0) stack.splice(i, 1)
      scrollLocks = Math.max(0, scrollLocks - 1)
      if (scrollLocks === 0) html.classList.remove('is-locked')
      if (returnTo && document.contains(returnTo)) returnTo.focus({ preventScroll: true })
    }
  }, [ref])
}
