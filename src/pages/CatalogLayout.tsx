import { useEffect, useState } from 'react'
import { Outlet } from 'react-router'
import LoadingSpinner from '../components/LoadingSpinner'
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

    loadCatalog().then(
      (catalog) => { if (active) setState({ status: 'ready', catalog }) },
      () => { if (active) setState({ status: 'error' }) },
    )

    return () => {
      active = false
    }
  }, [attempt])

  if (state.status === 'ready') return <Outlet context={state.catalog} />

  return (
    <section className="store-page">
      <PageHeading title="ပစ္စည်းစာရင်း" />
      {state.status === 'loading' ? (
        <LoadingSpinner label="ပစ္စည်းများ ဖွင့်နေပါသည်…" />
      ) : (
        <>
          <p role="alert">ပစ္စည်းစာရင်းကို မဖွင့်နိုင်သေးပါ</p>
          <button
            className="store-button"
            type="button"
            onClick={() => {
              setState({ status: 'loading' })
              setAttempt((previous) => previous + 1)
            }}
          >
            ပြန်စမ်းမယ်
          </button>
        </>
      )}
    </section>
  )
}
