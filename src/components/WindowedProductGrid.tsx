import type { CSSProperties } from 'react'
import type { Product } from '../data/products'
import ProductGrid from './ProductGrid'
import WindowedChunk from './WindowedChunk'

// A chunk ends on a complete row in both the two- and four-column grids.
const chunkSize = 8

export default function WindowedProductGrid({ products }: { products: Product[] }) {
  const chunks = Array.from({ length: Math.ceil(products.length / chunkSize) }, (_, index) => {
    const start = index * chunkSize
    return products.slice(start, start + chunkSize)
  })

  return (
    <div className="catalog-product-window">
      {chunks.map((chunk) => (
        <WindowedChunk
          key={chunk[0].id}
          className="catalog-product-window__chunk"
          spacerClassName="catalog-product-window__spacer"
          spacerStyle={{
            '--compact-product-rows': Math.ceil(chunk.length / 2),
            '--wide-product-rows': Math.ceil(chunk.length / 4),
          } as CSSProperties}
          browseLabel="Browse products"
        >
          <ProductGrid products={chunk} heading="h3" />
        </WindowedChunk>
      ))}
    </div>
  )
}
