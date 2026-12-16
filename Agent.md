# Komin E-commerce — React Web Feature Plan

**နောက်ဆုံးပြင်ဆင်ရက်** 2026-12-16 · **Source baseline** `e458ad8` · **အခြေအနေ** အစီအစဉ်ရေးပြီး၊ web implementation စရန်

## ရည်မှန်းချက်

လက်ရှိ `uedc-app` ရဲ့ ကုန်ပစ္စည်းကြည့်ခြင်း၊ ရှာခြင်း၊ Favorites သိမ်းခြင်း၊ Cart စီမံခြင်းနဲ့ demo checkout အပြင် customer Login/Sign Up ကိုပါ React DOM သုံးတဲ့ standalone web app အဖြစ် ပြန်တည်ဆောက်မယ်။ ဖုန်းနဲ့ desktop browser နှစ်မျိုးစလုံးမှာ သုံးနိုင်ပြီး လက်ရှိ product IDs၊ category slugs နဲ့ ဈေးနှုန်းတွေကို ဆက်သုံးမယ်။

Web version မှာ လက်ရှိ Expo app ရဲ့ အရောင်၊ ပုံ၊ component ပုံစံ၊ navigation အစဉ်နဲ့ shopping behavior ကို ကိုးကားမယ်။ လက်ရှိ Expo app ရဲ့ Profile က demo state သုံးတယ်။ Web version ရဲ့ customer Login/Sign Up/OTP ကို ဘေးက Komin customer API နဲ့ ချိတ်မယ်။ အဆင့် ၅ မှာ account flow ကို လုပ်ပြီး အဆင့် ၆ မှာ လက်ရှိ demo checkout ပုံစံကို ဆက်တည်ဆောက်မယ်။ Live catalog/stock၊ အမှန်တကယ် order၊ payment နဲ့ delivery အတွက် production work ကို [ရှိပြီးသား integration plan](../ecommerce-app/komin-fix-update-plan.md) မှာ ကိုးကားနိုင်တယ်။

## လက်ရှိ app အလုပ်လုပ်ပုံ

| Route | လက်ရှိ behavior | Source |
| --- | --- | --- |
| `/` | Summer Collection banner၊ category cards၊ featured products။ `Add` က Home မှာပဲနေပြီး Cart badge တိုးတယ်။ | [Home](../ecommerce-app/app/%28tabs%29/index.tsx) |
| `/collection/:category` | `electronics`၊ `fashion`၊ `beauty` အလိုက် product စစ်ထုတ်တယ်။ Product ဖွင့်၊ Favorites toggle လုပ်၊ Cart ထည့်နိုင်တယ်။ `Add` ပြီးရင် Cart ကိုသွားတယ်။ | [Collection](../ecommerce-app/app/collection/%5Bcategory%5D.tsx) |
| `/search` | အစမှာ catalog အကုန်ပြတယ်။ Space ဖြတ်ပြီး အကြီးအသေးမရွေး product name နဲ့ရှာတယ်။ Typing မှာ 250 ms စောင့်ပြီး ရှာတယ်။ Submit နဲ့ ချက်ချင်းရှာပြီး input ရှင်းရင် catalog ပြန်ပြတယ်။ | [Search](../ecommerce-app/app/%28tabs%29/search.tsx) |
| `/product/:id` | Photo gallery၊ ဈေးနှုန်း၊ description နဲ့ ရှိတဲ့ specs/rating/review count ပြတယ်။ Favorites toggle ရှိပြီး `Add to Cart` က Cart ကိုသွားတယ်။ Expo မှာ modal အဖြစ်ဖွင့်တယ်။ | [Product detail](../ecommerce-app/app/product/%5Bid%5D.tsx) |
| `/favorites` | သိမ်းထားတဲ့ product ဖွင့်၊ ဖယ်၊ Cart သို့ ရွှေ့နိုင်တယ်။ ရွှေ့လိုက်ရင် Cart ထဲ တစ်ခုတိုးပြီး Favorites မှာ ပျောက်တယ်။ | [Favorites](../ecommerce-app/app/favorites.tsx) |
| `/cart` | တူညီတဲ့ product ထပ်ထည့်ရင် quantity တိုးတယ်။ Quantity ကို 1 အထိ လျှော့နိုင်ပြီး `Remove` နဲ့ ဖယ်တယ်။ Badge က quantity စုစုပေါင်း၊ total က `price × quantity` တွေရဲ့ ပေါင်းလဒ် ဖြစ်တယ်။ | [Cart](../ecommerce-app/app/%28tabs%29/cart.tsx) · [Cart store](../ecommerce-app/store/cartStore.ts) |
| `/checkout` | Name၊ phone၊ address နဲ့ order summary ပြတယ်။ Valid submit တစ်ကြိမ်မှာ လက်ရှိ Cart snapshot နဲ့ `DEMO-…` confirmation ထုတ်ပြီး Cart ရှင်းတယ်။ Confirmation က screen state ထဲမှာ ရှိတယ်။ | [Checkout](../ecommerce-app/app/checkout.tsx) |
| `/profile` | Demo profile၊ Edit Profile၊ Shipping Address၊ Payment Methods အချက်အလက်၊ Favorites count/link၊ sample order နှစ်ခုနဲ့ demo logout/reactivation ရှိတယ်။ Profile edits က app session အတွင်းပဲ သက်ရောက်တယ်။ | [Profile](../ecommerce-app/app/%28tabs%29/profile.tsx) · [Dialog](../ecommerce-app/components/ProfileDialog.tsx) · [Profile store](../ecommerce-app/store/profileStore.ts) |
| အခြား URL | Not-found screen နဲ့ Home link ပြတယ်။ | [Not found](../ecommerce-app/app/+not-found.tsx) |

- Catalog တစ်ခုထဲမှာ product ၈ ခု၊ featured ၃ ခု၊ collection ၃ ခု ရှိတယ်။ IDs က `1–7` နဲ့ `11` ဖြစ်လို့ array index ကနေ ID မထုတ်ရ။ Brand၊ specs၊ rating နဲ့ reviews က product အလိုက် လွတ်နိုင်တယ်။ [Catalog](../ecommerce-app/data/products.ts)
- `formatCurrency` က demo တန်ဖိုးကို `299.99 MMK` လို decimal နှစ်နေရာနဲ့ ပြတယ်။ Currency conversion လုပ်တဲ့ logic မပါဘူး။ [Currency formatter](../ecommerce-app/utils/currency.ts)
- Cart နဲ့ Favorites က Zustand + AsyncStorage သုံးတယ်။ `komin-cart` နဲ့ `komin-wishlist` ဆိုတဲ့ version `1` keys အောက်မှာ item snapshots သိမ်းတယ်။ Startup မှာ saved data ကို စစ်ပြီး ပြန်တင်တယ်။ Read error အတွက် retry/reset၊ write error အတွက် retry ရှိတယ်။ [Storage](../ecommerce-app/store/shoppingStorage.ts) · [Saved item validation](../ecommerce-app/store/persistedItems.ts) · [Root layout](../ecommerce-app/app/_layout.tsx)

## Web implementation အတွက် ယူဆချက်များ

- ရှိပြီးသား `ko-min-frontend/` Vite project မှာ **React DOM + TypeScript + React Router** သုံးမယ်။ Expo source ကို `../ecommerce-app/` မှာ ကိုးကားမယ်။ Web UI ကို HTML နဲ့ CSS Grid/Flexbox သုံးပြီး တည်ဆောက်မယ်။ [Web package](package.json)
- `data/products.ts`၊ `utils/currency.ts` နဲ့ အသုံးဝင်တဲ့ image URL logic ကို platform-neutral code အဖြစ် reuse လုပ်မယ်။ Cart/Favorites/Profile အတွက် လက်ရှိ Zustand state နဲ့ behavior ကို အခြေခံပြီး web storage adapter ကို `localStorage` နဲ့ ချိတ်မယ်။ Native component၊ Expo Router နဲ့ AsyncStorage import တွေ web bundle ထဲ ရောက်မလာအောင် dependency boundary ထားမယ်။ [Image utility](../ecommerce-app/utils/imageSource.ts)
- Product ကို storefront ထဲက ဖွင့်ရင် လက်ရှိ app လို detail overlay ပြမယ်။ Product URL ကို တိုက်ရိုက်ဖွင့်ရင် detail page ပြမယ်။ လက်ရှိ route paths နဲ့ product IDs ကို ဆက်သုံးမယ်။ Search ကို `/search?q=...` နဲ့ ပြန်ဖွင့်နိုင်အောင် လုပ်မယ်။ ဖုန်းမှာ လက်ရှိ floating navigation ပုံစံနဲ့ tab အစဉ်ကို ထိန်းပြီး desktop မှာ ရနိုင်တဲ့နေရာအလိုက် layout ကို ချိန်မယ်။
- Cart/Favorites က browser origin အလိုက် သိမ်းမယ်။ Demo profile နဲ့ demo confirmation ကို memory ထဲမှာထားမယ်။ Login ဝင်ထားတဲ့ customer profile ကို customer API ကနေယူမယ်။ Password၊ OTP နဲ့ checkout form ထဲရိုက်ထားတဲ့ contact details ကို browser storage ထဲ ထည့်မသိမ်းဘူး။

## အဆင့်လိုက် feature plan

`[ ]` က လုပ်ရန်၊ `[x]` က code နဲ့ စမ်းသပ်ချက် နှစ်ခုလုံး ပြီးသွားတဲ့ အဆင့်ကို ဆိုလိုတယ်။ အဆင့် 1 က စပြီး အောက်ပါအစဉ်အတိုင်း သွားမယ်။

### 1. Web project setup၊ layout နဲ့ routing

- [ ] ရှိပြီးသား Vite project ထဲမှာ store shell နဲ့ React Router ထည့်မယ်။ Dev၊ typecheck နဲ့ production build commands ကို စစ်မယ်။ Main routes နဲ့ not-found fallback သတ်မှတ်မယ်။
- [ ] လက်ရှိ logo၊ dark background နဲ့ product card အရောင်တွေကို ကိုးကားပြီး app shell၊ navigation၊ active link style နဲ့ keyboard focus style တည်ဆောက်မယ်။ Cart badge အတွက် layout နေရာထားမယ်။
- **စစ်ဆေးရန်** Web dev app ဖွင့်နိုင်မယ်။ ဖုန်းနဲ့ desktop viewport မှာ navigation သုံးလို့ရမယ်။ URL သီးသန့်ဖွင့်ခြင်း၊ reload၊ back/forward နဲ့ မသိတဲ့ URL ကနေ Home ပြန်ခြင်း အလုပ်လုပ်မယ်။ Expo ရဲ့ TypeScript scope ထဲကို web setup မဝင်လာကြောင်း စစ်မယ်။

### 2. Catalog၊ Home နဲ့ Collections

- [ ] Shared catalog၊ MMK formatter၊ reusable product card နဲ့ product grid ကို ချိတ်မယ်။ Card link နဲ့ Favorites/Cart buttons ကို အပြန်အလှန် မနှောင့်ယှက်အောင် သီးခြား interactive elements သုံးမယ်။ Shopping actions ကို အဆင့် 4 မှာ ချိတ်မယ်။
- [ ] Home banner၊ Electronics/Fashion/Beauty category cards၊ featured products နဲ့ collection pages ပြမယ်။ Responsive image sizes၊ သတ်မှတ်ထားတဲ့ aspect ratio နဲ့ ပုံပျက်ရင် fallback ထည့်မယ်။
- **စစ်ဆေးရန်** Home မှာ collection ၃ ခုနဲ့ featured ၃ ခု ပြမယ်။ Collection cards အပြည့်နှိပ်နိုင်ပြီး သက်ဆိုင်ရာ product တွေပဲ ပြမယ်။ မသိတဲ့ slug အတွက် ရှင်းလင်းတဲ့ empty state နဲ့ Home link ရှိမယ်။ ပုံမတက်ရင် card layout မရွေ့ဘဲ product link က အလုပ်လုပ်မယ်။

### 3. Search နဲ့ Product Detail

- [ ] Product-name search ကို query URL နဲ့ ချိတ်မယ်။ Blank query၊ whitespace၊ case-insensitive partial match၊ Enter submit၊ clear နဲ့ no-results state အတွက် လက်ရှိ behavior ထိန်းမယ်။
- [ ] Product detail မှာ gallery၊ description၊ price၊ ရှိတဲ့ specs နဲ့ rating/reviews ပြမယ်။ Gallery ကို touch နဲ့ keyboard နှစ်မျိုးစလုံး သုံးနိုင်မယ်။ Storefront ကနေ ဖွင့်တဲ့ detail overlay ကို ပိတ်ရင် စလာတဲ့နေရာကို ပြန်နိုင်မယ်။ Direct URL ကနေ ဝင်ရင် Home fallback ရှိမယ်။
- **စစ်ဆေးရန်** `/search?q=watch` ကို reload လုပ်ရင် တူညီတဲ့ ရလဒ်ပြမယ်။ Enter နှိပ်ရင် ချက်ချင်းရှာမယ်၊ clear လုပ်ရင် product ၈ ခု ပြန်ပြမယ်။ `/product/11` ဖွင့်နိုင်မယ်။ Rating/specs မပါတဲ့ product၊ ပုံတစ်ပုံတည်းပါတဲ့ product နဲ့ မရှိတဲ့ ID ကို စမ်းမယ်။

### 4. Cart၊ Favorites နဲ့ browser persistence

- [ ] Home/Collection/Detail မှာ Add နဲ့ Favorites toggle ချိတ်မယ်။ Favorites မှာ product ဖွင့်၊ ဖယ်၊ Cart သို့ ရွှေ့နိုင်မယ်။ Cart မှာ quantity controls၊ remove၊ MMK total နဲ့ empty state ပြမယ်။ Navigation badge က Cart quantity စုစုပေါင်းကို ပြမယ်။
- [ ] Browser storage adapter မှာ version `1` keys နဲ့ saved-item validation ကို reuse လုပ်မယ်။ Saved state ပြန်မတင်မီ shopping actions က အဟောင်းကို overwrite မလုပ်စေရ။ Corrupt/unsupported data နဲ့ storage unavailable ဖြစ်ရင် retry၊ reset သို့မဟုတ် လက်ရှိ tab အတွက် memory ထဲ ဆက်သုံးနိုင်တဲ့ လမ်း ပြမယ်။
- [ ] Existing Expo web နဲ့ same-origin rollout ဖြစ်မယ်ဆိုရင် အသုံးပြုထားတဲ့ key/payload ကို sample data နဲ့ စစ်ပြီး လိုအပ်မှ migration ထည့်မယ်။ Origin မတူတဲ့ browser data နဲ့ mobile app storage က သီးခြားပဲ ရှိမယ်။
- **စစ်ဆေးရန်** Home Add က route မပြောင်းဘဲ badge တိုးမယ်။ Collection/Detail Add က Cart ဖွင့်မယ်။ Product တစ်ခုကို နှစ်ကြိမ်ထည့်ရင် တစ်ကြောင်းနဲ့ quantity 2 ဖြစ်မယ်။ Favorite → Cart က item တစ်ခုတိုးပြီး favorite ဖယ်မယ်။ Reload မှာ Cart/Favorites ပြန်ရမယ်။ Saved JSON ပျက်ခြင်းနဲ့ storage blocked ဖြစ်ခြင်းကိုလည်း စမ်းမယ်။

### 5. Customer Login၊ Sign Up၊ OTP နဲ့ session

| Web route | Customer flow | Komin API (`/api/v1`) |
| --- | --- | --- |
| `/login` | Phone number နဲ့ password သုံးပြီး login ဝင်မယ်။ | `POST /login` |
| `/signup` | Name၊ phone number နဲ့ password ဖြည့်ပြီး SMS OTP တောင်းမယ်။ | `POST /otp-signup` |
| `/verify-otp` | SMS code စစ်ပြီး signup ပြီးစီးမယ်။ လိုအပ်ရင် code ပြန်တောင်းနိုင်မယ်။ | `POST /verify-otp` · `POST /resend-otp` |
| `/forgot-password` နှင့် `/reset-password` | Phone number နဲ့ reset code တောင်းပြီး OTP နဲ့ password အသစ် သတ်မှတ်မယ်။ | `POST /forgot-password` · `POST /resend-reset-otp` · `POST /reset-password` |

API fields၊ response နဲ့ recovery behavior ကို source နဲ့ staging flow မှာ ထပ်စစ်မယ်။ [Customer routes](../ko_min_ecommerce_api/src/routes/user.route.js) · [Customer controller](../ko_min_ecommerce_api/src/controllers/user.controller.js)

- [ ] Guest profile မှာ Log In နဲ့ Sign Up လင့်ခ် ထည့်မယ်။ Loading၊ field errors၊ network error၊ OTP expiry/resend နဲ့ verify page ကို တိုက်ရိုက်ဝင်တဲ့အခါ signup ပြန်စနိုင်မယ့် flow ထည့်မယ်။
- [ ] API က login သို့မဟုတ် OTP verification အောင်မြင်ကြောင်း ပြန်လာရင် customer session နဲ့ Profile ကို ချိတ်မယ်။ Refresh၊ session expiry နဲ့ logout ကို ကိုင်တွယ်မယ်။ Account actions ကို session ရှိတဲ့ customer အတွက် ဖွင့်မယ်။ Login နဲ့ logout ကြား guest Cart/Favorites ကို ဆက်သုံးနိုင်မယ်။
- **စစ်ဆေးရန်** Signup → OTP verify → Profile၊ logout → login ပြန်ဝင်ခြင်း၊ forgot password → reset → password အသစ်နဲ့ login ကို staging မှာ စမ်းမယ်။ Invalid password၊ မှား/သက်တမ်းကုန် OTP၊ resend၊ reload နဲ့ expired session ကိုပါ စစ်မယ်။

### 6. Demo checkout နဲ့ confirmation

- [ ] Cart မှ `/checkout` သွားနိုင်မယ်။ Empty Cart နဲ့ direct checkout URL ဖွင့်ရင် ဆက်ဝယ်နိုင်တဲ့ လမ်းပြမယ်။ Delivery form မှာ name၊ phone၊ address နဲ့ Cart summary ပြမယ်။ Phone မှာ `+`၊ space၊ `(`၊ `)`၊ `-` လက်ခံပြီး digit 7–15 လုံး လိုမယ်။
- [ ] Valid submit မှာ နောက်ဆုံး Cart items နဲ့ total ကို snapshot ယူမယ်။ Submit တစ်ကြိမ်သာ အောင်မြင်စေပြီး `DEMO-…` confirmation ပြတဲ့အခါ Cart ရှင်းမယ်။ Form နဲ့ confirmation မှာ demo order ဖြစ်ကြောင်း ဖော်ပြမယ်။
- **စစ်ဆေးရန်** Invalid form မှာ error ပြပြီး Cart မရှင်းဘူး။ Valid form ကို နှစ်ကြိမ်မြန်မြန် submit လုပ်ရင် confirmation တစ်ခုသာ ထွက်မယ်။ Confirmation total က မူလ Cart နဲ့ တူမယ်။ Reload ပြီး Cart က empty ဖြစ်မယ်။

### 7. Customer Profile၊ Shipping နဲ့ sample orders

- [ ] လက်ရှိ Profile layout အတိုင်း Edit Profile၊ Shipping Address၊ Favorites link/count၊ Payment Methods info နဲ့ sample order list/details ပြမယ်။ Login ဝင်ထားရင် customer account data ပြမယ်။ Demo profile နဲ့ sample orders မှာ demo ဖြစ်ကြောင်း ဖော်ပြမယ်။ Dialog တွေကို keyboard၊ Escape နဲ့ သုံးလို့ရပြီး ပိတ်ရင် အရင် button ကို focus ပြန်ရမယ်။
- [ ] Customer profile/Shipping data ရှိသလို Checkout name/phone/address ဖြည့်ပေးမယ်။ Demo profile မှာ လက်ရှိ name/email edit ကို ထိန်းမယ်။ Customer profile မှာ API ထောက်ပံ့တဲ့ fields ကို edit လုပ်နိုင်မယ်။ Shipping နဲ့ Checkout မှာ phone/address validation ကို reuse လုပ်မယ်။
- **စစ်ဆေးရန်** Profile ပြင်ပြီး checkout ဖွင့်ရင် prefill မှန်မယ်။ Logout လုပ်ရင် guest profile ပြပြီး account contact fields ရှင်းမယ်။ Cart နဲ့ Favorites ကို guest အဖြစ် ဆက်သုံးနိုင်မယ်။ Demo Profile ရဲ့ Recent Orders မှာ sample orders ပြမယ်။ Refresh လုပ်ရင် customer session က အဆင့် ၅ မှာ သတ်မှတ်ထားတဲ့ flow အတိုင်း ပြန်ရမယ်။

### 8. Browser verification နဲ့ production build

- [ ] Mobile/desktop viewport တွေနဲ့ keyboard-only navigation စစ်မယ်။ Layout overflow၊ image fallback၊ focus visibility၊ form errors နဲ့ back/forward ကို စမ်းမယ်။ Lowest useful viewport နဲ့ desktop မှာ shopping flow တစ်ခုလုံး သုံးနိုင်မယ်။
- [ ] Production build ကို local preview နဲ့ ဖွင့်ပြီး product/collection URL ကို တိုက်ရိုက်ဝင်ခြင်းနဲ့ reload စမ်းမယ်။ Hosting ရွေးချိန်မှာ deep links ကို app entry သို့ ပို့မယ့် SPA fallback လိုမယ်။
- **စစ်ဆေးရန်** Dev/typecheck/build commands နဲ့ ရှိလာတဲ့ test scripts အောင်မယ်။ Production preview မှာ Home → Collection/Search → Product → Favorite → Cart → Checkout → confirmation လမ်းကြောင်းနဲ့ Sign Up → OTP → Profile၊ Log In → Log Out၊ Profile → Shipping → Checkout prefill လမ်းကြောင်းတွေ အောင်မယ်။ Mobile viewport မှာ source app ရဲ့ screens နဲ့ navigation ပုံစံကို တိုက်ကြည့်မယ်။ Plan ထဲမှာ စမ်းထားတဲ့ ရလဒ်နဲ့ ကျန်တဲ့ issue တွေကို update လုပ်မယ်။

## အဆင့်ပြီးတိုင်း မှတ်တမ်းတင်ရန်

1. ပြီးသွားတဲ့ checkbox ကို အမှန်ခြစ်ပြီး လုပ်ပြီးသား route/behavior နဲ့ စမ်းခဲ့တဲ့ commands သို့မဟုတ် browser flows ကို အောက်က log မှာ ရေးမယ်။
2. လက်ရှိ behavior နဲ့ ကွာတဲ့ web design ဆုံးဖြတ်ချက်ရှိရင် သက်ဆိုင်ရာအဆင့်မှာ ဘာပြောင်းလဲသွားတယ်ဆိုတာ ရေးမယ်။ မပြီးသေးတဲ့ acceptance check ကို open ထားမယ်။
3. နောက်တစ်ဆင့်အဖြစ် မပြီးသေးတဲ့ ပထမဆုံးအပိုင်းကို ဆက်မယ်။

| ရက်စွဲ | အဆင့် | ပြီးစီးမှုနှင့် စစ်ဆေးချက် |
| --- | --- | --- |
| 2026-12-16 | Source review | Expo routes၊ catalog၊ stores၊ checkout နဲ့ profile ကို source မှ ဖတ်စစ်ပြီး React web feature plan ရေးထားသည်။ လက်ရှိ project ၏ `node node_modules/typescript/bin/tsc --noEmit --incremental false` check အောင်သည်။ |
| 2026-12-16 | Customer accounts | Customer API source စစ်ပြီး Login၊ OTP Sign Up၊ Password Reset နဲ့ session ကို အဆင့် ၅ ထည့်ထားသည်။ |
