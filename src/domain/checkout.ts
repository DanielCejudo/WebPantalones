import type {
  CheckoutData,
  DeliveryMode,
  FieldErrors,
  SpecialRequest,
  TimingPreference,
  ValidationResult,
} from './types.ts'

export const EMPTY_CHECKOUT: CheckoutData = {
  customerName: '',
  timing: 'asap',
  date: '',
  mode: '',
  location: '',
  pickupPoint: '',
  notes: '',
}

export const NOTES_MAX = 400

const MODES: DeliveryMode[] = ['domicilio', 'local', 'recoleccion']
const TIMINGS: TimingPreference[] = ['asap', 'esta-semana', 'fecha']

export function requiresLocation(mode: CheckoutData['mode']): boolean {
  return mode === 'domicilio' || mode === 'local'
}

/** Fecha local en formato yyyy-mm-dd (para comparar con <input type="date">). */
export function todayISO(now = new Date()): string {
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export interface CheckoutRules {
  /** Fecha de hoy yyyy-mm-dd; se inyecta para que la validación sea determinista. */
  today: string
  /** IDs de puntos de recolección válidos */
  pickupPoints: string[]
}

export function validateCheckout(data: CheckoutData, rules: CheckoutRules): ValidationResult<CheckoutData> {
  const errors: FieldErrors<CheckoutData> = {}

  if (data.customerName.trim().length > 60) errors.customerName = 'Máximo 60 caracteres.'

  if (!TIMINGS.includes(data.timing)) {
    errors.timing = 'Elige cuándo lo necesitas.'
  } else if (data.timing === 'fecha') {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(data.date)) errors.date = 'Indica la fecha deseada.'
    else if (data.date < rules.today) errors.date = 'La fecha no puede ser anterior a hoy.'
  }

  if (!data.mode || !MODES.includes(data.mode)) {
    errors.mode = 'Elige una modalidad de entrega.'
  } else if (requiresLocation(data.mode)) {
    const loc = data.location.trim()
    if (loc.length === 0) errors.location = 'Indica tu ciudad, zona o código postal.'
    else if (/^\d+$/.test(loc) && loc.length !== 5) errors.location = 'El código postal debe tener 5 dígitos.'
    else if (loc.length < 3) errors.location = 'Escribe al menos 3 caracteres.'
    else if (loc.length > 80) errors.location = 'Máximo 80 caracteres.'
  } else if (data.mode === 'recoleccion') {
    if (!rules.pickupPoints.includes(data.pickupPoint)) errors.pickupPoint = 'Elige un punto de recolección.'
  }

  if (data.notes.length > NOTES_MAX) errors.notes = `Máximo ${NOTES_MAX} caracteres.`

  return { valid: Object.keys(errors).length === 0, errors }
}

export const EMPTY_SPECIAL: SpecialRequest = {
  name: '',
  model: '',
  fit: '',
  wash: '',
  waist: '',
  length: '',
  notes: '',
}

export function validateSpecialRequest(req: SpecialRequest): ValidationResult<SpecialRequest> {
  const errors: FieldErrors<SpecialRequest> = {}
  if (!req.model.trim() && !req.fit.trim()) errors.model = 'Indica el modelo o al menos el corte que buscas.'
  if (req.waist) {
    const w = Number(req.waist)
    if (!Number.isInteger(w) || w < 24 || w > 52) errors.waist = 'Cintura entre W24 y W52.'
  }
  if (req.length) {
    const l = Number(req.length)
    if (!Number.isInteger(l) || l < 26 || l > 38) errors.length = 'Largo entre L26 y L38.'
  }
  if (req.notes.length > NOTES_MAX) errors.notes = `Máximo ${NOTES_MAX} caracteres.`
  if (req.name.trim().length > 60) errors.name = 'Máximo 60 caracteres.'
  return { valid: Object.keys(errors).length === 0, errors }
}
