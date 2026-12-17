import { createContext, useContext } from 'react'
import type { CustomerSession } from './customerApi'

export interface DemoProfile {
  name: string
  email: string
  phone: string
  address: string
}

export interface SessionContextValue {
  checking: boolean
  session: CustomerSession | null
  notice: string
  demoProfile: DemoProfile | null
  startDemoProfile: () => void
  updateDemoProfile: (fields: Partial<DemoProfile>) => void
  refresh: () => void
  establish: (session: CustomerSession) => void
  clear: () => void
}

export const SessionContext = createContext<SessionContextValue | null>(null)

export function useCustomerSession() {
  const context = useContext(SessionContext)
  if (!context) throw new Error('Customer session provider is missing')

  return context
}

export function useProfileAccount() {
  const { session, demoProfile } = useCustomerSession()
  if (session) return { kind: 'customer' as const, session }
  return demoProfile ? { kind: 'demo' as const, profile: demoProfile } : null
}
