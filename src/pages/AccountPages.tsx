import { type ReactNode, useId, useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import Link from '../components/StoreLink'
import { CustomerAuthError, customerRequest, formatShippingAddress, type CustomerSession, type ShippingAddress } from '../auth/customerApi'
import { useCustomerSession, useProfileAccount } from '../auth/session'
import { useAuthAction } from '../auth/useAuthAction'
import LoadingSpinner from '../components/LoadingSpinner'
import ModalDialog from '../components/ModalDialog'
import PageHeading from '../components/PageHeading'
import ProfileDialog, { ProfileEditForm } from '../components/ProfileDialogs'
import AccountSecurityDialog from './AccountSecurityDialog'
import CheckoutAddressPage, { CheckoutDetailIcon } from './CheckoutAddressDialog'
import './AccountPages.css'

function BackHeader({ title, to, label, action }: {
  title: string
  to: string
  label: string
  action?: ReactNode
}) {
  return (
    <header className="account-management__header">
      <Link className="collection-page__back" to={to} aria-label={label}>
        <svg aria-hidden="true" width="23" height="23" viewBox="0 0 24 24" fill="none"
          stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M19 12H5m7 7-7-7 7-7" />
        </svg>
      </Link>
      <PageHeading title={title} />
      {action}
    </header>
  )
}

function AccountDetailCard({ title, value, icon, action, onEdit }: {
  title: string
  value: string
  icon: 'person' | 'phone' | 'key'
  action: string
  onEdit?: () => void
}) {
  return (
    <li className="account-detail-card">
      <div>
        <h2><CheckoutDetailIcon icon={icon} />{title}</h2>
        <p>{value}</p>
      </div>
      {onEdit && (
        <button type="button" className="account-management__action account-detail-card__action"
          aria-label={action.startsWith(title) ? action : title + ' ' + action} onClick={onEdit}>{action}</button>
      )}
    </li>
  )
}

export function AccountDetailPage() {
  const account = useProfileAccount()
  const { checking } = useCustomerSession()
  const [panel, setPanel] = useState<'name' | 'phone' | 'password' | null>(null)
  const [notice, setNotice] = useState('')
  const user = account?.kind === 'customer' ? account.session.user : account?.profile
  const isCustomer = account?.kind === 'customer'

  function open(next: 'name' | 'phone' | 'password') {
    setNotice('')
    setPanel(next)
  }

  return (
    <section className="account-management">
      <BackHeader title="မိမိအကောင့် အသေးစိတ်" to="/profile" label="မိမိအကောင့်သို့ ပြန်မယ်" />
      <div className="account-management__content">
        {checking ? <LoadingSpinner label="အကောင့် စစ်ဆေးနေပါတယ်…" />
          : account && user ? (
            <ul className="account-management__list account-detail-list">
              <AccountDetailCard title="နာမည်" value={user.name} icon="person" action="ပြင်မယ်" onEdit={() => open('name')} />
              <AccountDetailCard title="ဖုန်းနံပါတ်" value={'phoneNumber' in user ? user.phoneNumber : user.phone || '—'}
                icon="phone" action="ပြင်မယ်" onEdit={isCustomer ? () => open('phone') : undefined} />
              {isCustomer && <AccountDetailCard title="လျှို့ဝှက်နံပါတ်" value="*******" icon="key"
                action="လျှို့ဝှက်နံပါတ်ပြောင်းမယ်" onEdit={() => open('password')} />}
            </ul>
          ) : <Link className="account-primary" to="/login">အကောင့်ဝင်မယ်</Link>}
        {notice && <p role="status" className="account-management__notice">{notice}</p>}
      </div>
      {account && panel === 'name' && <ProfileDialog panel="edit" account={account} onClose={() => setPanel(null)} />}
      {isCustomer && (panel === 'phone' || panel === 'password') && (
        <AccountSecurityDialog mode={panel} onClose={() => setPanel(null)} onSaved={(message) => {
          setNotice(message)
          setPanel(null)
        }} />
      )}
    </section>
  )
}

function DeleteAddressDialog({ address, onClose }: { address: ShippingAddress; onClose: () => void }) {
  const titleId = useId()
  const { establish, clear, refresh } = useCustomerSession()
  const { pending, error, run } = useAuthAction()

  function remove() {
    void run(
      (signal) => customerRequest<{ session: CustomerSession }>('delete-address', { signal, body: { addressId: address.id } }),
      ({ session }) => { establish(session); onClose() },
      (failure) => {
        if (!(failure instanceof CustomerAuthError)) return false
        if (failure.code === 'session-required') clear()
        else if (failure.code === 'address-unavailable') refresh()
        else return false
        onClose()
        return true
      },
    )
  }

  return (
    <ModalDialog className="profile-dialog" titleId={titleId} onClose={() => { if (!pending) onClose() }}>
      <h2 id={titleId}>လိပ်စာ ဖျက်မယ်</h2>
      <p className="profile-dialog__hint">{address.note} · {formatShippingAddress(address)}</p>
      {error && <p className="account-error" role="alert">{error}</p>}
      <div className="profile-dialog__actions">
        <button className="account-secondary" type="button" disabled={pending} onClick={onClose} autoFocus>မဖျက်ပါ</button>
        <button className="account-management__action account-management__action--delete" type="button"
          disabled={pending} onClick={remove}>{pending ? 'ဖျက်နေပါတယ်…' : 'ဖျက်မယ်'}</button>
      </div>
    </ModalDialog>
  )
}

export function AddressListPage() {
  const account = useProfileAccount()
  const { checking } = useCustomerSession()
  const [deleting, setDeleting] = useState<ShippingAddress | null>(null)
  const addresses = account?.kind === 'customer' ? account.session.addresses ?? [] : []
  const demoAddress = account?.kind === 'demo' ? account.profile.address : ''

  return (
    <section className="account-management">
      <BackHeader title="နေရပ် လိပ်စာ" to="/profile" label="မိမိအကောင့်သို့ ပြန်မယ်"
        action={account && <Link className="account-management__action account-management__add" to="/address/new">လိပ်စာ အသစ်ထည့်မယ်</Link>} />
      <div className="account-management__content">
        {checking ? <LoadingSpinner label="လိပ်စာများ စစ်ဆေးနေပါတယ်…" /> : account ? (
          <>
            <ul className="account-management__list saved-address-list">
              {addresses.map((address) => (
                <li className="saved-address-card" key={address.id}>
                  <span className="saved-address-card__icon"><CheckoutDetailIcon icon="pin" /></span>
                  <div className="saved-address-card__info">
                    <strong>{address.note}</strong><span>{formatShippingAddress(address)}</span>
                  </div>
                  <div className="saved-address-card__actions">
                    <Link className="account-management__action" to={'/address/' + encodeURIComponent(address.id)}
                      aria-label={address.note + ' လိပ်စာ ပြင်မယ်'}>ပြင်မယ်</Link>
                    <button className="account-management__action account-management__action--delete"
                      type="button" aria-label={address.note + ' လိပ်စာ ဖျက်မယ်'} onClick={() => setDeleting(address)}>
                      <CheckoutDetailIcon icon="trash" />
                    </button>
                  </div>
                </li>
              ))}
              {demoAddress && (
                <li className="saved-address-card">
                  <span className="saved-address-card__icon"><CheckoutDetailIcon icon="pin" /></span>
                  <div className="saved-address-card__info"><strong>စမ်းသပ်လိပ်စာ</strong><span>{demoAddress}</span></div>
                  <Link className="account-management__action" to="/address/new">ပြင်မယ်</Link>
                </li>
              )}
            </ul>
            {!addresses.length && !demoAddress && <p className="account-management__notice">သိမ်းထားတဲ့ လိပ်စာ မရှိသေးပါ</p>}
          </>
        ) : <Link className="account-primary" to="/login">အကောင့်ဝင်မယ်</Link>}
      </div>
      {deleting && <DeleteAddressDialog address={deleting} onClose={() => setDeleting(null)} />}
    </section>
  )
}

export function AddressEditPage() {
  const { addressId = '' } = useParams()
  const account = useProfileAccount()
  const { checking } = useCustomerSession()
  const navigate = useNavigate()
  const creating = addressId === 'new'
  const address = account?.kind === 'customer' ? account.session.addresses?.find(({ id }) => id === addressId) : undefined
  const close = () => { void navigate('/address', { replace: true }) }

  if (account?.kind === 'customer' && (creating || address)) {
    return <CheckoutAddressPage key={addressId} address={address} onClose={close} backLabel="လိပ်စာစာရင်းသို့ ပြန်မယ်" />
  }

  return (
    <section className="account-management">
      <BackHeader title={creating ? 'လိပ်စာအသစ် ထည့်မယ်' : 'လိပ်စာ ပြင်မယ်'} to="/address" label="လိပ်စာစာရင်းသို့ ပြန်မယ်" />
      <div className="account-management__content">
        {checking ? <LoadingSpinner label="လိပ်စာ စစ်ဆေးနေပါတယ်…" /> : !account ? (
          <Link className="account-primary" to="/login">အကောင့်ဝင်မယ်</Link>
        ) : account.kind === 'demo' && creating ? (
          <ProfileEditForm panel="shipping" account={account} standalone onClose={close} />
        ) : <p role="status">လိပ်စာ မတွေ့ပါ</p>}
      </div>
    </section>
  )
}
