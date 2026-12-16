import { useEffect, useState } from 'react'
import { Outlet } from 'react-router'
import PageHeading from '../components/PageHeading'
import { type Catalog, loadCatalog } from '../data/products'

type CatalogState =
  | { status: 'loading' | 'error' }
  | { status: 'ready'; catalog: Catalog }

export default function CatalogLayout() {
  const [state, setState] = useState<CatalogState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let active = true
    const controller = new AbortController()
    const timeout = window.setTimeout(() => controller.abort(), 10000)

    loadCatalog(controller.signal).then(
      (catalog) => { if (active) setState({ status: 'ready', catalog }) },
      () => { if (active) setState({ status: 'error' }) },
    ).finally(() => window.clearTimeout(timeout))

    return () => {
      active = false
      window.clearTimeout(timeout)
      controller.abort()
    }
  }, [attempt])

  if (state.status === 'ready') return <Outlet context={state.catalog} />

  return (
    <section className="store-page">
      <PageHeading title="Catalog" />
      {state.status === 'loading' ? (
        <p role="status">Loading products…</p>
      ) : (
        <>
          <p role="alert">The catalog could not be loaded.</p>
          <button
            className="store-button"
            type="button"
            onClick={() => {
              setState({ status: 'loading' })
              setAttempt((previous) => previous + 1)
            }}
          >
            Try again
          </button>
        </>
      )}
    </section>
  )
}
