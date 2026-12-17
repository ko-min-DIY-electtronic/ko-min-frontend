import { Link } from 'react-router'
import CatalogImage from '../components/CatalogImage'
import PageHeading from '../components/PageHeading'
import RemoveItemButton from '../components/RemoveItemButton'
import { cartAmount, cartUnitPrice } from '../store/shoppingItems'
import { dispatchShopping, useShopping } from '../store/shoppingStore'
import { formatCatalogCurrency } from '../utils/currency'

export default function CartPage() {
  const { cart } = useShopping()

  return (
    <section className="shopping-page cart-page">
      <header className="shopping-page__header">
        <PageHeading title="စျေးခြင်း" />
      </header>
      {cart.length ? (
        <>
          <div className="cart-page__subheader">
            <h2>ပစ္စည်းများစာရင်း</h2><span>အမျိုးအစား {cart.length} ခု</span>
          </div>
          <ul className="shopping-list">
            {cart.map((item) => {
              const { id, name, image, quantity, stockLimit } = item
              return (
                <li className="shopping-row" key={id}>
                  <div className="shopping-row__product">
                    <div className="shopping-row__photo">
                      <CatalogImage src={image} sizes="100px" />
                    </div>
                    <div className="shopping-row__info">
                      <h2>{name}</h2>
                      <p>{formatCatalogCurrency(cartUnitPrice(item))} × {quantity} ခု</p>
                    <strong>{formatCatalogCurrency(cartUnitPrice(item) * quantity)}</strong>
                      <div className="shopping-quantity" role="group" aria-label={'ပစ္စည်းအရေအတွက် ' + name}>
                        <button
                          type="button"
                          aria-label={'အရေအတွက် လျှော့မယ် · ' + name}
                          disabled={quantity <= 1}
                          onClick={() => dispatchShopping({ type: 'quantity', id, change: -1 })}
                        >
                          <span aria-hidden="true">−</span>
                        </button>
                        <output aria-label={'အရေအတွက် · ' + name}>{quantity}</output>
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
                  </div>
                  <RemoveItemButton
                    label={name + ' ဖယ်မယ်'}
                    onClick={() => dispatchShopping({ type: 'remove-cart', id })}
                  />
                </li>
              )
            })}
          </ul>
          <footer className="shopping-total">
            <p><span>စုစုပေါင်း</span><strong>{formatCatalogCurrency(cartAmount(cart))}</strong></p>
            <Link className="store-button shopping-total__checkout" to="/terms-and-conditions">ပိုက်ဆံရှင်းမယ်</Link>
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
