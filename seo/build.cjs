/* Rebuilds every SEO page (products, categories, brands, branches, sitemap) from the LIVE shop data.
   Runs on GitHub Actions every hour (.github/workflows/seo.yml) — nothing to do by hand. */
const fs = require('fs'), path = require('path'), vm = require('vm');
const szGen = require('./gen.js');
const ROOT = path.join(__dirname, '..');
const DATA = path.join(ROOT, 'data', 'shop.js'); // Soniaz's own copy (kept fresh by seo/mirror.cjs)
const FS = 'https://firestore.googleapis.com/v1/projects/soniaz-website/databases/(default)/documents/shop/data?key=AIzaSyAoRWHFgCJQzgvgEtQrI9-Z-PxnXHaEbMI';
async function get(u, type) { for (let i = 0; i < 4; i++) { try { const r = await fetch(u); if (r.ok) return type === 'json' ? r.json() : r.text(); } catch (e) {} await new Promise(r => setTimeout(r, 3000 * (i + 1))); } throw new Error('fetch failed ' + u); }
(async () => {
  const txt = fs.readFileSync(DATA, 'utf8'); const ctx = { window: {} }; vm.runInNewContext(txt, ctx); const D = ctx.window.MN_SHOP_DATA;
  if (!D || !Array.isArray(D.products) || D.products.length < 50) throw new Error('shop data looks wrong — not touching pages');
  let ov = {}; try { const f = await get(FS, 'json'); const js = f.fields && f.fields.json && f.fields.json.stringValue; if (js) ov = JSON.parse(js); } catch (e) { console.log('no overrides', e.message); }
  const base = 'https://soniazpetmart.github.io/', fix = s => String(s || '').replace(/MeowNest\s*BD/gi, 'Soniaz Pet Mart').replace(/meownest/ig, 'Soniaz');
  const okImg = v => v && /^https?:/.test(v) ? v : (v && !/^(data:|fsimg:)/.test(v) ? 'https://soniazpetmart.github.io/' + String(v).replace(/^\//, '') : '');
  let L = D.products.map(r => { const ph = (D.photos || {})[r[0]]; return { id: +r[0], name: fix(r[1]), brand: fix(r[2]), cat: r[3], size: r[5] || '', price: +r[6] || 0, old: +r[7] || 0, stock: r[8] || 'in', pop: +r[11] || 0, desc: fix(r[12]), img: ph ? (/^https?:/.test(ph) ? ph : base + ph) : '' }; });
  L.forEach(p => { const o = (ov.products || {})[p.id]; if (!o) return; for (const k of ['name', 'brand', 'cat', 'size', 'desc', 'seoTitle', 'seoDesc']) if (o[k] != null && o[k] !== '') p[k] = String(o[k]); for (const k of ['price', 'old', 'pop']) if (o[k] != null && o[k] !== '') p[k] = +o[k]; if (o.stock) p.stock = o.stock; if (o.img) { const i = okImg(o.img); if (i) p.img = i; } if (o.hidden) p.hidden = true; });
  (ov.added || []).forEach(a => { if (!a || !a.name || !(+a.price > 0)) return; const p = { id: +a.id, name: String(a.name), brand: String(a.brand || 'Soniaz'), cat: a.cat || 'toys', size: a.size || '', price: +a.price, old: +a.old || 0, stock: a.stock || 'in', pop: +a.pop || 50, desc: a.desc || '', img: okImg(a.img), hidden: !!a.hidden }; const i = L.findIndex(x => x.id === p.id); if (i >= 0) L[i] = p; else L.unshift(p); });
  L = L.filter(p => !p.hidden && p.price > 0).map(p => ({ ...p, desc: String(p.desc || '').slice(0, 1500) }));
  const built = new Date(Date.now() + 6 * 3600e3).toISOString().slice(0, 10);
  const files = szGen({ products: L, built });
  // keep yesterday's date in the sitemap if nothing else changed (avoids a commit every run)
  for (const dir of ['p', 'c', 'b']) { const d = path.join(ROOT, dir); if (fs.existsSync(d)) for (const f of fs.readdirSync(d)) if (f.endsWith('.html') && !files[dir + '/' + f]) fs.unlinkSync(path.join(d, f)); }
  let changed = 0;
  for (const [k, v] of Object.entries(files)) { if (k === 'sitemap.xml') continue; const fp = path.join(ROOT, k); fs.mkdirSync(path.dirname(fp), { recursive: true }); const old = fs.existsSync(fp) ? fs.readFileSync(fp, 'utf8') : null; if (old !== v) { fs.writeFileSync(fp, v); changed++; } }
  const smp = path.join(ROOT, 'sitemap.xml'), oldSm = fs.existsSync(smp) ? fs.readFileSync(smp, 'utf8') : '';
  if (changed || oldSm.replace(/<lastmod>[^<]*<\/lastmod>/g, '') !== files['sitemap.xml'].replace(/<lastmod>[^<]*<\/lastmod>/g, '')) fs.writeFileSync(smp, files['sitemap.xml']);
  console.log(`products ${L.length}, files ${Object.keys(files).length}, changed ${changed}`);
})().catch(e => { console.error(e); process.exit(1); });
