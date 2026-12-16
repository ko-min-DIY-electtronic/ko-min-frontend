import { useState } from 'react'
import { Link } from 'react-router'
import { formatShippingAddress } from '../auth/customerApi'
import { useCustomerSession } from '../auth/session'
import FavoriteIcon from '../components/FavoriteIcon'
import PageHeading from '../components/PageHeading'
import ProfileDialog, { type ProfileAccount, type ProfilePanel } from '../components/ProfileDialogs'
import { sampleOrders } from '../data/sampleOrders'
import { useShopping } from '../store/shoppingStore'
import { formatCurrency } from '../utils/currency'
import './ProfilePage.css'

export default function ProfilePage() {
  const { favorites } = useShopping()
  const { checking, session, demoProfile, notice, refresh, startDemoProfile } = useCustomerSession()
  const [panel, setPanel] = useState<ProfilePanel | null>(null)
  const account: ProfileAccount | null = session
    ? { kind: 'customer', session }
    : demoProfile ? { kind: 'demo', profile: demoProfile } : null
  const name = session?.user.name ?? demoProfile?.name
  const shipping = session?.addresses?.[0]
  const address = shipping ? formatShippingAddress(shipping) : demoProfile?.address

  return (
    <section className="profile-page">
      <header className="profile-page__header">
        <PageHeading title="Profile" />
      </header>

      <div className="profile-summary">
        {checking ? (
          <p role="status">Checking session…</p>
        ) : account ? (
          <>
            <span className="profile-summary__avatar" aria-hidden="true">{name?.trim().slice(0, 1).toUpperCase()}</span>
            <div className="profile-summary__info">
              {account.kind === 'demo' && <p className="profile-summary__demo">Demo profile</p>}
              <h2>{name}</h2>
              <p>{session?.user.phoneNumber ?? demoProfile?.email}</p>
            </div>
            {account.kind === 'demo' && <Link className="account-secondary" to="/login">Log In</Link>}
          </>
        ) : (
          <div className="profile-summary__guest">
            <h2>Guest</h2>
            {notice && <p role="status">{notice}</p>}
            <div className="profile-account__actions">
              <Link className="account-primary" to="/login">Log In</Link>
              <Link className="account-secondary" to="/signup">Sign Up</Link>
              <button className="account-secondary" type="button" onClick={startDemoProfile}>Use demo profile</button>
              {notice && <button className="account-secondary" type="button" onClick={refresh}>Check session again</button>}
            </div>
          </div>
        )}
      </div>

      <section className="profile-section" aria-labelledby="profile-settings-title">
        <h2 id="profile-settings-title">Account Settings</h2>
        <div className="profile-menu">
          {!checking && account && (
            <>
              <button className="profile-menu__row" type="button" onClick={() => setPanel('edit')}>
                <span>Edit Profile</span><span aria-hidden="true">›</span>
              </button>
              <button className="profile-menu__row" type="button" aria-label="Shipping Address" onClick={() => setPanel('shipping')}>
                <span>
                  Shipping Address
                  {address && <small>{address}</small>}
                </span>
                <span aria-hidden="true">›</span>
              </button>
            </>
          )}
          <Link className="profile-menu__row" to="/favorites"
            aria-label={favorites.length ? 'Favorites, ' + favorites.length + ' saved' : 'Favorites'}>
            <span className="profile-menu__label"><FavoriteIcon /> Favorites</span>
            {favorites.length > 0 && <span className="shopping-profile-link__count">{favorites.length}</span>}
            <span aria-hidden="true">›</span>
          </Link>
          {!checking && account && (
            <button className="profile-menu__row" type="button" onClick={() => setPanel('payment')}>
              <span>Payment Methods</span><span aria-hidden="true">›</span>
            </button>
          )}
        </div>
      </section>

      {!checking && account && (
        <>
          <section className="profile-section" aria-labelledby="profile-orders-title">
            <h2 id="profile-orders-title">Sample orders</h2>
            <ul className="profile-orders">
              {sampleOrders.map((order) => (
                <li key={order.id}>
                  <button className="profile-order" type="button" onClick={() => setPanel(order)}
                    aria-label={'View sample order ' + order.id}>
                    <span className="profile-order__meta">
                      <span>Order · {order.date}</span>
                      <span className={order.status === 'Delivered' ? 'profile-order__status profile-order__status--delivered' : 'profile-order__status'}>
                        {order.status}
                      </span>
                    </span>
                    {order.items.map(({ name, quantity }) => <span key={name}>{quantity} × {name}</span>)}
                    <strong>{formatCurrency(order.total)}</strong>
                  </button>
                </li>
              ))}
            </ul>
          </section>
          <button className="account-secondary profile-page__logout" type="button" onClick={() => setPanel('logout')}>
            {account.kind === 'demo' ? 'Exit demo profile' : 'Log Out'}
          </button>
          {panel && <ProfileDialog panel={panel} account={account} onClose={() => setPanel(null)} />}
        </>
      )}
    </section>
  )
}
