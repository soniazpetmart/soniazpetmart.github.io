/* Builds static SEO pages for every product, category, brand and branch. Input D = {products:[...], built:'YYYY-MM-DD'} */
function szGen(D) {
  const SITE = 'https://soniazpetmart.github.io/';
  const FB = 'https://www.facebook.com/soniazpetmart', IG = 'https://www.instagram.com/soniaz_pet_mart', WA = '8801722328825', WAS = '8801313230907';
  const CATS = { food: ['Cat & Dog Food', 'খাবার'], treats: ['Treats', 'ট্রিটস'], litter: ['Cat Litter', 'লিটার'], beds: ['Beds & Houses', 'বেড ও ঘর'], toys: ['Toys', 'খেলনা'], scratch: ['Scratchers', 'স্ক্র্যাচার'], groom: ['Grooming', 'গ্রুমিং'], bath: ['Bath & Shampoo', 'গোসল ও শ্যাম্পু'], bowls: ['Bowls & Feeders', 'বাটি ও ফিডার'], collar: ['Collars & Harness', 'কলার ও হারনেস'], dress: ['Pet Clothes', 'পোশাক'], health: ['Health & Medicine', 'স্বাস্থ্য'], travel: ['Travel & Carriers', 'ট্রাভেল'] };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const slug = s => String(s).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'item';
  const tk = n => '৳' + Number(n || 0).toLocaleString('en-IN');
  const P = D.products.filter(p => p && p.name && p.price > 0 && !p.hidden);
  const img = p => { let s = String(p.img || '').replace(/^https:\/\/meownest-website\.pages\.dev\/(https?:)/, '$1'); if (!s || s.startsWith('data:') || s.startsWith('fsimg:')) return SITE + 'logo.jpg'; return /^https?:/.test(s) ? s : SITE + s.replace(/^\//, ''); };
  const pPath = p => `p/${p.id}-${slug(p.name + (p.size ? ' ' + p.size : ''))}.html`;
  const cPath = c => `c/${c}.html`, bPath = b => `b/${slug(b)}.html`;
  const brands = {}; P.forEach(p => { if (p.brand) (brands[p.brand] = brands[p.brand] || []).push(p); });
  const topBrands = Object.entries(brands).filter(([b, L]) => L.length >= 2 && !/^(soniaz|accessories|other|others|n\/a)$/i.test(b)).sort((a, b) => b[1].length - a[1].length);
  const cats = {}; P.forEach(p => { (cats[p.cat] = cats[p.cat] || []).push(p); });
  const avail = p => p.stock === 'out' ? 'https://schema.org/OutOfStock' : p.stock === 'low' ? 'https://schema.org/LimitedAvailability' : 'https://schema.org/InStock';
  const plain = s => String(s || '').replace(/\s+/g, ' ').trim();
  const ORG = { '@type': 'PetStore', '@id': SITE + '#org', name: 'Soniaz Pet Mart', url: SITE, logo: SITE + 'logo.jpg', image: SITE + 'logo.jpg', telephone: '+8801722328825', email: 'soniazpet@gmail.com', priceRange: '৳৳', sameAs: [FB, IG] };
  const SAVAR = { '@type': 'PetStore', '@id': SITE + 'savar.html#store', name: 'Soniaz Pet Mart — Savar', url: SITE + 'savar.html', telephone: '+8801313230907', image: SITE + 'logo.jpg', priceRange: '৳৳', address: { '@type': 'PostalAddress', streetAddress: 'Thana Road, near Enam Medical, opposite Kacchi Bhai, Bou Bazar', addressLocality: 'Savar', addressRegion: 'Dhaka', postalCode: '1340', addressCountry: 'BD' }, openingHoursSpecification: [{ '@type': 'OpeningHoursSpecification', dayOfWeek: ['Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday'], opens: '10:00', closes: '22:00' }], parentOrganization: { '@id': SITE + '#org' }, sameAs: [FB] };
  const MIRPUR = { '@type': 'PetStore', '@id': SITE + 'mirpur.html#store', name: 'Soniaz Pet Mart — Mirpur', url: SITE + 'mirpur.html', telephone: '+8801722328825', image: SITE + 'logo.jpg', priceRange: '৳৳', address: { '@type': 'PostalAddress', streetAddress: '219 West Monipur, Barek Mollar Mor, 60 Feet Road, Mirpur 2', addressLocality: 'Dhaka', postalCode: '1216', addressCountry: 'BD' }, parentOrganization: { '@id': SITE + '#org' }, sameAs: [FB] };

  const CSS = `*{box-sizing:border-box}body{margin:0;font:16px/1.6 system-ui,-apple-system,'Segoe UI',Roboto,'Hind Siliguri',sans-serif;color:#2b1626;background:#fff7fb}a{color:#c2185b}header{background:linear-gradient(135deg,#3a0f2b,#6b1d52);color:#fff;padding:12px 16px;display:flex;gap:10px;align-items:center;flex-wrap:wrap}header a{color:#fff;text-decoration:none}header img{width:40px;height:40px;border-radius:12px}header b{font-size:18px}header nav{margin-left:auto;display:flex;gap:14px;flex-wrap:wrap;font-size:14px}main{max-width:1040px;margin:0 auto;padding:16px}.bc{font-size:13px;color:#8a5c79;margin-bottom:10px}.bc a{color:#8a5c79}.pd{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.1fr);gap:24px;background:#fff;border-radius:20px;padding:18px;box-shadow:0 10px 30px -18px rgba(194,24,91,.5)}.pd img{width:100%;aspect-ratio:1;object-fit:contain;border-radius:16px;background:#fff0f6}h1{font-size:26px;line-height:1.25;margin:4px 0 8px}.price{font-size:28px;font-weight:800;color:#c2185b}.old{text-decoration:line-through;color:#a08;opacity:.6;margin-left:8px;font-size:18px}.tag{display:inline-block;padding:3px 10px;border-radius:99px;background:#fde4ef;color:#9c1450;font-size:13px;font-weight:700;margin:2px 4px 2px 0}.btns{display:flex;gap:10px;flex-wrap:wrap;margin:14px 0}.btn{display:inline-block;padding:12px 18px;border-radius:14px;font-weight:800;text-decoration:none;color:#fff;background:linear-gradient(135deg,#ff4f9a,#a879ff)}.btn.wa{background:#25d366}.btn.fb{background:#1877f2}.desc{white-space:pre-line}.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:12px;margin:12px 0 24px}.card{background:#fff;border-radius:16px;padding:10px;text-decoration:none;color:inherit;box-shadow:0 6px 20px -14px rgba(194,24,91,.6)}.card img{width:100%;aspect-ratio:1;object-fit:contain;border-radius:12px;background:#fff0f6}.card b{display:block;font-size:14px;line-height:1.3;margin:6px 0 4px}.card span{color:#c2185b;font-weight:800}h2{font-size:20px;margin:26px 0 6px}.box{background:#fff;border-radius:16px;padding:14px 16px;margin:14px 0}footer{background:#2b1626;color:#f3d6e6;padding:22px 16px;margin-top:30px;font-size:14px}footer a{color:#ffb3d1}footer .in{max-width:1040px;margin:0 auto;display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:16px}@media(max-width:720px){.pd{grid-template-columns:1fr}h1{font-size:22px}}`;
  const head = (o) => `<!DOCTYPE html><html lang="bn"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(o.title)}</title><meta name="description" content="${esc(o.desc)}"><meta name="robots" content="index,follow,max-image-preview:large"><link rel="canonical" href="${o.url}"><meta property="og:type" content="${o.ogType || 'website'}"><meta property="og:site_name" content="Soniaz Pet Mart"><meta property="og:title" content="${esc(o.title)}"><meta property="og:description" content="${esc(o.desc)}"><meta property="og:url" content="${o.url}"><meta property="og:image" content="${esc(o.img || SITE + 'logo.jpg')}"><meta property="og:locale" content="bn_BD"><meta name="twitter:card" content="summary_large_image"><link rel="icon" href="/favicon.png"><link rel="stylesheet" href="/s.css"><script type="application/ld+json">${JSON.stringify(o.ld).replace(/</g, '\\u003c')}</script></head><body>
<header><a href="/"><img src="/logo.jpg" alt="Soniaz Pet Mart logo" width="40" height="40"></a><a href="/"><b>Soniaz Pet Mart</b></a><nav><a href="/">শপ</a><a href="/#order">অর্ডার</a><a href="/c/food.html">খাবার</a><a href="/c/litter.html">লিটার</a><a href="/c/toys.html">খেলনা</a><a href="/savar.html">সাভার</a><a href="/mirpur.html">মিরপুর</a><a href="${FB}" rel="noopener">Facebook</a></nav></header><main>`;
  const foot = `</main><footer><div class="in"><div><b>Soniaz Pet Mart</b><br>বিড়াল ও কুকুরের খাবার, লিটার, খেলনা ও অ্যাক্সেসরিজ — ১০০% অরিজিনাল, সারা বাংলাদেশে ক্যাশ অন ডেলিভারি।<br><a href="/">soniazpetmart.github.io</a></div><div><b>সাভার শাখা</b><br>থানা রোড, এনাম মেডিকেলের পাশে, কাচ্চি ভাইয়ের বিপরীতে, বৌ বাজার, সাভার।<br>শনি–বৃহস্পতি সকাল ১০টা–রাত ১০টা, শুক্রবার বন্ধ · <a href="tel:+8801313230907">01313230907</a></div><div><b>মিরপুর শাখা</b><br>২১৯ পশ্চিম মনিপুর, বারেক মোল্লার মোড়, ৬০ ফিট রোড, মিরপুর ২, ঢাকা · <a href="tel:+8801722328825">01722-328825</a></div><div><b>আমাদের সাথে থাকুন</b><br><a href="${FB}" rel="noopener">Facebook: Soniaz Pet Mart</a><br><a href="${IG}" rel="noopener">Instagram</a><br><a href="https://wa.me/${WAS}" rel="noopener">WhatsApp সাভার: 01313-230907</a><br><a href="https://wa.me/${WA}" rel="noopener">WhatsApp মিরপুর: 01722-328825</a></div></div></footer></body></html>`;
  const card = p => `<a class="card" href="/${pPath(p)}"><img src="${esc(img(p))}" alt="${esc(p.name)}" loading="lazy" width="200" height="200"><b>${esc(p.name)}${p.size ? ' — ' + esc(p.size) : ''}</b><span>${tk(p.price)}</span></a>`;
  const crumbs = L => ({ '@type': 'BreadcrumbList', itemListElement: L.map((x, i) => ({ '@type': 'ListItem', position: i + 1, name: x[0], item: SITE + x[1] })) });
  const files = { 's.css': CSS };

  /* product pages */
  for (const p of P) {
    const c = CATS[p.cat] || [p.cat || 'Pet', p.cat || 'পণ্য'], url = SITE + pPath(p), name = p.name + (p.size ? ' ' + p.size : '');
    const title = plain(p.seoTitle) || `${name} Price in Bangladesh | Soniaz Pet Mart`;
    const desc = plain(p.seoDesc) || `${name} এর দাম ${tk(p.price)}। ${p.brand ? p.brand + ' — ' : ''}১০০% অরিজিনাল ${c[1]}, ঢাকা (মিরপুর, সাভার) ও সারা বাংলাদেশে ক্যাশ অন ডেলিভারি। Buy ${name} online at Soniaz Pet Mart.`.slice(0, 300);
    const related = (cats[p.cat] || []).filter(x => x.id !== p.id).sort((a, b) => (b.brand === p.brand) - (a.brand === p.brand) || b.pop - a.pop).slice(0, 8);
    const ld = { '@context': 'https://schema.org', '@graph': [ORG, crumbs([['Home', ''], [c[0], cPath(p.cat)], [name, pPath(p)]]), { '@type': 'Product', name, image: [img(p)], description: plain(p.desc).slice(0, 4000) || desc, sku: 'SZ-' + p.id, brand: { '@type': 'Brand', name: p.brand || 'Soniaz' }, category: c[0], url, offers: { '@type': 'Offer', url, priceCurrency: 'BDT', price: String(p.price), availability: avail(p), itemCondition: 'https://schema.org/NewCondition', seller: { '@id': SITE + '#org' }, shippingDetails: { '@type': 'OfferShippingDetails', shippingDestination: { '@type': 'DefinedRegion', addressCountry: 'BD' } } } }] };
    files[pPath(p)] = head({ title, desc, url, img: img(p), ogType: 'product', ld }) + `
<div class="bc"><a href="/">হোম</a> › <a href="/${cPath(p.cat)}">${esc(c[1])} (${esc(c[0])})</a>${p.brand ? ` › <a href="/${bPath(p.brand)}">${esc(p.brand)}</a>` : ''} › ${esc(p.name)}</div>
<article class="pd"><img src="${esc(img(p))}" alt="${esc(name)} — Soniaz Pet Mart" width="480" height="480"><div>
<h1>${esc(name)}</h1>
<div><span class="tag">${esc(p.brand || 'Soniaz')}</span><span class="tag">${esc(c[1])}</span>${p.stock === 'out' ? '<span class="tag">স্টকে নেই</span>' : '<span class="tag">স্টকে আছে</span>'}</div>
<p><span class="price">${tk(p.price)}</span>${p.old > p.price ? `<span class="old">${tk(p.old)}</span>` : ''}</p>
<div class="btns"><a class="btn" href="/#item-${p.id}">🛒 ওয়েবসাইটে অর্ডার করুন</a><a class="btn fb" href="https://m.me/soniazpetmart" rel="noopener">Messenger-এ জিজ্ঞেস করুন</a></div>
<div class="btns"><a class="btn wa" href="https://wa.me/${WAS}?text=${encodeURIComponent('আমি অর্ডার করতে চাই (সাভার শাখা): ' + name + ' — ' + url)}" rel="noopener">WhatsApp · সাভার শাখা (01313-230907)</a><a class="btn wa" href="https://wa.me/${WA}?text=${encodeURIComponent('আমি অর্ডার করতে চাই (মিরপুর শাখা): ' + name + ' — ' + url)}" rel="noopener">WhatsApp · মিরপুর শাখা (01722-328825)</a></div>
<p>💵 ক্যাশ অন ডেলিভারি · 🚚 Steadfast কুরিয়ারে সারা বাংলাদেশে ডেলিভারি (ঢাকা সিটি ৳৮৫ থেকে) · ✅ ১০০% অরিজিনাল পণ্য</p>
<div class="desc">${esc(String(p.desc || '').trim().slice(0, 4000))}</div>
</div></article>
<div class="box"><h2>${esc(name)} এর দাম কত?</h2><p>বাংলাদেশে Soniaz Pet Mart-এ <b>${esc(name)}</b> এর দাম <b>${tk(p.price)}</b>${p.old > p.price ? ` (আগের দাম ${tk(p.old)})` : ''}। আমাদের মিরপুর ও সাভার দোকান থেকে সরাসরি কিনতে পারবেন, অথবা অনলাইনে অর্ডার করে ক্যাশ অন ডেলিভারিতে বাসায় পেয়ে যাবেন। ${esc(name)} price in Bangladesh: ${tk(p.price)}.</p></div>
${related.length ? `<h2>আরও ${esc(c[1])}</h2><div class="grid">${related.map(card).join('')}</div>` : ''}` + foot;
  }

  /* category pages */
  for (const [k, L] of Object.entries(cats)) {
    const c = CATS[k] || [k, k], url = SITE + cPath(k), list = L.slice().sort((a, b) => b.pop - a.pop);
    const bs = [...new Set(list.map(p => p.brand).filter(Boolean))].slice(0, 12);
    const title = `${c[0]} Price in Bangladesh — ${c[1]} | Soniaz Pet Mart`;
    const desc = `বিড়াল ও কুকুরের ${c[1]} — ${list.length}টি পণ্য, দামসহ। ${bs.slice(0, 5).join(', ')}। ১০০% অরিজিনাল, ঢাকা ও সারা বাংলাদেশে ক্যাশ অন ডেলিভারি।`.slice(0, 300);
    const ld = { '@context': 'https://schema.org', '@graph': [ORG, crumbs([['Home', ''], [c[0], cPath(k)]]), { '@type': 'CollectionPage', name: title, url, description: desc, mainEntity: { '@type': 'ItemList', numberOfItems: list.length, itemListElement: list.slice(0, 100).map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: SITE + pPath(p), name: p.name })) } }] };
    files[cPath(k)] = head({ title, desc, url, img: img(list[0]), ld }) + `<div class="bc"><a href="/">হোম</a> › ${esc(c[1])}</div><h1>${esc(c[1])} — ${esc(c[0])} (${list.length}টি পণ্য)</h1>
<p>Soniaz Pet Mart-এ বিড়াল ও কুকুরের সেরা ${esc(c[1])} পাবেন সঠিক দামে। ${bs.length ? 'ব্র্যান্ড: ' + bs.map(b => brands[b] && brands[b].length >= 2 ? `<a href="/${bPath(b)}">${esc(b)}</a>` : esc(b)).join(', ') + '।' : ''} ঢাকার মিরপুর ও সাভারে দোকান, সারা দেশে ক্যাশ অন ডেলিভারি।</p>
<div class="grid">${list.map(card).join('')}</div>
<h2>অন্যান্য ক্যাটাগরি</h2><p>${Object.keys(cats).filter(x => x !== k).map(x => `<a href="/${cPath(x)}">${esc((CATS[x] || [x, x])[1])}</a>`).join(' · ')}</p>` + foot;
  }

  /* brand pages */
  for (const [b, L] of topBrands) {
    const url = SITE + bPath(b), list = L.slice().sort((x, y) => y.pop - x.pop);
    const title = `${b} Price in Bangladesh — সব ${b} পণ্য | Soniaz Pet Mart`;
    const desc = `${b} এর ${list.length}টি পণ্য দামসহ — ${list.slice(0, 3).map(p => p.name).join(', ')}। ১০০% অরিজিনাল ${b}, ঢাকা ও সারা বাংলাদেশে ক্যাশ অন ডেলিভারি।`.slice(0, 300);
    const ld = { '@context': 'https://schema.org', '@graph': [ORG, crumbs([['Home', ''], [b, bPath(b)]]), { '@type': 'CollectionPage', name: title, url, description: desc, about: { '@type': 'Brand', name: b }, mainEntity: { '@type': 'ItemList', numberOfItems: list.length, itemListElement: list.slice(0, 100).map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: SITE + pPath(p), name: p.name })) } }] };
    files[bPath(b)] = head({ title, desc, url, img: img(list[0]), ld }) + `<div class="bc"><a href="/">হোম</a> › ${esc(b)}</div><h1>${esc(b)} — দাম ও সব পণ্য</h1><p>বাংলাদেশে অরিজিনাল <b>${esc(b)}</b> পণ্য কিনুন Soniaz Pet Mart থেকে। ${list.length}টি পণ্য, সর্বশেষ দামসহ। ${esc(b)} price in Bangladesh.</p><div class="grid">${list.map(card).join('')}</div>
<h2>অন্যান্য ব্র্যান্ড</h2><p>${topBrands.filter(x => x[0] !== b).slice(0, 30).map(x => `<a href="/${bPath(x[0])}">${esc(x[0])}</a>`).join(' · ')}</p>` + foot;
  }

  /* branch pages */
  const popular = P.slice().sort((a, b) => b.pop - a.pop).slice(0, 12);
  const branch = (file, store, h, intro, map) => {
    const url = SITE + file;
    const title = `${h} | Soniaz Pet Mart — Cat & Dog Food Shop`;
    const desc = intro.replace(/<[^>]+>/g, '').slice(0, 300);
    files[file] = head({ title, desc, url, ld: { '@context': 'https://schema.org', '@graph': [ORG, store, crumbs([['Home', ''], [h, file]])] } }) + `<div class="bc"><a href="/">হোম</a> › ${esc(h)}</div><h1>${esc(h)}</h1><div class="box"><p>${intro}</p><p><a class="btn" href="${map}" rel="noopener">📍 Google Map-এ দেখুন</a></p></div>
<h2>জনপ্রিয় পণ্য</h2><div class="grid">${popular.map(card).join('')}</div><h2>ক্যাটাগরি</h2><p>${Object.keys(cats).map(x => `<a href="/${cPath(x)}">${esc((CATS[x] || [x, x])[1])}</a>`).join(' · ')}</p>` + foot;
  };
  branch('savar.html', SAVAR, 'সাভারের পেট শপ — Soniaz Pet Mart Savar', 'সাভারের বিশ্বস্ত পেট শপ <b>Soniaz Pet Mart (সাভার শাখা)</b> — বিড়াল ও কুকুরের খাবার (Whiskas, SmartHeart, Me-O, Reflex, Royal Canin), ক্যাট লিটার, ট্রিটস, খেলনা, বেড, বাটি, শ্যাম্পু ও ওষুধ। ঠিকানা: থানা রোড, এনাম মেডিকেলের পাশে, কাচ্চি ভাইয়ের বিপরীতে, বৌ বাজার, সাভার, ঢাকা। খোলা: শনিবার–বৃহস্পতিবার সকাল ১০টা – রাত ১০টা, শুক্রবার বন্ধ। বিকেলে ভেট (পশু ডাক্তার) বসেন — আসার আগে কল করুন <a href="tel:+8801313230907">01313230907</a>। Pet shop in Savar, Dhaka.', 'https://www.google.com/maps/search/?api=1&query=Soniaz+Pet+Mart+Savar');
  branch('mirpur.html', MIRPUR, 'মিরপুরের পেট শপ — Soniaz Pet Mart Mirpur', 'মিরপুরের পেট শপ <b>Soniaz Pet Mart (মিরপুর শাখা, রিটেইল ও হোলসেল)</b> — বিড়াল ও কুকুরের খাবার, ক্যাট লিটার, ট্রিটস, খেলনা ও অ্যাক্সেসরিজ। পেট শপ মালিকদের জন্য হোলসেল সুবিধা। ঠিকানা: ২১৯ পশ্চিম মনিপুর, বারেক মোল্লার মোড়, ৬০ ফিট রোড, মিরপুর ২, ঢাকা ১২১৬। ফোন: <a href="tel:+8801722328825">01722-328825</a>। Pet shop in Mirpur, Dhaka.', 'https://www.google.com/maps/search/?api=1&query=Soniaz+Pet+Mart+Mirpur');

  /* sitemap */
  const d = D.built;
  const urls = [['', '1.0', 'daily'], ['savar.html', '0.9', 'weekly'], ['mirpur.html', '0.9', 'weekly'], ...Object.keys(cats).map(k => [cPath(k), '0.8', 'daily']), ...topBrands.map(([b]) => [bPath(b), '0.7', 'weekly']), ...P.map(p => [pPath(p), '0.6', 'weekly', img(p), p.name])];
  files['sitemap.xml'] = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n` + urls.map(u => `<url><loc>${SITE}${u[0]}</loc><lastmod>${d}</lastmod><changefreq>${u[2]}</changefreq><priority>${u[1]}</priority>${u[3] ? `<image:image><image:loc>${esc(u[3])}</image:loc><image:title>${esc(u[4])}</image:title></image:image>` : ''}</url>`).join('\n') + '\n</urlset>\n';
  return files;
}
if (typeof module !== 'undefined') module.exports = szGen;
