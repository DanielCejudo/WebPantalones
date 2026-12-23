import type { FitId } from '../domain/types.ts'

/** Ruta de la silueta ilustrativa de un corte (generada por `npm run art`). */
export function cutImage(fit: FitId): string {
  return `/img/cortes/${fit}.svg`
}
