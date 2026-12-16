import { type FormEvent, type ReactNode, useEffect, useRef, useState } from 'react'
import { Link, Navigate, Outlet, useLocation, useNavigate, useOutletContext } from 'react-router'
import { CustomerAuthError, type CustomerSession, customerRequest, normalizeOtp, normalizePhone } from '../auth/customerApi'
import { useCustomerSession } from '../auth/session'
import { useAuthAction } from '../auth/useAuthAction'
import PageHeading from '../components/PageHeading'
import './CustomerAuth.css'

type ChallengeKind = 'signup' | 'reset'
type CredentialsMode = 'login' | 'signup' | 'forgot'
type Challenge = { kind: ChallengeKind; phoneNumber: string; resendAt: number; note: string }
type Flow = { challenge: Challenge | null; setChallenge: (challenge: Challenge | null) => void }

const resendDelay = 30_000
const phonePattern = /^\+?\d{7,15}$/
const credentials = {
  login: { title: 'Log In', submit: 'Log In' },
  signup: { title: 'Sign Up', submit: 'Send verification code' },
  forgot: { title: 'Forgot Password', submit: 'Send reset code' },
} as const

function AuthPanel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="store-page account-panel">
      <PageHeading title={title} />
      {children}
    </section>
  )
}

export function CustomerAuthLayout() {
  const { checking, session } = useCustomerSession()
  const [challenge, setChallenge] = useState<Challenge | null>(null)

  if (checking) return <AuthPanel title="Account"><p role="status">Checking session…</p></AuthPanel>
  if (session) return <Navigate to="/profile" replace />

  return <Outlet context={{ challenge, setChallenge } satisfies Flow} />
}

function formText(values: FormData, field: string) {
  const value = values.get(field)
  return typeof value === 'string' ? value : ''
}

export function CustomerCredentialsPage({ mode }: { mode: CredentialsMode }) {
  const { title, submit } = credentials[mode]
  const { setChallenge } = useOutletContext<Flow>()
  const { establish } = useCustomerSession()
  const { pending, error, setError, run } = useAuthAction()
  const navigate = useNavigate()
  const location = useLocation()
  const resetDone = mode === 'login' && location.state?.passwordReset === true

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const values = new FormData(event.currentTarget)
    const phoneNumber = normalizePhone(formText(values, 'phoneNumber'))
    if (!phonePattern.test(phoneNumber)) {
      setError('Enter a valid phone number with 7–15 digits.')
      return
    }

    const password = formText(values, 'password')
    if (mode === 'login') {
      void run(
        (signal) => customerRequest<{ session: CustomerSession }>('login', { body: { phoneNumber, password }, signal }),
        ({ session }) => {
          establish(session)
          void navigate('/profile', { replace: true })
        },
      )
      return
    }

    const kind = mode === 'signup' ? 'signup' : 'reset'
    const userName = formText(values, 'userName').trim()
    if (kind === 'signup' && !userName) {
      setError('Enter your name.')
      return
    }
    if (kind === 'signup' && password !== formText(values, 'confirmation')) {
      setError('The passwords do not match.')
      return
    }

    const action = kind === 'signup' ? 'otp-signup' : 'forgot-password'
    const body: Record<string, string> = kind === 'signup' ? { userName, phoneNumber, password } : { phoneNumber }
    function continueToCode(number: string, alreadyActive: boolean) {
      setChallenge({
        kind,
        phoneNumber: number,
        resendAt: alreadyActive ? 0 : Date.now() + resendDelay,
        note: alreadyActive ? 'A code is already active. Enter it or request another.' : '',
      })
      void navigate(kind === 'signup' ? '/verify-otp' : '/reset-password', { replace: true })
    }

    void run(
      (signal) => customerRequest<{ phoneNumber: string }>(action, { body, signal }),
      (result) => continueToCode(result.phoneNumber, false),
      (failure) => {
        if (!(failure instanceof CustomerAuthError) || failure.code !== 'active-code') return false
        continueToCode(phoneNumber, true)
        return true
      },
    )
  }

  return (
    <AuthPanel title={title}>
      {resetDone && <p className="account-feedback" role="status">Password updated. Log in with your new password.</p>}
      {mode === 'forgot' && <p>Enter your phone number to request an SMS reset code.</p>}
      <form className="account-form" onSubmit={onSubmit} aria-busy={pending}>
        <fieldset disabled={pending}>
          {mode === 'signup' && (
            <label>
              Full name
              <input name="userName" autoComplete="name" required />
            </label>
          )}
          <label>
            Phone number
            <input name="phoneNumber" type="tel" autoComplete={mode === 'login' ? 'username' : 'tel'} required />
          </label>
          {mode !== 'forgot' && (
            <label>
              Password
              <input
                name="password"
                type="password"
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                minLength={mode === 'signup' ? 6 : undefined}
                required
              />
            </label>
          )}
          {mode === 'signup' && (
            <label>
              Confirm password
              <input name="confirmation" type="password" autoComplete="new-password" minLength={6} required />
            </label>
          )}
          <button className="account-primary" type="submit">{pending ? 'Working…' : submit}</button>
        </fieldset>
        {error && <p className="account-error" role="alert">{error}</p>}
      </form>
      <div className="account-links">
        {mode !== 'login' && <Link to="/login">Back to Log In</Link>}
        {mode === 'login' && (
          <>
            <Link to="/forgot-password">Forgot password?</Link>
            <Link to="/signup">Create an account</Link>
          </>
        )}
        {mode !== 'login' && (
          <Link to={mode === 'signup' ? '/verify-otp' : '/reset-password'}>Already have a code?</Link>
        )}
      </div>
    </AuthPanel>
  )
}

export function CustomerOtpPage({ kind }: { kind: ChallengeKind }) {
  const { challenge, setChallenge } = useOutletContext<Flow>()
  const { establish } = useCustomerSession()
  const { pending, error, setError, run } = useAuthAction()
  const navigate = useNavigate()
  const form = useRef<HTMLFormElement>(null)
  const codeInput = useRef<HTMLInputElement>(null)
  const current = challenge?.kind === kind ? challenge : null
  const [clock, setClock] = useState(Date.now)
  const [notice, setNotice] = useState(current?.note ?? '')
  const seconds = Math.max(0, Math.ceil(((current?.resendAt ?? 0) - clock) / 1000))
  const reset = kind === 'reset'
  const restartPath = reset ? '/forgot-password' : '/signup'

  useEffect(() => {
    if (!seconds) return

    const timer = window.setTimeout(() => setClock(Date.now()), 1000)
    return () => window.clearTimeout(timer)
  }, [seconds, clock])

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const values = new FormData(event.currentTarget)
    const phoneNumber = normalizePhone(formText(values, 'phoneNumber'))
    const otpCode = normalizeOtp(formText(values, 'otpCode'))
    if (!phonePattern.test(phoneNumber) || !/^\d+$/.test(otpCode)) {
      setError('Enter a valid phone number and the numeric SMS code.')
      return
    }

    if (!reset) {
      void run(
        (signal) => customerRequest<{ session: CustomerSession }>('verify-otp', { body: { phoneNumber, otpCode }, signal }),
        ({ session }) => {
          establish(session)
          void navigate('/profile', { replace: true })
        },
      )
      return
    }

    const newPassword = formText(values, 'newPassword')
    if (newPassword !== formText(values, 'confirmation')) {
      setError('The passwords do not match.')
      return
    }

    void run(
      (signal) => customerRequest('reset-password', { body: { phoneNumber, otpCode, newPassword }, signal }),
      () => {
        setChallenge(null)
        void navigate('/login', { replace: true, state: { passwordReset: true } })
      },
    )
  }

  function resend() {
    if (!form.current || seconds > 0) return

    const phoneNumber = normalizePhone(formText(new FormData(form.current), 'phoneNumber'))
    if (!phonePattern.test(phoneNumber)) {
      setError('Enter the phone number that requested the SMS code.')
      return
    }

    void run(
      (signal) => customerRequest(reset ? 'resend-reset-otp' : 'resend-otp', { body: { phoneNumber }, signal }),
      () => {
        const sentAt = Date.now()
        setClock(sentAt)
        setChallenge({ kind, phoneNumber, resendAt: sentAt + resendDelay, note: '' })
        setNotice('A new SMS code was requested.')
        const code = codeInput.current
        if (code) {
          code.value = ''
          window.requestAnimationFrame(() => code.focus())
        }
      },
    )
  }

  return (
    <AuthPanel title={reset ? 'Reset Password' : 'Verify Phone Number'}>
      <p>{current ? 'Enter the code sent by SMS.' : 'Enter your phone number and the code you received by SMS.'}</p>
      <form ref={form} className="account-form" onSubmit={onSubmit} aria-busy={pending}>
        <fieldset disabled={pending}>
          <label>
            Phone number
            <input name="phoneNumber" type="tel" autoComplete="tel" defaultValue={current?.phoneNumber} required />
          </label>
          <label>
            SMS code
            <input ref={codeInput} name="otpCode" type="text" inputMode="numeric" autoComplete="one-time-code" required />
          </label>
          {reset && (
            <>
              <label>
                New password
                <input name="newPassword" type="password" autoComplete="new-password" minLength={6} required />
              </label>
              <label>
                Confirm password
                <input name="confirmation" type="password" autoComplete="new-password" minLength={6} required />
              </label>
            </>
          )}
          <button className="account-primary" type="submit">
            {pending ? 'Working…' : reset ? 'Reset password' : 'Verify phone number'}
          </button>
          <button className="account-secondary" type="button" disabled={seconds > 0} onClick={resend}>
            {seconds > 0 ? 'Resend code in ' + seconds + 's' : 'Resend code'}
          </button>
        </fieldset>
        {notice && !error && <p className="account-feedback" role="status">{notice}</p>}
        {error && <p className="account-error" role="alert">{error}</p>}
      </form>
      <div className="account-links">
        <Link to={restartPath}>{reset ? 'Request a reset code' : 'Start sign up'}</Link>
        <Link to="/login">Back to Log In</Link>
      </div>
    </AuthPanel>
  )
}
