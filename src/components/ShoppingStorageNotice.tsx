import { replaceInvalidShoppingData, retryShoppingStorage, useShopping } from '../store/shoppingStore'

export default function ShoppingStorageNotice() {
  const { storageIssue } = useShopping()
  if (!storageIssue) return null

  const message = storageIssue === 'invalid'
    ? 'Saved Cart and Favorites data could not be read. You can keep shopping in this tab.'
    : 'Cart and Favorites changes are temporary until browser storage is available.'

  return (
    <div className="shopping-notice">
      <p role="status">{message}</p>
      <div className="shopping-notice__actions">
        <button type="button" onClick={retryShoppingStorage}>Retry storage</button>
        {storageIssue === 'invalid' && (
          <button type="button" onClick={replaceInvalidShoppingData}>
            Replace saved data with this tab’s items
          </button>
        )}
      </div>
    </div>
  )
}
