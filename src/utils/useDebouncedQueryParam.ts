import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'

/**
 * Syncs a controlled search input with a URL query parameter using a debounce delay.
 */
export function useDebouncedQueryParam(options?: { param?: string; delayMs?: number; state?: unknown }) {
  const param = options?.param ?? 'q'
  const delayMs = options?.delayMs ?? 250
  const state = options?.state
  const [params, setParams] = useSearchParams()
  const query = params.get(param) ?? ''
  const [draft, setDraft] = useState(query)
  const [syncedQuery, setSyncedQuery] = useState(query)

  if (query !== syncedQuery) {
    setSyncedQuery(query)
    setDraft(query)
  }

  useEffect(() => {
    if (draft === query) return
    const timer = window.setTimeout(() => {
      setParams((current) => {
        const next = new URLSearchParams(current)
        if (draft) next.set(param, draft)
        else next.delete(param)
        return next
      }, { replace: true, state })
    }, delayMs)
    return () => window.clearTimeout(timer)
  }, [draft, query, param, delayMs, setParams, state])

  return { value: draft, query, onChange: setDraft }
}
