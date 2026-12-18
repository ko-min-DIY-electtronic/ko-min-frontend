import { type FormEvent, useId, useState } from 'react'
import { Link, Navigate, Outlet, useLocation, useNavigate } from 'react-router'
import { type CustomerSession, customerRequest, isValidPhone, isValidSignupPhone, normalizePhone, signupPhoneFormatMessage } from '../auth/customerApi'
import { useCustomerSession } from '../auth/session'
import { useAuthAction } from '../auth/useAuthAction'
import ModalDialog from '../components/ModalDialog'
import './CustomerAuth.css'

const icons = {
  person: 'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2 M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
  phone: 'M5 3h4l2 5-3 2c1 3 3 5 6 6l2-3 5 2v4a2 2 0 0 1-2 2C10 21 3 14 3 5a2 2 0 0 1 2-2Z',
  key: 'M16 14a5 5 0 1 0-5-5 5 5 0 0 0 1 3L3 21v-4l2-2h3v-3l3-3',
  eye: 'M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12Zm13 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
  eyeOff: 'M3 3l18 18M10 6a11 11 0 0 1 2 0c6 0 10 6 10 6a16 16 0 0 1-3 3M6 7a20 20 0 0 0-4 5s4 6 10 6a10 10 0 0 0 4-1',
}

function AuthIcon({ name }: { name: keyof typeof icons }) {
  return (
    <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d={icons[name]} />
    </svg>
  )
}

export function CustomerAuthLayout() {
  const { checking, session } = useCustomerSession()
  if (checking) return <section className="customer-auth"><p role="status">အကောင့် စစ်ဆေးနေပါတယ်…</p></section>
  if (session) return <Navigate to="/profile" replace />
  return <Outlet />
}

export function CustomerCredentialsPage({ mode }: { mode: 'login' | 'signup' }) {
  const signup = mode === 'signup'
  const title = signup ? 'အကောင့်အသစ်ဖွင့်မယ်' : 'အကောင့်ပြန်ဝင်မယ်'
  const passwordId = useId()
  const phoneId = useId()
  const phoneFormatId = phoneId + '-format'
  const successTitleId = useId()
  const [showPassword, setShowPassword] = useState(false)
  const [registeredPhone, setRegisteredPhone] = useState('')
  const { establish } = useCustomerSession()
  const { pending, error, setError, run } = useAuthAction()
  const navigate = useNavigate()
  const { state } = useLocation()
  const prefilledPhone = typeof state?.registeredPhone === 'string' ? state.registeredPhone : ''

  function goToLogin() {
    void navigate('/login', { replace: true, state: { registeredPhone } })
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (registeredPhone) return

    const values = new FormData(event.currentTarget)
    const phoneNumber = normalizePhone(String(values.get('phoneNumber') ?? ''))
    const password = String(values.get('password') ?? '')
    if (signup ? !isValidSignupPhone(phoneNumber) : !isValidPhone(phoneNumber)) {
      setError(signup ? signupPhoneFormatMessage : 'ဂဏန်း ၇ လုံးမှ ၁၅ လုံးအတွင်း မှန်ကန်သော ဖုန်းနံပါတ် ထည့်ပါ။')
      return
    }

    if (signup) {
      const userName = String(values.get('userName') ?? '').trim()
      if (!userName) { setError('နာမည် ထည့်ပါ။'); return }
      if (!values.has('terms')) { setError('စည်းမျဉ်းစည်းကမ်းများကို သဘောတူရန် လိုအပ်ပါတယ်။'); return }

      void run(
        (signal) => customerRequest<{ phoneNumber: string }>('signup', {
          body: { userName, phoneNumber, password, confirmPassword: password }, signal,
        }),
        (result) => setRegisteredPhone(result.phoneNumber),
      )
      return
    }

    void run(
      (signal) => customerRequest<{ session: CustomerSession }>('login', { body: { phoneNumber, password }, signal }),
      ({ session }) => {
        establish(session)
        if (state?.returnToCheckout === true) {
          void navigate('/checkout', { replace: true, state: { kbzpayReturn: true } })
        } else {
          void navigate('/', { replace: true })
        }
      },
    )
  }

  return (
    <section className="customer-auth">
      <div className="customer-auth__switch">
        <Link to={signup ? '/login' : '/signup'}>{signup ? 'အကောင့်ဝင်မယ်' : 'အကောင့်သစ်ဖွင့်မယ်'}</Link>
      </div>
      <h1>{title}</h1>
      <p className="customer-auth__description">{signup
        ? 'အကောင့်အသစ်ဖွင့်ဖို့ နာမည်၊ ဖုန်းနံပါတ်နဲ့ လျှို့ဝှက်နံပါတ်ကို ရိုက်ထည့်ပါ။'
        : 'အကောင့်ထဲသို့ ပြန်လည်ဝင်ရောက်ရန် ဖုန်းနံပါတ်နဲ့ လျှို့ဝှက်နံပါတ်ကို ထည့်ပါ။'}</p>
      <form className="customer-auth__form" onSubmit={onSubmit} aria-busy={pending}>
        <fieldset disabled={pending}>
          {signup && (
            <label className="customer-auth__field">
              <span><AuthIcon name="person" />နာမည်</span>
              <input name="userName" autoComplete="name" placeholder="အကောင့်နာမည် ရိုက်ထည့်ပါ" required />
            </label>
          )}
          <div className="customer-auth__field">
            <label htmlFor={phoneId}><AuthIcon name="phone" />ဖုန်းနံပါတ်</label>
            <input id={phoneId} name="phoneNumber" type="tel" autoComplete={signup ? 'tel' : 'username'}
              defaultValue={signup ? undefined : prefilledPhone} placeholder="09xxxxxxxxx"
              aria-describedby={signup ? phoneFormatId : undefined} required />
            {signup && <small id={phoneFormatId}>09 နောက် ဂဏန်း ၉ လုံး ထည့်ပါ။</small>}
          </div>
          <div className="customer-auth__field">
            <label htmlFor={passwordId}><AuthIcon name="key" />လျှို့ဝှက်နံပါတ်</label>
            <div className="customer-auth__password">
              <input id={passwordId} name="password" type={showPassword ? 'text' : 'password'} placeholder="လျှို့ဝှက်နံပါတ် ရိုက်ထည့်ပါ"
                autoComplete={signup ? 'new-password' : 'current-password'} minLength={signup ? 6 : undefined} required />
              <button type="button" onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? 'လျှို့ဝှက်နံပါတ် ဖျောက်မယ်' : 'လျှို့ဝှက်နံပါတ် ပြမယ်'} aria-controls={passwordId}>
                <AuthIcon name={showPassword ? 'eyeOff' : 'eye'} />
              </button>
            </div>
          </div>
          {signup && (
            <div className="customer-auth__terms">
              <input type="checkbox" name="terms" aria-label="စည်းမျဉ်းစည်းကမ်းနှင့် မူဝါဒများကို သဘောတူပါသည်" defaultChecked />
              <span>အကောင့်ဖွင့်ရန်{' '}
                <a href="https://komindiystore.com/terms-and-conditions" target="_blank" rel="noreferrer">စည်းမျဉ်းစည်းကမ်း</a>
                {' နဲ့ '}<a href="https://komindiystore.com/privacy-policy" target="_blank" rel="noreferrer">မူဝါဒများ</a>
                {' ကို သဘောတူရန် လိုအပ်ပါတယ်။'}</span>
            </div>
          )}
          {error && <p className="customer-auth__error" role="alert">{error}</p>}
          <button className="customer-auth__submit" type="submit">{pending ? 'လုပ်ဆောင်နေပါတယ်…' : title}</button>
        </fieldset>
      </form>
      {registeredPhone && (
        <ModalDialog className="customer-auth__success" titleId={successTitleId} onClose={goToLogin}>
          <span className="customer-auth__check" aria-hidden="true">✓</span>
          <h2 id={successTitleId}>အကောင့်ဖွင့်ပြီးပါပြီ</h2>
          <p>ဆက်လက်အသုံးပြုရန် အကောင့်ဝင်ပါ။</p>
          <button className="customer-auth__submit" type="button" onClick={goToLogin}>အကောင့်ဝင်မယ်</button>
        </ModalDialog>
      )}
    </section>
  )
}
