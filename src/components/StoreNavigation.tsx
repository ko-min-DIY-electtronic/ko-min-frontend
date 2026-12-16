import { NavLink } from 'react-router'
import { cartItemCount } from '../store/shoppingItems'
import { useShopping } from '../store/shoppingStore'

const tabs = [
  { to: '/', label: 'Home', icon: 'home' },
  { to: '/collection', label: 'Category', icon: 'category' },
  { to: '/search', label: 'Search', icon: 'search' },
  { to: '/cart', label: 'Cart', icon: 'cart' },
  { to: '/profile', label: 'Profile', icon: 'profile' },
] as const

const icons = {
  home: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="m15.5 8.5-2 5-5 2 2-5 5-2Z" />
    </>
  ),
  category: (
    <>
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
      <rect x="14" y="14" width="7" height="7" rx="1" />
    </>
  ),
  search: (
    <>
      <circle cx="10.5" cy="10.5" r="6" />
      <path d="m15 15 4.5 4.5" />
    </>
  ),
  cart: (
    <>
      <path d="M5 8h14l1 12H4L5 8Z" />
      <path d="M9 10V7a3 3 0 0 1 6 0v3" />
    </>
  ),
  profile: (
    <>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="9.5" r="2.5" />
      <path d="M6.5 19v-.5a5.5 5.5 0 0 1 11 0v.5" />
    </>
  ),
}

export default function StoreNavigation() {
  const { cart } = useShopping()
  const cartCount = cartItemCount(cart)

  return (
    <nav className="store-nav" aria-label="Main navigation">
      {tabs.map(({ to, label, icon }) => {
        const showCount = icon === 'cart' && cartCount > 0
        const itemLabel = cartCount === 1 ? 'item' : 'items'

        return (
          <NavLink
            key={to}
            to={to}
            end={icon !== 'category'}
            className="store-nav__link"
            aria-label={showCount ? 'Cart, ' + cartCount + ' ' + itemLabel : label}
          >
            <span className="store-nav__icon">
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                width="22"
                height="22"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                {icons[icon]}
              </svg>
              {showCount && (
                <span className="store-nav__badge" aria-hidden="true">
                  {cartCount > 99 ? '99+' : cartCount}
                </span>
              )}
            </span>
            <span className="store-nav__label">{label}</span>
          </NavLink>
        )
      })}
    </nav>
  )
}
