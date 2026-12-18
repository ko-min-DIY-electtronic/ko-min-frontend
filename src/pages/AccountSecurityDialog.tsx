import { type FormEvent, useId, useState } from 'react'
import { CustomerAuthError, customerRequest, isValidPhone, normalizeOtp, normalizePhone, type CustomerSession } from '../auth/customerApi'
import { useCustomerSession } from '../auth/session'
import { useAuthAction } from '../auth/useAuthAction'
import ModalDialog from '../components/ModalDialog'

export default function AccountSecurityDialog({ mode, onClose, onSaved }: {
  mode: 'phone' | 'password'
  onClose: () => void
  onSaved: (message: string) => void
}) {
  const titleId = useId()
  const { establish, clear } = useCustomerSession()
  const { error, pending, run, setError } = useAuthAction()
  const [phoneNumber, setPhoneNumber] = useState('')
  const [notice, setNotice] = useState('')
  const title = mode === 'phone' ? 'ဖုန်းနံပါတ် ပြောင်းမယ်' : 'လျှို့ဝှက်နံပါတ် ပြောင်းမယ်'

  function recover(failure: unknown) {
    if (!(failure instanceof CustomerAuthError) || failure.code !== 'session-required') return false
    clear()
    onClose()
    return true
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const values = new FormData(event.currentTarget)
    if (mode === 'password') {
      const oldPassword = String(values.get('oldPassword') ?? '')
      const newPassword = String(values.get('newPassword') ?? '')
      if (!oldPassword || newPassword.length < 6 || newPassword !== values.get('confirmation')) {
        setError('လက်ရှိ လျှို့ဝှက်နံပါတ် ထည့်ပြီး အနည်းဆုံး ၆ လုံးပါတဲ့ အသစ်ကို နှစ်ကြိမ် တူညီစွာ ထည့်ပါ။')
        return
      }
      void run((signal) => customerRequest('password-change', { signal, body: { oldPassword, newPassword } }),
        () => onSaved('လျှို့ဝှက်နံပါတ် ပြောင်းပြီးပါပြီ။'), recover)
      return
    }

    if (phoneNumber) {
      const otpCode = normalizeOtp(String(values.get('otpCode') ?? ''))
      if (!/^\d{4,8}$/.test(otpCode)) {
        setError('SMS ကုဒ်ကို မှန်ကန်စွာ ထည့်ပါ။')
        return
      }
      void run((signal) => customerRequest<{ session: CustomerSession }>('phone-change/verify', { signal, body: { otpCode } }),
        ({ session }) => { establish(session); onSaved('ဖုန်းနံပါတ် ပြောင်းပြီးပါပြီ။') }, recover)
      return
    }

    const newPhoneNumber = normalizePhone(String(values.get('newPhoneNumber') ?? ''))
    if (!isValidPhone(newPhoneNumber)) {
      setError('ဖုန်းနံပါတ်အသစ်ကို မှန်ကန်စွာ ထည့်ပါ။')
      return
    }
    void run((signal) => customerRequest<{ phoneNumber: string }>('phone-change/start', { signal, body: { newPhoneNumber } }),
      (result) => { setPhoneNumber(result.phoneNumber); setNotice('SMS ကုဒ် ပို့ပြီးပါပြီ။') }, recover)
  }

  function resend() {
    setNotice('')
    void run((signal) => customerRequest<{ phoneNumber: string }>('phone-change/resend', { signal, body: {} }),
      (result) => { setPhoneNumber(result.phoneNumber); setNotice('SMS ကုဒ်အသစ် ပို့ပြီးပါပြီ။') }, recover)
  }

  return (
    <ModalDialog className="profile-dialog" titleId={titleId} onClose={() => { if (!pending) onClose() }}>
      <h2 id={titleId}>{title}</h2>
      <form className="account-form" onSubmit={submit} aria-busy={pending}>
        <fieldset disabled={pending}>
          {mode === 'password' ? (
            <>
              <label>လက်ရှိ လျှို့ဝှက်နံပါတ်<input name="oldPassword" type="password" autoComplete="current-password" maxLength={256} required /></label>
              <label>လျှို့ဝှက်နံပါတ်အသစ်<input name="newPassword" type="password" autoComplete="new-password" minLength={6} maxLength={128} required /></label>
              <label>အသစ်ကို အတည်ပြုပါ<input name="confirmation" type="password" autoComplete="new-password" minLength={6} maxLength={128} required /></label>
            </>
          ) : phoneNumber ? (
            <>
              <p className="profile-dialog__hint">{phoneNumber} ဆီ ပို့ထားတဲ့ ကုဒ်ကို ထည့်ပါ။</p>
              <label>SMS ကုဒ်<input name="otpCode" inputMode="numeric" autoComplete="one-time-code" maxLength={8} required /></label>
              <button className="account-secondary" type="button" onClick={resend}>ကုဒ် ပြန်ပို့မယ်</button>
            </>
          ) : (
            <label>ဖုန်းနံပါတ်အသစ်<input name="newPhoneNumber" type="tel" autoComplete="tel" required /></label>
          )}
          {notice && !error && <p className="profile-dialog__hint" role="status">{notice}</p>}
          {error && <p className="account-error" role="alert">{error}</p>}
          <div className="profile-dialog__actions">
            <button className="account-secondary" type="button" onClick={onClose}>မလုပ်တော့ပါ</button>
            <button className="account-primary" type="submit">
              {pending ? 'လုပ်ဆောင်နေပါတယ်…' : mode === 'password' ? 'သိမ်းမယ်' : phoneNumber ? 'အတည်ပြုမယ်' : 'SMS ကုဒ် ပို့မယ်'}
            </button>
          </div>
        </fieldset>
      </form>
    </ModalDialog>
  )
}
