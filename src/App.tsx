import { AnimatePresence, MotionConfig, motion } from 'motion/react'
import { useCallback, useEffect, useState } from 'react'
import { products } from './config/catalog.ts'
import { modeLabels, pickupLabels, store } from './config/store.ts'
import {
  buildOrderMessage,
  buildSingleItemMessage,
  buildSpecialRequestMessage,
  buildWhatsAppUrl,
  findProduct,
} from './domain/index.ts'
import type { CatalogFilters, CheckoutData, FitId, ResolvedLine, SpecialRequest } from './domain/index.ts'
import { useOrder } from './hooks/useOrder.ts'
import { Catalog } from './components/Catalog.tsx'
import { Featured } from './components/Featured.tsx'
import { FitGuide } from './components/FitGuide.tsx'
import { Header } from './components/Header.tsx'
import { Hero } from './components/Hero.tsx'
import { Footer, InfoSection } from './components/InfoSection.tsx'
import { MessagePreview } from './components/MessagePreview.tsx'
import { OrderDrawer } from './components/OrderDrawer.tsx'
import { ProductModal } from './components/ProductModal.tsx'
import { SpecialOrder } from './components/SpecialOrder.tsx'
import './styles/app.css'

const messageContext = { storeName: store.name, modeLabels, pickupLabels }

export default function App() {
  const order = useOrder()
  const [productId, setProductId] = useState<string | null>(null)
  const [orderOpen, setOrderOpen] = useState(false)
  const [preview, setPreview] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [filters, setFilters] = useState<CatalogFilters>({ category: 'todos', size: null, fit: null })

  const product = productId ? (findProduct(products, productId) ?? null) : null

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 3800)
    return () => clearTimeout(t)
  }, [toast])

  /** Abre WhatsApp o, si no hay número configurado, la vista previa del mensaje. */
  const sendMessage = useCallback((message: string) => {
    const url = buildWhatsAppUrl(store.whatsapp, message)
    if (!url) {
      setPreview(message)
      return
    }
    window.open(url, '_blank', 'noopener,noreferrer')
    setToast('Abrimos WhatsApp en otra pestaña. Tu pedido sigue guardado aquí.')
  }, [])

  const handleCheckout = (checkout: CheckoutData) => {
    sendMessage(buildOrderMessage(order.lines, checkout, messageContext))
  }

  const handleSingle = (line: ResolvedLine) => sendMessage(buildSingleItemMessage(line, messageContext))
  const handleSpecial = (req: SpecialRequest) => sendMessage(buildSpecialRequestMessage(req, messageContext))

  const handleAdd = (sku: string, qty: number, tone: string) => {
    order.add(sku, qty, tone)
    setToast('Prenda agregada a Tu pedido.')
  }

  const showFit = (fit: FitId) => {
    setFilters({ category: 'todos', size: null, fit })
    document.getElementById('catalogo')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <MotionConfig reducedMotion="user">
      <Header count={order.count} onOpenOrder={() => setOrderOpen(true)} />
      <main>
        <Hero onOpenProduct={setProductId} />
        <FitGuide onShowFit={showFit} />
        <Featured onOpen={setProductId} />
        <Catalog filters={filters} onChange={setFilters} onOpen={setProductId} />
        <SpecialOrder onSubmit={handleSpecial} />
        <InfoSection />
      </main>
      <Footer />

      <ProductModal product={product} onClose={() => setProductId(null)} onAdd={handleAdd} onOrderSingle={handleSingle} />
      <OrderDrawer open={orderOpen} onClose={() => setOrderOpen(false)} order={order} onSubmit={handleCheckout} />
      <MessagePreview message={preview} onClose={() => setPreview(null)} />

      <div className="toast-region" role="status" aria-live="polite">
        <AnimatePresence>
          {toast && (
            <motion.div
              key={toast}
              className="toast"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
            >
              {toast}
              {toast.startsWith('Prenda') && !orderOpen && (
                <button type="button" className="link-btn" onClick={() => setOrderOpen(true)}>
                  Ver pedido
                </button>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  )
}
