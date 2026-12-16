import type { CSSProperties } from 'react'
import type { Product } from '../data/products'
import { formatCurrency } from '../utils/currency'
import CatalogImage from './CatalogImage'
import ProductLink from './ProductLink'
import WindowedChunk from './WindowedChunk'

const chunkSize = 6

function ResultRows({ products, start, total }: { products: Product[]; start: number; total: number }) {
  return products.map(({ id, name, image, price }, index) => (
    <div key={id} role="listitem" aria-posinset={start + index + 1} aria-setsize={total}>
      <ProductLink className="search-result" productCode={id}>
        <div className="search-result__photo">
          <CatalogImage src={image} sizes="100px" />
        </div>
        <div className="search-result__info">
          <h2>{name}</h2>
          <p>{formatCurrency(price)}</p>
        </div>
      </ProductLink>
    </div>
  ))
}

export default function SearchResults({ products }: { products: Product[] }) {
  const chunks = Array.from({ length: Math.ceil(products.length / chunkSize) }, (_, index) => {
    const start = index * chunkSize
    return { start, items: products.slice(start, start + chunkSize) }
  })

  return (
    <div className="search-results" role="list" aria-label="Products">
      {chunks.map(({ start, items }) => (
        <WindowedChunk
          key={items[0].id}
          className="search-results__chunk"
          spacerClassName="search-results__spacer"
          spacerStyle={{ '--search-window-rows': items.length } as CSSProperties}
          browseLabel="Browse search results"
        >
          <ResultRows products={items} start={start} total={products.length} />
        </WindowedChunk>
      ))}
    </div>
  )
}
