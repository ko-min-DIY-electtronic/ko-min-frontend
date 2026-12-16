import { type FormEvent, type ReactNode, useId, useState } from 'react'
import { CustomerAuthError, type CustomerSession, customerRequest, isValidPhone } from '../auth/customerApi'
import { type DemoProfile, useCustomerSession } from '../auth/session'
import { useAuthAction } from '../auth/useAuthAction'
import type { SampleOrder } from '../data/sampleOrders'
import { formatCurrency } from '../utils/currency'
import ModalDialog from './ModalDialog'

export type ProfileAccount =
  | { kind: 'customer'; session: CustomerSession }
  | { kind: 'demo'; profile: DemoProfile }

export type ProfilePanel = 'edit' | 'shipping' | 'payment' | 'logout' | SampleOrder

const panelTitles = {
  edit: 'Edit Profile',
  shipping: 'Shipping Address',
  payment: 'Payment Methods',
  logout: 'Log Out',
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

function ProfileEditForm({ panel, account, onClose }: {
  panel: 'edit' | 'shipping' | 'logout'
  account: ProfileAccount
  onClose: () => void
}) {
  const { establish, clear, refresh, updateDemoProfile } = useCustomerSession()
  const { pending, error, setError, run } = useAuthAction()
  const [addressChanged, setAddressChanged] = useState(false)
  const addressInputId = useId()
  const customer = account.kind === 'customer' ? account.session : null
  const demo = account.kind === 'demo' ? account.profile : null
  const shipping = customer?.addresses?.[0]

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
        setError(demo ? 'Enter your name and a valid email address.' : 'Enter your full name.')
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
        setError('Enter a delivery address and a valid phone number with 7–15 digits.')
        return
      }
      updateDemoProfile({ address, phone })
      onClose()
      return
    }

    const township = text(values, 'township')
    const city = text(values, 'city')
    if (!address || !township || !city) {
      setError('Enter a delivery address, township and city.')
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
          ...(shipping ? { addressId: shipping.id } : {}),
        },
      }),
      ({ session }) => { establish(session); onClose() },
      recover,
    )
  }

  return (
    <Frame title={panel === 'logout' && demo ? 'Exit Demo Profile' : panelTitles[panel]}
      onClose={() => { if (!pending) onClose() }}>
      <form className="account-form profile-dialog__form" onSubmit={onSubmit} aria-busy={pending}>
        <fieldset disabled={pending}>
          {panel === 'edit' && (
            <>
              <label>Full name<input name="name" autoComplete="name" defaultValue={customer?.user.name ?? demo?.name} required /></label>
              {demo ? (
                <label>Email<input name="email" type="email" autoComplete="email" defaultValue={demo.email} required /></label>
              ) : (
                <label>Verified phone number<input type="tel" value={customer?.user.phoneNumber ?? ''} readOnly /></label>
              )}
            </>
          )}
          {panel === 'shipping' && (
            <>
              {customer ? (
                <>
                  <label>Address label<input name="note" defaultValue={shipping?.note ?? 'Home'} /></label>
                  <label>Verified phone number<input type="tel" value={customer.user.phoneNumber} readOnly /></label>
                </>
              ) : (
                <label>Phone number<input name="phone" type="tel" autoComplete="tel" defaultValue={demo?.phone} required /></label>
              )}
              <div className="profile-dialog__field">
                <label htmlFor={addressInputId}>Delivery address</label>
                <textarea id={addressInputId} name="address" rows={3} autoComplete="street-address"
                  defaultValue={shipping?.address ?? demo?.address} required />
              </div>
              {customer && (
                <>
                  <label>Township<input name="township" autoComplete="address-level3" defaultValue={shipping?.township} required /></label>
                  <label>City<input name="city" autoComplete="address-level2" defaultValue={shipping?.city} required /></label>
                </>
              )}
              <p className="profile-dialog__hint">Saved delivery details prefill your demo checkout.</p>
            </>
          )}
          {panel === 'logout' && (
            <p className="profile-dialog__hint">
              {demo ? 'Exit the demo profile?' : 'Log out of your account?'} Your Cart and Favorites stay available as a guest.
            </p>
          )}
          <div className="profile-dialog__actions">
            {addressChanged ? (
              <button className="account-primary" type="button" onClick={() => { onClose(); refresh() }}>
                Reload shipping details
              </button>
            ) : (
              <button className="account-primary" type="submit">
                {pending ? 'Working…' : panel === 'logout' ? (demo ? 'Exit demo profile' : 'Confirm log out') : 'Save changes'}
              </button>
            )}
            <button className="account-secondary" type="button" onClick={onClose}>Cancel</button>
          </div>
        </fieldset>
        {error && <p className="account-error" role="alert">{error}</p>}
      </form>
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
    <Frame title={panel === 'payment' ? panelTitles.payment : 'Sample order details'} onClose={onClose}>
      {panel === 'payment' ? (
        <p className="profile-dialog__hint">Payment setup is part of live checkout. The current checkout is for testing.</p>
      ) : (
        <>
          <p className="profile-dialog__hint">Sample order #{panel.id} · {panel.date}</p>
          <p className="profile-order__status">{panel.status}</p>
          <ul className="profile-order__items">
            {panel.items.map(({ name, quantity }) => <li key={name}>{quantity} × {name}</li>)}
          </ul>
          <p className="profile-order__total">Total <strong>{formatCurrency(panel.total)}</strong></p>
        </>
      )}
      <div className="profile-dialog__actions">
        <button className="account-secondary" type="button" onClick={onClose}>Close</button>
      </div>
    </Frame>
  )
}
