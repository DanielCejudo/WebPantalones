// Geometría vectorial compartida entre el generador de ilustraciones
// (scripts/generate-art.ts) y los componentes React (guía de cortes).
// Lienzo de referencia: 800 × 1000 (proporción 4:5).

export interface PantShape {
  /** Media cintura */
  waist: number
  /** Ancho de una pierna en la entrepierna */
  thigh: number
  /** Ancho de rodilla */
  knee: number
  /** Ancho de bajo (abertura) */
  hem: number
  /** Tiro: distancia de pretina a entrepierna */
  rise: number
}

export const CX = 400
export const WAIST_Y = 110
export const BAND_H = 42
export const KNEE_Y = 600
export const HEM_Y = 930
export const SHORT_HEM_Y = 560

type Pt = [number, number]

/** Convierte una polilínea en curva suave (Catmull-Rom -> Bézier). */
export function smooth(points: Pt[], tension = 0.5): string {
  if (points.length < 2) return ''
  let d = `M${points[0][0].toFixed(1)},${points[0][1].toFixed(1)}`
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] ?? points[i]
    const p1 = points[i]
    const p2 = points[i + 1]
    const p3 = points[i + 2] ?? p2
    const c1: Pt = [p1[0] + ((p2[0] - p0[0]) / 6) * tension * 2, p1[1] + ((p2[1] - p0[1]) / 6) * tension * 2]
    const c2: Pt = [p2[0] - ((p3[0] - p1[0]) / 6) * tension * 2, p2[1] - ((p3[1] - p1[1]) / 6) * tension * 2]
    d += ` C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`
  }
  return d
}

export interface PantGeometry {
  outline: string
  /** Costura exterior izquierda y derecha */
  outseams: [string, string]
  /** Costura interior */
  inseams: [string, string]
  crotchY: number
  hemY: number
  /** Puntos clave para cotas */
  marks: {
    thighL: [number, number]
    kneeL: [number, number]
    hemL: [number, number]
  }
}

function legPoints(s: PantShape, hemY: number, short: boolean) {
  const crotchY = WAIST_Y + BAND_H + s.rise
  const spreadK = s.thigh / 2 + 6
  const spreadH = s.thigh / 2 + (s.hem < s.knee ? 2 : 12)
  const kneeY = short ? hemY : KNEE_Y
  const kneeW = short ? s.hem : s.knee
  const cK = CX - spreadK
  const cH = CX - spreadH
  const outer: Pt[] = [
    [CX - s.waist, WAIST_Y],
    [CX - s.waist - 6, WAIST_Y + BAND_H + s.rise * 0.45],
    [CX - s.thigh - 4, crotchY],
    [cK - kneeW / 2, kneeY],
  ]
  if (!short) outer.push([cH - s.hem / 2, hemY])
  const innerBottom: Pt = short ? [cK + kneeW / 2, kneeY] : [cH + s.hem / 2, hemY]
  const inner: Pt[] = short
    ? [innerBottom, [CX - 6, crotchY + 8]]
    : [innerBottom, [cK + s.knee / 2, kneeY], [CX - 6, crotchY + 8]]
  return { outer, inner, crotchY, kneeY, cK, cH, kneeW }
}

const mirror = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [2 * CX - x, y])

export function pantGeometry(s: PantShape, short = false): PantGeometry {
  const hemY = short ? SHORT_HEM_Y : HEM_Y
  const { outer, inner, crotchY, kneeY, cK, cH, kneeW } = legPoints(s, hemY, short)
  const outerR = mirror(outer)
  const innerR = mirror(inner)

  // Contorno: pierna izq (exterior ↓, bajo →, interior ↑), entrepierna, pierna der.
  const leftOuter = smooth(outer, 0.55)
  const leftInner = smooth(inner, 0.55).replace(/^M/, 'L')
  const rightInner = smooth([...innerR].reverse(), 0.55).replace(/^M[^C]*/, '')
  const rightOuter = smooth([...outerR].reverse(), 0.55).replace(/^M/, 'L')
  const outline = `${leftOuter} ${leftInner} Q${CX},${crotchY - 14} ${(2 * CX - (CX - 6)).toFixed(1)},${(crotchY + 8).toFixed(1)} ${rightInner} ${rightOuter} Z`

  const hemPoint: Pt = short ? [cK - kneeW / 2, kneeY] : [cH - s.hem / 2, hemY]
  return {
    outline,
    outseams: [smooth(outer.slice(1), 0.55), smooth(outerR.slice(1), 0.55)],
    inseams: [smooth([...inner].reverse(), 0.55), smooth([...innerR].reverse(), 0.55)],
    crotchY,
    hemY,
    marks: {
      thighL: [CX - s.thigh - 4, crotchY],
      kneeL: [cK - kneeW / 2, kneeY],
      hemL: hemPoint,
    },
  }
}

export interface TopShape {
  /** Medio ancho del cuerpo */
  body: number
  /** Largo del cuerpo (desde hombro) */
  length: number
  /** Largo de manga */
  sleeve: number
  /** Ancho de manga en puño */
  cuff: number
  /** Camisa (más larga, sin pretina) */
  shirt?: boolean
}

export function topGeometry(s: TopShape) {
  const top = 170
  const shoulder = s.body + 30
  const hemY = top + s.length
  const neckW = 62
  const sleeveEndY = top + 40 + s.sleeve
  const sleeveOuterX = CX - shoulder - 120
  const body = [
    `M${CX - neckW},${top - 10}`,
    `Q${CX},${top + 30} ${CX + neckW},${top - 10}`,
    `L${CX + shoulder},${top + 22}`,
    `L${CX + shoulder + 120},${sleeveEndY}`,
    `L${CX + shoulder + 120 - s.cuff},${sleeveEndY + 12}`,
    `L${CX + s.body + 4},${top + 210}`,
    `L${CX + s.body},${hemY}`,
    `L${CX - s.body},${hemY}`,
    `L${CX - s.body - 4},${top + 210}`,
    `L${sleeveOuterX + s.cuff},${sleeveEndY + 12}`,
    `L${sleeveOuterX},${sleeveEndY}`,
    `L${CX - shoulder},${top + 22}`,
    'Z',
  ].join(' ')
  return { body, top, hemY, shoulder, neckW, sleeveEndY, sleeveOuterX }
}
