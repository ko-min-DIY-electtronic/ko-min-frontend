import { useEffect, useRef, useState } from 'react'
import { authMessage } from './customerApi'

export function useAuthAction() {
  const active = useRef<AbortController | null>(null)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => () => active.current?.abort(), [])

  async function run<T>(
    request: (signal: AbortSignal) => Promise<T>,
    success: (value: T) => void,
    recover?: (error: unknown) => boolean,
  ) {
    if (active.current) return

    const controller = new AbortController()
    active.current = controller
    setError('')
    setPending(true)

    try {
      const result = await request(controller.signal)
      if (!controller.signal.aborted) success(result)
    } catch (failure) {
      if (!controller.signal.aborted && !recover?.(failure)) setError(authMessage(failure))
    } finally {
      if (controller === active.current) {
        active.current = null
        if (!controller.signal.aborted) setPending(false)
      }
    }
  }

  return { run, error, setError, pending }
}
