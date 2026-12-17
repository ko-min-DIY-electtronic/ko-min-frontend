# Checkout UI/UX Plan (App `feat/refecter` UI အတိုင်း)

**ရက်စွဲ** 2026-12-17  
**Target** `ko-min-frontend` (`src/pages/CheckoutPage.tsx`, `src/pages/CheckoutPage.css`)  
**Reference** `ecommerce-app` (`feat/refecter`) — `checkout-step1.jsx` .. `checkout-step4.jsx`, `add-address.jsx`

> **Scope မှတ်ချက်** — ယခုအဆင့်တွင် Mobile App ၏ ၄ ဆင့် Checkout UI/UX ပုံစံအတိုင်း အတိအကျ ပြန်တည်ဆောက်ပြီး၊ **Address API** (`customerRequest('shipping-address', ...)` / `session.addresses`) ကို တိုက်ရိုက် ချိတ်ဆက်အသုံးပြုမည်။ Guest/Demo account အတွက် local fallback ဆက်ထားပြီး၊ Live delivery zone/fee API နှင့် Live payment gateway/createOrder API ကို နောက်အဆင့် (staging integration) တွင် ဆက်ချိတ်မည်။

---

## ၁။ Shared Layout၊ Header နှင့် Bottom Action Bar

**အခြေအနေ — ပြီးစီး (2026-12-17)**။ Checkout အဆင့် ၁–၄ တွင် shared header၊ မြန်မာဂဏန်း step badge၊ desktop နှစ်ခလုတ် bar နှင့် mobile fixed action bar ထည့်ပြီး။ Action bar အတွက် mobile bottom navigation ကို checkout အတွင်း ဖျောက်ထားသည်။ `npm run lint` နှင့် `npm run build` အောင်မြင်။

App ၏ Checkout screens ၄ ခုလုံးတွင် တူညီသော layout ကို သုံးမည် —

- **Top Header**:
  - ဘယ်ဘက်: Back arrow (`←`) + Title `စစ်ဆေးပါ`
  - ညာဘက်: `စုစုပေါင်း အဆင့် ၄ ဆင့်` (muted text)
- **Section Header Row**:
  - ဘယ်ဘက်: အဆင့်ခေါင်းစဉ် (ဥပမာ `အရေးကြီးသော အချက်အလက်များ`)
  - ညာဘက်: Rounded pill badge (`အဆင့် နံပါတ် ၁` .. `အဆင့် နံပါတ် ၄`)
- **Bottom Action Bar** (mobile တွင် အောက်ခြေ fixed bar၊ desktop တွင် card/container အောက်ခြေ ၂ ခလုတ်ညီတူ):
  - ဘယ်ဘက်: `ပြန်သွားမယ်` (white background, border `#D4D4D4`, pill shape `border-radius: 999px`)
  - ညာဘက်: Primary dark green `#0B231C` pill button (`မှန်ကန်ပါတယ်` / `ငွေပေးချေမယ်` / `အော်ဒါတင်မယ်`)

---

## ၂။ အဆင့် ၁ — အရေးကြီးသော အချက်အလက်များ (`checkout-step1.jsx` ပုံစံ)

**အခြေအနေ — ပြီးစီး**။ Account ဆက်သွယ်ရန် cards၊ သိမ်းထားတဲ့ လိပ်စာရွေးချယ်မှုနဲ့ လိပ်စာအသေးစိတ် ပြပြီး။ လိပ်စာအသစ်ထည့်ရန် လက်ရှိ Address API form ကို ပြန်သုံးထားသည်။ Local test API ဖြင့် လိပ်စာရွေးခြင်း၊ အသစ်ထည့်ပြီး အလိုအလျောက် ရွေးခြင်း၊ Step 2 သို့ ဆက်သွားခြင်းနှင့် guest checkout ကို စစ်ပြီး။

- **Header Badge**: `အဆင့် နံပါတ် ၁`
- **Section 1: `ဆက်သွယ်ရန်`**
  - Account ဝင်ထားသော `session.user.name` နှင့် `session.user.phoneNumber` ကို အလိုအလျောက် ဖြည့်ပြမည် (editable input အစား read-only info cards ၂ ခု ဘေးချင်းယှဉ်):
    - Card 1: Icon + `နာမည်` + User name
    - Card 2: Icon + `ဖုန်းနံပါတ်` + Phone number
  - (Account မဝင်ရသေးပါက `/login` သို့ သွားရန် prompt သို့မဟုတ် demo profile fallback ပြမည်)
- **Section 2: `ပို့ဆောင်ရမယ့် နေရပ်လိပ်စာ`**
  - ခေါင်းစဉ်ဘေး ညာဘက်တွင် `လိပ်စာ ထည့်မယ်` dark button ထားမည် (နှိပ်လျှင် **လိပ်စာအသစ် ထည့်မယ်** form/modal ပွင့်မည်)။
  - **Saved Addresses Selector**: `session.addresses` ထဲမှ သိမ်းထားပြီးသား လိပ်စာများကို pill buttons (ဥပမာ `Work`, `Home`, `Yangon latha`) အဖြစ် ပြပြီး ရွေးချယ်နိုင်မည်။
  - **ရွေးထားသော လိပ်စာ Cards**:
    - 2-column row:
      - Card 1: Building icon + `မြို့` + selected `city`
      - Card 2: Home icon + `မြို့နယ်` + selected `township`
    - Full-width card: Pin icon + `ပို့ဆောင်ရန် လိပ်စာ အတိအကျ` + selected `address`
  - လိပ်စာ မရွေးရသေးပါက / မရှိသေးပါက `မှန်ကန်ပါတယ်` နှိပ်ချိန်တွင် မြန်မာလို validation message ပြမည်။

---

## ၃။ လိပ်စာအသစ် ထည့်မယ် (`add-address.jsx` ပုံစံ + Address API)

**အခြေအနေ — ပြီးစီး**။ Checkout မှာ လိပ်စာ form cards ၄ ခု၊ Back/Cancel နဲ့ အောက်ခြေ action buttons ထည့်ပြီး။ မြို့နဲ့ မြို့နယ် dropdown တွေက `GET /delivery` စာရင်းကို သုံးပြီး မြို့ပြောင်းရင် မြို့နယ်ကို ပြန်ရွေးရမယ်။ Address API ဖြင့် သိမ်းပြီး Step 1 မှာ သိမ်းလိုက်တဲ့ လိပ်စာကို အလိုအလျောက် ရွေးပေးမယ်။ ဒီ lookup ကို dropdown အတွက် သုံးထားပြီး ပို့ဆောင်နိုင်မှုနဲ့ ပို့ဆောင်ခတွက်ချက်မှုကို နောက်အဆင့်မှာ ဆက်ချိတ်မယ်။

**Local QA** — လိုအပ်တဲ့အချက်အလက် စစ်ဆေးခြင်း၊ စာရင်းဖတ်မရလျှင် ပြန်ဖတ်ခြင်း၊ save ပြန်စမ်းခြင်းနဲ့ သိမ်းလိုက်တဲ့လိပ်စာ အလိုအလျောက် ရွေးခြင်းတို့ကို browser ဖြင့် စစ်ပြီး။

Step 1 ၏ `လိပ်စာ ထည့်မယ်` မှ `/checkout/add-address` စာမျက်နှာကို ဖွင့်မည်။ Step 1 နဲ့ လိပ်စာအသစ် စာမျက်နှာနှစ်ခုလုံးကို `feat/refecter` နှင့် screenshot များအတိုင်း mobile layout ညှိထားသည်။

- **Header**: `← လိပ်စာအသစ် ထည့်မယ်`
- **Form Cards** (တစ်ခုချင်းစီ light surface `#F5F5F5` rounded card ပုံစံ):
  1. Pin icon + `လိပ်စာ နာမည်` (input — ဥပမာ `Yangon latha`, `Work`, `Home`)
  2. Pin icon + `ပို့ဆောင်ရန် လိပ်စာ အတိအကျ` (input — ဥပမာ `19 street`)
  3. Building icon + `မြို့` (select/dropdown — ဥပမာ `Yangon`, `Mandalay` စသည်)
  4. Home icon + `မြို့နယ်` (select/dropdown — ဥပမာ `Hlaing`, `Latha` စသည်)
- **Bottom 2 Buttons**:
  - `မလုပ်တော့ပါ` (outlined button → Step 1 သို့ ပြန်မည်)
  - `လိပ်စာအသစ် ထည့်မယ်` (dark button → Address API ခေါ်မည်)
- **API Integration**:
  - `customerRequest<{ session: CustomerSession }>('shipping-address', { body: { note, address, city, township, create: 'true' } })` ကို ခေါ်ပြီး `establish(session)` ဖြင့် session ထဲက `addresses` ကို ချက်ချင်း update လုပ်မည်။
  - သိမ်းပြီးသည်နှင့် Step 1 သို့ ပြန်ရောက်ကာ အသစ်ထည့်လိုက်သော လိပ်စာကို အလိုအလျောက် selected ဖြစ်နေစေမည်။

---

## ၄။ အဆင့် ၂ — ဝယ်ယူထားသော ပစ္စည်းများ (`checkout-step2.jsx` ပုံစံ · Address Confirmed ပြီး)

**အခြေအနေ — ပြီးစီး**။ ပစ္စည်းအမျိုးအစားအရေအတွက်၊ တစ်မျိုးစီ၏ အရေအတွက်၊ အမည်၊ ရှိသည့် အလေးချိန်နဲ့ လက်ကားဈေးအပါအဝင် သက်ဆိုင်ရာ ပစ္စည်းစုစုပေါင်းကို ပြသည်။ Order summary တွင် demo ပို့ဆောင်ခ `MMK 0` နှင့် ကျသင့်ငွေကို ပြထားသည်။ Live ပို့ဆောင်ခနဲ့ ဝန်ပိုကြေးကို delivery integration အဆင့်တွင် ဆက်ချိတ်မည်။

**Local QA** — အကောင့်လိပ်စာ အတည်ပြုပြီး Step 2 ရောက်ခြင်း၊ အလေးချိန်ရှိ/မရှိ ပစ္စည်း၊ လက်ကားဈေး၊ demo ပို့ဆောင်ခ၊ ကျသင့်ငွေနှင့် Step 1–3 navigation ကို browser ဖြင့် စစ်ပြီး။

- **Header Badge**: `အဆင့် နံပါတ် ၂`
- **Title**: `ဝယ်ယူထားသော ပစ္စည်းများ`
- **Item List**:
  - Sub-header: `ပစ္စည်းများစာရင်း` (ဘယ်) · ပစ္စည်းစာရင်း၏ အမျိုးအစားအရေအတွက် (ညာ)
  - Row တစ်ခုချင်းစီ:
    - ဘယ်: `{quantity} ခု`
    - အလယ်: Product name + weight (ရှိလျှင် ဥပမာ `0.5 kg`)
    - ညာ: `MMK {lineTotal}`
- **Summary Card (`အော်ဒါ အကျဉ်းချုပ်`)**:
  - `စုစုပေါင်း` — `MMK {subtotal}`
  - `ပို့ဆောင်ခ` — Demo `MMK 0` ကို ပြပြီး live delivery API ချိတ်ချိန်တွင် အစားထိုးမည်။
  - Divider line
  - Bold `စုစုပေါင်း` — `MMK {grandTotal}`
- **Bottom Buttons**: `ပြန်သွားမယ်` (Step 1) · `မှန်ကန်ပါတယ်` (Step 3)

---

## ၅။ အဆင့် ၃ — ငွေပေးချေမှုဆိုင်ရာ အချက်အလက်များ (`checkout-step3.jsx` ပုံစံ)

**အခြေအနေ — ပြီးစီး**။ `အိမ်အရောက်ငွေချေ` နဲ့ `ငွေကြိုရှင်း` ကို ရွေးနိုင်ပြီး ငွေကြိုရှင်းအတွက် `feat/refecter` က KBZPay logo ပါတဲ့ နည်းလမ်းကို အလိုအလျောက် ရွေးပေးသည်။ `ငွေပေးချေမယ်` က Step 4 review ကို ဖွင့်သည်။ Live payment gateway နဲ့ ငွေပေးချေမှု ရရှိနိုင်မည့် စည်းမျဉ်းများကို staging integration အဆင့်တွင် ဆက်ချိတ်မည်။

**Local QA** — COD နဲ့ KBZPay နှစ်မျိုးလုံး၊ Step 4 review၊ Back ပြန်လာလျှင် ရွေးထားသည့် နည်းလမ်း ဆက်ရှိခြင်းနှင့် demo confirmation ကို browser ဖြင့် စစ်ပြီး။

- **Header Badge**: `အဆင့် နံပါတ် ၃`
- **Title**: `ငွေပေးချေမှုဆိုင်ရာ အချက်အလက်များ`
- **Section 1: `ငွေပေးချေမှု`**
  - Radio card options:
    - `ငွေကြိုရှင်း` (Prepaid)
    - `အိမ်အရောက်ငွေချေ` (Cash on Delivery)
- **Section 2: `ငွေပေးချေမှု နည်းလမ်း`** (`ငွေကြိုရှင်း` ရွေးထားချိန်တွင် ပြမည်)
  - Radio card with icon: `KBZPay` (logo icon + label + radio indicator)
- **Bottom Buttons**: `ပြန်သွားမယ်` (Step 2) · `ငွေပေးချေမယ်` (Step 4 သို့ သွားမည်)

---

## ၆။ အဆင့် ၄ — အော်ဒါ အကျဉ်းချုပ်နှင့် အတည်ပြုခြင်း (`checkout-step4.jsx` ပုံစံ)

**အခြေအနေ — ပြီးစီး**။ ဝယ်ယူသူနဲ့ ပို့ဆောင်ရန်လိပ်စာ cards၊ ပစ္စည်းစာရင်း၊ Step 2 နဲ့ တူညီသော ကျသင့်ငွေ၊ ငွေသား/KBZPay နည်းလမ်းတို့ကို ပြထားသည်။ `ပြောင်းလဲရန်` နဲ့ `ပြန်စစ်မယ်` က Step 3 သို့ ပြန်သွားမည်။ `အော်ဒါ တင်မယ်` က demo receipt တစ်စောင် ထုတ်ပေးပြီး စျေးခြင်းကို ရှင်းမည်။ Live order နဲ့ payment API ကို staging integration တွင် ဆက်ချိတ်မည်။

**Local QA** — အကောင့်လိပ်စာ၊ ပစ္စည်းဖိုးနဲ့ demo ပို့ဆောင်ခ၊ COD မှ KBZPay သို့ ပြောင်းခြင်း၊ နှစ်ချက်နှိပ်ရာတွင် receipt တစ်စောင်သာ ရခြင်းနှင့် cart ရှင်းခြင်းကို browser ဖြင့် စစ်ပြီး။

- **Header Badge**: `အဆင့် နံပါတ် ၄`
- **Title**: `အော်ဒါ အကျဉ်းချုပ်`
- **Sections**:
  1. ဆက်သွယ်ရန် (`နာမည်`, `ဖုန်းနံပါတ်`) + ရွေးထားသော ပို့ဆောင်ရမည့် လိပ်စာ
  2. `ဝယ်ယူထားသော ပစ္စည်းများ` list
  3. `အော်ဒါ အကျဉ်းချုပ်` (ပစ္စည်းဖိုး + ပို့ဆောင်ခ + စုစုပေါင်း)
  4. `ငွေပေးချေမှု` + `ပြောင်းလဲရန်` button (နှိပ်လျှင် Step 3 သို့ ပြန်သွားမည်)
- **Bottom Buttons**: `ပြန်စစ်မယ်` (Step 3) · `အော်ဒါ တင်မယ်` (Demo order confirmation receipt ပြပြီး cart ရှင်းမည်)

---

## ၇။ ပြင်ဆင်မည့် ဖိုင်များနှင့် Verification

- **Code files** (အတည်ပြုပြီးမှ ပြင်ဆင်မည်):
  - `src/pages/CheckoutPage.tsx` — 4-step App UI flow + inline/modal `လိပ်စာအသစ် ထည့်မယ်` + `shipping-address` API integration
  - `src/pages/CheckoutPage.css` — Mobile App screenshot များနှင့် ကိုက်ညီသော card, badge, radio, summary နှင့် sticky bottom bar styles (320px/390px mobile + desktop responsive)
- **Verification**:
  - `npm run lint`, `npm run typecheck`, `npm run build`
  - Step 1 (Account info + Address API add/select) → Step 2 (Items + Summary) → Step 3 (Payment selection) → Step 4 (Final summary + Demo receipt) ကို 320px, 390px နှင့် 1366px တွင် စစ်ဆေးမည်။
