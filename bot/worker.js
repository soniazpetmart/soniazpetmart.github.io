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
/* 2026-12-08: owner asked to switch the Messenger robot OFF completely — the team replies by hand. Set to false to bring Tania back. */
const TANIA_OFF = true;
let SETUP = false;
async function setupOnce(env, force) {
  if (TANIA_OFF) return;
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
async function think(env, S, st, text, extra) {
  let cands = search(S, text, 8);
  const c = catOf(text);
  if (cands.length < 3 && c) cands = cands.concat(S.P.filter(p => p.cat === c && p.stock !== 'out').sort((a, b) => b.pop - a.pop).slice(0, 6 - cands.length));
  (st.order.items || []).forEach(i => { const p = byId(S, i.id); if (p && !cands.includes(p)) cands.push(p); });
  (st.lastShown || []).forEach(id => { const p = byId(S, id); if (p && !cands.includes(p) && cands.length < 12) cands.push(p); });
  const catList = Object.entries(CATS).map(([k, v]) => `${k}=${v[0]}/${v[1]}`).join(', ');
  const messages = [{ role: 'system', content: systemPrompt(S, cands, st, catList) + (extra ? '\n' + extra : '') }, ...(st.hist || []).slice(-8), { role: 'user', content: text }];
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
  if (TANIA_OFF) { const tx = ev.message && ev.message.text; if (tx) await log(env, 'in', psid, tx, { psid }); return; } // robot off: never reply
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
  const closedToday = await waClosed(env).catch(() => false);
  const out = await think(env, S, st, text, closedToday ? 'TODAY THE SAVAR SHOP IS CLOSED (owner pressed "shop closed today"). Never say the Savar shop is open today or that they can come to Savar today; say politely it is closed today and opens again tomorrow 10am–10pm (Friday is the weekly holiday; Sat–Thu 10am–10pm). The representative is busy today and will reply when he sees the message. You can still answer prices, stock and orders for home delivery.' : '');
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
    const o = await DB(env).get('order:' + id[0], 'json'); if (!o) return 'অর্ডার পাওয়া যায়নি'; o.status = st[1]; o.hist = (o.hist || []).concat({ s: st[1], at: Date.now(), by: who }).slice(-20); await ordIndex(env, o); await DB(env).put('order:' + o.id, JSON.stringify(o), { expirationTtl: 60 * 60 * 24 * 120 }); await log(env, 'change', who, `order ${o.id} → ${o.status}`);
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
• <code>রিপোর্ট</code> — আজকের হিসাব (Messenger)
🧾 <b>দোকানের সেল (ERP)</b>
• নিচের <b>🛒 সেল প্যানেল</b> — নাম লিখলেই পণ্য, দাম বদলে সেল
• <code>আজকের সেলগুলো</code> — সব ইনভয়েস পণ্যের নামসহ
• <code>সেল whiskas tuna 1.2kg 2টা, catnip 1টা</code> (দাম আলাদা: <code>@450</code>, ছাড়: <code>ছাড় 50</code>)
• <code>রিটার্ন 2604410</code> · <code>রিটার্ন 2604410 সব</code>
• <code>আজকের সেল</code> · <code>গতকালের সেল</code> · <code>এই মাসের সেল</code> · <code>সেল 25/11</code>
• <code>লাভ</code> — আজ ও এই মাসের লাভ (💰 বাটন) · <code>গতকালের লাভ</code>
• <code>মজুদ whiskas</code> — ERP-তে কয়টা আছে
• 🎤 ভয়েস মেসেজেও বলতে পারেন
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
{"action":"stock|price|offer|find|hide|show|orders|order_status|bot|stats|erp_sale|erp_return|erp_report|erp_stock|erp_profit|chat","query":"product name or id","id":"","value":"","reply":"short friendly Bangla reply if action is chat"}
- stock: value in|low|out ("স্টক আউট/শেষ/নাই"=out, "এসেছে/আছে/ইন"=in, "কম"=low)
- price: value = new price number. offer: value = percent (0 = end offer)
- order_status: id = order id like SZ12AB, value confirmed|shipped|delivered|cancelled
- bot: value on|off (turn Tania the Messenger assistant on/off)
- erp_sale: the owner tells that something was SOLD in the shop (সেল/বিক্রি/বেচলাম/sold). Add "items":[{"q":"product name in English as written in the shop software, e.g. Whiskas Adult Tuna 1.2kg","qty":number,"rate":unit price or 0}], "discount": taka or 0
- erp_return: a customer returned goods. "invoice": invoice number, "want": "all" or [{"q":"product","qty":n}] or null
- erp_report: asks how much was sold. "from","to" as YYYY-MM-DD (today is ${dhaka()})
- erp_profit: asks about profit/লাভ (today and this month). Optional "from","to"
- erp_stock: asks how many pieces of a product are in the shop software. "query": product
- chat: anything else (questions, greetings) — answer briefly in "reply".`;
  for (const m of MODELS) { try { const r = await env.AI.run(m, { messages: [{ role: 'system', content: sys }, { role: 'user', content: text }], max_tokens: 400, temperature: 0.1 }); const o = parseJSON(r && r.response); if (o && o.action) return o; } catch (e) {} }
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
  await tgHooks(env).catch(() => {});
  if (u.callback_query) return tgCallback(env, u.callback_query);
  const msg = u.message; if (!msg || !msg.chat) return; const chat = msg.chat.id; const owner = await DB(env).get('tg:owner');
  if (msg.contact) {
    const ph = String(msg.contact.phone_number || '').replace(/\D/g, '');
    if (msg.contact.user_id === msg.from.id && ph.endsWith(OWNER_PHONE)) { await DB(env).put('tg:owner', String(chat)); await log(env, 'robot', 'Telegram', 'Owner connected'); await tgSay(env, chat, '✅ আপনি মালিক হিসেবে যুক্ত হয়েছেন! এখন থেকে নতুন অর্ডার আর কাস্টমারের মেসেজ এখানে আসবে।\n\n' + HELP, { reply_markup: KB() }); await DB(env).put('tg:kbsent', TG_VER); return tgHooks(env, true); }
    return tgSay(env, chat, '❌ এই নম্বরটা মালিকের নয়।');
  }
  if (String(chat) !== String(owner)) {
    return tgSay(env, chat, '🔒 এটা Soniaz Pet Mart-এর প্রাইভেট রোবট। মালিক হলে নিচের বোতাম চেপে নম্বর শেয়ার করুন।', { reply_markup: { keyboard: [[{ text: '📱 আমার নম্বর শেয়ার করুন', request_contact: true }]], resize_keyboard: true, one_time_keyboard: true } });
  }
  try {
    if (msg.photo) return await tgPhoto(env, msg);
    let text = String(msg.text || '').trim();
    if (!text && (msg.voice || msg.audio)) { text = await tgVoice(env, msg); if (!text) return tgSay(env, chat, '🎤 ভয়েসটা বুঝতে পারিনি, আরেকবার পরিষ্কার করে বলুন বা লিখে দিন।'); await tgSay(env, chat, '🎤 শুনলাম: <i>' + esc(text) + '</i>'); }
    if (!text) return;
    if (msg.reply_to_message) { const psid = await DB(env).get('tgmap:' + msg.reply_to_message.message_id); if (psid && psid.startsWith('wa:')) { const to = psid.slice(3); const ok = await waText(env, to, text); const sk = 'wa:s:' + to, st = (await DB(env).get(sk, 'json')) || { hist: [], order: { items: [] }, greeted: Date.now() }; st.pausedUntil = Date.now() + 3 * 3600e3; st.hist = (st.hist || []).concat({ role: 'assistant', content: text }).slice(-12); await DB(env).put(sk, JSON.stringify(st), { expirationTtl: 60 * 60 * 24 * 60 }); await log(env, 'human', 'Owner (Telegram → WhatsApp)', text, { wa: to }); return tgSay(env, chat, ok ? '✅ WhatsApp-এ পাঠানো হয়েছে (তানিয়া ৩ ঘণ্টা এই চ্যাটে চুপ থাকবে)।' : '⚠️ পাঠানো যায়নি — WhatsApp সংযোগ বা ২৪ ঘণ্টার সীমা দেখুন।'); } if (psid) return tgSay(env, chat, await runAction(env, { action: 'reply', psid, value: text }, 'Owner (Telegram)')); }
    await log(env, 'robot', 'Owner (Telegram)', text);
    const sc = text.replace(/@\w+$/, '');
    if (/^\/(?:start|menu)$|^(?:মেনু|menu)$/i.test(sc)) return tgSay(env, chat, '📋 শর্টকাট বাটনগুলো নিচে 👇  <b>🛒 সেল প্যানেল</b> চাপলে পণ্য খুঁজে সেল দিতে পারবেন।', { reply_markup: KB() });
    if (/^\/sell$|^🛒/.test(sc)) return tgSay(env, chat, '🛒 <b>সেল প্যানেল</b> — নাম লিখতেই পণ্য আসবে, দাম/পরিমাণ বদলে সেল দিন:', { reply_markup: { inline_keyboard: [[{ text: '🛒 সেল প্যানেল খুলুন', web_app: { url: APP_URL } }]] } });
    if (/^\/today$|^📊 আজকের সেল$/.test(sc)) { const out = await salesAct(env, { action: 'erp_report', ...periodOf('আজ') }, { kind: 'tg', chat }, 'Owner (Telegram)'); return out ? tgSay(env, chat, out) : null; }
    if (/^\/sales$|^🧾 আজকের সেলগুলো$/.test(sc)) { const out = await salesAct(env, { action: 'erp_list', from: dhaka(), to: dhaka() }, { kind: 'tg', chat }, 'Owner (Telegram)'); return out ? tgSay(env, chat, out) : null; }
    if (/^\/return$|^↩️ রিটার্ন$/.test(sc)) return tgSay(env, chat, '↩️ ইনভয়েস নম্বর দিয়ে লিখুন: <code>রিটার্ন 2604410</code>\nপুরোটা ফেরত: <code>রিটার্ন 2604410 সব</code>\nঅথবা <b>🛒 সেল প্যানেল → 🧾 সেলগুলো</b> থেকে ইনভয়েসের পাশে ↩️ চাপুন।', { reply_markup: { inline_keyboard: [[{ text: '🧾 সেলগুলো খুলুন', web_app: { url: APP_URL + '&tab=sales' } }]] } });
    if (/^\/stock$|^📦 মজুদ$/.test(sc)) return tgSay(env, chat, '📦 লিখুন: <code>মজুদ whiskas</code> — অথবা <b>🛒 সেল প্যানেলে</b> নাম লিখলেই প্রতিটি পণ্যের মজুদ দেখা যায়।', { reply_markup: { inline_keyboard: [[{ text: '📦 প্যানেলে খুঁজুন', web_app: { url: APP_URL } }]] } });
    if (/^\/help$|^❓ হেল্প$/.test(sc)) return tgSay(env, chat, HELP, { reply_markup: KB() });
    if (/^\/shop$|^🏪|^(?:আজ\s*)?দোকান\s*(?:বন্ধ|খোলা)$/.test(sc)) { if (/বন্ধ$/.test(sc) && !/খোলা\/বন্ধ/.test(sc)) await waSetClosed(env, true, 'Owner (Telegram)'); else if (/খোলা$/.test(sc)) await waSetClosed(env, false, 'Owner (Telegram)'); const c = await waClosed(env), cfg = await waCfg(env); return tgSay(env, chat, `🏪 <b>সাভার দোকান — আজকের অবস্থা (Facebook-এর তানিয়া):</b> ${c ? '🔒 <b>দোকান বন্ধ মোড চালু</b>\nতানিয়া সবাইকে জানাবে আজ দোকান বন্ধ, কাল থেকে খোলা; প্রতিনিধি ব্যস্ত, দেখলে উত্তর দেবেন। দাম/স্টকের প্রশ্নের উত্তর দেবে।\n<i>রাত ১২টায় নিজে থেকে বন্ধ হয়ে যাবে।</i>' : '🔓 স্বাভাবিক (খোলা)'}`, { reply_markup: { inline_keyboard: [[c ? { text: '🔓 দোকান খোলা করুন', callback_data: 'wa:open' } : { text: '🔒 আজ দোকান বন্ধ চালু করুন', callback_data: 'wa:close' }]] } }); }
    let a = robot(sc) || salesRobot(sc), via = 'robot';
    if (!a && !sc.startsWith('/') && sc.split(/\s+/).length <= 7 && env.DB) { await jobsInit(env); if (await erpChatFind(env, chat, sc)) return; }
    if (!a) { a = await ownerAI(env, text); via = 'ai'; }
    if (!a) return tgSay(env, chat, 'বুঝতে পারিনি 😅 AI এখন ব্যস্ত, কমান্ড দিয়ে বলুন:\n\n' + HELP);
    if (a.action === 'help') return tgSay(env, chat, HELP);
    if (/^erp_/.test(a.action)) {
      if (a.action === 'erp_report' && !(a.from && a.to)) Object.assign(a, periodOf(text));
      if (a.action === 'erp_stock' && !a.query) a.query = a.q || text;
      const out = await salesAct(env, a, { kind: 'tg', chat }, 'Owner (Telegram' + (via === 'ai' ? ' · AI' : '') + ')'); return out ? tgSay(env, chat, out) : null;
    }
    const out = await runAction(env, a, 'Owner (Telegram' + (via === 'ai' ? ' · AI' : '') + ')');
    return tgSay(env, chat, out);
  } catch (e) {
    const m = String(e.message || e);
    return tgSay(env, chat, m.includes('NOT_LINKED') || m.includes('LINK_EXPIRED') ? '⚠️ ওয়েবসাইট বদলানোর অনুমতি নেই। অ্যাডমিন প্যানেল → <b>Robot</b> → "Connect robot to website" চাপুন।' : '⚠️ সমস্যা হয়েছে: ' + esc(m.slice(0, 200)));
  }
}


/* =====================================================================
   SALES ROBOT — Express Retail ERP (www.expressretailerp.com)
   Two ways to reach the ERP, used together:
   • Cloud  — this worker logs in with the username/password the owner typed once in the admin panel
              (stored encrypted, session kept & renewed automatically → no repeated password)
   • Bridge — a small script running in an ERP tab on the shop PC (one-click bookmark), uses that login
   Every ERP task is a "job". Cloud tries first; if it can't, the job waits for the bridge.
   A job is claimed atomically, so a sale is never entered twice. Sales/returns are only entered after the owner confirms.
   ===================================================================== */
const ERP = 'https://www.expressretailerp.com';
const ERP_ORIGINS = ['https://www.expressretailerp.com', 'https://expressretailerp.com'];
const dhaka = (t = Date.now()) => new Date(t + 6 * 3600e3).toISOString().slice(0, 10);

/* The ERP operations. This exact function is also sent to the shop-PC bridge (as text), so both paths behave the same. */
function erpOps(call, page) {
  const N = x => Math.round((parseFloat(x) || 0) * 100) / 100;
  const biz = m => Object.assign(new Error(m), { biz: true });
  const toks = s => String(s || '').toLowerCase().replace(/[^\p{L}\p{N}.]+/gu, ' ').split(' ').filter(Boolean);
  const svc = p => p.is_service === true || p.is_service === 'true' || p.is_service == 1;
  const norm = (p, st) => ({ id: p.id, code: p.code, name: p.name, rate: N(p.sale_rate), unit: (p.unit && p.unit.name) || '', svc: svc(p), stock: st });
  async function search(q) { const r = await call('/get-product', { name: q, brandId: '' }); return ((r && r.data && r.data.products) || []).filter(p => p.status === 'a' || p.status == null); }
  async function stock(id) { const r = await call('/current-stock', { productId: id }); const v = r && (r.current_quantity != null ? r.current_quantity : r.data && r.data.current_quantity); return v == null ? null : N(v); }
  function score(q, p) {
    const qt = toks(q), nt = toks(p.name + ' ' + (p.code || '')); let s = 0;
    for (const t of qt) { if (nt.includes(t)) s += 3; else if (nt.some(w => w.startsWith(t) || (t.length > 3 && w.includes(t)) || (w.length > 3 && t.includes(w)))) s += 1.5; }
    if (String(p.code) === String(q).trim()) s += 20; return s / Math.max(1, qt.length);
  }
  async function candidates(q) {
    const seen = new Map(); const add = L => L.forEach(p => seen.set(p.id, p));
    add(await search(q));
    if (seen.size < 3) { const words = toks(q).filter(w => w.length >= 3 && !/^\d/.test(w)).sort((a, b) => b.length - a.length).slice(0, 2); for (const w of words) add(await search(w)); }
    return [...seen.values()].map(p => ({ p, s: score(q, p) })).filter(x => x.s > 0).sort((a, b) => b.s - a.s).slice(0, 4);
  }
  async function match(j) {
    const out = [];
    for (const it of (j.items || []).slice(0, 8)) {
      const top = await candidates(it.q); const c = [];
      for (let i = 0; i < top.length; i++) c.push(norm(top[i].p, i < 2 && !svc(top[i].p) ? await stock(top[i].p.id) : null));
      out.push({ q: it.q, qty: it.qty || 1, rate: it.rate || 0, cands: c });
    }
    return { lines: out, discount: j.discount || 0 };
  }
  async function stockInfo(j) { const top = await candidates(j.q); const L = []; for (const t of top.slice(0, 4)) L.push(norm(t.p, svc(t.p) ? null : await stock(t.p.id))); return { q: j.q, list: L }; }
  async function invoiceNo() { const h = await page('/sale'); const m = String(h).match(/invoice:\s*["'](\d+)["']/); if (!m) throw new Error('ERP_AUTH'); return m[1]; }
  async function sale(j) {
    const carts = [];
    for (const it of j.items) {
      let p = (await search(it.code || it.name)).find(x => +x.id === +it.id); if (!p) p = (await search(it.name)).find(x => +x.id === +it.id);
      if (!p) throw biz('ERP-তে পণ্যটি পাওয়া যায়নি: ' + it.name);
      const qty = N(it.qty); if (!(qty > 0)) throw biz('পরিমাণ ঠিক নেই: ' + it.name);
      if (!svc(p)) { const st = await stock(p.id); if (st != null && qty > st) throw biz(`${p.name} — স্টকে আছে ${st}, চাওয়া হয়েছে ${qty}`); }
      const rate = N(it.rate || p.sale_rate), total = N(rate * qty);
      carts.push({ product_id: p.id, code: p.code, name: p.name, categoryName: (p.category && p.category.name) || '', quantity: qty, unit_price: rate.toFixed(2), purchase_rate: p.purchase_rate, discount: 0, discountAmount: 0, total: total.toFixed(2), vat: N(total * N(p.vat) / 100), note: '', unit_name: (p.unit && p.unit.name) || '', is_service: p.is_service });
    }
    if (!carts.length) throw biz('কোনো পণ্য নেই');
    const sub = N(carts.reduce((a, c) => a + +c.total, 0)), vatA = N(carts.reduce((a, c) => a + +c.vat, 0)), disc = Math.min(N(j.discount), sub), total = N(sub + vatA - disc);
    const inv = await invoiceNo();
    const s = { id: '0', invoice: inv, date: j.date, subtotal: sub.toFixed(2), discount: sub ? (disc * 100 / sub).toFixed(2) : '0', discountAmount: disc.toFixed(2), vat: sub - disc > 0 ? (vatA * 100 / (sub - disc)).toFixed(2) : '0', vatAmount: vatA.toFixed(2), transport_cost: 0, total: total.toFixed(2), cashPaid: total.toFixed(2), bankPaid: 0, paid: total.toFixed(2), due: '0.00', previous_due: 0, reference: '', description: '', employee_id: '', customer_type: 'G', sale_type: 'retail', bank_account_id: '', sms: false };
    const customer = { id: '', name: 'Cash Customer', phone: '', address: '', display_name: 'Cash Customer', type: 'G' };
    let r; try { r = await call('/add-sale', { sale: s, carts, customer }); } catch (e) { if (String(e.message) === 'ERP_AUTH' || e.busy) throw e; throw Object.assign(new Error('ERP থেকে উত্তর আসেনি — সেল হয়েছে কিনা ERP-তে দেখে নিন'), { unsure: true }); }
    if (!r || !r.status) throw biz('ERP: ' + ((r && r.message) || 'সেল হয়নি'));
    return { invoice: inv, erpId: r.data && r.data.id, total, sub, disc, items: carts.map(c => ({ name: c.name, qty: c.quantity, rate: +c.unit_price, total: +c.total })) };
  }
  async function findSale(inv) { const r = await call('/get-sale', { name: String(inv) }); const s = ((r && r.data && r.data.sales) || []).find(x => String(x.invoice) === String(inv)); if (!s) throw biz('ইনভয়েস ' + inv + ' পাওয়া যায়নি'); return s; }
  async function returnInfo(j) {
    const s = await findSale(j.invoice); const rows = await call('/get-saledetails-for-return', { salesId: s.id });
    return { sale: { id: s.id, invoice: s.invoice, date: s.date, total: N(s.total), customer: s.customer_name || (s.customer && s.customer.name) || '' }, rows: (rows || []).map(x => ({ pid: +x.product_id, name: x.name, qty: N(x.quantity), ret: N(x.returned_quantity), rate: N(x.unit_price) })), want: j.want || null };
  }
  async function saleReturn(j) {
    const s = await findSale(j.invoice); const rows = await call('/get-saledetails-for-return', { salesId: s.id }); const carts = [];
    for (const l of j.lines) {
      const x = (rows || []).find(r => +r.product_id === +l.pid); if (!x) throw biz('এই ইনভয়েসে পণ্যটি নেই');
      const left = N(N(x.quantity) - N(x.returned_quantity)), q = N(l.qty); if (!(q > 0)) continue; if (q > left) throw biz(`${x.name} — ফেরত দেওয়া যাবে সর্বোচ্চ ${left}`);
      const rate = N(x.unit_price); carts.push({ ...x, return_quantity: q, return_rate: rate, return_amount: N(q * rate) });
    }
    if (!carts.length) throw biz('ফেরত দেওয়ার মতো কিছু নেই');
    const total = N(carts.reduce((a, c) => a + c.return_amount, 0));
    const salesReturn = { returnId: '0', date: j.date, total: total.toFixed(2), description: '', customer_id: s.customer_id || '' };
    let r; try { r = await call('/add-sale-return', { carts, salesReturn, invoice: s.invoice }); } catch (e) { if (String(e.message) === 'ERP_AUTH' || e.busy) throw e; throw Object.assign(new Error('ERP থেকে উত্তর আসেনি — রিটার্ন হয়েছে কিনা ERP-তে দেখে নিন'), { unsure: true }); }
    if (!r || r.status === false) throw biz('ERP: ' + ((r && r.message) || 'রিটার্ন হয়নি'));
    return { invoice: s.invoice, total, items: carts.map(c => ({ name: c.name, qty: c.return_quantity, rate: c.return_rate })) };
  }
  async function report(j) {
    const r = await call('/get-sale', { dateFrom: j.from, dateTo: j.to }); const L = (r && r.data && r.data.sales) || [];
    const days = {}; let total = 0, ret = 0, due = 0, disc = 0, cash = 0;
    for (const s of L) { const t = N(s.total); total += t; ret += N(s.returnAmount); due += N(s.due); disc += N(s.discountAmount); cash += N(s.paid); const d = days[s.date] || (days[s.date] = { n: 0, t: 0 }); d.n++; d.t = N(d.t + t); }
    return { from: j.from, to: j.to, n: L.length, total: N(total), ret: N(ret), due: N(due), disc: N(disc), paid: N(cash), days, last: L.slice(0, 12).map(s => ({ inv: s.invoice, date: s.date, total: N(s.total), cust: s.customer_name || (s.customer && s.customer.name) || '' })) };
  }
  async function ping() { const L = await search('a'); return { products: L.length }; }
  async function catalog(j) {
    const seen = new Map(); const r = await call('/get-product', {}); ((r && r.data && r.data.products) || []).forEach(p => seen.set(+p.id, p));
    if (seen.size >= 500 && !(j && j.light)) for (const c of 'aeioustrnlmc0123456789'.split('')) { const x = await call('/get-product', { name: c, brandId: '' }); ((x && x.data && x.data.products) || []).forEach(p => seen.set(+p.id, p)); }
    const st = {}; try { const s = await call('/current-stock', { categoryId: '' }); (Array.isArray(s) ? s : (s && s.data) || []).forEach(x => st[+x.product_id] = N(x.current_quantity)); } catch (e) {}
    const items = [...seen.values()].filter(p => p.status === 'a' || p.status == null).map(p => [+p.id, p.code || '', p.name, N(p.sale_rate), svc(p) ? null : (st[+p.id] != null ? st[+p.id] : 0), (p.unit && p.unit.name) || '', (p.category && p.category.name) || '']);
    items.sort((a, b) => a[2].localeCompare(b[2])); const gone = [...seen.values()].filter(p => !(p.status === 'a' || p.status == null)).map(p => +p.id); return { at: Date.now(), items, gone, light: !!(j && j.light) };
  }
  async function salesList(j) {
    const a = await call('/get-sale-details', { dateFrom: j.from, dateTo: j.to }), b = await call('/get-sale', { dateFrom: j.from, dateTo: j.to });
    const det = (a && a.data && a.data.sales) || [], S = (b && b.data && b.data.sales) || []; const map = {};
    S.forEach(s => map[s.invoice] = { tc: N(s.transport_cost), inv: String(s.invoice), date: s.date, time: String(s.created_at || '').slice(11, 16), total: N(s.total), disc: N(s.discountAmount), ret: N(s.returnAmount), due: N(s.due), cust: s.customer_name || (s.customer && s.customer.name) || '', items: [] });
    det.forEach(d => { const m = map[d.invoice] || (map[d.invoice] = { inv: String(d.invoice), date: d.date, time: String(d.created_at || '').slice(11, 16), total: 0, disc: 0, ret: 0, due: 0, cust: d.customer_name || '', items: [] }); m.items.push({ name: d.name, qty: N(d.quantity), rate: N(d.unit_price), total: N(d.total), cost: N(d.purchase_rate) }); });
    const list = Object.values(map).sort((x, y) => (+y.inv || 0) - (+x.inv || 0));
    let pTot = 0, cTot = 0, zero = 0;
    list.forEach(m => {
      const lines = N(m.items.reduce((s, i) => s + i.total, 0)), cost = N(m.items.reduce((s, i) => s + i.cost * i.qty, 0)); if (!m.total) m.total = lines;
      zero += m.items.filter(i => !(i.cost > 0)).length;
      m.gross = N(lines - cost); let p = lines - cost - m.disc; if (m.ret > 0 && lines > 0) p -= m.ret * (1 - cost / lines);
      m.cost = cost; m.profit = N(p); pTot += p; cTot += cost;
    });
    let cash = []; try { const c = await call('/get-cash-transactions', { dateFrom: j.from, dateTo: j.to }); cash = ((c && c.data) || []).filter(x => x.status !== 'd').map(x => ({ date: x.date, out: N(x.out_amount), in: N(x.in_amount), what: x.description || '', acc: (x.account && x.account.name) || '' })); } catch (e) {}
    const expense = N(cash.reduce((s, x) => s + x.out, 0)), income = N(cash.reduce((s, x) => s + x.in, 0));
    return { from: j.from, to: j.to, total: N(list.reduce((s, m) => s + m.total, 0)), profit: N(pTot), cost: N(cTot), zeroCost: zero, expense, income, net: N(pTot - expense + income), cash, list };
  }
  async function profitRep(j) {
    const r = await salesList(j); const days = {}, prod = {};
    const oiOf = async (a, b) => { try { const x = await call('/get_other_income_expense', { dateFrom: a, dateTo: b, customerId: null }); return (Array.isArray(x) ? x[0] : x) || {}; } catch (e) { return null; } };
    const netOf = (gross, disc, tc, o, cashOut) => { if (!o) return { net: N(gross - disc - cashOut), exp: cashOut, other: 0 }; const plus = N(o.income) + N(o.purchase_discount) + tc, minus = N(o.expense) + N(o.purchase_vat) + N(o.purchase_transport_cost) + disc + N(o.returned_amount) + N(o.damaged_amount) + N(o.employee_payment) + N(o.loan_interest) + N(o.assets_sales_profit_loss); return { net: N(gross + plus - minus), exp: N(o.expense), staff: N(o.employee_payment), ret: N(o.returned_amount), dmg: N(o.damaged_amount), other: N(plus - N(o.income) - tc + N(o.purchase_vat) + N(o.purchase_transport_cost) + N(o.loan_interest) + N(o.assets_sales_profit_loss)), income: N(o.income) }; };
    for (const m of r.list) { const d = days[m.date] || (days[m.date] = { n: 0, t: 0, p: 0, g: 0, disc: 0, tc: 0, ex: 0 }); d.n++; d.t = N(d.t + m.total); d.p = N(d.p + m.profit); d.g = N(d.g + m.gross); d.disc = N(d.disc + m.disc); d.tc = N(d.tc + (m.tc || 0));
      for (const i of m.items) { const x = prod[i.name] || (prod[i.name] = { q: 0, t: 0, p: 0 }); x.q = N(x.q + i.qty); x.t = N(x.t + i.total); x.p = N(x.p + i.total - i.cost * i.qty); } }
    const top = Object.entries(prod).sort((a, b) => b[1].p - a[1].p).slice(0, 8).map(([name, v]) => ({ name, ...v }));
    const ret = N(r.list.reduce((s, m) => s + m.ret, 0)), disc = N(r.list.reduce((s, m) => s + m.disc, 0)), gross = N(r.list.reduce((s, m) => s + m.gross, 0)), tc = N(r.list.reduce((s, m) => s + (m.tc || 0), 0));
    for (const c of r.cash) { const d = days[c.date] || (days[c.date] = { n: 0, t: 0, p: 0, g: 0, disc: 0, tc: 0, ex: 0 }); d.ex = N(d.ex + c.out); }
    Object.values(days).forEach(d => d.net = N(d.g - d.disc - d.ex));
    const today = j.today || j.to, td = days[today] || { n: 0, t: 0, g: 0, disc: 0, tc: 0, ex: 0 };
    const all = netOf(gross, disc, tc, await oiOf(j.from, j.to), r.expense);
    const tdy = j.from === today && j.to === today ? all : netOf(td.g, td.disc, td.tc, await oiOf(today, today), td.ex);
    const expItems = r.cash.filter(c => c.out > 0).map(c => ({ date: c.date, what: c.what || c.acc, amt: c.out })).reverse();
    return { from: j.from, to: j.to, today, n: r.list.length, total: r.total, cost: r.cost, gross, profit: r.profit, ret, disc, zeroCost: r.zeroCost, days, top, all, tdy, expItems: expItems.slice(0, 40) };
  }
  async function run(job) {
    const d = job.data || {};
    switch (job.type) {
      case 'match': return match(d); case 'stock': return stockInfo(d); case 'sale': return sale(d);
      case 'return_info': return returnInfo(d); case 'return': return saleReturn(d); case 'report': return report(d); case 'ping': return ping(); case 'catalog': return catalog(d); case 'sales_list': return salesList(d); case 'profit': return profitRep(d);
    }
    throw biz('unknown job ' + job.type);
  }
  return { run };
}

/* ---------- cloud login (password typed once by the owner in the admin panel, kept encrypted) ---------- */
const ERP_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36 SoniazRobot';
async function erpKey(env) { const raw = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('soniaz-erp|' + (env.ERP_KEY || env.PAGE_TOKEN || 'soniaz'))); return crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']); }
const b64 = u => { let s = ''; u = new Uint8Array(u); for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); };
const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
async function credSave(env, u, p) { const iv = crypto.getRandomValues(new Uint8Array(12)); const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await erpKey(env), new TextEncoder().encode(JSON.stringify({ u, p }))); await DB(env).put('erp:cred', b64(iv) + '.' + b64(ct)); await DB(env).put('erp:user', u); }
async function credLoad(env) { const v = await DB(env).get('erp:cred'); if (!v) throw new Error('NO_CRED'); const [iv, ct] = v.split('.'); return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(iv) }, await erpKey(env), unb64(ct)))); }
function jar(ck, r) { const L = r.headers.getSetCookie ? r.headers.getSetCookie() : (r.headers.get('set-cookie') ? [r.headers.get('set-cookie')] : []); for (const c of L) { const kv = c.split(';')[0]; const i = kv.indexOf('='); if (i > 0) ck[kv.slice(0, i).trim()] = kv.slice(i + 1).trim(); } }
const ckStr = ck => Object.entries(ck).map(([k, v]) => k + '=' + v).join('; ');
let ERPS = null;
async function erpLogin(env, cred) {
  cred = cred || await credLoad(env); const ck = {};
  const r1 = await fetch(ERP + '/', { headers: { 'user-agent': ERP_UA, accept: 'text/html' }, redirect: 'manual' }); jar(ck, r1); const h = await r1.text();
  const tok = (h.match(/<meta[^>]*name=["']csrf-token["'][^>]*content=["']([^"']+)/i) || h.match(/<meta[^>]*content=["']([^"']+)["'][^>]*name=["']csrf-token/i) || [])[1];
  if (!tok) throw new Error('ERP লগইন পেজ খোলা যায়নি (' + r1.status + ')');
  const fd = new FormData(); fd.append('_token', tok); fd.append('username', cred.u); fd.append('password', cred.p);
  const r2 = await fetch(ERP + '/login', { method: 'POST', body: fd, redirect: 'manual', headers: { 'user-agent': ERP_UA, 'x-csrf-token': tok, 'x-requested-with': 'XMLHttpRequest', accept: 'application/json', cookie: ckStr(ck), origin: ERP, referer: ERP + '/' } });
  jar(ck, r2); const t = await r2.text(); let j = null; try { j = JSON.parse(t); } catch (e) {}
  if (r2.status >= 400 || (j && (j.status === false || j.success === false))) { const m = j ? (j.message || Object.values(j.errors || {}).flat().join(' ')) : ''; throw Object.assign(new Error('ERP লগইন হয়নি' + (m ? ': ' + m : ' (' + r2.status + ')')), { login: true }); }
  ERPS = { ck, t: Date.now() }; await DB(env).put('erp:sess', JSON.stringify(ERPS));
  const ok = await erpCall(env, '/get-product', { name: 'a', brandId: '' }, false, true).catch(() => null);
  if (!ok || !ok.data) { ERPS = null; await DB(env).delete('erp:sess'); throw Object.assign(new Error('ERP লগইন হয়নি — ইউজারনেম/পাসওয়ার্ড আবার দেখুন'), { login: true }); }
  return ERPS;
}
const sleepMs = ms => new Promise(r => setTimeout(r, ms));
async function erpCall(env, path, body, isPage, noRelogin) {
  for (let a = 0, busy = 0; a < 2; a++) {
    let s = ERPS || await DB(env).get('erp:sess', 'json'); if (!s) { if (noRelogin) throw new Error('ERP_AUTH'); s = await erpLogin(env); }
    const before = ckStr(s.ck), x = decodeURIComponent(s.ck['XSRF-TOKEN'] || '');
    const r = await fetch(ERP + path, isPage ? { headers: { 'user-agent': ERP_UA, accept: 'text/html', cookie: before }, redirect: 'manual' } : { method: 'POST', redirect: 'manual', headers: { 'user-agent': ERP_UA, 'content-type': 'application/json', accept: 'application/json', 'x-xsrf-token': x, 'x-requested-with': 'XMLHttpRequest', cookie: before, origin: ERP, referer: ERP + '/sale' }, body: JSON.stringify(body || {}) });
    jar(s.ck, r);
    if (r.status === 429 || r.status === 503) { await r.text().catch(() => {}); if (busy++ < 4) { await sleepMs((+r.headers.get('retry-after') || 0) * 1000 || 1500 * busy); a--; continue; } throw Object.assign(new Error('ERP_BUSY'), { busy: true }); }
    const t = (r.status >= 300 && r.status < 400) ? '' : await r.text(); let j = null; if (!isPage) { try { j = JSON.parse(t); } catch (e) {} }
    const auth = r.status === 401 || r.status === 419 || (r.status >= 300 && r.status < 400) || (isPage ? /AdminLogin\(|Login Page/.test(t) : (!j && /AdminLogin\(|Login Page|<html/i.test(t)));
    if (auth) { ERPS = null; await DB(env).delete('erp:sess'); if (a === 0 && !noRelogin) { await erpLogin(env); continue; } throw new Error('ERP_AUTH'); }
    ERPS = s; if (ckStr(s.ck) !== before) await DB(env).put('erp:sess', JSON.stringify(s));
    if (isPage) return t;
    if (!j) throw new Error('ERP উত্তর বোঝা যায়নি (' + r.status + ')');
    if (r.status >= 400) { if (r.status === 422 || r.status === 500) return { status: false, message: j.message || Object.values(j.errors || {}).flat().join(' ') }; throw new Error('ERP ' + r.status); }
    return j;
  }
}
const cloudOps = env => erpOps((p, b) => erpCall(env, p, b), p => erpCall(env, p, null, true));
async function cloudReady(env) { if (!(await DB(env).get('erp:cred'))) return false; const bad = +(await DB(env).get('erp:cloudbad')) || 0, cool = +(await DB(env).get('erp:cool')) || 0; return Date.now() - bad > 3 * 60e3 && Date.now() > cool; }

/* ---------- jobs (D1) ---------- */
async function jobsInit(env) {
  await d1init(env);
  if (jobsInit.ok) return; jobsInit.ok = true;
  await env.DB.batch([
    env.DB.prepare('CREATE TABLE IF NOT EXISTS jobs (id INTEGER PRIMARY KEY AUTOINCREMENT, at INTEGER, upd INTEGER, type TEXT, status TEXT, via TEXT, src TEXT, who TEXT, data TEXT, result TEXT, err TEXT, draft TEXT, dstate TEXT)'),
    env.DB.prepare('CREATE INDEX IF NOT EXISTS jobs_st ON jobs(status, id)'),
    env.DB.prepare('CREATE TABLE IF NOT EXISTS sales (id INTEGER PRIMARY KEY AUTOINCREMENT, at INTEGER, date TEXT, kind TEXT, invoice TEXT, total REAL, items TEXT, who TEXT, via TEXT, job INTEGER)'),
    env.DB.prepare('CREATE INDEX IF NOT EXISTS sales_date ON sales(date)')]);
}
const jrow = r => r && ({ ...r, data: r.data ? JSON.parse(r.data) : {}, result: r.result ? JSON.parse(r.result) : null, draft: r.draft ? JSON.parse(r.draft) : null, src: r.src ? JSON.parse(r.src) : {} });
async function jobGet(env, id) { await jobsInit(env); return jrow(await env.DB.prepare('SELECT * FROM jobs WHERE id=?').bind(id).first()); }
async function jobClaim(env, id, via) { return jrow(await env.DB.prepare("UPDATE jobs SET status='running', via=?, upd=? WHERE id=? AND status='queued' RETURNING *").bind(via, Date.now(), id).first()); }
async function jobNext(env) { await jobsInit(env); return jrow(await env.DB.prepare("UPDATE jobs SET status='running', via='bridge', upd=? WHERE id=(SELECT id FROM jobs WHERE status='queued' ORDER BY id LIMIT 1) AND status='queued' RETURNING *").bind(Date.now()).first()); }
const JOBNAME = { match: 'পণ্য খোঁজা', stock: 'স্টক দেখা', sale: 'সেল এন্ট্রি', return_info: 'ইনভয়েস দেখা', return: 'রিটার্ন এন্ট্রি', report: 'রিপোর্ট', ping: 'সংযোগ পরীক্ষা', catalog: 'পণ্যের তালিকা আনা', sales_list: 'সেলের তালিকা', profit: 'লাভের হিসাব' };

/* create a job and run it right away in the cloud if possible; otherwise it waits for the shop-PC bridge */
async function dispatch(env, type, data, src, who) {
  await jobsInit(env);
  const r = await env.DB.prepare("INSERT INTO jobs (at, upd, type, status, src, who, data) VALUES (?, ?, ?, 'queued', ?, ?, ?) RETURNING id").bind(Date.now(), Date.now(), type, JSON.stringify(src || {}), who || '', JSON.stringify(data || {})).first();
  const id = r.id;
  if (await cloudReady(env)) { const job = await jobClaim(env, id, 'cloud'); if (job && (await runCloud(env, job)) === 'done') return { id, done: true }; }
  const seen = +(await DB(env).get('erp:bseen')) || 0;
  return { id, done: false, bridge: Date.now() - seen < 90e3, cloud: !!(await DB(env).get('erp:cred')) };
}
/* run one claimed job in the cloud; transient problems put it back in the queue (retried every minute, no PC needed) */
async function runCloud(env, job) {
  try { const res = await cloudOps(env).run(job); await jobFinish(env, job, true, res); await DB(env).delete('erp:clouderr'); return 'done'; }
  catch (e) {
    if (e.biz || e.unsure) { await jobFinish(env, job, false, null, String(e.message), e.unsure); return 'done'; }
    const m = String(e.message || e).slice(0, 200), login = !!e.login || m === 'ERP_AUTH';
    if (login) await DB(env).put('erp:cloudbad', String(Date.now())); else await DB(env).put('erp:cool', String(Date.now() + (e.busy ? 25e3 : 15e3)));
    await DB(env).put('erp:clouderr', m);
    const tries = (job.data && job.data._tries || 0) + 1;
    if (tries >= 8 && job.type !== 'sale' && job.type !== 'return') { await jobFinish(env, job, false, null, 'ERP থেকে উত্তর আসছে না — একটু পরে আবার চেষ্টা করুন'); return 'done'; }
    await env.DB.prepare("UPDATE jobs SET status='queued', via=NULL, err=?, data=? WHERE id=?").bind('cloud: ' + m.slice(0, 150), JSON.stringify({ ...(job.data || {}), _tries: tries }), job.id).run();
    if (tries === 1) await log(env, 'sales', 'Cloud', 'ERP busy/problem, will retry: ' + m.slice(0, 150));
    return 'queued';
  }
}
async function drainQueue(env, max = 4) {
  if (!env.DB) return; await jobsInit(env); const t0 = Date.now();
  // old look-ups nobody waits for any more are dropped quietly; repeated button presses run only once
  await env.DB.prepare("UPDATE jobs SET status='failed', err='পুরোনো অনুরোধ — বাদ দেওয়া হলো' WHERE status='queued' AND type IN ('match','stock','report','return_info','ping','catalog','sales_list','profit') AND at < ?").bind(Date.now() - 8 * 60e3).run();
  await env.DB.prepare("UPDATE jobs SET status='failed', err='একই অনুরোধ আবার এসেছে' WHERE status='queued' AND type IN ('report','sales_list','profit','catalog','stock') AND EXISTS (SELECT 1 FROM jobs j2 WHERE j2.status IN ('queued','running','done') AND j2.type=jobs.type AND j2.data=jobs.data AND j2.id>jobs.id AND j2.at > ?)").bind(Date.now() - 10 * 60e3).run();
  for (let i = 0; i < max && Date.now() - t0 < 20e3; i++) {
    if (!(await cloudReady(env))) return;
    const row = await env.DB.prepare("SELECT id FROM jobs WHERE status='queued' ORDER BY id LIMIT 1").first(); if (!row) return;
    const job = await jobClaim(env, row.id, 'cloud'); if (!job) continue;
    if ((await runCloud(env, job)) !== 'done') return;
  }
}
async function jobFinish(env, job, ok, res, err, unsure) {
  const status = ok ? 'done' : unsure ? 'check' : 'failed';
  await env.DB.prepare('UPDATE jobs SET status=?, upd=?, result=?, err=? WHERE id=?').bind(status, Date.now(), res ? (s => s.length < 60000 ? s : JSON.stringify({ big: true }))(JSON.stringify(res)) : null, err ? String(err).slice(0, 400) : null, job.id).run();
  try { await afterJob(env, { ...job, status, result: res, err }); } catch (e) { console.log('afterJob', String(e && e.stack || e)); }
}
async function setDraft(env, id, draft, dstate) { await env.DB.prepare('UPDATE jobs SET draft=?, dstate=? WHERE id=?').bind(JSON.stringify(draft), dstate, id).run(); }

/* ---------- formatting ---------- */
const tk = n => '৳' + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });
const qn = n => Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 3 });
function saleCalc(d) { let sub = 0; const L = d.lines.map(l => { const c = l.cands[l.pick || 0]; if (!c) return null; const rate = l.rate || c.rate; const t = Math.round(rate * l.qty * 100) / 100; sub += t; return { c, rate, t, qty: l.qty, low: c.stock != null && !c.svc && l.qty > c.stock }; }); const disc = Math.min(+d.discount || 0, sub); return { L, sub, disc, total: sub - disc }; }
function salePreview(id, d) {
  const k = saleCalc(d); let s = `🧾 <b>সেল ড্রাফট #${id}</b> — ঠিক থাকলে কনফার্ম চাপুন\n\n`;
  d.lines.forEach((l, i) => { const x = k.L[i]; s += x ? `${i + 1}. ${esc(x.c.name)}\n    ${qn(l.qty)} ${esc(x.c.unit || 'টি')} × ${tk(x.rate)} = <b>${tk(x.t)}</b>${x.c.stock != null ? ` · স্টক ${qn(x.c.stock)}` : ''}${x.low ? ' ⚠️ স্টক কম!' : ''}${l.cands.length > 1 ? ' · 🔁' : ''}\n` : `${i + 1}. ❓ "${esc(l.q)}" — ERP-তে পাওয়া যায়নি (বাদ যাবে)\n`; });
  if (k.disc) s += `\nছাড়: −${tk(k.disc)}`; s += `\n<b>মোট: ${tk(k.total)}</b> · ক্যাশ কাস্টমার · ${dhaka()}`;
  if (d.lines.some(l => l.cands.length > 1)) s += '\n<i>🔁 ভুল পণ্য হলে নিচে "বদলাও" চাপুন</i>';
  return s;
}
function saleButtons(id, d) {
  const k = saleCalc(d), rows = []; const ok = k.L.some(Boolean);
  if (ok) rows.push([{ text: '✅ কনফার্ম — ERP-তে এন্ট্রি দিন', callback_data: 'sc:' + id }]);
  const alts = d.lines.map((l, i) => l.cands.length > 1 ? { text: `🔁 ${i + 1} নং বদলাও`, callback_data: `sa:${id}:${i}` } : null).filter(Boolean);
  for (let i = 0; i < alts.length; i += 3) rows.push(alts.slice(i, i + 3));
  rows.push([{ text: '❌ বাতিল', callback_data: 'sx:' + id }]); return { inline_keyboard: rows };
}
function retPreview(id, d) {
  let s = `↩️ <b>রিটার্ন ড্রাফট #${id}</b>\nইনভয়েস <b>${esc(d.sale.invoice)}</b> · ${esc(d.sale.date)} · ${tk(d.sale.total)}${d.sale.customer ? ' · ' + esc(d.sale.customer) : ''}\n\n`; let tot = 0;
  d.rows.forEach((r, i) => { const left = r.qty - r.ret; tot += (r.sel || 0) * r.rate; s += `${r.sel ? '☑️' : '▫️'} ${i + 1}. ${esc(r.name)} — বিক্রি ${qn(r.qty)}${r.ret ? `, আগে ফেরত ${qn(r.ret)}` : ''} × ${tk(r.rate)}${r.sel ? ` → <b>ফেরত ${qn(r.sel)}</b>` : left <= 0 ? ' (সব ফেরত হয়ে গেছে)' : ''}\n`; });
  s += `\n<b>ফেরত মোট: ${tk(tot)}</b>\n<i>যেগুলো ফেরত হবে সেগুলোতে চাপ দিয়ে ☑️ করুন</i>`; return s;
}
function retButtons(id, d) {
  const rows = [], b = d.rows.map((r, i) => r.qty - r.ret > 0 ? { text: `${r.sel ? '☑️' : '▫️'} ${i + 1}`, callback_data: `rt:${id}:${i}` } : null).filter(Boolean);
  for (let i = 0; i < b.length; i += 4) rows.push(b.slice(i, i + 4));
  if (d.rows.some(r => r.sel)) rows.push([{ text: '✅ ফেরত কনফার্ম — ERP-তে এন্ট্রি দিন', callback_data: 'rc:' + id }]);
  rows.push([{ text: '❌ বাতিল', callback_data: 'rx:' + id }]); return { inline_keyboard: rows };
}
function profitText(r) {
  const pct = (p, t) => t > 0 ? ' (' + Math.round(p / t * 1000) / 10 + '%)' : '';
  const nl = v => v >= 0 ? `🟢 <b>লাভ ${tk(v)}</b>` : `🔴 <b>লোকসান ${tk(-v)}</b>`;
  const td = (r.days || {})[r.today] || { n: 0, t: 0, g: 0, disc: 0, ex: 0 }, T = r.tdy || {};
  const block = (title, n, sale, gross, disc, o) => `${title}\n🧾 ইনভয়েস: ${n} · বিক্রি: <b>${tk(sale)}</b>\n📦 পণ্যে লাভ: ${tk(gross)}${pct(gross, sale)}\n➖ খরচ (Expense): ${tk(o.exp || 0)}${disc ? `\n➖ ছাড়: ${tk(disc)}` : ''}${o.staff ? `\n➖ কর্মচারী বেতন: ${tk(o.staff)}` : ''}${o.ret ? `\n➖ ফেরতের লাভ: ${tk(o.ret)}` : ''}${o.dmg ? `\n➖ নষ্ট মাল: ${tk(o.dmg)}` : ''}${o.income ? `\n➕ অন্যান্য আয়: ${tk(o.income)}` : ''}\n━━━━━━━━━━\n💼 আসল হিসাব: ${nl(o.net || 0)}`;
  let s = `💰 <b>লাভ-লোকসানের হিসাব</b> <i>(ERP-র Profit/Loss মতো)</i>\n\n` + block(`📅 <b>আজ (${r.today})</b>`, td.n, td.t, td.g, td.disc, T);
  const todayExp = (r.expItems || []).filter(x => x.date === r.today);
  if (todayExp.length) s += '\n\n🧾 আজকের খরচ:\n' + todayExp.slice(0, 12).map(x => `• ${esc(x.what)} — ${tk(x.amt)}`).join('\n');
  if (r.from !== r.to || r.from !== r.today) s += '\n\n' + block(`🗓 <b>${r.from.slice(8) === '01' && r.to === r.today ? 'এই মাসে (১ তারিখ থেকে আজ পর্যন্ত)' : r.from + ' → ' + r.to}</b>`, r.n, r.total, r.gross, r.disc, r.all || {});
  const days = Object.entries(r.days || {}).sort((a, b) => b[0].localeCompare(a[0]));
  if (days.length > 1) s += '\n\n📈 দিনভিত্তিক (বিক্রি · পণ্যে লাভ · খরচ → নিট):\n' + days.slice(0, 31).map(([d, v]) => `${d.slice(5)}: ${tk(v.t)} · ${tk(v.g)} · ${tk(v.ex)} → ${v.net >= 0 ? '🟢' : '🔴'} <b>${tk(v.net)}</b>`).join('\n');
  if (r.top && r.top.length) s += '\n\n🏆 সবচেয়ে বেশি লাভ:\n' + r.top.slice(0, 5).map((x, i) => `${i + 1}. ${esc(x.name)} — ${tk(x.p)} (${qn(x.q)}টি)`).join('\n');
  if (r.zeroCost) s += `\n\n<i>⚠️ ${r.zeroCost}টি বিক্রিত লাইনে ERP-তে কেনা দাম ০ — ওগুলোর লাভ বেশি দেখাতে পারে।</i>`;
  return s;
}
function repText(r, title) {
  let s = `📊 <b>${title || 'সেল রিপোর্ট'}</b> (${r.from === r.to ? r.from : r.from + ' → ' + r.to})\n🧾 ইনভয়েস: <b>${r.n}</b>\n💰 মোট বিক্রি: <b>${tk(r.total)}</b>\n💵 আদায়: ${tk(r.paid)} · বাকি: ${tk(r.due)}\n↩️ রিটার্ন: ${tk(r.ret)} · ছাড়: ${tk(r.disc)}`;
  const days = Object.entries(r.days || {}).sort((a, b) => b[0].localeCompare(a[0])); if (days.length > 1) s += '\n\n' + days.slice(0, 31).map(([d, v]) => `${d}: ${tk(v.t)} (${v.n})`).join('\n');
  if (r.last && r.last.length) s += '\n\nশেষ ইনভয়েস:\n' + r.last.slice(0, 6).map(x => `• ${x.inv} · ${tk(x.total)}${x.cust && x.cust !== 'Cash Customer' ? ' · ' + esc(x.cust) : ''}`).join('\n');
  return s;
}

/* ---------- after a job: drafts, history, Telegram messages ---------- */
async function ownerSay(env, src, html, extra) { if (src && src.kind === 'admin' && !src.tg) return null; const chat = (src && src.chat) || await DB(env).get('tg:owner'); if (!chat) return null; return tgSay(env, chat, html, extra); }
async function afterJob(env, job) {
  const src = job.src || {}, res = job.result, who = job.who || 'Owner';
  if (job.status !== 'done') {
    const msg = job.status === 'check' ? `⚠️ <b>${JOBNAME[job.type]}</b> — ${esc(job.err)}` : `❌ <b>${JOBNAME[job.type]}</b> হয়নি: ${esc(job.err)}`;
    await log(env, 'sales', who, `${JOBNAME[job.type]} failed: ${job.err}`, { job: job.id }); return ownerSay(env, src, msg);
  }
  if (job.type === 'match') {
    const d = { kind: 'sale', lines: res.lines.map(l => ({ ...l, pick: 0 })), discount: res.discount || 0, who };
    await setDraft(env, job.id, d, 'open');
    if (src.kind === 'admin') return;
    const m = await ownerSay(env, src, salePreview(job.id, d), { reply_markup: saleButtons(job.id, d) });
    if (m && m.ok) { d.msg = m.result.message_id; d.chat = m.result.chat.id; await setDraft(env, job.id, d, 'open'); }
    return;
  }
  if (job.type === 'return_info') {
    const want = res.want; const rows = res.rows.map(r => ({ ...r, sel: 0 }));
    if (want === 'all') rows.forEach(r => r.sel = Math.max(0, r.qty - r.ret));
    else if (Array.isArray(want)) for (const w of want) { const toksW = String(w.q).toLowerCase().split(/\s+/); let best = null, bs = 0; rows.forEach(r => { const n = r.name.toLowerCase(); const sc = toksW.filter(t => n.includes(t)).length; if (sc > bs) { bs = sc; best = r; } }); if (best) best.sel = Math.min(best.qty - best.ret, w.qty || (best.qty - best.ret)); }
    const d = { kind: 'return', sale: res.sale, rows, who }; await setDraft(env, job.id, d, 'open');
    if (src.kind === 'admin') return;
    const m = await ownerSay(env, src, retPreview(job.id, d), { reply_markup: retButtons(job.id, d) });
    if (m && m.ok) { d.msg = m.result.message_id; d.chat = m.result.chat.id; await setDraft(env, job.id, d, 'open'); }
    return;
  }
  if (job.type === 'sale' || job.type === 'return') {
    const kind = job.type; await DB(env).put('erp:catstale', String(Date.now())); await env.DB.prepare('INSERT INTO sales (at, date, kind, invoice, total, items, who, via, job) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)').bind(Date.now(), job.data.date || dhaka(), kind, String(res.invoice), res.total, JSON.stringify(res.items), who, job.via || '', job.id).run();
    await log(env, 'sales', who, `${kind === 'sale' ? 'Sale' : 'Return'} ${res.invoice} · ${tk(res.total)} · ` + res.items.map(i => i.name + ' ×' + i.qty).join(', ').slice(0, 300), { job: job.id, via: job.via });
    const lines = res.items.map(i => `• ${esc(i.name)} × ${qn(i.qty)}${i.total != null ? ' = ' + tk(i.total) : ''}`).join('\n');
    const txt = kind === 'sale' ? `✅ <b>সেল এন্ট্রি হয়েছে!</b>\nইনভয়েস: <b>${res.invoice}</b>\n${lines}\n${res.disc ? 'ছাড়: −' + tk(res.disc) + '\n' : ''}<b>মোট: ${tk(res.total)}</b> · ${job.via === 'bridge' ? 'শপ পিসি ব্রিজ' : 'ক্লাউড'} দিয়ে\n<i>ফেরত নিতে লিখুন: রিটার্ন ${res.invoice}</i>` : `✅ <b>রিটার্ন এন্ট্রি হয়েছে!</b>\nইনভয়েস: <b>${res.invoice}</b>\n${lines}\n<b>ফেরত: ${tk(res.total)}</b>`;
    return ownerSay(env, src.kind === 'admin' ? {} : src, txt);
  }
  if (job.type === 'report') { await DB(env).put('erp:rep:' + (job.data.key || 'x'), JSON.stringify({ ...res, at: Date.now() })); if (src.kind === 'admin') return; return ownerSay(env, src, repText(res, job.data.title)); }
  if (job.type === 'stock') { if (src.kind === 'admin') return; return ownerSay(env, src, res.list.length ? `📦 <b>ERP স্টক</b> — "${esc(res.q)}"\n` + res.list.map(p => `• ${esc(p.name)} — <b>${p.stock == null ? 'সার্ভিস' : qn(p.stock) + ' ' + esc(p.unit || '')}</b> · ${tk(p.rate)}`).join('\n') : `"${esc(res.q)}" ERP-তে পাওয়া যায়নি 😕`); }
  if (job.type === 'ping') { await DB(env).put('erp:ping', JSON.stringify({ at: Date.now(), via: job.via, ...res })); }
  if (job.type === 'catalog') {
    const old = await DB(env).get('erp:cat', 'json'); let cat = res;
    if (res.light && old && old.items) { const m = new Map(old.items.map(r => [r[0], r])); res.items.forEach(r => m.set(r[0], r)); (res.gone || []).forEach(id => m.delete(id)); cat = { at: res.at, fullAt: old.fullAt || old.at, items: [...m.values()].sort((a, b) => a[2].localeCompare(b[2])) }; }
    else cat = { at: res.at, fullAt: res.at, items: res.items };
    await DB(env).put('erp:cat', JSON.stringify(cat));
    // tell the owner about new products / price changes found in the ERP (the sale panel already shows them)
    if (old && old.items && old.items.length) {
      const prev = new Map(old.items.map(r => [r[0], r])); const added = [], priced = [];
      for (const r of res.items) { const p = prev.get(r[0]); if (!p) added.push(r); else if (+p[3] !== +r[3]) priced.push([p, r]); }
      if (added.length || priced.length) {
        let s = '🔄 <b>ERP থেকে আপডেট এসেছে</b> — সেল প্যানেলে যুক্ত হয়ে গেছে';
        if (added.length) s += `\n\n🆕 নতুন পণ্য (${added.length}):\n` + added.slice(0, 12).map(r => `• ${esc(r[2])} — ${tk(r[3])}${r[4] != null ? ' · স্টক ' + qn(r[4]) : ''}`).join('\n') + (added.length > 12 ? `\n…আরও ${added.length - 12}টি` : '');
        if (priced.length) s += `\n\n💲 দাম বদলেছে (${priced.length}):\n` + priced.slice(0, 12).map(([p, r]) => `• ${esc(r[2])}: ${tk(p[3])} → <b>${tk(r[3])}</b>`).join('\n') + (priced.length > 12 ? `\n…আরও ${priced.length - 12}টি` : '');
        if (added.length + priced.length < 60) await ownerSay(env, {}, s);
        await log(env, 'sales', 'ERP sync', `${added.length} new, ${priced.length} price changes`);
      }
    }
  }
  if (job.type === 'profit') { await DB(env).put('erp:profit', JSON.stringify({ ...res, at: Date.now() })); if (src.kind === 'tg') return ownerSay(env, src, profitText(res)); }
  if (job.type === 'sales_list' && src.kind === 'tg') {
    const L = res.list; if (!L.length) return ownerSay(env, src, `🧾 ${res.from === res.to ? res.from : res.from + ' → ' + res.to} — কোনো সেল নেই।`);
    let msg = `🧾 <b>সেলগুলো</b> (${res.from === res.to ? res.from : res.from + ' → ' + res.to}) · ${L.length}টি · <b>${tk(res.total)}</b>\n`;
    for (const m of L) { const blk = `\n<b>${esc(m.inv)}</b> · ${tk(m.total)}${m.time ? ' · ' + m.time : ''}${m.cust && m.cust !== 'Cash Customer' ? ' · ' + esc(m.cust) : ''}${m.ret ? ' · ↩️' + tk(m.ret) : ''}\n` + m.items.map(i => `  • ${esc(i.name)} × ${qn(i.qty)} @${tk(i.rate)}`).join('\n') + '\n';
      if ((msg + blk).length > 3800) { await ownerSay(env, src, msg); msg = ''; } msg += blk; }
    return ownerSay(env, src, msg + '\n<i>ফেরত নিতে: রিটার্ন [ইনভয়েস]</i>');
  }
}

/* ---------- understanding the owner (robot patterns + AI backup) ---------- */
const QTYW = '(?:টা|টি|পিস|পিচ|pcs?|piece|খানা|প্যাকেট|packet|pack|ব্যাগ|bag|বক্স|box|কৌটা|ক্যান|can)';
const cut = (s, m) => s.slice(0, m.index) + ' ' + s.slice(m.index + m[0].length);
function parseItems(text) {
  let t = bnNum(text), discount = 0, m;
  if ((m = t.match(/(?:ছাড়|ছাড়|ডিসকাউন্ট|discount|less|কম)\s*:?\s*(\d+(?:\.\d+)?)\s*(?:টাকা|tk|৳)?/i))) { discount = +m[1]; t = cut(t, m); }
  const items = [];
  for (let part of t.split(/[,\n;+]|\s(?:আর|এবং|and)\s/i)) {
    part = part.trim(); if (!part) continue; let qty = 1, rate = 0;
    if ((m = part.match(/(?:@|৳|দাম|rate)\s*(\d+(?:\.\d+)?)|(\d+(?:\.\d+)?)\s*(?:টাকা|tk|taka)(?![a-z])/i))) { rate = +(m[1] || m[2]); part = cut(part, m); }
    if ((m = part.match(new RegExp('(\\d+(?:\\.\\d+)?)\\s*' + QTYW + '(?![a-zঀ-৿])', 'i'))) || (m = part.match(/(?:^|\s)[x×]\s*(\d+(?:\.\d+)?)\b/i)) || (m = part.match(/\b(\d+(?:\.\d+)?)\s*[x×](?:\s|$)/i)) || (m = part.match(/^(\d+(?:\.\d+)?)\s+(?!(?:kg|g|gm|ml|l|ltr|কেজি|গ্রাম)(?:\s|$))/i)) || (m = part.match(/\s(\d{1,3})$/))) { qty = +m[1]; part = cut(part, m); }
    const q = part.replace(/\s+/g, ' ').trim(); if (q.length >= 2) items.push({ q, qty, rate });
  }
  return { items, discount };
}
function periodOf(t) {
  t = bnNum(t); const today = dhaka(); let m;
  if ((m = t.match(/(\d{4})-(\d{1,2})-(\d{1,2})/))) { const d = `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`; return { from: d, to: d, title: 'সেল রিপোর্ট' }; }
  if ((m = t.match(/\b(\d{1,2})[\/.](\d{1,2})(?:[\/.](\d{2,4}))?\b/))) { const y = m[3] ? (m[3].length === 2 ? '20' + m[3] : m[3]) : today.slice(0, 4); const d = `${y}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`; return { from: d, to: d, title: 'সেল রিপোর্ট' }; }
  if (/গতকাল|কালকের|yesterday/i.test(t)) { const d = dhaka(Date.now() - 864e5); return { from: d, to: d, title: 'গতকালের সেল' }; }
  if (/সপ্তাহ|৭ দিন|7 দিন|week/i.test(t)) return { from: dhaka(Date.now() - 6 * 864e5), to: today, title: 'গত ৭ দিনের সেল' };
  if (/মাস|month|30 দিন/i.test(t)) return { from: today.slice(0, 8) + '01', to: today, title: 'এই মাসের সেল' };
  return { from: today, to: today, title: 'আজকের সেল' };
}
function salesRobot(text) {
  const t = bnNum(String(text).trim()); let m;
  if (/^\/?(?:profit|লাভ|প্রফিট|মুনাফা|লাভের\s*হিসাব|(?:আজকের|আজ|এই\s*মাসের|মাসের|গতকালের|গতকাল)\s*(?:লাভ|প্রফিট|মুনাফা)|(?:আজ|আজকে)\s*কত\s*(?:লাভ|প্রফিট)|💰\s*লাভ)(?:\s|$|\?|।)/i.test(t)) { if (/গতকাল/.test(t)) { const d = dhaka(Date.now() - 864e5); return { action: 'erp_profit', from: d, to: d }; } return { action: 'erp_profit' }; }
  if (/^\/?(?:sales|সেল\s*লিস্ট|সেলের\s*লিস্ট|বিক্রির\s*লিস্ট|(?:আজকের|আজ|গতকালের|গতকাল|কালকের|এই\s*সপ্তাহের|সপ্তাহের)\s*(?:সেলগুলো|সেলগুলা|সেলের\s*লিস্ট|সব\s*সেল|ইনভয়েস|ইনভয়েসগুলো))(?:\s|$|\?|।)/i.test(t)) { const p = periodOf(t); return { action: 'erp_list', from: p.from, to: p.to }; }
  if (/^\/?(?:sales?\s*report|সেল\s*রিপোর্ট|বিক্রি\s*রিপোর্ট|(?:আজকের|আজ|গতকালের|গতকাল|কালকের|এই\s*সপ্তাহের|সপ্তাহের|এই\s*মাসের|মাসের)\s*(?:সেল|বিক্রি|বেচা\s*কেনা)|(?:আজ|আজকে)\s*কত\s*(?:সেল|বিক্রি)|today'?s?\s*sales?)(?:\s|$|\?|।)/i.test(t) || /^\/?(?:সেল|বিক্রি|sales?)\s+(?:\d{4}-\d{1,2}-\d{1,2}|\d{1,2}[\/.]\d{1,2}(?:[\/.]\d{2,4})?)\s*$/i.test(t)) return { action: 'erp_report', ...periodOf(t) };
  if ((m = t.match(/^\/?(?:রিটার্ন|return|ফেরত|রিটান)\s*[:\-]?\s*#?(\d{5,10})\s*(.*)$/i))) { const rest = m[2].trim(); return { action: 'erp_return', invoice: m[1], want: !rest ? null : /^(?:সব|সবগুলো|all|পুরো|পুরা)$/i.test(rest) ? 'all' : parseItems(rest).items }; }
  if ((m = t.match(/^\/?(?:মজুদ|erp\s*stock|স্টক\s*কত|কয়টা\s*আছে|কতগুলো\s*আছে)\s*[:\-]?\s*(.+)$/i)) || (m = t.match(/^(.+?)\s+(?:কয়টা|কতগুলো|কত\s*পিস|কত)\s*আছে\??$/i))) return { action: 'erp_stock', query: m[1].trim() };
  if ((m = t.match(/^\/?(?:সেল|sale|sell|বিক্রি|বিক্রয়|বিক্রয়|বেচা)\s*(?:হয়েছে|হইছে|হলো|করলাম|দাও|দিন|এন্ট্রি)?\s*[:\-]?\s*(.+)$/is))) { const p = parseItems(m[1]); if (p.items.length) return { action: 'erp_sale', ...p }; }
  return null;
}
async function toEnglish(env, items) {
  if (!items.some(i => /[ঀ-৿]/.test(i.q))) return items;
  try {
    const r = await env.AI.run(MODELS[0], { messages: [{ role: 'system', content: 'Pet-shop product names are written in English in the shop software (e.g. "Whiskas Adult Tuna 1.2kg", "Me-O Kitten 400g", "Cat Litter Lavender 10L", "Catnip"). The owner wrote item names in Bangla script. Return ONLY a JSON array of the English names in the same order, transliterating brands (হুইস্কাস→Whiskas, মিও→Me-O, স্মার্টহার্ট→SmartHeart, রিফ্লেক্স→Reflex, লিটার→litter, খাবার→food, শ্যাম্পু→shampoo, বেল্ট→belt/collar).' }, { role: 'user', content: JSON.stringify(items.map(i => i.q)) }], max_tokens: 200, temperature: 0 });
    const a = JSON.parse(String(r.response).match(/\[[\s\S]*\]/)[0]); return items.map((i, k) => ({ ...i, q: a[k] && /[a-z]/i.test(a[k]) ? String(a[k]) : i.q, said: i.q }));
  } catch (e) { return items; }
}

/* run a sales command (from Telegram or the admin panel) — returns a short reply; results arrive as separate messages */
async function salesAct(env, a, src, who) {
  if (!env.DB) return 'D1 ডাটাবেস লাগবে।';
  const hasCloud = !!(await DB(env).get('erp:cred')), bkey = !!(await DB(env).get('erp:bkey'));
  if (!hasCloud && !bkey) return '⚙️ সেল রোবট এখনো ERP-র সাথে যুক্ত হয়নি। অ্যাডমিন প্যানেল → <b>Sales robot</b> এ গিয়ে একবার ERP লগইন দিন (বা শপ পিসির ব্রিজ চালু করুন)।';
  const wait = r => r.done ? '' : r.bridge ? '⏳ শপ পিসির ব্রিজ দিয়ে করা হচ্ছে… কয়েক সেকেন্ড।' : hasCloud ? '⏳ ERP এই মুহূর্তে একটু ব্যস্ত — নিজে থেকেই আবার চেষ্টা করছি, ১ মিনিটের মধ্যে ফল পাঠিয়ে দেবো। (পিসি লাগবে না)' : '⏳ লাইনে রাখা হলো — অ্যাডমিন প্যানেলে ক্লাউড লগইন দিলে বা শপ পিসির ব্রিজ চালু হলে হয়ে যাবে।';
  if (a.action === 'erp_profit') { const today = dhaka(); const r = await dispatch(env, 'profit', { from: a.from || today.slice(0, 8) + '01', to: a.to || today, today }, src, who); return wait(r) || null; }
  if (a.action === 'erp_list') { const r = await dispatch(env, 'sales_list', { from: a.from, to: a.to }, src, who); return wait(r) || null; }
  if (a.action === 'erp_report') { const r = await dispatch(env, 'report', { from: a.from, to: a.to, title: a.title, key: a.key || (a.from === a.to && a.from === dhaka() ? 'today' : 'x') }, src, who); return wait(r) || null; }
  if (a.action === 'erp_stock') { const [it] = await toEnglish(env, [{ q: a.query }]); const r = await dispatch(env, 'stock', { q: it.q }, src, who); return wait(r) || null; }
  if (a.action === 'erp_return') { const want = Array.isArray(a.want) ? await toEnglish(env, a.want) : a.want; const r = await dispatch(env, 'return_info', { invoice: String(a.invoice), want }, src, who); return wait(r) || null; }
  if (a.action === 'erp_sale') { const items = await toEnglish(env, (a.items || []).filter(i => i && i.q).map(i => ({ q: String(i.q), qty: +bnNum(i.qty) || 1, rate: +bnNum(i.rate) || 0 }))); if (!items.length) return 'কোন পণ্য কয়টা বিক্রি হয়েছে লিখুন, যেমন: <code>সেল whiskas tuna 1.2kg 2টা, catnip 1টা</code>'; const r = await dispatch(env, 'match', { items, discount: +a.discount || 0 }, src, who); return r.done ? null : '🔎 ERP-তে পণ্য খোঁজা হচ্ছে… ' + wait(r); }
  return null;
}
/* owner pressed a button on a draft (Telegram) or in the admin panel */
async function draftAct(env, id, op, i, by, src) {
  const job = await jobGet(env, id); if (!job || !job.draft) return { msg: 'ড্রাফট পাওয়া যায়নি' };
  const d = job.draft; if (job.dstate !== 'open') return { msg: job.dstate === 'confirmed' ? 'এটা আগেই কনফার্ম করা হয়েছে ✅' : 'এটা বাতিল করা হয়েছে', d, state: job.dstate };
  const edit = async (html, kb) => { if (d.msg && d.chat) await tg(env, 'editMessageText', { chat_id: d.chat, message_id: d.msg, text: html, parse_mode: 'HTML', disable_web_page_preview: true, ...(kb ? { reply_markup: kb } : {}) }); };
  if (op === 'x') { await setDraft(env, id, d, 'cancelled'); await edit((d.kind === 'sale' ? salePreview(id, d) : retPreview(id, d)) + '\n\n❌ <b>বাতিল করা হয়েছে</b>'); await log(env, 'sales', by, `Draft #${id} cancelled`); return { msg: 'বাতিল হয়েছে', d, state: 'cancelled' }; }
  if (op === 'a' && d.kind === 'sale') { const l = d.lines[i]; if (l && l.cands.length > 1) l.pick = ((l.pick || 0) + 1) % l.cands.length; await setDraft(env, id, d, 'open'); await edit(salePreview(id, d), saleButtons(id, d)); return { msg: 'বদলানো হয়েছে', d, state: 'open' }; }
  if (op === 't' && d.kind === 'return') { const r = d.rows[i]; if (r) r.sel = r.sel ? 0 : Math.max(0, r.qty - r.ret); await setDraft(env, id, d, 'open'); await edit(retPreview(id, d), retButtons(id, d)); return { msg: 'ঠিক আছে', d, state: 'open' }; }
  if (op === 'q' && d.kind === 'return') { const r = d.rows[i]; if (r) r.sel = Math.max(0, Math.min(r.qty - r.ret, +(src && src.qty) || 0)); await setDraft(env, id, d, 'open'); return { msg: 'ঠিক আছে', d, state: 'open' }; }
  if (op === 'q' && d.kind === 'sale') { const l = d.lines[i]; if (l) { const v = src && src.qty; if (+v > 0) l.qty = +v; if (src && +src.rate >= 0 && src.rate !== undefined && src.rate !== '') l.rate = +src.rate; } await setDraft(env, id, d, 'open'); return { msg: 'ঠিক আছে', d, state: 'open' }; }
  if (op === 'c') {
    const claim = await env.DB.prepare("UPDATE jobs SET dstate='confirmed' WHERE id=? AND dstate='open' RETURNING id").bind(id).first(); if (!claim) return { msg: 'আগেই কনফার্ম করা হয়েছে' };
    const s2 = { ...(job.src || {}), ...(src || {}) };
    if (d.kind === 'sale') {
      const items = d.lines.map(l => { const c = l.cands[l.pick || 0]; return c ? { id: c.id, code: c.code, name: c.name, qty: l.qty, rate: l.rate || c.rate } : null; }).filter(Boolean);
      await edit(salePreview(id, d) + '\n\n⏳ <b>ERP-তে এন্ট্রি দেওয়া হচ্ছে…</b>');
      const r = await dispatch(env, 'sale', { items, discount: d.discount || 0, date: dhaka(), draft: id }, s2, by);
      if (!r.done) await edit(salePreview(id, d) + '\n\n⏳ <b>কনফার্ম হয়েছে</b> — ' + (r.bridge ? 'শপ পিসির ব্রিজ এন্ট্রি দিচ্ছে…' : 'শপ পিসিতে ব্রিজ চালু হলে এন্ট্রি হবে।'));
      else await edit(salePreview(id, d) + '\n\n✔️ কনফার্ম করা হয়েছে');
      return { msg: 'কনফার্ম হয়েছে', d, state: 'confirmed', job: r.id };
    }
    const lines = d.rows.filter(r => r.sel > 0).map(r => ({ pid: r.pid, qty: r.sel }));
    await edit(retPreview(id, d) + '\n\n⏳ <b>ERP-তে রিটার্ন এন্ট্রি দেওয়া হচ্ছে…</b>');
    const r = await dispatch(env, 'return', { invoice: d.sale.invoice, lines, date: dhaka(), draft: id }, s2, by);
    if (!r.done) await edit(retPreview(id, d) + '\n\n⏳ <b>কনফার্ম হয়েছে</b> — ' + (r.bridge ? 'শপ পিসির ব্রিজ এন্ট্রি দিচ্ছে…' : 'শপ পিসিতে ব্রিজ চালু হলে এন্ট্রি হবে।'));
    else await edit(retPreview(id, d) + '\n\n✔️ কনফার্ম করা হয়েছে');
    return { msg: 'কনফার্ম হয়েছে', d, state: 'confirmed', job: r.id };
  }
  return { msg: '?' };
}
async function tgCallback(env, cq) {
  const owner = await DB(env).get('tg:owner'); const chat = cq.message && cq.message.chat.id;
  if (!owner || String(chat) !== String(owner) || String(cq.from.id) !== String(owner)) return tg(env, 'answerCallbackQuery', { callback_query_id: cq.id, text: '🔒 শুধু মালিক' });
  if (cq.data === 'wa:close' || cq.data === 'wa:open') { await waSetClosed(env, cq.data === 'wa:close', 'Owner (Telegram)'); return tg(env, 'answerCallbackQuery', { callback_query_id: cq.id, text: cq.data === 'wa:close' ? '🔒 আজ দোকান বন্ধ মোড চালু — রাত ১২টায় নিজে বন্ধ হবে' : '🔓 দোকান খোলা মোড', show_alert: true }); }
  if (String(cq.data).startsWith('wp:')) { const to = cq.data.slice(3), sk = 'wa:s:' + to, st = (await DB(env).get(sk, 'json')) || { hist: [], order: { items: [] }, greeted: Date.now() }; const on = !(st.pausedUntil && st.pausedUntil > Date.now()); st.pausedUntil = on ? Date.now() + 3 * 3600e3 : 0; await DB(env).put(sk, JSON.stringify(st), { expirationTtl: 60 * 60 * 24 * 60 }); return tg(env, 'answerCallbackQuery', { callback_query_id: cq.id, text: on ? '⏸ তানিয়া এই কাস্টমারকে ৩ ঘণ্টা উত্তর দেবে না' : '▶️ তানিয়া আবার উত্তর দেবে' }); }
  if (/^o[cdxs]:SZ[A-Z0-9]+$/.test(String(cq.data))) { const st = { c: 'confirmed', s: 'shipped', d: 'delivered', x: 'cancelled' }[cq.data[1]], id = cq.data.slice(3); const r = await runAction(env, { action: 'order_status', id, value: st }, 'Owner (Telegram)'); try { const o = await DB(env).get('order:' + id, 'json'); if (o) await tg(env, 'editMessageReplyMarkup', { chat_id: chat, message_id: cq.message.message_id, reply_markup: ordKb(o) }); } catch (e) {} return tg(env, 'answerCallbackQuery', { callback_query_id: cq.id, text: String(r).replace(/<[^>]+>/g, '').slice(0, 190) }); }
  const m = String(cq.data || '').match(/^(s|r)([cxat]):(\d+)(?::(\d+))?$/); if (!m) return tg(env, 'answerCallbackQuery', { callback_query_id: cq.id });
  const op = m[2] === 't' ? 't' : m[2];
  const r = await draftAct(env, +m[3], op, +m[4] || 0, 'Owner (Telegram)', { kind: 'tg', chat });
  return tg(env, 'answerCallbackQuery', { callback_query_id: cq.id, text: r.msg });
}
const APP_URL = 'https://soniazpetmart.github.io/tg.html?v=6';
const TG_VER = '9';
const KB = () => ({ keyboard: [[{ text: '🛒 সেল প্যানেল', web_app: { url: APP_URL } }], [{ text: '📊 আজকের সেল' }, { text: '💰 লাভ' }, { text: '🧾 আজকের সেলগুলো' }], [{ text: '↩️ রিটার্ন' }, { text: '📦 মজুদ' }, { text: '🏪 দোকান খোলা/বন্ধ' }, { text: '❓ হেল্প' }]], resize_keyboard: true, is_persistent: true, input_field_placeholder: 'সেল whiskas 2টা · রিটার্ন 2604410 · 🎤' });
async function tgHooks(env, force) {
  if (!force && (await DB(env).get('tg:wh')) === TG_VER) return; const tok = await tgToken(env), sec = await DB(env).get('tg:secret'); if (!tok || !sec) return;
  const j = await (await fetch(`https://api.telegram.org/bot${tok}/setWebhook`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ url: `${SELF}/tg/${sec}`, secret_token: sec, allowed_updates: ['message', 'callback_query'] }) })).json();
  await tg(env, 'setMyCommands', { commands: [{ command: 'sell', description: '🛒 সেল প্যানেল — পণ্য খুঁজে সেল দিন' }, { command: 'today', description: '📊 আজকের সেলের হিসাব' }, { command: 'sales', description: '🧾 আজকের সব সেল (পণ্যের নামসহ)' }, { command: 'profit', description: '💰 লাভ — আজ ও এই মাসে' }, { command: 'return', description: '↩️ রিটার্ন নিন' }, { command: 'stock', description: '📦 ERP মজুদ দেখুন' }, { command: 'orders', description: '🛍️ Messenger অর্ডার' }, { command: 'shop', description: '🏪 আজ দোকান বন্ধ/খোলা (WhatsApp)' }, { command: 'menu', description: '📋 শর্টকাট বাটন দেখান' }, { command: 'help', description: '❓ সব কমান্ড' }] });
  const owner = await DB(env).get('tg:owner');
  if (owner) { await tg(env, 'setChatMenuButton', { chat_id: +owner, menu_button: { type: 'web_app', text: '🛒 সেল', web_app: { url: APP_URL } } }); if ((await DB(env).get('tg:kbsent')) !== TG_VER) { await tgSay(env, owner, '✨ <b>নতুন:</b> নিচে <b>🏪 দোকান খোলা/বন্ধ</b> বাটন — শুক্রবার বা যেদিন দোকান খুলবেন না, চাপুন; WhatsApp-এ তানিয়া সবাইকে জানিয়ে দেবে 👇', { reply_markup: KB() }); await DB(env).put('tg:kbsent', TG_VER); } }
  if (j.ok) { await DB(env).put('tg:wh', TG_VER); await DB(env).put('erp:catstale', String(Date.now())); }
}
/* voice notes → text (Workers AI Whisper, free) */
async function tgVoice(env, msg) {
  const v = msg.voice || msg.audio; const f = await tg(env, 'getFile', { file_id: v.file_id }); const tok = await tgToken(env);
  const buf = await (await fetch(`https://api.telegram.org/file/bot${tok}/${f.result.file_path}`)).arrayBuffer();
  try { const r = await env.AI.run('@cf/openai/whisper-large-v3-turbo', { audio: b64(buf), language: 'bn' }); if (r && r.text && r.text.trim()) return r.text.trim(); } catch (e) { console.log('whisper turbo', String(e)); }
  try { const r = await env.AI.run('@cf/openai/whisper', { audio: [...new Uint8Array(buf)] }); if (r && r.text) return r.text.trim(); } catch (e) { console.log('whisper', String(e)); }
  return '';
}

/* ---------- shop-PC bridge (runs inside the ERP tab; served from here so it is always the same code) ---------- */
function bridgeMain(erpOps, API) {
  if (window.__szb) { window.__szb.box.style.display = 'block'; return; }
  const KEY = window.SZB_KEY; if (!KEY) { alert('Soniaz bridge: key missing — copy the bookmark again from the admin panel.'); return; }
  if (!/expressretailerp\.com$/.test(location.hostname)) { alert('এই বাটনটা Express Retail ERP-র ট্যাবে চাপুন।'); return; }
  const xs = () => decodeURIComponent((document.cookie.match(/(?:^|;\s*)XSRF-TOKEN=([^;]+)/) || [])[1] || '');
  const call = async (path, body, n = 0) => { const r = await fetch(path, { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json', accept: 'application/json', 'x-xsrf-token': xs(), 'x-requested-with': 'XMLHttpRequest' }, body: JSON.stringify(body || {}) }); if ((r.status === 429 || r.status === 503) && n < 5) { await new Promise(z => setTimeout(z, 1500 * (n + 1))); return call(path, body, n + 1); } if (r.status === 429) throw Object.assign(new Error('ERP_BUSY'), { busy: true }); if (r.status === 401 || r.status === 419) throw new Error('ERP_AUTH'); const t = await r.text(); let j; try { j = JSON.parse(t); } catch (e) { throw new Error('ERP_AUTH'); } if (r.status === 422 || r.status === 500) return { status: false, message: j.message }; return j; };
  const page = async p => { const r = await fetch(p, { credentials: 'same-origin' }); return r.text(); };
  const ops = erpOps(call, page);
  const box = document.createElement('div'); box.id = 'szb';
  box.innerHTML = '<style>#szb{position:fixed;right:16px;bottom:16px;z-index:2147483647;width:300px;font:13px/1.45 system-ui,sans-serif;color:#fff;background:linear-gradient(160deg,#3a0f2b,#1d0b1a);border:1px solid rgba(255,143,192,.4);border-radius:18px;box-shadow:0 20px 50px -10px rgba(255,79,154,.55);overflow:hidden}#szb h4{margin:0;padding:12px 14px;font-size:14px;display:flex;align-items:center;gap:8px;background:linear-gradient(90deg,#ff4f9a,#a879ff)}#szb h4 i{width:9px;height:9px;border-radius:50%;background:#34d399;box-shadow:0 0 0 0 rgba(52,211,153,.7);animation:szp 1.6s infinite}#szb h4 i.off{background:#f87171;animation:none}#szb h4 b{flex:1}#szb h4 button{background:none;border:0;color:#fff;font-size:16px;cursor:pointer}#szb .st{padding:10px 14px 4px;font-weight:700}#szb ul{list-style:none;margin:0;padding:4px 14px 12px;max-height:160px;overflow:auto}#szb li{padding:4px 0;border-top:1px solid rgba(255,255,255,.08);color:#f3d6e6}#szb small{display:block;padding:0 14px 12px;color:#c9a9bb}@keyframes szp{70%{box-shadow:0 0 0 8px rgba(52,211,153,0)}100%{box-shadow:0 0 0 0 rgba(52,211,153,0)}}</style><h4><i></i><b>Soniaz সেল ব্রিজ</b><button title="ছোট করুন">–</button></h4><div class="st">চালু ✅ — টেলিগ্রামের সেল এখানে এন্ট্রি হবে</div><ul></ul><small>এই ট্যাবটা খোলা রাখুন। অন্য কাজ নতুন ট্যাবে করুন।</small>';
  document.body.appendChild(box); const st = box.querySelector('.st'), ul = box.querySelector('ul'), dot = box.querySelector('h4 i');
  box.querySelector('h4 button').onclick = () => { const s = box.querySelector('ul').style; s.display = s.display === 'none' ? '' : 'none'; };
  const add = t => { const li = document.createElement('li'); li.textContent = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) + ' · ' + t; ul.prepend(li); while (ul.children.length > 30) ul.lastChild.remove(); };
  window.__szb = { box }; let fails = 0, busy = false;
  const post = (path, body) => fetch(API + path, { method: 'POST', body: JSON.stringify({ k: KEY, ...body }) }).then(r => r.json());
  async function tick() {
    if (busy) return; busy = true; let next = 5000;
    try {
      const j = await post('/erp/bridge/next', { v: 1 });
      if (j.error) { st.textContent = '⚠️ ' + j.error; dot.className = 'off'; next = 30000; }
      else {
        fails = 0; dot.className = ''; st.textContent = 'চালু ✅ — টেলিগ্রামের সেল এখানে এন্ট্রি হবে';
        if (j.job) {
          st.textContent = '⚙️ কাজ চলছে: ' + (j.name || j.job.type); add('শুরু: ' + (j.name || j.job.type));
          let res = null, err = null, unsure = false, biz = false;
          try { res = await ops.run(j.job); } catch (e) { err = String(e.message || e); unsure = !!e.unsure; biz = !!e.biz; }
          if (err === 'ERP_AUTH') { err = 'ERP_AUTH: ERP থেকে লগআউট হয়ে গেছে — এই ট্যাবে আবার লগইন করে ব্রিজ চালু করুন'; dot.className = 'off'; }
          await post('/erp/bridge/done', { id: j.job.id, ok: !err, result: res, err, unsure, biz });
          add(err ? '❌ ' + err : '✅ হয়েছে' + (res && res.invoice ? ' · ইনভয়েস ' + res.invoice : '')); next = 600;
        }
      }
    } catch (e) { fails++; dot.className = 'off'; st.textContent = '⚠️ ইন্টারনেট/সার্ভার সমস্যা — আবার চেষ্টা করছি…'; next = Math.min(60000, 5000 * fails); }
    busy = false; setTimeout(tick, next);
  }
  add('ব্রিজ চালু হলো'); tick();
}
const BRIDGE_CORS = o => ({ 'access-control-allow-origin': ERP_ORIGINS.includes(o) ? o : ERP_ORIGINS[0], 'access-control-allow-methods': 'POST,GET,OPTIONS', 'access-control-allow-headers': 'content-type', vary: 'origin' });
async function bridgeApi(req, env, u) {
  const H = BRIDGE_CORS(req.headers.get('origin') || '');
  if (req.method === 'OPTIONS') return new Response(null, { headers: H });
  if (u.pathname === '/erp/bridge.js') return new Response(`(${bridgeMain.toString()})(${erpOps.toString()}, ${JSON.stringify(SELF)});`, { headers: { 'content-type': 'application/javascript; charset=utf-8', 'cache-control': 'no-store', 'access-control-allow-origin': '*' } });
  const b = await req.json().catch(() => ({})); const key = await DB(env).get('erp:bkey');
  if (!key || b.k !== key) return Response.json({ error: 'ব্রিজ কী মিলছে না — অ্যাডমিন প্যানেল থেকে নতুন বাটনটা নিন' }, { headers: H });
  if (u.pathname === '/erp/bridge/next') {
    const prev = +(await DB(env).get('erp:bseen')) || 0; if (Date.now() - prev > 20e3) await DB(env).put('erp:bseen', String(Date.now()));
    if (Date.now() - prev > 10 * 60e3) await log(env, 'sales', 'Shop PC', 'Bridge online');
    const job = await jobNext(env);
    return Response.json({ job: job ? { id: job.id, type: job.type, data: job.data } : null, name: job ? JOBNAME[job.type] : '' }, { headers: H });
  }
  if (u.pathname === '/erp/bridge/done') {
    const job = await jobGet(env, +b.id); if (!job || job.status !== 'running' || job.via !== 'bridge') return Response.json({ ok: false }, { headers: H });
    if (!b.ok && /ERP_BUSY|ERP_AUTH|লগআউট/.test(String(b.err || ''))) { await env.DB.prepare("UPDATE jobs SET status='queued', via=NULL, err=? WHERE id=?").bind('bridge: ' + String(b.err).slice(0, 150), job.id).run(); return Response.json({ ok: true, requeued: true }, { headers: H }); }
    await jobFinish(env, job, !!b.ok, b.ok ? b.result : null, b.err, b.unsure); return Response.json({ ok: true }, { headers: H });
  }
  return Response.json({ error: 'unknown' }, { status: 404, headers: H });
}
/* a job stuck "running" for long (closed tab mid-way) is never retried automatically — the owner is told to check */
async function sweepJobs(env) {
  await jobsInit(env); const old = Date.now() - 5 * 60e3;
  const L = (await env.DB.prepare("UPDATE jobs SET status='check', err='কাজের মাঝপথে ব্রিজ বন্ধ হয়ে গেছে — ERP-তে দেখে নিন' WHERE status='running' AND upd < ? RETURNING *").bind(old).all()).results || [];
  for (const r of L) { const j = jrow(r); if (j.type === 'sale' || j.type === 'return') await ownerSay(env, j.src, `⚠️ <b>${JOBNAME[j.type]} #${j.id}</b> — শেষ হয়েছে কিনা নিশ্চিত না। ERP-র Sale Record দেখে নিন।`); }
  await env.DB.prepare("UPDATE jobs SET status='failed', err='অনেকক্ষণ অপেক্ষার পর বাতিল' WHERE status='queued' AND type IN ('match','stock','report','return_info','ping','catalog','sales_list','profit') AND at < ?").bind(Date.now() - 30 * 60e3).run();
}

/* ERP-style product search: phrase → all words → fuzzy (typos, part of a word) */
const FIND_BN = { 'হুইস্কাস': 'whiskas', 'উইস্কাস': 'whiskas', 'ক্যাটনিপ': 'catnip', 'লিটার': 'litter', 'বালি': 'litter', 'মিও': 'me-o', 'মিয়াও': 'me-o', 'স্মার্টহার্ট': 'smart heart', 'রিফ্লেক্স': 'reflex', 'ক্যাট': 'cat', 'বিড়াল': 'cat', 'বিড়াল': 'cat', 'বিলাই': 'cat', 'ডগ': 'dog', 'কুকুর': 'dog', 'শ্যাম্পু': 'shampoo', 'সাবান': 'soap', 'খাবার': 'food', 'খাওয়ার': 'food', 'ফুড': 'food', 'ট্রিট': 'treat', 'কিটেন': 'kitten', 'বাচ্চা': 'kitten', 'বেল্ট': 'belt', 'কলার': 'collar', 'গলার': 'collar', 'হারনেস': 'harness', 'দড়ি': 'leash', 'লিশ': 'leash', 'খেলনা': 'toy', 'টয়': 'toy', 'বাটি': 'bowl', 'বোল': 'bowl', 'বৌল': 'bowl', 'পানি': 'water', 'জল': 'water', 'বোতল': 'bottle', 'ওয়ানপি': 'wanpy', 'বায়োলাইন': 'bioline', 'টুনা': 'tuna', 'চিকেন': 'chicken', 'মুরগি': 'chicken', 'মাছ': 'fish', 'ফিশ': 'fish', 'ক্যান': 'can', 'কেজি': 'kg', 'গ্রাম': 'g', 'সিঙ্গেল': 'single', 'ডাবল': 'dubble', 'ডায়াপার': 'diaper', 'চিরুনি': 'comb', 'ব্রাশ': 'brush', 'ব্যাগ': 'bag', 'বল': 'ball', 'ফিডার': 'feeder', 'বেড': 'bed', 'বিছানা': 'bed', 'ঘর': 'house', 'জামা': 'dress', 'পোশাক': 'dress', 'নখ': 'nail', 'কাটার': 'cutter', 'স্ক্র্যাচার': 'scratcher', 'খাঁচা': 'cage', 'কেজ': 'cage', 'পাখি': 'bird', 'খরগোশ': 'rabbit', 'স্টিল': 'steel', 'প্লাস্টিক': 'plastic', 'ছোট': 's', 'বড়': 'l', 'মাঝারি': 'm', 'ভিটামিন': 'vitamin', 'ওষুধ': 'medicine', 'স্প্রে': 'spray', 'পাউডার': 'powder', 'ফুডবোল': 'food bowl', 'ফুটবল': 'food bowl', 'football': 'food bowl', 'foodbowl': 'food bowl', 'বাস্কেট': 'basket', 'ক্যারিয়ার': 'carrier' };
const FIND_SUF = ['গুলো', 'গুলা', 'দের', 'ের', 'এর', 'য়ের', 'টা', 'টি', 'টার', 'কে', 'তে', 'র', 'ে'];
function findBnWord(w) { if (FIND_BN[w]) return FIND_BN[w]; if (/[ঀ-৿]/.test(w)) for (const s of FIND_SUF) if (w.endsWith(s) && w.length > s.length + 1) { const b = w.slice(0, -s.length); if (FIND_BN[b]) return FIND_BN[b]; } return w; }
function findNorm(s) { return String(s || '').toLowerCase().replace(/[০-৯]/g, d => '০১২৩৪৫৬৭৮৯'.indexOf(d)).split(/\s+/).map(findBnWord).join(' ').replace(/[^a-z0-9.ঀ-৿]+/g, ' ').replace(/\s+/g, ' ').trim(); }
function findLev(a, b, max) { if (Math.abs(a.length - b.length) > max) return max + 1; let p = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { const c = [i]; let best = i; for (let j = 1; j <= b.length; j++) { c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); best = Math.min(best, c[j]); } if (best > max) return max + 1; p = c; } return p[b.length]; }
function findWord(t, words) { let best = 0; for (const w of words) { if (w === t) return 3; if (w.startsWith(t)) best = Math.max(best, 2.5); else if (t.length >= 3 && w.includes(t)) best = Math.max(best, 2); else if (t.length >= 4) { const m = t.length >= 7 ? 2 : 1; if (findLev(t, w.slice(0, t.length + m), m) <= m || findLev(t, w, m) <= m) best = Math.max(best, 1); } else if (t.length === 3 && w.length <= 5 && /^[a-z]+$/.test(t) && findLev(t, w, 1) <= 1) best = Math.max(best, 1); } return best; }
function erpFind(items, q, strong) {
  const nameAt = 2, codeAt = 1;
  const nq = findNorm(q); if (!nq) return items.slice();
  const tq = nq.split(' '); const out = [];
  for (const r of items) {
    const name = findNorm(r[nameAt]), code = String(r[codeAt] || '').toLowerCase(), hay = name + ' ' + code;
    let s = 0;
    if (code && code === nq) s = 1000;
    else if (hay.replace(/ /g, '').includes(nq.replace(/ /g, '')) && !hay.includes(nq)) s = 450;
    else if (hay.includes(nq)) s = 500 + (name.startsWith(nq) ? 50 : 0) + (/(^| )/.test(name[name.indexOf(nq) - 1] || ' ') ? 20 : 0);
    else { const words = hay.split(' '); let all = 0, n = 0; for (const t of tq) { const m = findWord(t, words); if (m) { n++; all += m; } } if (n === tq.length) s = 200 + all * 10; else if (n && tq.length > 1) s = n / tq.length * 100 + all; }
    if (s) out.push([s - name.length / 100, r]);
  }
  out.sort((a, b) => b[0] - a[0]);
  const top = out.length ? out[0][0] : 0; const cut = strong ? 199 : top >= 200 ? 150 : 0;   // when good matches exist, hide weak "some words" matches
  return out.filter(x => x[0] >= cut).map(x => x[1]);
}

async function erpChatFind(env, chat, q) {
  let cat = await DB(env).get('erp:cat', 'json'); if (!cat) { try { cat = (await catalogFresh(env)).cat; } catch (e) {} } if (!cat || !cat.items) return false;
  let L = erpFind(cat.items, q, true), near = false; if (!L.length) { L = erpFind(cat.items, q).slice(0, 12); near = true; if (!L.length || findNorm(q).split(' ').length > 4 || !/[a-z]{3}/.test(findNorm(q)) || /^(hi|hello|ok|okay|thanks|thank you|yes|no)$/i.test(q.trim())) return false; }
  const st = r => r[4] == null ? '' : r[4] <= 0 ? ' · ❌ স্টক নেই' : ` · স্টক ${qn(r[4])}`;
  const msg = `🔎 <b>ERP-তে "${esc(q)}"</b> — ${near ? 'হুবহু মেলেনি, কাছাকাছি ' : ''}${L.length}টি পণ্য (মোট ${cat.items.length}টির মধ্যে)\n\n` + L.slice(0, 15).map((r, i) => `<b>${i + 1}.</b> ${esc(r[2])}\n     ${tk(r[3])}${st(r)}${r[1] ? ' · ' + esc(r[1]) : ''}`).join('\n') + (L.length > 15 ? `\n\n…আরও ${L.length - 15}টি — প্যানেলে দেখুন` : '') + '\n\n<i>নম্বর চাপলে প্যানেলে কার্টে যাবে — দাম বদলে সেল দিন</i>';
  const btn = L.slice(0, 8).map((r, i) => ({ text: `🛒 ${i + 1}`, web_app: { url: APP_URL + '&add=' + r[0] } }));
  const kb = []; for (let i = 0; i < btn.length; i += 4) kb.push(btn.slice(i, i + 4));
  kb.push([{ text: `🔎 সবগুলো প্যানেলে দেখুন (${L.length})`, web_app: { url: APP_URL + '&q=' + encodeURIComponent(q) } }]);
  await tgSay(env, chat, msg, { reply_markup: { inline_keyboard: kb } }); return true;
}

/* ---------- Telegram mini app (🛒 সেল প্যানেল) — only the owner, checked with Telegram's signature ---------- */
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
async function tgInitOk(env, init) {
  try {
    const tok = await tgToken(env), owner = await DB(env).get('tg:owner'); if (!tok || !owner || !init) return null;
    const p = new URLSearchParams(init); const hash = p.get('hash'); p.delete('hash');
    const dcs = [...p.entries()].sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0).map(([k, v]) => k + '=' + v).join('\n'); const enc = new TextEncoder();
    const k1 = await crypto.subtle.importKey('raw', enc.encode('WebAppData'), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const k2 = await crypto.subtle.importKey('raw', await crypto.subtle.sign('HMAC', k1, enc.encode(tok)), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    if (hex(await crypto.subtle.sign('HMAC', k2, enc.encode(dcs))) !== hash) return null;
    if (Date.now() / 1000 - +p.get('auth_date') > 7 * 86400) return null;
    const u = JSON.parse(p.get('user') || '{}'); return String(u.id) === String(owner) ? { ...u, chat: owner } : null;
  } catch (e) { return null; }
}
async function catalogFresh(env, force) {
  const cat = await DB(env).get('erp:cat', 'json'); const stale = +(await DB(env).get('erp:catstale')) || 0;
  const old = !cat || force || cat.at < stale || Date.now() - cat.at > 5 * 60e3; if (!old) return { cat, refreshing: false };
  const busy = await env.DB.prepare("SELECT id FROM jobs WHERE type='catalog' AND status IN ('queued','running') AND at > ? LIMIT 1").bind(Date.now() - 10 * 60e3).first();
  if (busy) return { cat, refreshing: true };
  const r = await dispatch(env, 'catalog', { light: !!(cat && cat.items && Date.now() - (cat.fullAt || 0) < 2 * 3600e3) }, { kind: 'app' }, 'Sale panel');
  return { cat: r.done ? await DB(env).get('erp:cat', 'json') : cat, refreshing: !r.done };
}
async function tgApp(req, env, u) {
  const H = CORS; if (req.method === 'OPTIONS') return new Response(null, { headers: H });
  const j = x => Response.json(x, { headers: H }); const b = await req.json().catch(() => ({}));
  const me = await tgInitOk(env, b.init); if (!me) return Response.json({ error: 'শুধু মালিক টেলিগ্রাম থেকে খুলতে পারবেন 🔒' }, { status: 401, headers: H });
  await jobsInit(env); const who = 'Owner (Sale panel)', src = { kind: 'tg', chat: me.chat };
  const conn = async () => ({ cloud: await cloudReady(env), bridge: Date.now() - (+(await DB(env).get('erp:bseen')) || 0) < 90e3 });
  if (u.pathname === '/tgapp/boot') { const c = await catalogFresh(env, !!b.fresh); return j({ ...c, ...(await conn()), today: dhaka(), name: me.first_name || '' }); }
  if (u.pathname === '/tgapp/cat') { const cat = await DB(env).get('erp:cat', 'json'); return j({ cat, at: cat && cat.at }); }
  if (u.pathname === '/tgapp/sale') {
    const items = (Array.isArray(b.items) ? b.items : []).slice(0, 40).map(i => ({ id: +i.id, code: String(i.code || ''), name: String(i.name || '').slice(0, 200), qty: Math.round(+i.qty * 1000) / 1000, rate: Math.round(+i.rate * 100) / 100 })).filter(i => i.id && i.qty > 0 && i.rate >= 0);
    if (!items.length) return j({ error: 'কার্টে কোনো পণ্য নেই' });
    const key = String(b.key || '').slice(0, 40); if (key) { const dup = await DB(env).get('appsale:' + key); if (dup) return j({ id: +dup, dup: true }); }
    const r = await dispatch(env, 'sale', { items, discount: Math.max(0, +b.discount || 0), date: dhaka() }, src, who);
    if (key) await DB(env).put('appsale:' + key, String(r.id), { expirationTtl: 86400 });
    const job = await jobGet(env, r.id); return j({ id: r.id, status: job.status, result: job.result, err: job.err, ...(await conn()) });
  }
  if (u.pathname === '/tgapp/job') { const job = await jobGet(env, +b.id); if (!job) return j({ error: 'not found' }); return j({ id: job.id, status: job.status, result: job.result && !job.result.big ? job.result : null, err: job.err }); }
  if (u.pathname === '/tgapp/sales') { const from = /^\d{4}-\d{2}-\d{2}$/.test(b.from) ? b.from : dhaka(), to = /^\d{4}-\d{2}-\d{2}$/.test(b.to) ? b.to : from; const r = await dispatch(env, 'sales_list', { from, to }, { kind: 'app' }, who); const job = await jobGet(env, r.id); return j({ id: r.id, status: job.status, result: job.result, err: job.err, ...(await conn()) }); }
  if (u.pathname === '/tgapp/return') { const inv = String(b.invoice || '').replace(/\D/g, ''); if (!inv) return j({ error: 'ইনভয়েস নম্বর?' }); const out = await salesAct(env, { action: 'erp_return', invoice: inv, want: null }, src, who); return j({ ok: true, msg: out }); }
  return j({ error: 'unknown' });
}

/* ---------- admin panel API for the sales robot ---------- */
async function salesAdmin(req, env, u) {
  await jobsInit(env); const j = x => Response.json(x, { headers: CORS });
  if (req.method === 'GET' && u.pathname === '/admin/erp') {
    await sweepJobs(env).catch(() => {}); await tgHooks(env).catch(() => {}); let drainErr = ''; await drainQueue(env, 2).catch(e => drainErr = String(e && e.message || e));
    const jobs = ((await env.DB.prepare('SELECT * FROM jobs ORDER BY id DESC LIMIT 40').all()).results || []).map(jrow).map(x => ({ id: x.id, at: x.at, upd: x.upd, type: x.type, status: x.status, via: x.via, who: x.who, err: x.err, data: x.type === 'report' ? { from: x.data.from, to: x.data.to } : x.data, result: x.type === 'report' ? null : x.result, draft: x.dstate === 'open' ? x.draft : null, dstate: x.dstate, src: x.src.kind || '' }));
    const sales = (await env.DB.prepare('SELECT * FROM sales ORDER BY id DESC LIMIT 120').all()).results || [];
    const today = dhaka(); const sum = (await env.DB.prepare("SELECT kind, COUNT(*) n, SUM(total) t FROM sales WHERE date=? GROUP BY kind").bind(today).all()).results || [];
    return j({ cloud: { has: !!(await DB(env).get('erp:cred')), user: (await DB(env).get('erp:user')) || '', bad: +(await DB(env).get('erp:cloudbad')) || 0, err: (await DB(env).get('erp:clouderr')) || '', ping: await DB(env).get('erp:ping', 'json') }, bridge: { key: (await DB(env).get('erp:bkey')) || '', seen: +(await DB(env).get('erp:bseen')) || 0 }, tg: !!(await DB(env).get('tg:owner')), jobs, sales, robotToday: sum, cron: +(await DB(env).get('cron:last')) || 0, wa: { ...(await waCfg(env)), token: !!(await waToken(env)), closed: await waClosed(env) }, drainErr, cool: +(await DB(env).get('erp:cool')) || 0, rep: { today: await DB(env).get('erp:rep:today', 'json'), range: await DB(env).get('erp:rep:range', 'json') }, today });
  }
  const b = await req.json().catch(() => ({}));
  if (u.pathname === '/admin/erp/cred') {
    const user = String(b.u || '').trim(), pass = String(b.p || ''); if (!user || !pass) return j({ error: 'ইউজারনেম ও পাসওয়ার্ড দুটোই লিখুন' });
    try { await erpLogin(env, { u: user, p: pass }); } catch (e) { return j({ error: String(e.message || e) }); }
    await credSave(env, user, pass); await DB(env).delete('erp:cloudbad'); await DB(env).delete('erp:clouderr'); await log(env, 'sales', 'Admin panel', 'ERP cloud login saved (' + user + ')');
    await dispatch(env, 'ping', {}, { kind: 'admin' }, 'Admin panel'); return j({ ok: true });
  }
  if (u.pathname === '/admin/erp/cred-clear') { await DB(env).delete('erp:cred'); await DB(env).delete('erp:user'); await DB(env).delete('erp:sess'); ERPS = null; await log(env, 'sales', 'Admin panel', 'ERP cloud login removed'); return j({ ok: true }); }
  if (u.pathname === '/admin/erp/retry-cloud') { await DB(env).delete('erp:cloudbad'); try { ERPS = null; await DB(env).delete('erp:sess'); await erpLogin(env); await DB(env).delete('erp:clouderr'); return j({ ok: true }); } catch (e) { await DB(env).put('erp:cloudbad', String(Date.now())); await DB(env).put('erp:clouderr', String(e.message || e).slice(0, 200)); return j({ error: String(e.message || e) }); } }
  if (u.pathname === '/admin/wa') { const cfg = await waCfg(env); if (b.phoneId !== undefined) cfg.phoneId = String(b.phoneId).replace(/\D/g, ''); if (b.off !== undefined) cfg.off = !!b.off; await DB(env).put('wa:cfg', JSON.stringify(cfg)); if (b.token) { const t = String(b.token).trim(); const ok = await fetch(`${GRAPH}/${cfg.phoneId}?fields=display_phone_number,verified_name`, { headers: { authorization: 'Bearer ' + t } }).then(r => r.json()); if (ok.error) return j({ error: 'Meta did not accept this token / phone id: ' + ok.error.message }); await DB(env).put('wa:token', t); cfg.number = ok.display_phone_number; cfg.vname = ok.verified_name; await DB(env).put('wa:cfg', JSON.stringify(cfg)); } if (b.closed !== undefined) await waSetClosed(env, b.closed, 'Admin panel'); return j({ ok: true, cfg: { ...cfg }, token: !!(await waToken(env)), closed: await waClosed(env) }); }
  if (u.pathname === '/admin/erp/bridge-key') { const k = [...crypto.getRandomValues(new Uint8Array(16))].map(x => x.toString(16).padStart(2, '0')).join(''); await DB(env).put('erp:bkey', k); await log(env, 'sales', 'Admin panel', 'New shop-PC bridge key'); return j({ key: k }); }
  if (u.pathname === '/admin/erp/cmd') {
    const text = String(b.text || '').trim(); let a = salesRobot(text); if (!a) { const ai = await ownerAI(env, text); if (ai && /^erp_/.test(ai.action)) a = ai; }
    if (!a) return j({ error: 'বুঝতে পারিনি। যেমন: "সেল whiskas 2টা, catnip 1টা" · "রিটার্ন 2604410" · "আজকের সেল" · "মজুদ whiskas"' });
    if (a.action === 'erp_report' && b.range) a.key = 'range';
    const out = await salesAct(env, a, { kind: 'admin', tg: !!b.tg }, 'Admin panel'); return j({ ok: true, msg: out || 'হয়েছে' });
  }
  if (u.pathname === '/admin/erp/report') { const r = await dispatch(env, 'report', { from: b.from, to: b.to, title: 'সেল রিপোর্ট', key: b.key || 'range' }, { kind: 'admin' }, 'Admin panel'); return j({ ok: true, ...r }); }
  const m = u.pathname.match(/^\/admin\/erp\/draft\/(\d+)$/);
  if (m) { const r = await draftAct(env, +m[1], b.op, +b.i || 0, 'Admin panel', { kind: 'admin', qty: b.qty, rate: b.rate }); return j({ ok: true, msg: r.msg, state: r.state }); }
  return j({ error: 'unknown' });
}


/* =====================================================================
   WHATSAPP (Savar branch 01313230907) — Tania answers on WhatsApp too.
   Friday / "shop closed today" switch from Telegram. Every message is shown in Telegram
   with name, number and whether the customer is new or has talked before.
   ===================================================================== */
const WA_SHOP = '01313230907';
const WA_HOURS = 'শনিবার থেকে বৃহস্পতিবার (সপ্তাহে ৬ দিন) সকাল ১০টা থেকে রাত ১০টা পর্যন্ত খোলা; শুক্রবার সাপ্তাহিক বন্ধ';
const WA_VET = 'বিকেলে ভেট (পশু ডাক্তার) বসেন — আসার আগে অবশ্যই কল করে সিরিয়াল নিয়ে আসবেন';
async function waCfg(env) { return (await DB(env).get('wa:cfg', 'json')) || {}; }
async function waToken(env) { return env.WA_TOKEN || await DB(env).get('wa:token'); }
async function waClosed(env) { const c = await DB(env).get('wa:closed', 'json'); return !!(c && c.on && c.day === dhaka()); }
async function waSetClosed(env, on, who) { await DB(env).put('wa:closed', JSON.stringify({ on: !!on, day: dhaka(), at: Date.now() })); await log(env, 'robot', who || 'Owner', 'WhatsApp: shop ' + (on ? 'CLOSED today' : 'open')); }
async function waApi(env, body) {
  const cfg = await waCfg(env), tok = await waToken(env); if (!cfg.phoneId || !tok) return null;
  const r = await fetch(`${GRAPH}/${cfg.phoneId}/messages`, { method: 'POST', headers: { authorization: 'Bearer ' + tok, 'content-type': 'application/json' }, body: JSON.stringify({ messaging_product: 'whatsapp', ...body }) });
  const j = await r.json().catch(() => ({})); if (!r.ok) console.log('wa send fail', JSON.stringify(j).slice(0, 300)); return r.ok ? j : null;
}
async function waText(env, to, text) { const ok = await waApi(env, { to, type: 'text', text: { body: String(text).slice(0, 4000), preview_url: true } }); if (ok) await log(env, 'out', 'Tania (WhatsApp)', text, { wa: to }); return ok; }
async function waImage(env, to, link, caption) { return waApi(env, { to, type: 'image', image: { link, caption: String(caption || '').slice(0, 1000) } }); }
const waNum = id => '+' + String(id).replace(/\D/g, '');
function waClosedNotice(name) {
  return `আসসালামু আলাইকুম${name ? ' ' + name : ''}! 🌸 আমি তানিয়া, Soniaz Pet Mart (সাভার)-এর শপ অ্যাসিস্ট্যান্ট।\n\n🔒 আজ আমাদের দোকান বন্ধ — আজ খোলা হবে না। আগামীকাল থেকে আবার খোলা পাবেন (শনিবার–বৃহস্পতিবার সকাল ১০টা – রাত ১০টা)।\n\nআমাদের প্রতিনিধি আজ ব্যস্ত থাকায় এখনই নিজে উত্তর দিতে পারছেন না — উনি মেসেজ দেখলেই আপনাকে রিপ্লাই করবেন। এর মধ্যে কোনো পণ্যের দাম, স্টক বা কোন খাবার আপনার পোষা প্রাণীর জন্য ভালো — আমাকে জিজ্ঞেস করতে পারেন 😊\n\n🩺 ${WA_VET}।\n📞 ${WA_SHOP}`;
}
function waGreeting(name) {
  return `আসসালামু আলাইকুম${name ? ' ' + name : ''}! 🌸 আমি তানিয়া, Soniaz Pet Mart (সাভার)-এর শপ অ্যাসিস্ট্যান্ট (AI সহকারী)।\n\nআপনাকে কীভাবে সাহায্য করতে পারি? পণ্যের দাম, স্টক, খাবার বাছাই বা অর্ডার — যেকোনো কিছু জিজ্ঞেস করুন 🐾\n\n🕙 ${WA_HOURS}।\n🩺 ${WA_VET}।\n📞 ${WA_SHOP}`;
}
async function waHandle(env, m, contact, meta) {
  const from = m.from; if (!from) return;
  const S = await shop(env); const cfg = await waCfg(env);
  const name = (contact && contact.profile && contact.profile.name) || '';
  const ck = 'wa:c:' + from, cust = (await DB(env).get(ck, 'json')) || { n: 0, first: Date.now() };
  const isNew = !cust.n && !cust.hist;
  cust.n = (cust.n || 0) + 1; cust.prevLast = cust.last || 0; cust.last = Date.now(); if (name) cust.name = name;
  await DB(env).put(ck, JSON.stringify(cust));
  const sk = 'wa:s:' + from, st = (await DB(env).get(sk, 'json')) || { hist: [], order: { items: [] } }; st.order = st.order || { items: [] };
  const save = () => DB(env).put(sk, JSON.stringify(st), { expirationTtl: 60 * 60 * 24 * 60 });
  // what did they send?
  let text = '';
  if (m.type === 'text') text = m.text.body || '';
  else if (m.type === 'button') text = m.button.text || '';
  else if (m.type === 'interactive') text = (m.interactive.button_reply || m.interactive.list_reply || {}).title || '';
  else if (m.type === 'image') { text = (m.image.caption || '') + ' [ছবি পাঠিয়েছেন]'; try { const tok = await waToken(env); const meta2 = await (await fetch(`${GRAPH}/${m.image.id}`, { headers: { authorization: 'Bearer ' + tok } })).json(); const img = new Uint8Array(await (await fetch(meta2.url, { headers: { authorization: 'Bearer ' + tok } })).arrayBuffer()); const r = await env.AI.run('@cf/llava-hf/llava-1.5-7b-hf', { image: [...img], prompt: 'This photo was sent to a pet shop. In one short sentence: what pet product is it (type, brand, words on the pack, size)? If it is a pet, say which animal.', max_tokens: 80 }); const d = String(r && (r.description || r.response) || '').trim(); if (d) text = (m.image.caption || '') + ' [photo: ' + d.slice(0, 250) + ']'; } catch (e) {} }
  else if (m.type === 'audio') { try { const tok = await waToken(env); const meta2 = await (await fetch(`${GRAPH}/${m.audio.id}`, { headers: { authorization: 'Bearer ' + tok } })).json(); const buf = await (await fetch(meta2.url, { headers: { authorization: 'Bearer ' + tok } })).arrayBuffer(); const r = await env.AI.run('@cf/openai/whisper-large-v3-turbo', { audio: b64(buf), language: 'bn' }); text = String(r && r.text || '').trim(); } catch (e) {} if (!text) text = '[ভয়েস মেসেজ]'; }
  else if (m.type === 'sticker' || m.type === 'reaction') text = '👍';
  else text = '[' + m.type + ']';
  st.last = Date.now();
  await log(env, 'in', (name || waNum(from)) + ' · WhatsApp', text, { wa: from });
  // Telegram notification with who it is
  const ago2 = t => { const s = (Date.now() - t) / 1000; return s < 3600 ? Math.round(s / 60) + ' মিনিট' : s < 86400 ? Math.round(s / 3600) + ' ঘণ্টা' : Math.round(s / 86400) + ' দিন'; };
  const who = isNew ? '🆕 <b>নতুন কাস্টমার</b>' : `🔁 <b>পুরোনো কাস্টমার</b> — আগে ${cust.n - 1}টি মেসেজ, প্রথম কথা ${ago2(cust.first)} আগে${cust.prevLast ? ', শেষ ' + ago2(cust.prevLast) + ' আগে' : ''}`;
  const closed = await waClosed(env);
  const paused = st.pausedUntil && Date.now() < st.pausedUntil;
  const owner = await DB(env).get('tg:owner');
  if (owner) { const j = await tgSay(env, owner, `🟢 <b>WhatsApp (সাভার)</b> · ${who}\n👤 ${esc(name || 'নাম নেই')} · 📞 <code>${waNum(from)}</code>\n💬 ${esc(text.slice(0, 500))}${closed ? '\n🔒 আজ দোকান বন্ধ মোড চালু' : ''}${paused ? '\n⏸ তানিয়া এই চ্যাটে চুপ (আপনি উত্তর দিচ্ছেন)' : ''}\n\n↩️ এই মেসেজে রিপ্লাই দিলে কাস্টমারের WhatsApp-এ যাবে · <a href="https://wa.me/${String(from).replace(/\D/g, '')}">WhatsApp-এ খুলুন</a>`, { reply_markup: { inline_keyboard: [[{ text: closed ? '🔓 দোকান খোলা করুন' : '🔒 আজ দোকান বন্ধ', callback_data: closed ? 'wa:open' : 'wa:close' }, { text: '⏸ তানিয়া চুপ', callback_data: 'wp:' + from }]] } }); if (j && j.ok) await DB(env).put('tgmap:' + j.result.message_id, 'wa:' + from, { expirationTtl: 60 * 60 * 24 * 7 }); }
  if (cfg.off) { st.hist.push({ role: 'user', content: text }); st.hist = st.hist.slice(-12); await save(); return; }
  if (paused) { st.hist.push({ role: 'user', content: text }); st.hist = st.hist.slice(-12); await save(); return; }
  await waApi(env, { status: 'read', message_id: m.id });
  // first message: greeting (or closed notice); closed notice once a day per customer
  if (closed && st.closedDay !== dhaka()) {
    st.closedDay = dhaka(); st.greeted = st.greeted || Date.now(); await waText(env, from, waClosedNotice(name));
    if (/^\W*(hi+|hello+|hey|hlw|assalamu.*|salam|আসসালামু.*|সালাম|হাই|হ্যালো|👍)?\W*$/i.test(text)) { st.hist.push({ role: 'user', content: text }); await save(); return; }
  } else if (!st.greeted) {
    st.greeted = Date.now(); await waText(env, from, waGreeting(name));
    if (/^\W*(hi+|hello+|hey|hlw|helo|assalamu.*|salam|aslm|আসসালামু.*|সালাম|হাই|হ্যালো|ভাই|আপু|👍)?\W*$/i.test(text)) { st.hist.push({ role: 'user', content: text }); await save(); return; }
  }
  // the shop's real stock (Express Retail ERP, Savar)
  let erpLines = ''; try { const cat = await DB(env).get('erp:cat', 'json'); if (cat && cat.items) { const L = erpFind(cat.items, text.replace(/\[.*?\]/g, ' ')).slice(0, 6); if (L.length && L.length < 40) erpLines = L.map(r => `- ${r[2]} | ${taka(r[3])} | ${r[4] == null ? 'service' : r[4] > 0 ? 'in shop stock: ' + r[4] : 'OUT of stock in shop'}`).join('\n'); } } catch (e) {}
  const extra = `CHANNEL: You are replying on WhatsApp for the SAVAR branch (number ${WA_SHOP}). Do not repeat the greeting or introduce yourself again unless asked.
SHOP HOURS: ${WA_HOURS}. ${WA_VET}.
${closed ? 'TODAY THE SHOP IS CLOSED (owner switched "closed today" ON). The shop will NOT open today at all. NEVER say the shop is open today or that they can come today; if they ask to come/visit/buy in person today, say politely the shop is closed today and they can come tomorrow from 10am, or order for delivery. The shop representative is busy today and may not reply himself; he will reply when he sees the message. You CAN still answer prices, stock and product questions.' : 'Today is a normal working day — do NOT say the shop is closed (unless the customer asks about Friday: Friday is the weekly holiday).'}
${erpLines ? 'SAVAR SHOP STOCK (from the shop software — use this for availability in the shop):\n' + erpLines : ''}
WhatsApp formatting: plain text, *bold* allowed, no markdown links. Product photos with prices are sent automatically when you put ids in "show".`;
  st.hist.push({ role: 'user', content: text });
  let out = null; try { out = await think(env, S, st, text, extra); } catch (e) {}
  if (!out || !out.reply) out = { ...(out || {}), reply: closed ? `জি, আপনার মেসেজ পেয়েছি 😊 আজ দোকান বন্ধ, আমাদের প্রতিনিধি দেখলেই আপনাকে উত্তর দেবেন। জরুরি হলে 📞 ${WA_SHOP}` : `জি, আপনার মেসেজ পেয়েছি 😊 একটু অপেক্ষা করুন, আমাদের প্রতিনিধি এখনই দেখছেন। 📞 ${WA_SHOP}` };
  (out.add || []).forEach(a => { const p = byId(S, a.id); if (!p) return; const ex = st.order.items.find(i => i.id === p.id); if (ex) ex.qty = Math.max(1, +a.qty || ex.qty); else st.order.items.push({ id: p.id, qty: Math.max(1, +a.qty || 1) }); });
  if (out.name) st.order.name = out.name; if (out.address) st.order.address = out.address; if (out.area) st.order.area = out.area;
  if (out.phone && validPhone(out.phone)) st.order.phone = String(out.phone).replace(/[\s-]/g, '');
  if (!st.order.phone) st.order.phone = '0' + String(from).replace(/\D/g, '').replace(/^880?/, '');
  await waText(env, from, String(out.reply).replace(/#\d+/g, '').trim());
  const show = (out.show || []).map(id => byId(S, id)).filter(Boolean).slice(0, 4);
  for (const p of show) { const img = p.img && !String(p.img).startsWith('fsimg:') ? (String(p.img).startsWith('http') ? p.img : DATA_BASE + p.img) : null; const cap = `*${p.name}*${p.size ? ' (' + p.size + ')' : ''}\n${taka(p.price)}${p.old > p.price ? ' ~' + taka(p.old) + '~' : ''}${p.stock === 'out' ? ' · স্টকে নেই' : ''}\n${SITE}#p-${p.id}`; if (img) await waImage(env, from, img, cap); else await waText(env, from, cap); }
  if (show.length) st.lastShown = show.map(p => p.id);
  st.hist.push({ role: 'assistant', content: String(out.reply) }); st.hist = st.hist.slice(-12);
  if (out.confirm && st.order.items.length && st.order.name && st.order.address) {
    const o = st.order, ot = orderText(S, o, true), id = 'SZ' + Date.now().toString(36).toUpperCase().slice(-6);
    const rec = { id, at: new Date().toISOString(), wa: from, channel: 'WhatsApp', name: o.name, phone: o.phone, address: o.address, area: o.area || '', items: ot.items.map(i => ({ id: i.p.id, name: i.p.name, price: i.p.price, qty: i.qty })), sub: ot.sub, fee: ot.fee, total: ot.total, status: 'new' };
    await DB(env).put('order:' + id, JSON.stringify(rec), { expirationTtl: 60 * 60 * 24 * 120 }); const list = (await DB(env).get('orders', 'json')) || []; list.unshift(id); await DB(env).put('orders', JSON.stringify(list.slice(0, 500)));
    st.order = { items: [] }; await log(env, 'order', rec.name + ' · WhatsApp', `অর্ডার ${id} · ${taka(rec.total)}`, { wa: from, id });
    await waText(env, from, `✅ ধন্যবাদ ${o.name}! আপনার অর্ডার নেওয়া হয়েছে।\nঅর্ডার নং: ${id}\n\n${ot.text}\n\n📍 ${o.address}\n📞 ${o.phone}\n\nক্যাশ অন ডেলিভারি। আমাদের টিম শীঘ্রই ফোন করে কনফার্ম করবে 💕`);
    if (owner) await tgSay(env, owner, `🛒 <b>WhatsApp অর্ডার ${id}</b>\n👤 ${esc(rec.name)} · 📞 ${esc(rec.phone)}\n📍 ${esc(rec.address)}\n${rec.items.map(i => '• ' + esc(i.name) + ' ×' + i.qty).join('\n')}\n<b>মোট ${taka(rec.total)}</b>`);
  }
  if (out.handoff && owner) await tgSay(env, owner, `🙋 WhatsApp কাস্টমার ${esc(name || waNum(from))} মানুষের সাথে কথা বলতে চান — রিপ্লাই দিন।`);
  await save();
}
/* WhatsApp webhook events (messages, and echoes of what you send from the phone app in coexistence) */
async function waEvents(env, data) {
  for (const e of data.entry || []) for (const ch of e.changes || []) {
    const v = ch.value || {};
    if (ch.field === 'messages' && v.messages) for (const m of v.messages) { const c = (v.contacts || []).find(x => x.wa_id === m.from) || (v.contacts || [])[0]; await waHandle(env, m, c, v.metadata).catch(err => console.log('wa err', String(err && err.stack || err).slice(0, 400))); }
    if (ch.field === 'smb_message_echoes' && v.message_echoes) for (const m of v.message_echoes) {  // you replied from the phone → Tania stays quiet 3 h in that chat
      const to = m.to; if (!to) continue; const sk = 'wa:s:' + to, st = (await DB(env).get(sk, 'json')) || { hist: [], order: { items: [] }, greeted: Date.now() };
      st.pausedUntil = Date.now() + 3 * 3600e3; st.hist = (st.hist || []).concat({ role: 'assistant', content: (m.text && m.text.body) || '' }).slice(-12); await DB(env).put(sk, JSON.stringify(st), { expirationTtl: 60 * 60 * 24 * 60 });
      await log(env, 'human', 'Owner (WhatsApp app)', (m.text && m.text.body) || '(media)', { wa: to });
    }
  }
}

/* ---------- admin API (orders) — only Soniaz admins signed in with Google (Firebase ID token) ---------- */
const ADMINS = ['soniazpetsavar@gmail.com'];
let JWKS = null;
async function teamList(env) { try { return (await DB(env).get('team', 'json')) || []; } catch (e) { return []; } }
async function adminOk(req, env) {
  try {
    const tok = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, ''); const [h, p, sg] = tok.split('.');
    const dec = s => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))));
    const H = dec(h), P = dec(p), now = Date.now() / 1000;
    if (P.aud !== 'soniaz-website' || P.iss !== 'https://securetoken.google.com/soniaz-website' || P.exp < now || !P.email_verified) return false;
    const em = String(P.email).toLowerCase(); if (!ADMINS.includes(em) && !(await teamList(env)).some(x => x.email === em)) return false;
    if (!JWKS || JWKS.t < Date.now() - 3600e3) JWKS = { t: Date.now(), keys: (await (await fetch('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com')).json()).keys };
    const jwk = JWKS.keys.find(k => k.kid === H.kid); if (!jwk) return false;
    const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    const sig = Uint8Array.from(atob(sg.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
    return (await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, sig, new TextEncoder().encode(h + '.' + p))) ? em : false;
  } catch (e) { return false; }
}
const CORS = { 'access-control-allow-origin': 'https://soniazpetmart.github.io', 'access-control-allow-headers': 'authorization,content-type', 'access-control-allow-methods': 'GET,POST,OPTIONS' };
async function adminApi(req, env, u) {
  if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
  const who = await adminOk(req, env); if (!who) return Response.json({ error: 'not allowed' }, { status: 401, headers: CORS });
  const owner = ADMINS.includes(who);
  if (u.pathname === '/admin/whoami') { const T = await teamList(env), me = T.find(x => x.email === who); return Response.json({ email: who, role: owner ? 'owner' : 'team', name: me ? me.name : '' }, { headers: CORS }); }
  if (u.pathname === '/admin/team') {
    if (req.method === 'POST') {
      if (!owner) return Response.json({ error: 'শুধু মালিক টিম বদলাতে পারেন' }, { status: 403, headers: CORS });
      const b = await req.json().catch(() => ({})); let T = await teamList(env);
      const em = String(b.email || '').trim().toLowerCase();
      if (b.remove) T = T.filter(x => x.email !== em);
      else { if (!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/.test(em)) return Response.json({ error: 'সঠিক Gmail ঠিকানা দিন' }, { status: 400, headers: CORS }); if (!T.some(x => x.email === em)) T.push({ email: em, name: String(b.name || '').slice(0, 40), at: Date.now(), by: who }); }
      await DB(env).put('team', JSON.stringify(T)); await log(env, 'change', who, (b.remove ? 'Team: removed ' : 'Team: added ') + em);
      return Response.json({ ok: true, team: T }, { headers: CORS });
    }
    return Response.json({ team: await teamList(env), owner: ADMINS }, { headers: CORS });
  }
  if (u.pathname === '/admin/erp' || u.pathname.startsWith('/admin/erp/') || u.pathname === '/admin/wa') { if (!env.DB) return Response.json({ error: 'D1 missing' }, { headers: CORS }); return salesAdmin(req, env, u); }
  { const fm = u.pathname.match(/^\/admin\/fix\/(\w+)$/); if (fm) return Response.json(await fixApi(env, fm[1]), { headers: CORS }); }
  if (req.method === 'GET' && u.pathname === '/admin/orders') {
    const ids = ((await DB(env).get('orders', 'json')) || []).slice(0, Math.min(600, +u.searchParams.get('n') || 100));
    const list = (await Promise.all(ids.map(id => DB(env).get('order:' + id, 'json')))).filter(Boolean);
    return Response.json({ orders: list, chats: +(await DB(env).get('stat:chats')) || 0 }, { headers: CORS });
  }
  if (req.method === 'GET' && u.pathname === '/admin/overview') {
    const ids = ((await DB(env).get('orders', 'json')) || []).slice(0, 60);
    const orders = (await Promise.all(ids.map(id => DB(env).get('order:' + id, 'json')))).filter(Boolean);
    let logs = [], counts = {};
    if (env.DB) { await d1init(env); logs = ((await env.DB.prepare('SELECT id, at, kind, who, text, meta FROM log ORDER BY id DESC LIMIT 150').all()).results || []); ((await env.DB.prepare('SELECT kind, COUNT(*) n FROM log WHERE at > ? GROUP BY kind').bind(Date.now() - 864e5).all()).results || []).forEach(x => counts[x.kind] = x.n); }
    const S = await shop(env); const tgOwner = await DB(env).get('tg:owner'), tgBot = await DB(env).get('tg:name');
    return Response.json({ orders, logs, counts, chats: (await DB(env).get('chats', 'json')) || [], totalChats: +(await DB(env).get('stat:chats')) || 0, linked: !!(await DB(env).get('fb:refresh')), tg: { token: !!(await tgToken(env)), owner: !!tgOwner, bot: tgBot || '' }, botOn: !TANIA_OFF && !(S.bot && S.bot.on === false), page: !!env.PAGE_TOKEN, db: !!env.DB }, { headers: CORS });
  }
  if (req.method === 'POST' && u.pathname === '/admin/link') { const b = await req.json().catch(() => ({})); if (!b.refresh) return Response.json({ error: 'missing' }, { status: 400, headers: CORS }); await DB(env).put('fb:refresh', b.refresh); IDT = null; await log(env, 'robot', 'Admin panel', 'Robot connected to website'); return Response.json({ ok: true }, { headers: CORS }); }
  if (req.method === 'POST' && u.pathname === '/admin/tg') {
    const b = await req.json().catch(() => ({})); const tok = String(b.token || '').trim(); if (!/^\d+:[\w-]{30,}$/.test(tok)) return Response.json({ error: 'That does not look like a Telegram bot token.' }, { status: 400, headers: CORS });
    const me = await (await fetch(`https://api.telegram.org/bot${tok}/getMe`)).json(); if (!me.ok) return Response.json({ error: 'Telegram did not accept this token.' }, { status: 400, headers: CORS });
    const sec = [...crypto.getRandomValues(new Uint8Array(18))].map(x => x.toString(16).padStart(2, '0')).join('');
    await DB(env).put('tg:token', tok); await DB(env).put('tg:secret', sec); await DB(env).put('tg:name', me.result.username);
    const wh = await (await fetch(`https://api.telegram.org/bot${tok}/setWebhook`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ url: `${SELF}/tg/${sec}`, secret_token: sec, allowed_updates: ['message', 'callback_query'] }) })).json(); if (wh.ok) await DB(env).put('tg:wh', '2');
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


/* ---------- website orders (public) + delivery charges (Steadfast table on the site) ---------- */
const SITE_URL = 'https://soniazpetmart.github.io';
const BRANCHES = { savar: { bn: 'সাভার শাখা', phone: '01313230907' }, mirpur: { bn: 'মিরপুর শাখা (মেইন)', phone: '01722328825' } };
const PUB_CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type', 'access-control-allow-methods': 'GET,POST,OPTIONS' };
let DELIV = null;
async function delivTable(env, force) {
  if (!force && DELIV && Date.now() - DELIV.t < 30 * 60e3) return DELIV.d;
  let d = null; try { const r = await fetch(SITE_URL + '/delivery.json?t=' + Math.floor(Date.now() / 600e3), { cf: { cacheTtl: 300 } }); if (r.ok) d = await r.json(); } catch (e) {}
  if (d && d.districts) { DELIV = { t: Date.now(), d }; await DB(env).put('deliv:cache', JSON.stringify(d), { expirationTtl: 60 * 60 * 24 * 30 }); return d; }
  d = await DB(env).get('deliv:cache', 'json'); if (d) DELIV = { t: Date.now(), d }; return d;
}
// size text → kg (rough, for the courier charge)
function itemKg(p) {
  const m = String(p.size || '').replace(/,/g, '.').match(/(\d+(?:\.\d+)?)\s*(kg|kilo|g|gm|gram|grams|ml|l|ltr|liter|litre)\b/i);
  if (!m) return 0.25; const n = +m[1], u = m[2].toLowerCase();
  return u.startsWith('k') ? n : (u === 'l' || u.startsWith('lt') || u.startsWith('li')) ? n * 0.7 : n / 1000;
}
const laneOf = id => +id === 1 ? 'dhaka' : +id === 18 ? 'sub' : 'other';
function delivFee(T, distId, kg, set) {
  const d = T && (T.districts || []).find(x => x.id === +distId); if (!d) return null;
  const ov = set && set.courier && set.courier[laneOf(d.id)], f = Array.isArray(ov) && ov.length === 3 && ov.every(x => +x >= 0) ? ov.map(Number) : d.f;
  const [f05, f1, per] = f; return kg <= 0.5 ? f05 : kg <= 1 ? f1 : f1 + Math.ceil(kg - 1) * per;
}
const ordKb = o => ({ inline_keyboard: o.status === 'new' ? [[{ text: '✅ কনফার্ম', callback_data: 'oc:' + o.id }, { text: '❌ ক্যান্সেল', callback_data: 'ox:' + o.id }]]
  : o.status === 'confirmed' || o.status === 'shipped' ? [[{ text: '🎉 ডেলিভার্ড', callback_data: 'od:' + o.id }, ...(o.status === 'confirmed' ? [{ text: '🚚 পাঠানো হয়েছে', callback_data: 'os:' + o.id }] : []), { text: '❌ ক্যান্সেল', callback_data: 'ox:' + o.id }]] : [] });
async function ordIndex(env, o) { try { if (o.phone) { const k = 'cust:' + o.phone, c = (await DB(env).get(k, 'json')) || { n: 0, ids: [] }; c.last = o.status; await DB(env).put(k, JSON.stringify(c)); } } catch (e) {} }
async function webOrder(req, env) {
  const ip = req.headers.get('cf-connecting-ip') || 'x', rk = 'rl:o:' + ip, n = +(await DB(env).get(rk)) || 0;
  if (n >= 8) return { error: 'অনেকবার চেষ্টা হয়েছে — একটু পরে আবার চেষ্টা করুন বা WhatsApp-এ অর্ডার দিন।' };
  const b = await req.json().catch(() => ({})); if (b.hp) return { ok: true, id: 'SZ0' };
  const name = String(b.name || '').trim().slice(0, 60), phone = String(b.phone || '').replace(/[\s-]/g, '').replace(/^\+?88/, ''), address = String(b.address || '').trim().slice(0, 300);
  if (name.length < 2) return { error: 'নাম লিখুন' }; if (!validPhone(phone)) return { error: 'সঠিক মোবাইল নম্বর দিন (01XXXXXXXXX)' }; if (address.length < 5) return { error: 'পুরো ঠিকানা লিখুন' };
  const S = await shop(env); const items = (Array.isArray(b.items) ? b.items : []).slice(0, 40).map(i => ({ p: byId(S, i.id), qty: Math.max(1, Math.min(50, Math.round(+i.qty || 1))) })).filter(i => i.p && i.p.stock !== 'out');
  if (!items.length) return { error: 'কার্টে কোনো পণ্য নেই' };
  const T = await delivTable(env); const dist = T && (T.districts || []).find(x => x.id === +b.district); if (!dist) return { error: 'জেলা বেছে নিন' };
  const thana = (T.thanas || []).find(t => t[0] === +b.thana && t[2] === dist.id);
  const kg = Math.round((items.reduce((a, i) => a + itemKg(i.p) * i.qty, 0) + 0.1) * 10) / 10;
  const sub = items.reduce((a, i) => a + i.p.price * i.qty, 0), free = +S.settings.freeDelivery || 1000;
  const fee = sub >= free ? 0 : (delivFee(T, dist.id, kg, S.settings) || 130);
  const branch = BRANCHES[b.branch] ? b.branch : 'savar';
  const id = 'SZ' + Date.now().toString(36).toUpperCase().slice(-6);
  const ck = 'cust:' + phone, cust = (await DB(env).get(ck, 'json')) || { n: 0, ids: [] }, returning = cust.n > 0;
  const rec = { id, at: new Date().toISOString(), src: 'web', name, phone, address, district: dist.en, districtBn: dist.bn, thana: thana ? thana[1] : '', branch, kg, note: String(b.note || '').slice(0, 200),
    items: items.map(i => ({ id: i.p.id, name: i.p.name + (i.p.size ? ' (' + i.p.size + ')' : ''), price: i.p.price, qty: i.qty })), sub, fee, total: sub + fee, status: 'new', hist: [{ s: 'new', at: Date.now(), by: 'Website' }], returning };
  await DB(env).put('order:' + id, JSON.stringify(rec), { expirationTtl: 60 * 60 * 24 * 400 });
  const list = (await DB(env).get('orders', 'json')) || []; list.unshift(id); await DB(env).put('orders', JSON.stringify(list.slice(0, 1500)));
  cust.n++; cust.ids = [id, ...cust.ids].slice(0, 20); cust.name = name; await DB(env).put(ck, JSON.stringify(cust));
  await DB(env).put(rk, String(n + 1), { expirationTtl: 3600 });
  await log(env, 'order', name, `ওয়েবসাইট অর্ডার ${id} · ${taka(rec.total)} · ${rec.items.map(i => i.name + ' ×' + i.qty).join(', ')}`, { id });
  try {
    const owner = await DB(env).get('tg:owner');
    if (owner) await tgSay(env, owner, `🛒 <b>ওয়েবসাইটে নতুন অর্ডার ${id}</b>\n${returning ? '🔁 পুরানো কাস্টমার (' + cust.n + ' নম্বর অর্ডার)' : '🆕 নতুন কাস্টমার'}\n🏪 ${BRANCHES[branch].bn}\n👤 ${esc(name)} · 📞 ${esc(phone)}\n📍 ${esc(address)}, ${esc(rec.thana ? rec.thana + ', ' : '')}${esc(dist.en)}\n\n${rec.items.map(i => '• ' + esc(i.name) + ' ×' + i.qty + ' = ' + taka(i.price * i.qty)).join('\n')}\n\nপণ্য: ${taka(sub)} · ডেলিভারি (~${kg}kg): ${fee ? taka(fee) : 'ফ্রি'}\n<b>মোট: ${taka(rec.total)}</b> (ক্যাশ অন ডেলিভারি)${rec.note ? '\n📝 ' + esc(rec.note) : ''}`, { reply_markup: ordKb(rec) });
  } catch (e) {}
  return { ok: true, id, total: rec.total, fee, sub, kg };
}
async function publicApi(req, env, u) {
  if (req.method === 'OPTIONS') return new Response(null, { headers: PUB_CORS });
  const J = (o, st) => Response.json(o, { status: st || 200, headers: PUB_CORS });
  if (req.method === 'POST' && u.pathname === '/pub/order') return J(await webOrder(req, env));
  if (u.pathname === '/pub/status') {
    const ids = String(u.searchParams.get('ids') || '').toUpperCase().split(',').filter(x => /^SZ[A-Z0-9]{3,8}$/.test(x)).slice(0, 20);
    const L = (await Promise.all(ids.map(i => DB(env).get('order:' + i, 'json')))).filter(Boolean).map(o => ({ id: o.id, status: o.status, total: o.total, at: o.at }));
    return J({ orders: L });
  }
  if (u.pathname === '/pub/ping') return J({ ok: true, at: Date.now() });
  return J({ error: 'unknown' }, 404);
}
/* ---------- admin: fix-it tools ---------- */
async function fixApi(env, what) {
  const out = { what, at: Date.now() };
  if (what === 'health') {
    const tok = await tgToken(env); let wh = null; if (tok) { try { wh = (await (await fetch(`https://api.telegram.org/bot${tok}/getWebhookInfo`)).json()).result; } catch (e) {} }
    const T = await delivTable(env); const S = await shop(env);
    let d1 = false; try { if (env.DB) { await env.DB.prepare('SELECT 1').first(); d1 = true; } } catch (e) {}
    let site = 0; try { const t = Date.now(); const r = await fetch(SITE_URL + '/?h=' + t, { cf: { cacheTtl: 0 } }); site = r.ok ? Date.now() - t : -r.status; } catch (e) { site = -1; }
    let data = 0; try { const t = Date.now(); const r = await fetch(DATA_URL, { cf: { cacheTtl: 0 } }); data = r.ok ? Date.now() - t : -r.status; } catch (e) { data = -1; }
    const cron = +(await DB(env).get('cron:last')) || 0, cat = await DB(env).get('erp:cat', 'json');
    Object.assign(out, { site, data, products: S.P.length, shopAge: Date.now() - (S.t || 0), tg: { token: !!tok, owner: !!(await DB(env).get('tg:owner')), webhook: !!(wh && wh.url), pending: wh ? wh.pending_update_count : null, lastError: wh && wh.last_error_message || '' }, cron, cronAgo: cron ? Date.now() - cron : null, d1, kv: true, deliv: T ? { n: (T.districts || []).length, updated: T.updated } : null, erp: { cred: !!(await DB(env).get('erp:cred')), bad: !!(await DB(env).get('erp:cloudbad')), catAt: cat && cat.at || 0, catN: cat && cat.items ? cat.items.length : 0 }, ai: !!env.AI, page: !!env.PAGE_TOKEN });
    return out;
  }
  if (what === 'shop') { MEM = null; await DB(env).delete('shop:cache'); const S = await shop(env); out.msg = `প্রোডাক্ট ডেটা নতুন করে লোড হয়েছে (${S.P.length}টি)`; return out; }
  if (what === 'telegram') { await DB(env).delete('tg:wh'); await DB(env).delete('tg:kbsent'); await tgHooks(env, true); out.msg = 'টেলিগ্রাম বট আবার সংযুক্ত করা হয়েছে'; return out; }
  if (what === 'erp') { await DB(env).delete('erp:cloudbad'); await DB(env).delete('erp:cool'); await DB(env).delete('erp:sess'); ERPS = null; try { await catalogFresh(env, true); out.msg = 'ERP আবার লগইন করে প্রোডাক্ট লিস্ট আপডেট হয়েছে'; } catch (e) { out.msg = 'ERP: ' + String(e.message || e).slice(0, 120); out.warn = true; } return out; }
  if (what === 'queue') { let n = 0; if (env.DB) { await jobsInit(env); const r = await env.DB.prepare("UPDATE jobs SET status='failed', err='cleared by fix-it' WHERE status IN ('queued','running') AND at < ?").bind(Date.now() - 10 * 60e3).run().catch(() => null); n = r && r.meta ? r.meta.changes : 0; } out.msg = `আটকে থাকা কাজ পরিষ্কার হয়েছে (${n})`; return out; }
  if (what === 'delivery') { DELIV = null; const T = await delivTable(env, true); out.msg = T ? `ডেলিভারি চার্জ টেবিল লোড হয়েছে (${(T.districts || []).length} জেলা)` : 'delivery.json পাওয়া যায়নি'; out.warn = !T; return out; }
  out.error = 'unknown'; return out;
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
  async scheduled(ev, env, ctx) { ctx.waitUntil((async () => { try { await DB(env).put('cron:last', String(Date.now())); if (TANIA_OFF && env.PAGE_TOKEN && !(await DB(env).get('tania:offdone'))) { const r = await fetch(`${GRAPH}/me/messenger_profile?access_token=${env.PAGE_TOKEN}`, { method: 'DELETE', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ fields: ['greeting', 'get_started', 'persistent_menu', 'ice_breakers'] }) }); await log(env, 'change', 'System', 'Tania OFF — Messenger greeting/menu removed: ' + r.status); if (r.ok) await DB(env).put('tania:offdone', '1'); } await drainQueue(env, 4); if ((await DB(env).get('erp:cred')) && new Date().getUTCMinutes() % 5 === 0) await catalogFresh(env); await sweepJobs(env); } catch (e) { console.log('cron', String(e)); } })()); },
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
      if (data.object === 'whatsapp_business_account') { ctx.waitUntil(waEvents(env, data).catch(e => console.log('wa', String(e)))); return new Response('EVENT_RECEIVED'); }
      if (data.object === 'page') {
        for (const entry of data.entry || []) for (const ev of entry.messaging || []) {
          // a person from the page replied by hand → Tania stays quiet in that chat for 3 hours
          if (ev.message && ev.message.is_echo) { if (!ev.message.app_id && ev.recipient && ev.recipient.id) ctx.waitUntil((async () => { await log(env, 'human', 'Page admin', ev.message.text || '(attachment)', { psid: ev.recipient.id }); const k = 's:' + ev.recipient.id; const st = (await DB(env).get(k, 'json')) || { hist: [], order: { items: [] }, greeted: Date.now() }; st.pausedUntil = Date.now() + 3 * 3600e3; await DB(env).put(k, JSON.stringify(st), { expirationTtl: 60 * 60 * 24 * 30 }); })()); continue; }
          if (ev.message || ev.postback) ctx.waitUntil(handle(env, ev).catch(e => console.log('handle error', String(e && e.stack || e).slice(0, 500))));
        }
      }
      return new Response('EVENT_RECEIVED');
    }
    if (u.pathname.startsWith('/tgapp/')) { try { if (!env.DB) throw new Error('D1 missing'); return await tgApp(req, env, u); } catch (e) { return Response.json({ error: String(e.message || e).slice(0, 200) }, { status: 500, headers: CORS }); } }
    if (u.pathname.startsWith('/erp/')) { try { return await bridgeApi(req, env, u); } catch (e) { return Response.json({ error: String(e.message || e).slice(0, 200) }, { status: 500, headers: BRIDGE_CORS(req.headers.get('origin') || '') }); } }
    if (u.pathname.startsWith('/pub/')) { try { return await publicApi(req, env, u); } catch (e) { return Response.json({ error: 'সার্ভারে সমস্যা — একটু পরে চেষ্টা করুন বা WhatsApp-এ অর্ডার দিন।' }, { status: 500, headers: PUB_CORS }); } }
    if (u.pathname.startsWith('/admin/')) { try { return await adminApi(req, env, u); } catch (e) { return Response.json({ error: String(e.message || e).slice(0, 200) }, { status: 500, headers: CORS }); } }
    if (req.method === 'POST' && u.pathname.startsWith('/tg/')) {
      const sec = await DB(env).get('tg:secret');
      if (!sec || u.pathname !== '/tg/' + sec || req.headers.get('x-telegram-bot-api-secret-token') !== sec) return new Response('no', { status: 403 });
      const upd = await req.json().catch(() => null); if (upd) ctx.waitUntil(tgUpdate(env, upd).catch(e => console.log('tg error', String(e && e.stack || e).slice(0, 400))).then(() => drainQueue(env, 2)).catch(() => {}));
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
