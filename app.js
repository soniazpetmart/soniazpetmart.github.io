/* Soniaz Pet Mart — app logic */
{
const WA = '8801722328825';
const DATA_BASE = 'https://meownest-website.pages.dev/';
const PAGE = 24;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const store = {
  get(k, d) { try { const v = localStorage.getItem('sz_' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('sz_' + k, JSON.stringify(v)); } catch (e) {} }
};
const icon = (id, cls = '') => `<svg class="${cls}"><use href="#i-${id}"/></svg>`;

/* ---------- language ---------- */
const BN = {
  open247:'সবসময় খোলা · ২৪/৭ সাপোর্ট', freeOver:'৳১,০০০-এর বেশি অর্ডারে ফ্রি ডেলিভারি',
  nHome:'হোম', nShop:'শপ', nTools:'পেট টুলস', nCare:'যত্ন গাইড', nAbout:'আমাদের কথা', nContact:'যোগাযোগ', nFaq:'প্রশ্নোত্তর',
  track:'অর্ডার ট্র্যাক', myAcct:'আমার অ্যাকাউন্ট', new:'নতুন', heroKick:'বাংলাদেশের গোলাপি পেট শপ',
  tagline:'হ্যাপি পেটস, হ্যাপি লাইফ', heroP:'খাবার, ট্রিটস, লিটার, খেলনা, বেড, গ্রুমিং আর স্বাস্থ্য পণ্য — বাছাই করা, ১০০% আসল, ৬৪ জেলায় ক্যাশ অন ডেলিভারি।',
  searchPh:'ক্যাট ফুড, লিটার, খেলনা খুঁজুন…', searchPh2:'নাম বা ব্র্যান্ড দিয়ে খুঁজুন…', search:'খুঁজুন', shopNow:'এখনই কিনুন', orderWa:'WhatsApp-এ অর্ডার',
  followers:'ফেসবুক ফলোয়ার', products:'প্রোডাক্ট', districts:'জেলায় ডেলিভারি', authentic:'১০০% আসল', cod:'ক্যাশ অন ডেলিভারি', recommend:'১০০% রিকমেন্ড',
  wxNow:'ঢাকা এখন', wxLoading:'আপনার পোষার জন্য আবহাওয়া দেখছি…', freeK:'ফ্রি ডেলিভারি', freeB:'৳১,০০০ কিনলে ডেলিভারি ফ্রি', freeP:'ঢাকার ভেতরে ৳৭০ · বাইরে ৳১৩০',
  catTag:'ক্যাটাগরি', catH:'আপনার পোষার পছন্দের সব কিছু', shopTag:'সব প্রোডাক্ট', shopH:'সোনিয়াজের তাক', shopP:'আসল দাম, লাইভ স্টক। বিস্তারিত দেখতে প্রোডাক্টে চাপুন।',
  sPop:'জনপ্রিয়', sLo:'দাম: কম থেকে বেশি', sHi:'দাম: বেশি থেকে কম', sOff:'সবচেয়ে বেশি ছাড়', sAz:'নাম অনুযায়ী', inStock:'শুধু স্টকে আছে', reset:'ফিল্টার মুছুন', showMore:'আরও দেখুন',
  brTag:'আমাদের ব্র্যান্ড', brH:'বিশ্বস্ত নাম, আসল স্টক', allBrands:'সব ব্র্যান্ড দেখুন', toolTag:'ফ্রি পেট টুলস', toolH:'আপনার পোষার ছোট্ট সহকারী', toolP:'শুধু আপনার ফোনেই সেভ থাকে — সাইন আপ লাগবে না।',
  tPet:'আমার পোষা', tCalc:'খাবার ক্যালকুলেটর', tRem:'রিমাইন্ডার', tCombo:'কম্বো বানান',
  petNote:'পোষার প্রোফাইল সেভ করুন, বয়স অনুযায়ী প্রোডাক্ট সাজেশন পান।', pName:'পোষার নাম', pKind:'ধরন', kCat:'বিড়াল', kDog:'কুকুর', kOther:'অন্যান্য', pBirth:'জন্মদিন', pWeight:'ওজন (কেজি)', pPhoto:'ছবি', save:'সেভ করুন',
  calcNote:'ওজন অনুযায়ী দৈনিক শুরুর পরিমাণ। প্রতিটি পোষা আলাদা — ভেটের পরামর্শ নিন।', cStage:'বয়স/অবস্থা', st1:'ছানা (১ বছরের নিচে)', st2:'প্রাপ্তবয়স্ক, নিউটারড', st3:'প্রাপ্তবয়স্ক, নিউটারড নয়', st4:'বয়স্ক (৭+ বছর)', st5:'ওজন কমানো দরকার',
  cFood:'খাবারের ধরন', fDry:'শুধু ড্রাই ফুড', fWet:'শুধু ওয়েট ফুড', fMix:'অর্ধেক ড্রাই, অর্ধেক ওয়েট',
  remNote:'ভ্যাকসিন, কৃমিনাশক, ফ্লি কেয়ার, লিটার বদল — কোনো তারিখ মিস হবে না।', rWhat:'কী', rWhen:'তারিখ', add:'যোগ করুন',
  comboNote:'খাবার, লিটার আর ট্রিটস একসাথে বেছে নিন, তারপর আজকের কম্বো দাম জিজ্ঞেস করুন।', comboReg:'সাধারণ মোট দাম', addAll:'সব কার্টে দিন', askPrice:'কম্বো দাম জানুন',
  howTag:'যেভাবে অর্ডার করবেন', howH:'আমাদের তাক থেকে আপনার দরজায়', h1t:'প্রোডাক্ট বাছুন', h1p:'ব্রাউজ, ফিল্টার করে কার্টে দিন — বা কম্বো বানান।', h2t:'অর্ডার পাঠান', h2p:'নাম, ফোন আর ঠিকানা দিন। অর্ডারটি WhatsApp-এ তৈরি হয়ে খুলবে।',
  h3t:'ফোনে কনফার্ম', h3p:'আমাদের টিম স্টক দেখে মোট দাম কনফার্ম করবে।', h4t:'ডেলিভারিতে পেমেন্ট', h4p:'বাসায় পণ্য হাতে পেয়ে টাকা দিন।',
  inDhaka:'ঢাকার ভেতরে · ১–২ দিন', outDhaka:'ঢাকার বাইরে · ২–৪ দিন', freeAbove:'৳১,০০০-এর বেশি অর্ডার', freeW:'ফ্রি',
  careTag:'যত্ন গাইড', careH:'ছোট অভ্যাস, সুস্থ পোষা', careP:'আমাদের টিমের সহজ টিপস। গুরুতর কিছু হলে অবশ্যই ভেটের কাছে যান।', warnH:'এগুলো দেখলে দ্রুত ভেটের কাছে যান', vacH:'বিড়ালের সাধারণ ভ্যাকসিন সূচি', age:'বয়স', vaccine:'ভ্যাকসিন',
  vacSrc:'WSAVA ভ্যাকসিনেশন গাইডলাইন অনুযায়ী সাধারণ ধারণা। সঠিক সূচি আপনার ভেট ঠিক করবেন।',
  potmTag:'মাসের সেরা পোষা', potmH:'আপনার পোষাই কি পরের তারকা?', potmP:'WhatsApp-এ আপনার পোষার সেরা ছবি পাঠান। প্রতি মাসে একজন ভাগ্যবান পোষাকে আমরা পেজে ফিচার করি।', sendPhoto:'ছবি পাঠান',
  aboutTag:'সোনিয়াজ সম্পর্কে', aboutH:'পোষার জন্য তৈরি, বাংলাদেশে তৈরি', aboutP:'সোনিয়াজ পেট মার্ট মিরপুর ২, ঢাকার একটি পেট এক্সেসরিজ প্রস্তুতকারক ও পেট শপ। পোষা প্রাণীর মালিকরা ভরসা করতে পারেন এমন খাবার, এক্সেসরিজ আর কেয়ার পণ্য আমরা তৈরি ও সংগ্রহ করি — আর সারা দেশে পৌঁছে দিই।',
  v1:'১০০% আসল পণ্য', v2:'পেট কেয়ার পরামর্শ', v3:'২৪/৭ সাপোর্ট', v4:'কার্বসাইড পিকআপ', catsW:'ক্যাটাগরি', brandsW:'ব্র্যান্ড',
  revB:'ফেসবুকে সোনিয়াজকে রিকমেন্ড করেছেন', revP:'আমাদের ফেসবুক পেজের প্রতিটি রিভিউ এখন পর্যন্ত আমাদের রিকমেন্ড করেছে। আমাদের থেকে কিনেছেন? আপনার মতামত জানান।', writeRev:'রিভিউ লিখুন',
  faqTag:'প্রশ্ন', faqH:'জেনে রাখুন', ctH:'একজন সত্যিকারের পেট-প্রেমীর সাথে কথা বলুন', ctP:'খাবার, সাইজ, স্টক বা ডেলিভারি নিয়ে জিজ্ঞেস করুন। আমরা সবসময় খোলা।', callUs:'কল করুন', website:'ওয়েবসাইট',
  visit:'আমাদের দোকানে আসুন', directions:'রাস্তা দেখুন', fShop:'শপ', fHelp:'সাহায্য', fBrands:'সেরা ব্র্যান্ড', footP:'বাংলাদেশের শীর্ষস্থানীয় পেট এক্সেসরিজ প্রস্তুতকারক — খাবার, এক্সেসরিজ ও কেয়ার, সারা দেশে ডেলিভারি।', rights:'সর্বস্বত্ব সংরক্ষিত।',
  cart:'আপনার কার্ট', subtotal:'সাবটোটাল', checkout:'চেকআউট', wish:'উইশলিস্ট', coNote:'ক্যাশ অন ডেলিভারি। পাঠানোর আগে আমরা ফোন করে কনফার্ম করব।', fullName:'পুরো নাম', phone:'ফোন নম্বর', address:'পুরো ঠিকানা',
  inside:'ঢাকার ভেতরে', outside:'ঢাকার বাইরে', days:'দিন', noteL:'নোট (ঐচ্ছিক)', delivery:'ডেলিভারি', total:'মোট', placeWa:'WhatsApp-এ অর্ডার দিন'
};
const T = { // dynamic strings
  en:{all:'All',results:n=>`${n} products`,emptyCart:'Your cart is empty. Let\'s find something your pet will love!',emptyWish:'No favourites yet. Tap the heart on any product.',goShop:'Start shopping',
    added:'Added to cart',wished:'Saved to wishlist',unwished:'Removed from wishlist',inS:'In stock',lowS:'Only a few left',outS:'Out of stock',notify:'Notify me',
    freeLeft:a=>`Add ${a} more for free delivery`,freeYes:'You unlocked free delivery!',free:'Free',off:p=>`${p}% off`,size:'Size',brand:'Brand',category:'Category',qty:'Quantity',
    addCart:'Add to cart',buyNow:'Order on WhatsApp',share:'Copy link',copied:'Link copied',related:'You may also like',noRes:'Nothing found. Try another word or clear filters.',
    allBrands:'All brands',food:'Food',acc:'Accessories & care',daily:'per day',kcal:k=>`About ${k} kcal a day.`,dryG:g=>`${g} g dry food`,wetG:g=>`${g} g wet food`,
    remEmpty:'No reminders yet.',inDays:d=>d===0?'Today':d>0?`in ${d} days`:`${-d} days ago`,pick:'Choose…',slotFood:'Food',slotLitter:'Litter',slotTreat:'Treat',slotToy:'Toy',
    orderOk:'Order ready!',orderOk2:'WhatsApp is opening with your order. Please press send there so we receive it.',orderId:'Order ID',openWa:'Open WhatsApp again',keepShop:'Keep shopping',
    noOrders:'No orders on this device yet.',myOrders:'My orders',stSent:'Sent',stConf:'Confirmed',stShip:'On the way',stDone:'Delivered',checkWa:'Ask about this order',
    acctH:'Join the Soniaz family',acctP:'Save your details once — checkout fills itself in next time. Stored only on this device.',acctSave:'Save my details',hi:n=>`Hi, ${n}!`,acctSaved:'Details saved',logout:'Remove my details',
    petAge:a=>a,years:y=>`${y} yr`,months:m=>`${m} mo`,suggest:'Picks for your pet',wxTips:{hot:'Hot day — keep fresh water out and a cool spot ready.',warm:'Warm and humid — brush loose fur and keep water bowls full.',mild:'Lovely weather for play time!',cold:'Chilly — a cozy bed or blanket will be loved.',rain:'Rainy — dry paws after walks and keep litter fresh.'},
    phoneErr:'Please enter a valid Bangladeshi mobile number', soundOn:'Pet sounds on', soundOff:'Pet sounds off', loadErr:'Products could not load right now. Please message us on WhatsApp and we will help you order.'},
  bn:{all:'সব',results:n=>`${bnNum(n)}টি প্রোডাক্ট`,emptyCart:'কার্ট খালি। চলুন আপনার পোষার পছন্দের কিছু খুঁজি!',emptyWish:'এখনো কিছু নেই। যেকোনো প্রোডাক্টে হার্ট চাপুন।',goShop:'কেনাকাটা শুরু',
    added:'কার্টে যোগ হয়েছে',wished:'উইশলিস্টে সেভ হয়েছে',unwished:'উইশলিস্ট থেকে সরানো হয়েছে',inS:'স্টকে আছে',lowS:'অল্প কয়েকটা আছে',outS:'স্টকে নেই',notify:'জানাবেন',
    freeLeft:a=>`ফ্রি ডেলিভারির জন্য আরও ${a} কিনুন`,freeYes:'ফ্রি ডেলিভারি পেয়ে গেছেন!',free:'ফ্রি',off:p=>`${bnNum(p)}% ছাড়`,size:'সাইজ',brand:'ব্র্যান্ড',category:'ক্যাটাগরি',qty:'পরিমাণ',
    addCart:'কার্টে দিন',buyNow:'WhatsApp-এ অর্ডার',share:'লিংক কপি',copied:'লিংক কপি হয়েছে',related:'আরও পছন্দ হতে পারে',noRes:'কিছু পাওয়া যায়নি। অন্য শব্দ দিন বা ফিল্টার মুছুন।',
    allBrands:'সব ব্র্যান্ড',food:'খাবার',acc:'এক্সেসরিজ ও কেয়ার',daily:'প্রতিদিন',kcal:k=>`দিনে প্রায় ${bnNum(k)} ক্যালরি।`,dryG:g=>`${bnNum(g)} গ্রাম ড্রাই ফুড`,wetG:g=>`${bnNum(g)} গ্রাম ওয়েট ফুড`,
    remEmpty:'এখনো কোনো রিমাইন্ডার নেই।',inDays:d=>d===0?'আজ':d>0?`${bnNum(d)} দিন বাকি`:`${bnNum(-d)} দিন আগে`,pick:'বাছুন…',slotFood:'খাবার',slotLitter:'লিটার',slotTreat:'ট্রিট',slotToy:'খেলনা',
    orderOk:'অর্ডার তৈরি!',orderOk2:'আপনার অর্ডারসহ WhatsApp খুলছে। আমরা যেন পাই, সেজন্য সেখানে Send চাপুন।',orderId:'অর্ডার আইডি',openWa:'আবার WhatsApp খুলুন',keepShop:'কেনাকাটা চালিয়ে যান',
    noOrders:'এই ডিভাইসে এখনো কোনো অর্ডার নেই।',myOrders:'আমার অর্ডার',stSent:'পাঠানো',stConf:'কনফার্ম',stShip:'পথে',stDone:'পৌঁছেছে',checkWa:'এই অর্ডার নিয়ে জানুন',
    acctH:'সোনিয়াজ পরিবারে যোগ দিন',acctP:'একবার তথ্য সেভ করুন — পরের বার চেকআউট নিজেই পূরণ হবে। শুধু এই ডিভাইসে থাকে।',acctSave:'তথ্য সেভ করুন',hi:n=>`হ্যালো, ${n}!`,acctSaved:'তথ্য সেভ হয়েছে',logout:'তথ্য মুছে ফেলুন',
    petAge:a=>a,years:y=>`${bnNum(y)} বছর`,months:m=>`${bnNum(m)} মাস`,suggest:'আপনার পোষার জন্য',wxTips:{hot:'গরম দিন — পরিষ্কার পানি আর ঠান্ডা জায়গা রাখুন।',warm:'গরম ও আর্দ্র — লোম ব্রাশ করুন, পানির বাটি ভরা রাখুন।',mild:'খেলার জন্য দারুণ আবহাওয়া!',cold:'ঠান্ডা — একটা আরামদায়ক বেড বা কম্বল খুব পছন্দ করবে।',rain:'বৃষ্টি — হাঁটার পর পা মুছে দিন, লিটার পরিষ্কার রাখুন।'},
    phoneErr:'সঠিক বাংলাদেশি মোবাইল নম্বর দিন', soundOn:'পোষার শব্দ চালু', soundOff:'পোষার শব্দ বন্ধ', loadErr:'এই মুহূর্তে প্রোডাক্ট লোড হচ্ছে না। WhatsApp-এ মেসেজ দিন, আমরা অর্ডারে সাহায্য করব।'}
};
const CATS = {
  food:['Food','খাবার'], treats:['Treats','ট্রিটস'], litter:['Litter','লিটার'], beds:['Beds & houses','বেড ও ঘর'], toys:['Toys','খেলনা'], scratch:['Scratchers','স্ক্র্যাচার'],
  groom:['Grooming','গ্রুমিং'], bath:['Bath','গোসল'], bowls:['Bowls & feeders','বাটি ও ফিডার'], collar:['Collars & harness','কলার ও হারনেস'], dress:['Clothes','পোশাক'],
  health:['Health','স্বাস্থ্য'], travel:['Travel','ট্রাভেল']
};
const SUBS = {
  dry:['Dry food','ড্রাই ফুড'], kitten:['Kitten food','কিটেন ফুড'], wet:['Wet food','ওয়েট ফুড'], catnip:['Catnip','ক্যাটনিপ'], creamy:['Creamy treats','ক্রিমি ট্রিট'], crunchy:['Crunchy treats','ক্রাঞ্চি ট্রিট'],
  box:['Litter boxes','লিটার বক্স'], clean:['Cleaning','পরিষ্কার'], sand:['Litter sand','লিটার বালি'], balls:['Balls','বল'], smart:['Smart toys','স্মার্ট খেলনা'], wand:['Wands','ওয়ান্ড'],
  trees:['Cat trees','ক্যাট ট্রি'], beds:['Beds','বেড'], hammock:['Hammocks','হ্যামক'], houses:['Houses','ঘর'], brush:['Brushes','ব্রাশ'], care:['Care','কেয়ার'], nails:['Nails','নখ'],
  cond:['Conditioner','কন্ডিশনার'], shampoo:['Shampoo','শ্যাম্পু'], tools:['Bath tools','গোসলের সরঞ্জাম'], bowl:['Bowls','বাটি'], feeder:['Feeders','ফিডার'], water:['Water','পানি'],
  collars:['Collars','কলার'], harness:['Harness','হারনেস'], tags:['Tags','ট্যাগ'], digest:['Digestion','হজম'], flea:['Flea & tick','ফ্লি ও টিক'], vit:['Vitamins','ভিটামিন'],
  bag:['Bags','ব্যাগ'], cage:['Cages','খাঁচা'], carrier:['Carriers','ক্যারিয়ার']
};
let lang = store.get('lang', 'en');
const bnD = '০১২৩৪৫৬৭৮৯';
function bnNum(n) { return lang === 'bn' ? String(n).replace(/\d/g, d => bnD[d]) : String(n); }
const t = k => T[lang][k];
const money = n => '৳' + bnNum(Math.round(n).toLocaleString('en-IN'));
const catName = c => (CATS[c] || [c, c])[lang === 'bn' ? 1 : 0];
const subName = s => (SUBS[s] || [s, s])[lang === 'bn' ? 1 : 0];
const EN = {};
function applyLang() {
  document.documentElement.lang = lang === 'bn' ? 'bn' : 'en';
  $$('[data-i]').forEach(el => { const k = el.dataset.i; if (!(k in EN)) EN[k] = el.textContent; el.textContent = lang === 'bn' && BN[k] ? BN[k] : EN[k]; });
  $$('[data-ph]').forEach(el => { const k = el.dataset.ph; if (!('ph_' + k in EN)) EN['ph_' + k] = el.placeholder; el.placeholder = lang === 'bn' && BN[k] ? BN[k] : EN['ph_' + k]; });
  $('#langBtn').textContent = lang === 'bn' ? 'English' : 'বাংলা';
}

/* ---------- data ---------- */
let P = [], byId = new Map(), CAT_IMG = {}, LOGOS = {};
const fix = s => String(s || '').replace(/MeowNest\s*BD/gi, 'Soniaz Pet Mart').replace(/MeowNest/gi, 'Soniaz');
const url = p => !p ? '' : /^https?:/.test(p) ? p : DATA_BASE + p.replace(/^\//, '');
function loadData() {
  const D = window.MN_SHOP_DATA;
  if (!D || !Array.isArray(D.products)) return false;
  P = D.products.map(r => ({
    id: r[0], name: fix(r[1]), brand: fix(r[2]), cat: r[3], sub: r[4], size: r[5], price: +r[6] || 0, old: +r[7] || 0,
    stock: r[8] || 'in', unit: r[10], pop: +r[11] || 0, desc: fix(r[12]), img: url((D.photos || {})[r[0]])
  })).filter(p => p.price > 0);
  P.forEach(p => { p.key = (p.name + ' ' + p.brand + ' ' + p.size + ' ' + catName(p.cat) + ' ' + (CATS[p.cat] || []).join(' ')).toLowerCase(); byId.set(p.id, p); });
  for (const [k, v] of Object.entries(D.catImages || {})) CAT_IMG[k] = url(v);
  for (const [k, v] of Object.entries(D.logos || {})) LOGOS[fix(k)] = url(v);
  if (D.cotm) $('#potmImg').src = url(D.cotm);
  return true;
}

/* ---------- state ---------- */
let cart = store.get('cart', {});        // id -> qty
let wish = new Set(store.get('wish', []));
const F = { q: '', cat: 'all', sub: 'all', brand: 'all', sort: 'pop', stock: false, shown: PAGE };
const saveCart = () => { store.set('cart', cart); updateBadges(); };
const saveWish = () => { store.set('wish', [...wish]); updateBadges(); };
function updateBadges() {
  const n = Object.values(cart).reduce((a, b) => a + b, 0);
  const cn = $('#cartN'); cn.textContent = n ? bnNum(n) : ''; cn.dataset.n = n;
  const wn = $('#wishN'); wn.textContent = wish.size ? bnNum(wish.size) : ''; wn.dataset.n = wish.size;
}

/* ---------- toast + sound + fx ---------- */
let toastTm;
function toast(msg) { $('#toastT').textContent = msg; $('#toast').classList.add('show'); clearTimeout(toastTm); toastTm = setTimeout(() => $('#toast').classList.remove('show'), 2200); }
let sound = store.get('sound', false), actx;
function mew() {
  if (!sound) return;
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    const o = actx.createOscillator(), g = actx.createGain(), now = actx.currentTime;
    o.type = 'triangle'; o.frequency.setValueAtTime(620, now); o.frequency.exponentialRampToValueAtTime(980, now + .12); o.frequency.exponentialRampToValueAtTime(520, now + .38);
    g.gain.setValueAtTime(.0001, now); g.gain.exponentialRampToValueAtTime(.18, now + .05); g.gain.exponentialRampToValueAtTime(.0001, now + .42);
    o.connect(g).connect(actx.destination); o.start(now); o.stop(now + .45);
  } catch (e) {}
}
function setSoundIcon() { $$('#soundBtn use, [data-act=sound] use').forEach(u => u.setAttribute('href', sound ? '#i-sound' : '#i-mute')); }
function hearts(x, y) {
  for (let i = 0; i < 8; i++) {
    const h = document.createElement('span'); h.className = 'heartfx'; h.innerHTML = '<svg><use href="#i-heart"/></svg>';
    h.style.left = x + 'px'; h.style.top = y + 'px';
    h.style.setProperty('--x', (Math.random() * 120 - 60) + 'px'); h.style.setProperty('--y', (-40 - Math.random() * 80) + 'px'); h.style.setProperty('--r', (Math.random() * 90 - 45) + 'deg');
    document.body.appendChild(h); setTimeout(() => h.remove(), 1000);
  }
}
function fly(img) {
  if (!img || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const a = img.getBoundingClientRect(), b = $('#cartBtn').getBoundingClientRect();
  const f = document.createElement('img'); f.className = 'flyer'; f.src = img.src; f.alt = '';
  f.style.left = (a.left + a.width / 2 - 35) + 'px'; f.style.top = (a.top + a.height / 2 - 35) + 'px';
  document.body.appendChild(f);
  requestAnimationFrame(() => { f.style.transform = `translate(${b.left - a.left - a.width / 2 + 57}px,${b.top - a.top - a.height / 2 + 57}px) scale(.2)`; f.style.opacity = '.4'; });
  setTimeout(() => { f.remove(); const c = $('#cartBtn'); c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump'); }, 800);
}

/* ---------- product card ---------- */
function stockLabel(p) { return p.stock === 'out' ? t('outS') : p.stock === 'low' ? t('lowS') : t('inS'); }
function card(p) {
  const off = p.old > p.price ? Math.round((1 - p.price / p.old) * 100) : 0;
  const rib = [off ? `<span>${esc(t('off')(off))}</span>` : '', p.stock === 'low' ? `<span class="lo">${esc(t('lowS'))}</span>` : '', p.stock === 'out' ? `<span class="os">${esc(t('outS'))}</span>` : ''].join('');
  const btn = p.stock === 'out'
    ? `<button class="add notify" data-notify="${p.id}" aria-label="${esc(t('notify'))}">${icon('bell')}</button>`
    : `<button class="add" data-add="${p.id}" aria-label="${esc(t('addCart'))}">${icon('plus')}</button>`;
  return `<article class="card" data-id="${p.id}">
    <div class="ribbon">${rib}</div>
    <button class="heart ${wish.has(p.id) ? 'on' : ''}" data-wish="${p.id}" aria-label="Wishlist">${icon('heart')}</button>
    <div class="im ${p.stock === 'out' ? 'out' : ''}" data-open="${p.id}"><img loading="lazy" src="${esc(p.img)}" alt="${esc(p.name)}" onerror="this.src='logo.jpg'"></div>
    <div class="bd"><span class="br">${esc(p.brand)}</span><h3 data-open="${p.id}">${esc(p.name)}</h3><span class="sz">${esc(p.size)}</span>
    <div class="ft"><div class="price"><b>${money(p.price)}</b>${off ? `<s>${money(p.old)}</s>` : ''}</div>${btn}</div></div>
  </article>`;
}

/* ---------- shop ---------- */
function filtered() {
  const words = F.q.toLowerCase().trim().split(/\s+/).filter(Boolean);
  let r = P.filter(p => (F.cat === 'all' || p.cat === F.cat) && (F.sub === 'all' || p.sub === F.sub) && (F.brand === 'all' || p.brand === F.brand) && (!F.stock || p.stock !== 'out') && words.every(w => p.key.includes(w) || fuzzy(w, p.key)));
  const s = F.sort, off = p => p.old > p.price ? 1 - p.price / p.old : 0;
  r.sort((a, b) => (a.stock === 'out') - (b.stock === 'out') ||
    (s === 'lo' ? a.price - b.price : s === 'hi' ? b.price - a.price : s === 'off' ? off(b) - off(a) : s === 'az' ? a.name.localeCompare(b.name) : b.pop - a.pop));
  return r;
}
function fuzzy(w, key) { // tolerate one typo for words of 4+ letters
  if (w.length < 4) return false;
  for (const k of key.split(/[^a-z0-9ঀ-৿]+/)) {
    if (Math.abs(k.length - w.length) > 1 || !k) continue;
    let i = 0, j = 0, e = 0;
    while (i < w.length && j < k.length) { if (w[i] === k[j]) { i++; j++; } else { if (++e > 1) break; if (w.length > k.length) i++; else if (k.length > w.length) j++; else { i++; j++; } } }
    if (e + (w.length - i) + (k.length - j) <= 1) return true;
  }
  return false;
}
function renderChips() {
  const cats = [...new Set(P.map(p => p.cat))];
  const cnt = c => P.filter(p => c === 'all' || p.cat === c).length;
  $('#catChips').innerHTML = ['all', ...cats].map(c => `<button class="chip ${F.cat === c ? 'on' : ''}" data-cat="${esc(c)}">${esc(c === 'all' ? t('all') : catName(c))} · ${bnNum(cnt(c))}</button>`).join('');
  const subs = F.cat === 'all' ? [] : [...new Set(P.filter(p => p.cat === F.cat).map(p => p.sub))];
  $('#subChips').innerHTML = subs.length > 1 ? ['all', ...subs].map(s => `<button class="chip ${F.sub === s ? 'on' : ''}" data-sub="${esc(s)}">${esc(s === 'all' ? t('all') : subName(s))}</button>`).join('') : '';
  const brands = [...new Set(P.filter(p => F.cat === 'all' || p.cat === F.cat).map(p => p.brand))].sort();
  if (!brands.includes(F.brand)) F.brand = 'all';
  $('#brandSel').innerHTML = `<option value="all">${esc(t('allBrands'))}</option>` + brands.map(b => `<option ${b === F.brand ? 'selected' : ''} value="${esc(b)}">${esc(b)}</option>`).join('');
}
function renderGrid() {
  const r = filtered();
  $('#resN').textContent = t('results')(r.length);
  $('#grid').innerHTML = r.length ? r.slice(0, F.shown).map(card).join('') : `<div class="empty" style="grid-column:1/-1">${icon('cat')}<p>${esc(t('noRes'))}</p></div>`;
  $('#moreBtn').style.display = r.length > F.shown ? '' : 'none';
  $('#resetF').style.visibility = (F.q || F.cat !== 'all' || F.brand !== 'all' || F.stock || F.sub !== 'all') ? 'visible' : 'hidden';
}
function setCat(c, scroll) { F.cat = c; F.sub = 'all'; F.shown = PAGE; renderChips(); renderGrid(); if (scroll) $('#shop').scrollIntoView({ behavior: 'smooth' }); }

/* ---------- categories / brands / footer ---------- */
function renderCats() {
  const cats = [...new Set(P.map(p => p.cat))];
  $('#catGrid').innerHTML = cats.map((c, i) => `<button class="cat rv" style="transition-delay:${i * 40}ms" data-gocat="${esc(c)}"><div class="ph">${CAT_IMG[c] ? `<img loading="lazy" src="${esc(CAT_IMG[c])}" alt="">` : ''}<span class="n">${bnNum(P.filter(p => p.cat === c).length)}</span></div>${esc(catName(c))}</button>`).join('');
  $('#fCats').innerHTML = cats.slice(0, 8).map(c => `<a href="#shop" data-gocat="${esc(c)}">${esc(catName(c))}</a>`).join('');
  $('#statC').textContent = bnNum(cats.length);
}
let brandMode = 'all', brandAll = false;
function renderBrands() {
  const map = {};
  P.forEach(p => { if (/^(accessories|soniaz)/i.test(p.brand)) return; (map[p.brand] = map[p.brand] || { n: 0, food: 0 }).n++; if (p.cat === 'food' || p.cat === 'treats') map[p.brand].food++; });
  let list = Object.entries(map).filter(([, v]) => brandMode === 'all' || (brandMode === 'food' ? v.food > 0 : v.food === 0)).sort((a, b) => (!!LOGOS[b[0]] - !!LOGOS[a[0]]) || b[1].n - a[1].n);
  const total = list.length;
  if (!brandAll) list = list.slice(0, 12);
  $('#brandF').innerHTML = [['all', t('all')], ['food', t('food')], ['acc', t('acc')]].map(([k, l]) => `<button class="chip ${brandMode === k ? 'on' : ''}" data-bmode="${k}">${esc(l)}</button>`).join('');
  $('#brandGrid').innerHTML = list.map(([b, v]) => `<button class="brandc" data-gobrand="${esc(b)}"><div class="lg">${LOGOS[b] ? `<img loading="lazy" src="${esc(LOGOS[b])}" alt="${esc(b)}">` : `<b>${esc(b[0])}</b>`}</div>${esc(b)}<small>${esc(t('results')(v.n))}</small></button>`).join('');
  $('#brandMore').style.display = total > 12 && !brandAll ? '' : 'none';
  $('#statB').textContent = bnNum(Object.keys(map).length);
  $('#fBrands').innerHTML = Object.entries(map).sort((a, b) => b[1].n - a[1].n).slice(0, 7).map(([b]) => `<a href="#shop" data-gobrand="${esc(b)}">${esc(b)}</a>`).join('');
}

/* ---------- hero ---------- */
function renderHero() {
  const picks = P.filter(p => p.stock !== 'out').sort((a, b) => b.pop - a.pop).slice(0, 6);
  const o = $('#orbit');
  $$('.sat', o).forEach(s => s.remove());
  picks.forEach((p, i) => {
    const s = document.createElement('button'); s.className = 'sat'; s.dataset.open = p.id; s.setAttribute('aria-label', p.name);
    s.style.setProperty('--a', (i * 60) + 'deg'); s.style.setProperty('--d', '195%');
    s.innerHTML = `<img src="${esc(p.img)}" alt="" onerror="this.src='logo.jpg'">`; o.appendChild(s);
  });
  const b = $('#bubbles'); b.innerHTML = '';
  for (let i = 0; i < 14; i++) { const s = document.createElement('span'); const z = 10 + Math.random() * 40; Object.assign(s.style, { left: Math.random() * 100 + '%', width: z + 'px', height: z + 'px', animationDuration: (10 + Math.random() * 14) + 's', animationDelay: (-Math.random() * 20) + 's' }); b.appendChild(s); }
  $('#statP').textContent = bnNum(P.length);
}
const MARQ = { en: ['100% authentic products', 'Cash on delivery', '64 districts', 'Free delivery over ৳1,000', '24/7 support', 'Curbside pickup in Mirpur 2', 'Happy Pets, Happy Life'],
  bn: ['১০০% আসল পণ্য', 'ক্যাশ অন ডেলিভারি', '৬৪ জেলা', '৳১,০০০-এর বেশি অর্ডারে ফ্রি ডেলিভারি', '২৪/৭ সাপোর্ট', 'মিরপুর ২-এ কার্বসাইড পিকআপ', 'হ্যাপি পেটস, হ্যাপি লাইফ'] };
function renderMarq() { const m = MARQ[lang].map(x => `<span>${icon('paw')}${esc(x)}</span>`).join(''); $('#marq').innerHTML = m + m; }

/* ---------- offer slider ---------- */
const SLIDES = [
  { c: 'sl1', cat: 'food', en: ['Top pick', 'Premium cat food', 'Dry, wet and kitten food from the brands cats love.', 'Shop food'], bn: ['সেরা বাছাই', 'প্রিমিয়াম ক্যাট ফুড', 'বিড়ালের প্রিয় ব্র্যান্ডের ড্রাই, ওয়েট আর কিটেন ফুড।', 'খাবার দেখুন'] },
  { c: 'sl2', cat: 'litter', en: ['Clean home', 'Litter & boxes', 'Clumping sand, boxes and scoops for a fresh home.', 'Shop litter'], bn: ['পরিষ্কার ঘর', 'লিটার ও বক্স', 'জমাট বাঁধা বালি, বক্স আর স্কুপ — ঘর থাকবে ফ্রেশ।', 'লিটার দেখুন'] },
  { c: 'sl3', cat: 'beds', en: ['Snug & sleepy', 'Cozy beds & houses', 'Soft beds, hammocks and houses for long naps.', 'Shop beds'], bn: ['আরামের ঘুম', 'নরম বেড ও ঘর', 'লম্বা ঘুমের জন্য নরম বেড, হ্যামক আর ঘর।', 'বেড দেখুন'] },
  { c: 'sl4', cat: 'health', en: ['Healthy & happy', 'Health & vitamins', 'Vitamins, digestion care and flea & tick protection.', 'Shop health'], bn: ['সুস্থ ও খুশি', 'স্বাস্থ্য ও ভিটামিন', 'ভিটামিন, হজমের যত্ন আর ফ্লি-টিক সুরক্ষা।', 'স্বাস্থ্য দেখুন'] }
];
let slideI = 0, slideTm;
function renderSlides() {
  $('#slides').innerHTML = SLIDES.map(s => {
    const [k, h, p, c] = s[lang];
    const imgs = P.filter(x => x.cat === s.cat && x.stock !== 'out').sort((a, b) => b.pop - a.pop).slice(0, 2);
    return `<div class="slide ${s.c}"><div><span class="kick">${esc(k)}</span><h3>${esc(h)}</h3><p>${esc(p)}</p><button class="btn btn-s" data-gocat="${s.cat}">${esc(c)} ${icon('right')}</button></div><div class="pic">${imgs.map(x => `<img src="${esc(x.img)}" alt="" loading="lazy">`).join('')}</div></div>`;
  }).join('');
  $('#dots').innerHTML = SLIDES.map((_, i) => `<button aria-label="Slide ${i + 1}" data-dot="${i}" class="${i === slideI ? 'on' : ''}"></button>`).join('');
}
function goSlide(i) { const sl = $('#slides'); slideI = (i + SLIDES.length) % SLIDES.length; sl.scrollTo({ left: sl.clientWidth * slideI, behavior: 'smooth' }); }
function autoSlide() { clearInterval(slideTm); slideTm = setInterval(() => goSlide(slideI + 1), 5000); }

/* ---------- product modal ---------- */
function openProduct(id) {
  const p = byId.get(+id); if (!p) return;
  const off = p.old > p.price ? Math.round((1 - p.price / p.old) * 100) : 0;
  const rel = P.filter(x => x.id !== p.id && x.cat === p.cat && x.stock !== 'out').sort((a, b) => (b.sub === p.sub) - (a.sub === p.sub) || b.pop - a.pop).slice(0, 8);
  $('#prodBody').innerHTML = `<div class="pd"><div class="pim"><div class="ribbon">${off ? `<span>${esc(t('off')(off))}</span>` : ''}</div><img src="${esc(p.img)}" alt="${esc(p.name)}" onerror="this.src='logo.jpg'"></div>
    <div class="pinfo"><span class="tag">${esc(p.brand)}</span><h2>${esc(p.name)}</h2>
    <div class="meta"><span>${esc(t('size'))}: ${esc(p.size)}</span><span>${esc(catName(p.cat))}</span><span>${esc(subName(p.sub))}</span></div>
    <div class="price"><b>${money(p.price)}</b>${off ? `<s>${money(p.old)}</s>` : ''}</div>
    <div class="st ${p.stock}">● ${esc(stockLabel(p))}</div>
    ${p.desc ? `<div class="desc">${esc(p.desc.replace(/\n\s*\n\s*/g, '\n').trim())}</div>` : ''}
    <div class="acts">${p.stock === 'out'
      ? `<button class="btn btn-p" data-notify="${p.id}">${icon('bell')}${esc(t('notify'))}</button>`
      : `<div class="qty"><button data-mq="-1" aria-label="Less">−</button><span id="mq">${bnNum(1)}</span><button data-mq="1" aria-label="More">+</button></div><button class="btn btn-p" data-addq="${p.id}">${icon('cart')}${esc(t('addCart'))}</button><button class="btn btn-wa" data-buy="${p.id}">${icon('wa')}${esc(t('buyNow'))}</button>`}
      <button class="ibtn heart-m ${wish.has(p.id) ? 'on' : ''}" data-wish="${p.id}" aria-label="Wishlist">${icon('heart')}</button>
      <button class="btn btn-g" data-share="${p.id}" style="min-height:44px">${esc(t('share'))}</button></div></div></div>
    ${rel.length ? `<div class="related"><h4>${esc(t('related'))}</h4><div class="rel">${rel.map(card).join('')}</div></div>` : ''}`;
  $('#prodBody').dataset.q = 1;
  openOv('prodOv');
  $('#prodOv .modal').scrollTop = 0;
  try { history.replaceState(null, '', '#p-' + p.id); } catch (e) {}
}

/* ---------- cart ---------- */
function addToCart(id, q = 1, img) {
  const p = byId.get(+id); if (!p || p.stock === 'out') return;
  cart[id] = (cart[id] || 0) + q; saveCart(); fly(img); mew(); toast(t('added') + ' · ' + p.name);
}
function cartItems() { return Object.entries(cart).map(([id, q]) => ({ p: byId.get(+id), q })).filter(x => x.p); }
function subtotal() { return cartItems().reduce((a, x) => a + x.p.price * x.q, 0); }
const FREE = () => (window.MN_SHOP_DATA && +window.MN_SHOP_DATA.freeDelivery) || 1000;
const FEE = z => { const d = window.MN_SHOP_DATA && window.MN_SHOP_DATA.delivery; return (d && d[z] && +d[z].fee) || (z === 'inside' ? 70 : 130); };
function renderCart() {
  const items = cartItems();
  if (!items.length) {
    $('#cartList').innerHTML = `<div class="empty">${icon('cart')}<p>${esc(t('emptyCart'))}</p><button class="btn btn-p" data-goshop>${esc(t('goShop'))}</button></div>`;
    $('#cartFoot').style.display = 'none'; return;
  }
  $('#cartFoot').style.display = '';
  $('#cartList').innerHTML = items.map(({ p, q }) => `<div class="ci"><img src="${esc(p.img)}" alt=""><div><b>${esc(p.name)}</b><small>${esc(p.size)} · ${money(p.price)}</small><br><div class="qty"><button data-cq="${p.id}" data-d="-1" aria-label="Less">−</button><span>${bnNum(q)}</span><button data-cq="${p.id}" data-d="1" aria-label="More">+</button></div></div><div style="text-align:right"><b>${money(p.price * q)}</b><br><button class="xbtn" data-rm="${p.id}" aria-label="Remove">${icon('x')}</button></div></div>`).join('');
  const s = subtotal(), fr = FREE();
  $('#cartSub').textContent = money(s);
  $('#freeBar').style.width = Math.min(100, s / fr * 100) + '%';
  $('#freeTxt').textContent = s >= fr ? t('freeYes') : t('freeLeft')(money(fr - s));
}
function renderWish() {
  const items = [...wish].map(id => byId.get(id)).filter(Boolean);
  $('#wishList').innerHTML = items.length ? `<div class="grid" style="grid-template-columns:repeat(2,minmax(0,1fr));gap:12px">${items.map(card).join('')}</div>` : `<div class="empty">${icon('heart')}<p>${esc(t('emptyWish'))}</p><button class="btn btn-p" data-goshop>${esc(t('goShop'))}</button></div>`;
}
function toggleWish(id, el) {
  id = +id;
  if (wish.has(id)) { wish.delete(id); toast(t('unwished')); } else { wish.add(id); toast(t('wished')); mew(); if (el) { const r = el.getBoundingClientRect(); hearts(r.left + r.width / 2, r.top); } }
  saveWish();
  $$(`[data-wish="${id}"]`).forEach(b => { b.classList.toggle('on', wish.has(id)); b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); });
  if ($('#wishOv').classList.contains('open')) renderWish();
}

/* ---------- checkout ---------- */
function openCheckout() {
  if (!cartItems().length) return;
  const u = store.get('user', null);
  if (u) { $('#cn').value ||= u.name || ''; $('#cp').value ||= u.phone || ''; $('#ca').value ||= u.address || ''; if (u.zone) $(`input[name=zone][value=${u.zone}]`).checked = true; }
  calcCheckout(); closeOv('cartOv'); openOv('coOv');
}
function calcCheckout() {
  const z = $('input[name=zone]:checked').value, s = subtotal(), fee = s >= FREE() ? 0 : FEE(z);
  $('#coSub').textContent = money(s); $('#coDel').textContent = fee ? money(fee) : t('free'); $('#coTot').textContent = money(s + fee);
  return { z, s, fee };
}
function waLink(text) { return `https://wa.me/${WA}?text=${encodeURIComponent(text)}`; }
function placeOrder(e) {
  e.preventDefault();
  const phone = $('#cp').value.replace(/[\s-]/g, '');
  if (!/^(\+?88)?01[3-9]\d{8}$/.test(phone)) { toast(t('phoneErr')); $('#cp').focus(); return; }
  const { z, s, fee } = calcCheckout();
  const id = 'SZ' + Date.now().toString(36).toUpperCase().slice(-6);
  const items = cartItems();
  const lines = items.map(({ p, q }, i) => `${i + 1}. ${p.name} (${p.size}) x${q} = ৳${p.price * q}`).join('\n');
  const msg = `🐾 New order — Soniaz Pet Mart\nOrder ID: ${id}\n\n${lines}\n\nSubtotal: ৳${s}\nDelivery (${z === 'inside' ? 'Inside Dhaka' : 'Outside Dhaka'}): ${fee ? '৳' + fee : 'Free'}\nTotal: ৳${s + fee}\nPayment: Cash on delivery\n\nName: ${$('#cn').value.trim()}\nPhone: ${phone}\nAddress: ${$('#ca').value.trim()}${$('#cnote').value.trim() ? '\nNote: ' + $('#cnote').value.trim() : ''}`;
  const orders = store.get('orders', []);
  orders.unshift({ id, at: Date.now(), total: s + fee, n: items.reduce((a, x) => a + x.q, 0), items: items.map(({ p, q }) => [p.id, q]) });
  store.set('orders', orders.slice(0, 20));
  const u = store.get('user', {}) || {}; store.set('user', { ...u, name: $('#cn').value.trim(), phone, address: $('#ca').value.trim(), zone: z });
  const link = waLink(msg);
  window.open(link, '_blank', 'noopener');
  cart = {}; saveCart(); mew();
  $('#coBody').dataset.done = 1;
  $('#coBody').innerHTML = `<div class="order-ok">${icon('check')}<h3>${esc(t('orderOk'))}</h3><p class="note">${esc(t('orderOk2'))}</p><p>${esc(t('orderId'))}</p><div class="oid">${esc(id)}</div>
    <div style="display:grid;gap:10px;margin-top:20px"><a class="btn btn-wa" href="${esc(link)}" target="_blank" rel="noopener">${icon('wa')}${esc(t('openWa'))}</a><button class="btn btn-g" data-close data-goshop>${esc(t('keepShop'))}</button></div></div>`;
  const r = $('#coOv .modal').getBoundingClientRect(); hearts(r.left + r.width / 2, r.top + 120);
}
const coTpl = $('#coBody').innerHTML;
function resetCheckout() { if ($('#coBody').dataset.done) { $('#coBody').innerHTML = coTpl; delete $('#coBody').dataset.done; applyLang(); bindCheckout(); } }
function bindCheckout() { $('#coForm').addEventListener('submit', placeOrder); $$('input[name=zone]').forEach(r => r.addEventListener('change', calcCheckout)); }

/* ---------- account + track ---------- */
function renderAcct() {
  const u = store.get('user', null);
  $('#acctBody').innerHTML = `<h3>${esc(u && u.name ? t('hi')(u.name) : t('acctH'))}</h3><p class="note">${esc(t('acctP'))}</p>
  <form id="acctForm" style="display:grid;gap:12px">
    <div class="fld"><label for="an">${esc(lang === 'bn' ? BN.fullName : EN.fullName || 'Full name')}</label><input id="an" required maxlength="60" value="${esc(u?.name || '')}"></div>
    <div class="fld"><label for="ap">${esc(lang === 'bn' ? BN.phone : EN.phone || 'Phone number')}</label><input id="ap" type="tel" required value="${esc(u?.phone || '')}" placeholder="01XXXXXXXXX"></div>
    <div class="fld"><label for="aa">${esc(lang === 'bn' ? BN.address : EN.address || 'Full address')}</label><textarea id="aa" maxlength="300">${esc(u?.address || '')}</textarea></div>
    <button class="btn btn-p">${esc(t('acctSave'))}</button>
    ${u ? `<button type="button" class="btn btn-g" id="acctDel">${esc(t('logout'))}</button>` : ''}
    <button type="button" class="btn btn-g" data-act="track">${icon('box')}${esc(t('myOrders'))}</button>
  </form>`;
  $('#acctForm').addEventListener('submit', e => {
    e.preventDefault(); const ph = $('#ap').value.replace(/[\s-]/g, '');
    if (!/^(\+?88)?01[3-9]\d{8}$/.test(ph)) { toast(t('phoneErr')); return; }
    store.set('user', { ...(store.get('user', {}) || {}), name: $('#an').value.trim(), phone: ph, address: $('#aa').value.trim() }); toast(t('acctSaved')); renderAcct();
  });
  const d = $('#acctDel'); if (d) d.onclick = () => { store.set('user', null); renderAcct(); };
}
function renderTrack() {
  const o = store.get('orders', []);
  const stage = at => { const h = (Date.now() - at) / 36e5; return h < 1 ? 1 : h < 24 ? 2 : h < 72 ? 3 : 4; };
  $('#trackBody').innerHTML = `<h3>${esc(t('myOrders'))}</h3>` + (o.length ? o.map(x => {
    const s = stage(x.at);
    return `<div class="track-i"><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap"><b>${esc(x.id)}</b><b style="color:var(--rasp)">${money(x.total)}</b></div><small style="color:var(--soft)">${esc(new Date(x.at).toLocaleString(lang === 'bn' ? 'bn-BD' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' }))} · ${bnNum(x.n)} ${lang === 'bn' ? 'টি পণ্য' : 'items'}</small>
    <div class="tl">${[1, 2, 3, 4].map(i => `<i class="${i <= s ? 'on' : ''}"></i>`).join('')}</div><div class="tlab"><span>${t('stSent')}</span><span>${t('stConf')}</span><span>${t('stShip')}</span><span>${t('stDone')}</span></div>
    <a class="btn btn-g" style="margin-top:10px;min-height:40px;font-size:14px" target="_blank" rel="noopener" href="${esc(waLink('Hi Soniaz! Can you update me on order ' + x.id + '?'))}">${icon('wa')}${esc(t('checkWa'))}</a></div>`;
  }).join('') + `<p class="note" style="margin-top:8px">${lang === 'bn' ? 'স্ট্যাটাস আনুমানিক — সঠিক তথ্যের জন্য আমাদের জিজ্ঞেস করুন।' : 'Status is an estimate — message us for the exact update.'}</p>` : `<div class="empty">${icon('box')}<p>${esc(t('noOrders'))}</p></div>`);
}

/* ---------- overlays ---------- */
let lastFocus;
function openOv(id) {
  lastFocus = document.activeElement; const o = $('#' + id); o.classList.add('open'); document.body.style.overflow = 'hidden';
  setTimeout(() => { const f = o.querySelector('[data-close]'); f && f.focus({ preventScroll: true }); }, 50);
}
function closeOv(id) {
  const o = id ? $('#' + id) : $('.ov.open'); if (!o) return; o.classList.remove('open');
  if (!$('.ov.open')) document.body.style.overflow = '';
  if (o.id === 'prodOv') { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {} }
  if (o.id === 'coOv') setTimeout(resetCheckout, 400);
  lastFocus && lastFocus.focus && lastFocus.focus({ preventScroll: true });
}

/* ---------- tools ---------- */
function renderPet() {
  const pet = store.get('pet', null), out = $('#petOut');
  if (!pet) { out.innerHTML = ''; return; }
  $('#pn').value = pet.name || ''; $('#pk').value = pet.kind || 'cat'; $('#pb').value = pet.birth || ''; $('#pw').value = pet.w || '';
  let age = '', young = false, senior = false;
  if (pet.birth) { const m = Math.max(0, Math.floor((Date.now() - new Date(pet.birth)) / 2.63e9)); young = m < 12; senior = m >= 84; age = m >= 12 ? t('years')(Math.floor(m / 12)) + (m % 12 ? ' ' + t('months')(m % 12) : '') : t('months')(m); }
  const picks = P.filter(p => p.stock !== 'out' && (young ? p.sub === 'kitten' || p.cat === 'toys' : p.cat === 'food' && p.sub !== 'kitten' || p.cat === 'health')).sort((a, b) => b.pop - a.pop).slice(0, 4);
  out.innerHTML = `<div class="pet-card"><div class="av">${pet.photo ? `<img src="${esc(pet.photo)}" alt="">` : esc((pet.name || '?')[0])}</div><div><h3 style="margin:0">${esc(pet.name)}</h3><p style="margin:0;color:var(--soft)">${esc([(lang === 'bn' ? { cat: 'বিড়াল', dog: 'কুকুর', other: 'অন্যান্য' } : { cat: 'Cat', dog: 'Dog', other: 'Other' })[pet.kind], age, pet.w ? bnNum(pet.w) + (lang === 'bn' ? ' কেজি' : ' kg') : ''].filter(Boolean).join(' · '))}</p></div></div>
  ${picks.length && pet.kind !== 'other' ? `<h4 style="margin:18px 0 10px">${esc(t('suggest'))}</h4><div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:12px">${picks.map(card).join('')}</div>` : ''}`;
  if (pet.w) { $('#cw').value = pet.w; if (young) $('#cs').value = '2.5'; else if (senior) $('#cs').value = '1.1'; calc(); }
}
function calc() {
  const w = parseFloat($('#cw').value), f = parseFloat($('#cs').value), type = $('#cf').value;
  if (!(w > 0)) { $('#calcBig').textContent = '—'; $('#calcSub').textContent = ''; $('#calcK').textContent = ''; return; }
  const k = Math.round(70 * Math.pow(w, .75) * f), dry = Math.round(k / 3.6), wet = Math.round(k / .9);
  if (type === 'dry') { $('#calcBig').textContent = bnNum(dry) + (lang === 'bn' ? ' গ্রাম' : ' g'); $('#calcSub').textContent = t('dryG')(dry) + ' ' + t('daily'); }
  else if (type === 'wet') { $('#calcBig').textContent = bnNum(wet) + (lang === 'bn' ? ' গ্রাম' : ' g'); $('#calcSub').textContent = t('wetG')(wet) + ' ' + t('daily'); }
  else { const d = Math.round(dry / 2), we = Math.round(wet / 2); $('#calcBig').textContent = bnNum(d) + ' + ' + bnNum(we) + (lang === 'bn' ? ' গ্রাম' : ' g'); $('#calcSub').textContent = t('dryG')(d) + ' + ' + t('wetG')(we); }
  $('#calcK').textContent = t('kcal')(k) + (lang === 'bn' ? ' ভাগ করে ২–৩ বেলায় দিন। প্যাকেটের নির্দেশনাও দেখে নিন।' : ' Split into 2–3 meals, and compare with the guide on the pack.');
}
function renderRem() {
  const r = store.get('rem', []).sort((a, b) => a.d.localeCompare(b.d));
  const today = new Date(); today.setHours(0, 0, 0, 0);
  $('#remList2').innerHTML = r.length ? r.map((x, i) => { const dd = Math.round((new Date(x.d + 'T00:00') - today) / 864e5); return `<div class="li"><div><b>${esc(x.t)}</b><small>${esc(new Date(x.d + 'T00:00').toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-GB', { dateStyle: 'medium' }))}</small></div><span class="days" style="${dd < 0 ? 'color:var(--soft)' : ''}">${esc(t('inDays')(dd))}</span><button class="xbtn" data-rrm="${esc(x.k)}" aria-label="Delete">${icon('x')}</button></div>`; }).join('') : `<p class="note">${esc(t('remEmpty'))}</p>`;
}
const SLOTS = [['food', 'slotFood', p => p.cat === 'food'], ['litter', 'slotLitter', p => p.cat === 'litter' && p.sub === 'sand'], ['treats', 'slotTreat', p => p.cat === 'treats'], ['toys', 'slotToy', p => p.cat === 'toys']];
let combo = store.get('combo', {});
function renderCombo() {
  $('#comboSlots').innerHTML = SLOTS.map(([k, lab, fn]) => {
    const opts = P.filter(p => fn(p) && p.stock !== 'out').sort((a, b) => a.name.localeCompare(b.name));
    if (!opts.length) return '';
    const sel = byId.get(+combo[k]);
    return `<div class="slot"><b>${esc(t(lab))}</b><select class="sel" style="width:100%" data-slot="${k}"><option value="">${esc(t('pick'))}</option>${opts.map(p => `<option value="${p.id}" ${+combo[k] === p.id ? 'selected' : ''}>${esc(p.name + ' ' + p.size + ' — ৳' + p.price)}</option>`).join('')}</select>${sel ? `<img src="${esc(sel.img)}" alt="" style="width:80px;height:80px;object-fit:contain;margin:10px auto 0;background:#fff;border-radius:14px">` : ''}</div>`;
  }).join('');
  const tot = Object.values(combo).map(id => byId.get(+id)).filter(Boolean).reduce((a, p) => a + p.price, 0);
  $('#comboT').textContent = money(tot);
}

/* ---------- care content ---------- */
const TIPS = [
  ['drop', ['Water first', 'Cats often drink too little. Use a wide bowl or a fountain and refresh water twice a day.'], ['আগে পানি', 'বিড়াল প্রায়ই কম পানি খায়। চওড়া বাটি বা ফাউন্টেন ব্যবহার করুন, দিনে দুবার পানি বদলান।']],
  ['bowl', ['Change food slowly', 'Switching food? Mix old and new over 7 days to avoid upset tummies.'], ['ধীরে খাবার বদলান', 'খাবার বদলাবেন? ৭ দিন ধরে পুরোনো আর নতুন মিশিয়ে দিন, পেট খারাপ হবে না।']],
  ['box', ['Clean litter daily', 'Scoop every day and fully change sand weekly. One box per cat, plus one.'], ['প্রতিদিন লিটার পরিষ্কার', 'প্রতিদিন স্কুপ করুন, সপ্তাহে একবার পুরো বালি বদলান। প্রতি বিড়ালে একটা, সাথে একটা বাড়তি বক্স।']],
  ['brush', ['Brush to bond', 'A few minutes of brushing cuts hairballs and is a lovely bonding time.'], ['ব্রাশ করুন, বন্ধন বাড়ান', 'কয়েক মিনিট ব্রাশ করলে হেয়ারবল কমে, আর ভালোবাসাও বাড়ে।']],
  ['syringe', ['Keep vaccines on time', 'Core vaccines protect against deadly diseases. Save the dates in our reminder tool.'], ['সময়মতো ভ্যাকসিন', 'মূল ভ্যাকসিন মারাত্মক রোগ থেকে বাঁচায়। আমাদের রিমাইন্ডার টুলে তারিখ সেভ করুন।']],
  ['heal', ['Deworm regularly', 'Kittens need frequent deworming; adults usually every 3 months. Ask your vet.'], ['নিয়মিত কৃমিনাশক', 'ছানাদের ঘন ঘন কৃমিনাশক লাগে; বড়দের সাধারণত ৩ মাস পরপর। ভেটের পরামর্শ নিন।']],
  ['paw', ['Play every day', '15 minutes of wand or ball play keeps weight down and boredom away.'], ['প্রতিদিন খেলা', 'দিনে ১৫ মিনিট ওয়ান্ড বা বল দিয়ে খেলা ওজন আর একঘেয়েমি দুটোই কমায়।']],
  ['cat', ['Give them a scratcher', 'Scratching is natural. A scratch post saves your sofa and keeps claws healthy.'], ['স্ক্র্যাচার দিন', 'আঁচড়ানো স্বাভাবিক। স্ক্র্যাচ পোস্ট সোফা বাঁচায়, নখও ভালো রাখে।']],
  ['sun', ['Beat the Dhaka heat', 'On hot days keep a cool tiled spot, shade and extra water. Never leave pets in a closed car.'], ['ঢাকার গরমে সাবধান', 'গরমে ঠান্ডা মেঝে, ছায়া আর বেশি পানি রাখুন। বন্ধ গাড়িতে কখনো রেখে যাবেন না।']],
  ['x', ['Foods to avoid', 'Onion, garlic, chocolate, grapes and cooked bones can be dangerous for pets.'], ['যেসব খাবার দেবেন না', 'পেঁয়াজ, রসুন, চকলেট, আঙুর আর রান্না করা হাড় পোষার জন্য বিপজ্জনক হতে পারে।']]
];
const WARN = { en: ['Not eating for more than a day', 'Repeated vomiting or diarrhoea', 'Straining in the litter box or no urine (urgent for male cats)', 'Breathing fast or with an open mouth', 'Sudden weakness, hiding or not moving', 'Pale gums, yellow eyes or swelling'],
  bn: ['এক দিনের বেশি না খেলে', 'বারবার বমি বা ডায়রিয়া', 'লিটারে গিয়ে চাপ দেয় কিন্তু প্রস্রাব হয় না (পুরুষ বিড়ালের জন্য জরুরি)', 'দ্রুত বা মুখ খুলে শ্বাস নিলে', 'হঠাৎ দুর্বলতা, লুকিয়ে থাকা বা নড়াচড়া না করা', 'ফ্যাকাশে মাড়ি, হলুদ চোখ বা ফোলা'] };
const VAC = { en: [['6–8 weeks', 'First core vaccine (FVRCP: flu, enteritis)'], ['10–12 weeks', 'Core booster'], ['14–16 weeks', 'Final core booster + rabies'], ['6–12 months', 'Booster to complete the kitten course'], ['Every 1–3 years', 'Boosters as your vet advises; rabies as per local rules']],
  bn: [['৬–৮ সপ্তাহ', 'প্রথম মূল ভ্যাকসিন (FVRCP: ফ্লু, এন্টারাইটিস)'], ['১০–১২ সপ্তাহ', 'মূল বুস্টার'], ['১৪–১৬ সপ্তাহ', 'শেষ মূল বুস্টার + র‍্যাবিস'], ['৬–১২ মাস', 'কিটেন কোর্স শেষ করার বুস্টার'], ['প্রতি ১–৩ বছর', 'ভেটের পরামর্শমতো বুস্টার; র‍্যাবিস নিয়মমতো']] };
const FAQ = {
  en: [['How do I order?', 'Add products to your cart and press Checkout. Fill in your name, phone and address — your order opens in WhatsApp, ready to send. You can also call us on +880 1722-328825.'],
    ['How much is delivery?', 'Inside Dhaka ৳70 (1–2 days), outside Dhaka ৳130 (2–4 days). Orders over ৳1,000 get free delivery.'],
    ['How do I pay?', 'Cash on delivery — pay when the parcel reaches you. Our team will confirm the total by phone first.'],
    ['Are your products original?', 'Yes. We only sell authentic products from trusted brands and our own Soniaz accessories.'],
    ['Can I pick up from the shop?', 'Yes! We offer curbside pickup at 219 West Monipur, Barek Mollar Mor, 60 Feet Road, Mirpur 2, Dhaka.'],
    ['A product is out of stock. What now?', 'Tap the bell on the product. It opens WhatsApp so we can tell you as soon as it is back.'],
    ['Which food is right for my pet?', 'Message us with your pet\'s age, weight and any health needs, and we\'ll suggest a few options. Try our food calculator too.'],
    ['Can I return a product?', 'If something arrives damaged or wrong, message us within 24 hours with a photo and we\'ll sort it out.']],
  bn: [['কীভাবে অর্ডার করব?', 'প্রোডাক্ট কার্টে দিয়ে চেকআউট চাপুন। নাম, ফোন আর ঠিকানা দিন — অর্ডারটি WhatsApp-এ তৈরি হয়ে খুলবে। চাইলে +880 1722-328825 নম্বরে কলও করতে পারেন।'],
    ['ডেলিভারি চার্জ কত?', 'ঢাকার ভেতরে ৳৭০ (১–২ দিন), ঢাকার বাইরে ৳১৩০ (২–৪ দিন)। ৳১,০০০-এর বেশি অর্ডারে ডেলিভারি ফ্রি।'],
    ['কীভাবে পেমেন্ট করব?', 'ক্যাশ অন ডেলিভারি — পার্সেল হাতে পেয়ে টাকা দিন। তার আগে আমাদের টিম ফোনে মোট দাম কনফার্ম করবে।'],
    ['পণ্য কি আসল?', 'হ্যাঁ। আমরা শুধু বিশ্বস্ত ব্র্যান্ডের আসল পণ্য আর আমাদের নিজস্ব সোনিয়াজ এক্সেসরিজ বিক্রি করি।'],
    ['দোকান থেকে নিতে পারব?', 'অবশ্যই! ২১৯ পশ্চিম মনিপুর, বারেক মোল্লার মোড়, ৬০ ফিট রোড, মিরপুর ২, ঢাকা — এখানে কার্বসাইড পিকআপ আছে।'],
    ['প্রোডাক্ট স্টকে নেই, এখন?', 'প্রোডাক্টের বেল আইকনে চাপুন। WhatsApp খুলবে, স্টকে এলেই আমরা জানিয়ে দেব।'],
    ['আমার পোষার জন্য কোন খাবার ভালো?', 'পোষার বয়স, ওজন আর স্বাস্থ্যের কথা জানিয়ে মেসেজ দিন, আমরা কয়েকটা অপশন বলে দেব। আমাদের খাবার ক্যালকুলেটরও দেখুন।'],
    ['পণ্য ফেরত দেওয়া যায়?', 'ভাঙা বা ভুল পণ্য এলে ২৪ ঘণ্টার মধ্যে ছবিসহ মেসেজ দিন, আমরা সমাধান করে দেব।']]
};
function renderCare() {
  $('#tips').innerHTML = TIPS.map(([ic, en, bn]) => { const [h, p] = lang === 'bn' ? bn : en; return `<div class="tip"><div class="ti">${icon(ic)}</div><h3>${esc(h)}</h3><p>${esc(p)}</p></div>`; }).join('');
  $('#warnList').innerHTML = WARN[lang].map(w => `<li>${esc(w)}</li>`).join('');
  $('#vacBody').innerHTML = VAC[lang].map(([a, v]) => `<tr><td>${esc(a)}</td><td>${esc(v)}</td></tr>`).join('');
  $('#faqList').innerHTML = FAQ[lang].map(([q, a], i) => `<details class="qa rv" ${i === 0 ? 'open' : ''}><summary>${esc(q)}<i>${icon('plus')}</i></summary><p>${esc(a)}</p></details>`).join('');
}

/* ---------- weather ---------- */
async function weather() {
  try {
    const r = await fetch('https://api.open-meteo.com/v1/forecast?latitude=23.81&longitude=90.36&current=temperature_2m,weather_code,relative_humidity_2m&timezone=Asia%2FDhaka');
    const j = await r.json(); const c = j.current; const tC = Math.round(c.temperature_2m), code = c.weather_code;
    $('#wxT').textContent = bnNum(tC) + '°C';
    const k = code >= 51 && code <= 99 ? 'rain' : tC >= 32 ? 'hot' : tC >= 27 ? 'warm' : tC <= 18 ? 'cold' : 'mild';
    $('#wxTip').dataset.k = k; $('#wxTip').removeAttribute('data-i'); $('#wxTip').textContent = t('wxTips')[k];
    $('#wx').dataset.t = tC;
  } catch (e) { $('#wxT').textContent = '—'; }
}

/* ---------- render all text-dependent parts ---------- */
function renderAll() {
  applyLang(); renderMarq(); renderSlides(); renderCare(); calc(); renderRem();
  if (P.length) { renderCats(); renderChips(); renderGrid(); renderBrands(); renderPet(); renderCombo(); }
  if ($('#wxTip').dataset.k) $('#wxTip').textContent = t('wxTips')[$('#wxTip').dataset.k];
  if ($('#wx').dataset.t) $('#wxT').textContent = bnNum($('#wx').dataset.t) + '°C';
  observe();
}

/* ---------- reveal ---------- */
const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' }) : null;
function observe() { $$('.rv:not(.in)').forEach(el => io ? io.observe(el) : el.classList.add('in')); }

/* ---------- events ---------- */
document.addEventListener('click', e => {
  const el = e.target.closest('[data-add],[data-open],[data-wish],[data-notify],[data-cat],[data-sub],[data-gocat],[data-gobrand],[data-bmode],[data-close],[data-cq],[data-rm],[data-mq],[data-addq],[data-buy],[data-share],[data-dot],[data-tab],[data-act],[data-goshop],[data-rrm]');
  if (!el) { if (e.target.classList.contains('ov') || e.target.id === 'mnav') { e.target.id === 'mnav' ? e.target.classList.remove('open') : closeOv(e.target.id); } return; }
  const d = el.dataset;
  if (d.add) { addToCart(d.add, 1, el.closest('.card')?.querySelector('.im img')); el.classList.add('done'); el.innerHTML = icon('check'); setTimeout(() => { el.classList.remove('done'); el.innerHTML = icon('plus'); }, 1400); }
  else if (d.open) openProduct(d.open);
  else if (d.wish) toggleWish(d.wish, el);
  else if (d.notify) { const p = byId.get(+d.notify); window.open(waLink(`Hi Soniaz! Please let me know when "${p.name} (${p.size})" is back in stock.`), '_blank', 'noopener'); }
  else if (d.cat) setCat(d.cat);
  else if (d.sub) { F.sub = d.sub; F.shown = PAGE; renderChips(); renderGrid(); }
  else if (d.gocat) { e.preventDefault(); closeOv(); F.q = ''; $('#q').value = ''; F.brand = 'all'; setCat(d.gocat, true); }
  else if (d.gobrand) { e.preventDefault(); F.cat = 'all'; F.sub = 'all'; F.brand = d.gobrand; F.shown = PAGE; renderChips(); $('#brandSel').value = d.gobrand; renderGrid(); $('#shop').scrollIntoView({ behavior: 'smooth' }); }
  else if (d.bmode) { brandMode = d.bmode; renderBrands(); }
  else if (d.cq) { const id = d.cq; cart[id] = (cart[id] || 0) + (+d.d); if (cart[id] <= 0) delete cart[id]; saveCart(); renderCart(); }
  else if (d.rm) { delete cart[d.rm]; saveCart(); renderCart(); }
  else if (d.mq) { const b = $('#prodBody'); b.dataset.q = Math.max(1, Math.min(20, +b.dataset.q + (+d.mq))); $('#mq').textContent = bnNum(b.dataset.q); }
  else if (d.addq) { addToCart(d.addq, +$('#prodBody').dataset.q, $('#prodBody .pim img')); }
  else if (d.buy) { const p = byId.get(+d.buy); window.open(waLink(`Hi Soniaz! I want to order:\n${p.name} (${p.size}) x${$('#prodBody').dataset.q} — ৳${p.price}`), '_blank', 'noopener'); }
  else if (d.share) { const u = location.href.split('#')[0] + '#p-' + d.share; navigator.clipboard?.writeText(u).then(() => toast(t('copied')), () => toast(u)); }
  else if (d.dot) { goSlide(+d.dot); autoSlide(); }
  else if (d.tab) { $$('.tabs button').forEach(b => b.classList.toggle('on', b === el)); $$('.panel').forEach(p => p.classList.toggle('on', p.id === 'p-' + d.tab)); }
  else if (d.rrm) { store.set('rem', store.get('rem', []).filter(x => x.k !== d.rrm)); renderRem(); }
  else if ('goshop' in d) { e.preventDefault(); closeOv(); $('#coOv').classList.remove('open'); document.body.style.overflow = ''; $('#shop').scrollIntoView({ behavior: 'smooth' }); }
  else if ('close' in d) { if (el.closest('#mnav')) $('#mnav').classList.remove('open'); else closeOv(el.closest('.ov')?.id); }
  else if (d.act) { e.preventDefault(); $('#mnav').classList.remove('open'); act(d.act); }
});
function act(a) {
  if (a === 'track') { closeOv(); renderTrack(); openOv('trackOv'); }
  else if (a === 'acct') { closeOv(); renderAcct(); openOv('acctOv'); }
  else if (a === 'theme') toggleTheme();
  else if (a === 'sound') toggleSound();
}
function toggleTheme() {
  const r = document.documentElement, dark = r.dataset.theme !== 'dark';
  r.dataset.theme = dark ? 'dark' : 'light'; store.set('theme_x', 1);
  try { localStorage.setItem('sz_theme', r.dataset.theme); } catch (e) {}
  $$('#themeBtn use, [data-act=theme] use').forEach(u => u.setAttribute('href', dark ? '#i-sun' : '#i-moon'));
}
function toggleSound() { sound = !sound; store.set('sound', sound); setSoundIcon(); toast(sound ? t('soundOn') : t('soundOff')); mew(); }
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { if ($('#mnav').classList.contains('open')) $('#mnav').classList.remove('open'); else closeOv(); }
  if (e.target.closest('.slider') && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { goSlide(slideI + (e.key === 'ArrowRight' ? 1 : -1)); autoSlide(); }
});
$('#langBtn').onclick = () => { lang = lang === 'en' ? 'bn' : 'en'; store.set('lang', lang); renderAll(); updateBadges(); };
$('#themeBtn').onclick = toggleTheme;
$('#soundBtn').onclick = toggleSound;
$('#acctBtn').onclick = () => act('acct');
$('#menuBtn').onclick = () => $('#mnav').classList.add('open');
$('#cartBtn').onclick = () => { renderCart(); openOv('cartOv'); };
$('#wishBtn').onclick = () => { renderWish(); openOv('wishOv'); };
$('#checkoutBtn').onclick = openCheckout;
$('#upBtn').onclick = () => scrollTo({ top: 0, behavior: 'smooth' });
let qTm;
$('#q').addEventListener('input', e => { clearTimeout(qTm); qTm = setTimeout(() => { F.q = e.target.value; F.shown = PAGE; renderGrid(); }, 180); });
$('#heroSearch').addEventListener('submit', e => { e.preventDefault(); F.q = $('#heroQ').value; $('#q').value = F.q; F.cat = 'all'; F.sub = 'all'; F.brand = 'all'; F.shown = PAGE; renderChips(); renderGrid(); $('#shop').scrollIntoView({ behavior: 'smooth' }); });
$('#brandSel').onchange = e => { F.brand = e.target.value; F.shown = PAGE; renderGrid(); };
$('#sortSel').onchange = e => { F.sort = e.target.value; renderGrid(); };
$('#inStock').onchange = e => { F.stock = e.target.checked; F.shown = PAGE; renderGrid(); };
$('#resetF').onclick = () => { Object.assign(F, { q: '', cat: 'all', sub: 'all', brand: 'all', stock: false, shown: PAGE }); $('#q').value = ''; $('#inStock').checked = false; renderChips(); renderGrid(); };
$('#moreBtn').onclick = () => { F.shown += PAGE; renderGrid(); };
$('#brandMore').onclick = () => { brandAll = true; renderBrands(); };
$('#slPrev').onclick = () => { goSlide(slideI - 1); autoSlide(); };
$('#slNext').onclick = () => { goSlide(slideI + 1); autoSlide(); };
$('#slides').addEventListener('scroll', () => { const sl = $('#slides'); const i = Math.round(sl.scrollLeft / sl.clientWidth); if (i !== slideI) { slideI = i; $$('#dots button').forEach((b, j) => b.classList.toggle('on', j === i)); } }, { passive: true });
$('#tipPrev').onclick = () => $('#tips').scrollBy({ left: -340, behavior: 'smooth' });
$('#tipNext').onclick = () => $('#tips').scrollBy({ left: 340, behavior: 'smooth' });
bindCheckout();
$('#petForm').addEventListener('submit', e => {
  e.preventDefault();
  const pet = { ...(store.get('pet', {}) || {}), name: $('#pn').value.trim(), kind: $('#pk').value, birth: $('#pb').value, w: $('#pw').value };
  const f = $('#pp').files[0];
  const done = () => { store.set('pet', pet); renderPet(); toast(lang === 'bn' ? 'সেভ হয়েছে' : 'Saved'); };
  if (f) { const rd = new FileReader(); rd.onload = () => { const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = c.height = 160; const s = Math.min(im.width, im.height); c.getContext('2d').drawImage(im, (im.width - s) / 2, (im.height - s) / 2, s, s, 0, 0, 160, 160); pet.photo = c.toDataURL('image/jpeg', .8); done(); }; im.src = rd.result; }; rd.readAsDataURL(f); } else done();
});
['#cw', '#cs', '#cf'].forEach(s => $(s).addEventListener('input', calc));
$('#remForm').addEventListener('submit', e => { e.preventDefault(); const r = store.get('rem', []); r.push({ k: Date.now().toString(36), t: $('#rt').value.trim(), d: $('#rd').value }); store.set('rem', r); $('#rt').value = ''; renderRem(); });
$('#comboSlots').addEventListener('change', e => { const k = e.target.dataset.slot; if (!k) return; if (e.target.value) combo[k] = +e.target.value; else delete combo[k]; store.set('combo', combo); renderCombo(); });
$('#comboCart').onclick = () => { const ids = Object.values(combo); if (!ids.length) return; ids.forEach(id => { cart[id] = (cart[id] || 0) + 1; }); saveCart(); mew(); toast(t('added')); };
$('#comboAsk').onclick = () => { const ps = Object.values(combo).map(id => byId.get(+id)).filter(Boolean); if (!ps.length) return; window.open(waLink(`Hi Soniaz! What is today's combo price for:\n${ps.map(p => '• ' + p.name + ' (' + p.size + ') ৳' + p.price).join('\n')}\nRegular total: ৳${ps.reduce((a, p) => a + p.price, 0)}`), '_blank', 'noopener'); };

/* header + scroll */
let lastY = 0;
addEventListener('scroll', () => {
  const y = scrollY; $('#hdr').classList.toggle('scrolled', y > 10); $('#upBtn').classList.toggle('show', y > 900);
  lastY = y;
  const secs = ['shop', 'tools', 'care', 'about', 'contact']; let cur = 'top';
  for (const s of secs) { const el = document.getElementById(s); if (el && el.getBoundingClientRect().top < 140) cur = s; }
  $$('#nav a').forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + cur));
}, { passive: true });

/* paw trail on desktop */
if (matchMedia('(pointer:fine)').matches && !matchMedia('(prefers-reduced-motion:reduce)').matches) {
  let lx = 0, ly = 0, flip = false;
  addEventListener('mousemove', e => {
    if (Math.hypot(e.clientX - lx, e.clientY - ly) < 70) return;
    const ang = Math.atan2(e.clientY - ly, e.clientX - lx) * 180 / Math.PI + 90; lx = e.clientX; ly = e.clientY; flip = !flip;
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('class', 'pawtrail'); s.innerHTML = '<use href="#i-paw"/>';
    s.style.left = (e.clientX - 9 + (flip ? 8 : -8)) + 'px'; s.style.top = (e.clientY - 9) + 'px'; s.style.transform = `rotate(${ang}deg)`;
    document.body.appendChild(s); setTimeout(() => s.remove(), 1400);
  }, { passive: true });
}

/* ---------- boot ---------- */
$('#yr').textContent = new Date().getFullYear();
if (document.documentElement.dataset.theme === 'dark') $$('#themeBtn use').forEach(u => u.setAttribute('href', '#i-sun'));
setSoundIcon();
$('#grid').innerHTML = Array.from({ length: 8 }, () => '<div class="skel"></div>').join('');
function boot() {
  const ok = loadData();
  renderAll(); updateBadges();
  if (!ok) { $('#grid').innerHTML = `<div class="empty" style="grid-column:1/-1">${icon('cat')}<p>${esc(t('loadErr'))}</p><a class="btn btn-wa" href="https://wa.me/${WA}" target="_blank" rel="noopener">${icon('wa')}WhatsApp</a></div>`; $('#moreBtn').style.display = 'none'; return; }
  renderHero(); autoSlide(); weather();
  const m = location.hash.match(/^#p-(\d+)$/); if (m) openProduct(m[1]);
}
boot();
}
