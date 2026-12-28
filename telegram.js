/* Adminga Telegram xabarlari. Faqat serverda ishlaydi: bot kaliti brauzerga hech qachon yuborilmaydi.
   core.js xabarlarni navbatga (env.tg) qo'yadi, server esa ma'lumot bazaga yozilgandan keyin flush() bilan jo'natadi. */
'use strict';
const { ShopError } = require('./public/js/core.js');
const API = process.env.TELEGRAM_API || 'https://api.telegram.org';
const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const SITE = (process.env.SITE_URL || (host ? 'https://' + host : process.env.URL) || '').replace(/\/$/, '');

async function ask(token, method, body) {
  let r;
  try { r = await (await fetch(`${API}/bot${token}/${method}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}), signal: AbortSignal.timeout(5000) })).json(); }
  catch { throw new ShopError('tgNet'); } // asl xato matnida kalitli manzil bo'lishi mumkin, uni chiqarmaymiz
  if (r.ok) return r.result;
  throw Object.assign(new ShopError(r.error_code === 401 || r.error_code === 404 ? 'tgToken' : r.error_code === 409 ? 'tgBusy' : 'tgSend'), { why: r.description });
}
const say = (token, chat, text) => ask(token, 'sendMessage', { chat_id: chat, text: text.slice(0, 4000), link_preview_options: { is_disabled: true } });

/* Xabar ketmasa ham mijozning buyurtmasi buzilmaydi, xato faqat jurnalga yoziladi */
async function flush(queue) {
  const list = queue.splice(0);
  await Promise.all(list.flatMap(m => m.chats.map(c => say(m.token, c, m.text + (m.path && SITE ? `\n\n${SITE}/${m.path}` : '')).catch(e => console.error('telegram xabari ketmadi:', e.code, e.why || '')))));
}
/* call(amal, ma'lumot) - bazadagi amal. Huquqni har safar core.js tekshiradi */
async function handle(action, data, call) {
  if (action.startsWith('_')) throw new ShopError('notFound'); // ichki amallar tashqaridan chaqirilmaydi
  if (action === 'admin.tg.save') {
    await call('admin.tg', {});
    const token = String(data && data.token || '').trim();
    if (!/^\d{5,20}:[A-Za-z0-9_-]{30,60}$/.test(token)) throw new ShopError('tgToken');
    const me = await ask(token, 'getMe');
    return call('_tg.set', { token, bot: me.username });
  }
  if (action === 'admin.tg.link' || action === 'admin.tg.pick') {
    const c = await call('_tg.get', {});
    const ups = await ask(c.token, 'getUpdates', { offset: -100, timeout: 0, allowed_updates: ['message'] });
    const chats = new Map(), seen = new Map(), pick = action === 'admin.tg.pick' ? String(data && data.id) : '';
    for (const { message: m } of ups) {
      if (!m || typeof m.text !== 'string') continue;
      const id = String(m.chat.id), coded = /^\/start(@\w+)?\s/.test(m.text) && m.text.split(/\s+/)[1] === c.code;
      const chat = { id, name: String(m.chat.title || [m.chat.first_name, m.chat.last_name].filter(Boolean).join(' ') || m.chat.username || m.chat.id).slice(0, 80) };
      if (coded || pick === id) chats.set(id, chat);
      else if (m.chat.type === 'private' && !c.chats.some(x => x.id === id)) { seen.delete(id); seen.set(id, { ...chat, user: m.chat.username || '' }); }
    }
    // Havolasiz START bosganlar: o'zi ulanmaydi, bosh admin har birini tasdiqlaydi
    if (!chats.size && !pick && seen.size) return { found: [...seen.values()].reverse().slice(0, 5) };
    if (!chats.size) throw new ShopError('tgNoStart');
    const out = await call('_tg.add', { chats: [...chats.values()] });
    await Promise.all([...chats.keys()].map(id => say(c.token, id, c.hello).catch(() => {})));
    return out;
  }
  if (action === 'admin.tg.test') {
    const c = await call('_tg.get', {});
    if (!c.chats.length) throw new ShopError('tgNoStart');
    await Promise.all(c.chats.map(x => say(c.token, x.id, c.test)));
    return true;
  }
  return call(action, data);
}
module.exports = { handle, flush };
