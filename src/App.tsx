import { type ReactNode, useEffect, useRef, useState } from 'react'
import { BrowserRouter, Link, Outlet, Route, Routes, matchPath, type Location, useLocation } from 'react-router'
import SessionProvider from './auth/SessionProvider'
import PageHeading, { storeName } from './components/PageHeading'
import ShoppingStorageNotice from './components/ShoppingStorageNotice'
import StoreNavigation from './components/StoreNavigation'
import CartPage from './pages/CartPage'
import CatalogLayout from './pages/CatalogLayout'
import CategoriesPage from './pages/CategoriesPage'
import CheckoutPage from './pages/CheckoutPage'
import CollectionPage from './pages/CollectionPage'
import { CustomerAuthLayout, CustomerCredentialsPage, CustomerOtpPage } from './pages/CustomerAuth'
import FavoritesPage from './pages/FavoritesPage'
import HomePage from './pages/HomePage'
import ProductDetailPage from './pages/ProductDetailPage'
import ProfilePage from './pages/ProfilePage'
import SearchPage from './pages/SearchPage'
import './App.css'
import './Catalog.css'
import './Shopping.css'

const logo = import.meta.env.BASE_URL + 'komin-logo.png'
const navScrollThreshold = 12
const navVisibleAtTopDistance = 24

function StoreLayout() {
  const { pathname } = useLocation()
  const previousPathname = useRef(pathname)
  const main = useRef<HTMLElement>(null)
  const [navHidden, setNavHidden] = useState(false)

  useEffect(() => {
    if (previousPathname.current !== pathname) {
      previousPathname.current = pathname
      main.current?.focus({ preventScroll: true })
      window.scrollTo(0, 0)
    }
  }, [pathname])

  useEffect(() => {
    let scrollAnchor = Math.max(0, window.scrollY)
    let frame: number | undefined

    function updateNavigation() {
      frame = undefined
      const top = Math.max(0, window.scrollY)
      const distance = top - scrollAnchor
      const nearTop = top <= navVisibleAtTopDistance
      if (!nearTop && Math.abs(distance) < navScrollThreshold) return

      scrollAnchor = top
      setNavHidden(!nearTop && distance > 0)
    }

    function onScroll() {
      frame ??= window.requestAnimationFrame(updateNavigation)
    }

    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      if (frame !== undefined) window.cancelAnimationFrame(frame)
    }
  }, [])

  return (
    <>
      <a className="skip-link" href="#main-content">Skip to content</a>
      <header className="store-header" data-nav-hidden={navHidden || undefined}>
        <div className="store-header__inner">
          <Link className="store-brand" to="/" aria-label={storeName + ' home'}>
            <img src={logo} width="36" height="36" alt="" />
            <span>{storeName}</span>
          </Link>
          <StoreNavigation />
        </div>
      </header>
      <main id="main-content" className="store-main" tabIndex={-1} ref={main}>
        <ShoppingStorageNotice />
        <Outlet />
      </main>
    </>
  )
}

function StorePage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="store-page">
      <PageHeading title={title} />
      {children}
    </section>
  )
}

function NotFoundPage() {
  return (
    <StorePage title="Page not found">
      <p>Check the address or return to the store homepage.</p>
      <Link className="store-button" to="/">Back to Home</Link>
    </StorePage>
  )
}

function StoreRoutes() {
  const location = useLocation()
  const [initialKey] = useState(location.key)
  const state = location.state as { backgroundLocation?: Location } | null
  const background = location.key !== initialKey && matchPath('/product/:productCode', location.pathname)
    ? state?.backgroundLocation
    : undefined

  return (
    <>
      <Routes location={background ?? location}>
        <Route element={<StoreLayout />}>
          <Route element={<CatalogLayout />}>
            <Route index element={<HomePage />} />
            <Route path="collection" element={<CategoriesPage />} />
            <Route path="collection/:category" element={<CollectionPage />} />
            <Route path="search" element={<SearchPage />} />
          </Route>
          <Route path="product/:productCode" element={<ProductDetailPage />} />
          <Route path="cart" element={<CartPage />} />
          <Route path="favorites" element={<FavoritesPage />} />
          <Route path="profile" element={<ProfilePage />} />
          <Route path="checkout" element={<CheckoutPage />} />
          <Route element={<CustomerAuthLayout />}>
            <Route path="login" element={<CustomerCredentialsPage key="login" mode="login" />} />
            <Route path="signup" element={<CustomerCredentialsPage key="signup" mode="signup" />} />
            <Route path="forgot-password" element={<CustomerCredentialsPage key="forgot" mode="forgot" />} />
            <Route path="verify-otp" element={<CustomerOtpPage key="verify" kind="signup" />} />
            <Route path="reset-password" element={<CustomerOtpPage key="reset" kind="reset" />} />
          </Route>
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
      {background && (
        <Routes>
          <Route path="product/:productCode" element={<ProductDetailPage overlay />} />
        </Routes>
      )}
    </>
  )
}

export default function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <SessionProvider>
        <StoreRoutes />
      </SessionProvider>
    </BrowserRouter>
  )
}
