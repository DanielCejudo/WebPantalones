import { requiresLocation } from './checkout.ts'
import { PRICE_PENDING, TOTAL_PENDING, formatMXN } from './format.ts'
import type { CheckoutData, DeliveryMode, ResolvedLine, SpecialRequest, TimingPreference } from './types.ts'
import { cartTotals } from './cart.ts'

export interface MessageContext {
  storeName: string
  modeLabels: Record<DeliveryMode, string>
  /** id -> nombre del punto de recolección */
  pickupLabels: Record<string, string>
}

const TIMING_LABELS: Record<TimingPreference, string> = {
  asap: 'Lo antes posible',
  'esta-semana': 'Durante esta semana',
  fecha: 'Fecha específica',
}

/**
 * Deja solo dígitos. Un número mexicano de 10 dígitos se completa con 52.
 * Devuelve '' si no parece un número válido (=> no se redirige a nada).
 */
export function normalizePhone(raw: string | undefined | null, defaultCountry = '52'): string {
  const digits = (raw ?? '').replace(/\D/g, '')
  if (digits.length === 10) return `${defaultCountry}${digits}`
  if (digits.length >= 11 && digits.length <= 15) return digits
  return ''
}

/** URL wa.me o null si no hay teléfono configurado. */
export function buildWhatsAppUrl(phone: string | undefined | null, message: string): string | null {
  const n = normalizePhone(phone)
  if (!n) return null
  return `https://wa.me/${n}?text=${encodeURIComponent(message)}`
}

export function formatDateMX(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso)
  return m ? `${m[3]}/${m[2]}/${m[1]}` : iso
}

function lineBlock(line: ResolvedLine, index: number): string {
  const price =
    line.unitPrice === null
      ? `${line.qty} x ${PRICE_PENDING}`
      : `${line.qty} x ${formatMXN(line.unitPrice)} = ${formatMXN(line.unitPrice * line.qty)}`
  return [
    `${index + 1}) ${line.brand} ${line.modelCode} ${line.name} — ${line.fitLabel}`,
    `   SKU: ${line.sku}`,
    `   Talla: ${line.sizeLabel} | Tono: ${line.tone || 'sin preferencia (lo confirmo en el chat)'}`,
    `   Cantidad: ${price}`,
  ].join('\n')
}

/** Renglones de subtotal: si alguna pieza no tiene precio, el total queda por confirmar. */
function totalBlock(lines: ResolvedLine[], label: string): string[] {
  const t = cartTotals(lines)
  const pieces = `${t.pieces} ${t.pieces === 1 ? 'pieza' : 'piezas'}`
  if (t.complete) return [`*${label} (${pieces}): ${formatMXN(t.pricedAmount)}*`]
  const out = [`*${label} (${pieces}): ${TOTAL_PENDING}*`]
  if (t.pricedAmount > 0) {
    out.push(`Piezas con precio: ${formatMXN(t.pricedAmount)} · ${t.pendingPieces} ${t.pendingPieces === 1 ? 'pieza' : 'piezas'} con precio por confirmar.`)
  } else {
    out.push('Precio por confirmar: ¿me comparten el costo de cada pieza?')
  }
  return out
}

function demoNotice(lines: Array<{ isDemo: boolean }>): string[] {
  return lines.some((l) => l.isDemo)
    ? ['[VISTA PREVIA] Catálogo en preparación: precios y existencias por confirmar.', '']
    : []
}

export function describeTiming(checkout: Pick<CheckoutData, 'timing' | 'date'>): string {
  if (checkout.timing === 'fecha' && checkout.date) return `Para el ${formatDateMX(checkout.date)}`
  return TIMING_LABELS[checkout.timing] ?? TIMING_LABELS.asap
}

export function buildOrderMessage(lines: ResolvedLine[], checkout: CheckoutData, ctx: MessageContext): string {
  const out: string[] = []
  out.push(`Hola, ${ctx.storeName}. Quiero hacer este pedido:`, '')
  out.push(...demoNotice(lines))
  out.push('*PRODUCTOS*')
  lines.forEach((l, i) => {
    out.push(lineBlock(l, i))
    if (i < lines.length - 1) out.push('')
  })
  out.push('')
  out.push(...totalBlock(lines, 'Subtotal de productos'))
  out.push('Envío: por confirmar en este chat.')
  out.push('')
  out.push('*ENTREGA*')
  if (checkout.customerName.trim()) out.push(`Nombre: ${checkout.customerName.trim()}`)
  if (checkout.mode) out.push(`Modalidad: ${ctx.modeLabels[checkout.mode]}`)
  if (requiresLocation(checkout.mode)) out.push(`Ciudad / zona / CP: ${checkout.location.trim()}`)
  if (checkout.mode === 'recoleccion') {
    out.push(`Punto de recolección: ${ctx.pickupLabels[checkout.pickupPoint] ?? checkout.pickupPoint}`)
  }
  out.push(`Fecha: ${describeTiming(checkout)}`)
  if (checkout.notes.trim()) out.push(`Observaciones: ${checkout.notes.trim()}`)
  out.push('')
  out.push('¿Me confirman disponibilidad de talla y tono, precio y costo de envío? Gracias.')
  return out.join('\n')
}

/** Mensaje del botón "Pedir solo este por WhatsApp" desde el detalle. */
export function buildSingleItemMessage(line: ResolvedLine, ctx: Pick<MessageContext, 'storeName'>): string {
  return [
    `Hola, ${ctx.storeName}. Me interesa esta prenda:`,
    '',
    ...demoNotice([line]),
    lineBlock(line, 0),
    '',
    ...totalBlock([line], 'Subtotal'),
    '',
    '¿Está disponible en mi talla? Me gustaría saber opciones y costo de envío.',
  ].join('\n')
}

export function buildSpecialRequestMessage(req: SpecialRequest, ctx: Pick<MessageContext, 'storeName'>): string {
  const out = [`Hola, ${ctx.storeName}. Busco un modelo que no encontré en el catálogo:`, '', '*PEDIDO ESPECIAL*']
  if (req.model.trim()) out.push(`Modelo: ${req.model.trim()}`)
  if (req.fit.trim()) out.push(`Corte: ${req.fit.trim()}`)
  if (req.wash.trim()) out.push(`Lavado / color: ${req.wash.trim()}`)
  const size = [req.waist && `W${req.waist}`, req.length && `L${req.length}`].filter(Boolean).join(' ')
  if (size) out.push(`Talla: ${size}`)
  if (req.notes.trim()) out.push(`Detalles: ${req.notes.trim()}`)
  if (req.name.trim()) out.push(`Nombre: ${req.name.trim()}`)
  out.push('', '¿Me ayudan a conseguirlo? Gracias.')
  return out.join('\n')
}
