import { useId } from 'react'

export default function CategorySearchField({ value, onChange, label, hint }: {
  value: string
  onChange: (value: string) => void
  label: string
  hint: string
}) {
  const hintId = useId()
  return (
    <div className="category-search" role="search">
      <div className="category-search__field">
        <svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <circle cx="10.5" cy="10.5" r="6" /><path d="m15 15 4.5 4.5" />
        </svg>
        <input type="search" aria-label={label} placeholder={label} aria-describedby={hintId}
          value={value} onChange={(event) => onChange(event.target.value)} />
      </div>
      <p id={hintId}>{hint}</p>
    </div>
  )
}
