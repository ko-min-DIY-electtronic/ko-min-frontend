import { useState } from 'react'
import { getCatalogImageSources } from '../utils/catalogImage'

interface CatalogImageProps {
  src: string | null
  sizes: string
  alt?: string
  priority?: boolean
}

export default function CatalogImage({
  src,
  sizes,
  alt = '',
  priority = false,
}: CatalogImageProps) {
  const [failedSource, setFailedSource] = useState<string>()

  return (
    <div className="catalog-image" aria-hidden={alt ? undefined : true}>
      {!src || failedSource === src ? (
        <span className="catalog-image__fallback">Image unavailable</span>
      ) : (
        <img
          {...getCatalogImageSources(src)}
          alt={alt}
          sizes={sizes}
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : undefined}
          decoding="async"
          onError={() => setFailedSource(src)}
        />
      )}
    </div>
  )
}
