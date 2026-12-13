// Ilustraciones editoriales en SVG (cadenas puras, sin DOM). Las usa
// scripts/generate-art.ts para escribir archivos en public/img/demo.
import { BAND_H, CX, WAIST_Y, pantGeometry, topGeometry } from './geometry.ts'
import type { PantShape, TopShape } from './geometry.ts'

export const PAPER = '#F6F4EF'
export const INK = '#111622'
export const RED = '#C8102E'
export const COPPER = '#A8642A'
const DISPLAY = "Impact, 'Haettenschweiler', 'Arial Narrow Bold', 'Oswald', sans-serif"
const MONO = "'IBM Plex Mono', ui-monospace, 'SFMono-Regular', Menlo, Consolas, monospace"

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.replace('#', ''), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}
export function mix(a: string, b: string, t: number): string {
  const [r1, g1, b1] = hexToRgb(a)
  const [r2, g2, b2] = hexToRgb(b)
  const c = (x: number, y: number) => Math.round(x + (y - x) * t).toString(16).padStart(2, '0')
  return `#${c(r1, r2)}${c(g1, g2)}${c(b1, b2)}`
}
function luminance(hex: string) {
  const [r, g, b] = hexToRgb(hex)
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255
}
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

export interface ArtInfo {
  id: string
  modelCode: string
  name: string
  fitLabel: string
  washName: string
  washCode: string
  swatch: string
  weightOz: number
  composition: string
  skuPrefix: string
}

interface Palette {
  base: string
  light: string
  shade: string
  fade: number
  stitch: string
  isLight: boolean
}

function palette(swatch: string): Palette {
  const lum = luminance(swatch)
  const isLight = lum > 0.7
  const isBlack = Math.abs(hexToRgb(swatch)[0] - hexToRgb(swatch)[2]) < 10 && lum < 0.2
  return {
    base: swatch,
    light: mix(swatch, '#ffffff', isLight ? 0.35 : 0.22),
    shade: mix(swatch, '#000000', isLight ? 0.18 : 0.38),
    fade: isLight ? 0.08 : isBlack ? 0.14 : Math.min(0.5, 0.08 + lum * 0.7),
    stitch: isLight ? '#9a6a3c' : '#C9944E',
    isLight,
  }
}

function defs(p: Palette, uid: string, twillSize = 7): string {
  return `<defs>
  <pattern id="tw-${uid}" width="${twillSize}" height="${twillSize}" patternUnits="userSpaceOnUse" patternTransform="rotate(-32)">
    <rect width="${twillSize}" height="${twillSize}" fill="${p.base}"/>
    <rect width="${(twillSize * 0.42).toFixed(1)}" height="${twillSize}" fill="${p.light}" opacity="0.45"/>
    <rect x="${(twillSize * 0.75).toFixed(1)}" width="${(twillSize * 0.12).toFixed(1)}" height="${twillSize}" fill="${p.shade}" opacity="0.35"/>
  </pattern>
  <filter id="grain-${uid}" x="0" y="0" width="100%" height="100%">
    <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="7" result="n"/>
    <feColorMatrix in="n" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.55 0"/>
  </filter>
  <filter id="soft-${uid}"><feGaussianBlur stdDeviation="18"/></filter>
  <filter id="shadow-${uid}" x="-20%" y="-10%" width="140%" height="130%">
    <feDropShadow dx="0" dy="18" stdDeviation="16" flood-color="${INK}" flood-opacity="0.18"/>
  </filter>
  <linearGradient id="side-${uid}" x1="0" x2="1">
    <stop offset="0" stop-color="#000" stop-opacity="0.28"/>
    <stop offset="0.18" stop-color="#000" stop-opacity="0"/>
    <stop offset="0.82" stop-color="#000" stop-opacity="0"/>
    <stop offset="1" stop-color="#000" stop-opacity="0.28"/>
  </linearGradient>
  <pattern id="grid-${uid}" width="40" height="40" patternUnits="userSpaceOnUse">
    <path d="M40 0H0V40" fill="none" stroke="${INK}" stroke-opacity="0.06" stroke-width="1"/>
  </pattern>
</defs>`
}

function frame(info: ArtInfo, label: string): string {
  return `<rect width="800" height="1000" fill="${PAPER}"/>
<rect x="24" y="24" width="752" height="952" fill="none" stroke="${INK}" stroke-opacity="0.14"/>
<text x="44" y="62" font-family="${MONO}" font-size="15" letter-spacing="2" fill="${INK}" opacity="0.7">${esc(info.skuPrefix)}-${esc(info.washCode)}</text>
<text x="756" y="62" text-anchor="end" font-family="${MONO}" font-size="15" letter-spacing="2" fill="${RED}">DEMO · ${esc(label)}</text>
<text x="44" y="958" font-family="${MONO}" font-size="15" letter-spacing="1.5" fill="${INK}" opacity="0.75">${esc(info.modelCode)} ${esc(info.name.toUpperCase())} — ${esc(info.washName.toUpperCase())}</text>
<text x="756" y="958" text-anchor="end" font-family="${MONO}" font-size="15" fill="${COPPER}">${info.weightOz} OZ</text>`
}

function bigCode(info: ArtInfo): string {
  const code = info.modelCode.replace(/[®™’']/g, '').split(' ')[0]
  return `<text x="400" y="640" text-anchor="middle" font-family="${DISPLAY}" font-size="${code.length > 4 ? 210 : 360}" fill="${INK}" opacity="0.05" letter-spacing="-6">${esc(code)}</text>`
}

// ---------------------------------------------------------------------------
// Pantalón / short
// ---------------------------------------------------------------------------

function pantBody(shape: PantShape, p: Palette, uid: string, short: boolean): string {
  const g = pantGeometry(shape, short)
  const w = shape.waist
  const bandTop = WAIST_Y
  const bandBot = WAIST_Y + BAND_H
  const pocketY = bandBot + 104
  const flyEnd = g.crotchY - 34
  const stitch = `fill="none" stroke="${p.stitch}" stroke-width="2" stroke-dasharray="6 5" stroke-linecap="round"`
  const fades =
    p.fade > 0.05
      ? `<ellipse cx="${CX - shape.thigh / 2 - 6}" cy="${g.crotchY + 70}" rx="${shape.thigh / 2.6}" ry="140" fill="#fff" opacity="${p.fade}" filter="url(#soft-${uid})"/>
      <ellipse cx="${CX + shape.thigh / 2 + 6}" cy="${g.crotchY + 70}" rx="${shape.thigh / 2.6}" ry="140" fill="#fff" opacity="${p.fade}" filter="url(#soft-${uid})"/>
      ${short ? '' : `<ellipse cx="${CX - shape.thigh / 2 - 6}" cy="600" rx="${shape.knee / 3}" ry="60" fill="#fff" opacity="${p.fade * 0.8}" filter="url(#soft-${uid})"/>
      <ellipse cx="${CX + shape.thigh / 2 + 6}" cy="600" rx="${shape.knee / 3}" ry="60" fill="#fff" opacity="${p.fade * 0.8}" filter="url(#soft-${uid})"/>`}
      ${[0, 1, 2, 3].map((i) => `<path d="M${CX - 30 - i * 12},${g.crotchY - 8 + i * 16} q-${50 + i * 8},${10 + i * 4} -${90 + i * 10},${-6 + i * 4}" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none" opacity="${p.fade * 0.9}"/>`).join('')}
      ${[0, 1, 2, 3].map((i) => `<path d="M${CX + 30 + i * 12},${g.crotchY - 8 + i * 16} q${50 + i * 8},${10 + i * 4} ${90 + i * 10},${-6 + i * 4}" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none" opacity="${p.fade * 0.9}"/>`).join('')}`
      : ''
  const loops = [-w + 18, -w * 0.45, w * 0.45, w - 18]
    .map((dx) => `<rect x="${CX + dx - 7}" y="${bandTop - 6}" width="14" height="${BAND_H + 12}" rx="3" fill="url(#tw-${uid})" stroke="${p.shade}" stroke-width="1.5"/>`)
    .join('')
  const hemStitch = short
    ? ''
    : `<path d="M${g.marks.hemL[0] + 4},${g.hemY - 16} L${CX - (CX - g.marks.hemL[0]) + (shape.hem - 6)},${g.hemY - 16}" ${stitch}/>
       <path d="M${2 * CX - g.marks.hemL[0] - 4},${g.hemY - 16} L${CX + (CX - g.marks.hemL[0]) - (shape.hem - 6)},${g.hemY - 16}" ${stitch}/>`
  const fringe = short
    ? Array.from({ length: 34 }, (_, i) => {
        const left = i < 17
        const k = left ? i : i - 17
        const x0 = left ? g.marks.hemL[0] + 6 + k * (shape.hem / 17) : 2 * CX - g.marks.hemL[0] - 6 - k * (shape.hem / 17)
        return `<line x1="${x0.toFixed(1)}" y1="${g.hemY - 2}" x2="${(x0 + (k % 3) - 1).toFixed(1)}" y2="${g.hemY + 8 + (k % 4) * 3}" stroke="${p.light}" stroke-width="2"/>`
      }).join('')
    : ''

  return `<g filter="url(#shadow-${uid})">
  <path d="${g.outline}" fill="url(#tw-${uid})"/>
  <g clip-path="url(#clip-${uid})">
    ${fades}
    <rect width="800" height="1000" fill="url(#side-${uid})" opacity="0.6"/>
    <rect width="800" height="1000" filter="url(#grain-${uid})" opacity="${p.isLight ? 0.18 : 0.12}"/>
  </g>
  <path d="${g.outline}" fill="none" stroke="${p.shade}" stroke-width="2"/>
  <rect x="${CX - w}" y="${bandTop}" width="${w * 2}" height="${BAND_H}" fill="url(#tw-${uid})" stroke="${p.shade}" stroke-width="2"/>
  <line x1="${CX - w + 4}" y1="${bandTop + 7}" x2="${CX + w - 4}" y2="${bandTop + 7}" ${stitch}/>
  <line x1="${CX - w + 4}" y1="${bandBot - 7}" x2="${CX + w - 4}" y2="${bandBot - 7}" ${stitch}/>
  ${loops}
  <path d="M${CX - w + 62},${bandBot} C${CX - w + 70},${pocketY - 20} ${CX - w + 30},${pocketY} ${CX - w - 4},${pocketY + 6}" fill="none" stroke="${p.shade}" stroke-width="2"/>
  <path d="M${CX - w + 74},${bandBot} C${CX - w + 82},${pocketY - 12} ${CX - w + 36},${pocketY + 10} ${CX - w - 2},${pocketY + 18}" ${stitch}/>
  <path d="M${CX + w - 62},${bandBot} C${CX + w - 70},${pocketY - 20} ${CX + w - 30},${pocketY} ${CX + w + 4},${pocketY + 6}" fill="none" stroke="${p.shade}" stroke-width="2"/>
  <path d="M${CX + w - 74},${bandBot} C${CX + w - 82},${pocketY - 12} ${CX + w - 36},${pocketY + 10} ${CX + w + 2},${pocketY + 18}" ${stitch}/>
  <path d="M${CX + w - 92},${bandBot + 2} h-46 v52 h46" fill="none" stroke="${p.stitch}" stroke-width="2" stroke-dasharray="6 5"/>
  <path d="M${CX + 4},${bandBot} V${flyEnd - 24} Q${CX + 4},${flyEnd} ${CX + 48},${flyEnd - 6} V${bandBot}" fill="none" stroke="${p.shade}" stroke-width="2" opacity="0.4"/>
  <path d="M${CX + 6},${bandBot + 4} V${flyEnd - 26} Q${CX + 8},${flyEnd + 4} ${CX + 40},${flyEnd - 14} V${bandBot + 4}" ${stitch}/>
  <line x1="${CX + 2}" y1="${bandBot}" x2="${CX + 2}" y2="${flyEnd + 8}" stroke="${p.shade}" stroke-width="2"/>
  <circle cx="${CX + 20}" cy="${bandTop + BAND_H / 2}" r="13" fill="${COPPER}" stroke="#6e3e14" stroke-width="2"/>
  <circle cx="${CX + 20}" cy="${bandTop + BAND_H / 2}" r="6" fill="none" stroke="#e7b37a" stroke-width="1.5"/>
  ${[CX - w + 2, CX + w - 2].map((x) => `<circle cx="${x}" cy="${pocketY + 8}" r="6" fill="${COPPER}" stroke="#6e3e14" stroke-width="1.5"/>`).join('')}
  <circle cx="${CX + w - 92}" cy="${bandBot + 6}" r="5" fill="${COPPER}"/><circle cx="${CX + w - 138}" cy="${bandBot + 6}" r="5" fill="${COPPER}"/>
  <path d="${g.outseams[0]}" ${stitch} opacity="0.75"/>
  <path d="${g.outseams[1]}" ${stitch} opacity="0.75"/>
  ${hemStitch}
  ${fringe}
</g>`
}

// ---------------------------------------------------------------------------
// Chamarra / camisa
// ---------------------------------------------------------------------------

function topBody(shape: TopShape, p: Palette, uid: string, sherpa: boolean): string {
  const g = topGeometry(shape)
  const stitch = `fill="none" stroke="${p.stitch}" stroke-width="2" stroke-dasharray="6 5" stroke-linecap="round"`
  const pocketTop = g.top + 120
  const pw = 96
  const pocket = (side: -1 | 1) => {
    const x0 = CX + side * 40
    const x1 = CX + side * (40 + pw)
    const [a, b] = side === -1 ? [x1, x0] : [x0, x1]
    const flap = `M${a},${pocketTop} H${b} V${pocketTop + 34} L${(a + b) / 2},${pocketTop + 54} L${a},${pocketTop + 34} Z`
    const body = shape.shirt
      ? `M${a},${pocketTop + 34} V${pocketTop + 120} L${(a + b) / 2},${pocketTop + 136} L${b},${pocketTop + 120} V${pocketTop + 34}`
      : `M${a},${pocketTop + 34} V${pocketTop + 130} H${b} V${pocketTop + 34}`
    return `<path d="${body}" fill="none" stroke="${p.shade}" stroke-width="2"/>
    <path d="${body}" ${stitch} transform="translate(0,-4)"/>
    <path d="${flap}" fill="url(#tw-${uid})" stroke="${p.shade}" stroke-width="2"/>
    <circle cx="${(a + b) / 2}" cy="${pocketTop + 38}" r="${shape.shirt ? 7 : 9}" fill="${shape.shirt ? '#efe8dc' : COPPER}" stroke="${shape.shirt ? '#b9ad99' : '#6e3e14'}" stroke-width="1.5"/>
    ${shape.shirt ? '' : `<path d="M${(a + b) / 2},${pocketTop + 130} L${(a + b) / 2 + side * 6},${g.hemY - 50}" ${stitch}/>`}`
  }
  const buttons = Array.from({ length: shape.shirt ? 6 : 5 }, (_, i) => {
    const y = g.top + 30 + i * ((g.hemY - g.top - 80) / (shape.shirt ? 5 : 4))
    return shape.shirt
      ? `<circle cx="${CX}" cy="${y}" r="8" fill="#efe8dc" stroke="#b9ad99" stroke-width="1.5"/>`
      : `<circle cx="${CX}" cy="${y}" r="11" fill="${COPPER}" stroke="#6e3e14" stroke-width="2"/><circle cx="${CX}" cy="${y}" r="5" fill="none" stroke="#e7b37a" stroke-width="1.5"/>`
  }).join('')
  const band = shape.shirt
    ? ''
    : `<rect x="${CX - shape.body}" y="${g.hemY - 56}" width="${shape.body * 2}" height="56" fill="url(#tw-${uid})" stroke="${p.shade}" stroke-width="2"/>
       <line x1="${CX - shape.body + 6}" y1="${g.hemY - 48}" x2="${CX + shape.body - 6}" y2="${g.hemY - 48}" ${stitch}/>
       <rect x="${CX + shape.body - 60}" y="${g.hemY - 50}" width="22" height="14" fill="${RED}"/>`
  const yoke = shape.shirt
    ? `<path d="M${CX - g.shoulder + 6},${g.top + 70} Q${CX - 90},${g.top + 60} ${CX - 60},${g.top + 100} L${CX},${g.top + 72} L${CX + 60},${g.top + 100} Q${CX + 90},${g.top + 60} ${CX + g.shoulder - 6},${g.top + 70}" ${stitch}/>`
    : ''
  const collarFill = sherpa ? '#EFE6D4' : `url(#tw-${uid})`
  const collar = `<path d="M${CX - g.neckW - 8},${g.top - 14} L${CX - g.neckW - 50},${g.top + 50} L${CX - 6},${g.top + 40} Z" fill="${collarFill}" stroke="${p.shade}" stroke-width="2"/>
  <path d="M${CX + g.neckW + 8},${g.top - 14} L${CX + g.neckW + 50},${g.top + 50} L${CX + 6},${g.top + 40} Z" fill="${collarFill}" stroke="${p.shade}" stroke-width="2"/>`
  const sherpaTex = sherpa
    ? Array.from({ length: 40 }, (_, i) => {
        const side = i % 2 ? 1 : -1
        const x = CX + side * (g.neckW + 6 + (i * 7) % 36)
        const y = g.top + (i * 13) % 50
        return `<circle cx="${x}" cy="${y}" r="4" fill="#fffaf0" opacity="0.8"/>`
      }).join('')
    : ''
  return `<g filter="url(#shadow-${uid})">
  <path d="${g.body}" fill="url(#tw-${uid})"/>
  <g clip-path="url(#clip-${uid})">
    ${p.fade > 0.05 ? `<ellipse cx="${CX}" cy="${g.top + 260}" rx="160" ry="180" fill="#fff" opacity="${p.fade * 0.7}" filter="url(#soft-${uid})"/>` : ''}
    <rect width="800" height="1000" fill="url(#side-${uid})" opacity="0.5"/>
    <rect width="800" height="1000" filter="url(#grain-${uid})" opacity="${p.isLight ? 0.18 : 0.12}"/>
  </g>
  <path d="${g.body}" fill="none" stroke="${p.shade}" stroke-width="2" stroke-linejoin="round"/>
  <line x1="${CX - g.shoulder}" y1="${g.top + 22}" x2="${CX - shape.body - 4}" y2="${g.top + 210}" stroke="${p.shade}" stroke-width="2"/>
  <line x1="${CX + g.shoulder}" y1="${g.top + 22}" x2="${CX + shape.body + 4}" y2="${g.top + 210}" stroke="${p.shade}" stroke-width="2"/>
  <line x1="${CX}" y1="${g.top + 20}" x2="${CX}" y2="${g.hemY}" stroke="${p.shade}" stroke-width="2"/>
  <line x1="${CX + 18}" y1="${g.top + 30}" x2="${CX + 18}" y2="${g.hemY - 4}" ${stitch}/>
  ${yoke}
  ${pocket(-1)}${pocket(1)}
  ${band}
  ${buttons}
  ${collar}
  ${sherpaTex}
</g>`
}

// ---------------------------------------------------------------------------
// Vistas
// ---------------------------------------------------------------------------

type PantGarment = { kind: 'pant' | 'short'; shape: PantShape }
type TopGarment = { kind: 'jacket' | 'shirt'; shape: TopShape; sherpa?: boolean }
export type Garment = PantGarment | TopGarment

const isPant = (g: Garment): g is PantGarment => g.kind === 'pant' || g.kind === 'short'

function clipFor(g: Garment, uid: string): string {
  const d = isPant(g) ? pantGeometry(g.shape, g.kind === 'short').outline : topGeometry(g.shape).body
  return `<clipPath id="clip-${uid}"><path d="${d}"/></clipPath>`
}

export function frontSvg(info: ArtInfo, garment: Garment): string {
  const p = palette(info.swatch)
  const uid = `${info.id}-${info.washCode}-f`.replace(/[^a-z0-9-]/gi, '')
  const body =
    isPant(garment)
      ? pantBody(garment.shape, p, uid, garment.kind === 'short')
      : topBody(garment.shape, p, uid, !!garment.sherpa)
  const offsetY = garment.kind === 'short' ? 150 : 0
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1000" width="800" height="1000" role="img" aria-label="${esc(info.modelCode + ' ' + info.name + ', ' + info.washName + ', vista frontal')}">
${defs(p, uid)}
${clipFor(garment, uid)}
${frame(info, 'FRENTE')}
${bigCode(info)}
<g transform="translate(0,${offsetY})">${body}</g>
</svg>`
}

export function detailSvg(info: ArtInfo): string {
  const p = palette(info.swatch)
  const uid = `${info.id}-${info.washCode}-d`.replace(/[^a-z0-9-]/gi, '')
  const stitch = `fill="none" stroke="${p.stitch}" stroke-width="5" stroke-dasharray="16 11" stroke-linecap="round"`
  const ink = p.isLight ? INK : '#F6F4EF'
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1000" width="800" height="1000" role="img" aria-label="${esc('Detalle de tejido y etiqueta, ' + info.washName)}">
${defs(p, uid, 22)}
<rect width="800" height="1000" fill="url(#tw-${uid})"/>
<rect width="800" height="1000" filter="url(#grain-${uid})" opacity="${p.isLight ? 0.2 : 0.14}"/>
<ellipse cx="560" cy="300" rx="300" ry="240" fill="#fff" opacity="${p.fade * 0.6}" filter="url(#soft-${uid})"/>
<path d="M0,170 H800" stroke="${p.shade}" stroke-width="4"/>
<path d="M0,150 H800" ${stitch}/>
<path d="M0,190 H800" ${stitch}/>
<path d="M120,320 V900 L360,970 L600,900 V320" fill="none" stroke="${p.shade}" stroke-width="5" opacity="0.8"/>
<path d="M142,320 V882 L360,946 L578,882 V320" ${stitch}/>
<path d="M120,330 V1000" stroke="${p.shade}" stroke-width="2" opacity="0.3"/>
<rect x="592" y="372" width="28" height="70" fill="${RED}"/>
<text x="606" y="410" text-anchor="middle" font-family="${MONO}" font-size="12" font-weight="700" fill="#fff" transform="rotate(90 606 407)">DEMO</text>
${[[120, 330], [600, 330]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="17" fill="${COPPER}" stroke="#6e3e14" stroke-width="3"/><circle cx="${x}" cy="${y}" r="8" fill="none" stroke="#efbf86" stroke-width="2"/>`).join('')}
<g transform="translate(184 404) rotate(-2)">
  <rect width="356" height="226" rx="6" fill="#B98A5A"/>
  <rect width="356" height="226" rx="6" filter="url(#grain-${uid})" opacity="0.35"/>
  <rect x="12" y="12" width="332" height="202" rx="3" fill="none" stroke="#7a4f25" stroke-width="2" stroke-dasharray="5 5"/>
  <text x="178" y="64" text-anchor="middle" font-family="${DISPLAY}" font-size="44" fill="#3a2410" letter-spacing="2">${esc(info.modelCode)}</text>
  <text x="178" y="98" text-anchor="middle" font-family="${MONO}" font-size="15" fill="#3a2410" letter-spacing="3">MUESTRA · DEMO</text>
  <line x1="40" y1="116" x2="316" y2="116" stroke="#7a4f25" stroke-width="1.5"/>
  <text x="44" y="146" font-family="${MONO}" font-size="16" fill="#3a2410">W ____  L ____</text>
  <text x="312" y="146" text-anchor="end" font-family="${MONO}" font-size="16" fill="#3a2410">${info.weightOz} OZ</text>
  <text x="44" y="178" font-family="${MONO}" font-size="13" fill="#3a2410">${esc(info.composition.toUpperCase())}</text>
  <text x="44" y="200" font-family="${MONO}" font-size="12" fill="#5b3a1a">${esc(info.skuPrefix)}-${esc(info.washCode)}</text>
</g>
<g transform="translate(560 740)">
  <circle r="120" fill="${PAPER}" opacity="0.94"/>
  <circle r="104" fill="url(#tw-${uid})" transform="scale(1.6)" opacity="0.95"/>
  <circle r="120" fill="none" stroke="${INK}" stroke-width="2"/>
  <text y="-132" text-anchor="middle" font-family="${MONO}" font-size="14" fill="${ink}" letter-spacing="2">SARGA 3×1 · ×6</text>
</g>
<rect x="24" y="24" width="752" height="952" fill="none" stroke="${ink}" stroke-opacity="0.25"/>
<text x="44" y="62" font-family="${MONO}" font-size="15" letter-spacing="2" fill="${ink}" opacity="0.85">DETALLE · TEJIDO Y ETIQUETA</text>
<text x="44" y="958" font-family="${MONO}" font-size="15" letter-spacing="1.5" fill="${ink}" opacity="0.85">${info.weightOz} OZ — ${esc(info.washName.toUpperCase())}</text>
</svg>`
}

function dim(x1: number, y1: number, x2: number, y2: number, label: string, anchor: 'start' | 'middle' | 'end' = 'middle', dy = -12, dx = 0) {
  const mx = (x1 + x2) / 2
  const my = (y1 + y2) / 2
  return `<g stroke="${RED}" stroke-width="1.5" fill="${RED}">
  <line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>
  <circle cx="${x1}" cy="${y1}" r="3.5"/><circle cx="${x2}" cy="${y2}" r="3.5"/>
  </g><text x="${mx + dx}" y="${my + dy}" text-anchor="${anchor}" font-family="${MONO}" font-size="15" fill="${INK}" letter-spacing="1">${esc(label)}</text>`
}

const toCm = (px: number) => Math.round(px * 0.255)

export function silhouetteSvg(info: ArtInfo, garment: Garment): string {
  const uid = `${info.id}-${info.washCode}-s`.replace(/[^a-z0-9-]/gi, '')
  const p = palette(info.swatch)
  let shapeSvg = ''
  let dims = ''
  if (isPant(garment)) {
    const short = garment.kind === 'short'
    const s = garment.shape
    const g = pantGeometry(s, short)
    shapeSvg = `<path d="${g.outline}" fill="${p.base}" fill-opacity="0.12" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
    <rect x="${CX - s.waist}" y="${WAIST_Y}" width="${s.waist * 2}" height="${BAND_H}" fill="none" stroke="${INK}" stroke-width="3"/>
    <path d="${g.inseams[0]}" fill="none" stroke="${INK}" stroke-width="1" stroke-dasharray="4 6"/>
    <path d="${g.inseams[1]}" fill="none" stroke="${INK}" stroke-width="1" stroke-dasharray="4 6"/>`
    const rx = CX + s.waist + 70
    dims =
      dim(CX - s.waist, WAIST_Y - 30, CX + s.waist, WAIST_Y - 30, `CINTURA ${toCm(s.waist * 2) - 4} CM`) +
      dim(rx, WAIST_Y, rx, g.crotchY, `TIRO ${toCm(g.crotchY - WAIST_Y) - 25}`, 'start', 5, 12) +
      dim(g.marks.thighL[0], g.crotchY + 18, CX - 6, g.crotchY + 18, `MUSLO ${toCm(s.thigh)}`, 'middle', 30) +
      (short ? '' : dim(g.marks.kneeL[0], 600, g.marks.kneeL[0] + s.knee, 600, `RODILLA ${toCm(s.knee)}`, 'middle', -14)) +
      dim(g.marks.hemL[0], g.hemY + 24, g.marks.hemL[0] + s.hem, g.hemY + 24, `BAJO ${toCm(s.hem * 1.25)}`, 'middle', 26)
    if (short) shapeSvg = `<g transform="translate(0,150)">${shapeSvg}${dims}</g>`
  } else {
    const t = topGeometry(garment.shape)
    shapeSvg = `<path d="${t.body}" fill="${p.base}" fill-opacity="0.12" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
    <line x1="${CX}" y1="${t.top + 20}" x2="${CX}" y2="${t.hemY}" stroke="${INK}" stroke-width="1" stroke-dasharray="4 6"/>`
    dims =
      dim(CX - garment.shape.body, t.top + 230, CX + garment.shape.body, t.top + 230, `PECHO ${toCm(garment.shape.body * 2) + 10} CM`) +
      dim(CX + garment.shape.body + 40, t.top - 10, CX + garment.shape.body + 40, t.hemY, `LARGO ${toCm(garment.shape.length) + 28}`, 'start', 5, 12)
  }
  const isShort = garment.kind === 'short'
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1000" width="800" height="1000" role="img" aria-label="${esc('Silueta técnica del corte ' + info.fitLabel)}">
${defs(p, uid)}
<rect width="800" height="1000" fill="${PAPER}"/>
<rect width="800" height="1000" fill="url(#grid-${uid})"/>
<rect x="24" y="24" width="752" height="952" fill="none" stroke="${INK}" stroke-opacity="0.14"/>
<text x="44" y="62" font-family="${MONO}" font-size="15" letter-spacing="2" fill="${INK}" opacity="0.7">FICHA TÉCNICA · SILUETA</text>
<text x="756" y="62" text-anchor="end" font-family="${MONO}" font-size="15" letter-spacing="2" fill="${RED}">DEMO</text>
${shapeSvg}
${isShort ? '' : dims}
<text x="44" y="948" font-family="${DISPLAY}" font-size="40" fill="${INK}" letter-spacing="1">${esc(info.fitLabel.toUpperCase())}</text>
<text x="756" y="948" text-anchor="end" font-family="${MONO}" font-size="15" fill="${COPPER}">MEDIDAS APROX. · CM</text>
</svg>`
}
