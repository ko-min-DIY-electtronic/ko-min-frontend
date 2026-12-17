import { type ReactNode, useState } from 'react'
import { Link } from 'react-router'
import { useCustomerSession, useProfileAccount } from '../auth/session'
import FavoriteIcon from '../components/FavoriteIcon'
import PageHeading from '../components/PageHeading'
import ProfileDialog, { type ProfilePanel } from '../components/ProfileDialogs'
import { useShopping } from '../store/shoppingStore'
import './ProfilePage.css'

const icons = {
  account: <><circle cx="12" cy="7" r="4" /><path d="M4 21v-2a8 8 0 0 1 16 0v2z" /></>,
  orders: <><circle cx="12" cy="12" r="9" /><path d="M12 6v6l4 2" /></>,
  address: <><path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z" /><circle cx="12" cy="10" r="2.5" /></>,
  chat: <><path d="M4 5h16v11H9l-5 4z" /><path d="M8 10h1m3 0h1m3 0h1" /></>,
  logout: <><path d="M10 4H4v16h6m4-4 4-4-4-4m-6 4h10" /></>,
}

function MenuIcon({ name }: { name: keyof typeof icons }) {
  return (
    <span className="account-menu__icon"><svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24"
      fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{icons[name]}</svg></span>
  )
}

function MenuCard({ icon, title, children, action }: {
  icon: keyof typeof icons
  title: string
  children: ReactNode
  action: { to: string } | { onClick: () => void }
}) {
  const content = (
    <>
      <MenuIcon name={icon} />
      <span className="account-menu__copy"><strong>{title}</strong><span>{children}</span></span>
      <span className="account-menu__arrow" aria-hidden="true">›</span>
    </>
  )
  return 'to' in action
    ? <Link className="account-menu__card" to={action.to}>{content}</Link>
    : <button className="account-menu__card" type="button" onClick={action.onClick}>{content}</button>
}

export default function ProfilePage() {
  const { favorites } = useShopping()
  const { checking, notice, refresh, startDemoProfile } = useCustomerSession()
  const account = useProfileAccount()
  const [panel, setPanel] = useState<ProfilePanel | null>(null)

  return (
    <section className="profile-page">
      <header className="profile-page__header"><PageHeading title="မိမိအကောင့်" /></header>

      {checking ? <p role="status">အကောင့် စစ်ဆေးနေပါတယ်…</p>
        : account ? (
          <div className="account-menu">
            {account.kind === 'demo' && <p className="profile-summary__demo">စမ်းသပ်အကောင့်</p>}
            <MenuCard icon="account" title="မိမိအကောင့် အသေးစိတ်" action={{ to: '/account-detail' }}>
              အကောင့်နဲ့ ပတ်သက်တဲ့ အချက်အလက်များ
            </MenuCard>
            <MenuCard icon="orders" title="မှာယူမှု အနှစ်ချုပ်" action={{ to: '/order-history' }}>
              မှာယူထားသော အမှာစာများ ကြည့်မယ်
            </MenuCard>
            <MenuCard icon="address" title="နေရပ် လိပ်စာ" action={{ to: '/address' }}>
              ပစ္စည်းများ ပို့ဆောင်ရမယ့် နေရပ်လိပ်စာ
            </MenuCard>
            <MenuCard icon="chat" title="Chat" action={{ to: '/chat' }}>ဖောက်သည်ဝန်ဆောင်မှု</MenuCard>
            <button className="account-menu__logout" type="button" onClick={() => setPanel('logout')}>
              <MenuIcon name="logout" />{account.kind === 'demo' ? 'စမ်းသပ်အကောင့်မှ ထွက်မယ်' : 'အကောင့်မှထွက်မယ်'}
            </button>
          </div>
        ) : (
          <div className="profile-summary profile-summary__guest">
            <h2>အကောင့်ဝင်ပါ</h2>
            <p>မိမိအကောင့် အချက်အလက်များကို ကြည့်ရန် အကောင့်ဝင်ပါ။</p>
            {notice && <p role="status">{notice}</p>}
            <div className="profile-account__actions">
              <Link className="account-primary" to="/login">အကောင့်ဝင်မယ်</Link>
              <Link className="account-secondary" to="/signup">အကောင့်ဖွင့်မယ်</Link>
              <button className="account-secondary" type="button" onClick={startDemoProfile}>စမ်းသပ်အကောင့် သုံးမယ်</button>
              {notice && <button className="account-secondary" type="button" onClick={refresh}>ပြန်စစ်မယ်</button>}
            </div>
          </div>
        )}
      <Link className="account-menu__favorites" to="/favorites">
        <FavoriteIcon /> သိမ်းထားသော ပစ္စည်းများ
        {favorites.length > 0 && <span className="shopping-profile-link__count">{favorites.length}</span>}
      </Link>
      {panel && account && <ProfileDialog panel={panel} account={account} onClose={() => setPanel(null)} />}
    </section>
  )
}

