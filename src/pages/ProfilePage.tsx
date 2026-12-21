import { type ReactNode, useState } from 'react'
import Link from '../components/StoreLink'
import { useCustomerSession, useProfileAccount } from '../auth/session'
import LoadingSpinner from '../components/LoadingSpinner'
import PageHeading from '../components/PageHeading'
import ProfileDialog, { type ProfilePanel } from '../components/ProfileDialogs'
import './ProfilePage.css'

const icons = {
  account: <><circle cx="12" cy="7" r="4" /><path d="M4 21v-2a8 8 0 0 1 16 0v2z" /></>,
  orders: <><circle cx="12" cy="12" r="9" /><path d="M12 6v6l4 2" /></>,
  address: <><path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z" /><circle cx="12" cy="10" r="2.5" /></>,
  logout: <><path d="M10 4H4v16h6m4-4 4-4-4-4m-6 4h10" /></>,
}

function MenuIcon({ name }: { name: keyof typeof icons }) {
  return (
    <span className="account-menu__icon"><svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24"
      fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{icons[name]}</svg></span>
  )
}

function MenuCard({ icon, title, children, to }: {
  icon: keyof typeof icons
  title: string
  children: ReactNode
  to: string
}) {
  return (
    <Link className="account-menu__card" to={to}>
      <MenuIcon name={icon} />
      <span className="account-menu__copy"><strong>{title}</strong><span>{children}</span></span>
      <svg className="account-menu__arrow" aria-hidden="true" width="20" height="20" viewBox="0 0 24 24"
        fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
        <path d="m9 5 7 7-7 7" />
      </svg>
    </Link>
  )
}

export default function ProfilePage() {
  const { checking, notice, refresh, startDemoProfile } = useCustomerSession()
  const account = useProfileAccount()
  const [panel, setPanel] = useState<ProfilePanel | null>(null)

  return (
    <section className="profile-page">
      {(checking || account) && (
        <header className="store-tab-header"><PageHeading title="မိမိအကောင့်" /></header>
      )}

      {checking ? <LoadingSpinner label="အကောင့် စစ်ဆေးနေပါတယ်…" />
        : account ? (
          <div className="account-menu">
            {account.kind === 'demo' && <p className="profile-summary__demo">စမ်းသပ်အကောင့်</p>}
            <MenuCard icon="account" title="မိမိအကောင့် အသေးစိတ်" to="/account-detail">
              အကောင့်နဲ့ ပတ်သက်တဲ့ အသေးစိတ် အချက်အလက်များ
            </MenuCard>
            <MenuCard icon="orders" title="မှာယူမှု အနှစ်ချုပ်" to="/order-history">
              မှာယူထားသော အမှာစာတွေရဲ့ အသေးစိတ် မှတ်တမ်းများ
            </MenuCard>
            <MenuCard icon="address" title="နေရပ် လိပ်စာ" to="/address">
              ပစ္စည်းများ ပို့ဆောင်ရမယ့် နေရပ်လိပ်စာ
            </MenuCard>
            <button className="account-menu__logout" type="button" onClick={() => setPanel('logout')}>
              <MenuIcon name="logout" />{account.kind === 'demo' ? 'စမ်းသပ်အကောင့်မှ ထွက်မယ်' : 'အကောင့်မှထွက်မယ်'}
            </button>
          </div>
        ) : (
          <div className="profile-welcome">
            <img className="profile-welcome__logo" src={import.meta.env.BASE_URL + 'komin-logo.jpg'} width="100" height="100" alt="" />
            <PageHeading title="Ko Min D.I.Y Store" />
            <p className="profile-welcome__description">
              သင်ရဲ့ D.I.Y လိုအပ်ချက်များအတွက် တစ်နေရာတည်းမှာ ရရှိနိုင်သော ဆိုင်မှ ကြိုဆိုပါတယ်ဗျ။
            </p>
            {notice && <p className="profile-welcome__notice" role="status">{notice}</p>}
            <div className="profile-welcome__actions">
              <Link className="account-primary" to="/login">အကောင့်ပြန်ဝင်မယ်</Link>
              <Link className="account-primary" to="/signup">အကောင့်အသစ်ဖွင့်မယ်</Link>
              <button className="account-secondary" type="button" onClick={startDemoProfile}>ဧည့်သည်အကောင့်နဲ့ဝင်မယ်</button>
              {notice && <button className="account-secondary" type="button" onClick={refresh}>ပြန်စစ်မယ်</button>}
            </div>
          </div>
        )}
      {panel && account && <ProfileDialog panel={panel} account={account} onClose={() => setPanel(null)} />}
    </section>
  )
}

