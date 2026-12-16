import { Link } from 'react-router'
import CatalogImage from '../components/CatalogImage'
import PageHeading from '../components/PageHeading'
import RemoveItemButton from '../components/RemoveItemButton'
import { cartAmount } from '../store/shoppingItems'
import { dispatchShopping, useShopping } from '../store/shoppingStore'
import { formatCurrency } from '../utils/currency'

export default function CartPage() {
  const { cart } = useShopping()

  return (
    <section className="shopping-page">
      <header className="shopping-page__header">
        <PageHeading title="Shopping Cart" />
      </header>
      {cart.length ? (
        <>
          <ul className="shopping-list">
            {cart.map(({ id, name, image, price, quantity }) => (
              <li className="shopping-row" key={id}>
                <div className="shopping-row__product">
                  <div className="shopping-row__photo">
                    <CatalogImage src={image} sizes="100px" />
                  </div>
                  <div className="shopping-row__info">
                    <h2>{name}</h2>
                    <p>{formatCurrency(price)}</p>
                    <div className="shopping-quantity" role="group" aria-label={'Quantity for ' + name}>
                      <button
                        type="button"
                        aria-label={'Decrease quantity of ' + name}
                        disabled={quantity <= 1}
                        onClick={() => dispatchShopping({ type: 'quantity', id, change: -1 })}
                      >
                        <span aria-hidden="true">−</span>
                      </button>
                      <output aria-label={'Quantity of ' + name}>{quantity}</output>
                      <button
                        type="button"
                        aria-label={'Increase quantity of ' + name}
                        disabled={quantity === Number.MAX_SAFE_INTEGER}
                        onClick={() => dispatchShopping({ type: 'quantity', id, change: 1 })}
                      >
                        <span aria-hidden="true">+</span>
                      </button>
                    </div>
                  </div>
                </div>
                <RemoveItemButton
                  label={'Remove ' + name + ' from Cart'}
                  onClick={() => dispatchShopping({ type: 'remove-cart', id })}
                />
              </li>
            ))}
          </ul>
          <footer className="shopping-total">
            <p><span>Total</span><strong>{formatCurrency(cartAmount(cart))}</strong></p>
            <Link className="store-button shopping-total__checkout" to="/checkout">Proceed to Checkout</Link>
          </footer>
        </>
      ) : (
        <div className="shopping-empty">
          <svg aria-hidden="true" width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 8h14l1 12H4L5 8Z" />
            <path d="M9 10V7a3 3 0 0 1 6 0v3" />
          </svg>
          <p>Your cart is empty</p>
          <Link className="store-button" to="/">Continue shopping</Link>
        </div>
      )}
    </section>
  )
}
