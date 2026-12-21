import { type FormEvent, useEffect, useId, useRef, useState } from 'react'
import Link from '../components/StoreLink'
import { authMessage, CustomerAuthError, customerRequest, type CustomerSession, type ShippingAddress } from '../auth/customerApi'
import { useCustomerSession } from '../auth/session'
import { useAuthAction } from '../auth/useAuthAction'
import LoadingSpinner from '../components/LoadingSpinner'

const detailIcons = {
  person: 'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2 M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
  phone: 'M5 3h4l2 5-3 2c1 3 3 5 6 6l2-3 5 2v4a2 2 0 0 1-2 2C10 21 3 14 3 5a2 2 0 0 1 2-2Z',
  city: 'M3 21h18M6 21V3h12v18M10 7h4m-4 4h4m-4 4h4',
  home: 'm3 10 9-7 9 7M5 9v12h14V9m-9 12v-6h4v6',
  pin: 'M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z M15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
  key: 'M21 8a5 5 0 0 1-6.7 4.7L7 20H3v-4l7.3-7.3A5 5 0 1 1 21 8Z M16 8h.01',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 10v7m4-7v7',
}

export function CheckoutDetailIcon({ icon }: { icon: keyof typeof detailIcons }) {
  return (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d={detailIcons[icon]} />
    </svg>
  )
}

type Location = { city: string; township: string }

export default function CheckoutAddressPage({ address: savedAddress, onClose, onSaved, backLabel = 'Checkout သို့ ပြန်မယ်' }: {
  address?: ShippingAddress
  onClose: () => void
  onSaved?: (id: string) => void
  backLabel?: string
}) {
  const titleId = useId()
  const { establish, clear } = useCustomerSession()
  const { error, pending, run, setError } = useAuthAction()
  const [locations, setLocations] = useState<Location[] | null>(null)
  const [loadError, setLoadError] = useState<CustomerAuthError | null>(null)
  const [loadAttempt, setLoadAttempt] = useState(0)
  const [city, setCity] = useState(savedAddress?.city ?? '')
  const [township, setTownship] = useState(savedAddress?.township ?? '')
  const [edited, setEdited] = useState(false)
  const [confirmCancel, setConfirmCancel] = useState(false)
  const resumeButton = useRef<HTMLButtonElement>(null)
  const backButton = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const request = new AbortController()
    void customerRequest<{ locations: Location[] }>('delivery-locations', { signal: request.signal })
      .then(({ locations }) => { if (!request.signal.aborted) setLocations(locations) })
      .catch((failure: unknown) => {
        if (!request.signal.aborted) {
          setLoadError(failure instanceof CustomerAuthError ? failure : new CustomerAuthError('unavailable'))
        }
      })
    return () => request.abort()
  }, [loadAttempt])

  useEffect(() => {
    if (confirmCancel) resumeButton.current?.focus()
  }, [confirmCancel])

  const options = savedAddress ? [...(locations ?? []), savedAddress] : locations ?? []
  const cities = [...new Set(options.map((location) => location.city))]
  const townships = [...new Set(options.filter((location) => location.city === city).map((location) => location.township))]
  const title = savedAddress ? 'လိပ်စာ ပြင်မယ်' : 'လိပ်စာအသစ် ထည့်မယ်'

  function cancel() {
    if (pending) return
    if (confirmCancel) {
      setConfirmCancel(false)
      backButton.current?.focus()
    } else if (edited) setConfirmCancel(true)
    else onClose()
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending || confirmCancel) return
    const form = event.currentTarget
    const fields = new FormData(form)
    const note = String(fields.get('note') ?? '').trim()
    const address = String(fields.get('address') ?? '').trim()
    const invalid = [
      { field: 'note', valid: note, message: 'လိပ်စာ နာမည်ထည့်ပေးပါ' },
      { field: 'address', valid: address, message: 'လိပ်စာ အတိအကျ ထည့်ပေးပါ' },
      { field: 'city', valid: cities.includes(city), message: 'မြို့ရွေးချယ်ပေးပါ' },
      { field: 'township', valid: townships.includes(township), message: 'မြို့နယ် ရွေးချယ်ပေးပါ' },
    ].find(({ valid }) => !valid)
    if (invalid) {
      setError(invalid.message)
      const field = form.elements.namedItem(invalid.field)
      if (field instanceof HTMLElement) field.focus()
      return
    }
    void run(
      (signal) => customerRequest<{ session: CustomerSession; addressId: string }>('shipping-address', {
        signal, body: {
          note, address, city, township,
          ...(savedAddress ? { addressId: savedAddress.id } : { create: 'true' }),
        },
      }),
      ({ session, addressId }) => {
        establish(session)
        onSaved?.(addressId)
        onClose()
      },
      (failure) => {
        if (!(failure instanceof CustomerAuthError) || failure.code !== 'session-required') return false
        clear()
        onClose()
        return true
      },
    )
  }

  return (
    <section className="checkout-address-page" aria-labelledby={titleId}>
      <header className="checkout-address-page__header">
        <button ref={backButton} className="checkout-page__back collection-page__back" type="button"
          disabled={pending} onClick={cancel} aria-label={backLabel}>
          <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5m7 7-7-7 7-7" /></svg>
        </button>
        <h1 id={titleId}>{title}</h1>
      </header>
      <form noValidate hidden={confirmCancel} aria-busy={pending} onSubmit={save}
        onChange={() => { setEdited(true); setError('') }}>
        <fieldset className="checkout-address-page__fields" disabled={pending}>
          <label className="checkout-address-page__field">
            <span><CheckoutDetailIcon icon="pin" />လိပ်စာ နာမည်</span>
            <input name="note" defaultValue={savedAddress?.note} placeholder="လိပ်စာ နာမည်ထည့်ပါ" required />
          </label>
          <label className="checkout-address-page__field">
            <span><CheckoutDetailIcon icon="pin" />ပို့ဆောင်ရန် လိပ်စာ အတိအကျ</span>
            <textarea name="address" rows={1} autoComplete="street-address" defaultValue={savedAddress?.address}
              placeholder="လိပ်စာ အတိအကျ ထည့်ပေးပါ" required />
          </label>
          <label className="checkout-address-page__field">
            <span id={titleId + "-city"}><CheckoutDetailIcon icon="city" />မြို့</span>
            <select name="city" aria-labelledby={titleId + "-city"} autoComplete="address-level2" required disabled={!cities.length} value={city}
              onChange={(event) => { setCity(event.target.value); setTownship('') }}>
              <option value="">မြို့ရွေးချယ်ပေးပါ</option>
              {cities.map((name) => <option key={name}>{name}</option>)}
            </select>
          </label>
          <label className="checkout-address-page__field">
            <span id={titleId + "-township"}><CheckoutDetailIcon icon="home" />မြို့နယ်</span>
            <select name="township" aria-labelledby={titleId + "-township"} autoComplete="address-level3" required disabled={!city} value={township}
              onChange={(event) => setTownship(event.target.value)}>
              <option value="">မြို့နယ် ရွေးချယ်ပေးပါ</option>
              {townships.map((name) => <option key={name}>{name}</option>)}
            </select>
          </label>
          {loadError?.code === 'session-required' ? (
            <div>
              <p role="alert">{authMessage(loadError)}</p>
              <Link className="account-secondary" to="/login" onClick={clear}>ပြန်လည်ဝင်ရောက်မယ်</Link>
            </div>
          ) : loadError ? (
            <div>
              <p role="alert">မြို့နဲ့ မြို့နယ် စာရင်း ဖတ်မရပါ။</p>
              <button className="account-secondary" type="button" onClick={() => {
                setLoadError(null)
                setLoadAttempt((count) => count + 1)
              }}>ပြန်ဖတ်မယ်</button>
            </div>
          ) : !locations ? <LoadingSpinner label="မြို့နဲ့ မြို့နယ် စာရင်း ဖတ်နေပါတယ်…" />
            : !cities.length && <p role="status">မြို့နဲ့ မြို့နယ် စာရင်း မရှိသေးပါ</p>}
          {error && <p className="checkout-submit-error" role="alert">{error}</p>}
        </fieldset>
        <div className="checkout-bottom-bar checkout-address-page__actions">
          <button className="checkout-bottom-bar__back" type="button" disabled={pending} onClick={cancel}>မလုပ်တော့ပါ</button>
          <button className="checkout-bottom-bar__primary" type="submit" disabled={pending || !cities.length}>
            {pending ? <LoadingSpinner label="သိမ်းနေပါတယ်…" inline /> : savedAddress ? 'သိမ်းမယ်' : title}
          </button>
        </div>
      </form>
      {confirmCancel && (
        <div className="checkout-address-page__confirm">
          <p>{savedAddress ? 'လိပ်စာ ပြင်တာကို ရပ်တန့်မလား။' : 'လိပ်စာအသစ် ထည့်တာကို ရပ်တန့်မလား။'}</p>
          <div className="checkout-bottom-bar checkout-address-page__actions">
            <button ref={resumeButton} className="checkout-bottom-bar__back" type="button" onClick={cancel}>ဆက်လုပ်မယ်</button>
            <button className="checkout-bottom-bar__primary" type="button" onClick={onClose}>ရပ်တန့်မယ်</button>
          </div>
        </div>
      )}
    </section>
  )
}
