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

**အခြေအနေ — ပြီးစီး**။ ပစ္စည်းအမျိုးအစားအရေအတွက်၊ တစ်မျိုးစီ၏ အရေအတွက်၊ အမည်၊ ရှိသည့် အလေးချိန်နဲ့ လက်ကားဈေးအပါအဝင် သက်ဆိုင်ရာ ပစ္စည်းစုစုပေါင်းကို ပြသည်။ Order summary တွင် customer အတွက် delivery quote နှင့် ကျသင့်ငွေ ပြသည်။ Guest demo အတွက် ပို့ဆောင်ခ `MMK 0` ပြသည်။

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
  - `ပို့ဆောင်ခ` — Customer အတွက် server quote၊ Guest demo အတွက် `MMK 0` ပြမည်။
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

### KBZPay Web integration — အဆင့် ၁၊ ပို့ဆောင်ခ

**Local QA** — ပို့၍မရသောလိပ်စာ၊ ၂ kg အထိ ဝန်ပိုကြေး မရှိခြင်း၊ ၃.၂ kg ဝန်ပိုကြေးနှင့် Step 2၊ Step 4၊ demo receipt တို့တွင် ကျသင့်ငွေ တူညီခြင်းကို browser ဖြင့် စစ်ပြီး။

- Login ဝင်ထားသော customer အတွက် checkout က သိမ်းထားတဲ့ လိပ်စာ ID၊ product code နဲ့ quantity ကို same-origin `delivery-quote` ဆီ ပို့သည်။ Web server က လိပ်စာပိုင်ရှင် စစ်ပြီး `/delivery/matcher` နဲ့ `/stocks/{productCode}` ကို ဖတ်ကာ အခြေခံပို့ဆောင်ခ၊ အလေးချိန်နဲ့ ဝန်ပိုကြေးတွက်သည်။ Step 2 နဲ့ Step 4 က quote တစ်ခုတည်းကို သုံးသည်။ Guest demo က `MMK 0` ဆက်ပြသည်။
- PDF စည်းမျဉ်းအတိုင်း ပထမ ၂ kg အတွက် ဝန်ပိုကြေး မကောက်ဘဲ ကျော်သည့် အလေးချိန်ကို တစ် kg ဆီ အပေါ်သို့ ဝိုင်းယူသည်။ လက်ရှိ checkout quote က kg နဲ့ g ကို ကိုင်တွယ်သည်။
- Live `POST /order` မချိတ်ခင် deploy ထားသော backend contract ကို အတည်ပြုရန်။ Local `origin/komin/api` က PDF ထဲက `finalAmount`/KPay precreate contract နဲ့ ကိုက်ပြီး local `origin/prod/api` မှာ ပို့ဆောင်ခကို ၀.၅ kg အဆင့်နဲ့ ပြန်တွက်သည်။

### KBZPay Web integration — အဆင့် ၂၊ Order API

- Web server က session ပိုင်တဲ့ address၊ stock ID၊ လက်ရှိ retail/discount/wholesale ဈေး၊ delivery zone နဲ့ ပို့ဆောင်ခတို့ကို ပြန်စစ်တွက်ပြီး PDF payload အတိုင်း `POST /order` ပို့သည်။ Review မှာပြခဲ့တဲ့ ကျသင့်ငွေ သို့မဟုတ် ပို့ဆောင်ခ ပြောင်းလျှင် order မတင်ဘဲ quote ပြန်ယူခိုင်းသည်။
- `201` နှင့် KBZPay precreate အောင်မြင်လျှင် pending order ID ကို သိမ်းပြီး signed payment URL ကို ထို tab အတွက် သိမ်းသည်။ Order ရလဒ် မသေချာလျှင် အလိုအလျောက် ပြန်မပို့ဘဲ Order History ကို စစ်ခိုင်းသည်။
- **Deployment စစ်ဆေးမှု** — Live matcher သည် auth မရှိလျှင် `401`၊ `/version` သည် `404`၊ `/switches` သည် `200` ပြန်သည်။ ဒီ read-only responses ဖြင့် deployed order က ၁ kg သို့မဟုတ် ၀.၅ kg အဆင့်သုံးကြောင်း မဆုံးဖြတ်နိုင်သေးပါ။ Live order flag ၏ default သည် `false` ဖြစ်ပြီး deploy မှာ ဖွင့်ရန် အောက်က Senior review အပိုင်းကို ကြည့်ပါ။
- **Local QA** — ၃.၂ kg ဝန်ပိုကြေးနှင့် PDF payload၊ ကျသင့်ငွေပြောင်းလဲမှု၊ double-click၊ reload ပြီး pending ဆက်ရှိခြင်း၊ မသေချာသော `503` နှင့် cart ဆက်ရှိခြင်းကို browser ဖြင့် စစ်ပြီး။

### KBZPay Web integration — အဆင့် ၃၊ Browser redirect

- `အော်ဒါ တင်မယ်` click လုပ်လျှင် payment အတွက် tab အသစ် ဖွင့်ထားပြီး `POST /order` အောင်မြင်မှ PDF ထဲက KBZPay HTTPS URL ကို ထို tab မှာ ဖွင့်သည်။ API URL ကို သုံးလို့မရလျှင် backend မှ ထုတ်ပေးသော signed fields ဖြင့် `komindiystore.com/kpay-redirect` ကို သုံးသည်။ လက်ခံထားသော HTTPS host နှင့် path ကို server နဲ့ browser နှစ်ဖက်စလုံး စစ်သည်။
- မူလ checkout tab မှာ pending order နှင့် `KBZPay ဖြင့် ဆက်ငွေချေမယ်` link ပြသည်။ Browser က auto tab ကို ပိတ်ထားလျှင် ထို link ဖြင့် tab အသစ်မှာ ဆက်ငွေချေနိုင်ပြီး order ထပ်မတင်ပါ။
- **Local QA** — Direct URL၊ signed redirect၊ Back/reload၊ resume link၊ လက်မခံသော host နှင့် မသေချာသော order response တို့ကို local test API နှင့် browser ဖြင့် စစ်ပြီး။ Payment pages ကို browser test ထဲမှာ mock လုပ်ထားသည်။
- **New-tab QA** — Local test API မှ order တစ်ခုပဲ ဖန်တီးပြီး payment tab သီးသန့်ဖွင့်ခြင်း၊ မူလ checkout tab ကျန်ခြင်း၊ popup ပိတ်ထားလျှင် order ထပ်မတင်ဘဲ manual link ဖြင့် ဖွင့်ခြင်းနှင့် paid/cancelled cart အခြေအနေတို့ကို စစ်ပြီး။ Live order flag ပိတ်ထားသည့် run တွင် စမ်းသပ် အော်ဒါပဲ ပြသည်။

### Senior review — Step 4 live order နှင့် deploy config

1. Deploy မှာ storefront နဲ့ same-origin `/api/customer-auth/*` handler ကို HTTPS ဖြင့် တွဲထားပါ။ **Web server runtime** မှာ `KOMIN_KBZPAY_ORDER_ENABLED=true` နှင့် သုံးမည့် `VITE_API_BASE_URL=https://api.komindiystore.com/api/v1` ကို သတ်မှတ်ပြီး restart သို့မဟုတ် redeploy လုပ်ပါ။ Developer စက်ရဲ့ `.env.local` setting က deploy ဆီ မရောက်ပါ။ Live API ၏ ဝန်ပိုကြေးစည်းမျဉ်းကို deploy စစ်ဆေးချိန်တွင် အတည်ပြုရန် ကျန်သည်။
2. Login ဝင်ပြီး Step 4 မှာ `အော်ဒါ တင်မယ်` ကို တစ်ကြိမ်နှိပ်ပါ။ Browser မှ `POST /api/customer-auth/checkout-order` ခေါ်ပြီး web server က လိပ်စာ၊ stock၊ ဈေးနှုန်းနဲ့ ပို့ဆောင်ခ ပြန်စစ်ကာ live `POST /api/v1/order` ဆီ ပို့သည်။ `201` ပြန်လာပြီး KBZPay precreate အောင်မြင်လျှင် `orderId` သိမ်းပြီး KBZPay link ကို tab အသစ်မှာ ဖွင့်သည်။ Popup ပိတ်ထားလျှင် မူလ tab မှ `KBZPay ဖြင့် ဆက်ငွေချေမယ်` ကိုသုံးနိုင်သည်။
3. ငွေမချေသေးဘဲ မူလ checkout tab ၏ Network မှ `GET /api/customer-auth/orders/{orderId}` response ထဲက `order.status` ကို စစ်ပါ။ Web server က `GET /api/v1/order/{orderId}` ဆီ ဆက်ခေါ်ပြီး backend အတည်ပြုချက် မရမချင်း `pending` ဖြစ်သင့်သည်။ Review အတွက် production order တင်ခြင်းနှင့် ငွေချေခြင်းကို ဒီမှတ်တမ်းရေးချိန်တွင် မလုပ်ထားသေးပါ။

### KBZPay Web integration — အဆင့် ၄၊ Payment status နှင့် cart

- Browser က `/kpay-success` သို့ ပြန်လာလျှင် မူလ pending order ID ပါသော `/api/customer-auth/orders/{orderId}` ကို ဖတ်သည်။ Return URL ၏ status သို့မဟုတ် order ID ကို ငွေချေမှု အတည်ပြုချက်အဖြစ် မသုံးပါ။ Pending ကို ၃ စက္ကန့်ခြား အများဆုံး အကြိမ် ၂၀ ထပ်စစ်ပြီး လိုအပ်လျှင် ကိုယ်တိုင် ပြန်စစ်နိုင်သည်။ Browser Back ဖြင့် ပြန်လာသည့်အခါလည်း စစ်ဆေးသည်။
- Embedded WebView မှာ Ecommerce App ရဲ့ `kominOpenKbzpay` bridge က signed payment URL ကို system browser ဖြင့် ဖွင့်ပေးပြီး App ပြန်ပေါ်လာချိန်တွင် မူလ storefront origin ပေါ်က `/kpay-success` ကို ဖွင့်ပေးသည်။ အခြား host များက `/kpay-success` သို့မဟုတ် `/payment_result` ကို ဖွင့်နိုင်သည်။ မူလ checkout ကို ဆက်သုံးပြီး WebView foreground event မရသည့်အခါ `window.dispatchEvent(new Event('komin:kbzpay-return'))` ကို ခေါ်နိုင်သည်။ Order ID နှင့် payment status ကို event ထဲ ဖြည့်ပေးရန် မလိုပါ။
- ငွေချေမှု အတည်ပြု/ပယ်ဖျက်ရလဒ်ကို ပြပြီးနောက်မှ WebView return route ရောက်လာလျှင်လည်း တူညီသော customer နှင့် storefront origin အတွက် နောက်ဆုံးသိမ်းထားသည့် order ID ဖြင့် result ကို ပြန်စစ်သည်။ ပုံမှန် checkout က ပြီးဆုံးထားသည့် အော်ဒါကို ကျော်ပြီး အော်ဒါအသစ် စတင်နိုင်သည်။
- Backend က တူညီသော order ID၊ KPay method နှင့် ကျသင့်ငွေတို့ကို ပြန်ပေးပြီး paid status ရမှ ဝယ်ထားတဲ့ ပစ္စည်းအရေအတွက်ကို cart မှ တစ်ကြိမ်သာ နုတ်သည်။ Pending၊ cancelled သို့မဟုတ် status မစစ်နိုင်သောအော်ဒါများအတွက် cart ကို ထားသည်။
- **Local QA** — Return URL မှ status မှားပေးသည်ကို မယုံခြင်း၊ pending မှ confirmed သို့ polling ဖြင့် ပြောင်းခြင်း၊ ဝယ်ထားသည့် အရေအတွက်သာ နုတ်ခြင်း၊ အော်ဒါဟောင်းကို ပြန်စစ်ရာတွင် ထပ်မနုတ်ခြင်းနှင့် cancelled cart ဆက်ရှိခြင်းတို့ကို browser ဖြင့် စစ်ပြီး။

### KBZPay Web integration — အဆင့် ၅၊ Local end-to-end QA နှင့် Staging

- **Staging — Blocked (2026-12-18)**။ Repo config တွင် production API ပဲ တွေ့ရပြီး GitHub deployment metadata တွင် staging record မတွေ့ပါ။ Staging API၊ storefront return URL နဲ့ KBZPay sandbox test access လိုသည်။ Production order သို့မဟုတ် payment ကို staging QA အဖြစ် မတင်ထားပါ။
- **ဝန်ပိုကြေး စစ်ရန်**။ ၂ kg သည် အခြေခံပို့ဆောင်ခ ပဲကျရမည်။ ၃.၂ kg နှင့် အခြေခံပို့ဆောင်ခ ၂,၅၀၀ ကျပ်၊ ဝန်ပိုနှုန်း ၅၀၀ ကျပ် ဖြစ်လျှင် ၁ kg စည်းမျဉ်းတွင် ပို့ဆောင်ခ ၃,၅၀၀ ကျပ်၊ ၀.၅ kg စည်းမျဉ်းတွင် ၄,၀၀၀ ကျပ် ကျမည်။ Staging backend က ကိုယ်တိုင်တွက်သော quote သို့မဟုတ် deployed code/config ဖြင့် စည်းမျဉ်းကို အတည်ပြုရန်။ `POST /order` response က request ထဲက `finalAmount` ကိုပဲ ပြန်ပေးလျှင် စည်းမျဉ်းအတွက် သီးခြားအထောက်အထား မဖြစ်ပါ။
- **E2E စစ်ရန်**။ Staging test account ဖြင့် လိပ်စာရွေး → Step 2/4 ကျသင့်ငွေ တိုက်စစ် → order တစ်ခု တင် → KBZPay sandbox ငွေချေ → staging `/kpay-success` သို့ ပြန် → မူလ order ID ၏ Order Detail ကို စစ်ရန်။ Pending အချိန် cart ဆက်ရှိပြီး backend အတည်ပြုပြီးမှ ဝယ်ထားသော အရေအတွက် တစ်ကြိမ်သာ နုတ်ရမည်။ Sandbox မအောင်မြင်/ပယ်ဖျက် case တွင် cart မပြောင်းရပါ။
- **Local preflight — Pass**။ လက်ရှိ `development` working tree မှာ lint၊ typecheck၊ build နှင့် 390px Chrome local fixture တို့ အောင်သည်။ Direct/ fallback redirect နှစ်မျိုး၊ mock Order Detail `pending → confirmed`၊ paid cart တစ်ကြိမ်သာ နုတ်ခြင်း၊ cancelled cart ကျန်ခြင်းတို့ကို စစ်ပြီး။ Mock payment page နှင့် local API အသုံးပြုထားသဖြင့် staging charge သို့မဟုတ် deployed ဝန်ပိုကြေးစည်းမျဉ်းကို အတည်မပြုပါ။
- **Local E2E ၁ kg နှင့် ၀.၅ kg — Pass**။ 390px Chrome တွင် mode တစ်မျိုးစီအတွက် quote, Step 2/4, `POST /order` payload, mock KBZPay return နှင့် Order Detail ကို စစ်သည်။ ၂ kg အတိအကျတွင် နှစ်မျိုးလုံး ဝန်ပိုကြေး ၀ ကျပ် ဖြစ်သည်။ Pending အချိန် cart ထားပြီး confirmed ဖြစ်မှ ဝယ်ထားသည့်အရေအတွက်ကို တစ်ကြိမ်သာ နုတ်သည်။ နောက်မှထည့်ထားသော ပစ္စည်းများနှင့် cancelled order ၏ cart ကျန်သည်။
- ၀.၅ kg စမ်းရန် loopback API နှင့် `KOMIN_LOCAL_DELIVERY_WEIGHT_STEP_KG=0.5` ကို သုံးနိုင်သည်။ Default သည် ၁ kg ဖြစ်သည်။

| ဝန်ပိုကြေးအဆင့် | ၃.၂ kg ဝန်ပိုကြေး | ပို့ဆောင်ခ စုစုပေါင်း | ပစ္စည်းဖိုး ၁,၈၀၀ သို့ ပေါင်းပြီး |
| --- | ---: | ---: | ---: |
| ၁ kg | ၁,၀၀၀ ကျပ် | ၃,၅၀၀ ကျပ် | ၅,၃၀၀ ကျပ် |
| ၀.၅ kg | ၁,၅၀၀ ကျပ် | ၄,၀၀၀ ကျပ် | ၅,၈၀၀ ကျပ် |

- **Code files** (အတည်ပြုပြီးမှ ပြင်ဆင်မည်):
  - `src/pages/CheckoutPage.tsx` — 4-step App UI flow + inline/modal `လိပ်စာအသစ် ထည့်မယ်` + `shipping-address` API integration
  - `src/pages/CheckoutPage.css` — Mobile App screenshot များနှင့် ကိုက်ညီသော card, badge, radio, summary နှင့် sticky bottom bar styles (320px/390px mobile + desktop responsive)
- **Verification**:
  - `npm run lint`, `npm run typecheck`, `npm run build`
  - Step 1 (Account info + Address API add/select) → Step 2 (Items + Summary) → Step 3 (Payment selection) → Step 4 (Final summary + Demo receipt) ကို 320px, 390px နှင့် 1366px တွင် စစ်ဆေးမည်။
