// Siluetas de corte en SVG (cadenas puras, sin DOM). Las usa
// scripts/generate-art.ts para escribir public/img/cortes/<corte>.svg.
// Son ilustraciones comparativas: no representan medidas reales.
import { BAND_H, CX, WAIST_Y, pantGeometry } from './geometry.ts'
import type { PantShape } from './geometry.ts'

export const PAPER = '#F6F4EF'
export const INK = '#111622'
export const RED = '#C8102E'
export const COPPER = '#A8642A'
const DISPLAY = "Impact, 'Haettenschweiler', 'Arial Narrow Bold', 'Oswald', sans-serif"
const MONO = "'IBM Plex Mono', ui-monospace, 'SFMono-Regular', Menlo, Consolas, monospace"

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

export interface CutInfo {
  /** Modelos con este corte: "514 · 505" */
  modelCode: string
  /** Nombre del corte: "Recto de cierre" */
  name: string
}

/** Silueta técnica 4:5 de un corte, con la del 501 punteada como referencia. */
export function cutSilhouetteSvg(info: CutInfo, shape: PantShape, reference?: PantShape): string {
  const g = pantGeometry(shape)
  const ref = reference ? pantGeometry(reference) : null
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1000" width="800" height="1000" role="img" aria-label="${esc(`Silueta ilustrativa del corte ${info.name}`)}">
<defs><pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" fill="none" stroke="${INK}" stroke-opacity="0.06"/></pattern></defs>
<rect width="800" height="1000" fill="${PAPER}"/>
<rect width="800" height="1000" fill="url(#grid)"/>
<rect x="24" y="24" width="752" height="952" fill="none" stroke="${INK}" stroke-opacity="0.14"/>
<text x="44" y="62" font-family="${MONO}" font-size="15" letter-spacing="2" fill="${INK}" opacity="0.7">SILUETA DEL CORTE · ILUSTRATIVA</text>
<text x="756" y="62" text-anchor="end" font-family="${MONO}" font-size="15" letter-spacing="2" fill="${RED}">${esc(info.modelCode)}</text>
${ref ? `<path d="${ref.outline}" fill="none" stroke="${INK}" stroke-opacity="0.3" stroke-width="2" stroke-dasharray="6 8"/>` : ''}
<path d="${g.outline}" fill="#26375C" fill-opacity="0.14" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
<rect x="${CX - shape.waist}" y="${WAIST_Y}" width="${shape.waist * 2}" height="${BAND_H}" fill="none" stroke="${INK}" stroke-width="3"/>
<path d="${g.inseams[0]}" fill="none" stroke="${COPPER}" stroke-width="1.5" stroke-dasharray="4 6"/>
<path d="${g.inseams[1]}" fill="none" stroke="${COPPER}" stroke-width="1.5" stroke-dasharray="4 6"/>
<text x="44" y="948" font-family="${DISPLAY}" font-size="40" fill="${INK}" letter-spacing="1">${esc(info.name.toUpperCase())}</text>
${ref ? `<text x="756" y="948" text-anchor="end" font-family="${MONO}" font-size="14" fill="${INK}" opacity="0.6">PUNTEADO: 501 DE REFERENCIA</text>` : ''}
</svg>`
}
