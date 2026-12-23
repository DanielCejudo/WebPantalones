// Genera las siluetas ilustrativas de la Guía de Cortes en public/img/cortes/.
// Uso: npm run art   (Node 24+, ejecuta TypeScript de forma nativa)
//
// Las fotos reales viven en public/img/productos/ (scripts/extract-catalog.py)
// y este script NUNCA escribe ahí: cualquier ruta fuera de public/img/cortes/
// aborta la ejecución.
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { cutSilhouetteSvg } from '../src/art/svg.ts'
import { fitGuide, pantShapes } from '../src/config/fits.ts'
import { cutImage } from '../src/config/cuts.ts'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const publicDir = join(root, 'public')
const outDir = resolve(publicDir, 'img', 'cortes')
const protectedDir = resolve(publicDir, 'img', 'productos')

function safeTarget(url: string): string {
  const target = resolve(publicDir, `.${url}`)
  const insideOut = !relative(outDir, target).startsWith('..')
  const insideProtected = target === protectedDir || target.startsWith(protectedDir + sep)
  if (!insideOut || insideProtected) {
    throw new Error(`npm run art solo escribe en public/img/cortes/ (ruta rechazada: ${url})`)
  }
  return target
}

let count = 0
for (const entry of fitGuide) {
  const out = safeTarget(cutImage(entry.id))
  const reference = entry.id === 'recto-botones' ? undefined : pantShapes['recto-botones']
  mkdirSync(dirname(out), { recursive: true })
  writeFileSync(out, cutSilhouetteSvg({ modelCode: entry.modelCode, name: entry.name }, pantShapes[entry.id], reference), 'utf8')
  count++
}
console.log(`✓ ${count} siluetas SVG generadas en public/img/cortes (public/img/productos no se toca)`)
