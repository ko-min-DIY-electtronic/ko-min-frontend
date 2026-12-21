export default function LoadingSpinner({ label, inline = false }: { label: string; inline?: boolean }) {
  return (
    <span className={inline ? 'store-loading store-loading--inline' : 'store-loading'} role="status">
      <span className="store-loading__circle" aria-hidden="true" />
      <span className="store-loading__label">{label}</span>
    </span>
  )
}
