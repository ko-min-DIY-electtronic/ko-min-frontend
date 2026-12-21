import { type FormEvent, type KeyboardEvent, useEffect, useId, useRef, useState } from 'react'
import { Navigate, useLocation, useNavigate, useOutletContext, useSearchParams } from 'react-router'
import { shouldCrossfadePage } from '../utils/shouldCrossfadePage'
import PageHeading from '../components/PageHeading'
import WindowedProductGrid from '../components/WindowedProductGrid'
import type { Catalog } from '../data/products'
import './SearchPage.css'

function readFilters(params: URLSearchParams) {
  return {
    name: (params.get('q') ?? params.get('query') ?? '').trim(),
    category: (params.get('category') ?? '').trim(),
  }
}

const categoryPlaceholder = 'ရှာလိုတဲ့ ပစ္စည်းအမျိုးအစားကို ရွေးချယ်ပါ'
const allCategories = 'အမျိုးအစား အားလုံး (All Categories)'

function SearchCategoryPicker({ categories, value, onChange, invalid }: {
  categories: Catalog['categories']
  value: string
  onChange: (value: string) => void
  invalid: boolean
}) {
  const id = useId()
  const picker = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const [active, setActive] = useState<number | null>(null)
  const options = ['', ...categories.map(({ slug }) => slug).sort((left, right) => left.localeCompare(right))]
  const selected = Math.max(0, options.indexOf(value))
  const open = active !== null
  const listId = id + '-list'
  const activeId = open ? listId + '-' + active : undefined

  useEffect(() => {
    if (!open) return

    function closeOutside(event: PointerEvent) {
      if (event.target instanceof Node && !picker.current?.contains(event.target)) setActive(null)
    }

    document.addEventListener('pointerdown', closeOutside)
    return () => document.removeEventListener('pointerdown', closeOutside)
  }, [open])

  useEffect(() => {
    if (activeId) document.getElementById(activeId)?.scrollIntoView({ block: 'nearest' })
  }, [activeId])

  function choose(index: number) {
    onChange(options[index])
    setActive(null)
    trigger.current?.focus()
  }

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowUp':
        event.preventDefault()
        setActive(active === null ? selected : Math.max(0, Math.min(options.length - 1, active + (event.key === 'ArrowDown' ? 1 : -1))))
        break
      case 'Home':
      case 'End':
        event.preventDefault()
        setActive(event.key === 'Home' ? 0 : options.length - 1)
        break
      case 'Tab':
        setActive(null)
        break
      case 'Escape':
        if (!open) return
        event.preventDefault()
        setActive(null)
        break
      case 'Enter':
      case ' ':
        event.preventDefault()
        if (active === null) setActive(selected)
        else choose(active)
        break
      default: {
        if (event.key.length !== 1 || event.altKey || event.ctrlKey || event.metaKey || event.nativeEvent.isComposing) return
        const start = active ?? selected
        const query = event.key.toLowerCase()
        const ordered = [...options.slice(start + 1), ...options.slice(0, start + 1)]
        const match = ordered.find((option) => option.toLowerCase().startsWith(query))
        if (match) setActive(options.indexOf(match))
      }
    }
  }

  return (
    <div className="search-form__select" ref={picker} onBlur={(event) => {
      if (!event.currentTarget.contains(event.relatedTarget)) setActive(null)
    }}>
      <div className="search-form__trigger-row">
        <button id={id} ref={trigger} className="search-form__combobox" type="button" role="combobox"
          aria-labelledby={'search-product-category-label ' + id + '-value'} aria-expanded={open}
          aria-controls={open ? listId : undefined} aria-activedescendant={activeId}
          aria-describedby={invalid ? 'search-form-error' : undefined}
          onClick={() => setActive(open ? null : selected)} onKeyDown={handleKeyDown}>
          <span id={id + '-value'}>{value || categoryPlaceholder}</span>
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 20 20" fill="none"
            stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
            <path d="m4 7 6 6 6-6" />
          </svg>
        </button>
        {value && <button className="search-form__clear-category" type="button" aria-label="အမျိုးအစား ရွေးချယ်မှု ရှင်းမယ်"
          onClick={() => choose(0)}>
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 20 20" fill="none"
            stroke="currentColor" strokeWidth="1.75" strokeLinecap="round"><path d="m5 5 10 10M15 5 5 15" /></svg>
        </button>}
      </div>
      {open && (
        <div id={listId} className="search-form__options" role="listbox" aria-labelledby="search-product-category-label">
          {options.map((option, index) => (
            <button key={option} id={listId + '-' + index} className="search-form__option" type="button"
              role="option" aria-selected={selected === index} tabIndex={-1}
              data-active={active === index || undefined} onClick={() => choose(index)}>
              {option || allCategories}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export default function SearchPage() {
  const { categories } = useOutletContext<Catalog>()
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const [invalid, setInvalid] = useState(false)
  const name = params.get('name') ?? ''
  const category = categories.some(({ slug }) => slug === params.get('in')) ? params.get('in') ?? '' : ''
  const legacy = readFilters(params)

  if (params.has('q') || params.has('query') || params.has('category')) {
    const next = new URLSearchParams(params)
    next.delete('q')
    if (legacy.name) next.set('query', legacy.name)
    else next.delete('query')
    if (legacy.category) next.set('category', legacy.category)
    else next.delete('category')
    return <Navigate replace to={{ pathname: '/search-results', search: next.toString() }} />
  }

  function changeField(field: 'name' | 'in', value: string) {
    setInvalid(false)
    setParams((current) => {
      const next = new URLSearchParams(current)
      if (value) next.set(field, value)
      else next.delete(field)
      return next
    }, { replace: true, flushSync: true })
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const query = name.trim()
    if (!query && !category) {
      setInvalid(true)
      return
    }

    const next = new URLSearchParams()
    if (query) next.set('query', query)
    if (category) next.set('category', category)
    void navigate({ pathname: '/search-results', search: next.toString() }, { state: { fromSearchForm: true }, viewTransition: shouldCrossfadePage() })
  }

  return (
    <section className="search-page search-page--form">
      <header className="store-tab-header search-page__header"><PageHeading title="ပစ္စည်း တွေရှာမယ်" /></header>
      <form className="search-form" role="search" onSubmit={submit}>
        <div className="search-form__fields">
          <div className="search-form__field">
            <label htmlFor="search-product-name">
              <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                <path fillRule="evenodd" d="M3 4h18v5H3zm1.5 6h15v9.5a1 1 0 0 1-1 1h-13a1 1 0 0 1-1-1zm5 3v1.5h5V13z" />
              </svg>
              ပစ္စည်းနာမည်
            </label>
            <input id="search-product-name" type="search" value={name}
              aria-describedby={invalid ? 'search-form-error' : undefined}
              placeholder="ဥပမာ ပစ္စည်း အမျိုးအစားရဲ့ နာမည် (သို့) စကားလုံး"
              onChange={(event) => changeField('name', event.target.value)} />
          </div>
          <div className="search-form__field">
            <span id="search-product-category-label" className="search-form__label">
              <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                <path d="m7 3 4 7H3zM3 14h7v7H3z" /><circle cx="17" cy="17" r="3.5" />
              </svg>
              ပစ္စည်းအမျိုးအစား
            </span>
            <SearchCategoryPicker categories={categories} value={category} invalid={invalid}
              onChange={(value) => changeField('in', value)} />
          </div>
          {invalid && <p id="search-form-error" className="search-form__error" role="alert">
            ရှာဖွေလိုသည့် အမည်ကို ရိုက်ပါ သို့မဟုတ် အမျိုးအစား ရွေးပါ
          </p>}
        </div>
        <footer className="search-form__actions">
          <button className="store-button search-form__submit" type="submit">ပစ္စည်းရှာမယ်</button>
        </footer>
      </form>
    </section>
  )
}

export function SearchResultsPage() {
  const { products } = useOutletContext<Catalog>()
  const [params] = useSearchParams()
  const { state } = useLocation()
  const navigate = useNavigate()
  const { name, category } = readFilters(params)
  const term = name.toLowerCase()
  const results = products.filter((product) =>
    (!term || product.name.toLowerCase().includes(term)) && (!category || product.category === category),
  )
  const draft = new URLSearchParams()
  if (name) draft.set('name', name)
  if (category) draft.set('in', category)
  const formLocation = { pathname: '/search', search: draft.toString() }

  return (
    <section className="search-page search-page--results">
      <header className="search-page__header search-page__header--results">
        <button className="collection-page__back search-page__back" type="button" aria-label="ရှာဖွေရေးသို့ ပြန်မယ်"
          onClick={() => {
            if (state?.fromSearchForm === true) void navigate(-1)
            else void navigate(formLocation, { replace: true })
          }}>
          <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5m7 7-7-7 7-7" /></svg>
        </button>
        <PageHeading title="ကိုက်ညီသော ပစ္စည်းများ" />
      </header>
      {results.length ? <WindowedProductGrid key={JSON.stringify([term, category])} products={results} />
        : <p className="search-page__empty" role="status">ရှာတွေ့သော ပစ္စည်း မရှိပါ</p>}
    </section>
  )
}
