import { NavLink } from 'react-router'
import { shouldCrossfadePage } from '../utils/shouldCrossfadePage'
import { cartItemCount } from '../store/shoppingItems'
import { useShopping } from '../store/shoppingStore'

const tabs = [
  { to: '/', label: 'ပင်မ', icon: 'home' },
  { to: '/collection', label: 'အမျိုးအစားများ', icon: 'category' },
  { to: '/search', label: 'ရှာမည်', icon: 'search' },
  { to: '/cart', label: 'စျေးခြင်း', icon: 'cart' },
  { to: '/profile', label: 'မိမိအကောင့်', icon: 'profile' },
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
      <path d="M3 10h18l-2 10H5L3 10Zm4 0 5-7 5 7" />
      <circle cx="12" cy="15" r="1.5" />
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

const mobileIcons = {
  home: {
    inactive: <path d="M2 11 12 2l10 9M5 9v12h4.5v-6.5h5V21H19V9" />,
    active: <path fill="currentColor" stroke="none" d="M1.5 11.1 12 1.5l10.5 9.6-1.4 1.5L12 4.4l-9.1 8.2zm3.5.4 7-6.3 7 6.3v9.3c0 .7-.5 1.2-1.2 1.2h-3.6v-6h-4.4v6H6.2C5.5 22 5 21.5 5 20.8z" />,
  },
  category: {
    inactive: icons.category,
    active: <g fill="currentColor">{icons.category}</g>,
  },
  search: {
    inactive: icons.search,
    active: <g strokeWidth="2.3">{icons.search}</g>,
  },
  cart: {
    inactive: icons.cart,
    active: (
      <>
        <path d="m7 10 5-7 5 7" />
        <path fill="currentColor" fillRule="evenodd" stroke="none" d="M2.7 9h18.6a1 1 0 0 1 .9 1.3L19 20a1.5 1.5 0 0 1-1.4 1H6.4A1.5 1.5 0 0 1 5 20l-3.2-9.7A1 1 0 0 1 2.7 9Zm9.3 8.2a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z" />
      </>
    ),
  },
  profile: {
    inactive: (
      <>
        <circle cx="12" cy="7" r="4" />
        <path d="M3.8 21a8.2 8.2 0 0 1 16.4 0Z" />
      </>
    ),
    active: (
      <g fill="currentColor" stroke="none">
        <circle cx="12" cy="7" r="4.5" />
        <path d="M3.4 21a8.6 8.6 0 0 1 17.2 0c0 .6-.4 1-1 1H4.4c-.6 0-1-.4-1-1Z" />
      </g>
    ),
  },
}

export default function StoreNavigation() {
  const { cart } = useShopping()
  const cartCount = cartItemCount(cart)

  return (
    <nav className="store-nav" aria-label="အဓိက လမ်းညွှန်">
      {tabs.map(({ to, label, icon }) => {
        const showCount = icon === 'cart' && cartCount > 0

        return (
          <NavLink
            key={to}
            to={to}
            viewTransition={shouldCrossfadePage()}
            end={icon !== 'category'}
            className="store-nav__link"
            aria-label={showCount ? label + '၊ ပစ္စည်း ' + cartCount + ' ခု' : label}
          >
            <span className="store-nav__icon">
              <svg
                className="store-nav__desktop-icon"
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
              <svg
                className="store-nav__mobile-icon"
                aria-hidden="true"
                viewBox="0 0 24 24"
                width="24"
                height="24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <g className="store-nav__icon-inactive">{mobileIcons[icon].inactive}</g>
                <g className="store-nav__icon-active">{mobileIcons[icon].active}</g>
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
