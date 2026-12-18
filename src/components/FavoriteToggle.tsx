import type { ShoppingItem } from '../store/shoppingItems'
import { useShopping } from '../store/shoppingStore'
import FavoriteIcon from './FavoriteIcon'

export default function FavoriteToggle({
  product,
  className,
}: {
  product: ShoppingItem
  className: string
}) {
  const { favorites, ready, actions: { toggleFavorite } } = useShopping()
  const saved = favorites.some(({ id }) => id === product.id)

  return (
    <button
      className={className}
      type="button"
      aria-label={product.name + ' ကို သိမ်းမယ်'}
      aria-pressed={saved}
      disabled={!ready}
      onClick={() => toggleFavorite(product)}
    >
      <FavoriteIcon filled={saved} />
    </button>
  )
}
