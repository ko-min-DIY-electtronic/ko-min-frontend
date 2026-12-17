import { Link, useNavigate, useParams } from 'react-router'
import { formatShippingAddress } from '../auth/customerApi'
import { useCustomerSession, useProfileAccount } from '../auth/session'
import PageHeading from '../components/PageHeading'
import { ProfileEditForm } from '../components/ProfileDialogs'

function BackHeader({ title, to, label }: { title: string; to: string; label: string }) {
  return (
    <header className="collection-page__header">
      <Link className="collection-page__back" to={to} aria-label={label}>
        <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none"
          stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
          <path d="M19 12H5m7 7-7-7 7-7" />
        </svg>
      </Link>
      <PageHeading title={title} />
    </header>
  )
}

export function AccountDetailPage() {
  const account = useProfileAccount()
  const { checking } = useCustomerSession()
  const navigate = useNavigate()

  return (
    <section className="profile-page">
      <BackHeader title="မိမိအကောင့် အသေးစိတ်" to="/profile" label="မိမိအကောင့်သို့ ပြန်မယ်" />
      <div className="profile-summary checkout-form">
        {checking ? <p role="status">အကောင့် စစ်ဆေးနေပါတယ်…</p>
          : account ? <ProfileEditForm panel="edit" account={account} standalone onClose={() => { void navigate('/profile') }} />
          : <Link className="account-primary" to="/login">အကောင့်ဝင်မယ်</Link>}
      </div>
    </section>
  )
}

export function AddressListPage() {
  const account = useProfileAccount()
  const { checking } = useCustomerSession()
  const addresses = account?.kind === 'customer' ? account.session.addresses ?? [] : []

  return (
    <section className="profile-page">
      <BackHeader title="နေရပ် လိပ်စာ" to="/profile" label="မိမိအကောင့်သို့ ပြန်မယ်" />
      {checking ? <p role="status">လိပ်စာများ စစ်ဆေးနေပါတယ်…</p> : account ? (
        <>
          <ul className="account-records">
            {addresses.map((address) => (
              <li key={address.id}>
                <Link className="account-record" to={'/address/' + encodeURIComponent(address.id)}>
                  <strong>{address.note}</strong><span>{formatShippingAddress(address)}</span>
                </Link>
              </li>
            ))}
            {account.kind === 'demo' && account.profile.address && (
              <li><Link className="account-record" to="/address/new">
                <strong>စမ်းသပ်လိပ်စာ</strong><span>{account.profile.address}</span>
              </Link></li>
            )}
          </ul>
          {!addresses.length && !(account.kind === 'demo' && account.profile.address) && <p>သိမ်းထားတဲ့ လိပ်စာ မရှိသေးပါ</p>}
          <Link className="store-button" to="/address/new">လိပ်စာ ထည့်မယ်</Link>
        </>
      ) : <p><Link to="/login">အကောင့်ဝင်မယ်</Link></p>}
    </section>
  )
}

export function AddressEditPage() {
  const { addressId = '' } = useParams()
  const account = useProfileAccount()
  const { checking } = useCustomerSession()
  const navigate = useNavigate()
  const creating = addressId === 'new'
  const address = account?.kind === 'customer' ? account.session.addresses?.find(({ id }) => id === addressId) : null
  return (
    <section className="profile-page">
      <BackHeader title={creating ? 'လိပ်စာ ထည့်မယ်' : 'လိပ်စာ ပြင်မယ်'} to="/address" label="လိပ်စာစာရင်းသို့ ပြန်မယ်" />
      <div className="profile-summary checkout-form">
        {checking ? <p role="status">လိပ်စာ စစ်ဆေးနေပါတယ်…</p> : !account ? (
          <Link to="/login">အကောင့်ဝင်မယ်</Link>
        ) : creating || address ? (
          <ProfileEditForm key={addressId} panel="shipping" account={account} addressSelection={creating ? null : address}
            standalone onClose={() => { void navigate('/address', { replace: true }) }} />
        ) : <p role="status">လိပ်စာ မတွေ့ပါ</p>}
      </div>
    </section>
  )
}
