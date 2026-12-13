import { useState } from 'react'
import type { ImgHTMLAttributes } from 'react'

interface Props extends Omit<ImgHTMLAttributes<HTMLImageElement>, 'src' | 'alt'> {
  src: string
  alt: string
  /** Texto del respaldo si la imagen no carga */
  fallbackLabel?: string
  eager?: boolean
}

/** Imagen con carga diferida y respaldo vectorial ante error. */
export function SmartImage({ src, alt, fallbackLabel, eager, className = '', ...rest }: Props) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null)

  if (failedSrc === src) {
    return (
      <span className={`img-fallback ${className}`} role="img" aria-label={alt || fallbackLabel || 'Imagen no disponible'}>
        <svg viewBox="0 0 80 100" aria-hidden="true">
          <defs>
            <pattern id="fb-tw" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(-32)">
              <rect width="4" height="4" fill="#26375C" />
              <rect width="1.6" height="4" fill="#3F5E8C" />
            </pattern>
          </defs>
          <rect width="80" height="100" fill="url(#fb-tw)" opacity="0.18" />
          <path d="M28 22h24l2 8-4 50h-7l-3-34-3 34h-7l-4-50z" fill="none" stroke="#111622" strokeWidth="1.2" />
        </svg>
        <span>{fallbackLabel ?? 'Imagen no disponible'}</span>
      </span>
    )
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      width={800}
      height={1000}
      className={`smart-img ${loadedSrc === src ? 'is-loaded' : ''} ${className}`}
      onLoad={() => setLoadedSrc(src)}
      onError={() => setFailedSrc(src)}
      {...rest}
    />
  )
}
