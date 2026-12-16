# Komin E-commerce — React Web Feature Plan

**နောက်ဆုံးပြင်ဆင်ရက်** 2026-12-16 · **Source baseline** `e458ad8` · **အခြေအနေ** Phase 8 local verification ပြီးစီး · Hosting နဲ့ staging account/SMS စစ်ရန်

## ရည်မှန်းချက်

လက်ရှိ `uedc-app` ရဲ့ ကုန်ပစ္စည်းကြည့်ခြင်း၊ ရှာခြင်း၊ Favorites သိမ်းခြင်း၊ Cart စီမံခြင်းနဲ့ demo checkout အပြင် customer Login/Sign Up ကိုပါ React DOM သုံးတဲ့ standalone web app အဖြစ် ပြန်တည်ဆောက်မယ်။ ဖုန်းနဲ့ desktop browser နှစ်မျိုးစလုံးမှာ သုံးနိုင်ပြီး Web storefront မှာ customer API ရဲ့ product codes၊ category slugs နဲ့ retail prices ကို သုံးမယ်။

Web version မှာ လက်ရှိ Expo app ရဲ့ အရောင်၊ ပုံ၊ component ပုံစံ၊ navigation အစဉ်နဲ့ shopping behavior ကို ကိုးကားမယ်။ လက်ရှိ Expo app ရဲ့ Profile က demo state သုံးတယ်။ Web version ရဲ့ customer Login/Sign Up/OTP ကို ဘေးက Komin customer API နဲ့ ချိတ်မယ်။ အဆင့် ၅ မှာ account flow ကို လုပ်ပြီး အဆင့် ၆ မှာ လက်ရှိ demo checkout ပုံစံကို ဆက်တည်ဆောက်မယ်။ အမှန်တကယ် order၊ payment နဲ့ delivery အတွက် production work ကို [ရှိပြီးသား integration plan](../ecommerce-app/komin-fix-update-plan.md) မှာ ကိုးကားနိုင်တယ်။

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

- [x] ရှိပြီးသား Vite project ထဲမှာ store shell နဲ့ React Router ထည့်မယ်။ Dev၊ typecheck နဲ့ production build commands ကို စစ်မယ်။ Main routes နဲ့ not-found fallback သတ်မှတ်မယ်။
- [x] လက်ရှိ logo၊ dark background နဲ့ product card အရောင်တွေကို ကိုးကားပြီး app shell၊ navigation၊ active link style နဲ့ keyboard focus style တည်ဆောက်မယ်။ Cart badge အတွက် layout နေရာထားမယ်။
- [x] Desktop navbar ကို အပေါ်မှာ၊ mobile navbar ကို အောက်မှာ ကပ်ထားတယ်။ အောက်ကို scroll လုပ်ရင် slide နဲ့ ဖျောက်ပြီး အပေါ်ပြန် scroll လုပ်ရင် ပြန်ပြတယ်။ Keyboard focus ရောက်တဲ့အခါ navbar ပေါ်ပြီး reduced-motion preference ရှိရင် ချက်ချင်း ပြောင်းတယ်။
- **စစ်ဆေးရန်** Web dev app ဖွင့်နိုင်မယ်။ ဖုန်းနဲ့ desktop viewport မှာ navigation သုံးလို့ရမယ်။ URL သီးသန့်ဖွင့်ခြင်း၊ reload၊ back/forward နဲ့ မသိတဲ့ URL ကနေ Home ပြန်ခြင်း အလုပ်လုပ်မယ်။ Expo ရဲ့ TypeScript scope ထဲကို web setup မဝင်လာကြောင်း စစ်မယ်။

### 2. Catalog၊ Home နဲ့ Collections

- [x] Shared catalog၊ MMK formatter၊ reusable product card နဲ့ product grid ကို ချိတ်မယ်။ Card link နဲ့ Favorites/Cart buttons ကို အပြန်အလှန် မနှောင့်ယှက်အောင် သီးခြား interactive elements သုံးမယ်။ Shopping actions ကို အဆင့် 4 မှာ ချိတ်မယ်။
- [x] Home banner၊ category cards၊ featured products နဲ့ collection pages ပြမယ်။ Responsive image sizes၊ သတ်မှတ်ထားတဲ့ aspect ratio နဲ့ ပုံပျက်ရင် fallback ထည့်မယ်။
- [x] Home နဲ့ Collections ကို `VITE_API_BASE_URL` မှာရှိတဲ့ customer API နဲ့ ချိတ်ထားတယ်။ `GET /stocks` က `onSale: true` နဲ့ မဖျက်ထားတဲ့ products ကိုသုံးပြီး `productCode` နဲ့ detail URL၊ `retailUnitPrice` နဲ့ MMK price ထုတ်တယ်။ `GET /banners?limit=1` ကနေ Home banner ကို ယူတယ်။
- [x] Home မှာ Featured Products အောက်တွင် `GET /stocks` က ရောင်းချနေတဲ့ products အားလုံးကို category အလိုက် စုဖော်ပြတယ်။ Category section တစ်ခုစီရဲ့ **View all** က သက်ဆိုင်ရာ `/collection/:category` ကို ဖွင့်တယ်။ [Categories](src/pages/CategoriesPage.tsx)
- [x] Home ရဲ့ category product grids မှာ virtual scrolling သုံးပြီး viewport အနီးက product cards တွေပဲ render လုပ်တယ်။ Category headings နဲ့ View all links တွေကို Home မှာ ဆက်ပြထားပြီး category page က တစ်အုပ်စုလုံး ပြတယ်။ [Home product grid](src/components/WindowedProductGrid.tsx)
- **အကောင်အထည်ဖော်ထားပုံ** မူလ app ရဲ့ card ပုံစံ၊ MMK formatter နဲ့ Add icon ကို ထိန်းထားတယ်။ Home မှာ API category သုံးခုကို shortcut cards အဖြစ် အရင်ပြတယ်။ Navbar ရဲ့ **Category** နဲ့ **View all collections** က category အားလုံးပါတဲ့ `/collection` ကို ဖွင့်တယ်။ Banner နဲ့ဆိုင်တဲ့ ရောင်းချနေဆဲ product တွေကို Featured Products မှာ ဦးစားပေးပြီး ကျန်နေရာကို catalog အစဉ်အတိုင်း ဖြည့်တယ်။ API failure အတွက် retry၊ empty catalog နဲ့ missing image အတွက် သက်ဆိုင်ရာ UI ပြတယ်။ Product Details ကို အဆင့် 3 မှာ ချိတ်ထားတယ်။ Add နဲ့ Favorites actions ကို အဆင့် 4 မှာ ချိတ်ထားတယ်။ [Catalog](src/data/products.ts) · [Home](src/pages/HomePage.tsx) · [Collection](src/pages/CollectionPage.tsx)

### 3. Search နဲ့ Product Detail

- [x] Live catalog ကို product name နဲ့ case-insensitive partial match လုပ်တယ်။ စာရိုက်ပြီး 250 ms စောင့်ပြီး ရှာတယ်။ Enter နှိပ်ရင် ချက်ချင်းရှာပြီး Clear လုပ်ရင် ရောင်းချနေတဲ့ catalog ပြန်ပြတယ်။ Search ကို `?q=` နဲ့ share/reload လုပ်နိုင်တယ်။
- [x] Search results ကို virtual scrolling သုံးပြီး viewport အနီးက rows ပဲ render လုပ်တယ်။ စာရိုက်ရှာတာက catalog အပြည့်အပေါ် အလုပ်လုပ်ပြီး query link၊ keyboard navigation နဲ့ Product Detail ပိတ်တဲ့အခါ focus ပြန်ရတာကို ထိန်းထားတယ်။ [Search results](src/components/SearchResults.tsx)
- [x] Product Detail က `GET /stocks/:productCode` က ပုံ၊ ဈေးနှုန်းနဲ့ description ကို သုံးတယ်။ API မှာပါတဲ့ rating၊ reviews နဲ့ specs ကို ပြတယ်။ Gallery ကို swipe၊ keyboard arrows နဲ့ photo buttons သုံးနိုင်တယ်။
- [x] Home၊ Collection နဲ့ Search က ဖွင့်ရင် detail overlay ပြပြီး ပိတ်ရင် မူလနေရာကို ပြန်ရတယ်။ Direct URL နဲ့ reload မှာ detail page ဖွင့်တယ်။ မတွေ့တဲ့ product၊ ပုံမပါတဲ့ product နဲ့ API error/retry အတွက် UI ရှိတယ်။
- **စစ်ဆေးရန်** Live search query၊ reload၊ Enter/Clear၊ modal close/focus၊ direct detail၊ gallery keyboard/touch နဲ့ retry။ [Search](src/pages/SearchPage.tsx) · [Product Detail](src/pages/ProductDetailPage.tsx) · [Gallery](src/components/ProductImageGallery.tsx)

### 4. Cart၊ Favorites နဲ့ browser persistence

- [x] Home၊ Collection နဲ့ Product Detail မှာ Add နဲ့ Favorites toggle ချိတ်ထားတယ်။ Home Add က Home မှာပဲနေပြီး Collection/Detail Add က Cart ဖွင့်တယ်။ Favorites ကို Profile ကနေ ဖွင့်ပြီး product ကြည့်၊ ဖယ်၊ Cart သို့ ရွှေ့နိုင်တယ်။
- [x] Cart မှာ quantity တိုး/လျှော့၊ remove၊ MMK total၊ empty state နဲ့ Checkout link ရှိတယ်။ Product ထပ်ထည့်ရင် တစ်ကြောင်းထဲမှာ quantity တိုးတယ်။ Nav badge က quantity စုစုပေါင်းကို ပြတယ်။
- [x] Cart နဲ့ Favorites ကို browser `localStorage` မှာ `komin-web-shopping` version 1 snapshot တစ်ခုအဖြစ် သိမ်းတယ်။ Move to Cart က Cart ထည့်ခြင်းနဲ့ Favorite ဖယ်ခြင်းကို တစ်ကြိမ်တည်း သိမ်းတယ်။ Data ပျက်တာ၊ version မကိုက်တာနဲ့ storage error ဖြစ်ရင် memory ထဲ ဆက်သုံး၊ retry လုပ်၊ လိုအပ်ရင် သိမ်းထားတဲ့ data ကို လက်ရှိ tab ရဲ့ items နဲ့ အစားထိုးနိုင်တယ်။
- [x] Expo store keys နဲ့ payload ကို စစ်ထားတယ်။ Expo demo snapshots ရဲ့ numeric IDs နဲ့ live API `productCode` တွေကို တိုက်ရိုက်ချိတ်လို့ မရတာကြောင့် web snapshot အတွက် key သီးသန့် သုံးတယ်။ `localhost` နဲ့ LAN URL က origin မတူလို့ shopping data သီးခြားသိမ်းတယ်။
- **Browser အပြုအမူ** Same-origin tabs ကို storage events နဲ့ sync လုပ်တယ်။ Web Locks ရနိုင်တဲ့ localhost/HTTPS မှာ တစ်ပြိုင်တည်း writes တွေကို စီတန်းပြီး နောက်ဆုံး saved state ပေါ်မှာ ပြန်တွက်တယ်။ LAN HTTP မှာ browser ပံ့ပိုးသလို snapshot တစ်ခုလုံးကို တစ်ကြိမ်တည်း သိမ်းတယ်။
- **စစ်ဆေးရန်** Home၊ Collection၊ Detail Add၊ quantity အနည်းဆုံး ၁၊ MMK total၊ Favorite → Cart၊ checkout link၊ reload၊ tab နှစ်ခု၊ corrupt JSON/unsupported version၊ blocked read/write ကို စမ်းမယ်။ [Store](src/store/shoppingStore.ts) · [Cart](src/pages/CartPage.tsx) · [Favorites](src/pages/FavoritesPage.tsx)

### 5. Customer Login၊ Sign Up၊ OTP နဲ့ session

| Web route | Customer flow | Komin API (`/api/v1`) |
| --- | --- | --- |
| `/login` | ဖုန်းနံပါတ်နဲ့ password သုံးပြီး login ဝင်တယ်။ | `POST /login` |
| `/signup` | Name၊ phone number နဲ့ password ဖြည့်ပြီး SMS OTP တောင်းတယ်။ | `POST /otp-signup` |
| `/verify-otp` | SMS code အတည်ပြု၊ လိုအပ်ရင် code ပြန်တောင်းနိုင်တယ်။ | `POST /verify-otp` · `POST /resend-otp` |
| `/forgot-password`, `/reset-password` | Reset code တောင်း၊ resend လုပ်ပြီး password အသစ် သတ်မှတ်တယ်။ | `POST /forgot-password` · `POST /resend-reset-otp` · `POST /reset-password` |

- [x] Guest Profile မှာ Log In၊ Sign Up နဲ့ Favorites လင့်ခ်တွေ ပါတယ်။ OTP pages မှာ wrong/expired code၊ resend၊ pending request နဲ့ direct-link recovery ကို ကိုင်တွယ်တယ်။
- [x] Vite dev/preview ရဲ့ same-origin auth handler က Komin API ကို ခေါ်တယ်။ API bearer token ကို `HttpOnly`၊ `Secure`၊ `SameSite=Strict` session cookie နဲ့ သိမ်းပြီး reload မှာ customer Profile ကို API ကနေ ပြန်စစ်တယ်။ Expiry/Log Out ပြီးတော့ guest Profile ကို ပြန်ပြတယ်။ Cart/Favorites ကို guest အဖြစ် ဆက်သုံးနိုင်တယ်။
- [x] Desktop နဲ့ mobile ကို local Komin API fixture နဲ့ စမ်းထားတယ်။ Login၊ Signup OTP/resend၊ expired code၊ password reset၊ cookie/reload၊ logout၊ expiry နဲ့ guest shopping ပါတယ်။
- [ ] အတည်ပြုထားတဲ့ test ဖုန်းနံပါတ်နဲ့ upstream staging မှာ SMS delivery၊ OTP verify နဲ့ password reset ကို end-to-end စစ်ရန်။
- **အသုံးပြုရာ origin** Development account flow ကို `localhost` မှာ ဖွင့်နိုင်တယ်။ အခြား device နဲ့ deployment မှာ same-origin HTTPS auth handler သုံးမယ်။ [Auth handler](server/customerAuth.ts) · [Screens](src/pages/CustomerAuth.tsx) · [Session](src/auth/SessionProvider.tsx)

### 6. Demo checkout နဲ့ confirmation

- [x] Cart ကနေ `/checkout` ဖွင့်ပြီး delivery form နဲ့ MMK order summary ကြည့်နိုင်တယ်။ Empty cart မှာ Continue shopping ပြတယ်။ Phone format ကို digit 7–15 လုံးနဲ့ စစ်တယ်။ Login ဝင်ထားရင် ရှိပြီးသား name/phone ကို prefill လုပ်ပေးတယ်။
- [x] Valid submit မှာ နောက်ဆုံး cart quantities ကိုယူပြီး `DEMO-…` receipt တစ်ခု ထုတ်တယ်။ Cart ကနေ receipt ထဲပါတဲ့ quantities ကို ရှင်းတယ်။ Favorites ကို ဆက်သုံးနိုင်တယ်။ Receipt နဲ့ delivery fields ကို စာမျက်နှာ state ထဲမှာပဲ ထားတယ်။
- [x] Live API catalog က cart items နဲ့ desktop/mobile မှာ စမ်းထားတယ်။ Invalid form မှာ Cart မရှင်းတာ၊ rapid double submit၊ latest quantities၊ receipt total၊ reload ပြီး cart empty ဖြစ်တာနဲ့ storage retry စစ်ထားတယ်။
- **Demo အတိုင်းအတာ** Checkout က browser ထဲမှာ receipt ပြတဲ့ flow ဖြစ်ပြီး production order/payment/delivery integration ကို သီးခြားအဆင့်မှာ ဆက်မယ်။ [Checkout](src/pages/CheckoutPage.tsx) · [Cart snapshot](src/store/shoppingStore.ts)

### 7. Customer Profile၊ Shipping နဲ့ sample orders

- [x] Profile မှာ Edit Profile၊ Shipping Address၊ Favorites link/count၊ Payment Methods အချက်အလက်နဲ့ မူလ app ရဲ့ sample order နှစ်ခုကို details ပါ ပြထားတယ်။ Dialog ကို keyboard နဲ့ သုံးနိုင်ပြီး Escape သို့မဟုတ် Cancel နှိပ်ရင် ဖွင့်ခဲ့တဲ့ button ဆီ focus ပြန်ရောက်တယ်။ [Profile](src/pages/ProfilePage.tsx) · [Dialogs](src/components/ProfileDialogs.tsx)
- [x] Customer account မှာ API နဲ့ နာမည်၊ address label၊ street address၊ township နဲ့ city သိမ်းနိုင်တယ်။ Verified phone ကို account ကနေ ဖတ်ပြတယ်။ Web က ပထမဆုံး သိမ်းထားတဲ့လိပ်စာကို ပြင်ဆင်ပြီး Checkout မှာ name၊ phone နဲ့ အဲဒီ address ဖြည့်ပေးတယ်။ Reload လုပ်ရင် customer session နဲ့ သိမ်းပြီးသားအချက်အလက်တွေ ပြန်ရတယ်။ [Customer API gateway](server/customerAuth.ts) · [Checkout](src/pages/CheckoutPage.tsx)
- [x] Guest က **Use demo profile** နဲ့ name/email၊ shipping phone နဲ့ address ကို စမ်းပြင်ပြီး Checkout prefill စမ်းနိုင်တယ်။ Demo edits က app ဖွင့်ထားစဉ် သက်ရောက်ပြီး page တစ်ခုလုံး reload လုပ်ရင် ရှင်းတယ်။ Log Out သို့မဟုတ် Exit Demo Profile လုပ်ရင် guest ပြန်ဖြစ်ပြီး Cart/Favorites ဆက်သုံးနိုင်တယ်။ [Session provider](src/auth/SessionProvider.tsx)

### 8. Browser verification နဲ့ production build

- [x] Chrome 1366×900၊ 320×640 နဲ့ 390×844 မှာ desktop keyboard နဲ့ mobile touch သုံးပြီး စစ်ထားတယ်။ Focus indicator၊ Escape နှိပ်ပြီး dialog ပိတ်တဲ့အခါ focus ပြန်ရတာ၊ Back/Forward၊ form errors၊ image fallback နဲ့ horizontal overflow ကို စမ်းထားတယ်။ မူလ Expo app ရဲ့ Home၊ Search၊ Cart နဲ့ Profile bottom tabs၊ Cart badge နဲ့ checkout အစဉ်ကို source နဲ့ တိုက်စစ်ထားတယ်။
- [x] `npm run lint`၊ `npm run typecheck` နဲ့ `npm run build` အောင်တယ်။ Vite production preview မှာ collection/product URL တိုက်ရိုက်ဝင်တာ၊ reload၊ 404 screen နဲ့ stock-list API error ပြီးနောက် retry စစ်ထားတယ်။
- [x] Live catalog နဲ့ Home → Collection/Search → Product → Favorites → Cart → Checkout → demo confirmation ကို စမ်းထားတယ်။ Fixture API နဲ့ Sign Up → OTP → Profile၊ Password Reset၊ Log In → Log Out၊ Shipping → Checkout prefill နဲ့ session expiry ကို စစ်ထားတယ်။
- **QA မှတ်ချက်** Cart badge က save မပြီးခင် ပြောင်းနိုင်တယ်။ Automation က add/remove နှိပ်ပြီးချင်း page အသစ်ဖွင့်တဲ့ test တချို့မှာ အရင် snapshot ပြန်ပေါ်ခဲ့တယ်။ Browser storage save ပြီးတဲ့အချိန် reload နဲ့ tab နှစ်ခုအသုံးပြုတာ အောင်တယ်။
- **Hosting မှာ စစ်ရန်** ရွေးမယ့် host ပေါ်မှာ SPA fallback နဲ့ same-origin HTTPS customer auth handler ချိတ်ပြီး deep links၊ staging SMS နဲ့ customer profile/address save ကို စမ်းရန် ကျန်တယ်။ Firefox၊ Safari နဲ့ ဖုန်းအစစ်ကို သီးခြားစမ်းရန် ကျန်တယ်။ [Hosting setup](README.md#hosting)

## အဆင့်ပြီးတိုင်း မှတ်တမ်းတင်ရန်

1. ပြီးသွားတဲ့ checkbox ကို အမှန်ခြစ်ပြီး လုပ်ပြီးသား route/behavior နဲ့ စမ်းခဲ့တဲ့ commands သို့မဟုတ် browser flows ကို အောက်က log မှာ ရေးမယ်။
2. လက်ရှိ behavior နဲ့ ကွာတဲ့ web design ဆုံးဖြတ်ချက်ရှိရင် သက်ဆိုင်ရာအဆင့်မှာ ဘာပြောင်းလဲသွားတယ်ဆိုတာ ရေးမယ်။ မပြီးသေးတဲ့ acceptance check ကို open ထားမယ်။
3. နောက်တစ်ဆင့်အဖြစ် မပြီးသေးတဲ့ ပထမဆုံးအပိုင်းကို ဆက်မယ်။

| ရက်စွဲ | အဆင့် | ပြီးစီးမှုနှင့် စစ်ဆေးချက် |
| --- | --- | --- |
| 2026-12-16 | Source review | Expo routes၊ catalog၊ stores၊ checkout နဲ့ profile ကို source မှ ဖတ်စစ်ပြီး React web feature plan ရေးထားသည်။ လက်ရှိ project ၏ `node node_modules/typescript/bin/tsc --noEmit --incremental false` check အောင်သည်။ |
| 2026-12-16 | Customer accounts | Customer API source စစ်ပြီး Login၊ OTP Sign Up၊ Password Reset နဲ့ session ကို အဆင့် ၅ ထည့်ထားသည်။ |
| 2026-12-16 | Phase 1 | `development` branch မှာ store shell၊ responsive nav၊ main routes နဲ့ not-found fallback တည်ဆောက်ပြီး `.env.example` မှာ customer API URL ထည့်ထားသည်။ Lint၊ typecheck၊ build နဲ့ Expo TypeScript check အောင်သည်။ Chrome 320×640၊ 390×844၊ 1366×900 မှာ navigation၊ focus၊ back/forward နဲ့ fallback စစ်ပြီး production preview မှာ route 13 ခုကို direct open/reload စစ်ထားသည်။ |
| 2026-12-16 | Phase 2 | မူလ catalog နဲ့ category data ကို တိုက်စစ်ပြီး product ၈ ခု၊ featured ၃ ခုနဲ့ source photos ၁၁ ပုံကို အတည်ပြုထားသည်။ Lint၊ TypeScript၊ build အောင်သည်။ Chrome 320×640၊ 390×844၊ 1366×900 မှာ Home၊ collection ၃ ခု (4/2/2)၊ MMK prices၊ keyboard product links၊ reload၊ unknown category နဲ့ forced image fallback စစ်ထားသည်။ |
| 2026-12-16 | Live catalog | `GET /stocks` နဲ့ `GET /banners?limit=1` က live API မှာ HTTP 200 ပြန်သည်။ စစ်ချိန်မှာ stock ၁၀၀ ထဲက ၉၂ ခု ရောင်းချဖို့ ဖွင့်ထားသည်။ Home နဲ့ Collections က ဒီ endpoints ကိုသုံးထားသည်။ |
| 2026-12-16 | Phase 3 | Lint၊ TypeScript နဲ့ build အောင်သည်။ Chrome မှာ live products ၉၂ ခု၊ Power Bank ရလဒ် ၁၄ ခု၊ query reload၊ Enter/Clear၊ overlay focus/close နဲ့ direct detail စစ်ထားသည်။ Gallery ကို keyboard နဲ့ mobile swipe နှစ်မျိုးစလုံး စမ်းပြီး single photo၊ missing code၊ optional fields၊ image fallback နဲ့ API retry ကို စစ်ထားသည်။ |
| 2026-12-16 | Phase 4 | Lint၊ TypeScript နဲ့ build အောင်သည်။ Live products နဲ့ Add/toggle/Move၊ MMK total၊ checkout link နဲ့ reload စစ်ထားသည်။ Chrome desktop၊ 320px mobile၊ same-origin tabs၊ corrupt/unsupported snapshots နဲ့ storage recovery ကို စမ်းထားသည်။ |
| 2026-12-16 | Phase 5 | Lint၊ TypeScript နဲ့ build အောင်သည်။ Chrome desktop/mobile တွင် Vite dev/preview နှင့် local API fixture သုံး၍ signup၊ OTP verify/resend၊ login၊ reset၊ reload၊ logout၊ expiry နဲ့ guest shopping ကို စမ်းထားသည်။ Upstream staging SMS စစ်ရန် ကျန်သည်။ |
| 2026-12-16 | Phase 6 | Lint၊ TypeScript နဲ့ build အောင်သည်။ Chrome desktop/320px mobile မှာ checkout validation၊ duplicate submit၊ receipt/MMK total၊ name/phone prefill၊ reload နဲ့ tab နှစ်ခုဖြင့် submit စစ်ထားသည်။ Storage write ပိတ်ထားပြီး retry လုပ်သောအခါ receipt ထဲက quantities ပဲ ရှင်းပြီး အသစ်ထည့်ထားတဲ့ item ကို ထိန်းထားသည်။ |
| 2026-12-16 | Phase 7 | Lint၊ TypeScript နဲ့ build အောင်သည်။ Chrome desktop နဲ့ 320px mobile တွင် local API fixture ဖြင့် profile name save၊ address create/update/retry၊ reload၊ checkout prefill၊ sample orders၊ dialog keyboard focus နဲ့ logout ပြီးနောက် guest Cart/Favorites ကို စမ်းထားသည်။ Production customer data ဖြင့် save စမ်းရန် ကျန်သည်။ |
| 2026-12-16 | Phase 8 | Production build နဲ့ Chrome preview အောင်သည်။ Live catalog ဖြင့် desktop/mobile shopping နဲ့ demo receipt၊ fixture ဖြင့် OTP၊ customer session၊ profile/shipping နဲ့ checkout prefill စမ်းထားသည်။ Stock list HTTP 503 အချိန် Cart၊ Checkout၊ account screens နှင့် direct product detail ဖွင့်နိုင်ပြီး Home မှ retry အောင်သည်။ |
