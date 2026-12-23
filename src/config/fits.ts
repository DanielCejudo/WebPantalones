import type { PantShape } from '../art/geometry.ts'
import type { FitId } from '../domain/types.ts'

/**
 * Proporciones de silueta por corte (lienzo 800×1000). Son ilustrativas para
 * comparar cortes entre sí, no medidas de la prenda.
 */
export const pantShapes: Record<FitId, PantShape> = {
  'recto-botones': { waist: 150, thigh: 160, knee: 132, hem: 128, rise: 238 },
  'recto-cierre': { waist: 152, thigh: 164, knee: 136, hem: 132, rise: 240 },
  'slim-stretch': { waist: 146, thigh: 146, knee: 110, hem: 94, rise: 226 },
  bootcut: { waist: 148, thigh: 150, knee: 116, hem: 142, rise: 230 },
  'skinny-dama': { waist: 138, thigh: 138, knee: 98, hem: 78, rise: 262 },
  'acampanado-dama': { waist: 138, thigh: 142, knee: 108, hem: 168, rise: 256 },
  'skinny-ae': { waist: 144, thigh: 140, knee: 102, hem: 84, rise: 222 },
}

export interface FitGuideEntry {
  id: FitId
  /** Modelos del catálogo con este corte */
  modelCode: string
  name: string
  /** Texto del catálogo (PDF) */
  catalogText: string
  drape: string
  rise: string
  /** Detalle de cierre o tela */
  detail: string
  bestFor: string
  sizeTip: string
  /** Puntuación 1–5 para la comparativa visual */
  scores: { holgura: number; tiro: number; abertura: number }
}

/** Guía de cortes: los cortes reales del catálogo para comparar. */
export const fitGuide: FitGuideEntry[] = [
  {
    id: 'recto-botones',
    modelCode: '501',
    name: 'Recto de botones',
    catalogText: '501 corte recto de botones',
    drape: 'Cae recta desde la cadera hasta el bajo.',
    rise: 'Medio, a la cintura.',
    detail: 'Bragueta de botones.',
    bestFor: 'Uso diario; el jean clásico de referencia.',
    sizeTip: 'Pide tu talla habitual de cintura. Disponible en largo 32 y largo 30.',
    scores: { holgura: 3, tiro: 3, abertura: 3 },
  },
  {
    id: 'recto-cierre',
    modelCode: '514 · 505',
    name: 'Recto de cierre',
    catalogText: '514 y 505 corte recto de cierre',
    drape: 'Pierna recta; el 505 da un poco más de espacio en asiento y muslo.',
    rise: 'Medio, a la cintura.',
    detail: 'Bragueta de cierre.',
    bestFor: 'Quien busca un recto práctico de cierre. El 514 llega hasta la cintura 50.',
    sizeTip: 'Talla habitual. Largo 32, largo 30 y tallas extra 44–50 (514).',
    scores: { holgura: 3, tiro: 3, abertura: 3 },
  },
  {
    id: 'slim-stretch',
    modelCode: '511 · 512',
    name: 'Slim entubado stretch',
    catalogText: '511 corte entubado stretch · 512 corte slim entubado stretch',
    drape: 'Ajustado en muslo y entubado hacia el tobillo; el 512 se cierra más en el bajo.',
    rise: 'Medio.',
    detail: 'Mezclilla con stretch.',
    bestFor: 'Complexión delgada o media; combina con tenis y botines.',
    sizeTip: 'Tiene stretch: si estás entre dos tallas, elige la menor.',
    scores: { holgura: 2, tiro: 2, abertura: 1 },
  },
  {
    id: 'bootcut',
    modelCode: '527',
    name: 'Bootcut',
    catalogText: '527 corte ligeramente acampanado para bota',
    drape: 'Ajustado hasta la rodilla y ligeramente acampanado en el bajo.',
    rise: 'Medio.',
    detail: 'Bragueta de cierre.',
    bestFor: 'Usarse con bota: el bajo cae limpio sobre el calzado.',
    sizeTip: 'Talla habitual de cintura, largo 32.',
    scores: { holgura: 2, tiro: 3, abertura: 4 },
  },
  {
    id: 'skinny-dama',
    modelCode: '721',
    name: 'Skinny tiro alto · Dama',
    catalogText: 'Modelo 721 de dama corte skinny tiro alto (a la cintura)',
    drape: 'Ceñido de la cadera al tobillo.',
    rise: 'Alto, llega a la cintura.',
    detail: 'Mezclilla con stretch.',
    bestFor: 'Silueta estilizada; va con todo tipo de calzado.',
    sizeTip: 'Tallas T3, T5, T7, T9, T15 y T17. Pide tu talla habitual.',
    scores: { holgura: 1, tiro: 5, abertura: 1 },
  },
  {
    id: 'acampanado-dama',
    modelCode: '515',
    name: 'Acampanado · Dama',
    catalogText: 'Modelo 515 corte acampanado de dama',
    drape: 'Ajustado arriba y acampanado en el bajo.',
    rise: 'Medio-alto.',
    detail: 'Bragueta de cierre.',
    bestFor: 'Alargar la pierna; ideal con botín o tacón.',
    sizeTip: 'Tallas T5 a T17. Pide tu talla habitual.',
    scores: { holgura: 2, tiro: 4, abertura: 5 },
  },
  {
    id: 'skinny-ae',
    modelCode: 'AE',
    name: 'Skinny stretch · American Eagle',
    catalogText: 'American Eagle corte skinny stretch',
    drape: 'Ajustado y estrecho hasta el tobillo.',
    rise: 'Medio-bajo.',
    detail: 'Mezclilla con stretch.',
    bestFor: 'Look ajustado moderno de caballero.',
    sizeTip: 'Tallas T.28 a T.40. Tiene stretch: si dudas, elige la menor.',
    scores: { holgura: 1, tiro: 2, abertura: 1 },
  },
]

export const scoreLabels = {
  holgura: 'Holgura',
  tiro: 'Tiro',
  abertura: 'Abertura de bajo',
} as const

/** Guía general de largo (L) para caballero. */
export const lengthGuide = [
  { height: 'Hasta 1.65 m', length: 'L30' },
  { height: '1.66 m o más', length: 'L32' },
]
