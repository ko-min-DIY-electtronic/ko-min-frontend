import Link from '../components/StoreLink'
import CatalogImage from '../components/CatalogImage'
import FavoriteIcon from '../components/FavoriteIcon'
import PageHeading from '../components/PageHeading'
import ProductLink from '../components/ProductLink'
import RemoveItemButton from '../components/RemoveItemButton'
import { useShopping } from '../store/shoppingStore'
import { formatCatalogCurrency } from '../utils/currency'

export default function FavoritesPage() {
  const { favorites, actions: { dispatchShopping } } = useShopping()

  return (
    <section className="shopping-page">
      <header className="shopping-page__header shopping-page__header--back">
        <Link className="collection-page__back" to="/cart" aria-label="စျေးခြင်းသို့ ပြန်မယ်">
          <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
            <path d="M19 12H5m7 7-7-7 7-7" />
          </svg>
        </Link>
        <PageHeading title="သိမ်းထားသော ပစ္စည်းများ" />
      </header>
      {favorites.length ? (
        <ul className="shopping-list">
          {favorites.map(({ id, name, brand, price, image }) => (
            <li className="shopping-row shopping-row--favorite" key={id}>
              <ProductLink className="shopping-row__product" productCode={id}>
                <div className="shopping-row__photo">
                  <CatalogImage src={image} sizes="100px" />
                </div>
                <div className="shopping-row__info">
                  <p className="shopping-row__brand">{brand || id}</p>
                  <h2>{name}</h2>
                  <p className="shopping-row__price">{formatCatalogCurrency(price)}</p>
                </div>
              </ProductLink>
              <div className="shopping-row__actions">
                <button
                  className="shopping-move"
                  type="button"
                  aria-label={name + ' ကို စျေးခြင်းထဲ ထည့်မယ်'}
                  onClick={() => dispatchShopping({ type: 'move-to-cart', id })}
                >
                  စျေးခြင်းထဲ ထည့်မယ်
                </button>
                <RemoveItemButton
                  label={name + ' ကို ဖယ်မယ်'}
                  onClick={() => dispatchShopping({ type: 'remove-favorite', id })}
                />
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <div className="shopping-empty">
          <FavoriteIcon filled />
          <p>သိမ်းထားသော ပစ္စည်း မရှိသေးပါ</p>
          <Link className="store-button" to="/">ပစ္စည်း ဆက်ကြည့်မယ်</Link>
        </div>
      )}
    </section>
  )
}
