import { useShopping } from '../store/shoppingStore'

export default function ShoppingStorageNotice() {
  const { storageIssue, actions: { replaceInvalidShoppingData, retryShoppingStorage } } = useShopping()
  if (!storageIssue) return null

  const message = storageIssue === 'invalid'
    ? 'သိမ်းဆည်းထားသော စျေးခြင်းနှင့် အကြိုက်ဆုံးများကို ဖတ်မရပါ။ ဤစာမျက်နှာတွင် ဆက်လက်ဝယ်ယူနိုင်ပါသည်။'
    : 'Browser storage မရနိုင်သေးသဖြင့် စျေးခြင်းနှင့် အကြိုက်ဆုံးများကို ယာယီသာ သိမ်းဆည်းထားပါမည်။'

  return (
    <div className="shopping-notice">
      <p role="status">{message}</p>
      <div className="shopping-notice__actions">
        <button type="button" onClick={retryShoppingStorage}>ပြန်စမ်းမယ်</button>
        {storageIssue === 'invalid' && (
          <button type="button" onClick={replaceInvalidShoppingData}>
            လက်ရှိစာရင်းဖြင့် အစားထိုးမယ်
          </button>
        )}
      </div>
    </div>
  )
}
