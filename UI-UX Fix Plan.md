# Ko Min Storefront UI/UX Fix Plan

**ရက်စွဲ** 2026-12-17  
**Web target** `ko-min-frontend` · `development` · `b5d3b89`  
**Mobile reference** `Desktop/refecter/ecommerce-app` · `feat/refecter` · `34ce32a`  
**အခြေအနေ** အဆင့် ၇.၁ UI/route များ စစ်ဆေးညှိပြီး · staging API/QA (အဆင့် ၈) ဆက်စစ်ရန်

`feat/refecter` ကို ဒီ UI/UX အဆင့်ရဲ့ reference အဖြစ် သုံးမယ်။ Screenshot ငါးပုံက Home အောက်ပိုင်း၊ Categories၊ Search form၊ Product Detail နဲ့ logged-in Account ကို အတည်ပြုထားတယ်။ Home banner နဲ့ screenshot ထဲမပါတဲ့ ဆက်သွားရာ screens တွေအတွက် branch source ကို ကိုးကားမယ်။ မူလ [Agent.md](Agent.md) ထဲက dark theme၊ Featured Products နဲ့ Product Detail overlay ဆိုင်ရာ ဆုံးဖြတ်ချက်တွေကို ဒီအစီအစဉ်နဲ့ အစားထိုးမယ်။

## ပြင်ရမယ့်အစဉ်

### 1. White theme၊ မြန်မာစာနဲ့ shared navigation

- [x] Background ကို white `#FFFFFF`၊ header နဲ့ card surfaces ကို light gray `#F5F5F5`၊ primary action ကို အစိမ်းရင့် `#0B231C` နဲ့ သတ်မှတ်မယ်။ Noto Sans Myanmar၊ အမည်းရောင် စာသားနဲ့ readable line height ကို shared styles မှာ ထည့်မယ်။
- [x] Mobile မှာ full-width bottom bar နဲ့ ပင်မ → အမျိုးအစားများ → ရှာမည် → စျေးခြင်း → မိမိအကောင့် အစဉ်သုံးမယ်။ Desktop မှာ တူညီတဲ့ destinations ကို အပေါ် navigation မှာ ထားမယ်။ Mobile screenshot ပုံစံကို လိုက်ဖို့ tab pages မှာ bar ကို မြင်ရအောင်ထားပြီး detail page သီးသန့် header/back button သုံးမယ်။
- **လက်ခံချက်** မြန်မာစာ ဖြတ်တောက်မနေဘဲ ဖတ်ရမယ်။ 320px မှာ tabs ငါးခု သုံးလို့ရမယ်။ Active tab၊ Cart badge၊ keyboard focus နဲ့ fixed bar အောက်က content ကို စစ်မယ်။ [Theme](../../refecter/ecommerce-app/constants/colors.js) · [Native tabs](../../refecter/ecommerce-app/app/%28tabs%29/_layout.jsx)

- **QA ရလဒ်** Chrome 320px၊ 390px၊ 704px နဲ့ 1366px မှာ theme၊ မြန်မာ font၊ tabs ငါးခု၊ Cart badge နဲ့ direct Product Detail စစ်ပြီး build အောင်တယ်။

### 2. Catalog data နဲ့ route များ အရင်ချိတ်

- [x] API response တွေထဲက banner list၊ category name/count၊ product tags၊ discount၊ stock quantity၊ weight unit/weight နဲ့ wholesale tiers ကို စစ်ပြီး web မှာ လိုအပ်တဲ့ types နဲ့ mapping ပြင်မယ်။ Product URL အတွက် `productCode`၊ ဈေးအတွက် API တန်ဖိုးတွေ သုံးမယ်။
- [x] Native services ရဲ့ `/banners`၊ `/stocks/tags`၊ `/stocks` ရဲ့ tag/discount filters နဲ့ Categories data ကို ကိုးကားမယ်။ Home၊ Categories နဲ့ Search မှာ data ပြန်သုံးနိုင်အောင် cache နဲ့ request duplication စစ်မယ်။
- **လက်ခံချက်** Tag၊ category နဲ့ discount ကို သီးသန့် ခွဲဖော်ပြနိုင်ရမယ်။ Optional fields လွတ်တာ၊ API failure၊ retry၊ empty state နဲ့ image fallback ကို fixture နဲ့ စစ်မယ်။ [Native product services](../../refecter/ecommerce-app/services/products) · [Web catalog](src/data/products.ts)

- **အကောင်အထည်ဖော်ထားပုံ** Catalog တစ်စုံကို ၆၀ စက္ကန့် cache သုံးပြီး request တစ်ခုတည်း ပြန်သုံးတယ်။ Tag နဲ့ discount စာရင်းတွေကို ရောင်းချနေတဲ့ catalog ကနေ စစ်ထုတ်တယ်။ `/banner/:id`၊ `/section/:tag` နဲ့ `/search-results` ကို ဖွင့်နိုင်တယ်။
- **QA ရလဒ်** Live response တွင် banner ၃ ခု၊ tag ၁၆ ခု၊ category ၁၉ ခု အတည်ပြုခဲ့သည်။ Chrome desktop/mobile fixture ဖြင့် route၊ cache၊ retry၊ empty state နဲ့ image fallback စစ်ထားသည်။

### 3. Product Detail ကို စာမျက်နှာအပြည့် ပြောင်း

- [x] Home၊ Category၊ Search Results နဲ့ Favorites ကနေ `/product/:productCode` full page ကို ဖွင့်မယ်။ မြန်မာ title၊ Back၊ image gallery၊ product name/description၊ category၊ stock၊ weight၊ retail နဲ့ wholesale tiers ထည့်မယ်။
- [x] အောက်ဘက်မှာ quantity `− / +` နဲ့ **ပစ္စည်း ဝယ်မယ်** ထားမယ်။ Quantity 0 မှာ CTA ပိတ်ထားပြီး available stock ထက် မကျော်ရဘူး။ Cart ထဲ သိမ်းပြီးရင် **ပစ္စည်း ဆက်ဝယ်မယ်** နဲ့ **Cart ထဲ သွားမယ်** ကို ပြမယ်။
- **လက်ခံချက်** Product ကို ဘယ်ကဖွင့်ဖွင့် သီးသန့် page ပေါ်ရမယ်။ Direct URL၊ reload နဲ့ Back အလုပ်လုပ်ရမယ်။ Back ပြန်တဲ့အခါ မူလစာရင်းရဲ့ query၊ scroll နဲ့ keyboard focus ပြန်ရမယ်။ [Native Product Detail](../../refecter/ecommerce-app/app/product/%5Bid%5D.jsx)

- **QA ရလဒ်** Chrome 320px နဲ့ 1366px browser fixture မှာ full-page URL၊ Search Back scroll/focus၊ stock limits၊ လက်ကားဈေးနဲ့ Cart/Checkout totals၊ retry နဲ့ production build စစ်ထားတယ်။

### 4. Home ရဲ့ banner၊ category shortcuts နဲ့ product sections ပြန်ဖွဲ့

- [x] မြန်မာ header နဲ့ search entry ပြီးရင် API banner carousel၊ category shortcuts၊ လျော့ဈေး section နဲ့ tag တစ်ခုချင်းရဲ့ horizontal product rows အစဉ်လိုက် ပြမယ်။ Banner တစ်ပုံ/အများပုံ၊ dots နဲ့ banner detail လမ်းကြောင်းကို source အတိုင်း ချိတ်မယ်။
- [x] Cards မှာ ပုံ၊ product name၊ `MMK 500` ပုံစံဈေးနဲ့ **ကြည့်မယ်** ကို သုံးမယ်။ **ထပ်ကြည့်မယ်** က discount/tag စာရင်းကို ဖွင့်မယ်။ ရှည်တဲ့စာရင်းတွေအတွက် lazy images နဲ့ windowed rendering ကို လက်တွေ့ layout နဲ့ ကိုက်အောင် သုံးမယ်။
- **လက်ခံချက်** Home screenshot ထဲက product row၊ ခလုတ်နဲ့ spacing ကို mobile မှာ တိုက်ကြည့်မယ်။ Banner အပိုင်းကို branch source နဲ့ တိုက်စစ်ပြီး touch swipe နဲ့ keyboard controls စမ်းမယ်။ [Native Home](../../refecter/ecommerce-app/app/%28tabs%29/index.jsx) · [Carousel](../../refecter/ecommerce-app/app/components/PromotionalBanner.jsx)

- **QA ရလဒ်** Chrome 320px နဲ့ 1366px fixture မှာ banner swipe/keyboard/dots၊ fallback၊ banner/category/tag links၊ discount price နဲ့ Detail ကနေ Home ပြန်တဲ့အခါ horizontal scroll/focus ကို စစ်ထားတယ်။ Native preview limit အတိုင်း row တစ်ခုစီမှာ အများဆုံး product ၅၀ ခု ပြထားပြီး စာရင်းအပြည့်ကို ထပ်ကြည့်မယ် ကနေ ဖွင့်နိုင်တယ်။

### 5. Categories directory နဲ့ category detail ပြောင်း

- [x] Navbar ရဲ့ Category ကို **ပစ္စည်း အမျိုးအစားများ** screen နဲ့ ချိတ်မယ်။ Search field၊ Burmese hint၊ category အမည်၊ ပစ္စည်းစုစုပေါင်းနဲ့ chevron ပါတဲ့ rows ပြမယ်။
- [x] Category row က သက်ဆိုင်ရာ product list ကို ဖွင့်မယ်။ Category slug ပါတဲ့ ရှိပြီးသား links တွေကို ဆက်ဖွင့်နိုင်အောင် route ကို ထိန်းမယ်။
- **လက်ခံချက်** Screenshot #4 ပုံစံနဲ့ search query၊ result counts၊ no match၊ direct category link နဲ့ Back စမ်းမယ်။ [Native Categories](../../refecter/ecommerce-app/app/%28tabs%29/categories.jsx)

- **QA ရလဒ်** Chrome 320px နဲ့ 1366px မှာ API category count နဲ့ fallback၊ category name ရှာဖွေမှု၊ collection ထဲက product name/code ရှာဖွေမှု၊ direct link၊ reload နဲ့ Back flow ကို fixture သုံးပြီး စစ်ထားတယ်။

### 6. Search form နဲ့ Search Results ခွဲ

- [x] **ပစ္စည်း တွေရှာမယ်** screen မှာ product name field နဲ့ category selector ထည့်မယ်။ **ပစ္စည်းရှာမယ်** နှိပ်ရင် စာသားတစ်ခုတည်း၊ category တစ်ခုတည်း သို့မဟုတ် နှစ်ခုလုံးနဲ့ Results page ကို ဖွင့်မယ်။ Field နှစ်ခုလုံးလွတ်ရင် မြန်မာလို validation ပြမယ်။
- [x] Existing `/search?q=...` links ကို Results သို့ ဆက်ဖွင့်နိုင်အောင် ချိတ်မယ်။ ရလာတဲ့စာရင်းမှာ virtual scroll သုံးပြီး full-page Product Detail ကနေ Results သို့ ပြန်တဲ့အခါ filter နဲ့ scroll ပြန်ရမယ်။
- **လက်ခံချက်** Screenshot #3 ရဲ့ layout၊ submit၊ Category only၊ name only၊ combined filters၊ empty results နဲ့ reload စမ်းမယ်။ [Native Search](../../refecter/ecommerce-app/app/%28tabs%29/search.jsx) · [Native results](../../refecter/ecommerce-app/app/search-results.jsx)

- **QA ရလဒ်** Chrome 320px နဲ့ 1366px fixture မှာ form validation၊ filter သုံးမျိုး၊ virtualized Results၊ query အဟောင်း URL၊ reload၊ no match နဲ့ Detail ကနေ Back ပြန်တဲ့အခါ scroll/focus ပြန်ရတာကို စစ်ထားတယ်။

### 7. Account၊ Cart နဲ့ checkout UI ညှိ

- [x] Logged-in Profile ကို Screenshot #2 အတိုင်း **မိမိအကောင့် အသေးစိတ်**၊ **မှာယူမှု အနှစ်ချုပ်**၊ **နေရပ် လိပ်စာ**၊ **Chat**၊ **အကောင့်မှထွက်မယ်** card menu ပုံစံ ပြောင်းမယ်။ ရှိပြီးသား login/signup၊ OTP၊ session နဲ့ customer profile/shipping flow ကို UI အသစ်ထဲ ချိတ်မယ်။
- [x] Cart empty/filled states၊ quantity၊ total၊ checkout form နဲ့ confirmation ကို white theme နဲ့ မြန်မာ action စာသားတွေ သုံးပြီး ပြန်ညှိမယ်။ UI စမ်းသပ်မှုမှာ လက်ရှိ demo checkout ကို သုံးမယ်။ Production order history၊ Chat၊ payment နဲ့ delivery အတွက် သက်ဆိုင်ရာ API contract အတည်ပြုပြီးမှ live integration လုပ်မယ်။ Sample orders ကို sample အဖြစ် label တပ်မယ်။
- **လက်ခံချက်** Guest/login/logout၊ address save၊ Cart/Favorites persistence၊ quantity/total နဲ့ demo checkout တစ်ကြိမ် submit စမ်းမယ်။ [Native Profile](../../refecter/ecommerce-app/app/%28tabs%29/profile.jsx) · [Native Cart](../../refecter/ecommerce-app/app/%28tabs%29/cart.jsx)

- **QA ရလဒ်** Chrome desktop နဲ့ 320px fixture မှာ account login/logout၊ နာမည်/လိပ်စာ save နဲ့ prefill၊ နမူနာ orders၊ Cart quantity/total နဲ့ demo checkout review၊ duplicate submit နဲ့ receipt စစ်ထားတယ်။

### 7.1. Screenshot အပြင်က branch screens တွေကို ပြည့်စုံအောင် စစ်

အောက်က screens တွေကို storefront ရဲ့ အဓိက UI ပြီးတဲ့အခါ ဒီအစဉ်အတိုင်း ဆက်စစ်မယ်။

1. [x] **Storefront အပိုစာမျက်နှာများ** — Banner detail (`/banner/:id`)၊ tag/discount lists (`/section/:tag`)၊ New Arrivals (`/new-arrivals`)၊ Favorites (`/favorites`)၊ Catalog loading/error (`CatalogLayout`) နဲ့ Storage notice တွေကို `WindowedProductGrid`၊ Back button header နဲ့ မြန်မာ UI အဖြစ် ညှိပြီး။ [Native routes](../../refecter/ecommerce-app/app)
2. [x] **Account ဝင်ပေါက်နဲ့ အချက်အလက်ပြင်ဆင်မှု** — Login၊ Sign Up၊ OTP၊ Forgot Password၊ Reset Password၊ `authMessage` error strings နဲ့ Account Detail (`/account-detail`) ကို မြန်မာ UI နဲ့ Back navigation ညှိပြီး။ (Phone-change OTP ကို staging SMS API contract ရမှ ဆက်ချိတ်မယ်။) [Native auth](../../refecter/ecommerce-app/app/auth) · [Account detail](../../refecter/ecommerce-app/app/account-detail.jsx)
3. [x] **လိပ်စာ၊ အမှာစာနဲ့ Customer Service** — Address list/edit (`/address`, `/address/:addressId`)၊ Order History (`/order-history`)၊ Order Detail (`/order-detail/:orderId`) နဲ့ Chat (`/chat`) ကို consistent Back button header နဲ့ ညှိပြီး။ (Live order history နဲ့ Chat end-to-end ကို staging data ရမှ ဆက်စမ်းမယ်။) [Address](../../refecter/ecommerce-app/app/address.jsx) · [Order history](../../refecter/ecommerce-app/app/order-history.jsx) · [Chat](../../refecter/ecommerce-app/app/chat.jsx)
4. [x] **Production checkout flow** — Cart → Terms & Conditions (`/terms-and-conditions`) → Demo Checkout အဆင့် ၁–၄ (`/checkout`) နဲ့ confirmation receipt ကို ချိတ်ဆက်ညှိပြီး။ (Production delivery rules၊ live payment gateway နဲ့ order status တွေကို staging integration မှာ အတည်ပြုမယ်။) [Terms](../../refecter/ecommerce-app/app/terms-and-conditions.jsx) · [Checkout entry](../../refecter/ecommerce-app/app/checkout-step1.jsx) · [Payment result](../../refecter/ecommerce-app/app/payment_result.jsx)
5. [x] **Support routes** — `CatalogLayout` loading/error UI နဲ့ `NotFoundPage` (`*`) ကို မြန်မာ UI ပြောင်းပြီး standalone detail routes တွေမှာ bottom bar ဖျောက်/Back button ညှိထားတယ်။ (`npm run lint`, `npm run typecheck`, `npm run build` အောင်မြင်။) [Native settings](../../refecter/ecommerce-app/app/settings.jsx) · [Root layout](../../refecter/ecommerce-app/app/_layout.jsx)

### 8. Screenshot parity နဲ့ release QA

- [ ] Screenshot ငါးပုံအတွက် အလားတူ scroll position နဲ့ data state ကို fixture ဖြင့် ပြင်ဆင်မယ်။ 320px နဲ့ 390px mobile၊ 1366px desktop မှာ theme၊ စာလုံး၊ spacing၊ cards၊ အောက်ခြေ action bar၊ overflow နဲ့ keyboard/tab order စစ်မယ်။
- [ ] Home → Detail → Cart၊ Categories → Collection → Detail၊ Search → Results → Detail → Back နဲ့ Login → Profile → Address → Checkout flow တွေ စမ်းမယ်။ Loading/error/retry၊ back/forward/reload၊ fixed bar overlap နဲ့ reduced motion ကို regression စစ်မယ်။
- [ ] `npm run lint`၊ `npm run typecheck`၊ `npm run build` နဲ့ production preview စစ်မယ်။ Live catalog ကို read-only စမ်းပြီး account၊ demo checkout နဲ့ အမှားအခြေအနေတွေကို fixture သို့မဟုတ် သတ်မှတ်ထားတဲ့ staging account နဲ့ စစ်မယ်။ အဆင့်တစ်ခုချင်းရဲ့ ရလဒ်၊ ကျန်တဲ့ integration နဲ့ screenshot ကွာခြားချက်တွေကို ဒီဖိုင်ထဲ မှတ်မယ်။
