import { type ReactNode, useEffect, useState } from 'react'
import { type CustomerSession, customerRequest } from './customerApi'
import { type DemoProfile, SessionContext } from './session'

interface SessionState {
  checking: boolean
  session: CustomerSession | null
  notice: string
}

const demo: DemoProfile = {
  name: 'Sarah Johnson', email: 'sarah.johnson@example.com', phone: '', address: '',
}

const guest: SessionState = { checking: false, session: null, notice: '' }

export default function SessionProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<SessionState>({ ...guest, checking: true })
  const [demoProfile, setDemoProfile] = useState<DemoProfile | null>(null)
  const [attempt, setAttempt] = useState(0)
  const { session } = state

  useEffect(() => {
    const controller = new AbortController()

    customerRequest<{ session: CustomerSession | null }>('session', { signal: controller.signal })
      .then(
        ({ session }) => {
          if (!controller.signal.aborted) {
            setState({ ...guest, session })
            if (session) setDemoProfile(null)
          }
        },
        () => {
          if (!controller.signal.aborted) {
            setState({ ...guest, notice: 'Your account session could not be checked.' })
          }
        },
      )

    return () => controller.abort()
  }, [attempt])

  useEffect(() => {
    if (!session) return

    let timer: number
    function scheduleExpiry(expiresAt: number) {
      const remaining = expiresAt - Date.now()
      if (remaining <= 0) {
        setState((current) => current.session === session
          ? { ...guest, notice: 'Your session expired. Log in again.' }
          : current)
      } else {
        timer = window.setTimeout(() => scheduleExpiry(expiresAt), Math.min(remaining, 2_147_483_647))
      }
    }
    timer = window.setTimeout(() => scheduleExpiry(session.expiresAt), 0)
    return () => window.clearTimeout(timer)
  }, [session])

  return (
    <SessionContext.Provider value={{
      ...state,
      demoProfile,
      startDemoProfile: () => setDemoProfile(demo),
      updateDemoProfile: (fields) => setDemoProfile((current) => current ? { ...current, ...fields } : current),
      refresh: () => {
        setState({ ...guest, checking: true })
        setAttempt((value) => value + 1)
      },
      establish: (authenticated) => {
        setDemoProfile(null)
        setState({ ...guest, session: authenticated })
      },
      clear: () => {
        setDemoProfile(null)
        setState(guest)
      },
    }}>
      {children}
    </SessionContext.Provider>
  )
}
