import { motion } from 'motion/react'
import { useRef, useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { Dialog } from './Dialog.tsx'

interface Props {
  message: string | null
  onClose: () => void
}

async function copyText(text: string, fallbackEl: HTMLTextAreaElement | null): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    if (!fallbackEl) return false
    fallbackEl.select()
    try {
      return document.execCommand('copy')
    } catch {
      return false
    }
  }
}

/** Vista previa del mensaje cuando no hay número de WhatsApp configurado. */
export function MessagePreview({ message, onClose }: Props) {
  return (
    <Dialog open={message !== null} onClose={onClose} title="Tu mensaje está listo" className="preview">
      {message !== null && <PreviewBody message={message} />}
    </Dialog>
  )
}

function PreviewBody({ message }: { message: string }) {
  const ref = useRef<HTMLTextAreaElement>(null)
  const [state, setState] = useState<'idle' | 'ok' | 'fail'>('idle')
  return (
    <div className="preview__body">
      <p className="notice notice--warn">
        Esta demo aún no tiene un número de WhatsApp configurado, así que no abrimos ningún chat. Copia el mensaje y envíalo
        a la tienda. <span className="mono">(Configúralo en src/config/store.ts → whatsapp)</span>
      </p>
      <label htmlFor="preview-text" className="sr-only">
        Mensaje del pedido
      </label>
      <textarea id="preview-text" ref={ref} className="preview__text mono" readOnly value={message} rows={14} />
      <motion.button
        type="button"
        className="btn btn--ink btn--block"
        whileTap={{ scale: 0.97 }}
        onClick={async () => setState((await copyText(message, ref.current)) ? 'ok' : 'fail')}
      >
        {state === 'ok' ? <Check size={18} aria-hidden="true" /> : <Copy size={18} aria-hidden="true" />}
        {state === 'ok' ? 'Mensaje copiado' : 'Copiar mensaje'}
      </motion.button>
      <p className="fineprint" role="status">
        {state === 'fail' ? 'No se pudo copiar automáticamente: selecciona el texto y cópialo manualmente.' : 'Tu pedido sigue guardado en este dispositivo.'}
      </p>
    </div>
  )
}
