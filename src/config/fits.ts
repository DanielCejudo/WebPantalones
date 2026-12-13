import type { PantShape, TopShape } from '../art/geometry.ts'
import type { FitId } from '../domain/types.ts'

/** Proporciones de silueta por corte (lienzo 800×1000). */
export const pantShapes: Record<Exclude<FitId, 'top'>, PantShape> = {
  straight: { waist: 150, thigh: 160, knee: 132, hem: 128, rise: 238 },
  regular: { waist: 152, thigh: 164, knee: 136, hem: 132, rise: 244 },
  slim: { waist: 146, thigh: 146, knee: 112, hem: 102, rise: 222 },
  'slim-taper': { waist: 146, thigh: 150, knee: 110, hem: 88, rise: 230 },
  relaxed: { waist: 156, thigh: 176, knee: 150, hem: 142, rise: 258 },
  loose: { waist: 158, thigh: 186, knee: 166, hem: 160, rise: 262 },
  baggy: { waist: 160, thigh: 194, knee: 178, hem: 174, rise: 272 },
}

export const topShapes: Record<string, TopShape> = {
  trucker: { body: 170, length: 470, sleeve: 520, cuff: 80 },
  sherpa: { body: 186, length: 490, sleeve: 520, cuff: 90 },
  western: { body: 160, length: 600, sleeve: 540, cuff: 70, shirt: true },
}

export interface FitGuideEntry {
  id: FitId
  modelCode: string
  name: string
  /** Caída de la pierna */
  drape: string
  rise: string
  silhouette: string
  thigh: string
  hem: string
  bestFor: string
  sizeTip: string
  /** Puntuación 1–5 para la comparativa visual */
  scores: { holgura: number; tiro: number; abertura: number }
}

/** Guía de cortes: los cuatro de referencia para comparar. */
export const fitGuide: FitGuideEntry[] = [
  {
    id: 'straight',
    modelCode: '501®',
    name: 'Recto clásico',
    drape: 'Cae recta desde la cadera hasta el bajo.',
    rise: 'Medio, asentado en la cintura natural.',
    silhouette: 'Atemporal, ni ajustada ni amplia.',
    thigh: 'Regular',
    hem: '≈ 41 cm',
    bestFor: 'Uso diario y quien busca el jean de referencia.',
    sizeTip: 'Pide tu talla habitual. En algodón rígido (sin elastano) cede media talla con el uso.',
    scores: { holgura: 3, tiro: 3, abertura: 3 },
  },
  {
    id: 'slim',
    modelCode: '511™',
    name: 'Slim',
    drape: 'Ajustada en muslo, se estrecha suave hacia el tobillo.',
    rise: 'Medio-bajo, queda debajo de la cintura.',
    silhouette: 'Limpia y moderna, cercana al cuerpo.',
    thigh: 'Ajustado',
    hem: '≈ 35 cm',
    bestFor: 'Complexión delgada o media; combina con tenis y botines.',
    sizeTip: 'Tiene elastano: si estás entre dos tallas, elige la menor.',
    scores: { holgura: 1, tiro: 2, abertura: 1 },
  },
  {
    id: 'relaxed',
    modelCode: '550™',
    name: 'Relaxed',
    drape: 'Holgura en asiento y muslo, pierna ligeramente cónica.',
    rise: 'Medio-alto, más espacio de movimiento.',
    silhouette: 'Cómoda y noventera sin ser extrema.',
    thigh: 'Amplio',
    hem: '≈ 44 cm',
    bestFor: 'Muslos y asiento amplios; jornadas largas.',
    sizeTip: 'Talla habitual. Si te gusta más ajustado en cintura, baja una talla.',
    scores: { holgura: 4, tiro: 4, abertura: 4 },
  },
  {
    id: 'loose',
    modelCode: '568™',
    name: 'Holgado · Stay Loose',
    drape: 'Pierna amplia y recta con mucho volumen.',
    rise: 'Alto, sobre la cintura natural.',
    silhouette: 'Baggy contemporáneo, con quiebre en el bajo.',
    thigh: 'Muy amplio',
    hem: '≈ 50 cm',
    bestFor: 'Estilo streetwear y siluetas oversize.',
    sizeTip: 'Talla habitual con cinturón, o una talla menos para que no caiga. Elige largo +2 si buscas quiebre.',
    scores: { holgura: 5, tiro: 5, abertura: 5 },
  },
]

export const scoreLabels = {
  holgura: 'Holgura',
  tiro: 'Tiro',
  abertura: 'Abertura de bajo',
} as const

/** Guía general de largo (L) para la recomendación de ajuste. */
export const lengthGuide = [
  { height: 'Hasta 1.65 m', length: 'L30' },
  { height: '1.66 – 1.78 m', length: 'L32' },
  { height: '1.79 m o más', length: 'L34' },
]
