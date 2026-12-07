/* Soniaz Pet Mart v2 — storefront logic (no server, free hosting) */
{
const WA = '8801722328825';
const API = 'https://tania.soniazpetsavar.workers.dev';
const BRW = { savar: { wa: '8801313230907', tel: '01313230907', bn: 'সাভার শাখা', en: 'Savar branch' }, mirpur: { wa: '8801722328825', tel: '01722328825', bn: 'মিরপুর শাখা (মেইন)', en: 'Mirpur branch (main)' } };
const waTo = (br, txt) => `https://wa.me/${(BRW[br] || BRW.mirpur).wa}?text=${encodeURIComponent(txt)}`;
/* lite mode: low-end phones / data saver → no heavy blur + endless animations */
try { const c = navigator.connection || {}; if (c.saveData || (navigator.deviceMemory && navigator.deviceMemory <= 3) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4 && innerWidth < 900)) document.documentElement.classList.add('lite'); } catch (e) {}
// Google sign-in: paste the OAuth Client ID from Google Cloud Console here (free). Empty = phone sign-in only.
const GOOGLE_CLIENT_ID = '913972956586-d75j5al7io9qq6lljp6i3jh8c433574e.apps.googleusercontent.com';
const DATA_BASE = 'https://meownest-website.pages.dev/';
const PAGE = innerWidth < 600 ? 12 : 20;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const store = {
  get(k, d) { try { const v = localStorage.getItem('sz_' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('sz_' + k, JSON.stringify(v)); } catch (e) {} }
};
const ic = id => `<svg><use href="#i-${id}"/></svg>`;
const reduce = matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ---------- language ---------- */
const BN = {
  searchPh:'৩৭৯টি প্রোডাক্ট, ব্র্যান্ড খুঁজুন…', h1a:'আপনার পোষার ভালোবাসার সব কিছু,', h1c:'পৌঁছে দেয় আপনার ঘরে।', ratePill:'ফেসবুকে ১০০% রিকমেন্ড', rateLn:'রিকমেন্ড করেছেন', nShop:'শপ', nOrd:'অর্ডার', nBr:'শাখা', nWs:'হোলসেল', nHelp:'সাহায্য', signIn:'সাইন ইন', mirK:'মেইন ব্রাঞ্চ', mirS:'মিরপুর', savS:'সাভার', liveS:'লাইভ', mirN:'মিরপুর, ঢাকা', mirA:'বারেক মোল্লার মোড়, ৬০ ফিট রোড, মিরপুর ২', savK:'ব্রাঞ্চ', savN:'সাভার, ঢাকা', savA:'থানা রোড, এনাম মেডিকেল সংলগ্ন, কাচ্চি ভাইয়ের বিপরীতে, বউবাজার', tRetail:'খুচরা', tWhole:'পাইকারি', openMap:'ম্যাপে দেখুন', liveFb:'ফেসবুক থেকে লাইভ', follow:'ফলো করুন', heroP:'বিশ্বস্ত ব্র্যান্ডের খাবার, লিটার, খেলনা, গ্রুমিং আর স্বাস্থ্য পণ্য — সাথে আমাদের নিজেদের তৈরি এক্সেসরিজ। সারা বাংলাদেশে ক্যাশ অন ডেলিভারি।',
  shopAll:'সব প্রোডাক্ট দেখুন', waOrder:'WhatsApp অর্ডার', kProd:'প্রোডাক্ট', kFol:'ফেসবুক ফলোয়ার', kDist:'জেলায় ডেলিভারি', shopNow:'এখনই কিনুন',
  pr1k:'প্রতিদিনের পুষ্টি', pr1h:'সেরা ব্র্যান্ডের ক্যাট ফুড', pr2k:'পরিষ্কার ঘর', pr2h:'লিটার ও হাইজিন',
  tr1:'১০০% আসল', tr1s:'শুধু বিশ্বস্ত ব্র্যান্ড', tr2:'ক্যাশ অন ডেলিভারি', tr2s:'পণ্য হাতে পেয়ে টাকা', tr3:'৳১,০০০+ এ ফ্রি ডেলিভারি', tr3s:'ঢাকা ৳৭০ · বাইরে ৳১৩০', tr4:'ঢাকায় ২টি দোকান', tr4s:'মিরপুর ও সাভার',
  catE:'ব্রাউজ করুন', catH:'ক্যাটাগরি অনুযায়ী কিনুন', shopE:'ক্যাটালগ', shopH:'সব প্রোডাক্ট', filter:'ফিল্টার', sort:'সাজান',
  sPop:'জনপ্রিয়', sLo:'দাম: কম থেকে বেশি', sHi:'দাম: বেশি থেকে কম', sOff:'সবচেয়ে বেশি ছাড়', sAz:'নাম অনুযায়ী', loadMore:'আরও প্রোডাক্ট দেখুন',
  dealE:'পকেট-বান্ধব', dealH:'৳৫০০-এর মধ্যে সেরা বাছাই', madeE:'সোনিয়াজের তৈরি', madeH:'আমরা শুধু পেট এক্সেসরিজ বিক্রি করি না, নিজেরাই বানাই।',
  madeP:'সোনিয়াজ ঢাকার একটি পেট এক্সেসরিজ প্রস্তুতকারক। বেড, ঘর, স্ক্র্যাচার, বাটি, কলারসহ আরও অনেক কিছু — আমাদের নিজস্ব টিমের ডিজাইন ও যাচাই করা।',
  mf1:'বাংলাদেশে তৈরি', mf1s:'দেশেই তৈরি, তাই দাম থাকে ন্যায্য।', mf2:'মান যাচাই করা', mf2s:'পাঠানোর আগে প্রতিটি পণ্য চেক করা হয়।', mf3:'হোলসেলের জন্য প্রস্তুত', mf3s:'পেট শপগুলো সরাসরি আমাদের থেকে বাল্ক অর্ডার করতে পারে।', madeCta:'সোনিয়াজ এক্সেসরিজ দেখুন',
  brE:'বিশ্বস্ত নাম', brH:'আমাদের তাকের ব্র্যান্ডগুলো', recE:'যেখানে থেমেছিলেন', recH:'সম্প্রতি দেখা',
  wsE:'পেট শপ ও রিসেলারদের জন্য', wsH:'হোলসেল ও বাল্ক অর্ডার', wsP:'পেট শপ, ক্লিনিক বা অনলাইন পেজ চালান? প্রস্তুতকারকের কাছ থেকে সরাসরি হোলসেল দামে সোনিয়াজ এক্সেসরিজ ও পেট সাপ্লাই কিনুন।',
  ws1:'এক্সেসরিজ ডিজাইন', ws2:'জেলায় পাঠাই', ws3b:'সরাসরি', ws3:'ফ্যাক্টরি দাম', ws4:'অর্ডার সাপোর্ট', wsF:'হোলসেল দাম জানুন', shopName:'দোকান / ব্যবসার নাম', phone:'ফোন নম্বর', district:'জেলা', wsNeed:'কী কী লাগবে?', wsPh:'যেমন: ২০টা ক্যাট বেড, ৫০টা বাটি…', wsSend:'WhatsApp-এ পাঠান',
  stE:'আমাদের দোকান', stH:'আমাদের দুটি দোকান',
  hpE:'হেল্প সেন্টার', hpH:'সহজে অর্ডার করুন', sbH:'১৪,০০০+ পেট প্যারেন্টের সাথে যুক্ত হন', sbP:'নতুন পণ্য, অফার আর পোষার যত্নের টিপস আমাদের পেজে।',
  tagline:'হ্যাপি পেটস, হ্যাপি লাইফ', footP:'বাংলাদেশের শীর্ষস্থানীয় পেট এক্সেসরিজ প্রস্তুতকারক। খাবার, এক্সেসরিজ ও কেয়ার — সারা দেশে ডেলিভারি।', fShop:'শপ', fHelp:'গ্রাহক সেবা', myOrders:'আমার অর্ডার', myAcct:'আমার অ্যাকাউন্ট', fContact:'যোগাযোগ', rights:'সর্বস্বত্ব সংরক্ষিত।', cod:'ক্যাশ অন ডেলিভারি · সারা দেশে ডেলিভারি',
  bHome:'হোম', bCats:'ক্যাটাগরি', search:'খুঁজুন', bWish:'সেভ', bCart:'কার্ট', cart:'আপনার কার্ট', subtotal:'সাবটোটাল', checkout:'চেকআউট', wish:'সেভ করা পণ্য'
};
const T = {
  en: { all:'All', allCats:'All categories', results:n=>`${n} products`, showing:(a,b)=>`Showing ${a} of ${b}`, show:n=>`Show ${n} products`,
    emptyCart:'Your cart is empty.', emptyWish:'Nothing saved yet. Tap the heart on a product to save it.', goShop:'Start shopping', added:'Added to cart', saved:'Saved', unsaved:'Removed',
    inS:'In stock', lowS:'Few left', outS:'Out of stock', notify:'Notify me', add:'Add to cart', addS:'Add', freeLeft:a=>`Add ${a} more for free delivery`, freeYes:'Free delivery unlocked',
    off:p=>`-${p}%`, save:a=>`Save ${a}`, size:'Size', category:'Category', brand:'Brand', brands:'Brands', price:'Price', avail:'Availability', inOnly:'In stock only', dealOnly:'On discount', clearAll:'Clear all', clear:'Clear',
    searchBrand:'Search brands…', anyPrice:'Any price', u300:'Under ৳300', p1:'৳300 – ৳1,000', p2:'৳1,000 – ৳3,000', p3:'Over ৳3,000',
    noRes:'No products match. Try fewer filters or another word.', related:'You may also like', buyWa:'Order on WhatsApp', share:'Copy link', copied:'Link copied',
    m1:'Cash on delivery', m2:'Delivery in 1–4 days', sgProd:'Products', sgCats:'Categories', sgAll:q=>`See all results for “${q}”`, sgNone:'No matches',
    rot:['in one place.','delivered.','made with love.','at fair prices.'],
    ann:['Free delivery on orders over ৳1,000','Cash on delivery all over Bangladesh','100% authentic products, always','Wholesale prices for pet shops'],
    coT:'Checkout', coN:'Cash on delivery. We call to confirm before shipping.', fullName:'Full name', phone:'Phone number', phoneW:'We call this number to confirm your order.', address:'Full address', inside:'Inside Dhaka', outside:'Outside Dhaka', days:'days', note:'Note (optional)',
    delivery:'Delivery', total:'Total', free:'Free', place:'Place order on WhatsApp', phoneErr:'Please enter a valid Bangladeshi mobile number',
    okH:'Order ready!', okP:'WhatsApp is opening with your order — press Send there so we receive it.', oid:'Order ID', openWa:'Open WhatsApp again', keep:'Continue shopping',
    acctH:'My account', acctHi:n=>`Hi, ${n}`, acctP:'Save your details once and checkout fills itself in. Stored only on this device.', acctSave:'Save details', acctDel:'Remove my details', acctOk:'Details saved',
    ordH:'My orders', ordNone:'No orders on this device yet.', items:'items', st:['Sent','Confirmed','On the way','Delivered'], ordAsk:'Ask about this order', ordNote:'Status is an estimate — message us for the exact update.',
    menuCats:'Categories', menuMore:'More', dark:'Dark mode', light:'Light mode', lang:'বাংলা', wsOk:'Opening WhatsApp…', loadErr:'Products could not load right now. Message us on WhatsApp and we will help you order.',
    help:[
      ['bag','Ordering',[['How do I place an order?','Add products to your cart and tap Checkout. Choose your district, enter name, phone and address and press Confirm order — we get it instantly and call you to confirm. Or order on WhatsApp: Savar 01313-230907, Mirpur 01722-328825.'],['Can I order without the website?','Yes. Send us product names or screenshots on WhatsApp or Facebook, or call us, and we will take your order.'],['A product is out of stock?','Tap “Notify me” on the product and we will message you when it is back.']]],
      ['truck','Delivery',[['How much is delivery?','We ship with Steadfast Courier. Pick your district at checkout and you see the exact charge — e.g. Dhaka city from ৳85, Savar/Ashulia/Keraniganj from ৳105, other districts from ৳115 (it grows a little with parcel weight). Orders over ৳1,000 ship free.'],['Do you deliver everywhere?','Yes, we deliver to all 64 districts of Bangladesh.'],['Can I pick it up myself?','Yes — order ahead and collect from our Mirpur shop (Barek Mollar Mor, 60 Feet Road) or our Savar shop (Thana Road, Bou Bazar).']]],
      ['cash','Payment',[['How do I pay?','Cash on delivery: pay the delivery person when your parcel arrives.'],['Will the price change after I order?','No. We confirm the final total with you by phone before sending.']]],
      ['return','Returns',[['What if something is wrong or damaged?','Message us within 24 hours of delivery with a photo, and we will replace it or sort it out.'],['Can I change my order?','Yes, until it is shipped. Just message or call us with your order ID.']]]
    ] },
  bn: { all:'সব', allCats:'সব ক্যাটাগরি', results:n=>`${bn(n)}টি প্রোডাক্ট`, showing:(a,b)=>`${bn(b)}টির মধ্যে ${bn(a)}টি দেখাচ্ছে`, show:n=>`${bn(n)}টি প্রোডাক্ট দেখুন`,
    emptyCart:'আপনার কার্ট খালি।', emptyWish:'এখনো কিছু সেভ করেননি। প্রোডাক্টের হার্টে চাপ দিয়ে সেভ করুন।', goShop:'কেনাকাটা শুরু করুন', added:'কার্টে যোগ হয়েছে', saved:'সেভ হয়েছে', unsaved:'সরানো হয়েছে',
    inS:'স্টকে আছে', lowS:'অল্প আছে', outS:'স্টকে নেই', notify:'জানাবেন', add:'কার্টে দিন', addS:'কার্টে', freeLeft:a=>`ফ্রি ডেলিভারির জন্য আরও ${a}`, freeYes:'ফ্রি ডেলিভারি পেয়েছেন',
    off:p=>`-${bn(p)}%`, save:a=>`${a} সাশ্রয়`, size:'সাইজ', category:'ক্যাটাগরি', brand:'ব্র্যান্ড', brands:'ব্র্যান্ড', price:'দাম', avail:'প্রাপ্যতা', inOnly:'শুধু স্টকে আছে', dealOnly:'ছাড়ে আছে', clearAll:'সব মুছুন', clear:'মুছুন',
    searchBrand:'ব্র্যান্ড খুঁজুন…', anyPrice:'যেকোনো দাম', u300:'৳৩০০-এর নিচে', p1:'৳৩০০ – ৳১,০০০', p2:'৳১,০০০ – ৳৩,০০০', p3:'৳৩,০০০-এর বেশি',
    noRes:'কোনো প্রোডাক্ট মেলেনি। ফিল্টার কমান বা অন্য শব্দ দিন।', related:'আরও পছন্দ হতে পারে', buyWa:'WhatsApp-এ অর্ডার', share:'লিংক কপি', copied:'লিংক কপি হয়েছে',
    m1:'ক্যাশ অন ডেলিভারি', m2:'১–৪ দিনে ডেলিভারি', sgProd:'প্রোডাক্ট', sgCats:'ক্যাটাগরি', sgAll:q=>`“${q}”-এর সব ফলাফল`, sgNone:'কিছু পাওয়া যায়নি',
    rot:['এক জায়গায়।','দরজায় পৌঁছে।','ভালোবাসায় তৈরি।','ন্যায্য দামে।'],
    ann:['৳১,০০০-এর বেশি অর্ডারে ফ্রি ডেলিভারি','সারা বাংলাদেশে ক্যাশ অন ডেলিভারি','সবসময় ১০০% আসল পণ্য','পেট শপের জন্য হোলসেল দাম'],
    coT:'চেকআউট', coN:'ক্যাশ অন ডেলিভারি। পাঠানোর আগে আমরা ফোনে কনফার্ম করি।', fullName:'পুরো নাম', phone:'ফোন নম্বর', phoneW:'অর্ডার কনফার্ম করতে এই নম্বরে কল করা হবে।', address:'পুরো ঠিকানা', inside:'ঢাকার ভেতরে', outside:'ঢাকার বাইরে', days:'দিন', note:'নোট (ঐচ্ছিক)',
    delivery:'ডেলিভারি', total:'মোট', free:'ফ্রি', place:'WhatsApp-এ অর্ডার দিন', phoneErr:'সঠিক বাংলাদেশি মোবাইল নম্বর দিন',
    okH:'অর্ডার তৈরি!', okP:'অর্ডারসহ WhatsApp খুলছে — আমরা যেন পাই, সেখানে Send চাপুন।', oid:'অর্ডার আইডি', openWa:'আবার WhatsApp খুলুন', keep:'কেনাকাটা চালিয়ে যান',
    acctH:'আমার অ্যাকাউন্ট', acctHi:n=>`হ্যালো, ${n}`, acctP:'একবার তথ্য সেভ করলে চেকআউট নিজেই পূরণ হবে। শুধু এই ডিভাইসে থাকে।', acctSave:'তথ্য সেভ করুন', acctDel:'তথ্য মুছে ফেলুন', acctOk:'তথ্য সেভ হয়েছে',
    ordH:'আমার অর্ডার', ordNone:'এই ডিভাইসে এখনো কোনো অর্ডার নেই।', items:'টি পণ্য', st:['পাঠানো','কনফার্ম','পথে','পৌঁছেছে'], ordAsk:'এই অর্ডার নিয়ে জানুন', ordNote:'স্ট্যাটাস আনুমানিক — সঠিক তথ্যের জন্য মেসেজ দিন।',
    menuCats:'ক্যাটাগরি', menuMore:'আরও', dark:'ডার্ক মোড', light:'লাইট মোড', lang:'English', wsOk:'WhatsApp খুলছে…', loadErr:'এই মুহূর্তে প্রোডাক্ট লোড হচ্ছে না। WhatsApp-এ মেসেজ দিন, আমরা অর্ডারে সাহায্য করব।',
    help:[
      ['bag','অর্ডার',[['কীভাবে অর্ডার করব?','প্রোডাক্ট কার্টে দিয়ে চেকআউট চাপুন। জেলা-থানা বেছে নাম, ফোন আর ঠিকানা দিয়ে “অর্ডার কনফার্ম করুন” চাপুন — অর্ডার সাথে সাথে আমাদের কাছে চলে আসবে, আমরা ফোন করে কনফার্ম করব। অথবা WhatsApp-এ অর্ডার দিন: সাভার ০১৩১৩-২৩০৯০৭, মিরপুর ০১৭২২-৩২৮৮২৫।'],['ওয়েবসাইট ছাড়া অর্ডার করা যায়?','হ্যাঁ। WhatsApp বা ফেসবুকে প্রোডাক্টের নাম বা স্ক্রিনশট পাঠান, অথবা কল দিন।'],['প্রোডাক্ট স্টকে নেই?','প্রোডাক্টে “জানাবেন” চাপুন, স্টকে এলেই আমরা মেসেজ দেব।']]],
      ['truck','ডেলিভারি',[['ডেলিভারি চার্জ কত?','আমরা Steadfast কুরিয়ারে পাঠাই। চেকআউটে আপনার জেলা ও থানা বেছে নিলেই সঠিক চার্জ দেখাবে — যেমন ঢাকা সিটি ৳৮৫ থেকে, সাভার/আশুলিয়া/কেরানীগঞ্জ ৳১০৫ থেকে, অন্য জেলা ৳১১৫ থেকে (ওজন বাড়লে সামান্য বাড়ে)। ৳১,০০০-এর বেশি অর্ডারে ডেলিভারি ফ্রি।'],['সব জায়গায় ডেলিভারি দেন?','হ্যাঁ, বাংলাদেশের ৬৪ জেলাতেই।'],['নিজে গিয়ে নেওয়া যায়?','হ্যাঁ — আগে অর্ডার করে মিরপুর (বারেক মোল্লার মোড়, ৬০ ফিট রোড) বা সাভার (থানা রোড, বউবাজার) দোকান থেকে নিয়ে যান।']]],
      ['cash','পেমেন্ট',[['কীভাবে টাকা দেব?','ক্যাশ অন ডেলিভারি: পার্সেল হাতে পেয়ে ডেলিভারি কর্মীকে টাকা দিন।'],['অর্ডারের পর দাম বদলাবে?','না। পাঠানোর আগে ফোনে মোট দাম কনফার্ম করা হয়।']]],
      ['return','রিটার্ন',[['ভুল বা ভাঙা পণ্য এলে?','ডেলিভারির ২৪ ঘণ্টার মধ্যে ছবিসহ মেসেজ দিন, আমরা বদলে দেব বা সমাধান করব।'],['অর্ডার বদলানো যায়?','পাঠানোর আগ পর্যন্ত যায়। অর্ডার আইডি দিয়ে মেসেজ বা কল দিন।']]]
    ] }
};
const CATS = { food:['Food','খাবার'], treats:['Treats','ট্রিটস'], litter:['Litter','লিটার'], beds:['Beds & houses','বেড ও ঘর'], toys:['Toys','খেলনা'], scratch:['Scratchers','স্ক্র্যাচার'], groom:['Grooming','গ্রুমিং'], bath:['Bath','গোসল'], bowls:['Bowls & feeders','বাটি ও ফিডার'], collar:['Collars & harness','কলার ও হারনেস'], dress:['Clothes','পোশাক'], health:['Health','স্বাস্থ্য'], travel:['Travel','ট্রাভেল'] };
const SUBS = { dry:['Dry food','ড্রাই ফুড'], kitten:['Kitten food','কিটেন ফুড'], wet:['Wet food','ওয়েট ফুড'], catnip:['Catnip','ক্যাটনিপ'], creamy:['Creamy treats','ক্রিমি ট্রিট'], crunchy:['Crunchy treats','ক্রাঞ্চি ট্রিট'], box:['Litter boxes','লিটার বক্স'], clean:['Cleaning','পরিষ্কার'], sand:['Litter sand','লিটার বালি'], balls:['Balls','বল'], smart:['Smart toys','স্মার্ট খেলনা'], wand:['Wands','ওয়ান্ড'], trees:['Cat trees','ক্যাট ট্রি'], beds:['Beds','বেড'], hammock:['Hammocks','হ্যামক'], houses:['Houses','ঘর'], brush:['Brushes','ব্রাশ'], care:['Care','কেয়ার'], nails:['Nails','নখ'], cond:['Conditioner','কন্ডিশনার'], shampoo:['Shampoo','শ্যাম্পু'], tools:['Bath tools','গোসলের সরঞ্জাম'], bowl:['Bowls','বাটি'], feeder:['Feeders','ফিডার'], water:['Water','পানি'], collars:['Collars','কলার'], harness:['Harness','হারনেস'], tags:['Tags','ট্যাগ'], digest:['Digestion','হজম'], flea:['Flea & tick','ফ্লি ও টিক'], vit:['Vitamins','ভিটামিন'], bag:['Bags','ব্যাগ'], cage:['Cages','খাঁচা'], carrier:['Carriers','ক্যারিয়ার'] };
const PRICES = { all: [0, 1e9], a: [0, 299], b: [300, 1000], c: [1001, 3000], d: [3001, 1e9] };
let lang = store.get('lang', 'en');
const bnD = '০১২৩৪৫৬৭৮৯';
const bn = n => lang === 'bn' ? String(n).replace(/\d/g, d => bnD[d]) : String(n);
const t = k => T[lang][k];
const money = n => '৳' + bn(Math.round(n).toLocaleString('en-IN'));
const catName = c => (CATS[c] || [c, c])[lang === 'bn' ? 1 : 0];
const subName = s => (SUBS[s] || [s, s])[lang === 'bn' ? 1 : 0];
const EN = {};
function applyLang() {
  document.documentElement.lang = lang;
  $$('[data-i]').forEach(el => { const k = el.dataset.i; if (!(k in EN)) EN[k] = el.textContent; el.textContent = lang === 'bn' && BN[k] ? BN[k] : EN[k]; });
  $$('[data-ph]').forEach(el => { const k = 'ph_' + el.dataset.ph; if (!(k in EN)) EN[k] = el.placeholder; el.placeholder = lang === 'bn' && BN[el.dataset.ph] ? BN[el.dataset.ph] : EN[k]; });
  $('#langBtn').innerHTML = `<svg><use href="#i-globe"/></svg><span class="lf">${lang === 'bn' ? 'English' : 'বাংলা'}</span><span class="ls">${lang === 'bn' ? 'EN' : 'বাং'}</span>`;
}

/* ---------- data ---------- */
let P = [], byId = new Map(), LOGOS = {};
const fix = s => String(s || '').replace(/MeowNest\s*BD/gi, 'Soniaz Pet Mart').replace(/MeowNest/gi, 'Soniaz');
const url = p => !p ? '' : /^https?:/.test(p) ? p : DATA_BASE + p.replace(/^\//, '');
function loadData() {
  const D = window.MN_SHOP_DATA;
  if (!D || !Array.isArray(D.products)) return false;
  P = D.products.map(r => ({ id: +r[0], name: fix(r[1]), brand: fix(r[2]), cat: r[3], sub: r[4], size: r[5] || '', price: +r[6] || 0, old: +r[7] || 0, stock: r[8] || 'in', pop: +r[11] || 0, desc: fix(r[12]), img: url((D.photos || {})[r[0]]) })).filter(p => p.price > 0);
  P.forEach(p => { p.key = [p.name, p.brand, p.size, ...(CATS[p.cat] || []), ...(SUBS[p.sub] || [])].join(' ').toLowerCase(); byId.set(p.id, p); });
  for (const [k, v] of Object.entries(D.logos || {})) LOGOS[fix(k)] = url(v);
  return true;
}
/* admin overrides (soniaz-data.json, written by admin.html) */
let OV = { products: {}, added: [], slides: [], settings: {} };
const SET = () => OV.settings || {};
function applyOverrides(j) {
  if (!j || typeof j !== 'object') return;
  OV = { products: j.products || {}, added: Array.isArray(j.added) ? j.added : [], slides: Array.isArray(j.slides) ? j.slides : [], settings: j.settings || {}, seo: j.seo && typeof j.seo === 'object' ? j.seo : {} };
  const own = v => v && !/^(https?:|data:)/.test(v) ? v : v;
  P.forEach(p => { const o = OV.products[p.id]; if (!o) return; for (const k of ['name', 'brand', 'cat', 'sub', 'size', 'desc', 'seoTitle', 'seoDesc']) if (o[k] != null && o[k] !== '') p[k] = String(o[k]); for (const k of ['price', 'old', 'pop']) if (o[k] != null && o[k] !== '') p[k] = +o[k]; if (o.stock) p.stock = o.stock; if (o.img) p.img = own(o.img); if (o.hidden) p.hidden = true; if (o.badge) p.badge = o.badge; });
  OV.added.forEach(a => { if (!a || !a.name || !(+a.price > 0)) return; const p = { id: +a.id, name: String(a.name), brand: String(a.brand || 'Soniaz'), cat: a.cat || 'toys', sub: a.sub || '', size: a.size || '', price: +a.price, old: +a.old || 0, stock: a.stock || 'in', pop: +a.pop || 50, desc: a.desc || '', img: own(a.img) || 'logo.jpg', hidden: !!a.hidden, badge: a.badge || '' }; const i = P.findIndex(x => x.id === p.id); if (i >= 0) P[i] = p; else P.unshift(p); });
  P = P.filter(p => !p.hidden && p.price > 0);
  byId = new Map(); P.forEach(p => { p.key = [p.name, p.brand, p.size, ...(CATS[p.cat] || []), ...(SUBS[p.sub] || [])].join(' ').toLowerCase(); byId.set(p.id, p); });
}
const inStock = p => p.stock !== 'out';
const offPct = p => p.old > p.price ? Math.round((1 - p.price / p.old) * 100) : 0;
const catsList = () => { const m = {}; P.forEach(p => m[p.cat] = (m[p.cat] || 0) + 1); return Object.entries(m).sort((a, b) => b[1] - a[1]).map(x => x[0]); };
const topIn = (fn, n) => P.filter(p => fn(p) && inStock(p)).sort((a, b) => b.pop - a.pop).slice(0, n);

/* ---------- state ---------- */
let cart = store.get('cart', {});
let wish = new Set(store.get('wish', []));
const F = { q: '', cat: 'all', sub: 'all', brands: new Set(), price: 'all', stock: false, deal: false, sort: 'pop', shown: PAGE };
function updateBadges() {
  const n = Object.values(cart).reduce((a, b) => a + b, 0);
  $$('.cartN').forEach(e => { e.textContent = n ? bn(n) : ''; e.dataset.n = n; });
  $$('.wishN').forEach(e => { e.textContent = wish.size ? bn(wish.size) : ''; e.dataset.n = wish.size; });
  $$('.cartT').forEach(e => e.textContent = money(subtotal()));
}
const saveCart = () => { store.set('cart', cart); updateBadges(); };
const saveWish = () => { store.set('wish', [...wish]); updateBadges(); };
let tTm;
function toast(m) { $('#toastT').textContent = m; $('#toast').classList.add('show'); clearTimeout(tTm); tTm = setTimeout(() => $('#toast').classList.remove('show'), 2200); }
function bump(sel) { $$(sel).forEach(e => { e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); }); }

/* ---------- card ---------- */
function card(p) {
  const o = offPct(p), out = p.stock === 'out';
  return `<article class="pc ${out ? 'out' : ''}" data-id="${p.id}">
  <div class="ph" data-open="${p.id}"><div class="tags">${o ? `<span class="tg">${esc(t('off')(o))}</span>` : ''}${p.stock === 'low' ? `<span class="tg low">${esc(t('lowS'))}</span>` : ''}${out ? `<span class="tg out">${esc(t('outS'))}</span>` : ''}</div>
  <img loading="lazy" decoding="async" src="${esc(p.img)}" alt="${esc(p.name)}" onerror="this.onerror=null;this.src='logo.jpg'"></div>
  <button class="wbtn ${wish.has(p.id) ? 'on' : ''}" data-wish="${p.id}" aria-label="Save">${ic('heart')}</button>
  <div class="bd"><span class="br">${esc(p.brand)}</span><h3 data-open="${p.id}">${esc(p.name)}</h3><span class="sz">${esc(p.size)}</span>
  <div class="pr"><b>${money(p.price)}</b>${o ? `<s>${money(p.old)}</s>` : ''}</div>
  ${out ? `<button class="add ntf" data-notify="${p.id}">${ic('bell')}${esc(t('notify'))}</button>` : `<button class="add" data-add="${p.id}">${ic('bag')}<span>${esc(innerWidth < 600 ? t('addS') : t('add'))}</span></button>`}</div></article>`;
}

/* ---------- filtering ---------- */
function fuzzy(w, key) {
  if (w.length < 4) return false;
  for (const k of key.split(/[^a-z0-9ঀ-৿]+/)) {
    if (!k || Math.abs(k.length - w.length) > 1) continue;
    let i = 0, j = 0, e = 0;
    while (i < w.length && j < k.length) { if (w[i] === k[j]) { i++; j++; } else { if (++e > 1) break; if (w.length > k.length) i++; else if (k.length > w.length) j++; else { i++; j++; } } }
    if (e + (w.length - i) + (k.length - j) <= 1) return true;
  }
  return false;
}
const matchQ = (p, words) => words.every(w => p.key.includes(w) || fuzzy(w, p.key));
function base(skip) {
  const words = F.q.toLowerCase().trim().split(/\s+/).filter(Boolean), [lo, hi] = PRICES[F.price];
  return P.filter(p => (skip === 'cat' || F.cat === 'all' || p.cat === F.cat) && (skip === 'cat' || F.sub === 'all' || p.sub === F.sub) && (skip === 'brand' || !F.brands.size || F.brands.has(p.brand)) && (skip === 'price' || (p.price >= lo && p.price <= hi)) && (!F.stock || inStock(p)) && (!F.deal || offPct(p) > 0) && matchQ(p, words));
}
function results() {
  const r = base(), s = F.sort;
  return r.sort((a, b) => (a.stock === 'out') - (b.stock === 'out') || (s === 'lo' ? a.price - b.price : s === 'hi' ? b.price - a.price : s === 'off' ? offPct(b) - offPct(a) : s === 'az' ? a.name.localeCompare(b.name) : b.pop - a.pop));
}
const activeCount = () => (F.cat !== 'all') + F.brands.size + (F.price !== 'all') + F.stock + F.deal + (F.q ? 1 : 0);

function filtersHTML(mobile) {
  const pc = base('cat'), cc = {}; pc.forEach(p => cc[p.cat] = (cc[p.cat] || 0) + 1);
  const cats = catsList();
  let h = `<div class="fgroup"><h4>${esc(t('category'))}${F.cat !== 'all' ? `<button data-fcat="all">${esc(t('clear'))}</button>` : ''}</h4>
    <label class="opt"><input type="radio" name="fc${mobile}" data-fcat="all" ${F.cat === 'all' ? 'checked' : ''}><span>${esc(t('allCats'))}</span><em>${bn(pc.length)}</em></label>`;
  cats.forEach(c => {
    h += `<label class="opt"><input type="radio" name="fc${mobile}" data-fcat="${esc(c)}" ${F.cat === c ? 'checked' : ''}><span>${esc(catName(c))}</span><em>${bn(cc[c] || 0)}</em></label>`;
    if (F.cat === c) { const subs = [...new Set(P.filter(p => p.cat === c).map(p => p.sub))]; if (subs.length > 1) subs.forEach(s => h += `<label class="opt subopt"><input type="radio" name="fs${mobile}" data-fsub="${esc(s)}" ${F.sub === s ? 'checked' : ''}><span>${esc(subName(s))}</span></label>`); }
  });
  h += `</div>`;
  const pb = base('brand'), bc = {}; pb.forEach(p => bc[p.brand] = (bc[p.brand] || 0) + 1);
  const brands = [...new Set([...Object.keys(bc), ...F.brands])].sort((a, b) => (bc[b] || 0) - (bc[a] || 0));
  h += `<div class="fgroup"><h4>${esc(t('brands'))}${F.brands.size ? `<button data-fbrandclr>${esc(t('clear'))}</button>` : ''}</h4><input class="bsearch" placeholder="${esc(t('searchBrand'))}" aria-label="${esc(t('searchBrand'))}"><div class="blist">` +
    brands.map(b => `<label class="opt" data-bname="${esc(b.toLowerCase())}"><input type="checkbox" data-fbrand="${esc(b)}" ${F.brands.has(b) ? 'checked' : ''}><span>${esc(b)}</span><em>${bn(bc[b] || 0)}</em></label>`).join('') + `</div></div>`;
  const pp = base('price');
  h += `<div class="fgroup"><h4>${esc(t('price'))}</h4>` + [['all', 'anyPrice'], ['a', 'u300'], ['b', 'p1'], ['c', 'p2'], ['d', 'p3']].map(([k, l]) => `<label class="opt"><input type="radio" name="fp${mobile}" data-fprice="${k}" ${F.price === k ? 'checked' : ''}><span>${esc(t(l))}</span><em>${bn(pp.filter(p => p.price >= PRICES[k][0] && p.price <= PRICES[k][1]).length)}</em></label>`).join('') + `</div>`;
  h += `<div class="fgroup"><h4>${esc(t('avail'))}</h4><label class="sw"><span>${esc(t('inOnly'))}</span><input type="checkbox" data-fstock ${F.stock ? 'checked' : ''}></label><label class="sw"><span>${esc(t('dealOnly'))}</span><input type="checkbox" data-fdeal ${F.deal ? 'checked' : ''}></label></div>`;
  return h;
}
function renderFilters() {
  const s = $('#side'), keep = s.scrollTop;
  s.innerHTML = filtersHTML(''); s.scrollTop = keep;
  if ($('#filtOv').classList.contains('open') || !$('#mFilters').innerHTML) { const m = $('#mFilters'), k2 = m.scrollTop; m.innerHTML = filtersHTML('m'); m.scrollTop = k2; }
  const n = activeCount() - (F.q ? 1 : 0); const fc = $('#fCount'); fc.hidden = !n; fc.textContent = bn(n);
}
function renderApplied() {
  const pills = [];
  if (F.q) pills.push(['q', '“' + F.q + '”']);
  if (F.cat !== 'all') pills.push(['cat', catName(F.cat) + (F.sub !== 'all' ? ' › ' + subName(F.sub) : '')]);
  F.brands.forEach(b => pills.push(['b:' + b, b]));
  if (F.price !== 'all') pills.push(['price', t({ a: 'u300', b: 'p1', c: 'p2', d: 'p3' }[F.price])]);
  if (F.stock) pills.push(['stock', t('inOnly')]);
  if (F.deal) pills.push(['deal', t('dealOnly')]);
  $('#applied').innerHTML = pills.map(([k, l]) => `<button class="pill" data-unset="${esc(k)}">${esc(l)}${ic('x')}</button>`).join('') + (pills.length > 1 ? `<button class="pill clear" data-unset="all">${esc(t('clearAll'))}</button>` : '');
}
let lastShown = 0;
function renderGrid(append) {
  const r = results(), n = Math.min(F.shown, r.length);
  $('#resN').innerHTML = `${esc(t('results')(r.length))}`;
  if (!r.length) $('#grid').innerHTML = `<div class="empty">${ic('search')}<p>${esc(t('noRes'))}</p><button class="btn b-line" data-unset="all">${esc(t('clearAll'))}</button></div>`;
  else if (append) { $('#grid').insertAdjacentHTML('beforeend', r.slice(lastShown, n).map(card).join('')); [...$('#grid').children].slice(lastShown).forEach((c, i) => { c.classList.add('enter'); c.style.animationDelay = (i % 8) * 40 + 'ms'; }); }
  else { $('#grid').innerHTML = r.slice(0, n).map(card).join(''); [...$('#grid').children].forEach((c, i) => { if (i < 12) { c.classList.add('enter'); c.style.animationDelay = i * 35 + 'ms'; } }); }
  lastShown = n;
  $('#moreBox').style.display = r.length > n ? '' : 'none';
  $('#moreTxt').textContent = t('showing')(n, r.length);
  $('#moreBar').style.width = (n / Math.max(1, r.length) * 100) + '%';
  $('#showRes').textContent = t('show')(r.length);
  renderApplied();
}
function refresh(scroll) {
  F.shown = PAGE; renderFilters(); renderGrid();
  $$('.cats-nav [data-gocat]').forEach(b => b.style.color = b.dataset.gocat === F.cat ? 'var(--brand)' : '');
  if (scroll) { const top = $('#shop').getBoundingClientRect().top + scrollY - (innerWidth <= 900 ? 66 : 80); scrollTo({ top, behavior: reduce ? 'auto' : 'smooth' }); }
}

/* ---------- search suggestions ---------- */
function suggest(inp) {
  const box = inp.closest('.hsearch').querySelector('.sugg'), q = inp.value.trim();
  if (!q || !P.length) { box.classList.remove('open'); return; }
  const words = q.toLowerCase().split(/\s+/);
  const ps = P.filter(p => matchQ(p, words)).sort((a, b) => (a.stock === 'out') - (b.stock === 'out') || b.pop - a.pop);
  const cs = catsList().filter(c => (CATS[c] || []).some(n => n.toLowerCase().includes(q.toLowerCase())));
  box.innerHTML = (cs.length ? `<div class="sg-h">${esc(t('sgCats'))}</div><div class="sg-cats">${cs.map(c => `<button class="pill" data-gocat="${esc(c)}">${esc(catName(c))}</button>`).join('')}</div>` : '') +
    (ps.length ? `<div class="sg-h">${esc(t('sgProd'))}</div>` + ps.slice(0, 6).map(p => `<button class="sg" data-open="${p.id}"><img src="${esc(p.img)}" alt="" loading="lazy"><span style="min-width:0"><b>${esc(p.name)}</b><small>${esc(p.brand)} · ${esc(p.size)}</small></span><span class="pr">${money(p.price)}</span></button>`).join('') +
      `<button class="sg" data-allq style="justify-content:center;font-weight:700;color:var(--brand)">${esc(t('sgAll')(q))} (${bn(ps.length)})</button>` : `<div class="sg-h">${esc(t('sgNone'))}</div>`);
  box.classList.add('open');
}
function runSearch(q) { closeOv('searchOv'); F.q = q.trim(); F.cat = 'all'; F.sub = 'all'; F.brands.clear(); $$('.sq').forEach(i => { i.value = F.q; i.blur(); }); $$('.sugg').forEach(b => b.classList.remove('open')); refresh(true); }

/* ---------- home sections ---------- */
function renderNav() {
  const cats = catsList();
  $('#catRail').innerHTML = cats.map(c => { const p = topIn(x => x.cat === c, 1)[0] || P.find(x => x.cat === c); return `<button class="ctile" data-gocat="${esc(c)}"><div class="im"><img loading="lazy" src="${esc(p?.img || 'logo.jpg')}" alt=""></div><div><b>${esc(catName(c))}</b><small>${esc(t('results')(P.filter(x => x.cat === c).length))}</small></div></button>`; }).join('');
  $('#fCats').innerHTML = cats.slice(0, 7).map(c => `<button class="fl" data-gocat="${esc(c)}">${esc(catName(c))}</button>`).join('');
}
function renderDeals() { $('#dealStrip').innerHTML = topIn(p => p.price <= 500, 16).map(card).join(''); }
function renderMade() {
  const acc = P.filter(p => /^accessories$/i.test(p.brand) && inStock(p) && p.img).sort((a, b) => b.pop - a.pop);
  const pool = (acc.length >= 9 ? acc : P.filter(p => inStock(p) && p.cat !== 'food')).slice(0, 15);
  const cols = [[], [], []]; pool.forEach((p, i) => cols[i % 3].push(p));
  $('#mason').innerHTML = cols.map(c => `<div class="mcol">${c.map(p => `<div data-open="${p.id}"><img loading="lazy" src="${esc(p.img)}" alt="${esc(p.name)}"></div>`).join('')}</div>`).join('');
  $('#wsAcc').dataset.to = P.filter(p => /^accessories$/i.test(p.brand)).length || 129;
}
function renderBrands() {
  const m = {}; P.forEach(p => { if (/^(accessories|soniaz)/i.test(p.brand)) return; m[p.brand] = (m[p.brand] || 0) + 1; });
  const list = Object.entries(m).sort((a, b) => (!!LOGOS[b[0]] - !!LOGOS[a[0]]) || b[1] - a[1]);

  const item = ([b, n]) => `<button class="blogo" data-gobrand="${esc(b)}" aria-label="${esc(b)}">${LOGOS[b] ? `<img loading="lazy" src="${esc(LOGOS[b])}" alt="${esc(b)}">` : `<span><b>${esc(b)}</b><br><small>${esc(t('results')(n))}</small></span>`}</button>`;
  const r1 = list.map(item).join('');
  $('#mq1').innerHTML = r1 + r1;
}
function renderRecent() {
  const ids = store.get('recent', []), r = ids.map(id => byId.get(id)).filter(Boolean), u = member();
  let list = r, title = lang === 'bn' ? BN.recH : (EN.recH || 'Recently viewed');
  if (u && r.length) {
    const cats = [...new Set(r.map(p => p.cat))], seen = new Set(ids);
    const picks = P.filter(p => cats.includes(p.cat) && !seen.has(p.id) && inStock(p)).sort((a, b) => b.pop - a.pop).slice(0, 12);
    if (picks.length) { list = picks; title = C('recH')(firstName(u)); }
  }
  $('#recent').hidden = list.length < 2;
  const h = $('#recent .h2'); if (h) h.textContent = title;
  $('#recCta').innerHTML = !u && r.length >= 2 ? `<div class="recs-cta"><b>${esc(C('recCta'))}</b><button class="btn b-pri" data-act="signin" style="--bh:42px">${esc(C('join'))}</button></div>` : '';
  $('#recStrip').innerHTML = list.map(card).join('');
}

let helpI = 0;
function renderHelp() {
  const H = t('help');
  $('#htabs').innerHTML = H.map(([i, n], k) => `<button role="tab" class="${k === helpI ? 'on' : ''}" data-htab="${k}">${ic(i)}${esc(n)}</button>`).join('');
  $('#hpanes').innerHTML = H.map(([, , qs], k) => `<div class="hpane ${k === helpI ? 'on' : ''}">${qs.map(([q, a], j) => `<details class="qa" ${j === 0 ? 'open' : ''}><summary>${esc(q)}${ic('plus')}</summary><p>${esc(a)}</p></details>`).join('')}</div>`).join('');
}
const BR = [
  { map: 'https://www.google.com/maps/search/?api=1&query=Soniaz%20Pet%20Mart%20Mirpur&query_place_id=ChIJe3cq233BVTcR141oeTrwkjE', embed: 'https://www.google.com/maps?q=23.7964224,90.3651047&z=16&output=embed', phone: '+8801722328825', phoneT: '+880 1722-328825',
    en: ['Mirpur — main branch', '219 West Monipur, Barek Mollar Mor, 60 Feet Road, Mirpur 2, Dhaka 1216', ['Retail', 'Wholesale'], 'Our main shop and wholesale counter. Order ahead and pick up from here.'],
    bn: ['মিরপুর — মেইন ব্রাঞ্চ', '২১৯ পশ্চিম মনিপুর, বারেক মোল্লার মোড়, ৬০ ফিট রোড, মিরপুর ২, ঢাকা ১২১৬', ['খুচরা', 'পাইকারি'], 'আমাদের মূল দোকান ও হোলসেল কাউন্টার। আগে অর্ডার করে এখান থেকে নিয়ে যেতে পারেন।'] },
  { map: 'https://www.google.com/maps/search/?api=1&query=Soniaz%20Pet%20Mart%20Savar&query_place_id=ChIJt8ESOcvrVTcRo7wQ0ep6L60', embed: 'https://www.google.com/maps?q=23.8384295,90.2541722&z=16&output=embed', phone: '+8801313230907', phoneT: '+880 1313-230907',
    en: ['Savar branch', 'Thana Road, beside Enam Medical, opposite Kacchi Bhai, Bou Bazar, Savar', ['Retail'], 'Our retail shop in Savar for food, litter, toys and accessories.'],
    bn: ['সাভার ব্রাঞ্চ', 'থানা রোড, এনাম মেডিকেল সংলগ্ন, কাচ্চি ভাইয়ের বিপরীতে, বউবাজার, সাভার', ['খুচরা'], 'সাভারে আমাদের খুচরা দোকান — খাবার, লিটার, খেলনা আর এক্সেসরিজ।'] }
];
let brI = 0;
function renderBranch() {
  const b = BR[brI], [n, addr, tags, note] = b[lang];
  $$('.btabs button').forEach((x, i) => x.classList.toggle('on', i === brI));
  $('#brInfo').innerHTML = `<div style="display:grid;gap:14px;margin-top:16px"><div><h3 style="margin:0;font-size:22px;letter-spacing:-.02em">${esc(n)}</h3><div class="btag">${tags.map(x => `<em>${esc(x)}</em>`).join('')}</div></div>
    <p style="margin:0;color:var(--mute)">${esc(note)}</p>
    <div class="irow">${ic('pin')}<div><b>${lang === 'bn' ? 'ঠিকানা' : 'Address'}</b><span>${esc(addr)}</span></div></div>
    <div class="irow">${ic('phone')}<div><b>${lang === 'bn' ? 'ফোন ও WhatsApp' : 'Phone & WhatsApp'}</b><span>${esc(b.phoneT)}</span></div></div>
    <div class="btns"><a class="btn b-pri" href="${esc(b.map)}" target="_blank" rel="noopener">${ic('pin')}${lang === 'bn' ? 'গুগল ম্যাপে দেখুন' : 'Open in Google Maps'}</a><a class="btn b-line" href="tel:${esc(b.phone)}">${ic('phone')}${lang === 'bn' ? 'কল করুন' : 'Call'}</a></div></div>`;
  const f = $('#mapF'); f.dataset.src = b.embed; if (f.dataset.loaded) f.src = b.embed;
}
function renderMenu() {
  const dark = document.documentElement.dataset.theme === 'dark';
  $('#menuBody').innerHTML = `<div class="msec">${esc(t('menuCats'))}</div>` + catsList().map(c => { const p = topIn(x => x.cat === c, 1)[0]; return `<button data-gocat="${esc(c)}">${p ? `<img src="${esc(p.img)}" alt="" loading="lazy">` : ic('grid')}${esc(catName(c))}<em>${bn(P.filter(x => x.cat === c).length)}</em></button>`; }).join('') +
    `<div class="msec">${esc(t('menuMore'))}</div><button data-act="track">${ic('box')}${esc(t('ordH'))}</button><button data-act="acct">${ic('user')}${esc(t('acctH'))}</button><a href="#wholesale" data-close>${ic('brief')}${esc(BN.wsH && lang === 'bn' ? BN.wsH : EN.wsH || 'Wholesale')}</a><a href="#branches" data-close>${ic('store')}${esc(lang === 'bn' ? BN.stH : EN.stH || 'Our shops')}</a><a href="#help" data-close>${ic('shield')}${esc(lang === 'bn' ? BN.hpE : EN.hpE || 'Help')}</a><button data-act="theme">${ic('moon')}${esc(dark ? t('light') : t('dark'))}</button><a href="tel:+8801313230907">${ic('phone')}${esc(L('সাভার', 'Savar'))} · 01313-230907</a><a href="tel:+8801722328825">${ic('phone')}${esc(L('মিরপুর', 'Mirpur'))} · 01722-328825</a>`;
}
function renderSortSheet() {
  const opts = [['pop', 'sPop'], ['lo', 'sLo'], ['hi', 'sHi'], ['off', 'sOff'], ['az', 'sAz']];
  $('#mSort').innerHTML = opts.map(([v, k]) => `<label class="opt" style="min-height:52px"><input type="radio" name="msort" data-sort="${v}" ${F.sort === v ? 'checked' : ''}><span style="font-size:16px">${esc(lang === 'bn' ? BN[k] : EN[k])}</span></label>`).join('');
}

/* ---------- product detail ---------- */
let pq = 1;
function openProduct(id) {
  const p = byId.get(+id); if (!p) return;
  seoProduct(p);
  pq = 1; const o = offPct(p), out = p.stock === 'out';
  const rel = P.filter(x => x.id !== p.id && x.cat === p.cat && inStock(x)).sort((a, b) => (b.sub === p.sub) - (a.sub === p.sub) || b.pop - a.pop).slice(0, 10);
  const buyBtns = out ? `<button class="btn b-pri" data-notify="${p.id}">${ic('bell')}${esc(t('notify'))}</button>`
    : `<div class="qty"><button data-pq="-1" aria-label="Less">−</button><span class="pqv">${bn(1)}</span><button data-pq="1" aria-label="More">+</button></div><button class="btn b-pri" data-addq="${p.id}">${ic('bag')}${esc(t('add'))}</button><button class="btn b-dark" data-now="${p.id}">${ic('check')}${esc(L('এখনই অর্ডার', 'Order now'))}</button>`;
  const waBtns = out ? '' : waPair(p);
  $('#prodBody').innerHTML = `<div class="pd"><div class="gal" data-full="${p.id}" title="${esc(L('বড় করে দেখুন', 'View full page'))}"><div class="tags">${o ? `<span class="tg">${esc(t('off')(o))}</span>` : ''}</div><img src="${esc(p.img)}" alt="${esc(p.name)}" onerror="this.onerror=null;this.src='logo.jpg'"><span class="zoomhint">${ic('search')}${esc(L('বড় করে দেখুন', 'Full view'))}</span></div>
    <div class="inf"><span class="br">${esc(p.brand)}</span><h2 data-full="${p.id}" class="clk">${esc(p.name)}</h2>
      <div class="chips"><span>${esc(t('size'))}: ${esc(p.size)}</span><span>${esc(catName(p.cat))}</span><span>${esc(subName(p.sub))}</span></div>
      <div class="pr"><b>${money(p.price)}</b>${o ? `<s>${money(p.old)}</s><span class="sv">${esc(t('save')(money(p.old - p.price)))}</span>` : ''}</div>
      <div class="st ${p.stock}">${esc(p.stock === 'out' ? t('outS') : p.stock === 'low' ? t('lowS') : t('inS'))}</div>
      <div class="buy">${buyBtns}<button class="ib ${wish.has(p.id) ? 'on' : ''} wbtn" style="position:static;box-shadow:none;border:1.5px solid var(--line);border-radius:12px;width:48px;height:48px" data-wish="${p.id}" aria-label="Save">${ic('heart')}</button></div>${waBtns}
      <div class="pmini"><div>${ic('cash')}${esc(t('m1'))}</div><div>${ic('truck')}${esc(t('m2'))}</div></div>
      ${p.desc ? `<div class="desc clamp">${esc(p.desc.replace(/\n\s*\n\s*/g, '\n').trim())}</div>` : ''}
      <button class="btn b-line fullbtn" data-full="${p.id}">${esc(L('সম্পূর্ণ বিবরণ ও বড় ছবি দেখুন', 'See full details & big photo'))} →</button>
      <button class="link" data-share="${p.id}" style="border:0;background:none;padding:0;width:max-content">${esc(t('share'))}</button>
    </div></div>
    ${rel.length ? `<div class="rel"><h4>${esc(t('related'))}</h4><div class="strip">${rel.map(card).join('')}</div></div>` : ''}`;
  $('#stickyBuy').innerHTML = buyBtns;
  openOv('prodOv'); $('#prodBody').scrollTop = 0;
  try { history.replaceState(null, '', '#p-' + p.id); } catch (e) {}
  const rc = store.get('recent', []).filter(x => x !== p.id); rc.unshift(p.id); store.set('recent', rc.slice(0, 12));
}

const L = (b, e) => lang === 'bn' ? b : e;
function waPair(p, q) {
  const msg = br => `${L('আসসালামু আলাইকুম! অর্ডার করতে চাই', 'Hi Soniaz! I want to order')} (${L(BRW[br].bn, BRW[br].en)}):\n${p.name}${p.size ? ' (' + p.size + ')' : ''} x${q || 1} — ৳${p.price * (q || 1)}\n${location.origin}/#item-${p.id}`;
  return `<div class="wapair"><small>${esc(L('WhatsApp-এ সরাসরি অর্ডার:', 'Order directly on WhatsApp:'))}</small><div><a class="btn b-wa" data-wabr="savar" data-wap="${p.id}" href="${esc(waTo('savar', msg('savar')))}" target="_blank" rel="noopener">${ic('wa')}<span><b>${esc(L('সাভার শাখা', 'Savar'))}</b><em>01313-230907</em></span></a><a class="btn b-wa" data-wabr="mirpur" data-wap="${p.id}" href="${esc(waTo('mirpur', msg('mirpur')))}" target="_blank" rel="noopener">${ic('wa')}<span><b>${esc(L('মিরপুর শাখা', 'Mirpur'))}</b><em>01722-328825</em></span></a></div></div>`;
}
/* ---------- full product page (#item-ID) ---------- */
function openFull(id) {
  const p = byId.get(+id); if (!p) return;
  let ov = $('#fullOv'); if (!ov) { ov = document.createElement('div'); ov.className = 'ov fullov'; ov.id = 'fullOv'; ov.innerHTML = '<div class="fullpg" role="dialog" aria-label="Product page"><div class="fullbar"><button class="ib" data-close aria-label="Back">' + ic('x') + '</button><b id="fullT"></b><button class="ib" data-act="cart" aria-label="Cart">' + ic('bag') + '</button></div><div class="fullbody" id="fullBody"></div></div>'; document.body.appendChild(ov); }
  seoProduct(p); pq = 1;
  const o = offPct(p), out = p.stock === 'out', c = catName(p.cat);
  const rel = P.filter(x => x.id !== p.id && x.cat === p.cat && inStock(x)).sort((a, b) => (b.brand === p.brand) - (a.brand === p.brand) || b.pop - a.pop).slice(0, 12);
  const desc = String(p.desc || '').replace(/\n\s*\n\s*/g, '\n').trim();
  $('#fullT').textContent = p.name;
  $('#fullBody').innerHTML = `<div class="fwrap"><div class="fimg"><img src="${esc(p.img)}" alt="${esc(p.name)}" onerror="this.onerror=null;this.src='logo.jpg'" data-zoom>${o ? `<span class="tg">${esc(t('off')(o))}</span>` : ''}</div>
  <div class="finf"><span class="br">${esc(p.brand)}</span><h1>${esc(p.name)}</h1>
    <div class="chips"><span>${esc(t('size'))}: ${esc(p.size || '-')}</span><span>${esc(c)}</span></div>
    <div class="pr"><b>${money(p.price)}</b>${o ? `<s>${money(p.old)}</s><span class="sv">${esc(t('save')(money(p.old - p.price)))}</span>` : ''}</div>
    <div class="st ${p.stock}">${esc(p.stock === 'out' ? t('outS') : p.stock === 'low' ? t('lowS') : t('inS'))}</div>
    ${out ? `<button class="btn b-pri" data-notify="${p.id}">${ic('bell')}${esc(t('notify'))}</button>` : `<div class="buy"><div class="qty"><button data-pq="-1" aria-label="Less">−</button><span class="pqv">${bn(1)}</span><button data-pq="1" aria-label="More">+</button></div><button class="btn b-pri" data-addq="${p.id}">${ic('bag')}${esc(t('add'))}</button><button class="btn b-dark" data-now="${p.id}">${ic('check')}${esc(L('এখনই অর্ডার', 'Order now'))}</button></div>${waPair(p)}`}
    <div class="pmini"><div>${ic('cash')}${esc(t('m1'))}</div><div>${ic('truck')}${esc(L('Steadfast কুরিয়ারে সারা দেশে ডেলিভারি', 'Nationwide delivery by Steadfast'))}</div></div>
  </div></div>
  <div class="fsec"><h2>${esc(L('পণ্যের বিবরণ', 'Description'))}</h2>${desc ? `<div class="desc">${esc(desc)}</div>` : `<p class="mute">${esc(L('বিস্তারিত জানতে WhatsApp বা Messenger-এ জিজ্ঞেস করুন।', 'Ask us on WhatsApp or Messenger for details.'))}</p>`}
    <table class="spec"><tr><th>${esc(L('ব্র্যান্ড', 'Brand'))}</th><td>${esc(p.brand)}</td></tr><tr><th>${esc(L('সাইজ / ওজন', 'Size / weight'))}</th><td>${esc(p.size || '-')}</td></tr><tr><th>${esc(L('ক্যাটাগরি', 'Category'))}</th><td>${esc(c)}</td></tr><tr><th>${esc(L('দাম', 'Price'))}</th><td>${money(p.price)}</td></tr><tr><th>${esc(L('পেমেন্ট', 'Payment'))}</th><td>${esc(L('ক্যাশ অন ডেলিভারি', 'Cash on delivery'))}</td></tr></table></div>
  ${rel.length ? `<div class="fsec"><h2>${esc(t('related'))}</h2><div class="grid fgrid">${rel.map(card).join('')}</div></div>` : ''}`;
  closeOv('prodOv'); openOv('fullOv'); $('#fullBody').scrollTop = 0;
  try { history.replaceState(null, '', '#item-' + p.id); } catch (e) {}
}
/* ---------- delivery charges (Steadfast table, delivery.json) ---------- */
let DLV = null;
async function loadDeliv() {
  if (DLV) return DLV;
  const c = store.get('dlv', null); if (c && c.d && Date.now() - c.t < 6 * 3600e3) { DLV = c.d; return DLV; }
  try { const r = await fetch('delivery.json?t=' + Math.floor(Date.now() / 3600e3)); if (r.ok) { DLV = await r.json(); store.set('dlv', { t: Date.now(), d: DLV }); } } catch (e) {}
  if (!DLV && c && c.d) DLV = c.d; return DLV;
}
const laneOf = id => +id === 1 ? 'dhaka' : +id === 18 ? 'sub' : 'other';
function itemKg(p) { const m = String(p.size || '').replace(/,/g, '.').match(/(\d+(?:\.\d+)?)\s*(kg|kilo|g|gm|gram|grams|ml|l|ltr|liter|litre)\b/i); if (!m) return 0.25; const n = +m[1], u = m[2].toLowerCase(); return u.startsWith('k') ? n : (u === 'l' || u.startsWith('lt') || u.startsWith('li')) ? n * 0.7 : n / 1000; }
const cartKg = () => Math.round((cartItems().reduce((a, x) => a + itemKg(x.p) * x.q, 0) + 0.1) * 10) / 10;
function courierFee(distId, kg) {
  const d = DLV && DLV.districts.find(x => x.id === +distId); if (!d) return null;
  const ov = SET().courier && SET().courier[laneOf(d.id)], f = Array.isArray(ov) && ov.length === 3 && ov.every(x => +x >= 0) ? ov.map(Number) : d.f;
  return kg <= 0.5 ? f[0] : kg <= 1 ? f[1] : f[1] + Math.ceil(kg - 1) * f[2];
}
const distName = d => lang === 'bn' ? d.bn : d.en;
/* ---------- cart ---------- */
const cartItems = () => Object.entries(cart).map(([id, q]) => ({ p: byId.get(+id), q })).filter(x => x.p);
const subtotal = () => cartItems().reduce((a, x) => a + x.p.price * x.q, 0);
const FREE = () => +SET().freeDelivery || +(window.MN_SHOP_DATA && window.MN_SHOP_DATA.freeDelivery) || 1000;
const FEE = z => { if (+SET()[z] > 0) return +SET()[z]; const d = window.MN_SHOP_DATA && window.MN_SHOP_DATA.delivery; return (d && d[z] && +d[z].fee) || (z === 'inside' ? 70 : 130); };
function fly(img) {
  if (!img || reduce) return;
  const tgt = innerWidth <= 900 ? $('.bnav [data-act=cart]') : $('.cart-pill'); if (!tgt) return;
  const a = img.getBoundingClientRect(), b = tgt.getBoundingClientRect();
  const f = document.createElement('img'); f.className = 'fly'; f.src = img.src; f.alt = '';
  f.style.left = (a.left + a.width / 2 - 32) + 'px'; f.style.top = (a.top + a.height / 2 - 32) + 'px'; document.body.appendChild(f);
  requestAnimationFrame(() => { f.style.transform = `translate(${b.left + b.width / 2 - a.left - a.width / 2}px,${b.top + b.height / 2 - a.top - a.height / 2}px) scale(.25)`; f.style.opacity = '.3'; });
  setTimeout(() => { f.remove(); bump('.cartN'); }, 760);
}
function addToCart(id, q, img) {
  const p = byId.get(+id); if (!p || p.stock === 'out') return;
  cart[id] = Math.min(50, (cart[id] || 0) + q); saveCart(); fly(img); toast(t('added') + ' · ' + p.name);
}
function renderCart() {
  const items = cartItems();
  if (!items.length) { $('#cartList').innerHTML = `<div class="empty">${ic('bag')}<p>${esc(t('emptyCart'))}</p><button class="btn b-pri" data-goshop>${esc(t('goShop'))}</button></div>`; $('#cartFoot').style.display = 'none'; return; }
  $('#cartFoot').style.display = '';
  $('#cartList').innerHTML = items.map(({ p, q }) => `<div class="ci"><img src="${esc(p.img)}" alt=""><div><b>${esc(p.name)}</b><small>${esc(p.size)} · ${money(p.price)}</small><br><div class="qty"><button data-cq="${p.id}" data-d="-1" aria-label="Less">−</button><span>${bn(q)}</span><button data-cq="${p.id}" data-d="1" aria-label="More">+</button></div></div><div class="r"><b>${money(p.price * q)}</b><button class="rm" data-rm="${p.id}">${lang === 'bn' ? 'সরান' : 'Remove'}</button></div></div>`).join('');
  const s = subtotal(), fr = FREE();
  $('#cartSub').textContent = money(s); $('#freeBar').style.width = Math.min(100, s / fr * 100) + '%';
  $('#freeTxt').innerHTML = ic('truck') + esc(s >= fr ? t('freeYes') : t('freeLeft')(money(fr - s)));
}
function renderWish() {
  const items = [...wish].map(id => byId.get(id)).filter(Boolean);
  $('#wishList').innerHTML = items.length ? `<div class="grid" style="grid-template-columns:repeat(2,minmax(0,1fr));gap:10px">${items.map(card).join('')}</div>` : `<div class="empty">${ic('heart')}<p>${esc(t('emptyWish'))}</p><button class="btn b-pri" data-goshop>${esc(t('goShop'))}</button></div>`;
}
function toggleWish(id) {
  id = +id; if (wish.has(id)) { wish.delete(id); toast(t('unsaved')); } else { wish.add(id); toast(t('saved')); }
  saveWish(); bump('.wishN');
  $$(`[data-wish="${id}"]`).forEach(b => b.classList.toggle('on', wish.has(id)));
  if ($('#wishOv').classList.contains('open')) renderWish();
}

/* ---------- checkout ---------- */
const phoneOk = v => /^(\+?88)?01[3-9]\d{8}$/.test(v.replace(/[\s-]/g, ''));
const waLink = txt => `https://wa.me/${WA}?text=${encodeURIComponent(txt)}`;
async function openCheckout() {
  if (!cartItems().length) return;
  const u = store.get('user', {}) || {};
  closeOv('cartOv'); openOv('coOv');
  $('#coBody').innerHTML = `<div class="coload"><i></i><i></i><i></i></div>`;
  await loadDeliv();
  const D = DLV ? DLV.districts : [];
  $('#coBody').innerHTML = `<h3 style="margin:0 0 4px;font-size:22px">${esc(t('coT'))}</h3><div class="steps"><i class="on"></i><i class="on"></i><i></i></div><p style="color:var(--mute);margin:0 0 16px;font-size:14px">${esc(L('ক্যাশ অন ডেলিভারি — পণ্য হাতে পেয়ে টাকা দেবেন। অর্ডারের পর আমরা ফোন করে কনফার্ম করব।', 'Cash on delivery — pay when it arrives. We call you to confirm.'))}</p>
  <form id="coForm" style="display:grid;gap:12px" novalidate autocomplete="on">
    <input type="text" id="chp" tabindex="-1" autocomplete="off" style="position:absolute;left:-5000px" aria-hidden="true">
    <div class="fld"><label for="cn">${esc(t('fullName'))}</label><input id="cn" required maxlength="60" autocomplete="name" value="${esc(u.name || '')}"></div>
    <div class="fld"><label for="cp">${esc(t('phone'))}</label><input id="cp" type="tel" inputmode="tel" required placeholder="01XXXXXXXXX" autocomplete="tel" value="${esc(u.phone || '')}"><span class="hint">${esc(t('phoneW'))}</span></div>
    <div class="row2"><div class="fld"><label for="cdist">${esc(L('জেলা', 'District'))}</label><select id="cdist" required><option value="">${esc(L('জেলা বেছে নিন', 'Choose district'))}</option>${D.map(d => `<option value="${d.id}" ${+u.dist === d.id ? 'selected' : ''}>${esc(distName(d))}</option>`).join('')}</select></div>
    <div class="fld"><label for="cthana">${esc(L('থানা / উপজেলা', 'Thana / upazila'))}</label><select id="cthana"><option value="">${esc(L('আগে জেলা বেছে নিন', 'Choose district first'))}</option></select></div></div>
    <div class="fld"><label for="ca">${esc(L('পুরো ঠিকানা (বাসা, রোড, এলাকা)', 'Full address (house, road, area)'))}</label><textarea id="ca" required maxlength="300" autocomplete="street-address">${esc(u.address || '')}</textarea></div>
    <div class="fld"><label>${esc(L('কোন শাখা থেকে নেবেন?', 'Which branch should handle it?'))}</label><div class="radio brsel">${['savar', 'mirpur'].map(b => `<label><input type="radio" name="cbr" value="${b}" ${(u.branch || 'savar') === b ? 'checked' : ''}>${esc(L(BRW[b].bn, BRW[b].en))}<small>${esc(BRW[b].tel.replace(/(\d{5})(\d+)/, '$1-$2'))}</small></label>`).join('')}</div></div>
    <div class="fld"><label for="cnote">${esc(t('note'))}</label><input id="cnote" maxlength="150"></div>
    <div class="sumbox"><div class="line"><span>${esc(L('পণ্যের দাম', 'Subtotal'))}</span><span id="coS"></span></div><div class="line"><span>${esc(L('ডেলিভারি চার্জ', 'Delivery'))} <small id="coKg"></small></span><span id="coD"></span></div><div class="line big"><span>${esc(t('total'))}</span><span id="coT"></span></div><small class="mute" id="coLane"></small></div>
    <button class="btn b-pri" type="submit" id="coGo" style="--bh:54px">${ic('check')}${esc(L('অর্ডার কনফার্ম করুন', 'Confirm order'))}</button>
    <div class="orwa"><span>${esc(L('অথবা WhatsApp-এ অর্ডার পাঠান', 'or send the order on WhatsApp'))}</span><div><button type="button" class="btn b-wa" data-cowa="savar">${ic('wa')}${esc(L('সাভার শাখা', 'Savar'))}</button><button type="button" class="btn b-wa" data-cowa="mirpur">${ic('wa')}${esc(L('মিরপুর শাখা', 'Mirpur'))}</button></div></div>
  </form>`;
  const fillThana = () => { const id = +$('#cdist').value, T = DLV ? DLV.thanas.filter(x => x[2] === id) : []; $('#cthana').innerHTML = `<option value="">${esc(id ? L('থানা বেছে নিন', 'Choose thana') : L('আগে জেলা বেছে নিন', 'Choose district first'))}</option>` + T.map(x => `<option value="${x[0]}" ${+u.thana === x[0] ? 'selected' : ''}>${esc(x[1])}</option>`).join(''); };
  fillThana(); calcCo();
  $('#cdist').addEventListener('change', () => { fillThana(); calcCo(); });
  $('#coForm').addEventListener('submit', placeOrder);
  $$('[data-cowa]').forEach(b => b.addEventListener('click', () => waOrder(b.dataset.cowa)));
}
function calcCo() {
  const s = subtotal(), kg = cartKg(), dist = $('#cdist') ? +$('#cdist').value : 0, free = s >= FREE();
  let fee = dist ? courierFee(dist, kg) : null; if (fee == null) fee = dist ? FEE('outside') : 0; if (free) fee = 0;
  $('#coS').textContent = money(s); $('#coKg').textContent = `(~${bn(kg)} kg)`;
  $('#coD').textContent = !dist ? L('জেলা বেছে নিন', 'choose district') : fee ? money(fee) : t('free');
  $('#coT').textContent = money(s + fee);
  const d = DLV && DLV.districts.find(x => x.id === dist);
  $('#coLane').textContent = free ? L(`৳${bn(FREE())}-এর বেশি অর্ডারে ডেলিভারি ফ্রি 🎉`, `Free delivery over ৳${FREE()} 🎉`) : d ? L(`Steadfast কুরিয়ার · ${d.bn} · ২–৪ দিন`, `Steadfast Courier · ${d.en} · 2–4 days`) : '';
  return { s, fee, kg, dist };
}
function coVals() {
  const name = $('#cn').value.trim(), phone = $('#cp').value.replace(/[\s-]/g, ''), addr = $('#ca').value.trim(), dist = +$('#cdist').value, thana = +$('#cthana').value || 0, branch = ($('input[name=cbr]:checked') || {}).value || 'savar';
  if (!name) { toast(L('নাম লিখুন', 'Enter your name')); $('#cn').focus(); return null; }
  if (!phoneOk(phone)) { toast(t('phoneErr')); $('#cp').focus(); return null; }
  if (!dist) { toast(L('জেলা বেছে নিন', 'Choose your district')); $('#cdist').focus(); return null; }
  if (addr.length < 5) { toast(L('পুরো ঠিকানা লিখুন', 'Enter your full address')); $('#ca').focus(); return null; }
  store.set('user', { ...(store.get('user', {}) || {}), name, phone, address: addr, dist, thana, branch });
  const d = DLV && DLV.districts.find(x => x.id === dist), th = DLV && DLV.thanas.find(x => x[0] === thana);
  return { name, phone, addr, dist, thana, branch, distT: d ? d.en : '', thanaT: th ? th[1] : '', note: $('#cnote').value.trim() };
}
function orderMsg(v, id) {
  const { s, fee, kg } = calcCo(), items = cartItems(), mb = member();
  return `🐾 ${L('নতুন অর্ডার', 'New order')} — Soniaz Pet Mart (${L(BRW[v.branch].bn, BRW[v.branch].en)})${id ? '\nOrder ID: ' + id : ''}${mb ? `\n⭐ Soniaz Club${mb.email ? ' (' + mb.email + ')' : ''}` : ''}\n\n${items.map(({ p, q }, i) => `${i + 1}. ${p.name} (${p.size}) x${q} = ৳${p.price * q}`).join('\n')}\n\n${L('পণ্য', 'Subtotal')}: ৳${s}\n${L('ডেলিভারি', 'Delivery')} (${v.thanaT ? v.thanaT + ', ' : ''}${v.distT}, ~${kg}kg): ${fee ? '৳' + fee : 'Free'}\n${L('মোট', 'Total')}: ৳${s + fee}\n${L('পেমেন্ট: ক্যাশ অন ডেলিভারি', 'Payment: Cash on delivery')}\n\n${L('নাম', 'Name')}: ${v.name}\n${L('ফোন', 'Phone')}: ${v.phone}\n${L('ঠিকানা', 'Address')}: ${v.addr}${v.thanaT ? ', ' + v.thanaT : ''}, ${v.distT}${v.note ? '\n' + L('নোট', 'Note') + ': ' + v.note : ''}`;
}
function saveLocalOrder(id, total, via) { const items = cartItems(); const orders = store.get('orders', []); orders.unshift({ id, at: Date.now(), total, n: items.reduce((a, x) => a + x.q, 0), via, names: items.slice(0, 3).map(x => x.p.name) }); store.set('orders', orders.slice(0, 30)); }
function orderDone(id, total, via, link) {
  cart = {}; saveCart();
  $('#coBody').innerHTML = `<div class="okbox"><div class="tick"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></div><h3 style="margin:0 0 6px;font-size:24px">${esc(via === 'web' ? L('অর্ডার নেওয়া হয়েছে! 🎉', 'Order placed! 🎉') : t('okH'))}</h3><p style="color:var(--mute);margin:0 0 14px">${esc(via === 'web' ? L('আমরা শীঘ্রই ফোন করে অর্ডার কনফার্ম করব। “আমার অর্ডার” থেকে অবস্থা দেখতে পারবেন।', 'We will call you shortly to confirm. Track it in “My orders”.') : t('okP'))}</p>${id ? `<small style="color:var(--mute)">${esc(t('oid'))}</small><div class="oid">${esc(id)}</div>` : ''}${total ? `<p style="margin:10px 0 0"><b>${esc(L('মোট', 'Total'))}: ${money(total)}</b> · ${esc(L('ক্যাশ অন ডেলিভারি', 'cash on delivery'))}</p>` : ''}
  <div style="display:grid;gap:10px;margin-top:20px">${link ? `<a class="btn b-wa" href="${esc(link)}" target="_blank" rel="noopener">${ic('wa')}${esc(t('openWa'))}</a>` : `<button class="btn b-line" data-act="track">${ic('box')}${esc(t('ordH'))}</button>`}<button class="btn b-line" data-goshop>${esc(t('keep'))}</button></div></div>`;
}
async function placeOrder(e) {
  e.preventDefault(); const v = coVals(); if (!v) return;
  const go = $('#coGo'); if (go.disabled) return; go.disabled = true; go.classList.add('busy'); go.innerHTML = `<span class="spin"></span>${esc(L('অর্ডার পাঠানো হচ্ছে…', 'Placing order…'))}`;
  const { s, fee } = calcCo();
  try {
    const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), 15000);
    const r = await fetch(API + '/pub/order', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ items: cartItems().map(x => ({ id: x.p.id, qty: x.q })), name: v.name, phone: v.phone, address: v.addr, district: v.dist, thana: v.thana, branch: v.branch, note: v.note, hp: $('#chp').value }), signal: ctl.signal });
    clearTimeout(tm); const j = await r.json().catch(() => ({}));
    if (!j.ok) throw new Error(j.error || 'error');
    saveLocalOrder(j.id, j.total || s + fee, 'web'); orderDone(j.id, j.total || s + fee, 'web');
  } catch (err) {
    go.disabled = false; go.classList.remove('busy'); go.innerHTML = `${ic('check')}${esc(L('আবার চেষ্টা করুন', 'Try again'))}`;
    toast(String(err.message && err.message !== 'error' && !/abort|fetch/i.test(err.message) ? err.message : L('ইন্টারনেট সমস্যা — আবার চেষ্টা করুন অথবা WhatsApp-এ অর্ডার দিন।', 'Network problem — try again or order on WhatsApp.')));
  }
}
function waOrder(br) {
  const v = coVals(); if (!v) return; v.branch = br;
  const id = 'SZ' + Date.now().toString(36).toUpperCase().slice(-6), { s, fee } = calcCo(), link = waTo(br, orderMsg(v, id));
  saveLocalOrder(id, s + fee, 'wa'); window.open(link, '_blank', 'noopener'); orderDone(id, s + fee, 'wa', link);
}

/* ---------- account / orders ---------- */
/* ---------- Soniaz Club: Google sign-in ---------- */
const GSVG = '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>';
const PERSON = '<svg class="pp" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8.2" r="3.6" fill="rgba(255,255,255,.14)" stroke="currentColor" stroke-width="1.6"/><path d="M4.8 19.6c.9-3.3 3.8-5.3 7.2-5.3s6.3 2 7.2 5.3" fill="rgba(255,255,255,.1)" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
const CLUB = {
  en: { k: 'SONIAZ CLUB · FREE', h: 'Sign in, shop smarter', p: 'Join free with your Google account and get these member perks.', perks: [['bag', 'One-tap checkout', 'Your name and delivery details fill in by themselves.'], ['heart', 'Saves and orders in one place', 'Your wishlist and order history, always ready.'], ['sparkle', 'Picks made for your pet', 'Product suggestions based on what you browse.'], ['shield', 'Member badge on every order', 'Your WhatsApp orders are marked Soniaz Club so our team recognises you.']],
    g: 'Continue with Google', gSoon: 'Google sign-in is being switched on. Use your phone number for now.', or: 'or', phoneJoin: 'Join with phone number', fine: 'We only use your name, email and photo. Your details stay on this device.', welcome: n => `Welcome to Soniaz Club, ${n}!`, out: 'Sign out', saved: 'Delivery details', orders: 'My orders', wish: 'Saved items', member: 'Soniaz Club member', name: 'Full name', phone: 'Phone number', addr: 'Full address', save: 'Save details', ok: 'Details saved', signedOut: 'Signed out', recH: n => `Picked for you, ${n}`, recCta: 'Sign in to get picks made for your pet', join: 'Sign in' },
  bn: { k: 'সোনিয়াজ ক্লাব · ফ্রি', h: 'সাইন ইন করুন, সহজে কিনুন', p: 'গুগল অ্যাকাউন্ট দিয়ে ফ্রিতে যোগ দিন, পাবেন এই সুবিধাগুলো।', perks: [['bag', 'এক চাপে চেকআউট', 'নাম আর ডেলিভারির তথ্য নিজে থেকেই পূরণ হবে।'], ['heart', 'সেভ আর অর্ডার এক জায়গায়', 'আপনার উইশলিস্ট আর অর্ডারের তালিকা সবসময় হাতের কাছে।'], ['sparkle', 'আপনার পোষার জন্য বাছাই', 'যা দেখছেন তার ভিত্তিতে প্রোডাক্ট সাজেশন।'], ['shield', 'প্রতিটি অর্ডারে মেম্বার ব্যাজ', 'আপনার WhatsApp অর্ডারে সোনিয়াজ ক্লাব লেখা থাকবে, আমাদের টিম আপনাকে চিনে নেবে।']],
    g: 'গুগল দিয়ে চালিয়ে যান', gSoon: 'গুগল সাইন-ইন চালু হচ্ছে। আপাতত ফোন নম্বর দিয়ে যোগ দিন।', or: 'অথবা', phoneJoin: 'ফোন নম্বর দিয়ে যোগ দিন', fine: 'আমরা শুধু আপনার নাম, ইমেইল আর ছবি ব্যবহার করি। তথ্য এই ডিভাইসেই থাকে।', welcome: n => `সোনিয়াজ ক্লাবে স্বাগতম, ${n}!`, out: 'সাইন আউট', saved: 'ডেলিভারির তথ্য', orders: 'আমার অর্ডার', wish: 'সেভ করা পণ্য', member: 'সোনিয়াজ ক্লাব মেম্বার', name: 'পুরো নাম', phone: 'ফোন নম্বর', addr: 'পুরো ঠিকানা', save: 'তথ্য সেভ করুন', ok: 'তথ্য সেভ হয়েছে', signedOut: 'সাইন আউট হয়েছে', recH: n => `${n}, আপনার জন্য বাছাই`, recCta: 'সাইন ইন করে আপনার পোষার জন্য বাছাই পান', join: 'সাইন ইন' }
};
const C = k => CLUB[lang][k];
const member = () => { const u = store.get('user', null); return u && u.club ? u : null; };
const firstName = u => String(u.name || '').trim().split(/\s+/)[0] || '';
function renderSignBtn() {
  const u = member(), b = $('#signBtn'); if (!b) return;
  b.classList.toggle('in', !!u);
  $('#signAv').innerHTML = u ? (u.picture ? `<img src="${esc(u.picture)}" alt="" referrerpolicy="no-referrer">` : `<b class="ini2">${esc((u.name || '?')[0].toUpperCase())}</b>`) : PERSON;
  $('#signTxt').textContent = u ? firstName(u) : C('join');
  b.setAttribute('aria-label', u ? C('member') : C('join'));
}
function decodeJwt(t) { try { const p = t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'); return JSON.parse(decodeURIComponent(atob(p).split('').map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2)).join(''))); } catch (e) { return null; } }
function onGoogle(resp) {
  const p = decodeJwt(resp && resp.credential); if (!p || !p.email) return;
  const u = { ...(store.get('user', {}) || {}), club: true, via: 'google', name: p.name || p.given_name || '', email: p.email, picture: p.picture || '', since: Date.now() };
  store.set('user', u); renderSignBtn(); renderRecent(); toast(C('welcome')(firstName(u))); renderSign();
}
let gReady = false, gLoading = null;
function loadGsi() {
  if (window.google && google.accounts && google.accounts.id) return Promise.resolve();
  if (!GOOGLE_CLIENT_ID) return Promise.reject();
  return gLoading || (gLoading = new Promise((res, rej) => { const sc = document.createElement('script'); sc.src = 'https://accounts.google.com/gsi/client'; sc.async = true; sc.onload = res; sc.onerror = rej; document.head.appendChild(sc); }));
}
function initGoogle() {
  if (gReady || !GOOGLE_CLIENT_ID || !(window.google && google.accounts && google.accounts.id)) return gReady;
  google.accounts.id.initialize({ client_id: GOOGLE_CLIENT_ID, callback: onGoogle, auto_select: false, cancel_on_tap_outside: true, context: 'signin', ux_mode: 'popup' });
  gReady = true;
  if (!member()) setTimeout(() => { if (!member()) try { google.accounts.id.prompt(); } catch (e) {} }, 8000);
  return true;
}
function renderSign() {
  const u = member(), box = $('#signBody');
  if (u) {
    box.innerHTML = `<div class="club"><div class="me">${u.picture ? `<img src="${esc(u.picture)}" alt="" referrerpolicy="no-referrer">` : `<span class="ini">${esc((u.name || '?')[0].toUpperCase())}</span>`}<div style="min-width:0"><b>${esc(u.name || '')}</b><small>${esc(u.email || u.phone || '')}</small><span class="badge-club">${ic('star')}${esc(C('member'))}</span></div></div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:16px"><button class="btn b-line" data-act="track">${ic('box')}${esc(C('orders'))}</button><button class="btn b-line" data-act="wish">${ic('heart')}${esc(C('wish'))}</button></div>
    <form id="acctForm" style="display:grid;gap:12px"><h4 style="margin:0">${esc(C('saved'))}</h4>
      <div class="fld"><label for="an">${esc(C('name'))}</label><input id="an" required maxlength="60" value="${esc(u.name || '')}" autocomplete="name"></div>
      <div class="fld"><label for="ap">${esc(C('phone'))}</label><input id="ap" type="tel" inputmode="tel" placeholder="01XXXXXXXXX" value="${esc(u.phone || '')}" autocomplete="tel"></div>
      <div class="fld"><label for="aa">${esc(C('addr'))}</label><textarea id="aa" maxlength="300" autocomplete="street-address">${esc(u.address || '')}</textarea></div>
      <button class="btn b-pri">${esc(C('save'))}</button><button type="button" class="rm" id="signOut">${esc(C('out'))}</button></form></div>`;
    $('#acctForm').addEventListener('submit', e => { e.preventDefault(); const ph = $('#ap').value.replace(/[\s-]/g, ''); if (ph && !phoneOk(ph)) { toast(t('phoneErr')); return; } store.set('user', { ...member(), name: $('#an').value.trim(), phone: ph, address: $('#aa').value.trim() }); renderSignBtn(); toast(C('ok')); });
    $('#signOut').onclick = () => { store.set('user', null); try { window.google && google.accounts.id.disableAutoSelect(); } catch (e) {} renderSignBtn(); renderRecent(); renderSign(); toast(C('signedOut')); };
    return;
  }
  box.innerHTML = `<div class="club"><div class="club-hero"><small>${esc(C('k'))}</small><h3>${esc(C('h'))}</h3><p>${esc(C('p'))}</p></div>
    <ul class="perks">${C('perks').map(([i, b, d]) => `<li><span class="pi">${ic(i)}</span><div><b>${esc(b)}</b><span>${esc(d)}</span></div></li>`).join('')}</ul>
    <div class="gwrap"><div id="gBtn"></div><div class="or">${esc(C('or'))}</div>
    <form id="phoneJoin" style="display:grid;gap:10px"><div class="row2"><div class="fld"><label for="jn">${esc(C('name'))}</label><input id="jn" required maxlength="60" autocomplete="name"></div><div class="fld"><label for="jp">${esc(C('phone'))}</label><input id="jp" type="tel" inputmode="tel" required placeholder="01XXXXXXXXX" autocomplete="tel"></div></div><button class="btn b-dark">${esc(C('phoneJoin'))}</button></form></div>
    <p class="fine">${esc(C('fine'))}</p></div>`;
  const gb = $('#gBtn');
  if (!gReady && GOOGLE_CLIENT_ID) { gb.innerHTML = `<button type="button" class="gfake" style="width:100%">${GSVG}${esc(C('g'))}</button>`; loadGsi().then(() => { if (initGoogle() && $('#signOv').classList.contains('open') && !member()) renderSign(); }).catch(() => {}); }
  else if (initGoogle()) { google.accounts.id.renderButton(gb, { theme: 'outline', size: 'large', shape: 'pill', text: 'continue_with', logo_alignment: 'left', width: Math.min(360, gb.clientWidth || 320), locale: lang === 'bn' ? 'bn' : 'en' }); }
  else { gb.innerHTML = `<button type="button" class="gfake" id="gFake" style="width:100%">${GSVG}${esc(C('g'))}</button>`; $('#gFake').onclick = () => { if (initGoogle()) renderSign(); else toast(C('gSoon')); }; }
  $('#phoneJoin').addEventListener('submit', e => { e.preventDefault(); const ph = $('#jp').value.replace(/[\s-]/g, ''); if (!phoneOk(ph)) { toast(t('phoneErr')); $('#jp').focus(); return; } const u = { ...(store.get('user', {}) || {}), club: true, via: 'phone', name: $('#jn').value.trim(), phone: ph, since: Date.now() }; store.set('user', u); renderSignBtn(); renderRecent(); toast(C('welcome')(firstName(u))); renderSign(); });
}
function renderAcct() { renderSign(); }
function renderTrack() {
  const o = store.get('orders', []);
  const ST = { new: [L('অর্ডার পেয়েছি', 'Received'), 1], confirmed: [L('কনফার্ম হয়েছে', 'Confirmed'), 2], shipped: [L('কুরিয়ারে পাঠানো হয়েছে', 'On the way'), 3], delivered: [L('ডেলিভারি হয়েছে', 'Delivered'), 4], cancelled: [L('বাতিল', 'Cancelled'), 0] };
  const draw = live => { $('#trackBody').innerHTML = `<h3 style="margin:0 0 16px;font-size:22px">${esc(t('ordH'))}</h3>` + (o.length ? o.map(x => { const L2 = live[x.id], st = L2 ? L2.status : (x.via === 'web' ? 'new' : 'wa'), info = ST[st] || [L('WhatsApp-এ পাঠানো', 'Sent on WhatsApp'), 1], k = info[1];
    return `<div class="ord"><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap"><b>${esc(x.id)}</b><b>${money(x.total)}</b></div><small class="mute">${esc(new Date(x.at).toLocaleString(lang === 'bn' ? 'bn-BD' : 'en-GB', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }))} · ${bn(x.n)} ${esc(t('items'))}${x.names ? ' · ' + esc(x.names.join(', ')).slice(0, 80) : ''}</small>
    <div class="ostat ${st}"><span>${esc(info[0])}</span>${st === 'cancelled' ? '' : `<div class="obar">${[1, 2, 3, 4].map(i => `<i class="${i <= k ? 'on' : ''}"></i>`).join('')}</div>`}</div></div>`; }).join('') + `<p class="mute" style="font-size:13px">${esc(L('কোনো প্রশ্ন থাকলে: সাভার 01313-230907 · মিরপুর 01722-328825', 'Questions? Savar 01313-230907 · Mirpur 01722-328825'))}</p>` : `<div class="empty">${ic('box')}<p>${esc(t('ordNone'))}</p></div>`); };
  draw({});
  const ids = o.filter(x => x.via === 'web').map(x => x.id).slice(0, 20);
  if (ids.length) fetch(API + '/pub/status?ids=' + ids.join(',')).then(r => r.json()).then(j => { const m = {}; (j.orders || []).forEach(x => m[x.id] = x); draw(m); }).catch(() => {});
}

/* ---------- overlays ---------- */
let lastF;
function openOv(id) { if (id === 'menuOv') $('#menuBtn')?.classList.add('x'); lastF = document.activeElement; $$('.ov.open').forEach(o => o.id !== id && o.classList.remove('open')); $('#' + id).classList.add('open'); document.body.style.overflow = 'hidden'; }
function closeOv(id) {
  const o = id ? $('#' + id) : $('.ov.open'); if (!o) return; o.classList.remove('open'); if (o.id === 'menuOv') $('#menuBtn')?.classList.remove('x');
  if (!$('.ov.open')) document.body.style.overflow = '';
  if (o.id === 'prodOv' || o.id === 'fullOv') { seoProduct(null); try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {} renderRecent(); }
  lastF && lastF.focus && lastF.focus({ preventScroll: true });
}
// swipe down to close bottom sheets on mobile
$$('.sheet').forEach(sh => {
  let y0 = null, dy = 0;
  sh.addEventListener('touchstart', e => { const sc = sh.querySelector('.sbody,.db'); if (e.target.closest('.grab,.dh') || (sc && sc.scrollTop <= 0 && !e.target.closest('.strip,input,textarea,select'))) { y0 = e.touches[0].clientY; dy = 0; } }, { passive: true });
  sh.addEventListener('touchmove', e => { if (y0 == null || innerWidth > 700) return; dy = e.touches[0].clientY - y0; if (dy > 0) { sh.style.transition = 'none'; sh.style.transform = `translateY(${dy}px)`; } }, { passive: true });
  sh.addEventListener('touchend', () => { if (y0 == null) return; sh.style.transition = ''; sh.style.transform = ''; if (dy > 110) closeOv(sh.closest('.ov').id); y0 = null; });
});

/* ---------- theme ---------- */
function toggleTheme() { const r = document.documentElement, d = r.dataset.theme !== 'dark'; r.dataset.theme = d ? 'dark' : 'light'; try { localStorage.setItem('sz_theme', r.dataset.theme); } catch (e) {} renderMenu(); }

/* ---------- events ---------- */
document.addEventListener('click', e => {
  const el = e.target.closest('[data-full],[data-now],[data-zoom],[data-add],[data-open],[data-wish],[data-notify],[data-gocat],[data-gobrand],[data-close],[data-cq],[data-rm],[data-pq],[data-addq],[data-buy],[data-share],[data-act],[data-goshop],[data-unset],[data-rail],[data-strip],[data-htab],[data-allq],[data-fbrandclr],[data-br]');
  if (!el) { if (e.target.classList.contains('ov')) closeOv(e.target.id); if (!e.target.closest('.hsearch')) $$('.sugg').forEach(b => b.classList.remove('open')); return; }
  const d = el.dataset;
  if (d.full) { openFull(d.full); return; }
  if (d.now) { const p = byId.get(+d.now); if (p && p.stock !== 'out') { cart[p.id] = Math.max(cart[p.id] || 0, pq || 1); saveCart(); closeOv(); openCheckout(); } return; }
  if (d.zoom !== undefined) { el.classList.toggle('zoomed'); return; }
  if (d.add) { addToCart(d.add, 1, el.closest('.pc')?.querySelector('.ph img')); const h = el.innerHTML; el.classList.add('ok'); el.innerHTML = ic('check'); setTimeout(() => { el.classList.remove('ok'); el.innerHTML = h; }, 1300); }
  else if (d.open) { $$('.sugg').forEach(b => b.classList.remove('open')); openProduct(d.open); }
  else if (d.wish) toggleWish(d.wish);
  else if (d.notify) { const p = byId.get(+d.notify); window.open(waLink(`Hi Soniaz! Please let me know when "${p.name} (${p.size})" is back in stock.`), '_blank', 'noopener'); }
  else if (d.gocat) { e.preventDefault(); closeOv(); $$('.sugg').forEach(b => b.classList.remove('open')); F.cat = d.gocat; F.sub = 'all'; F.q = ''; F.brands.clear(); $$('.sq').forEach(i => i.value = ''); refresh(true); }
  else if (d.gobrand) { e.preventDefault(); closeOv(); F.cat = 'all'; F.sub = 'all'; F.q = ''; F.brands = new Set([d.gobrand]); refresh(true); }
  else if (d.allq !== undefined) runSearch(el.closest('.hsearch').querySelector('.sq').value);
  else if (d.unset) { const k = d.unset; if (k === 'all') { Object.assign(F, { q: '', cat: 'all', sub: 'all', price: 'all', stock: false, deal: false }); F.brands.clear(); $$('.sq').forEach(i => i.value = ''); } else if (k === 'q') { F.q = ''; $$('.sq').forEach(i => i.value = ''); } else if (k === 'cat') { F.cat = 'all'; F.sub = 'all'; } else if (k.startsWith('b:')) F.brands.delete(k.slice(2)); else if (k === 'price') F.price = 'all'; else if (k === 'stock') F.stock = false; else if (k === 'deal') F.deal = false; refresh(); }
  else if (d.fbrandclr !== undefined) { F.brands.clear(); refresh(); }
  else if (d.cq) { cart[d.cq] = (cart[d.cq] || 0) + (+d.d); if (cart[d.cq] <= 0) delete cart[d.cq]; saveCart(); renderCart(); }
  else if (d.rm) { delete cart[d.rm]; saveCart(); renderCart(); }
  else if (d.pq) { pq = Math.max(1, Math.min(20, pq + (+d.pq))); $$('.pqv').forEach(s => s.textContent = bn(pq)); }
  else if (d.addq) addToCart(d.addq, pq, $('#prodBody .gal img'));
  else if (d.buy) { const p = byId.get(+d.buy); window.open(waTo(d.br || 'mirpur', `Hi Soniaz! I want to order:\n${p.name} (${p.size}) x${pq} — ৳${p.price * pq}`), '_blank', 'noopener'); }
  else if (d.share) { const u = location.href.split('#')[0] + '#p-' + d.share; (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject()).then(() => toast(t('copied')), () => toast(u)); }
  else if (d.rail) $('#catRail').scrollBy({ left: +d.rail * $('#catRail').clientWidth * .8, behavior: 'smooth' });
  else if (d.strip) $('#dealStrip').scrollBy({ left: +d.d * $('#dealStrip').clientWidth * .8, behavior: 'smooth' });
  else if (d.htab) { helpI = +d.htab; renderHelp(); }
  else if (d.br) { brI = +d.br; renderBranch(); }
  else if (d.goshop !== undefined) { closeOv(); refresh(true); }
  else if (d.close !== undefined) { closeOv(el.closest('.ov')?.id); }
  else if (d.act) { e.preventDefault(); act(d.act, el); }
});
function act(a, el) {
  if (a === 'cart') { renderCart(); openOv('cartOv'); }
  else if (a === 'wish') { renderWish(); openOv('wishOv'); }
  else if (a === 'acct' || a === 'signin') { renderSign(); openOv('signOv'); }
  else if (a === 'track') { renderTrack(); openOv('trackOv'); }
  else if (a === 'menu' || a === 'cats') { renderMenu(); openOv('menuOv'); }
  else if (a === 'filters') { $('#mFilters').innerHTML = filtersHTML('m'); $('#showRes').textContent = t('show')(results().length); openOv('filtOv'); }
  else if (a === 'sort') { renderSortSheet(); openOv('sortOv'); }
  else if (a === 'theme') toggleTheme();
  else if (a === 'home') { closeOv(); scrollTo({ top: 0, behavior: 'smooth' }); }
  else if (a === 'search') { closeOv(); $('#squick').innerHTML = catsList().slice(0, 8).map(c => `<button data-gocat="${esc(c)}">${esc(catName(c))}</button>`).join(''); openOv('searchOv'); setTimeout(() => $('#sq').focus(), 80); }
}
// filter inputs (desktop sidebar + mobile sheet)
document.addEventListener('change', e => {
  const d = e.target.dataset;
  if (d.fcat) { F.cat = d.fcat; F.sub = 'all'; }
  else if (d.fsub) F.sub = d.fsub;
  else if (d.fbrand) { e.target.checked ? F.brands.add(d.fbrand) : F.brands.delete(d.fbrand); }
  else if (d.fprice) F.price = d.fprice;
  else if ('fstock' in d) F.stock = e.target.checked;
  else if ('fdeal' in d) F.deal = e.target.checked;
  else if (d.sort) { F.sort = d.sort; $('#sortSel').value = F.sort; renderGrid(); closeOv('sortOv'); return; }
  else return;
  refresh(false);
});
document.addEventListener('input', e => {
  if (e.target.classList.contains('bsearch')) { const q = e.target.value.toLowerCase(); $$('[data-bname]', e.target.parentElement).forEach(l => l.style.display = l.dataset.bname.includes(q) ? '' : 'none'); }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { closeOv(); $$('.sugg').forEach(b => b.classList.remove('open')); }
  if (e.key === '/' && !/input|textarea|select/i.test(document.activeElement.tagName)) { e.preventDefault(); act('search'); }
});
$$('.sq').forEach(inp => {
  let tm; inp.addEventListener('input', () => { clearTimeout(tm); tm = setTimeout(() => suggest(inp), 120); });
  inp.addEventListener('focus', () => inp.value && suggest(inp));
});
$$('.sform').forEach(f => f.addEventListener('submit', e => { e.preventDefault(); runSearch(f.querySelector('.sq').value); }));
$('#sortSel').onchange = e => { F.sort = e.target.value; renderGrid(); };
$('#moreBtn').onclick = () => { F.shown += PAGE; renderGrid(true); };
$('#checkoutBtn').onclick = openCheckout;
$('#langBtn').onclick = () => { lang = lang === 'en' ? 'bn' : 'en'; store.set('lang', lang); renderAll(); };
$('#wsForm').addEventListener('submit', e => {
  e.preventDefault(); if (!phoneOk($('#wsp').value)) { toast(t('phoneErr')); $('#wsp').focus(); return; }
  window.open(waLink(`Wholesale inquiry — Soniaz Pet Mart\n\nShop: ${$('#wsn').value.trim()}\nPhone: ${$('#wsp').value.trim()}\nDistrict: ${$('#wsc').value.trim() || '-'}\n\nNeeds:\n${$('#wsm').value.trim()}`), '_blank', 'noopener'); toast(t('wsOk'));
});

/* ---------- scroll effects ---------- */
let ticking = false;
function onScroll() {
  const y = scrollY, h = document.documentElement.scrollHeight - innerHeight;
  $('#hdr').classList.toggle('small', y > 120);
  $('#prog').style.width = (y / Math.max(1, h) * 100) + '%';
  const mf = $('#mfbar'); if (mf) mf.classList.toggle('stuck', mf.getBoundingClientRect().top <= 63);
  const ma = $('#mason'); if (ma && !reduce) { const r = ma.getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight) { const k = (innerHeight - r.top) / (innerHeight + r.height); $$('.mcol', ma).forEach((c, i) => c.style.transform = `translateY(${(k - .5) * (i === 1 ? 120 : -90)}px)`); } }
  const shopTop = $('#shop').getBoundingClientRect().top;
  let cur = '#top'; for (const id of ['shop', 'order', 'branches', 'wholesale', 'help']) { const el = document.getElementById(id); if (el && el.getBoundingClientRect().top < 160) cur = '#' + id; }
  $$('#pnav a').forEach(a => a.classList.toggle('on', a.getAttribute('href') === cur));
  $$('.bnav button').forEach(b => b.classList.toggle('on', b.dataset.act === 'home' && shopTop > 200));
  ticking = false;
}
addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });

/* reveal + counters + map lazy */
const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(en => {
  if (!en.isIntersecting) return; const el = en.target; io.unobserve(el);
  if (el.classList.contains('rv')) el.classList.add('in');
  if (el.classList.contains('count') && !reduce) { const to = +el.dataset.to || 0, t0 = performance.now(); const step = n => { const k = Math.min(1, (n - t0) / 1100); el.textContent = bn(Math.round(to * (1 - Math.pow(1 - k, 3)))); if (k < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); }
  if (el.id === 'mapF') { el.src = el.dataset.src; el.dataset.loaded = 1; }
}), { rootMargin: '0px 0px -6% 0px' }) : null;
function observe() { $$('.rv:not(.in),.count,#mapF:not([data-loaded])').forEach(el => io ? io.observe(el) : (el.classList.add('in'), el.dataset.src && (el.src = el.dataset.src, el.dataset.loaded = 1))); }

/* ---------- hero water: a soft wake that follows the finger / mouse, like a fingertip drawn through water ---------- */
(() => {
  const cv = $('#water'), hero = $('#hero');
  if (!cv || !hero || reduce) return;
  const ctx = cv.getContext('2d'); if (!ctx) return;
  const LIFE = 1800, pts = [], rings = [];
  let W = 0, H = 0, dpr = 1, run = false, raf = 0, vis = true, last = null;
  function size() { const r = hero.getBoundingClientRect(); dpr = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
  function add(x, y) {
    const now = performance.now();
    if (last) {
      const dx = x - last.x, dy = y - last.y, d = Math.hypot(dx, dy);
      if (d < 2) return;
      const n = Math.min(10, Math.ceil(d / 10));
      for (let k = 1; k <= n; k++) {
        const px = last.x + dx * k / n, py = last.y + dy * k / n;
        pts.push({ x: px, y: py, vx: dx / d, vy: dy / d, sp: Math.min(1, d / 60), t: now - (n - k) * 4 });
      }
    }
    last = { x, y, t: now };
    if (pts.length > 260) pts.splice(0, pts.length - 260);
    if (!run) start();
  }
  function ring(x, y) { rings.push({ x, y, t: performance.now() }); if (!run) start(); }
  function draw() {
    const now = performance.now();
    ctx.clearRect(0, 0, W, H);
    while (pts.length && now - pts[0].t > LIFE) pts.shift();
    for (let i = rings.length - 1; i >= 0; i--) if (now - rings[i].t > 1600) rings.splice(i, 1);
    // flow: the trail keeps drifting a little in the direction it was drawn
    for (const p of pts) { const a = (now - p.t) / LIFE; p.x += p.vx * .35 * (1 - a) * p.sp; p.y += p.vy * .35 * (1 - a) * p.sp; }
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (let i = 1; i < pts.length; i++) {
      const p = pts[i], q = pts[i - 1];
      if (p.t - q.t > 80) continue;
      const a = Math.min(1, (now - p.t) / LIFE), k = 1 - a, e = k * k;
      // spreading wake lines (V shape) behind the finger
      const nx = -p.vy, ny = p.vx, off = 3 + a * 26 * (.4 + p.sp);
      ctx.strokeStyle = `rgba(255,190,225,${.24 * e})`; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(q.x + nx * off, q.y + ny * off); ctx.lineTo(p.x + nx * off, p.y + ny * off); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(q.x - nx * off, q.y - ny * off); ctx.lineTo(p.x - nx * off, p.y - ny * off); ctx.stroke();
      // soft glassy core of the stream
      ctx.strokeStyle = `rgba(255,120,190,${.16 * e})`; ctx.lineWidth = 20 * k + 6;
      ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.lineTo(p.x, p.y); ctx.stroke();
      ctx.strokeStyle = `rgba(255,236,246,${.6 * e})`; ctx.lineWidth = 3 * k + .8;
      ctx.beginPath(); ctx.moveTo(q.x - nx * 2, q.y - ny * 2); ctx.lineTo(p.x - nx * 2, p.y - ny * 2); ctx.stroke();
    }
    for (const r of rings) {
      const a = (now - r.t) / 1600, e = (1 - a) * (1 - a);
      ctx.strokeStyle = `rgba(255,200,230,${.3 * e})`; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(r.x, r.y, 6 + a * 60, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = `rgba(200,150,255,${.08 * e})`;
      ctx.beginPath(); ctx.arc(r.x, r.y, 4 + a * 34, 0, Math.PI * 2); ctx.stroke();
    }
    if (!pts.length && !rings.length) { run = false; ctx.clearRect(0, 0, W, H); return; }
    raf = requestAnimationFrame(draw);
  }
  function start() { if (run || document.hidden || !vis) return; run = true; raf = requestAnimationFrame(draw); }
  const pos = (cx, cy) => { const r = hero.getBoundingClientRect(); return [cx - r.left, cy - r.top]; };
  hero.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') add(...pos(e.clientX, e.clientY)); }, { passive: true });
  hero.addEventListener('pointerleave', () => { last = null; }, { passive: true });
  hero.addEventListener('touchstart', e => { const t = e.touches[0]; const [x, y] = pos(t.clientX, t.clientY); last = { x, y }; ring(x, y); }, { passive: true });
  hero.addEventListener('touchmove', e => { const t = e.touches[0]; if (!last) { const [x, y] = pos(t.clientX, t.clientY); last = { x, y }; return; } add(...pos(t.clientX, t.clientY)); }, { passive: true });
  hero.addEventListener('touchend', () => { last = null; }, { passive: true });
  hero.addEventListener('click', e => { const [x, y] = pos(e.clientX, e.clientY); ring(x, y); });
  new IntersectionObserver(es => { vis = es[0].isIntersecting; if (!vis) { run = false; cancelAnimationFrame(raf); } else if (pts.length || rings.length) start(); }).observe(hero);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { run = false; cancelAnimationFrame(raf); } });
  let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(size, 200); }, { passive: true });
  size();
  // one gentle stroke on load so visitors notice the water
  setTimeout(() => { if (last) return; const sx = W * .14, sy = H * .84; let k = 0; last = null; const iv = setInterval(() => { k++; add(sx + k * W * .016, sy - Math.sin(k / 9) * H * .09); if (k > 40) { clearInterval(iv); last = null; } }, 16); }, 1600);
})();

/* ---------- hero poster cards (auto slide every 5s) ---------- */
const THEMES = { pink: ['#E2357D', '#7E0F42'], violet: ['#7A3FE4', '#2E1263'], sunset: ['#FF7A59', '#C2185B'], gold: ['#F6C04A', '#E0731F'], teal: ['#14B8A6', '#0B4F6C'], night: ['#5A1E4C', '#1A0816'] };
const PK = { en: ['Best seller', 'Top pick', 'Fresh arrival', 'Pet favourite', 'Great value', 'Soniaz pick'], bn: ['বেস্ট সেলার', 'সেরা বাছাই', 'নতুন এসেছে', 'পোষার প্রিয়', 'দারুণ দাম', 'সোনিয়াজ বাছাই'] };
let pI = 0, pTm = null, pSlides = [];
function defaultSlides() {
  const seen = new Set(), out = []; const th = Object.keys(THEMES);
  P.filter(p => inStock(p) && p.img && !/logo\.jpg$/.test(p.img)).sort((a, b) => b.pop - a.pop).forEach(p => { if (out.length < 6 && !seen.has(p.cat)) { seen.add(p.cat); out.push({ pid: p.id, theme: th[out.length % th.length] }); } });
  return out;
}
function renderPosters() {
  const box = $('#posters'); if (!box) return;
  const src = (OV.slides && OV.slides.filter(s => !s.off).length ? OV.slides.filter(s => !s.off) : defaultSlides());
  pSlides = src.map((s, i) => { const p = byId.get(+s.pid); if (!p && !s.img) return null; return { ...s, p, i }; }).filter(Boolean);
  if (!pSlides.length) { box.hidden = true; return; }
  box.hidden = false;
  const sec = Math.max(3, +SET().slideSec || 5);
  box.style.setProperty('--dur', sec + 's');
  $('#pTrack').innerHTML = pSlides.map((s, i) => {
    const p = s.p, [c1, c2] = THEMES[s.theme] || THEMES.pink, dark = s.theme === 'gold';
    const title = (lang === 'bn' ? s.title_bn : s.title) || s.title || (p ? p.name : '');
    const kick = (lang === 'bn' ? s.kicker_bn : s.kicker) || s.kicker || PK[lang][i % 6];
    const sub = (lang === 'bn' ? s.sub_bn : s.sub) || s.sub || (p ? `${p.brand}${p.size ? ' · ' + p.size : ''}` : '');
    const img = s.img || (p && p.img) || 'logo.jpg', off = p ? offPct(p) : 0;
    const word = p ? catName(p.cat) : 'Soniaz';
    return `<article class="poster ${dark ? 'dk' : ''} ${i === 0 ? 'on' : ''}" style="--c1:${c1};--c2:${c2}" data-i="${i}" aria-hidden="${i !== 0}">
      <span class="pw" aria-hidden="true">${esc(word)}</span><i class="orb o1"></i><i class="orb o2"></i>
      <div class="pt"><span class="pk">${ic('sparkle')}${esc(kick)}</span><h3>${esc(title)}</h3><p>${esc(sub)}</p>
        <div class="pp">${p ? `<b>${money(p.price)}</b>${off ? `<s>${money(p.old)}</s>` : ''}` : ''}<button class="pbtn" ${p ? `data-open="${p.id}"` : 'data-goshop'}>${esc(lang === 'bn' ? 'দেখুন' : 'Shop now')}${ic('right')}</button></div></div>
      <div class="pimg"><span class="ring"></span><img src="${esc(img)}" alt="${esc(title)}" ${i ? 'loading="lazy"' : ''} onerror="this.onerror=null;this.src='logo.jpg'">${off ? `<span class="stk">${esc(t('off')(off))}</span>` : ''}</div>
    </article>`;
  }).join('');
  $('#pBars').innerHTML = pSlides.map((_, i) => `<button aria-label="Slide ${i + 1}" data-pgo="${i}"><i></i></button>`).join('');
  pI = 0; showPoster(0, true);
}
function showPoster(i, first) {
  const n = pSlides.length; if (!n) return;
  const prev = pI; pI = (i + n) % n;
  $$('#pTrack .poster').forEach((el, k) => { el.classList.toggle('on', k === pI); el.classList.toggle('prev', k === prev && k !== pI && !first); el.setAttribute('aria-hidden', k !== pI); });
  $$('#pBars button').forEach((b, k) => { b.classList.toggle('done', k < pI); b.classList.remove('run'); if (k === pI) { void b.offsetWidth; b.classList.add('run'); } });
  clearTimeout(pTm); if (n > 1 && !reduce) pTm = setTimeout(() => showPoster(pI + 1), (Math.max(3, +SET().slideSec || 5)) * 1000);
}
document.addEventListener('click', e => { const b = e.target.closest('[data-pgo],[data-pnav]'); if (!b) return; if (b.dataset.pgo) showPoster(+b.dataset.pgo); else showPoster(pI + (+b.dataset.pnav)); });
(() => { const el = $('#posters'); if (!el) return; let x0 = null, y0 = 0; el.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true }); el.addEventListener('touchend', e => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) showPoster(pI + (dx < 0 ? 1 : -1)); x0 = null; }, { passive: true }); el.addEventListener('mouseenter', () => { clearTimeout(pTm); el.classList.add('hold'); }); el.addEventListener('mouseleave', () => { el.classList.remove('hold'); showPoster(pI); }); })();

/* ---------- seasonal weather greeting (Bangladesh's six seasons) ---------- */
function seasonNow() {
  const d = new Date(), m = d.getMonth() + 1, day = d.getDate(), v = m * 100 + day;
  if (v >= 1201 || v < 214) return 'winter';
  if (v < 414) return 'spring';
  if (v < 615) return 'summer';
  if (v < 816) return 'monsoon';
  if (v < 1016) return 'autumn';
  return 'lateautumn';
}
const SEASON_TXT = { winter: ['Winter is here — keep your pet warm', 'শীত এসেছে — পোষাকে উষ্ণ রাখুন'], spring: ['Spring is in the air', 'বসন্ত এসেছে'], summer: ['Hot days — keep fresh water out', 'গরমের দিন — পোষার পাশে পানি রাখুন'], monsoon: ['Rainy season — dry paws after walks', 'বর্ষাকাল — হাঁটার পর পা মুছে দিন'], autumn: ['Sharat — clear skies, happy pets', 'শরৎ — নীল আকাশ, খুশি পোষা'], lateautumn: ['Hemanta — the season of harvest', 'হেমন্ত — নতুন ফসলের ঋতু'] };
function season() {
  const mode = SET().season || 'auto'; if (mode === 'off' || reduce) return;
  try { if (sessionStorage.getItem('sz_season')) return; sessionStorage.setItem('sz_season', 1); } catch (e) {}
  const s = mode === 'auto' ? seasonNow() : mode; if (!SEASON_TXT[s]) return;
  const cv = document.createElement('canvas'); cv.className = 'season s-' + s; cv.setAttribute('aria-hidden', 'true'); document.body.appendChild(cv);
  const tag = document.createElement('div'); tag.className = 'season-tag s-' + s; tag.innerHTML = `${ic(s === 'winter' ? 'sparkle' : s === 'summer' ? 'star' : s === 'monsoon' ? 'chat' : 'heart')}<span>${esc(SEASON_TXT[s][lang === 'bn' ? 1 : 0])}</span>`; document.body.appendChild(tag);
  const ctx = cv.getContext('2d'), dpr = Math.min(2, devicePixelRatio || 1); let W, H;
  const size = () => { W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }; size();
  const N = innerWidth < 700 ? 60 : 110, R = Math.random, parts = [];
  for (let i = 0; i < N; i++) parts.push({ x: R() * W, y: s === 'summer' || s === 'autumn' ? H * (.3 + R() * .8) : -R() * H, r: R(), a: R() * 6.28, s: .5 + R() });
  const t0 = performance.now(), LIFE = 5200;
  function frame(now) {
    const t = now - t0, life = t < 600 ? t / 600 : t > LIFE - 1000 ? Math.max(0, (LIFE - t) / 1000) : 1;
    ctx.clearRect(0, 0, W, H); ctx.globalAlpha = life;
    if (s === 'winter') {
      const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .35, W / 2, H / 2, Math.max(W, H) * .75); g.addColorStop(0, 'rgba(200,230,255,0)'); g.addColorStop(1, 'rgba(210,235,255,.35)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#fff'; for (const p of parts) { p.y += (.6 + p.r * 1.6) * p.s; p.x += Math.sin(t / 900 + p.a) * .5; if (p.y > H + 10) p.y = -10; ctx.globalAlpha = life * (.5 + p.r * .5); ctx.beginPath(); ctx.arc(p.x, p.y, 1 + p.r * 2.6, 0, 6.28); ctx.fill(); }
    } else if (s === 'summer') {
      const g = ctx.createRadialGradient(W * .85, 0, 0, W * .85, 0, Math.max(W, H) * .8); g.addColorStop(0, 'rgba(255,190,90,.38)'); g.addColorStop(.4, 'rgba(255,140,60,.12)'); g.addColorStop(1, 'rgba(255,120,60,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      for (const p of parts) { p.y -= (.4 + p.r) * p.s; p.x += Math.sin(t / 500 + p.a) * .4; if (p.y < -10) p.y = H + 10; ctx.globalAlpha = life * .35 * p.r; ctx.fillStyle = '#FFC46B'; ctx.beginPath(); ctx.arc(p.x, p.y, 1 + p.r * 2, 0, 6.28); ctx.fill(); }
    } else if (s === 'monsoon') {
      ctx.fillStyle = 'rgba(60,90,140,.12)'; ctx.fillRect(0, 0, W, H); ctx.strokeStyle = 'rgba(200,225,255,.6)'; ctx.lineWidth = 1.1;
      for (const p of parts) { p.y += 9 + p.r * 7; p.x -= 2.2; if (p.y > H) { p.y = -20; p.x = R() * (W + 100); } ctx.globalAlpha = life * (.35 + p.r * .5); ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - 3, p.y + 14 + p.r * 8); ctx.stroke(); }
    } else {
      const col = s === 'spring' ? ['#FF9EC7', '#FFC2DC'] : s === 'autumn' ? ['#FFFFFF', '#F4ECFF'] : ['#E8A33D', '#C9762B'];
      for (const p of parts) {
        if (s === 'autumn') { p.y -= .35 * p.s; p.x += .5 * p.s; if (p.y < -10) p.y = H + 10; } else { p.y += (.8 + p.r) * p.s; p.x += Math.sin(t / 700 + p.a) * 1.1; if (p.y > H + 10) p.y = -10; }
        p.a += .02; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.globalAlpha = life * (.5 + p.r * .4); ctx.fillStyle = col[p.r > .5 ? 0 : 1];
        ctx.beginPath(); if (s === 'autumn') ctx.arc(0, 0, 2 + p.r * 3, 0, 6.28); else ctx.ellipse(0, 0, 3 + p.r * 4, 1.6 + p.r * 2, 0, 0, 6.28); ctx.fill(); ctx.restore();
      }
    }
    if (t < LIFE) requestAnimationFrame(frame); else { cv.remove(); }
  }
  requestAnimationFrame(frame);
  requestAnimationFrame(() => tag.classList.add('show'));
  setTimeout(() => tag.classList.remove('show'), LIFE - 1200); setTimeout(() => tag.remove(), LIFE);
  addEventListener('resize', size, { passive: true, once: true });
}

/* ---------- boot ---------- */
function renderOrderSec() {
  const el = $('#orderBox'); if (!el) return;
  el.innerHTML = `<div class="sec-h rv in"><div><div class="eyebrow">${esc(L('অর্ডার করুন', 'How to order'))}</div><h2 class="h2">${esc(L('৩ ভাবে সহজে অর্ডার করুন', 'Order in 3 easy ways'))}</h2><p class="sub">${esc(L('ক্যাশ অন ডেলিভারি · Steadfast কুরিয়ারে সারা বাংলাদেশে ডেলিভারি', 'Cash on delivery · nationwide delivery by Steadfast Courier'))}</p></div></div>
  <div class="oways">
    <div class="oway web"><span class="ob">${ic('bag')}</span><h3>${esc(L('ওয়েবসাইটে অর্ডার', 'Order on the website'))}</h3><p>${esc(L('পণ্য কার্টে দিন → জেলা-থানা বেছে নিন → অর্ডার কনফার্ম। আমরা ফোন করে কনফার্ম করব।', 'Add to cart → pick district & thana → confirm. We call you to confirm.'))}</p><button class="btn b-pri" data-act="cart">${ic('bag')}${esc(L('কার্ট দেখুন', 'Open cart'))}</button><a class="btn b-line" href="#shop">${esc(L('পণ্য বাছাই করুন', 'Browse products'))}</a></div>
    <div class="oway"><span class="ob wa">${ic('wa')}</span><h3>${esc(L('সাভার শাখা — WhatsApp', 'Savar branch — WhatsApp'))}</h3><p>${esc(L('থানা রোড, এনাম মেডিকেলের পাশে, বউবাজার, সাভার। শুক্রবার বন্ধ।', 'Thana Road, beside Enam Medical, Savar. Closed Fridays.'))}</p><a class="btn b-wa" href="${esc(waTo('savar', L('আসসালামু আলাইকুম! অর্ডার করতে চাই (সাভার শাখা)।', 'Hi Soniaz! I want to order (Savar branch).')))}" target="_blank" rel="noopener">${ic('wa')}01313-230907</a><a class="btn b-line" href="tel:+8801313230907">${ic('phone')}${esc(L('কল করুন', 'Call'))}</a></div>
    <div class="oway"><span class="ob wa">${ic('wa')}</span><h3>${esc(L('মিরপুর শাখা (মেইন) — WhatsApp', 'Mirpur branch (main) — WhatsApp'))}</h3><p>${esc(L('২১৯ পশ্চিম মনিপুর, ৬০ ফিট রোড, মিরপুর ২। খুচরা ও পাইকারি।', '219 West Monipur, 60 Feet Road, Mirpur 2. Retail & wholesale.'))}</p><a class="btn b-wa" href="${esc(waTo('mirpur', L('আসসালামু আলাইকুম! অর্ডার করতে চাই (মিরপুর শাখা)।', 'Hi Soniaz! I want to order (Mirpur branch).')))}" target="_blank" rel="noopener">${ic('wa')}01722-328825</a><a class="btn b-line" href="tel:+8801722328825">${ic('phone')}${esc(L('কল করুন', 'Call'))}</a></div>
  </div>
  <div class="dcalc"><div><b>${ic('truck')}${esc(L('ডেলিভারি চার্জ দেখুন', 'Check the delivery charge'))}</b><small>${esc(L('Steadfast কুরিয়ারের আসল রেট অনুযায়ী', 'Real Steadfast Courier rates'))}</small></div><select id="dcSel" aria-label="District"><option value="">${esc(L('আপনার জেলা বেছে নিন', 'Choose your district'))}</option></select><div id="dcOut" class="dcout"></div></div>`;
  loadDeliv().then(D => { const sel = $('#dcSel'); if (!D || !sel) return; sel.innerHTML += D.districts.map(d => `<option value="${d.id}">${esc(distName(d))}</option>`).join(''); sel.onchange = () => { const id = +sel.value; if (!id) { $('#dcOut').innerHTML = ''; return; } const th = D.thanas.filter(x => x[2] === id).length; $('#dcOut').innerHTML = [[0.5, L('৫০০ গ্রাম পর্যন্ত', 'up to 0.5 kg')], [1, L('১ কেজি পর্যন্ত', 'up to 1 kg')], [3, L('৩ কেজি', '3 kg')], [5, L('৫ কেজি', '5 kg')]].map(([w, l]) => `<span><em>${esc(l)}</em><b>${money(courierFee(id, w))}</b></span>`).join('') + `<small>${esc(L(`${bn(th)}টি থানা/এলাকায় ডেলিভারি · ৳${bn(FREE())}-এর বেশি অর্ডারে ফ্রি`, `${th} thanas/areas covered · free over ৳${FREE()}`))}</small>`; }; });
}
function renderAll() {
  applyLang(); renderHelp(); renderBranch(); renderOrderSec();
  if (P.length) { renderPosters(); renderNav(); refresh(false); renderDeals(); renderMade(); renderBrands(); renderRecent(); renderMenu(); $('#sortSel').value = F.sort; }
  updateBadges(); renderSignBtn(); observe();
}
$('#yr').textContent = new Date().getFullYear();
$('#grid').innerHTML = Array.from({ length: 8 }, () => '<div class="sk"></div>').join('');
function lateLoad() {
  const f = $('#fbF'); if (f && !f.dataset.loaded) { f.src = f.dataset.src; f.dataset.loaded = 1; }
  if (!member()) setTimeout(() => loadGsi().then(initGoogle).catch(() => {}), 4000);
}
addEventListener('load', () => setTimeout(() => window.requestIdleCallback ? requestIdleCallback(lateLoad, { timeout: 2000 }) : lateLoad(), 800));
// pause hero / marquee animations when they are off screen
if ('IntersectionObserver' in window) {
  const po = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('off', !e.isIntersecting)), { rootMargin: '80px' });
  ['#hero', '.logos .marq'].forEach(s2 => { const el = $(s2); if (el) po.observe(el); });
}
/* shop data written by the admin panel (Firebase Firestore, read-only for visitors) */
async function loadShopData() {
  const FB = window.SZ_FIREBASE, timed = (p, ms) => Promise.race([p, new Promise((_, r) => setTimeout(() => r(new Error('timeout')), ms))]);
  if (FB && FB.projectId) {
    try {
      const base = `https://firestore.googleapis.com/v1/projects/${FB.projectId}/databases/(default)/documents`;
      const r = await timed(fetch(`${base}/shop/data?key=${FB.apiKey}`, { cache: 'no-store' }), 3000);
      if (r.ok) {
        const d = await r.json(), js = d.fields && d.fields.json && d.fields.json.stringValue;
        if (js) {
          const j = JSON.parse(js);
          if (js.includes('fsimg:')) {
            try { const ri = await timed(fetch(`${base}/images?pageSize=300&key=${FB.apiKey}`, { cache: 'no-store' }), 4000); if (ri.ok) { const li = await ri.json(), map = {}; (li.documents || []).forEach(x => { map[x.name.split('/').pop()] = x.fields && x.fields.d && x.fields.d.stringValue; }); const swap = v => typeof v === 'string' && v.startsWith('fsimg:') ? (map[v.slice(6)] || 'logo.jpg') : v; Object.values(j.products || {}).forEach(o => { if (o.img) o.img = swap(o.img); }); (j.added || []).forEach(o => { if (o.img) o.img = swap(o.img); }); (j.slides || []).forEach(o => { if (o.img) o.img = swap(o.img); }); } } catch (e) {}
          }
          return j;
        }
      }
    } catch (e) {}
  }
  try { const r = await timed(fetch('soniaz-data.json?t=' + Date.now(), { cache: 'no-store' }), 2500); if (r.ok) return await r.json(); } catch (e) {}
  return null;
}
/* ---------- SEO: apply the admin's SEO settings + product data for Google ---------- */
const SITE = 'https://soniazpetmart.github.io/';
let SEO0 = null;
function meta(sel, attr, val) { if (!val) return; let m = document.head.querySelector(sel); if (!m) { m = document.createElement('meta'); const [, k, v] = sel.match(/\[(\w+(?::\w+)?)="([^"]+)"\]/) || []; if (k) m.setAttribute(k, v); document.head.appendChild(m); } m.setAttribute(attr, val); }
function applySeo() {
  const s = OV.seo || {};
  if (s.title) { document.title = s.title; meta('meta[property="og:title"]', 'content', s.title); }
  if (s.desc) { meta('meta[name="description"]', 'content', s.desc); meta('meta[property="og:description"]', 'content', s.desc); }
  if (s.kw) meta('meta[name="keywords"]', 'content', s.kw);
  if (s.img && /^https:/.test(s.img)) meta('meta[property="og:image"]', 'content', s.img);
  SEO0 = { t: document.title, d: (document.head.querySelector('meta[name="description"]') || {}).content };
  try {
    const top = P.filter(inStock).sort((a, b) => b.pop - a.pop).slice(0, 40);
    const abs = u => /^https?:/.test(u) ? u : SITE + u;
    const ld = { '@context': 'https://schema.org', '@type': 'ItemList', name: 'Soniaz Pet Mart — popular products', itemListElement: top.map((p, i) => ({ '@type': 'ListItem', position: i + 1, item: { '@type': 'Product', name: p.name, image: /^data:/.test(p.img) ? SITE + 'logo.jpg' : abs(p.img), brand: { '@type': 'Brand', name: p.brand }, category: p.cat, description: (p.seoDesc || p.desc || `${p.name} — ${p.brand}${p.size ? ', ' + p.size : ''}. Cash on delivery in Bangladesh.`).slice(0, 300), url: SITE + '#p-' + p.id, offers: { '@type': 'Offer', price: p.price, priceCurrency: 'BDT', availability: 'https://schema.org/' + (p.stock === 'out' ? 'OutOfStock' : p.stock === 'low' ? 'LimitedAvailability' : 'InStock'), seller: { '@id': SITE + '#org' } } } })) };
    const sc = document.createElement('script'); sc.type = 'application/ld+json'; sc.id = 'ldItems'; sc.textContent = JSON.stringify(ld);
    const old = document.getElementById('ldItems'); old ? old.replaceWith(sc) : document.head.appendChild(sc);
    if (s.phone || s.fb || s.ig) { const org = document.querySelector('script[type="application/ld+json"]:not(#ldItems)'); if (org) { const j = JSON.parse(org.textContent); j['@graph'].forEach(n => { if (s.phone && n.telephone) n.telephone = s.phone; if (n['@type'] === 'Organization') n.sameAs = [s.fb, s.ig].filter(Boolean).length ? [s.fb, s.ig].filter(Boolean) : n.sameAs; if (n['@id'] === SITE + '#mirpur' && s.mir) n.address.streetAddress = s.mir; if (n['@id'] === SITE + '#savar' && s.sav) n.address.streetAddress = s.sav; }); org.textContent = JSON.stringify(j); } }
  } catch (e) {}
}
function seoProduct(p) {
  if (!SEO0) SEO0 = { t: document.title, d: (document.head.querySelector('meta[name="description"]') || {}).content };
  if (!p) { document.title = SEO0.t; meta('meta[name="description"]', 'content', SEO0.d); return; }
  document.title = p.seoTitle || `${p.name} — ${p.brand} | Soniaz Pet Mart`;
  meta('meta[name="description"]', 'content', (p.seoDesc || p.desc || `Buy ${p.name} (${p.brand}${p.size ? ', ' + p.size : ''}) at Soniaz Pet Mart, Dhaka. Cash on delivery all over Bangladesh.`).slice(0, 165));
}
function ovSig(j) { try { return JSON.stringify(j).length + ':' + (j.updated || j.v || ''); } catch (e) { return ''; } }
async function boot() {
  const ok = loadData();
  const cached = store.get('ovc', null);
  if (ok && cached) applyOverrides(cached);
  renderAll(); season(); applySeo();
  if (!ok) { $('#grid').innerHTML = `<div class="empty">${ic('box')}<p>${esc(t('loadErr'))}</p><a class="btn b-wa" href="https://wa.me/${WA}" target="_blank" rel="noopener">${ic('wa')}WhatsApp</a><button class="btn b-line" onclick="location.reload()">${esc(L('আবার চেষ্টা করুন', 'Try again'))}</button></div>`; $('#moreBox').style.display = 'none'; return; }
  const route = () => { const m = location.hash.match(/^#p-(\d+)$/), f = location.hash.match(/^#item-(\d+)$/); if (f) openFull(f[1]); else if (m) openProduct(m[1]); };
  route(); onScroll();
  const j = await loadShopData();
  if (j) {
    const ver = j.settings && j.settings.cacheVer;
    if (ver && String(ver) !== String(store.get('cacheVer', ''))) { store.set('cacheVer', ver); if (store.get('cacheVer0', null)) { try { if (window.caches) for (const k of await caches.keys()) await caches.delete(k); if (navigator.serviceWorker) for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister(); } catch (e) {} try { localStorage.removeItem('sz_dlv'); localStorage.removeItem('sz_ovc'); } catch (e) {} location.reload(); return; } store.set('cacheVer0', 1); }
    if (!cached || ovSig(j) !== ovSig(cached)) { store.set('ovc', j); loadData(); applyOverrides(j); renderAll(); applySeo(); }
  }
  addEventListener('hashchange', route);
  setTimeout(loadDeliv, 2500);
}
boot();
}
