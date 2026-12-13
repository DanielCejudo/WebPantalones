// Genera las ilustraciones demo (SVG 4:5) en public/img/demo a partir del catálogo.
// Uso: npm run art   (Node 24+, ejecuta TypeScript de forma nativa)
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { products } from '../src/config/catalog.ts'
import { pantShapes, topShapes } from '../src/config/fits.ts'
import { detailSvg, frontSvg, silhouetteSvg } from '../src/art/svg.ts'
import type { Garment } from '../src/art/svg.ts'
import type { Product } from '../src/domain/types.ts'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const publicDir = join(root, 'public')

function garmentFor(p: Product): Garment {
  if (p.kind === 'jacket') return { kind: 'jacket', shape: p.id.includes('sherpa') ? topShapes.sherpa : topShapes.trucker, sherpa: p.id.includes('sherpa') }
  if (p.kind === 'shirt') return { kind: 'shirt', shape: topShapes.western }
  const fit = p.fit === 'top' ? 'straight' : p.fit
  return { kind: p.kind, shape: pantShapes[fit] }
}

let count = 0
for (const p of products) {
  const garment = garmentFor(p)
  const skuPrefix = p.variants[0]?.sku.split('-').slice(0, -2).join('-') ?? p.id
  for (const w of p.washes) {
    const info = {
      id: p.id,
      modelCode: p.modelCode,
      name: p.name,
      fitLabel: p.fitLabel,
      washName: w.name,
      washCode: w.code,
      swatch: w.swatch,
      weightOz: p.fabric.weightOz,
      composition: p.fabric.composition,
      skuPrefix,
    }
    const files: Array<[string, string]> = [
      [w.images.front, frontSvg(info, garment)],
      [w.images.detail, detailSvg(info)],
      [w.images.silhouette, silhouetteSvg(info, garment)],
    ]
    for (const [url, svg] of files) {
      // Solo se generan las rutas demo; las fotos reales no se tocan.
      if (!url.startsWith('/img/demo/')) continue
      const out = join(publicDir, url)
      mkdirSync(dirname(out), { recursive: true })
      writeFileSync(out, svg, 'utf8')
      count++
    }
  }
}
console.log(`✓ ${count} ilustraciones SVG generadas en public/img/demo`)
