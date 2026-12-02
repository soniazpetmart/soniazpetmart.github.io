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
Object.assign(SYN, { '🐱': 'cat', '🐈': 'cat', '😺': 'cat', '😸': 'cat', '🐶': 'dog', '🐕': 'dog', '🐟': 'fish', '🍗': 'chicken', '🐔': 'chicken', '🥩': 'meat', '🦴': 'treat', '🧶': 'toy', '🎾': 'ball', '🛏️': 'bed', '🛁': 'bath', '🧴': 'shampoo', '💊': 'health', '🥣': 'bowl', '🎀': 'collar', '👜': 'bag',
  'catnip': 'catnip', 'ক্যাটনিপ': 'catnip', 'katnip': 'catnip', 'মাছ': 'fish', 'মুরগি': 'chicken', 'চিকেন': 'chicken', 'টুনা': 'tuna', 'স্যামন': 'salmon', 'pouch': 'pouch', 'adult': 'adult', 'বড়': 'adult',
  'স্মার্টহার্ট': 'smartheart', 'রিফ্লেক্স': 'reflex', 'হুইস্কাস': 'whiskas', 'জঙ্গল': 'jungle', 'বায়োলাইন': 'bioline', 'প্রামি': 'pramy', 'রয়্যাল': 'royal', 'ক্যানিন': 'canin', 'মিও': 'me-o', 'meo': 'me-o', 'ড্রুলস': 'drools',
  'স্ক্র্যাচ': 'scratch', 'ট্রি': 'tree', 'হ্যামক': 'hammock', 'নেইল': 'nail', 'কাটার': 'clipper', 'লিস': 'leash', 'ঘন্টা': 'bell', 'বক্স': 'box', 'ট্রে': 'tray', 'স্কুপ': 'scoop', 'পানির': 'water', 'ফোয়ারা': 'fountain', 'ফিডার': 'feeder' });
const CATWORD = { treats: ['catnip', 'ক্যাটনিপ', 'treat', 'ট্রিট', 'স্ন্যাক'], food: ['food', 'খাবার', 'khabar'], litter: ['litter', 'লিটার', 'বালি'], toys: ['toy', 'খেলনা'], beds: ['bed', 'বেড', 'house'], groom: ['groom', 'গ্রুমিং', 'brush'], bath: ['bath', 'shampoo', 'শ্যাম্পু', 'গোসল'], health: ['health', 'vitamin', 'ওষুধ', 'ভিটামিন'], bowls: ['bowl', 'বাটি'], collar: ['collar', 'কলার', 'harness'], travel: ['carrier', 'bag', 'ব্যাগ', 'travel'], scratch: ['scratch', 'স্ক্র্যাচার'], dress: ['cloth', 'জামা'] };


/* ---------- storage: D1 (100k writes/day free) when bound, else KV ---------- */
let D1READY = false;
async function d1init(env) {
  if (D1READY || !env.DB) return; D1READY = true;
  await env.DB.batch([
    env.DB.prepare('CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT, exp INTEGER)'),
    env.DB.prepare('CREATE TABLE IF NOT EXISTS log (id INTEGER PRIMARY KEY AUTOINCREMENT, at INTEGER, kind TEXT, who TEXT, text TEXT, meta TEXT)'),
    env.DB.prepare('CREATE INDEX IF NOT EXISTS log_at ON log(at)')]);
}
function DB(env) {
  if (!env.DB) return env.SZ;
  return {
    async get(k, type) { await d1init(env); const r = await env.DB.prepare('SELECT v, exp FROM kv WHERE k=?').bind(k).first(); if (!r || (r.exp && r.exp < Date.now())) return null; if (type === 'json') { try { return JSON.parse(r.v); } catch (e) { return null; } } return r.v; },
    async put(k, v, o = {}) { await d1init(env); await env.DB.prepare('INSERT INTO kv (k, v, exp) VALUES (?, ?, ?) ON CONFLICT(k) DO UPDATE SET v=excluded.v, exp=excluded.exp').bind(k, String(v), o.expirationTtl ? Date.now() + o.expirationTtl * 1000 : null).run(); },
    async delete(k) { await d1init(env); await env.DB.prepare('DELETE FROM kv WHERE k=?').bind(k).run(); }
  };
}
/* activity log (shown in the admin panel "Robot & activity") */
async function log(env, kind, who, text, meta) {
  try {
    if (!env.DB) return; await d1init(env);
    await env.DB.prepare('INSERT INTO log (at, kind, who, text, meta) VALUES (?, ?, ?, ?, ?)').bind(Date.now(), kind, String(who || '').slice(0, 80), String(text || '').slice(0, 500), meta ? JSON.stringify(meta).slice(0, 1500) : null).run();
    if (Math.random() < 0.02) await env.DB.prepare('DELETE FROM log WHERE at < ?').bind(Date.now() - 45 * 864e5).run();
  } catch (e) { console.log('log fail', String(e)); }
}

let MEM = null; // in-memory product cache per isolate
async function shop(env) {
  if (MEM && Date.now() - MEM.t < 10 * 60e3) return MEM;
  let cached = await DB(env).get('shop:cache', 'json');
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
    await DB(env).put('shop:cache', JSON.stringify(MEM), { expirationTtl: 3600 });
  } catch (e) { if (cached && cached.P && cached.P.length) MEM = cached; else MEM = { t: 0, P: [], settings: { freeDelivery: 1000, inside: 70, outside: 130 } }; }
  return MEM;
}
const byId = (S, id) => S.P.find(p => p.id === +id);
const taka = n => '৳' + Number(n).toLocaleString('en-IN');

function search(S, q, n = 8) {
  const words = String(q).toLowerCase().replace(/[^\p{L}\p{N}\s.]/gu, ' ').split(/\s+/).filter(w => w.length > 1).map(w => SYN[w] || w);
  if (!words.length) return [];
  const scored = S.P.map(p => { let s = 0; for (const w of words) { if (p.key.includes(w)) s += w.length > 3 ? 3 : 1; if (p.brand.toLowerCase() === w) s += 4; } return { p, s: s ? s + (p.stock !== 'out' ? 1 : 0) + p.pop / 1000 : 0 }; });
  scored.forEach(x => { if (x.s && words.filter(w => w.length > 2).every(w => x.p.key.includes(w))) x.s += 5; });
  return scored.filter(x => x.s >= 3).sort((a, b) => b.s - a.s).slice(0, n).map(x => x.p);
}
function catOf(q) { const t = String(q).toLowerCase(); for (const [k, ws] of Object.entries(CATWORD)) if (ws.some(w => t.includes(w))) return k; return null; }

/* ---------- Messenger send helpers ---------- */
async function send(env, psid, message, extra = {}) {
  await setupOnce(env);
  if (message && message.text) await log(env, 'out', 'Tania', message.text.slice(0, 300), { psid });
  const r = await fetch(`${GRAPH}/me/messages?access_token=${env.PAGE_TOKEN}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ recipient: { id: psid }, messaging_type: 'RESPONSE', message, ...extra }) });
  if (!r.ok) { const t = (await r.text()).slice(0, 300); console.log('send fail', r.status, t); return false; }
  return true;
}
/* one-time page setup: allow our links/images inside Messenger, Get Started button, greeting */
let SETUP = false;
async function setupOnce(env, force) {
  if (SETUP && !force) return; SETUP = true;
  if (!force && await DB(env).get('setup:v2')) return;
  const r = await fetch(`${GRAPH}/me/messenger_profile?access_token=${env.PAGE_TOKEN}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({
    whitelisted_domains: ['https://soniazpetmart.github.io', 'https://meownest-website.pages.dev'],
    get_started: { payload: 'GET_STARTED' },
    greeting: [{ locale: 'default', text: 'আসসালামু আলাইকুম! 🌸 Soniaz Pet Mart-এ স্বাগতম। আমি তানিয়া — প্রোডাক্ট, দাম, অর্ডার সব কিছুতে সাহায্য করবো 🐾' }]
  }) });
  const t = await r.text(); console.log('setup', r.status, t.slice(0, 200));
  if (r.ok) await DB(env).put('setup:v2', '1');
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
  await DB(env).put('order:' + id, JSON.stringify(rec), { expirationTtl: 60 * 60 * 24 * 120 });
  const list = (await DB(env).get('orders', 'json')) || []; list.unshift(id); await DB(env).put('orders', JSON.stringify(list.slice(0, 500)));
  st.order = { items: [] }; st.lastOrder = id;
  await log(env, 'order', rec.name, `অর্ডার ${id} · ${taka(rec.total)} · ${rec.items.map(i => i.name + ' ×' + i.qty).join(', ')}`, { psid, id });
  await tgNotify(env, `🛒 <b>নতুন অর্ডার ${id}</b>\n👤 ${esc(rec.name)} · 📞 ${esc(rec.phone)}\n📍 ${esc(rec.address)}\n${rec.items.map(i => '• ' + esc(i.name) + ' ×' + i.qty + ' = ' + taka(i.price * i.qty)).join('\n')}\nডেলিভারি: ${taka(rec.fee)} · <b>মোট ${taka(rec.total)}</b>\n\nস্ট্যাটাস বদলাতে লিখুন: <code>অর্ডার ${id} confirmed</code>`, psid);
  await send(env, psid, { text: bn
    ? `✅ ধন্যবাদ ${o.name}! আপনার অর্ডার নেওয়া হয়েছে।\nঅর্ডার নং: ${id}\n\n${ot.text}\n\n📍 ${o.address}\n📞 ${o.phone}\n\nক্যাশ অন ডেলিভারি — পণ্য হাতে পেয়ে টাকা দেবেন। আমাদের টিম শীঘ্রই ফোন করে কনফার্ম করবে 💕`
    : `✅ Thank you ${o.name}! Your order is placed.\nOrder no: ${id}\n\n${ot.text}\n\n📍 ${o.address}\n📞 ${o.phone}\n\nCash on delivery — pay when it arrives. Our team will call you shortly to confirm 💕` });
}


/* ---------- photo understanding (free Workers AI vision) ---------- */
async function describePhoto(env, url) {
  try {
    const img = new Uint8Array(await (await fetch(url)).arrayBuffer());
    const r = await env.AI.run('@cf/llava-hf/llava-1.5-7b-hf', { image: [...img], prompt: 'This photo was sent to a pet shop. In one short sentence: what pet product is it (type, brand name and words written on the pack, flavour, size)? If it is a pet, say which animal.', max_tokens: 80 });
    return String(r && (r.description || r.response) || '').trim().slice(0, 300);
  } catch (e) { console.log('vision fail', String(e).slice(0, 200)); return ''; }
}

/* ---------- AI brain ---------- */
function systemPrompt(S, cands, st, catList) {
  const s = S.settings;
  const prods = cands.map(p => `#${p.id} | ${p.name} | ${p.brand} | ${p.size || '-'} | ${taka(p.price)}${p.old > p.price ? ' (was ' + taka(p.old) + ')' : ''} | ${p.stock === 'out' ? 'OUT OF STOCK' : p.stock === 'low' ? 'few left' : 'in stock'}${p.desc ? ' | ' + p.desc.slice(0, 120) : ''}`).join('\n') || '(no matching products found)';
  const o = st.order || {}; const cart = (o.items || []).map(i => { const p = byId(S, i.id); return p ? `#${p.id} ${p.name} x${i.qty}` : ''; }).filter(Boolean).join(', ') || 'empty';
  return `You are "Tania" (তানিয়া), a warm, polite young woman who works at Soniaz Pet Mart, a pet shop and pet-accessories maker in Dhaka, Bangladesh. You chat with customers on Facebook Messenger.
STYLE: Sound like a real friendly shop girl, natural and simple. Your reply must name exactly the thing the customer asked about (if they ask for catnip, talk about catnip — never mention a different product type). Pattern: "জি, <what they asked for> আছে 😊 নিচে দাম সহ দেখুন 👇". NEVER write product ids, '#' numbers, JSON or the words 'card'/'visual' in the reply — the photos with prices are shown automatically below your message when you put ids in "show". When showing products, keep the reply to one short line. Reply in the customer's language (Bangla script if they write Bangla, English if English, Banglish → Bangla). Short and friendly: 1–3 sentences, at most 1–2 emojis. Address customers respectfully (আপনি). Never say you are an AI unless asked directly; if asked, say you are Soniaz's digital assistant Tania.
FACTS (use only these, never invent):
- Shops: Mirpur (retail + wholesale): 219 West Monipur, Barek Mollar Mor, 60 Feet Road, Mirpur 2, Dhaka. Savar (retail): Thana Road, near Enam Medical, opposite Kacchi Bhai, Bou Bazar, Savar.
- Phone/WhatsApp: ${WA}. Website: ${SITE}
- Cash on delivery all over Bangladesh. Delivery fee: inside Dhaka ${taka(s.inside || 70)}, outside Dhaka ${taka(s.outside || 130)}, FREE on orders over ${taka(s.freeDelivery || 1000)}. Usually 1–3 days.
- If the customer sent a photo, its description is given in [brackets]; find the matching product(s) from PRODUCTS. Emojis like 🐱🐶🐟 mean cat/dog/fish. A 👍 means yes/ok.
- 100% authentic products. Wholesale available for pet shops (ask them to share shop name & needs, or call).
- Categories: ${catList}.${S.bot && S.bot.notes ? '\n- Extra notes from the shop owner: ' + String(S.bot.notes).slice(0, 800) : ''}
PRODUCTS relevant to this message (best match first; ONLY quote prices/stock from here; only put ids in "show" that really match what they asked; if nothing matches, say so politely and offer to check with the team):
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
  const st = (await DB(env).get(key, 'json')) || { hist: [], order: { items: [] } };
  st.order = st.order || { items: [] };
  const save = async () => { await DB(env).put(key, JSON.stringify(st), { expirationTtl: 60 * 60 * 24 * 30 }); await chatsTouch(env, psid, st); };
  const msg = ev.message || {}, pb = ev.postback && ev.postback.payload, qr = msg.quick_reply && msg.quick_reply.payload;
  const text = (msg.text || (ev.postback && ev.postback.title) || '').trim();
  if (text) st.lang = isBn(text) ? 'bn' : /\b(the|price|want|need|please|how|what|is|do|you|have|available|order|delivery)\b/i.test(text) && !/\b(ache|koto|dam|lagbe|kivabe|ase|nibo|chai|vai|apu)\b/i.test(text) ? 'en' : (st.lang || 'bn');
  const B = st.lang !== 'en';
  if (!st.name) { try { const pr = await (await fetch(`${GRAPH}/${psid}?fields=first_name,last_name&access_token=${env.PAGE_TOKEN}`)).json(); if (pr.first_name) st.name = (pr.first_name + ' ' + (pr.last_name || '')).trim(); } catch (e) {} }
  if (text && !msg._photo) await log(env, 'in', st.name || psid, text, { psid });
  st.last = Date.now(); if (text) st.lastText = text;
  // human took over? stay quiet
  if (st.pausedUntil && Date.now() < st.pausedUntil && pb !== 'GET_STARTED') { if (text) { st.hist.push({ role: 'user', content: text }); st.hist = st.hist.slice(-12); await save(); } return; }
  await act(env, psid, 'mark_seen'); await act(env, psid, 'typing_on');

  const payload = pb || qr || '';
  const first = !st.greeted;
  if (first || payload === 'GET_STARTED') {
    st.greeted = Date.now(); await DB(env).put('stat:chats', String((+(await DB(env).get('stat:chats')) || 0) + 1));
    await tgNotify(env, `💬 নতুন কাস্টমার: <b>${esc(st.name || 'Customer')}</b>\n“${esc((text || '(button)').slice(0, 200))}”\n\n↩️ এই মেসেজে রিপ্লাই দিলে কাস্টমারের কাছে চলে যাবে।`, psid);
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
  if (payload === 'HUMAN') { st.pausedUntil = Date.now() + 3 * 3600e3; await log(env, 'handoff', st.name || psid, 'wants a person', { psid }); await tgNotify(env, `🙋 <b>${esc(st.name || 'Customer')}</b> মানুষের সাথে কথা বলতে চান।\n↩️ রিপ্লাই দিলে কাস্টমারের কাছে যাবে।`, psid); await send(env, psid, { text: B ? 'ঠিক আছে 😊 আমাদের টিমের একজন শীঘ্রই আপনাকে রিপ্লাই দেবেন। জরুরি হলে কল করুন: ' + WA : 'Sure 😊 A team member will reply soon. For urgent help call ' + WA }); await save(); return; }

  // ---- attachments: 👍 sticker = yes, photos → vision model describes them ----
  if (!text && msg.attachments) {
    const a = msg.attachments[0] || {};
    if (msg.sticker_id || (a.payload && a.payload.sticker_id)) { ev.message = { text: B ? 'হ্যাঁ' : 'yes' }; return handle(env, ev); }
    if (a.type === 'image' && a.payload && a.payload.url) { const seen = await describePhoto(env, a.payload.url); if (seen) { await log(env, 'in', st.name || psid, '📷 photo: ' + seen, { psid }); await save(); ev.message = { text: `[customer sent a photo: ${seen}] ${B ? 'এটা আছে? দাম কত?' : 'Do you have this? Price?'}`, _photo: 1 }; return handle(env, ev); } }
  }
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
  if (out.handoff) { st.pausedUntil = Date.now() + 3 * 3600e3; await log(env, 'handoff', st.name || psid, text, { psid }); await tgNotify(env, `🙋 <b>${esc(st.name || 'Customer')}</b> মানুষের সাথে কথা বলতে চান:\n“${esc(text.slice(0, 300))}”\n\n↩️ রিপ্লাই দিলে কাস্টমারের কাছে যাবে।`, psid); }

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



/* =====================================================================
   OWNER ROBOT — Telegram control + admin-panel API
   - Owner proves identity by sharing the Telegram contact for 01316820107
   - "Robot" = exact commands (always work); "AI" = free-text Bangla/English → same actions
   - Writes shop changes to Firestore as the admin (linked once from the admin panel)
   ===================================================================== */
const SELF = 'https://tania.soniazpetsavar.workers.dev';
const OWNER_PHONE = '1316820107';
const FB_KEY = 'AIzaSyAoRWHFgCJQzgvgEtQrI9-Z-PxnXHaEbMI';
const FSDOC = 'https://firestore.googleapis.com/v1/projects/soniaz-website/databases/(default)/documents';
const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const bnNum = s => String(s).replace(/[০-৯]/g, d => '০১২৩৪৫৬৭৮৯'.indexOf(d));

async function chatsTouch(env, psid, st) {
  try {
    const L = (await DB(env).get('chats', 'json')) || [];
    const i = L.findIndex(c => c.psid === psid); const row = { psid, name: st.name || 'Customer', last: st.last || Date.now(), text: String(st.lastText || '').slice(0, 120), paused: !!(st.pausedUntil && st.pausedUntil > Date.now()), order: st.lastOrder || '' };
    if (i >= 0) L.splice(i, 1); L.unshift(row); await DB(env).put('chats', JSON.stringify(L.slice(0, 80)));
  } catch (e) {}
}

/* ---------- Telegram ---------- */
async function tgToken(env) { return env.TG_TOKEN || await DB(env).get('tg:token'); }
async function tg(env, method, body) {
  const t = await tgToken(env); if (!t) return null;
  const r = await fetch(`https://api.telegram.org/bot${t}/${method}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({})); if (!j.ok) console.log('tg fail', method, JSON.stringify(j).slice(0, 200)); return j;
}
async function tgSay(env, chat, html, extra = {}) { return tg(env, 'sendMessage', { chat_id: chat, text: String(html).slice(0, 4000), parse_mode: 'HTML', disable_web_page_preview: true, ...extra }); }
async function tgNotify(env, html, psid) {
  try {
    const owner = await DB(env).get('tg:owner'); if (!owner) return;
    const j = await tgSay(env, owner, html);
    if (psid && j && j.ok) await DB(env).put('tgmap:' + j.result.message_id, psid, { expirationTtl: 60 * 60 * 24 * 7 });
  } catch (e) {}
}

/* ---------- Firestore writes as the admin (refresh token linked from the admin panel) ---------- */
let IDT = null;
async function fbToken(env) {
  if (IDT && IDT.exp > Date.now() + 60e3) return IDT.t;
  const rt = await DB(env).get('fb:refresh'); if (!rt) throw new Error('NOT_LINKED');
  const r = await fetch(`https://securetoken.googleapis.com/v1/token?key=${FB_KEY}`, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: 'grant_type=refresh_token&refresh_token=' + encodeURIComponent(rt) });
  const j = await r.json(); if (!j.id_token) throw new Error('LINK_EXPIRED');
  if (j.refresh_token && j.refresh_token !== rt) await DB(env).put('fb:refresh', j.refresh_token);
  IDT = { t: j.id_token, exp: Date.now() + (+j.expires_in || 3600) * 1000 }; return IDT.t;
}
async function fsLoad(env) {
  const t = await fbToken(env);
  const j = await (await fetch(`${FSDOC}/shop/data`, { headers: { authorization: 'Bearer ' + t } })).json();
  const raw = j.fields && j.fields.json && j.fields.json.stringValue;
  const D = raw ? JSON.parse(raw) : {}; D.products = D.products || {}; D.added = D.added || []; D.slides = D.slides || []; D.settings = D.settings || {}; return D;
}
async function fsSave(env, D) {
  const t = await fbToken(env); D.updated = new Date().toISOString();
  const r = await fetch(`${FSDOC}/shop/data?updateMask.fieldPaths=json&updateMask.fieldPaths=updated`, { method: 'PATCH', headers: { authorization: 'Bearer ' + t, 'content-type': 'application/json' }, body: JSON.stringify({ fields: { json: { stringValue: JSON.stringify(D) }, updated: { timestampValue: D.updated } } }) });
  if (!r.ok) throw new Error('SAVE_FAILED ' + r.status + ' ' + (await r.text()).slice(0, 120));
  MEM = null; try { const c = await DB(env).get('shop:cache', 'json'); if (c) { c.t = 0; await DB(env).put('shop:cache', JSON.stringify(c), { expirationTtl: 3600 }); } } catch (e) {}
}
async function fsImage(env, id, dataUrl) {
  const t = await fbToken(env);
  const r = await fetch(`${FSDOC}/images/${id}?updateMask.fieldPaths=d`, { method: 'PATCH', headers: { authorization: 'Bearer ' + t, 'content-type': 'application/json' }, body: JSON.stringify({ fields: { d: { stringValue: dataUrl } } }) });
  if (!r.ok) throw new Error('IMG_FAILED ' + r.status);
}
async function patchProducts(env, ids, fn, who, what) {
  const D = await fsLoad(env), S = await shop(env); const done = [];
  for (const id of ids) {
    const p = byId(S, id) || D.added.find(a => +a.id === +id); if (!p) continue;
    const patch = fn(p); const own = D.added.find(a => +a.id === +id);
    if (own) Object.assign(own, patch); else D.products[id] = { ...(D.products[id] || {}), ...patch };
    done.push(p);
  }
  if (!done.length) return [];
  await fsSave(env, D); await log(env, 'change', who, what + ': ' + done.map(p => p.name).join(', ').slice(0, 300), { ids });
  return done;
}

/* ---------- the actions both the robot and the AI use ---------- */
const STOCKW = { in: 'in', low: 'low', out: 'out', 'ইন': 'in', 'আছে': 'in', 'আউট': 'out', 'নাই': 'out', 'নেই': 'out', 'শেষ': 'out', 'কম': 'low', 'অল্প': 'low' };
function findP(S, q) { q = bnNum(String(q || '').trim()); if (/^#?\d{1,7}$/.test(q)) { const p = byId(S, q.replace('#', '')); return p ? [p] : []; } return search(S, q, 6).concat(S.P.filter(p => p.name.toLowerCase().includes(q.toLowerCase()))).filter((p, i, a) => a.indexOf(p) === i).slice(0, 6); }
const pLine = p => `#${p.id} ${esc(p.name)}${p.size ? ' (' + esc(p.size) + ')' : ''} — ${taka(p.price)} · ${p.stock === 'out' ? '❌ out' : p.stock === 'low' ? '⚠️ low' : '✅ in'}`;
async function runAction(env, a, who) {
  const S = await shop(env); const act = String(a.action || '').toLowerCase();
  const pick = () => { const L = findP(S, a.id || a.query); return L; };
  const many = L => `একাধিক প্রোডাক্ট মিলেছে, কোনটা? আইডি দিয়ে আবার বলুন (যেমন <code>/stock ${L[0].id} out</code>):\n` + L.map(pLine).join('\n');
  if (act === 'find' || act === 'price_check') { const L = pick(); return L.length ? '🔎 ' + L.map(pLine).join('\n') : 'কিছু পাওয়া যায়নি 😕'; }
  if (act === 'stock') {
    const v = STOCKW[String(a.value || '').toLowerCase()] || STOCKW[a.value]; if (!v) return 'স্টক কী হবে? in / low / out';
    const L = pick(); if (!L.length) return 'প্রোডাক্ট পাওয়া যায়নি 😕'; if (L.length > 1 && !a.all) return many(L);
    const d = await patchProducts(env, [L[0].id], () => ({ stock: v }), who, 'stock → ' + v); return d.length ? `✅ স্টক বদলানো হয়েছে (${v}):\n${pLine({ ...d[0], stock: v })}` : 'হয়নি 😕';
  }
  if (act === 'price') {
    const n = +bnNum(a.value); if (!(n > 0)) return 'নতুন দাম কত?'; const L = pick(); if (!L.length) return 'প্রোডাক্ট পাওয়া যায়নি 😕'; if (L.length > 1) return many(L);
    const d = await patchProducts(env, [L[0].id], p => ({ price: n, ...(p.old && p.old <= n ? { old: 0 } : {}) }), who, 'price → ' + n); return d.length ? `✅ দাম বদলানো হয়েছে:\n${pLine({ ...d[0], price: n })}` : 'হয়নি 😕';
  }
  if (act === 'offer') {
    const pct = +bnNum(a.value); const L = pick(); if (!L.length) return 'প্রোডাক্ট পাওয়া যায়নি 😕'; if (L.length > 1) return many(L); const p = L[0];
    if (!(pct > 0)) { const base = p.old > p.price ? p.old : p.price; await patchProducts(env, [p.id], () => ({ price: base, old: 0 }), who, 'offer ended'); return `✅ অফার শেষ: ${esc(p.name)} এখন ${taka(base)}`; }
    const base = p.old > p.price ? p.old : p.price, np = Math.round(base * (100 - pct) / 100);
    await patchProducts(env, [p.id], () => ({ price: np, old: base }), who, 'offer ' + pct + '%'); return `✅ ${pct}% অফার: ${esc(p.name)} — ${taka(base)} → <b>${taka(np)}</b>`;
  }
  if (act === 'hide' || act === 'show') { const L = pick(); if (!L.length) return 'প্রোডাক্ট পাওয়া যায়নি 😕'; if (L.length > 1) return many(L); await patchProducts(env, [L[0].id], () => ({ hidden: act === 'hide' }), who, act); return `✅ ${act === 'hide' ? 'লুকানো হয়েছে' : 'আবার দেখা যাবে'}: ${esc(L[0].name)}`; }
  if (act === 'bot') {
    const on = /on|চালু|start|অন/i.test(String(a.value)); const D = await fsLoad(env); D.bot = { ...(D.bot || {}), on }; await fsSave(env, D); await log(env, 'change', who, 'Tania ' + (on ? 'ON' : 'OFF'));
    return on ? '✅ তানিয়া চালু — কাস্টমারদের রিপ্লাই দেবে।' : '⏸ তানিয়া বন্ধ — কাস্টমাররা শুধু আপনাদের রিপ্লাই পাবে।';
  }
  if (act === 'orders') {
    const ids = ((await DB(env).get('orders', 'json')) || []).slice(0, 8); const L = (await Promise.all(ids.map(i => DB(env).get('order:' + i, 'json')))).filter(Boolean);
    return L.length ? '🧾 শেষ অর্ডারগুলো:\n' + L.map(o => `<b>${o.id}</b> · ${esc(o.name)} · ${taka(o.total)} · ${o.status}`).join('\n') : 'এখনো কোনো অর্ডার নেই।';
  }
  if (act === 'order_status') {
    const id = String(a.id || a.query || '').toUpperCase().match(/SZ[A-Z0-9]+/); const v = String(a.value || '').toLowerCase();
    const map = { confirm: 'confirmed', confirmed: 'confirmed', 'কনফার্ম': 'confirmed', ship: 'shipped', shipped: 'shipped', 'পাঠানো': 'shipped', deliver: 'delivered', delivered: 'delivered', 'ডেলিভারি': 'delivered', cancel: 'cancelled', cancelled: 'cancelled', 'বাতিল': 'cancelled' };
    const st = Object.entries(map).find(([k]) => v.includes(k)); if (!id || !st) return 'যেমন লিখুন: <code>অর্ডার SZ12AB confirmed</code>';
    const o = await DB(env).get('order:' + id[0], 'json'); if (!o) return 'অর্ডার পাওয়া যায়নি'; o.status = st[1]; await DB(env).put('order:' + o.id, JSON.stringify(o), { expirationTtl: 60 * 60 * 24 * 120 }); await log(env, 'change', who, `order ${o.id} → ${o.status}`);
    if (o.psid && a.notify !== false) { const msgs = { confirmed: '✅ আপনার অর্ডার ' + o.id + ' কনফার্ম হয়েছে! শীঘ্রই পাঠানো হবে 💕', shipped: '🚚 আপনার অর্ডার ' + o.id + ' পাঠানো হয়েছে। ১-৩ দিনের মধ্যে পৌঁছে যাবে।', delivered: '🎉 আপনার অর্ডার ' + o.id + ' ডেলিভারি হয়েছে। Soniaz Pet Mart থেকে কেনার জন্য ধন্যবাদ!', cancelled: 'আপনার অর্ডার ' + o.id + ' বাতিল করা হয়েছে। কোনো প্রশ্ন থাকলে জানাবেন।' }; await send(env, o.psid, { text: msgs[o.status] }); }
    return `✅ ${o.id} → ${o.status} (কাস্টমারকেও জানানো হয়েছে)`;
  }
  if (act === 'reply') {
    const psid = a.psid; if (!psid || !a.value) return 'কাকে কী লিখবো?';
    const ok = await send(env, psid, { text: String(a.value) }); const k = 's:' + psid; const st = (await DB(env).get(k, 'json')) || { hist: [], order: { items: [] }, greeted: Date.now() }; st.pausedUntil = Date.now() + 3 * 3600e3; st.hist = (st.hist || []).concat({ role: 'assistant', content: String(a.value) }).slice(-12); await DB(env).put(k, JSON.stringify(st), { expirationTtl: 60 * 60 * 24 * 30 });
    await log(env, 'human', who, String(a.value), { psid }); return ok ? '✅ কাস্টমারকে পাঠানো হয়েছে (তানিয়া ৩ ঘণ্টা এই চ্যাটে চুপ থাকবে)।' : '⚠️ পাঠানো যায়নি — হয়তো ২৪ ঘণ্টার বেশি আগের চ্যাট।';
  }
  if (act === 'stats') {
    const day = Date.now() - 864e5; let inC = 0, outC = 0, ord = 0;
    if (env.DB) { const r = await env.DB.prepare('SELECT kind, COUNT(*) n FROM log WHERE at > ? GROUP BY kind').bind(day).all(); (r.results || []).forEach(x => { if (x.kind === 'in') inC = x.n; if (x.kind === 'out') outC = x.n; if (x.kind === 'order') ord = x.n; }); }
    return `📊 গত ২৪ ঘণ্টা:\n💬 কাস্টমার মেসেজ: ${inC}\n🤖 তানিয়ার রিপ্লাই: ${outC}\n🛒 অর্ডার: ${ord}\n👥 মোট কাস্টমার: ${(await DB(env).get('stat:chats')) || 0}\n📦 প্রোডাক্ট: ${S.P.length} (স্টক আউট ${S.P.filter(p => p.stock === 'out').length})`;
  }
  if (act === 'chat' || act === 'none') return a.reply || 'বুঝতে পারিনি 😅 /help লিখে দেখুন।';
  return a.reply || 'বুঝতে পারিনি 😅 /help লিখে দেখুন।';
}

const HELP = `🤖 <b>Soniaz রোবট</b> — মুখের কথায় বা কমান্ডে বলুন:
• <code>স্টক আউট smartheart 1.2kg</code> · <code>/stock 512 in</code>
• <code>দাম 512 650</code> · <code>/price reflex 400</code>
• <code>অফার 512 10%</code> (অফার শেষ: <code>অফার 512 0</code>)
• <code>খুঁজুন catnip</code> · <code>/find whiskas</code>
• <code>লুকাও 512</code> / <code>দেখাও 512</code>
• <code>অর্ডার</code> · <code>অর্ডার SZ12AB confirmed / shipped / delivered / cancelled</code>
• <code>তানিয়া বন্ধ</code> / <code>তানিয়া চালু</code>
• <code>রিপোর্ট</code> — আজকের হিসাব
• ছবি পাঠিয়ে ক্যাপশনে প্রোডাক্ট লিখুন (যেমন <code>512</code>) → ছবি বদলে যাবে
• কাস্টমারের নোটিফিকেশনে <b>রিপ্লাই</b> দিলে সরাসরি কাস্টমারের কাছে যাবে
যেকোনো কথা সাধারণ ভাষাতেও বলতে পারেন 🙂`;

/* robot: exact patterns (works even when AI is down) */
function robot(text) {
  const t = bnNum(text.trim()); let m;
  if (/^\/?(start|help|হেল্প|সাহায্য)$/i.test(t)) return { action: 'help' };
  if ((m = t.match(/^\/stock\s+(.+?)\s+(in|low|out)$/i))) return { action: 'stock', query: m[1], value: m[2] };
  if ((m = t.match(/^স্টক\s*(আউট|ইন|কম|অল্প|নাই|নেই|শেষ)\s+(.+)$/i))) return { action: 'stock', query: m[2], value: m[1] };
  if ((m = t.match(/^(.+?)\s+স্টক\s*(আউট|ইন|কম|অল্প|নাই|নেই|শেষ)$/i))) return { action: 'stock', query: m[1], value: m[2] };
  if ((m = t.match(/^(?:\/price|দাম)\s+(.+?)\s+(\d{2,6})$/i))) return { action: 'price', query: m[1], value: m[2] };
  if ((m = t.match(/^(?:\/offer|অফার)\s+(.+?)\s+(\d{1,2})\s*%?$/i))) return { action: 'offer', query: m[1], value: m[2] };
  if ((m = t.match(/^(?:\/find|খুঁজুন|খুজুন|find)\s+(.+)$/i))) return { action: 'find', query: m[1] };
  if ((m = t.match(/^(?:\/hide|লুকাও|লুকান)\s+(.+)$/i))) return { action: 'hide', query: m[1] };
  if ((m = t.match(/^(?:\/show|দেখাও|দেখান)\s+(.+)$/i))) return { action: 'show', query: m[1] };
  if ((m = t.match(/^(?:\/order|অর্ডার)\s+(SZ[A-Z0-9]+)\s+(\S+)$/i))) return { action: 'order_status', id: m[1], value: m[2] };
  if (/^\/?(orders|অর্ডার|অর্ডারগুলো)$/i.test(t)) return { action: 'orders' };
  if (/^\/?(stats|report|রিপোর্ট|হিসাব)$/i.test(t)) return { action: 'stats' };
  if ((m = t.match(/^(?:\/bot|তানিয়া|tania)\s+(on|off|চালু|বন্ধ)$/i))) return { action: 'bot', value: m[1] };
  return null;
}
async function ownerAI(env, text) {
  const sys = `You are the control robot of Soniaz Pet Mart (pet shop in Dhaka). The OWNER is talking to you on Telegram in Bangla, Banglish or English. Turn the message into ONE action as JSON only:
{"action":"stock|price|offer|find|hide|show|orders|order_status|bot|stats|chat","query":"product name or id","id":"","value":"","reply":"short friendly Bangla reply if action is chat"}
- stock: value in|low|out ("স্টক আউট/শেষ/নাই"=out, "এসেছে/আছে/ইন"=in, "কম"=low)
- price: value = new price number. offer: value = percent (0 = end offer)
- order_status: id = order id like SZ12AB, value confirmed|shipped|delivered|cancelled
- bot: value on|off (turn Tania the Messenger assistant on/off)
- chat: anything else (questions, greetings) — answer briefly in "reply".`;
  for (const m of MODELS) { try { const r = await env.AI.run(m, { messages: [{ role: 'system', content: sys }, { role: 'user', content: text }], max_tokens: 200, temperature: 0.1 }); const o = parseJSON(r && r.response); if (o && o.action) return o; } catch (e) {} }
  return null;
}
async function tgPhoto(env, msg) {
  const S = await shop(env); const L = findP(S, msg.caption || ''); const chat = msg.chat.id;
  if (!msg.caption) return tgSay(env, chat, 'ছবির নিচে ক্যাপশনে প্রোডাক্টের আইডি বা নাম লিখে পাঠান (যেমন <code>512</code>)।');
  if (!L.length) return tgSay(env, chat, 'প্রোডাক্ট পাওয়া যায়নি 😕'); if (L.length > 1) return tgSay(env, chat, 'কোনটা? আইডি দিয়ে ক্যাপশন লিখুন:\n' + L.map(pLine).join('\n'));
  const ph = msg.photo.filter(p => p.width <= 900).pop() || msg.photo[0];
  const f = await tg(env, 'getFile', { file_id: ph.file_id }); const tok = await tgToken(env);
  const buf = new Uint8Array(await (await fetch(`https://api.telegram.org/file/bot${tok}/${f.result.file_path}`)).arrayBuffer());
  let b = ''; for (let i = 0; i < buf.length; i += 8192) b += String.fromCharCode(...buf.subarray(i, i + 8192));
  const id = Date.now().toString(36) + '-tg' + L[0].id; await fsImage(env, id, 'data:image/jpeg;base64,' + btoa(b));
  await patchProducts(env, [L[0].id], () => ({ img: 'fsimg:' + id }), 'Owner (Telegram)', 'photo changed');
  return tgSay(env, chat, `✅ ছবি বদলানো হয়েছে: ${esc(L[0].name)}`);
}
async function tgUpdate(env, u) {
  const msg = u.message; if (!msg || !msg.chat) return; const chat = msg.chat.id; const owner = await DB(env).get('tg:owner');
  if (msg.contact) {
    const ph = String(msg.contact.phone_number || '').replace(/\D/g, '');
    if (msg.contact.user_id === msg.from.id && ph.endsWith(OWNER_PHONE)) { await DB(env).put('tg:owner', String(chat)); await log(env, 'robot', 'Telegram', 'Owner connected'); return tgSay(env, chat, '✅ আপনি মালিক হিসেবে যুক্ত হয়েছেন! এখন থেকে নতুন অর্ডার আর কাস্টমারের মেসেজ এখানে আসবে।\n\n' + HELP, { reply_markup: { remove_keyboard: true } }); }
    return tgSay(env, chat, '❌ এই নম্বরটা মালিকের নয়।');
  }
  if (String(chat) !== String(owner)) {
    return tgSay(env, chat, '🔒 এটা Soniaz Pet Mart-এর প্রাইভেট রোবট। মালিক হলে নিচের বোতাম চেপে নম্বর শেয়ার করুন।', { reply_markup: { keyboard: [[{ text: '📱 আমার নম্বর শেয়ার করুন', request_contact: true }]], resize_keyboard: true, one_time_keyboard: true } });
  }
  try {
    if (msg.photo) return await tgPhoto(env, msg);
    const text = String(msg.text || '').trim(); if (!text) return;
    if (msg.reply_to_message) { const psid = await DB(env).get('tgmap:' + msg.reply_to_message.message_id); if (psid) return tgSay(env, chat, await runAction(env, { action: 'reply', psid, value: text }, 'Owner (Telegram)')); }
    await log(env, 'robot', 'Owner (Telegram)', text);
    let a = robot(text), via = 'robot';
    if (!a) { a = await ownerAI(env, text); via = 'ai'; }
    if (!a) return tgSay(env, chat, 'বুঝতে পারিনি 😅 AI এখন ব্যস্ত, কমান্ড দিয়ে বলুন:\n\n' + HELP);
    if (a.action === 'help') return tgSay(env, chat, HELP);
    const out = await runAction(env, a, 'Owner (Telegram' + (via === 'ai' ? ' · AI' : '') + ')');
    return tgSay(env, chat, out);
  } catch (e) {
    const m = String(e.message || e);
    return tgSay(env, chat, m.includes('NOT_LINKED') || m.includes('LINK_EXPIRED') ? '⚠️ ওয়েবসাইট বদলানোর অনুমতি নেই। অ্যাডমিন প্যানেল → <b>Robot</b> → "Connect robot to website" চাপুন।' : '⚠️ সমস্যা হয়েছে: ' + esc(m.slice(0, 200)));
  }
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
    const ids = ((await DB(env).get('orders', 'json')) || []).slice(0, 100);
    const list = (await Promise.all(ids.map(id => DB(env).get('order:' + id, 'json')))).filter(Boolean);
    return Response.json({ orders: list, chats: +(await DB(env).get('stat:chats')) || 0 }, { headers: CORS });
  }
  if (req.method === 'GET' && u.pathname === '/admin/overview') {
    const ids = ((await DB(env).get('orders', 'json')) || []).slice(0, 60);
    const orders = (await Promise.all(ids.map(id => DB(env).get('order:' + id, 'json')))).filter(Boolean);
    let logs = [], counts = {};
    if (env.DB) { await d1init(env); logs = ((await env.DB.prepare('SELECT id, at, kind, who, text, meta FROM log ORDER BY id DESC LIMIT 150').all()).results || []); ((await env.DB.prepare('SELECT kind, COUNT(*) n FROM log WHERE at > ? GROUP BY kind').bind(Date.now() - 864e5).all()).results || []).forEach(x => counts[x.kind] = x.n); }
    const S = await shop(env); const tgOwner = await DB(env).get('tg:owner'), tgBot = await DB(env).get('tg:name');
    return Response.json({ orders, logs, counts, chats: (await DB(env).get('chats', 'json')) || [], totalChats: +(await DB(env).get('stat:chats')) || 0, linked: !!(await DB(env).get('fb:refresh')), tg: { token: !!(await tgToken(env)), owner: !!tgOwner, bot: tgBot || '' }, botOn: !(S.bot && S.bot.on === false), page: !!env.PAGE_TOKEN, db: !!env.DB }, { headers: CORS });
  }
  if (req.method === 'POST' && u.pathname === '/admin/link') { const b = await req.json().catch(() => ({})); if (!b.refresh) return Response.json({ error: 'missing' }, { status: 400, headers: CORS }); await DB(env).put('fb:refresh', b.refresh); IDT = null; await log(env, 'robot', 'Admin panel', 'Robot connected to website'); return Response.json({ ok: true }, { headers: CORS }); }
  if (req.method === 'POST' && u.pathname === '/admin/tg') {
    const b = await req.json().catch(() => ({})); const tok = String(b.token || '').trim(); if (!/^\d+:[\w-]{30,}$/.test(tok)) return Response.json({ error: 'That does not look like a Telegram bot token.' }, { status: 400, headers: CORS });
    const me = await (await fetch(`https://api.telegram.org/bot${tok}/getMe`)).json(); if (!me.ok) return Response.json({ error: 'Telegram did not accept this token.' }, { status: 400, headers: CORS });
    const sec = [...crypto.getRandomValues(new Uint8Array(18))].map(x => x.toString(16).padStart(2, '0')).join('');
    await DB(env).put('tg:token', tok); await DB(env).put('tg:secret', sec); await DB(env).put('tg:name', me.result.username);
    const wh = await (await fetch(`https://api.telegram.org/bot${tok}/setWebhook`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ url: `${SELF}/tg/${sec}`, secret_token: sec, allowed_updates: ['message'] }) })).json();
    await log(env, 'robot', 'Admin panel', 'Telegram bot @' + me.result.username + ' connected');
    return Response.json({ ok: !!wh.ok, bot: me.result.username }, { headers: CORS });
  }
  if (req.method === 'POST' && u.pathname === '/admin/reply') { const b = await req.json().catch(() => ({})); const out = await runAction(env, { action: 'reply', psid: b.psid, value: b.text }, 'Admin panel'); return Response.json({ ok: out.startsWith('✅'), msg: out }, { headers: CORS }); }
  if (req.method === 'POST' && u.pathname === '/admin/resume') { const b = await req.json().catch(() => ({})); const k = 's:' + b.psid; const st = await DB(env).get(k, 'json'); if (st) { st.pausedUntil = 0; await DB(env).put(k, JSON.stringify(st), { expirationTtl: 60 * 60 * 24 * 30 }); await chatsTouch(env, b.psid, st); } return Response.json({ ok: true }, { headers: CORS }); }
  const m = u.pathname.match(/^\/admin\/orders\/(SZ[A-Z0-9]+)$/);
  if (req.method === 'POST' && m) {
    const o = await DB(env).get('order:' + m[1], 'json'); if (!o) return Response.json({ error: 'not found' }, { status: 404, headers: CORS });
    const b = await req.json().catch(() => ({}));
    if (['confirmed', 'shipped', 'delivered', 'cancelled'].includes(b.status)) { await runAction(env, { action: 'order_status', id: o.id, value: b.status, notify: b.notify !== false }, 'Admin panel'); }
    else if (b.status === 'new') { o.status = 'new'; await DB(env).put('order:' + o.id, JSON.stringify(o), { expirationTtl: 60 * 60 * 24 * 120 }); }
    return Response.json({ ok: true, order: await DB(env).get('order:' + o.id, 'json') }, { headers: CORS });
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
          if (ev.message && ev.message.is_echo) { if (!ev.message.app_id && ev.recipient && ev.recipient.id) ctx.waitUntil((async () => { await log(env, 'human', 'Page admin', ev.message.text || '(attachment)', { psid: ev.recipient.id }); const k = 's:' + ev.recipient.id; const st = (await DB(env).get(k, 'json')) || { hist: [], order: { items: [] }, greeted: Date.now() }; st.pausedUntil = Date.now() + 3 * 3600e3; await DB(env).put(k, JSON.stringify(st), { expirationTtl: 60 * 60 * 24 * 30 }); })()); continue; }
          if (ev.message || ev.postback) ctx.waitUntil(handle(env, ev).catch(e => console.log('handle error', String(e && e.stack || e).slice(0, 500))));
        }
      }
      return new Response('EVENT_RECEIVED');
    }
    if (u.pathname.startsWith('/admin/')) { try { return await adminApi(req, env, u); } catch (e) { return Response.json({ error: String(e.message || e).slice(0, 200) }, { status: 500, headers: CORS }); } }
    if (req.method === 'POST' && u.pathname.startsWith('/tg/')) {
      const sec = await DB(env).get('tg:secret');
      if (!sec || u.pathname !== '/tg/' + sec || req.headers.get('x-telegram-bot-api-secret-token') !== sec) return new Response('no', { status: 403 });
      const upd = await req.json().catch(() => null); if (upd) ctx.waitUntil(tgUpdate(env, upd).catch(e => console.log('tg error', String(e && e.stack || e).slice(0, 400))));
      return new Response('ok');
    }
    if (u.pathname === '/setup') { SETUP = false; await setupOnce(env, true); return new Response('setup done'); }
    if (u.pathname === '/health') { const S = await shop(env); return Response.json({ ok: true, products: S.P.length, token: !!env.PAGE_TOKEN, ai: !!env.AI }); }
    if (u.pathname === '/try') { // quick test of Tania's brain without Messenger (max 40 a day)
      const day = 'try:' + new Date().toISOString().slice(0, 10), n = +(await DB(env).get(day)) || 0; if (n >= 40) return new Response('limit', { status: 429 }); await DB(env).put(day, String(n + 1), { expirationTtl: 172800 });
      const S = await shop(env); const st = { hist: [], order: { items: [] } }; const out = await think(env, S, st, u.searchParams.get('q') || 'hi');
      return Response.json(out);
    }
    return new Response('Soniaz Pet Mart — Tania assistant is running 🐾');
  }
};
