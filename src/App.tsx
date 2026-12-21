import { type ReactNode, useEffect, useRef, useState } from 'react'
import { BrowserRouter, Link, Navigate, Outlet, Route, Routes, matchPath, useLocation, useNavigationType } from 'react-router'
import SessionProvider from './auth/SessionProvider'
import PageHeading from './components/PageHeading'
import ShoppingStorageNotice from './components/ShoppingStorageNotice'
import StoreNavigation from './components/StoreNavigation'
import CartPage from './pages/CartPage'
import { BannerPage, NewArrivalsPage, TagSectionPage } from './pages/CatalogSections'
import CatalogLayout from './pages/CatalogLayout'
import CategoriesPage from './pages/CategoriesPage'
import CheckoutPage, { TermsPage } from './pages/CheckoutPage'
import CollectionPage from './pages/CollectionPage'
import { CustomerAuthLayout, CustomerCredentialsPage } from './pages/CustomerAuth'
import FavoritesPage from './pages/FavoritesPage'
import HomePage from './pages/HomePage'
import ProductDetailPage from './pages/ProductDetailPage'
import ProfilePage from './pages/ProfilePage'
import { AccountDetailPage, AddressEditPage, AddressListPage } from './pages/AccountPages'
import { ChatPage, OrderDetailPage, OrderHistoryPage } from './pages/CustomerActivityPages'
import SearchPage, { SearchResultsPage } from './pages/SearchPage'
import { restoreProductLink } from './utils/productReturn'
import './App.css'
import './Catalog.css'
import './Shopping.css'

const logo = import.meta.env.BASE_URL + 'komin-logo.jpg'
const navScrollThreshold = 12
const navVisibleAtTopDistance = 24

function StoreLayout() {
  const { pathname, key } = useLocation()
  const navigationType = useNavigationType()
  const previousPathname = useRef(pathname)
  const storeTab = ['/', '/collection', '/search', '/cart', '/profile'].includes(pathname.replace(/\/$/, '') || '/')
  const standalonePage = ['/login', '/signup', '/search-results', '/checkout', '/checkout/add-address', '/order-success', '/terms-and-conditions', '/account-detail', '/address', '/order-history', '/chat', '/favorites', '/new-arrivals'].includes(pathname)
    || ['/product/:productCode', '/address/:addressId', '/order-detail/:orderId', '/banner/:id', '/section/:tag'].some((pattern) => matchPath(pattern, pathname))
  const main = useRef<HTMLElement>(null)
  const [navHidden, setNavHidden] = useState(false)

  useEffect(() => {
    if (previousPathname.current !== pathname) {
      previousPathname.current = pathname
      main.current?.focus({ preventScroll: true })
      if (navigationType === 'POP') {
        const cancelRestore = restoreProductLink(key, main.current)
        if (cancelRestore) return cancelRestore
      }
      window.scrollTo(0, 0)
    }
  }, [pathname, key, navigationType])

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
      <a className="skip-link" href="#main-content">အကြောင်းအရာသို့ သွားမယ်</a>
      <header className="store-header" data-nav-hidden={navHidden || undefined} data-standalone-page={standalonePage || undefined}
        data-store-tab={storeTab || undefined}>
        <div className="store-header__inner">
          <Link className="store-brand" to="/" aria-label="ကိုမင်း D.I.Y ပင်မ">
            <img src={logo} width="36" height="36" alt="" />
            <span>ကိုမင်း D.I.Y ပစ္စည်းများ</span>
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
    <StorePage title="စာမျက်နှာ မတွေ့ပါ">
      <p>လိပ်စာကို ပြန်စစ်ပါ သို့မဟုတ် ပင်မစာမျက်နှာသို့ ပြန်သွားပါ။</p>
      <Link className="store-button" to="/">ပင်မသို့ ပြန်သွားမယ်</Link>
    </StorePage>
  )
}

function StoreRoutes() {
  return (
    <Routes>
      <Route element={<StoreLayout />}>
        <Route element={<CatalogLayout />}>
          <Route index element={<HomePage />} />
          <Route path="collection" element={<CategoriesPage />} />
          <Route path="collection/:category" element={<CollectionPage />} />
          <Route path="search" element={<SearchPage />} />
          <Route path="search-results" element={<SearchResultsPage />} />
          <Route path="banner/:id" element={<BannerPage />} />
          <Route path="section/:tag" element={<TagSectionPage />} />
          <Route path="new-arrivals" element={<NewArrivalsPage />} />
        </Route>
        <Route path="product/:productCode" element={<ProductDetailPage />} />
        <Route path="cart" element={<CartPage />} />
        <Route path="favorites" element={<FavoritesPage />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="order-history" element={<OrderHistoryPage />} />
        <Route path="order-detail/:orderId" element={<OrderDetailPage />} />
        <Route path="chat" element={<ChatPage />} />
        <Route path="account-detail" element={<AccountDetailPage />} />
        <Route path="address" element={<AddressListPage />} />
        <Route path="address/:addressId" element={<AddressEditPage />} />
        <Route path="terms-and-conditions" element={<TermsPage />} />
        {/* Keep the verified result in memory across the success redirect. */}
        <Route element={<CheckoutPage />}>
          <Route path="checkout" element={null} />
          <Route path="checkout/add-address" element={null} />
          <Route path="order-success" element={null} />
        </Route>
        <Route path="kpay-success" element={<Navigate to="/checkout" state={{ kbzpayReturn: true }} replace />} />
        <Route path="payment_result" element={<Navigate to="/kpay-success" replace />} />
        <Route element={<CustomerAuthLayout />}>
          <Route path="login" element={<CustomerCredentialsPage key="login" mode="login" />} />
          <Route path="signup" element={<CustomerCredentialsPage key="signup" mode="signup" />} />
        </Route>
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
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
