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
  login: { title: 'အကောင့်ဝင်မယ်', submit: 'အကောင့်ဝင်မယ်' },
  signup: { title: 'အကောင့်ဖွင့်မယ်', submit: 'အတည်ပြုကုဒ် ပို့မယ်' },
  forgot: { title: 'စကားဝှက် မေ့နေပါသလား', submit: 'ပြန်လည်သတ်မှတ်ရန် ကုဒ်ပို့မယ်' },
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

  if (checking) return <AuthPanel title="မိမိအကောင့်"><p role="status">အကောင့် စစ်ဆေးနေပါတယ်…</p></AuthPanel>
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
      setError('ဂဏန်း ၇ လုံးမှ ၁၅ လုံးအတွင်း မှန်ကန်သော ဖုန်းနံပါတ် ထည့်ပါ။')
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
      setError('နာမည် ထည့်ပါ။')
      return
    }
    if (kind === 'signup' && password !== formText(values, 'confirmation')) {
      setError('စကားဝှက် နှစ်ခု မတူညီပါ။')
      return
    }

    const action = kind === 'signup' ? 'otp-signup' : 'forgot-password'
    const body: Record<string, string> = kind === 'signup' ? { userName, phoneNumber, password } : { phoneNumber }
    function continueToCode(number: string, alreadyActive: boolean) {
      setChallenge({
        kind,
        phoneNumber: number,
        resendAt: alreadyActive ? 0 : Date.now() + resendDelay,
        note: alreadyActive ? 'ကုဒ်တစ်ခု ပို့ပြီးသား ရှိနေပါတယ်။ ထည့်သွင်းပါ သို့မဟုတ် နောက်တစ်ခု တောင်းဆိုပါ။' : '',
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
      {resetDone && <p className="account-feedback" role="status">စကားဝှက် ပြောင်းလဲပြီးပါပြီ။ စကားဝှက်အသစ်ဖြင့် အကောင့်ဝင်ပါ။</p>}
      {mode === 'forgot' && <p>SMS ကုဒ် ရယူရန် သင့်ဖုန်းနံပါတ်ကို ထည့်ပါ။</p>}
      <form className="account-form" onSubmit={onSubmit} aria-busy={pending}>
        <fieldset disabled={pending}>
          {mode === 'signup' && (
            <label>
              နာမည်
              <input name="userName" autoComplete="name" required />
            </label>
          )}
          <label>
            ဖုန်းနံပါတ်
            <input name="phoneNumber" type="tel" autoComplete={mode === 'login' ? 'username' : 'tel'} required />
          </label>
          {mode !== 'forgot' && (
            <label>
              စကားဝှက်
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
              စကားဝှက် ထပ်ရိုက်ပါ
              <input name="confirmation" type="password" autoComplete="new-password" minLength={6} required />
            </label>
          )}
          <button className="account-primary" type="submit">{pending ? 'လုပ်ဆောင်နေပါတယ်…' : submit}</button>
        </fieldset>
        {error && <p className="account-error" role="alert">{error}</p>}
      </form>
      <div className="account-links">
        {mode !== 'login' && <Link to="/login">အကောင့်ဝင်ရန် ပြန်မယ်</Link>}
        {mode === 'login' && (
          <>
            <Link to="/forgot-password">စကားဝှက် မေ့နေပါသလား</Link>
            <Link to="/signup">အကောင့်အသစ် ဖွင့်မယ်</Link>
          </>
        )}
        {mode !== 'login' && (
          <Link to={mode === 'signup' ? '/verify-otp' : '/reset-password'}>ကုဒ် ရရှိပြီးသားလား</Link>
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
      setError('မှန်ကန်သော ဖုန်းနံပါတ်နှင့် SMS ဂဏန်းကုဒ်ကို ထည့်ပါ။')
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
      setError('စကားဝှက် နှစ်ခု မတူညီပါ။')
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
      setError('SMS ကုဒ် တောင်းဆိုခဲ့သော ဖုန်းနံပါတ်ကို ထည့်ပါ။')
      return
    }

    void run(
      (signal) => customerRequest(reset ? 'resend-reset-otp' : 'resend-otp', { body: { phoneNumber }, signal }),
      () => {
        const sentAt = Date.now()
        setClock(sentAt)
        setChallenge({ kind, phoneNumber, resendAt: sentAt + resendDelay, note: '' })
        setNotice('SMS ကုဒ်အသစ် ပို့ပြီးပါပြီ။')
        const code = codeInput.current
        if (code) {
          code.value = ''
          window.requestAnimationFrame(() => code.focus())
        }
      },
    )
  }

  return (
    <AuthPanel title={reset ? 'စကားဝှက် အသစ်သတ်မှတ်မယ်' : 'ဖုန်းနံပါတ် အတည်ပြုမယ်'}>
      <p>{current ? 'SMS ဖြင့် ပေးပို့ထားသော ကုဒ်ကို ထည့်ပါ။' : 'သင့်ဖုန်းနံပါတ်နှင့် SMS ဖြင့် ရရှိသော ကုဒ်ကို ထည့်ပါ။'}</p>
      <form ref={form} className="account-form" onSubmit={onSubmit} aria-busy={pending}>
        <fieldset disabled={pending}>
          <label>
            ဖုန်းနံပါတ်
            <input name="phoneNumber" type="tel" autoComplete="tel" defaultValue={current?.phoneNumber} required />
          </label>
          <label>
            SMS ကုဒ်
            <input ref={codeInput} name="otpCode" type="text" inputMode="numeric" autoComplete="one-time-code" required />
          </label>
          {reset && (
            <>
              <label>
                စကားဝှက် အသစ်
                <input name="newPassword" type="password" autoComplete="new-password" minLength={6} required />
              </label>
              <label>
                စကားဝှက် ထပ်ရိုက်ပါ
                <input name="confirmation" type="password" autoComplete="new-password" minLength={6} required />
              </label>
            </>
          )}
          <button className="account-primary" type="submit">
            {pending ? 'လုပ်ဆောင်နေပါတယ်…' : reset ? 'စကားဝှက် ပြောင်းမယ်' : 'ဖုန်းနံပါတ် အတည်ပြုမယ်'}
          </button>
          <button className="account-secondary" type="button" disabled={seconds > 0} onClick={resend}>
            {seconds > 0 ? seconds + ' စက္ကန့်အကြာတွင် ကုဒ်ပြန်ပို့နိုင်မည်' : 'ကုဒ် ပြန်ပို့မယ်'}
          </button>
        </fieldset>
        {notice && !error && <p className="account-feedback" role="status">{notice}</p>}
        {error && <p className="account-error" role="alert">{error}</p>}
      </form>
      <div className="account-links">
        <Link to={restartPath}>{reset ? 'ကုဒ်အသစ် တောင်းဆိုမယ်' : 'အကောင့်ဖွင့်ရန် ပြန်စမယ်'}</Link>
        <Link to="/login">အကောင့်ဝင်ရန် ပြန်မယ်</Link>
      </div>
    </AuthPanel>
  )
}
