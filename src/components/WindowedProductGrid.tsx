import type { CSSProperties } from 'react'
import type { Product } from '../data/products'
import BrowseProductCard from './BrowseProductCard'
import WindowedChunk from './WindowedChunk'

// A chunk ends on a complete row in both the two- and four-column grids.
const chunkSize = 8

export default function WindowedProductGrid({ products }: { products: Product[] }) {
  const chunks = Array.from({ length: Math.ceil(products.length / chunkSize) }, (_, index) => {
    const start = index * chunkSize
    return products.slice(start, start + chunkSize)
  })

  return (
    <div className="catalog-product-window" role="list" aria-label="ပစ္စည်းများ">
      {chunks.map((chunk, chunkIndex) => (
        <WindowedChunk
          key={chunk[0].id}
          className="catalog-product-window__chunk"
          spacerClassName="catalog-product-window__spacer"
          spacerStyle={{
            '--compact-product-rows': Math.ceil(chunk.length / 2),
            '--wide-product-rows': Math.ceil(chunk.length / 4),
          } as CSSProperties}
          browseLabel="ပစ္စည်းများ ကြည့်မယ်"
        >
          <div className="product-grid">
            {chunk.map((product, index) => (
              <div key={product.id} role="listitem" aria-posinset={chunkIndex * chunkSize + index + 1} aria-setsize={products.length}>
                <BrowseProductCard product={product} sizes="(min-width: 73rem) 17rem, (min-width: 54rem) 23vw, 46vw" />
              </div>
            ))}
          </div>
        </WindowedChunk>
      ))}
    </div>
  )
}
