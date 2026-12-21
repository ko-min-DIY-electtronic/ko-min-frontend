import Link from '../components/StoreLink'
import CatalogImage from '../components/CatalogImage'
import FavoriteIcon from '../components/FavoriteIcon'
import PageHeading from '../components/PageHeading'
import { cartAmount, cartUnitPrice } from '../store/shoppingItems'
import { useShopping } from '../store/shoppingStore'
import { formatCatalogCurrency } from '../utils/currency'

export default function CartPage() {
  const { cart, favorites, actions: { dispatchShopping } } = useShopping()

  return (
    <section className="shopping-page cart-page">
      <header className="store-tab-header shopping-page__header">
        <PageHeading title="စျေးခြင်း" />
        <Link className="cart-page__favorites" to="/favorites" aria-label="သိမ်းထားသော ပစ္စည်းများ">
          <FavoriteIcon />
          <span className="cart-page__favorites-label">သိမ်းထားသော ပစ္စည်းများ</span>
          {favorites.length > 0 && <span className="cart-page__favorites-count" aria-hidden="true">{favorites.length}</span>}
        </Link>
      </header>
      {cart.length ? (
        <>
          <div className="cart-page__subheader">
            <h2>ပစ္စည်းများစာရင်း</h2><span>အရေအတွက် {cart.length} ခု</span>
          </div>
          <ul className="shopping-list">
            {cart.map((item) => {
              const { id, name, image, quantity, stockLimit } = item
              const unitPrice = cartUnitPrice(item)
              return (
                <li className="shopping-row shopping-row__product" key={id}>
                  <div className="shopping-row__photo">
                    <CatalogImage src={image} sizes="80px" />
                  </div>
                  <div className="shopping-row__info">
                    <div className="cart-page__item-details">
                      <div>
                        <h2>{name}</h2>
                        <p>{formatCatalogCurrency(unitPrice)}</p>
                      </div>
                      <strong>{formatCatalogCurrency(unitPrice * quantity)}</strong>
                    </div>
                    <div className="shopping-quantity" role="group" aria-label={'ပစ္စည်းအရေအတွက် ' + name}>
                      <button
                        type="button"
                        aria-label={quantity === 1 ? name + ' ဖယ်မယ်' : 'အရေအတွက် လျှော့မယ် · ' + name}
                        onClick={() => dispatchShopping({ type: 'quantity', id, change: -1 })}
                      >
                        <span aria-hidden="true">−</span>
                      </button>
                      <output aria-label={'အရေအတွက် · ' + name}>{quantity} ခု</output>
                      <button
                        type="button"
                        aria-label={'အရေအတွက် တိုးမယ် · ' + name}
                        disabled={quantity >= (stockLimit ?? Number.MAX_SAFE_INTEGER)}
                        onClick={() => dispatchShopping({ type: 'quantity', id, change: 1 })}
                      >
                        <span aria-hidden="true">+</span>
                      </button>
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>
          <footer className="shopping-total">
            <p><span>စုစုပေါင်း</span><strong>{formatCatalogCurrency(cartAmount(cart))}</strong></p>
            <div className="cart-page__checkout">
              <Link className="store-button shopping-total__checkout" to="/terms-and-conditions">ပိုက်ဆံရှင်းမယ်</Link>
            </div>
          </footer>
        </>
      ) : (
        <div className="shopping-empty">
          <svg aria-hidden="true" width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 8h14l1 12H4L5 8Z" />
            <path d="M9 10V7a3 3 0 0 1 6 0v3" />
          </svg>
          <p>စျေးခြင်းထဲ ပစ္စည်း မရှိသေးပါ</p>
          <Link className="store-button" to="/">ပစ္စည်း ဆက်ကြည့်မယ်</Link>
        </div>
      )}
    </section>
  )
}
