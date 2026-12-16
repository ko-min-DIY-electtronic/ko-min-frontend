import { type FormEvent, useEffect, useRef, useState } from 'react'
import { useOutletContext, useSearchParams } from 'react-router'
import PageHeading from '../components/PageHeading'
import SearchResults from '../components/SearchResults'
import type { Catalog } from '../data/products'
import './SearchPage.css'

const searchDelay = 250

export default function SearchPage() {
  const { products } = useOutletContext<Catalog>()
  const [params, setParams] = useSearchParams()
  const input = useRef<HTMLInputElement>(null)
  const query = params.get('q') ?? ''
  const normalizedQuery = query.trim().toLowerCase()
  const [appliedQuery, setAppliedQuery] = useState(normalizedQuery)

  useEffect(() => {
    if (!normalizedQuery || normalizedQuery === appliedQuery) return

    const timer = window.setTimeout(() => setAppliedQuery(normalizedQuery), searchDelay)
    return () => window.clearTimeout(timer)
  }, [normalizedQuery, appliedQuery])

  const term = normalizedQuery ? appliedQuery : ''
  const results = term ? products.filter((product) => product.name.toLowerCase().includes(term)) : products
  const isPending = Boolean(normalizedQuery && normalizedQuery !== appliedQuery)

  function updateQuery(value: string) {
    const next = new URLSearchParams(params)
    if (value) next.set('q', value)
    else next.delete('q')
    setParams(next, { replace: true })
    if (!value.trim()) setAppliedQuery('')
  }

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setAppliedQuery(normalizedQuery)
  }

  return (
    <section className="search-page">
      <PageHeading className="search-page__title" title="Search" />
      <form className="search-field" role="search" onSubmit={submitSearch}>
        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
          <circle cx="10.5" cy="10.5" r="6" />
          <path d="m15 15 4.5 4.5" />
        </svg>
        <input
          ref={input}
          type="search"
          aria-label="Search products"
          placeholder="Search products..."
          value={query}
          onChange={(event) => updateQuery(event.target.value)}
        />
        {query && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => {
              updateQuery('')
              input.current?.focus()
            }}
          >
            <span aria-hidden="true">×</span>
          </button>
        )}
      </form>

      {results.length > 0 ? (
        <SearchResults key={term} products={results} />
      ) : !isPending && (
        <p role="status" className="search-page__empty">No products found</p>
      )}
    </section>
  )
}
