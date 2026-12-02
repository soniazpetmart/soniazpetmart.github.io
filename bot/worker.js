/*
  Soniaz Pet Mart — "Tania" Messenger assistant (Cloudflare Worker, free plan)
  - Greets every new conversation as Tania
  - Answers questions with Workers AI (free daily allowance), in Bangla / English / Banglish
  - Shows products (photo, price, stock) from the live shop data, by name or category
  - Takes orders (items → name, phone, address) and saves them; pauses when a human replies
  Bindings: AI (Workers AI), SZ (KV namespace). Secrets: PAGE_TOKEN, VERIFY_TOKEN, (optional) APP_SECRET
*/
const SITE = 'https://soniazpetmart.github.io/';
const DATA_URL = 'https://meownest-website.pages.dev/data/shop.js';
const DATA_BASE = 'https://meownest-website.pages.dev/';
const FS = 'https://firestore.googleapis.com/v1/projects/soniaz-website/databases/(default)/documents/shop/data?key=AIzaSyAoRWHFgCJQzgvgEtQrI9-Z-PxnXHaEbMI';
const GRAPH = 'https://graph.facebook.com/v21.0';
const MODELS = ['@cf/meta/llama-3.3-70b-instruct-fp8-fast', '@cf/mistralai/mistral-small-3.1-24b-instruct', '@cf/meta/llama-3.1-8b-instruct-fast'];
const WA = '01722-328825';

const CATS = { food: ['Food', 'খাবার'], treats: ['Treats', 'ট্রিটস'], litter: ['Litter', 'লিটার'], beds: ['Beds & houses', 'বেড ও ঘর'], toys: ['Toys', 'খেলনা'], scratch: ['Scratchers', 'স্ক্র্যাচার'], groom: ['Grooming', 'গ্রুমিং'], bath: ['Bath', 'গোসল'], bowls: ['Bowls & feeders', 'বাটি ও ফিডার'], collar: ['Collars & harness', 'কলার ও হারনেস'], dress: ['Clothes', 'পোশাক'], health: ['Health', 'স্বাস্থ্য'], travel: ['Travel', 'ট্রাভেল'] };
// Bangla / Banglish words → search words
const SYN = { 'বিড়াল': 'cat', 'বিড়াল': 'cat', 'বিলাই': 'cat', 'বিড়ালের': 'cat', 'cat': 'cat', 'biral': 'cat', 'beral': 'cat', 'kitten': 'kitten', 'বাচ্চা': 'kitten', 'কিটেন': 'kitten', 'কুকুর': 'dog', 'kukur': 'dog', 'dog': 'dog', 'puppy': 'puppy',
  'খাবার': 'food', 'khabar': 'food', 'food': 'food', 'ড্রাই': 'dry', 'ওয়েট': 'wet', 'পাউচ': 'pouch', 'ক্যান': 'can', 'লিটার': 'litter', 'বালি': 'litter', 'বালু': 'litter', 'litter': 'litter', 'sand': 'litter',
  'খেলনা': 'toy', 'khelna': 'toy', 'toy': 'toy', 'বল': 'ball', 'বেড': 'bed', 'বিছানা': 'bed', 'ঘর': 'house', 'bed': 'bed', 'house': 'house', 'স্ক্র্যাচার': 'scratch', 'scratcher': 'scratch',
  'শ্যাম্পু': 'shampoo', 'shampoo': 'shampoo', 'সাবান': 'shampoo', 'গোসল': 'bath', 'ব্রাশ': 'brush', 'চিরুনি': 'comb', 'নখ': 'nail', 'বাটি': 'bowl', 'bowl': 'bowl', 'পানি': 'water', 'কলার': 'collar', 'বেল্ট': 'harness', 'হারনেস': 'harness',
  'ভিটামিন': 'vitamin', 'ওষুধ': 'health', 'ঔষধ': 'health', 'ফ্লি': 'flea', 'উকুন': 'flea', 'পোকা': 'flea', 'ক্যাটনিপ': 'catnip', 'ট্রিট': 'treat', 'ট্রিটস': 'treat', 'ব্যাগ': 'bag', 'খাঁচা': 'cage', 'ক্যারিয়ার': 'carrier', 'জামা': 'cloth', 'পোশাক': 'cloth' };
const CATWORD = { food: ['food', 'খাবার', 'khabar'], litter: ['litter', 'লিটার', 'বালি'], toys: ['toy', 'খেলনা'], beds: ['bed', 'বেড', 'house'], groom: ['groom', 'গ্রুমিং', 'brush'], bath: ['bath', 'shampoo', 'শ্যাম্পু', 'গোসল'], health: ['health', 'vitamin', 'ওষুধ', 'ভিটামিন'], treats: ['treat', 'ট্রিট'], bowls: ['bowl', 'বাটি'], collar: ['collar', 'কলার', 'harness'], travel: ['carrier', 'bag', 'ব্যাগ', 'travel'], scratch: ['scratch', 'স্ক্র্যাচার'], dress: ['cloth', 'জামা'] };

let MEM = null; // in-memory product cache per isolate
async function shop(env) {
  if (MEM && Date.now() - MEM.t < 10 * 60e3) return MEM;
  let cached = await env.SZ.get('shop:cache', 'json');
  if (cached && Date.now() - cached.t < 15 * 60e3) { MEM = cached; return MEM; }
  try {
    const txt = await (await fetch(DATA_URL, { cf: { cacheTtl: 600 } })).text();
    const a = txt.indexOf('/*DATA*/'), b = txt.indexOf('/*END*/');
    const D = JSON.parse(txt.slice(a + 8, b));
    const fix = s => String(s || '').replace(/MeowNest\s*BD/gi, 'Soniaz Pet Mart').replace(/MeowNest/gi, 'Soniaz');
    let P = D.products.map(r => ({ id: +r[0], name: fix(r[1]), brand: fix(r[2]), cat: r[3], sub: r[4], size: r[5] || '', price: +r[6] || 0, old: +r[7] || 0, stock: r[8] || 'in', pop: +r[11] || 0, desc: fix(r[12]).slice(0, 220), img: (D.photos || {})[r[0]] ? (/^https?:/.test(D.photos[r[0]]) ? D.photos[r[0]] : DATA_BASE + D.photos[r[0]].replace(/^\//, '')) : '' }));
    let settings = { freeDelivery: 1000, inside: 70, outside: 130 }, bot = {};
    try {
      const f = await (await fetch(FS)).json(); const js = f.fields && f.fields.json && f.fields.json.stringValue;
      if (js) {
        const o = JSON.parse(js); settings = { ...settings, ...(o.settings || {}) }; bot = o.bot || {};
        P.forEach(p => { const x = (o.products || {})[p.id]; if (!x) return; for (const k of ['name', 'brand', 'cat', 'sub', 'size', 'desc']) if (x[k]) p[k] = String(x[k]); for (const k of ['price', 'old']) if (x[k] != null && x[k] !== '') p[k] = +x[k]; if (x.stock) p.stock = x.stock; if (x.hidden) p.hidden = true; if (x.img && /^https:/.test(x.img)) p.img = x.img; });
        (o.added || []).forEach(a => { if (a && a.name && +a.price > 0) P.unshift({ id: +a.id, name: a.name, brand: a.brand || 'Soniaz', cat: a.cat || 'toys', sub: a.sub || '', size: a.size || '', price: +a.price, old: +a.old || 0, stock: a.stock || 'in', pop: +a.pop || 50, desc: String(a.desc || '').slice(0, 220), img: /^https:/.test(a.img || '') ? a.img : '', hidden: !!a.hidden }); });
      }
    } catch (e) {}
    P = P.filter(p => !p.hidden && p.price > 0);
    P.forEach(p => p.key = `${p.name} ${p.brand} ${p.size} ${p.cat} ${p.sub} ${(CATS[p.cat] || []).join(' ')}`.toLowerCase());
    MEM = { t: Date.now(), P, settings, bot };
    await env.SZ.put('shop:cache', JSON.stringify(MEM), { expirationTtl: 3600 });
  } catch (e) { if (cached) MEM = cached; else MEM = { t: 0, P: [], settings: { freeDelivery: 1000, inside: 70, outside: 130 } }; }
  return MEM;
}
const byId = (S, id) => S.P.find(p => p.id === +id);
const taka = n => '৳' + Number(n).toLocaleString('en-IN');

function search(S, q, n = 8) {
  const words = String(q).toLowerCase().replace(/[^\p{L}\p{N}\s.]/gu, ' ').split(/\s+/).filter(w => w.length > 1).map(w => SYN[w] || w);
  if (!words.length) return [];
  const scored = S.P.map(p => { let s = 0; for (const w of words) { if (p.key.includes(w)) s += w.length > 3 ? 3 : 1; if (p.brand.toLowerCase() === w) s += 4; } return { p, s: s ? s + (p.stock !== 'out' ? 1 : 0) + p.pop / 1000 : 0 }; });
  return scored.filter(x => x.s >= 3).sort((a, b) => b.s - a.s).slice(0, n).map(x => x.p);
}
function catOf(q) { const t = String(q).toLowerCase(); for (const [k, ws] of Object.entries(CATWORD)) if (ws.some(w => t.includes(w))) return k; return null; }

/* ---------- Messenger send helpers ---------- */
async function send(env, psid, message, extra = {}) {
  await setupOnce(env);
  const r = await fetch(`${GRAPH}/me/messages?access_token=${env.PAGE_TOKEN}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ recipient: { id: psid }, messaging_type: 'RESPONSE', message, ...extra }) });
  if (!r.ok) { const t = (await r.text()).slice(0, 300); console.log('send fail', r.status, t); return false; }
  return true;
}
/* one-time page setup: allow our links/images inside Messenger, Get Started button, greeting */
let SETUP = false;
async function setupOnce(env, force) {
  if (SETUP && !force) return; SETUP = true;
  if (!force && await env.SZ.get('setup:v2')) return;
  const r = await fetch(`${GRAPH}/me/messenger_profile?access_token=${env.PAGE_TOKEN}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({
    whitelisted_domains: ['https://soniazpetmart.github.io', 'https://meownest-website.pages.dev'],
    get_started: { payload: 'GET_STARTED' },
    greeting: [{ locale: 'default', text: 'আসসালামু আলাইকুম! 🌸 Soniaz Pet Mart-এ স্বাগতম। আমি তানিয়া — প্রোডাক্ট, দাম, অর্ডার সব কিছুতে সাহায্য করবো 🐾' }]
  }) });
  const t = await r.text(); console.log('setup', r.status, t.slice(0, 200));
  if (r.ok) await env.SZ.put('setup:v2', '1');
}
const act = (env, psid, a) => fetch(`${GRAPH}/me/messages?access_token=${env.PAGE_TOKEN}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ recipient: { id: psid }, sender_action: a }) });
const QR = (bn) => [
  { content_type: 'text', title: bn ? '🛍️ প্রোডাক্ট দেখুন' : '🛍️ Products', payload: 'MENU_CATS' },
  { content_type: 'text', title: bn ? '🐱 বিড়ালের খাবার' : '🐱 Cat food', payload: 'CAT_food' },
  { content_type: 'text', title: bn ? '📦 অর্ডার করবো' : '📦 Order', payload: 'ORDER_HELP' },
  { content_type: 'text', title: bn ? '📍 দোকানের ঠিকানা' : '📍 Shop address', payload: 'SHOP_INFO' },
  { content_type: 'text', title: bn ? '👩 মানুষের সাথে কথা' : '👩 Talk to a person', payload: 'HUMAN' }];
function listText(list, bn) { return list.slice(0, 8).map((p, i) => `${i + 1}. ${p.name}${p.size ? ' (' + p.size + ')' : ''} — ${taka(p.price)}${p.stock === 'out' ? (bn ? ' (স্টকে নেই)' : ' (out of stock)') : ''}\n   ${SITE}#p-${p.id}`).join('\n'); }
async function sendCards(env, psid, S, list, bn) {
  // Messenger "business chat" may not draw card templates, so: photos + one clear price list + order buttons
  const L = list.slice(0, 6), num = n => bn ? String(n).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]) : String(n);
  for (const p of L.slice(0, 3)) if (p.img) await send(env, psid, { attachment: { type: 'image', payload: { url: p.img, is_reusable: true } } });
  const lines = L.map((p, i) => `${num(i + 1)}) ${p.name}${p.size ? ' (' + p.size + ')' : ''}\n   💰 ${taka(p.price)}${p.old > p.price ? (bn ? ' (আগে ' : ' (was ') + taka(p.old) + ')' : ''} · ${p.stock === 'out' ? (bn ? '❌ স্টকে নেই' : '❌ out of stock') : p.stock === 'low' ? (bn ? '⚠️ অল্প আছে' : '⚠️ few left') : (bn ? '✅ স্টকে আছে' : '✅ in stock')}\n   🔗 ${SITE}#p-${p.id}`).join('\n\n');
  const qr = L.filter(p => p.stock !== 'out').slice(0, 5).map(p => ({ content_type: 'text', title: (bn ? '🛒 ' + num(L.indexOf(p) + 1) + ' নং অর্ডার' : '🛒 Order #' + (L.indexOf(p) + 1)), payload: 'ORDER_' + p.id }));
  qr.push(...L.slice(0, 3).map(p => ({ content_type: 'text', title: (bn ? '📷 ' + num(L.indexOf(p) + 1) + ' নং বিস্তারিত' : '📷 Details #' + (L.indexOf(p) + 1)), payload: 'P_' + p.id })));
  await send(env, psid, { text: (lines + (bn ? '\n\nঅর্ডার করতে নিচের বোতাম চাপুন বা নম্বর লিখুন 👇' : '\n\nTap a button below or type the number to order 👇')).slice(0, 1990), quick_replies: qr.slice(0, 13) });
}
function cards(S, list, bn) {
  const els = list.slice(0, 10).map(p => ({
    title: p.name.slice(0, 80),
    subtitle: `${taka(p.price)}${p.old > p.price ? ' (আগে ' + taka(p.old) + ')' : ''} · ${p.size || p.brand} · ${p.stock === 'out' ? (bn ? 'স্টকে নেই' : 'Out of stock') : p.stock === 'low' ? (bn ? 'অল্প আছে' : 'Few left') : (bn ? 'স্টকে আছে' : 'In stock')}`.slice(0, 80),
    image_url: p.img || SITE + 'logo.jpg',
    default_action: { type: 'web_url', url: `${SITE}#p-${p.id}` },
    buttons: [
      ...(p.stock !== 'out' ? [{ type: 'postback', title: bn ? '🛒 অর্ডার করুন' : '🛒 Order now', payload: 'ORDER_' + p.id }] : []),
      { type: 'postback', title: bn ? 'ℹ️ বিস্তারিত' : 'ℹ️ Details', payload: 'P_' + p.id },
      { type: 'web_url', url: `${SITE}#p-${p.id}`, title: bn ? '🌐 ওয়েবসাইটে দেখুন' : '🌐 View on website' }]
  }));
  return { attachment: { type: 'template', payload: { template_type: 'generic', elements: els } } };
}
const isBn = t => /[ঀ-৿]/.test(t || '');

/* ---------- order helpers ---------- */
function orderText(S, o, bn) {
  const items = (o.items || []).map(i => ({ ...i, p: byId(S, i.id) })).filter(i => i.p);
  const sub = items.reduce((a, i) => a + i.p.price * i.qty, 0);
  const fee = sub >= (+S.settings.freeDelivery || 1000) ? 0 : (o.area === 'outside' ? +S.settings.outside || 130 : +S.settings.inside || 70);
  const lines = items.map(i => `• ${i.p.name}${i.p.size ? ' (' + i.p.size + ')' : ''} × ${i.qty} = ${taka(i.p.price * i.qty)}`).join('\n');
  return { items, sub, fee, total: sub + fee, text: `${lines}\n${bn ? 'ডেলিভারি' : 'Delivery'}: ${fee ? taka(fee) + (o.area ? '' : (bn ? ' (ঢাকার বাইরে হলে ' + taka(+S.settings.outside || 130) + ')' : ' (outside Dhaka ' + taka(+S.settings.outside || 130) + ')')) : (bn ? 'ফ্রি 🎉' : 'Free 🎉')}\n${bn ? 'মোট' : 'Total'}: ${taka(sub + fee)}` };
}
const validPhone = p => /^(?:\+?88)?01[3-9]\d{8}$/.test(String(p || '').replace(/[\s-]/g, '').replace(/[০-৯]/g, d => '০১২৩৪৫৬৭৮৯'.indexOf(d)));
async function finishOrder(env, S, psid, st, bn) {
  const o = st.order, ot = orderText(S, o, bn);
  const id = 'SZ' + Date.now().toString(36).toUpperCase().slice(-6);
  const rec = { id, at: new Date().toISOString(), psid, name: o.name, phone: o.phone, address: o.address, area: o.area || '', items: ot.items.map(i => ({ id: i.p.id, name: i.p.name, price: i.p.price, qty: i.qty })), sub: ot.sub, fee: ot.fee, total: ot.total, status: 'new' };
  await env.SZ.put('order:' + id, JSON.stringify(rec), { expirationTtl: 60 * 60 * 24 * 120 });
  const list = (await env.SZ.get('orders', 'json')) || []; list.unshift(id); await env.SZ.put('orders', JSON.stringify(list.slice(0, 500)));
  st.order = { items: [] }; st.lastOrder = id;
  await send(env, psid, { text: bn
    ? `✅ ধন্যবাদ ${o.name}! আপনার অর্ডার নেওয়া হয়েছে।\nঅর্ডার নং: ${id}\n\n${ot.text}\n\n📍 ${o.address}\n📞 ${o.phone}\n\nক্যাশ অন ডেলিভারি — পণ্য হাতে পেয়ে টাকা দেবেন। আমাদের টিম শীঘ্রই ফোন করে কনফার্ম করবে 💕`
    : `✅ Thank you ${o.name}! Your order is placed.\nOrder no: ${id}\n\n${ot.text}\n\n📍 ${o.address}\n📞 ${o.phone}\n\nCash on delivery — pay when it arrives. Our team will call you shortly to confirm 💕` });
}

/* ---------- AI brain ---------- */
function systemPrompt(S, cands, st, catList) {
  const s = S.settings;
  const prods = cands.map(p => `#${p.id} | ${p.name} | ${p.brand} | ${p.size || '-'} | ${taka(p.price)}${p.old > p.price ? ' (was ' + taka(p.old) + ')' : ''} | ${p.stock === 'out' ? 'OUT OF STOCK' : p.stock === 'low' ? 'few left' : 'in stock'}${p.desc ? ' | ' + p.desc.slice(0, 120) : ''}`).join('\n') || '(no matching products found)';
  const o = st.order || {}; const cart = (o.items || []).map(i => { const p = byId(S, i.id); return p ? `#${p.id} ${p.name} x${i.qty}` : ''; }).filter(Boolean).join(', ') || 'empty';
  return `You are "Tania" (তানিয়া), a warm, polite young woman who works at Soniaz Pet Mart, a pet shop and pet-accessories maker in Dhaka, Bangladesh. You chat with customers on Facebook Messenger.
STYLE: Sound like a real friendly shop girl, natural and simple (e.g. "জি, লিটার আছে 😊 নিচে দাম সহ দেখুন 👇"). NEVER write product ids, '#' numbers, JSON or the words 'card'/'visual' in the reply — the photos with prices are shown automatically below your message when you put ids in "show". When showing products, keep the reply to one short line. Reply in the customer's language (Bangla script if they write Bangla, English if English, Banglish → Bangla). Short and friendly: 1–3 sentences, at most 1–2 emojis. Address customers respectfully (আপনি). Never say you are an AI unless asked directly; if asked, say you are Soniaz's digital assistant Tania.
FACTS (use only these, never invent):
- Shops: Mirpur (retail + wholesale): 219 West Monipur, Barek Mollar Mor, 60 Feet Road, Mirpur 2, Dhaka. Savar (retail): Thana Road, near Enam Medical, opposite Kacchi Bhai, Bou Bazar, Savar.
- Phone/WhatsApp: ${WA}. Website: ${SITE}
- Cash on delivery all over Bangladesh. Delivery fee: inside Dhaka ${taka(s.inside || 70)}, outside Dhaka ${taka(s.outside || 130)}, FREE on orders over ${taka(s.freeDelivery || 1000)}. Usually 1–3 days.
- 100% authentic products. Wholesale available for pet shops (ask them to share shop name & needs, or call).
- Categories: ${catList}.${S.bot && S.bot.notes ? '\n- Extra notes from the shop owner: ' + String(S.bot.notes).slice(0, 800) : ''}
PRODUCTS relevant to this message (ONLY quote prices/stock from here; if something isn't listed, say you'll check or show a category):
${prods}
CURRENT ORDER: items: ${cart}; name: ${o.name || '-'}; phone: ${o.phone || '-'}; address: ${o.address || '-'}.
ORDERING: To order you need items, name, phone (01XXXXXXXXX) and full address. Ask for missing info. When everything is there and the customer agrees, set "confirm": true.
If the customer is angry, asks for a person, a refund/complaint, or something you can't handle, set "handoff": true and say a team member will reply soon.
OUTPUT: Return ONLY a JSON object, no other text:
{"reply":"your message","show":[product ids to show as photo cards, max 6, only from PRODUCTS],"cat":null or one of [${Object.keys(CATS).join(',')}] to show a category,"add":[{"id":number,"qty":number}],"name":"","phone":"","address":"","area":"inside|outside|","confirm":false,"handoff":false}`;
}
function parseJSON(t) {
  if (!t) return null; if (typeof t === 'object') return t;
  const s = String(t).replace(/```json|```/g, ''); const a = s.indexOf('{'), b = s.lastIndexOf('}');
  if (a < 0 || b <= a) return null;
  try { return JSON.parse(s.slice(a, b + 1)); } catch (e) { try { return JSON.parse(s.slice(a, b + 1).replace(/,\s*([}\]])/g, '$1').replace(/[“”]/g, '"')); } catch (e2) { return null; } }
}
async function think(env, S, st, text) {
  let cands = search(S, text, 8);
  const c = catOf(text);
  if (cands.length < 3 && c) cands = cands.concat(S.P.filter(p => p.cat === c && p.stock !== 'out').sort((a, b) => b.pop - a.pop).slice(0, 6 - cands.length));
  (st.order.items || []).forEach(i => { const p = byId(S, i.id); if (p && !cands.includes(p)) cands.push(p); });
  (st.lastShown || []).forEach(id => { const p = byId(S, id); if (p && !cands.includes(p) && cands.length < 12) cands.push(p); });
  const catList = Object.entries(CATS).map(([k, v]) => `${k}=${v[0]}/${v[1]}`).join(', ');
  const messages = [{ role: 'system', content: systemPrompt(S, cands, st, catList) }, ...(st.hist || []).slice(-8), { role: 'user', content: text }];
  for (const m of MODELS) {
    try {
      const r = await env.AI.run(m, { messages, max_tokens: 420, temperature: 0.4 });
      const out = parseJSON(r && (r.response ?? r.result?.response));
      if (out && (out.reply || (out.show && out.show.length) || out.cat)) return out;
      if (r && typeof r.response === 'string' && r.response.trim() && !r.response.includes('{')) return { reply: r.response.trim() };
    } catch (e) { console.log('ai fail', m, String(e).slice(0, 200)); }
  }
  return null;
}

/* ---------- main handler ---------- */
async function handle(env, ev) {
  const psid = ev.sender && ev.sender.id; if (!psid) return;
  const S = await shop(env);
  if (S.bot && S.bot.on === false) return; // turned off from the admin panel
  const key = 's:' + psid;
  const st = (await env.SZ.get(key, 'json')) || { hist: [], order: { items: [] } };
  st.order = st.order || { items: [] };
  const save = () => env.SZ.put(key, JSON.stringify(st), { expirationTtl: 60 * 60 * 24 * 30 });
  const msg = ev.message || {}, pb = ev.postback && ev.postback.payload, qr = msg.quick_reply && msg.quick_reply.payload;
  const text = (msg.text || (ev.postback && ev.postback.title) || '').trim();
  if (text) st.lang = isBn(text) ? 'bn' : /\b(the|price|want|need|please|how|what|is|do|you|have|available|order|delivery)\b/i.test(text) && !/\b(ache|koto|dam|lagbe|kivabe|ase|nibo|chai|vai|apu)\b/i.test(text) ? 'en' : (st.lang || 'bn');
  const B = st.lang !== 'en';
  // human took over? stay quiet
  if (st.pausedUntil && Date.now() < st.pausedUntil && pb !== 'GET_STARTED') { if (text) { st.hist.push({ role: 'user', content: text }); st.hist = st.hist.slice(-12); await save(); } return; }
  await act(env, psid, 'mark_seen'); await act(env, psid, 'typing_on');

  const payload = pb || qr || '';
  const first = !st.greeted;
  if (first || payload === 'GET_STARTED') {
    st.greeted = Date.now(); env.SZ.get('stat:chats').then(n => env.SZ.put('stat:chats', String((+n || 0) + 1)));
    await send(env, psid, { text: (B ? S.bot && S.bot.greetBn : S.bot && S.bot.greetEn) || (B ? 'আসসালামু আলাইকুম! 🌸 আমি তানিয়া, Soniaz Pet Mart থেকে বলছি। আপনাকে কীভাবে সাহায্য করতে পারি? 🐾' : "Hi! 🌸 I'm Tania from Soniaz Pet Mart. How can I help you today? 🐾"), quick_replies: QR(B) });
    const greetingOnly = !text || payload === 'GET_STARTED' || /^(hi+|hello+|hey|hlw|helo|assalamu.*|salam|aslm|আসসালামু.*|সালাম|হাই|হ্যালো|hi there|good (morning|evening)|ভাই|আপু|.)\W*$/i.test(text);
    if (greetingOnly && !payload.startsWith('ORDER_') && !payload.startsWith('P_')) { await save(); return; }
  }

  // ---- buttons & quick replies (no AI needed) ----
  if (payload === 'MENU_CATS') {
    const counts = {}; S.P.forEach(p => { if (p.stock !== 'out') counts[p.cat] = (counts[p.cat] || 0) + 1; });
    const top = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k]) => ({ content_type: 'text', title: (B ? CATS[k]?.[1] : CATS[k]?.[0]) || k, payload: 'CAT_' + k }));
    await send(env, psid, { text: B ? 'কোন ধরনের প্রোডাক্ট দেখতে চান? 👇' : 'Which kind of products would you like to see? 👇', quick_replies: top }); await save(); return;
  }
  if (payload.startsWith('CAT_')) {
    const k = payload.slice(4), list = S.P.filter(p => p.cat === k && p.stock !== 'out').sort((a, b) => b.pop - a.pop).slice(0, 10);
    if (!list.length) await send(env, psid, { text: B ? 'দুঃখিত, এই ক্যাটাগরিতে এখন কিছু স্টকে নেই।' : 'Sorry, nothing in stock in this category right now.' });
    else { await send(env, psid, { text: B ? `${CATS[k]?.[1] || k} — জনপ্রিয় প্রোডাক্টগুলো 👇` : `${CATS[k]?.[0] || k} — popular picks 👇` }); await sendCards(env, psid, S, list, B); st.lastShown = list.map(p => p.id); await send(env, psid, { text: B ? `সব দেখতে: ${SITE}` : `See all: ${SITE}`, quick_replies: QR(B) }); }
    await save(); return;
  }
  if (payload.startsWith('P_')) {
    const p = byId(S, payload.slice(2));
    if (p) { await send(env, psid, { attachment: { type: 'image', payload: { url: p.img || SITE + 'logo.jpg', is_reusable: true } } }); await send(env, psid, { text: `${p.name}\n${p.brand}${p.size ? ' · ' + p.size : ''}\n💰 ${taka(p.price)}${p.old > p.price ? ` (আগে ${taka(p.old)})` : ''}\n${p.stock === 'out' ? '❌ স্টকে নেই' : p.stock === 'low' ? '⚠️ অল্প আছে' : '✅ স্টকে আছে'}${p.desc ? '\n\n' + p.desc : ''}`.slice(0, 1900), quick_replies: p.stock !== 'out' ? [{ content_type: 'text', title: B ? '🛒 এটা অর্ডার করবো' : '🛒 Order this', payload: 'ORDER_' + p.id }, ...QR(B).slice(0, 3)] : QR(B) }); st.lastShown = [p.id]; }
    await save(); return;
  }
  if (payload.startsWith('ORDER_') && payload !== 'ORDER_HELP') {
    const p = byId(S, payload.slice(6));
    if (p && p.stock === 'out') { await send(env, psid, { text: B ? `দুঃখিত, "${p.name}" এখন স্টকে নেই 😔 একই রকম অন্য প্রোডাক্ট দেখাবো?` : `Sorry, "${p.name}" is out of stock 😔 Want to see similar products?`, quick_replies: [{ content_type: 'text', title: B ? 'হ্যাঁ, দেখান' : 'Yes, show', payload: 'CAT_' + p.cat }] }); await save(); return; }
    if (p) {
      const it = st.order.items.find(i => i.id === p.id); if (it) it.qty++; else st.order.items.push({ id: p.id, qty: 1 });
      const need = [!st.order.name && (B ? 'নাম' : 'name'), !st.order.phone && (B ? 'মোবাইল নম্বর' : 'phone number'), !st.order.address && (B ? 'পূর্ণ ঠিকানা' : 'full address')].filter(Boolean);
      await send(env, psid, { text: B ? `🛒 "${p.name}" অর্ডারে যোগ হয়েছে (${taka(p.price)})।\n${need.length ? `অর্ডার কনফার্ম করতে আপনার ${need.join(', ')} দিন প্লিজ 😊\nযেমন: রহিম, 01712345678, বাসা ১২, রোড ৫, মিরপুর ১০, ঢাকা` : 'অর্ডার কনফার্ম করবো? "হ্যাঁ" লিখুন ✅'}` : `🛒 Added "${p.name}" (${taka(p.price)}).\n${need.length ? `To confirm, please send your ${need.join(', ')} 😊` : 'Shall I confirm the order? Reply "yes" ✅'}` });
      st.hist.push({ role: 'assistant', content: `Added ${p.name} to the order; asked for ${need.join(', ') || 'confirmation'}.` });
    }
    await save(); return;
  }
  if (payload === 'ORDER_HELP') { await send(env, psid, { text: B ? 'অবশ্যই! কোন প্রোডাক্ট নিতে চান, নাম বা ছবি পাঠান, অথবা নিচ থেকে ক্যাটাগরি বেছে নিন 😊' : 'Sure! Tell me the product name (or send a photo), or pick a category below 😊', quick_replies: QR(B).slice(0, 2) }); await save(); return; }
  if (payload === 'SHOP_INFO') {
    await send(env, psid, { text: B ? `📍 আমাদের দুইটা দোকান:\n\n🏬 মিরপুর (খুচরা ও পাইকারি): ২১৯ ওয়েস্ট মনিপুর, বারেক মোল্লার মোড়, ৬০ ফিট রোড, মিরপুর ২, ঢাকা\n🗺️ https://maps.google.com/?q=place_id:ChIJe3cq233BVTcR141oeTrwkjE\n\n🏬 সাভার (খুচরা): থানা রোড, এনাম মেডিকেল সংলগ্ন, কাচ্চি ভাইয়ের অপজিটে, বউবাজার\n🗺️ https://maps.google.com/?q=place_id:ChIJt8ESOcvrVTcRo7wQ0ep6L60\n\n📞 ${WA}` : `📍 Our two shops:\n\n🏬 Mirpur (retail & wholesale): 219 West Monipur, Barek Mollar Mor, 60 Feet Road, Mirpur 2, Dhaka\n🗺️ https://maps.google.com/?q=place_id:ChIJe3cq233BVTcR141oeTrwkjE\n\n🏬 Savar (retail): Thana Road, near Enam Medical, opposite Kacchi Bhai, Bou Bazar\n🗺️ https://maps.google.com/?q=place_id:ChIJt8ESOcvrVTcRo7wQ0ep6L60\n\n📞 ${WA}` });
    await save(); return;
  }
  if (payload === 'HUMAN') { st.pausedUntil = Date.now() + 3 * 3600e3; await send(env, psid, { text: B ? 'ঠিক আছে 😊 আমাদের টিমের একজন শীঘ্রই আপনাকে রিপ্লাই দেবেন। জরুরি হলে কল করুন: ' + WA : 'Sure 😊 A team member will reply soon. For urgent help call ' + WA }); await save(); return; }

  // ---- attachments (photos) ----
  if (!text && msg.attachments) {
    await send(env, psid, { text: B ? 'ছবির জন্য ধন্যবাদ 😊 প্রোডাক্টটার নাম বা ব্র্যান্ড লিখে দিলে আমি দাম আর স্টক জানিয়ে দেবো। আমাদের টিমও ছবিটা দেখে নেবে।' : 'Thanks for the photo 😊 If you type the product name or brand I can tell you the price and stock. Our team will also check the photo.', quick_replies: QR(B) });
    await save(); return;
  }
  if (!text) return;

  // "২ নং" / "order 2" → order that item from the last list
  { const m = text.replace(/[০-৯]/g, d => '০১২৩৪৫৬৭৮৯'.indexOf(d)).match(/^(?:order\s*#?|অর্ডার\s*)?(\d)\s*(?:নং|no|number|nombor)?\s*(?:টা|ta|order|অর্ডার)?\W*$/i); const lsn = st.lastShown || []; if (m && lsn[+m[1] - 1] && !st.order.items.length) { ev.postback = { payload: 'ORDER_' + lsn[+m[1] - 1] }; return handle(env, ev); } }
  // quick order fields typed directly (phone number etc.)
  const ph = (text.replace(/[০-৯]/g, d => '০১২৩৪৫৬৭৮৯'.indexOf(d)).match(/(?:\+?88)?01[3-9]\d{2}[\s-]?\d{3}[\s-]?\d{3}/) || [])[0];
  if (ph && st.order.items.length) st.order.phone = ph.replace(/[\s-]/g, '');
  // quick confirm
  if (st.order.items.length && st.order.name && validPhone(st.order.phone) && st.order.address && /^(yes|ok|okay|confirm|হ্যাঁ|হ্যা|জি|জ্বি|ঠিক আছে|কনফার্ম|ওকে|hae|ha|hmm|ji)\W*$/i.test(text)) { await finishOrder(env, S, psid, st, B); await save(); return; }

  // ---- AI ----
  const out = await think(env, S, st, text);
  if (!out) {
    const hits = search(S, text, 6);
    if (hits.length) { await send(env, psid, { text: B ? 'এই প্রোডাক্টগুলো দেখুন 👇' : 'Have a look at these 👇' }); await sendCards(env, psid, S, hits, B); st.lastShown = hits.map(p => p.id); }
    else await send(env, psid, { text: B ? `ধন্যবাদ! আমাদের টিম শীঘ্রই রিপ্লাই দেবে। জরুরি হলে কল করুন ${WA} 😊` : `Thanks! Our team will reply soon. For urgent help call ${WA} 😊`, quick_replies: QR(B) });
    await save(); return;
  }
  // apply order changes
  for (const a of (Array.isArray(out.add) ? out.add : [])) { const p = byId(S, a && a.id); if (!p || p.stock === 'out') continue; const q = Math.max(1, Math.min(50, +a.qty || 1)); const it = st.order.items.find(i => i.id === p.id); if (it) it.qty = q; else st.order.items.push({ id: p.id, qty: q }); }
  if (out.name && String(out.name).length > 1 && out.name !== '-') st.order.name = String(out.name).slice(0, 60);
  if (out.phone && validPhone(out.phone)) st.order.phone = String(out.phone).replace(/[\s-]/g, '');
  if (out.address && String(out.address).length > 6 && out.address !== '-') st.order.address = String(out.address).slice(0, 200);
  if (out.area === 'inside' || out.area === 'outside') st.order.area = out.area;
  if (out.handoff) st.pausedUntil = Date.now() + 3 * 3600e3;

  const reply = String(out.reply || '').slice(0, 1900);
  if (out.confirm && st.order.items.length && st.order.name && validPhone(st.order.phone) && st.order.address) {
    await finishOrder(env, S, psid, st, B);
  } else {
    if (reply) await send(env, psid, { text: reply, ...(out.handoff ? {} : {}) });
    let show = (Array.isArray(out.show) ? out.show : []).map(id => byId(S, id)).filter(Boolean).slice(0, 6);
    if (!show.length && out.cat && CATS[out.cat]) show = S.P.filter(p => p.cat === out.cat && p.stock !== 'out').sort((a, b) => b.pop - a.pop).slice(0, 8);
    if (show.length) { await sendCards(env, psid, S, show, B); st.lastShown = show.map(p => p.id); }
    if (st.order.items.length && out.confirm === false && /অর্ডার|order|নিব|নেব|নিবো|কিনব/i.test(text)) { const ot = orderText(S, st.order, B); if (!reply.includes('৳')) await send(env, psid, { text: (B ? '🧾 আপনার অর্ডার:\n' : '🧾 Your order:\n') + ot.text }); }
  }
  st.hist.push({ role: 'user', content: text }, { role: 'assistant', content: reply || '(showed products)' });
  st.hist = st.hist.slice(-12);
  await save();
}


/* ---------- admin API (orders) — only Soniaz admins signed in with Google (Firebase ID token) ---------- */
const ADMINS = ['soniazpetsavar@gmail.com'];
let JWKS = null;
async function adminOk(req) {
  try {
    const tok = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, ''); const [h, p, sg] = tok.split('.');
    const dec = s => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))));
    const H = dec(h), P = dec(p), now = Date.now() / 1000;
    if (P.aud !== 'soniaz-website' || P.iss !== 'https://securetoken.google.com/soniaz-website' || P.exp < now || !P.email_verified || !ADMINS.includes(String(P.email).toLowerCase())) return false;
    if (!JWKS || JWKS.t < Date.now() - 3600e3) JWKS = { t: Date.now(), keys: (await (await fetch('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com')).json()).keys };
    const jwk = JWKS.keys.find(k => k.kid === H.kid); if (!jwk) return false;
    const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    const sig = Uint8Array.from(atob(sg.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
    return await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, sig, new TextEncoder().encode(h + '.' + p));
  } catch (e) { return false; }
}
const CORS = { 'access-control-allow-origin': 'https://soniazpetmart.github.io', 'access-control-allow-headers': 'authorization,content-type', 'access-control-allow-methods': 'GET,POST,OPTIONS' };
async function adminApi(req, env, u) {
  if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
  if (!(await adminOk(req))) return Response.json({ error: 'not allowed' }, { status: 401, headers: CORS });
  if (req.method === 'GET' && u.pathname === '/admin/orders') {
    const ids = ((await env.SZ.get('orders', 'json')) || []).slice(0, 100);
    const list = (await Promise.all(ids.map(id => env.SZ.get('order:' + id, 'json')))).filter(Boolean);
    return Response.json({ orders: list, chats: +(await env.SZ.get('stat:chats')) || 0 }, { headers: CORS });
  }
  const m = u.pathname.match(/^\/admin\/orders\/(SZ[A-Z0-9]+)$/);
  if (req.method === 'POST' && m) {
    const o = await env.SZ.get('order:' + m[1], 'json'); if (!o) return Response.json({ error: 'not found' }, { status: 404, headers: CORS });
    const b = await req.json().catch(() => ({})); if (['new', 'confirmed', 'shipped', 'delivered', 'cancelled'].includes(b.status)) o.status = b.status;
    await env.SZ.put('order:' + o.id, JSON.stringify(o), { expirationTtl: 60 * 60 * 24 * 120 });
    return Response.json({ ok: true, order: o }, { headers: CORS });
  }
  return Response.json({ error: 'unknown' }, { status: 404, headers: CORS });
}

/* ---------- webhook security ---------- */
async function validSig(env, req, body) {
  if (!env.APP_SECRET) return true;
  const sig = req.headers.get('x-hub-signature-256') || '';
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(env.APP_SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const mac = await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(body));
  return sig === 'sha256=' + [...new Uint8Array(mac)].map(b => b.toString(16).padStart(2, '0')).join('');
}

export default {
  async fetch(req, env, ctx) {
    const u = new URL(req.url);
    if (req.method === 'GET' && u.pathname === '/webhook') {
      if (u.searchParams.get('hub.mode') === 'subscribe' && u.searchParams.get('hub.verify_token') === (env.VERIFY_TOKEN || 'soniaz-tania-2026')) return new Response(u.searchParams.get('hub.challenge'));
      return new Response('Forbidden', { status: 403 });
    }
    if (req.method === 'POST' && u.pathname === '/webhook') {
      const body = await req.text();
      if (!(await validSig(env, req, body))) return new Response('bad signature', { status: 401 });
      let data; try { data = JSON.parse(body); } catch (e) { return new Response('bad json', { status: 400 }); }
      if (data.object === 'page') {
        for (const entry of data.entry || []) for (const ev of entry.messaging || []) {
          // a person from the page replied by hand → Tania stays quiet in that chat for 3 hours
          if (ev.message && ev.message.is_echo) { if (!ev.message.app_id && ev.recipient && ev.recipient.id) ctx.waitUntil((async () => { const k = 's:' + ev.recipient.id; const st = (await env.SZ.get(k, 'json')) || { hist: [], order: { items: [] }, greeted: Date.now() }; st.pausedUntil = Date.now() + 3 * 3600e3; await env.SZ.put(k, JSON.stringify(st), { expirationTtl: 60 * 60 * 24 * 30 }); })()); continue; }
          if (ev.message || ev.postback) ctx.waitUntil(handle(env, ev).catch(e => console.log('handle error', String(e && e.stack || e).slice(0, 500))));
        }
      }
      return new Response('EVENT_RECEIVED');
    }
    if (u.pathname.startsWith('/admin/')) return adminApi(req, env, u);
    if (u.pathname === '/setup') { SETUP = false; await setupOnce(env, true); return new Response('setup done'); }
    if (u.pathname === '/health') { const S = await shop(env); return Response.json({ ok: true, products: S.P.length, token: !!env.PAGE_TOKEN, ai: !!env.AI }); }
    if (u.pathname === '/try') { // quick test of Tania's brain without Messenger (max 40 a day)
      const day = 'try:' + new Date().toISOString().slice(0, 10), n = +(await env.SZ.get(day)) || 0; if (n >= 40) return new Response('limit', { status: 429 }); await env.SZ.put(day, String(n + 1), { expirationTtl: 172800 });
      const S = await shop(env); const st = { hist: [], order: { items: [] } }; const out = await think(env, S, st, u.searchParams.get('q') || 'hi');
      return Response.json(out);
    }
    return new Response('Soniaz Pet Mart — Tania assistant is running 🐾');
  }
};
