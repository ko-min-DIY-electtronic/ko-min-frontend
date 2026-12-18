import { type FormEvent, type ReactNode, useId, useState } from 'react'
import { CustomerAuthError, type CustomerSession, type ShippingAddress, customerRequest, isValidPhone } from '../auth/customerApi'
import { type DemoProfile, useCustomerSession } from '../auth/session'
import { useAuthAction } from '../auth/useAuthAction'
import type { SampleOrder } from '../data/sampleOrders'
import { formatCurrency } from '../utils/currency'
import ModalDialog from './ModalDialog'

export type ProfileAccount =
  | { kind: 'customer'; session: CustomerSession }
  | { kind: 'demo'; profile: DemoProfile }

export type ProfilePanel = 'edit' | 'shipping' | 'logout' | SampleOrder

const panelTitles = {
  edit: 'မိမိအကောင့် အသေးစိတ်',
  shipping: 'နေရပ် လိပ်စာ',
  logout: 'အကောင့်မှထွက်မယ်',
}

function text(values: FormData, field: string) {
  return String(values.get(field) ?? '').trim()
}

function Frame({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const titleId = useId()
  return (
    <ModalDialog className="profile-dialog" titleId={titleId} onClose={onClose}>
      <h2 id={titleId}>{title}</h2>
      {children}
    </ModalDialog>
  )
}

export function ProfileEditForm({ panel, account, onClose, standalone = false, addressSelection }: {
  panel: 'edit' | 'shipping' | 'logout'
  account: ProfileAccount
  onClose: () => void
  standalone?: boolean
  addressSelection?: ShippingAddress | null
}) {
  const { establish, clear, refresh, updateDemoProfile } = useCustomerSession()
  const { pending, error, setError, run } = useAuthAction()
  const [addressChanged, setAddressChanged] = useState(false)
  const addressInputId = useId()
  const customer = account.kind === 'customer' ? account.session : null
  const demo = account.kind === 'demo' ? account.profile : null
  const shipping = addressSelection === undefined ? customer?.addresses?.[0] : addressSelection

  function recover(error: unknown) {
    if (error instanceof CustomerAuthError) {
      if (error.code === 'address-unavailable') setAddressChanged(true)
      if (error.code === 'session-required') {
        clear()
        onClose()
        return true
      }
    }
    return false
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const values = new FormData(event.currentTarget)
    if (panel === 'logout') {
      if (customer) {
        void run((signal) => customerRequest('logout', { method: 'POST', signal }), () => {
          clear()
          onClose()
        })
      } else {
        clear()
        onClose()
      }
      return
    }

    if (panel === 'edit') {
      const name = text(values, 'name')
      const email = text(values, 'email')
      if (!name || (demo && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) {
        setError(demo ? 'နာမည်နဲ့ မှန်ကန်သော အီးမေးလ် ထည့်ပါ' : 'နာမည် ထည့်ပါ')
        return
      }
      if (demo) {
        updateDemoProfile({ name, email })
        onClose()
      } else {
        void run(
          (signal) => customerRequest<{ session: CustomerSession }>('profile-name', { signal, body: { userName: name } }),
          ({ session }) => { establish(session); onClose() },
          recover,
        )
      }
      return
    }

    const address = text(values, 'address')
    if (demo) {
      const phone = text(values, 'phone')
      if (!address || !isValidPhone(phone)) {
        setError('လိပ်စာနဲ့ ဂဏန်း ၇ လုံးမှ ၁၅ လုံးအတွင်း ဖုန်းနံပါတ် ထည့်ပါ')
        return
      }
      updateDemoProfile({ address, phone })
      onClose()
      return
    }

    const township = text(values, 'township')
    const city = text(values, 'city')
    if (!address || !township || !city) {
      setError('လိပ်စာ၊ မြို့နယ်နဲ့ မြို့ ထည့်ပါ')
      return
    }

    void run(
      (signal) => customerRequest<{ session: CustomerSession }>('shipping-address', {
        signal,
        body: {
          address,
          township,
          city,
          note: text(values, 'note'),
          ...(shipping ? { addressId: shipping.id } : addressSelection === null ? { create: 'true' } : {}),
        },
      }),
      ({ session }) => { establish(session); onClose() },
      recover,
    )
  }

  const form = (
      <form className="account-form profile-dialog__form" onSubmit={onSubmit} aria-busy={pending}>
        <fieldset disabled={pending}>
          {panel === 'edit' && (
            <>
              <label>နာမည်<input name="name" autoComplete="name" defaultValue={customer?.user.name ?? demo?.name} required /></label>
              {demo ? (
                <label>အီးမေးလ်<input name="email" type="email" autoComplete="email" defaultValue={demo.email} required /></label>
              ) : (
                <label>အတည်ပြုပြီး ဖုန်းနံပါတ်<input type="tel" value={customer?.user.phoneNumber ?? ''} readOnly /></label>
              )}
            </>
          )}
          {panel === 'shipping' && (
            <>
              {customer ? (
                <>
                  <label>လိပ်စာ အမည်<input name="note" defaultValue={shipping?.note ?? 'Home'} /></label>
                  <label>အတည်ပြုပြီး ဖုန်းနံပါတ်<input type="tel" value={customer.user.phoneNumber} readOnly /></label>
                </>
              ) : (
                <label>ဖုန်းနံပါတ်<input name="phone" type="tel" autoComplete="tel" defaultValue={demo?.phone} required /></label>
              )}
              <div className="profile-dialog__field">
                <label htmlFor={addressInputId}>ပို့ဆောင်ရမည့် လိပ်စာ</label>
                <textarea id={addressInputId} name="address" rows={3} autoComplete="street-address"
                  defaultValue={shipping?.address ?? demo?.address} required />
              </div>
              {customer && (
                <>
                  <label>မြို့နယ်<input name="township" autoComplete="address-level3" defaultValue={shipping?.township} required /></label>
                  <label>မြို့<input name="city" autoComplete="address-level2" defaultValue={shipping?.city} required /></label>
                </>
              )}
              <p className="profile-dialog__hint">သိမ်းထားတဲ့ လိပ်စာကို စမ်းသပ် Checkout မှာ အလိုအလျောက် ဖြည့်ပေးမယ်။</p>
            </>
          )}
          {panel === 'logout' && (
            <p className="profile-dialog__hint">
              {demo ? 'စမ်းသပ်အကောင့်မှ ထွက်မလား။' : 'အကောင့်မှ ထွက်မလား။'} ပြန်ဝင်တဲ့အခါ ဒီအကောင့်ရဲ့ စျေးခြင်းနဲ့ သိမ်းထားတဲ့ ပစ္စည်းတွေကို ပြန်ကြည့်နိုင်ပါတယ်။
            </p>
          )}
          <div className="profile-dialog__actions">
            {addressChanged ? (
              <button className="account-primary" type="button" onClick={() => { onClose(); refresh() }}>
                လိပ်စာ ပြန်ဖတ်မယ်
              </button>
            ) : (
              <button className="account-primary" type="submit">
                {pending ? 'လုပ်ဆောင်နေပါတယ်…' : panel === 'logout' ? (demo ? 'စမ်းသပ်အကောင့်မှ ထွက်မယ်' : 'ထွက်မယ်') : 'သိမ်းမယ်'}
              </button>
            )}
            <button className="account-secondary" type="button" onClick={onClose}>မလုပ်တော့ပါ</button>
          </div>
        </fieldset>
        {error && <p className="account-error" role="alert">{error}</p>}
      </form>
  )

  if (standalone) return form

  return (
    <Frame title={panel === 'logout' && demo ? 'စမ်းသပ်အကောင့်မှ ထွက်မယ်' : panelTitles[panel]}
      onClose={() => { if (!pending) onClose() }}>
      {form}
    </Frame>
  )
}

export default function ProfileDialog({ panel, account, onClose }: {
  panel: ProfilePanel
  account: ProfileAccount
  onClose: () => void
}) {
  if (panel === 'edit' || panel === 'shipping' || panel === 'logout') {
    return <ProfileEditForm panel={panel} account={account} onClose={onClose} />
  }

  return (
    <Frame title="နမူနာ အမှာစာ အသေးစိတ်" onClose={onClose}>
      <p className="profile-dialog__hint">နမူနာ အမှာစာ #{panel.id} · {panel.date}</p>
      <p className="profile-order__status">{panel.status === 'Delivered' ? 'ပို့ဆောင်ပြီး' : 'ပို့ဆောင်နေဆဲ'}</p>
      <ul className="profile-order__items">
        {panel.items.map(({ name, quantity }) => <li key={name}>{quantity} × {name}</li>)}
      </ul>
      <p className="profile-order__total">စုစုပေါင်း <strong>{formatCurrency(panel.total)}</strong></p>
      <div className="profile-dialog__actions">
        <button className="account-secondary" type="button" onClick={onClose}>ပိတ်မယ်</button>
      </div>
    </Frame>
  )
}
