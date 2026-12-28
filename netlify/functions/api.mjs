/* Netlify uchun server. Mantiq public/js/core.js da, ma'lumotlar Netlify Blobs da turadi.
   Butun baza bitta 'db' yozuvida. Yozish "o'qiganimdan beri o'zgarmagan bo'lsa" sharti bilan boradi,
   boshqa so'rov oldinroq yozib qo'ysa, amal yangi ma'lumot ustida qaytadan bajariladi. */
import crypto from 'node:crypto';
import { getStore, getDeployStore } from '@netlify/blobs';
import Core from '../../public/js/core.js';
import seed from '../../public/js/seed.js';
import tg from '../../telegram.js';

export const config = { path: ['/api/*', '/uploads/*'] };

const REF = 'blob:', TRIES = 10;
const token = () => crypto.randomBytes(16).toString('hex');
const hash = (pw, salt) => crypto.scryptSync(pw, salt, 32).toString('hex');
const json = (code, body, extra) => new Response(JSON.stringify(body), { status: code, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...extra } });
let cache = { key: '', text: '', etag: '' }; // shu nusxa ichida qayta o'qimaslik uchun

function open(context) {
  // Sinov deploylari haqiqiy mijozlar bazasiga tegmasin
  const live = !context.deploy || context.deploy.context === 'production';
  return live ? getStore({ name: 'magazin', consistency: 'strong' }) : getDeployStore({ name: 'magazin', consistency: 'strong' });
}
async function readState(store, key) {
  const known = cache.key === key ? cache : null;
  const r = await store.getWithMetadata('db', known ? { type: 'text', etag: known.etag } : { type: 'text' });
  if (!r) return null;
  if (r.data === null && known && r.etag === known.etag) return known;
  return cache = { key, text: r.data, etag: r.etag };
}
/* Bitta so'rov uchun xotiradagi baza. Rasm va cheklar alohida yozuv bo'ladi, bazada faqat havolasi qoladi. */
function session(text, attempts) {
  const src = text ? JSON.parse(text) : {}, mem = {}, blobs = [], drop = [], queue = [];
  for (const c of Core.COLLS) mem[c] = new Map((src[c] || []).map(r => [r.id, r]));
  const s = { dirty: false, blobs, drop, tg: queue };
  const db = {
    all: c => [...mem[c].values()], get: (c, id) => mem[c].get(id),
    put(c, row) {
      if (c === 'receipts' && !row.data.startsWith(REF)) { const key = 'receipts/' + row.id + '-' + token(); blobs.push([key, row.data]); row = { ...row, data: REF + key }; }
      mem[c].set(row.id, row); s.dirty = true;
    },
    del(c, id) { const old = mem[c].get(id); if (old && c === 'receipts') drop.push(old.data.slice(REF.length)); if (mem[c].delete(id)) s.dirty = true; }
  };
  const saveImage = d => {
    const m = /^data:image\/(png|jpeg|webp);base64,(.+)$/.exec(d), name = token() + '.' + (m[1] === 'jpeg' ? 'jpg' : m[1]);
    const b = Buffer.from(m[2], 'base64'); blobs.push(['uploads/' + name, b.buffer.slice(b.byteOffset, b.byteOffset + b.length)]);
    return '/uploads/' + name;
  };
  s.db = db; s.core = Core.create({ db, tg: queue, token, hash, saveImage, attempts });
  s.text = () => JSON.stringify(Object.fromEntries(Core.COLLS.map(c => [c, db.all(c)])));
  return s;
}
async function boot(store, key) {
  const s = session('', new Map()); seed(s.db, s.core, { token });
  if (process.env.ADMIN_PASSWORD) { const o = s.db.get('users', 'owner'); o.pass = hash(process.env.ADMIN_PASSWORD, o.salt); }
  await store.set('db', s.text(), { onlyIfNew: true }); // ikki so'rov birga kelsa, birinchisi qoladi
  return readState(store, key);
}
async function run(store, key, action, data, sid, ip) {
  // Parol terish urinishlari: xotira nusxalar orasida umumiy emas, shuning uchun alohida yozuvda
  const lock = action === 'login' ? 'attempts/' + crypto.createHash('sha256').update(ip + '|' + String(data && data.login).trim().toLowerCase()).digest('hex') : null;
  const tries = lock ? await store.get(lock, { type: 'json' }) : null;
  for (let i = 0; i < TRIES; i++) {
    const state = await readState(store, key) || await boot(store, key), attempts = new Map(tries || []), s = session(state.text, attempts);
    let out;
    try { out = s.core.call(action, data, { session: sid, ip }); }
    catch (e) { if (lock && e.code === 'badLogin') await store.setJSON(lock, [...attempts]); throw e; }
    if (typeof out === 'string' && out.startsWith(REF)) return store.get(out.slice(REF.length));
    await Promise.all(s.blobs.map(([k, v]) => store.set(k, v)));
    if (!s.dirty) return out;
    const text = s.text(), w = await store.set('db', text, { onlyIfMatch: state.etag });
    if (w.modified) {
      if (w.etag) cache = { key, text, etag: w.etag };
      await tg.flush(s.tg);
      if (lock && tries) await store.delete(lock);
      await Promise.all(s.drop.map(k => store.delete(k)));
      return out;
    }
    cache = { key: '', text: '', etag: '' };
    await new Promise(r => setTimeout(r, 30 + Math.random() * 90 * (i + 1)));
  }
  throw new Core.ShopError('busy');
}

export default async (req, context) => {
  const path = new URL(req.url).pathname, store = open(context), key = context.deploy && context.deploy.context !== 'production' ? String(context.deploy.id) : 'live';
  const up = /^\/uploads\/([a-f0-9]{32}\.(png|jpg|webp))$/.exec(path);
  if (up) {
    const img = await store.get('uploads/' + up[1], { type: 'arrayBuffer' });
    if (!img) return new Response('404', { status: 404 });
    return new Response(img, { headers: { 'Content-Type': 'image/' + (up[2] === 'jpg' ? 'jpeg' : up[2]), 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'public, max-age=31536000, immutable', 'Netlify-CDN-Cache-Control': 'public, max-age=31536000, immutable, durable' } });
  }
  if (!path.startsWith('/api/')) return new Response('404', { status: 404 });
  // Boshqa saytdagi forma JSON yubora olmaydi, shu bilan CSRF to'siladi
  if (req.method !== 'POST' || !/^application\/json/.test(req.headers.get('content-type') || '')) return json(405, { error: 'forbidden' });
  const action = path.slice(5), raw = await req.text(); let data;
  if (raw.length > 4e6) return json(413, { error: 'tooBig' });
  try { data = JSON.parse(raw || '{}'); } catch { return json(400, { error: 'badRequest' }); }
  const sid = (/(?:^|;\s*)sid=([a-f0-9]{64})/.exec(req.headers.get('cookie') || '') || [])[1];
  try {
    let out = await tg.handle(action, data, (a, d) => run(store, key, a, d, sid, context.ip || '')); const extra = {};
    if (out && typeof out === 'object' && 'session' in out) {
      extra['Set-Cookie'] = `sid=${out.session || ''}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${out.session ? 2592000 : 0}`;
      const { session: _, ...rest } = out; out = rest;
    }
    if (action === 'init') out = { ...out, slowPoll: true }; // har so'rov Netlify hisobidan ketadi
    return json(200, { ok: out === undefined ? null : out }, extra);
  } catch (e) {
    if (e instanceof Core.ShopError) return json(e.code === 'needLogin' ? 401 : e.code === 'busy' ? 503 : 400, { error: e.code, info: e.info });
    console.error(e); return json(500, { error: 'server' });
  }
};
