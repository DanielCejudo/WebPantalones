import type { DeliveryMode } from '../domain/types.ts'

/**
 * Datos de la tienda. Reemplaza estos valores por los del negocio real.
 *
 * WHATSAPP: déjalo vacío ('') mientras sea una demo. Con el campo vacío,
 * "Continuar por WhatsApp" muestra una vista previa del mensaje para copiarlo
 * en lugar de abrir un número inventado. Formato aceptado: 10 dígitos
 * mexicanos (se antepone 52) o número internacional completo, ej. '5215512345678'.
 */
export const store = {
  name: 'Taller Índigo',
  tagline: 'Boutique de denim · Especialistas en Levi’s®',
  whatsapp: '',
  city: 'Ciudad de México',
  address: 'Calle de muestra 501, Col. Centro (dirección demo)',
  email: 'hola@tienda-demo.mx',
  instagram: '@tallerindigo.demo',
  isDemo: true,
  hours: [
    { days: 'Lunes a viernes', time: '11:00 – 20:00' },
    { days: 'Sábado', time: '11:00 – 19:00' },
    { days: 'Domingo', time: '12:00 – 17:00' },
  ],
  legal:
    'Levi’s®, 501® y los códigos de modelo son marcas de Levi Strauss & Co. American Eagle® es marca de American Eagle Outfitters, Inc. Sitio de catálogo independiente en preparación: precios y existencias por confirmar.',
} as const

export interface DeliveryModeInfo {
  id: DeliveryMode
  label: string
  description: string
}

export const deliveryModes: DeliveryModeInfo[] = [
  {
    id: 'domicilio',
    label: 'Envío a domicilio',
    description: 'Paquetería a todo México. 2 a 5 días hábiles.',
  },
  {
    id: 'local',
    label: 'Entrega local',
    description: 'Repartidor propio en zonas de la ciudad. Mismo día o siguiente.',
  },
  {
    id: 'recoleccion',
    label: 'Recolección en punto',
    description: 'Recoge sin costo en tienda o punto aliado.',
  },
]

export const pickupPoints = [
  { id: 'tienda-centro', label: 'Tienda Centro (demo)', detail: 'Lun–Dom en horario de tienda' },
  { id: 'punto-roma', label: 'Punto aliado Roma (demo)', detail: 'Lun–Sáb 12:00–19:00' },
]

export const localZones = [
  'Centro',
  'Roma / Condesa',
  'Del Valle / Narvarte',
  'Coyoacán',
  'Polanco / Anzures',
]

export const shippingInfo = {
  national: {
    title: 'Envíos nacionales',
    body: 'Enviamos a toda la República con guía rastreable. Costo según CP y peso; se cotiza en el chat antes de pagar.',
    points: ['2 a 5 días hábiles', 'Guía rastreable', 'Empaque protegido'],
  },
  local: {
    title: 'Entregas locales',
    body: 'Entregamos el mismo día si confirmas antes de las 14:00 en las zonas de cobertura.',
    points: localZones,
  },
  exchanges: {
    title: 'Cambios de talla',
    body: 'Tienes 15 días para cambiar talla o largo si la prenda conserva etiquetas y no tiene uso ni ajustes de bastilla. El primer cambio en entrega local es sin costo.',
    points: ['15 días naturales', 'Con etiquetas', 'Sin bastilla ni ajustes'],
  },
}

export const modeLabels: Record<DeliveryMode, string> = Object.fromEntries(
  deliveryModes.map((m) => [m.id, m.label]),
) as Record<DeliveryMode, string>

export const pickupLabels: Record<string, string> = Object.fromEntries(pickupPoints.map((p) => [p.id, p.label]))
