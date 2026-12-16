export default function RemoveItemButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button className="shopping-remove" type="button" aria-label={label} onClick={onClick}>
      <svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 10v6m4-6v6" />
      </svg>
    </button>
  )
}
