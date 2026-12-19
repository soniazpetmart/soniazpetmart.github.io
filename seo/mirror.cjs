/* Soniaz keeps its OWN copy of the shop data and photos (data/shop.js, img/, logos/).
   The website, admin panel, SEO pages and Tania all read only this copy, so if MeowNest
   ever goes down or breaks, Soniaz keeps working with the last good copy.
   Every hour (.github/workflows/mirror.yml) this pulls fresh prices / stock / photos from MeowNest.
   If MeowNest can't be reached, or its data looks wrong, nothing is changed.
   To cut the link completely: Actions → mirror → "Disable workflow". */
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..');
const SRC = 'https://meownest-website.pages.dev/';
const OUT = path.join(ROOT, 'data', 'shop.js');

async function get(u) {
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(u, { signal: AbortSignal.timeout(30000) });
      if (r.ok) return Buffer.from(await r.arrayBuffer());
      console.log('HTTP', r.status, u);
      if (r.status === 404) return null;
    } catch (e) { console.log('error', u, e.message); }
    await new Promise(r => setTimeout(r, 3000 * (i + 1)));
  }
  return null;
}
function parse(txt) {
  try { const ctx = { window: {} }; vm.runInNewContext(txt, ctx, { timeout: 5000 }); return ctx.window.MN_SHOP_DATA; } catch (e) { return null; }
}
const isImg = v => typeof v === 'string' && !/^(https?:|data:|fsimg:|\/\/)/i.test(v) && /^[\w\-./]+\.(webp|png|jpe?g|svg|gif|avif)$/i.test(v) && !v.includes('..');
function images(o, set = new Set()) {
  if (isImg(o)) set.add(o.replace(/^\//, ''));
  else if (o && typeof o === 'object') for (const v of Object.values(o)) images(v, set);
  return set;
}

(async () => {
  const buf = await get(SRC + 'data/shop.js?t=' + Date.now());
  if (!buf) { console.log('::warning::MeowNest could not be reached — keeping Soniaz\'s saved copy'); return; }
  const txt = buf.toString('utf8'), D = parse(txt);
  if (!D || !Array.isArray(D.products) || D.products.length < 50) { console.log('::warning::MeowNest data looks wrong — keeping Soniaz\'s saved copy'); return; }
  const old = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : '';
  const O = old && parse(old);
  if (O && Array.isArray(O.products) && D.products.length < O.products.length * 0.6) {
    console.log(`::warning::Product count fell from ${O.products.length} to ${D.products.length} — keeping Soniaz's saved copy`); return;
  }
  // photos first, so the new data never points at a photo Soniaz doesn't have
  let got = 0, miss = 0;
  const list = images(D);
  for (const rel of list) {
    const fp = path.join(ROOT, rel);
    if (!fp.startsWith(ROOT + path.sep) || fs.existsSync(fp)) continue;
    const b = await get(SRC + rel);
    if (b && b.length) { fs.mkdirSync(path.dirname(fp), { recursive: true }); fs.writeFileSync(fp, b); got++; } else miss++;
  }
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  if (old !== txt) fs.writeFileSync(OUT, txt);
  console.log(`products ${D.products.length} · photos ${list.size} (new ${got}, missing ${miss}) · data ${old !== txt ? 'updated' : 'unchanged'}`);
})().catch(e => { console.error(e); process.exit(1); });
