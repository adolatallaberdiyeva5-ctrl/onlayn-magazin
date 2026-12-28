/* Do'konning butun mantig'i shu yerda. Server ham, brauzerdagi demo ham shu faylni ishlatadi. */
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make();
  else root.ShopCore = make();
})(typeof self !== 'undefined' ? self : this, function () {
  const DAY = 864e5, TZ = 5 * 36e5; // Toshkent vaqti UTC+5
  const COLLS = ['settings', 'users', 'categories', 'products', 'orders', 'reviews', 'messages', 'notifs', 'sessions', 'receipts'];
  const NEXT = { new: 'confirmed', confirmed: 'shipping', shipping: 'delivered' };

  class ShopError extends Error { constructor(code, info) { super(code); this.code = code; this.info = info || {}; } }
  const fail = (code, info) => { throw new ShopError(code, info); };

  /* --- kiritilgan ma'lumotni tekshirish --- */
  const str = (v, max, min) => {
    v = typeof v === 'string' ? v.trim() : '';
    if (v.length < (min || 0)) fail('required');
    if (v.length > max) fail('tooLong');
    return v;
  };
  const int = (v, min, max) => {
    const n = typeof v === 'string' && v.trim() === '' ? NaN : Number(v);
    if (!Number.isInteger(n) || n < min || n > max) fail('badNumber');
    return n;
  };
  const pair = (v, max, min) => {
    v = v || {};
    const uz = str(v.uz, max, min), ru = str(v.ru, max);
    return { uz, ru: ru || uz };
  };
  const phone = v => {
    let d = String(v || '').replace(/\D/g, '');
    if (d.length === 9) d = '998' + d;
    if (!/^998\d{9}$/.test(d)) fail('badPhone');
    return '+' + d;
  };
  const address = a => {
    a = a || {};
    const out = { text: str(a.text, 300), lat: null, lng: null };
    if (a.lat !== null && a.lat !== undefined && a.lat !== '') {
      const lat = Number(a.lat), lng = Number(a.lng);
      if (!(Math.abs(lat) <= 90 && Math.abs(lng) <= 180)) fail('badGeo');
      out.lat = +lat.toFixed(6); out.lng = +lng.toFixed(6);
    }
    return out;
  };
  const DATA_IMG = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;
  const image = v => {
    if (typeof v !== 'string' || v.length > 3e6 ||
      !(/^art:[a-z]+:[a-z]+(:zoom)?$/.test(v) || /^\/uploads\/[a-f0-9]{32}\.(png|jpg|webp)$/.test(v) || DATA_IMG.test(v))) fail('badImage');
    return v;
  };

  /* env: { db, hash(pw,salt), token(), saveImage(dataUrl), now(), tg: [] - Telegram navbati (bo'lmasa, o'chiq) }  db: { all(c), get(c,id), put(c,row), del(c,id) } */
  function create(env) {
    const { db } = env;
    const now = env.now || Date.now;
    const id = () => env.token().slice(0, 12);
    const shop = () => db.get('settings', 'shop');
    const user = uid => db.get('users', uid);
    const attempts = env.attempts || new Map();

    const prefs = () => ({ lang: 'uz', theme: 'light', pay: 'cash', nOrders: true, nChat: true, nBrowser: false });
    const makeUser = o => {
      const salt = env.token();
      return Object.assign({ id: id(), role: 'customer', login: '', phone: '', name: '', address: { text: '', lat: null, lng: null }, prefs: prefs(), createdAt: now(), blocked: false, salt, pass: env.hash(o.password, salt) },
        Object.fromEntries(Object.entries(o).filter(([k]) => k !== 'password')));
    };
    const pubUser = u => u && { id: u.id, role: u.role, owner: !!u.owner, login: u.login, phone: u.phone, name: u.name, address: u.address, prefs: u.prefs, createdAt: u.createdAt, blocked: u.blocked };

    const notify = (to, type, info) => {
      if (to !== 'admin') {
        const u = user(to); if (!u) return;
        if (type === 'chat' ? !u.prefs.nChat : !u.prefs.nOrders) return;
      }
      db.put('notifs', { id: id(), to, type, info: info || {}, at: now(), read: false });
    };
    /* --- Telegram: faqat adminga boradigan xabarlar. Matn oddiy (HTML emas), mijoz yozgani bezakka aylanmaydi --- */
    const tgRow = () => db.get('settings', 'tg');
    const ownerLang = () => { const o = db.all('users').find(x => x.owner); return o && o.prefs.lang === 'ru' ? 'ru' : 'uz'; };
    const tell = make => {
      const c = tgRow(); if (!env.tg || !c || !c.chats.length) return;
      const ru = ownerLang() === 'ru', [text, path] = make((uz, r) => ru ? r : uz, x => ru ? x.ru : x.uz);
      env.tg.push({ token: c.token, chats: c.chats.map(x => x.id), text, path });
    };
    const som = n => String(n).replace(/\B(?=(\d{3})+$)/g, ' ');
    const tellOrder = (o, uz, ru) => tell(t => [`${t(uz, ru)}: №${o.no}\n${o.name}, ${o.phone}\n${t('Jami', 'Итого')}: ${som(o.total)} ${t("so'm", 'сум')}`, '#admin-order-' + o.id]);
    const tgPub = () => { const c = tgRow(); return { can: !!env.tg, bot: c ? c.bot : '', code: c ? c.code : '', chats: c ? c.chats : [] }; };
    const inbox = u => u.role === 'admin' ? 'admin' : u.id;

    const ratings = () => {
      const m = {};
      for (const r of db.all('reviews')) if (!r.hidden) { const x = m[r.productId] = m[r.productId] || { n: 0, s: 0 }; x.n++; x.s += r.rating; }
      return m;
    };
    const pubProduct = (p, m) => { const r = m[p.id]; return Object.assign({}, p, { views: undefined, rating: r ? r.s / r.n : 0, reviews: r ? r.n : 0 }); };
    const catalog = u => {
      const m = ratings(), adm = u && u.role === 'admin';
      return db.all('products').filter(p => !p.deleted && (adm || p.active)).map(p => pubProduct(p, m)).sort((a, b) => b.createdAt - a.createdAt);
    };
    const live = o => o.status !== 'cancelled';
    const restock = items => {
      for (const it of items) {
        const p = db.get('products', it.productId); if (!p) continue;
        const s = p.sizes.find(x => x.size === it.size); if (s) { s.stock += it.qty; db.put('products', p); }
      }
    };
    const orderFor = (u, oid) => {
      const o = db.get('orders', oid);
      if (!o || (u.role !== 'admin' && o.userId !== u.id)) fail('notFound');
      return o;
    };
    const returnUntil = o => o.status === 'delivered' && !o.ret ? o.deliveredAt + shop().returnDays * DAY : 0;
    const pubOrder = o => Object.assign({}, o, { returnUntil: returnUntil(o), hasReceipt: !!db.get('receipts', o.id), customer: (u => u ? { id: u.id, name: u.name, phone: u.phone } : null)(user(o.userId)) });
    const revenueOf = o => live(o) ? o.subtotal - (o.ret && o.ret.status === 'completed' ? o.ret.amount : 0) : 0;
    const cancel = (o, by) => {
      o.status = 'cancelled'; o.history.push({ s: 'cancelled', at: now(), by });
      if (o.payStatus === 'paid' || o.payStatus === 'claimed') o.payStatus = 'refund_due';
      restock(o.items); db.put('orders', o);
    };
    const startSession = u => {
      const t = env.token() + env.token();
      db.put('sessions', { id: t, userId: u.id, at: now() });
      return t;
    };
    const killSessions = (uid, keep) => db.all('sessions').filter(s => s.userId === uid && s.id !== keep).forEach(s => db.del('sessions', s.id));
    const unread = u => {
      const box = inbox(u);
      return {
        notifs: db.all('notifs').filter(n => n.to === box && !n.read).length,
        chat: db.all('messages').filter(m => !m.read && (u.role === 'admin' ? m.from === 'user' : m.from === 'admin' && m.userId === u.id)).length,
        latest: db.all('notifs').filter(n => n.to === box && !n.read).sort((a, b) => b.at - a.at).slice(0, 3)
      };
    };
    const addressRequired = a => { const x = address(a); if (x.text.length < 5) fail('needAddress'); return x; };
    const newPass = (p, min) => { if (typeof p !== 'string' || p.length < min || p.length > 200) fail('weakPass', { min }); return p; };

    /* Har bir amal: [kim bajara oladi, funksiya].  '*' - hamma, 'u' - kirgan foydalanuvchi, 'c' - mijoz, 'a' - admin, 'o' - bosh admin */
    const A = {
      init: ['*', (d, { u }) => ({ user: pubUser(u), settings: shop(), categories: db.all('categories').slice().sort((a, b) => a.sort - b.sort), products: catalog(u), unread: u ? unread(u) : null })],
      poll: ['u', (d, { u }) => unread(u)],

      register: ['*', (d) => {
        const ph = phone(d.phone);
        if (db.all('users').some(x => x.phone === ph)) fail('phoneTaken');
        const u = makeUser({ name: str(d.name, 80, 2), phone: ph, login: ph, password: newPass(d.password, 8) });
        if (d.lang === 'ru') u.prefs.lang = 'ru';
        db.put('users', u);
        notify('admin', 'newCustomer', { name: u.name });
        return { session: startSession(u), user: pubUser(u) };
      }],
      login: ['*', (d, ctx) => {
        const raw = str(d.login, 60, 1), key = (ctx.ip || '') + '|' + raw.toLowerCase();
        const t = attempts.get(key);
        if (t && t.n >= 5 && now() - t.at < 6e4) fail('tooMany');
        const digits = raw.replace(/\D/g, ''), ph = digits.length === 9 ? '+998' + digits : '+' + digits;
        const u = db.all('users').find(x => x.login.toLowerCase() === raw.toLowerCase() || (x.phone && x.phone === ph));
        if (!u || typeof d.password !== 'string' || d.password.length > 200 || env.hash(d.password, u.salt) !== u.pass) {
          if (attempts.size > 5000) attempts.clear();
          attempts.set(key, { n: t && now() - t.at < 6e4 ? t.n + 1 : 1, at: now() });
          fail('badLogin');
        }
        if (u.blocked) fail('blocked');
        attempts.delete(key);
        return { session: startSession(u), user: pubUser(u) };
      }],
      logout: ['u', (d, ctx) => { db.del('sessions', ctx.session); return { session: null }; }],

      'me.save': ['u', (d, { u }) => {
        if (d.name !== undefined) u.name = str(d.name, 80, 2);
        if (d.phone !== undefined && u.role === 'customer') {
          const ph = phone(d.phone);
          if (db.all('users').some(x => x.phone === ph && x.id !== u.id)) fail('phoneTaken');
          u.phone = u.login = ph;
        }
        if (d.address !== undefined) u.address = address(d.address);
        db.put('users', u); return pubUser(u);
      }],
      'me.prefs': ['u', (d, { u }) => {
        const p = u.prefs;
        if (d.lang === 'uz' || d.lang === 'ru') p.lang = d.lang;
        if (d.theme === 'light' || d.theme === 'dark') p.theme = d.theme;
        if (d.pay === 'cash' || d.pay === 'card') p.pay = d.pay;
        for (const k of ['nOrders', 'nChat', 'nBrowser']) if (typeof d[k] === 'boolean') p[k] = d[k];
        db.put('users', u); return p;
      }],
      'me.password': ['u', (d, ctx) => {
        const u = ctx.u;
        if (typeof d.old !== 'string' || d.old.length > 200 || env.hash(d.old, u.salt) !== u.pass) fail('badOldPass');
        newPass(d.password, 8);
        u.salt = env.token(); u.pass = env.hash(d.password, u.salt); db.put('users', u);
        killSessions(u.id, ctx.session); return true;
      }],

      'product.view': ['*', (d, { u }) => {
        const p = db.get('products', d.id);
        if (!p || p.deleted || (!p.active && !(u && u.role === 'admin'))) fail('notFound');
        if (!u || u.role !== 'admin') { p.views = (p.views || 0) + 1; db.put('products', p); }
        const reviews = db.all('reviews').filter(r => r.productId === p.id && !r.hidden).sort((a, b) => b.at - a.at)
          .map(r => ({ id: r.id, name: (user(r.userId) || {}).name || '-', rating: r.rating, text: r.text, reply: r.reply, at: r.at, demo: !!r.demo }));
        const can = !!u && db.all('orders').some(o => o.userId === u.id && o.status === 'delivered' && o.items.some(i => i.productId === p.id)) && !db.all('reviews').some(r => r.userId === u.id && r.productId === p.id);
        return { product: pubProduct(p, ratings()), reviews, canReview: can };
      }],
      'review.add': ['c', (d, { u }) => {
        const p = db.get('products', d.productId) || fail('notFound');
        if (!db.all('orders').some(o => o.userId === u.id && o.status === 'delivered' && o.items.some(i => i.productId === p.id))) fail('buyFirst');
        if (db.all('reviews').some(r => r.userId === u.id && r.productId === p.id)) fail('reviewed');
        db.put('reviews', { id: id(), productId: p.id, userId: u.id, rating: int(d.rating, 1, 5), text: str(d.text, 1000, 3), reply: '', hidden: false, at: now() });
        notify('admin', 'review', { name: u.name, product: p.name });
        tell((t, l) => [`⭐ ${t('Yangi izoh', 'Новый отзыв')}: ${int(d.rating, 1, 5)}/5\n${l(p.name)}\n${u.name}: ${str(d.text, 1000)}`, '#admin-reviews']); return true;
      }],

      'order.create': ['c', (d, { u }) => {
        if (!Array.isArray(d.items) || !d.items.length || d.items.length > 50) fail('emptyCart');
        const merged = new Map();
        for (const it of d.items) {
          const k = it.id + '|' + it.size, q = int(it.qty, 1, 99);
          merged.set(k, { id: it.id, size: it.size, qty: q + (merged.has(k) ? merged.get(k).qty : 0) });
        }
        const lines = [...merged.values()].map(it => {
          const p = db.get('products', it.id);
          if (!p || p.deleted || !p.active) fail('gone');
          const s = p.sizes.find(x => x.size === it.size) || fail('gone');
          if (s.stock < it.qty) fail('noStock', { product: p.name, size: s.size, left: s.stock });
          return { p, s, qty: it.qty };
        });
        const pay = d.pay === 'card' ? 'card' : d.pay === 'cash' ? 'cash' : fail('required');
        const addr = addressRequired(d.address), name = str(d.name, 80, 2), ph = phone(d.phone), note = str(d.note, 500);
        const subtotal = lines.reduce((a, l) => a + l.p.price * l.qty, 0), st = shop();
        const delivery = st.freeFrom && subtotal >= st.freeFrom ? 0 : st.deliveryFee;
        // Mijoz ko'rgan summa bilan serverdagi summa farq qilsa, jimgina yozmaymiz
        if (d.expected !== undefined && Number(d.expected) !== subtotal + delivery) fail('priceChanged');
        for (const l of lines) { l.s.stock -= l.qty; db.put('products', l.p); }
        const no = db.all('orders').reduce((m, o) => Math.max(m, o.no), 1000) + 1;
        const o = { id: id(), no, userId: u.id, name, phone: ph, address: addr, note, pay, payStatus: pay === 'card' ? 'pending' : 'cod', status: 'new', subtotal, delivery, total: subtotal + delivery, createdAt: now(), deliveredAt: null, ret: null,
          items: lines.map(l => ({ productId: l.p.id, name: l.p.name, size: l.s.size, qty: l.qty, price: l.p.price, image: l.p.images[0] || '' })), history: [{ s: 'new', at: now() }] };
        db.put('orders', o);
        if (!u.address.text) { u.address = addr; db.put('users', u); }
        notify('admin', 'newOrder', { no, order: o.id, name });
        tell((t, l) => [[`🛒 ${t('Yangi buyurtma', 'Новый заказ')} №${no}`, '', ...o.items.map(i => `• ${l(i.name)} (${i.size}) × ${i.qty}: ${som(i.price * i.qty)}`), '',
          `${t('Yetkazish', 'Доставка')}: ${som(delivery)}`, `${t('Jami', 'Итого')}: ${som(o.total)} ${t("so'm", 'сум')}`,
          `${t("To'lov", 'Оплата')}: ${pay === 'card' ? t('kartaga oldindan', 'предоплата на карту') : t('yetkazilganda naqd', 'наличными при получении')}`, '',
          `👤 ${name}, ${ph}`, `📍 ${addr.text}`, addr.lat !== null ? `https://maps.google.com/?q=${addr.lat},${addr.lng}` : '', note ? `💬 ${note}` : ''].filter((x, i, a) => x || (a[i - 1] && i < a.length - 2)).join('\n'), '#admin-order-' + o.id]);
        return pubOrder(o);
      }],
      'order.mine': ['c', (d, { u }) => db.all('orders').filter(o => o.userId === u.id).sort((a, b) => b.createdAt - a.createdAt).map(pubOrder)],
      'order.get': ['u', (d, { u }) => pubOrder(orderFor(u, d.id))],
      'order.cancel': ['c', (d, { u }) => {
        const o = orderFor(u, d.id); if (o.status !== 'new') fail('badStep');
        cancel(o, 'customer'); notify('admin', 'cancelled', { no: o.no, order: o.id }); tellOrder(o, '❌ Mijoz buyurtmani bekor qildi', '❌ Клиент отменил заказ'); return pubOrder(o);
      }],
      'order.claimPaid': ['c', (d, { u }) => {
        const o = orderFor(u, d.id);
        if (o.pay !== 'card' || o.payStatus !== 'pending' || !live(o)) fail('badStep');
        if (typeof d.receipt !== 'string' || d.receipt.length > 3e6 || !DATA_IMG.test(d.receipt)) fail('needReceipt');
        db.put('receipts', { id: o.id, data: d.receipt, at: now() });
        o.payStatus = 'claimed'; db.put('orders', o);
        notify('admin', 'payClaim', { no: o.no, order: o.id }); tellOrder(o, "💳 To'lov cheki yuklandi, tekshiring", '💳 Загружен чек, проверьте оплату'); return pubOrder(o);
      }],
      'order.receipt': ['u', (d, { u }) => { const o = orderFor(u, d.id); return (db.get('receipts', o.id) || fail('notFound')).data; }],
      'order.return': ['c', (d, { u }) => {
        const o = orderFor(u, d.id);
        if (o.status !== 'delivered' || o.ret) fail('badStep');
        if (now() > returnUntil(o)) fail('returnLate', { days: shop().returnDays });
        const items = (Array.isArray(d.items) ? d.items : []).map(x => {
          const it = o.items[x.i]; if (!it) fail('notFound');
          return { productId: it.productId, name: it.name, size: it.size, price: it.price, i: x.i, qty: int(x.qty, 1, it.qty) };
        });
        if (!items.length || new Set(items.map(x => x.i)).size !== items.length) fail('pickItems');
        o.ret = { items, reason: str(d.reason, 500, 3), amount: items.reduce((a, x) => a + x.price * x.qty, 0), status: 'requested', at: now(), answer: '' };
        db.put('orders', o); notify('admin', 'returnReq', { no: o.no, order: o.id }); tellOrder(o, "↩️ Qaytarish so'rovi", '↩️ Запрос на возврат'); return pubOrder(o);
      }],

      'notif.list': ['u', (d, { u }) => db.all('notifs').filter(n => n.to === inbox(u)).sort((a, b) => b.at - a.at).slice(0, 100)],
      'notif.read': ['u', (d, { u }) => { db.all('notifs').filter(n => n.to === inbox(u) && !n.read && (!d.id || n.id === d.id)).forEach(n => { n.read = true; db.put('notifs', n); }); return unread(u); }],

      'chat.list': ['u', (d, { u }) => {
        const uid = u.role === 'admin' ? d.userId : u.id, other = u.role === 'admin' ? 'user' : 'admin';
        const list = db.all('messages').filter(m => m.userId === uid).sort((a, b) => a.at - b.at);
        list.filter(m => m.from === other && !m.read).forEach(m => { m.read = true; db.put('messages', m); });
        return list.slice(-300);
      }],
      'chat.send': ['u', (d, { u }) => {
        const adm = u.role === 'admin', uid = adm ? d.userId : u.id;
        const to = user(uid); if (!to || to.role !== 'customer') fail('notFound');
        const m = { id: id(), userId: uid, from: adm ? 'admin' : 'user', name: u.name, text: str(d.text, 2000, 1), at: now(), read: false };
        db.put('messages', m);
        if (!adm) tell(t => [`💬 ${t('Chatda yangi xabar', 'Новое сообщение в чате')}\n${u.name}: ${m.text}`, '#admin-chat']);
        // Ketma-ket xabarlarda bitta o'qilmagan bildirishnoma yetarli
        const box = adm ? uid : 'admin';
        if (!db.all('notifs').some(n => n.to === box && n.type === 'chat' && !n.read && n.info.userId === uid)) notify(box, 'chat', { userId: uid, name: u.name });
        return m;
      }],

      /* ---------------- admin ---------------- */
      'admin.upload': ['a', d => {
        if (typeof d.data !== 'string' || d.data.length > 3e6 || !DATA_IMG.test(d.data)) fail('badImage');
        return env.saveImage(d.data);
      }],
      'admin.product.save': ['a', d => {
        const old = d.id ? db.get('products', d.id) || fail('notFound') : null;
        if (!db.get('categories', d.categoryId)) fail('needCategory');
        if (!Array.isArray(d.sizes) || !d.sizes.length || d.sizes.length > 30) fail('needSizes');
        const sizes = d.sizes.map(s => ({ size: str(s.size, 20, 1), stock: int(s.stock, 0, 1e6) }));
        if (new Set(sizes.map(s => s.size)).size !== sizes.length) fail('dupSize');
        const price = int(d.price, 1, 1e10), oldPrice = d.oldPrice ? int(d.oldPrice, 0, 1e10) : 0;
        if (oldPrice && oldPrice <= price) fail('badOldPrice');
        if (!Array.isArray(d.images) || !d.images.length || d.images.length > 8) fail('needImage');
        const p = Object.assign(old || { id: id(), views: 0, createdAt: now() }, { categoryId: d.categoryId, name: pair(d.name, 120, 2), desc: pair(d.desc, 3000), material: pair(d.material, 200), color: pair(d.color, 60), price, oldPrice, sizes, images: d.images.map(image), active: !!d.active });
        db.put('products', p); return p;
      }],
      'admin.product.delete': ['a', d => { const p = db.get('products', d.id) || fail('notFound'); p.deleted = true; p.active = false; db.put('products', p); return true; }],
      'admin.category.save': ['a', d => {
        const old = d.id ? db.get('categories', d.id) || fail('notFound') : null;
        const c = Object.assign(old || { id: id(), sort: db.all('categories').reduce((m, x) => Math.max(m, x.sort), 0) + 1 }, { name: pair(d.name, 60, 2) });
        db.put('categories', c); return c;
      }],
      'admin.category.delete': ['a', d => {
        if (db.all('products').some(p => p.categoryId === d.id && !p.deleted)) fail('catUsed');
        db.del('categories', d.id); return true;
      }],
      'admin.orders': ['a', () => db.all('orders').slice().sort((a, b) => b.createdAt - a.createdAt).map(pubOrder)],
      'admin.order.next': ['a', (d, { u }) => {
        const o = orderFor(u, d.id), n = NEXT[o.status];
        if (!n || n !== d.to) fail('badStep');
        if (n === 'shipping' && o.pay === 'card' && o.payStatus !== 'paid') fail('notPaid');
        o.status = n; o.history.push({ s: n, at: now(), by: u.name });
        if (n === 'delivered') { o.deliveredAt = now(); if (o.pay === 'cash') o.payStatus = 'paid'; }
        db.put('orders', o); notify(o.userId, 'status', { no: o.no, order: o.id, s: n }); return pubOrder(o);
      }],
      'admin.order.cancel': ['a', (d, { u }) => {
        const o = orderFor(u, d.id); if (!NEXT[o.status]) fail('badStep');
        cancel(o, u.name); notify(o.userId, 'status', { no: o.no, order: o.id, s: 'cancelled' }); return pubOrder(o);
      }],
      'admin.order.pay': ['a', (d, { u }) => {
        const o = orderFor(u, d.id);
        if (o.pay !== 'card') fail('badStep');
        if (d.to === 'paid' && live(o) && ['pending', 'claimed'].includes(o.payStatus)) { o.payStatus = 'paid'; notify(o.userId, 'payOk', { no: o.no, order: o.id }); }
        else if (d.to === 'pending' && o.payStatus === 'claimed') { o.payStatus = 'pending'; db.del('receipts', o.id); notify(o.userId, 'payNo', { no: o.no, order: o.id }); }
        else if (d.to === 'refunded' && o.payStatus === 'refund_due') { o.payStatus = 'refunded'; notify(o.userId, 'refunded', { no: o.no, order: o.id }); }
        else fail('badStep');
        db.put('orders', o); return pubOrder(o);
      }],
      'admin.order.return': ['a', (d, { u }) => {
        const o = orderFor(u, d.id), r = o.ret; if (!r) fail('badStep');
        if (r.status === 'requested' && (d.to === 'approved' || d.to === 'rejected')) { r.answer = str(d.answer, 500, d.to === 'rejected' ? 3 : 0); r.status = d.to; }
        else if (r.status === 'approved' && d.to === 'completed') { r.status = 'completed'; r.doneAt = now(); restock(r.items); }
        else fail('badStep');
        db.put('orders', o); notify(o.userId, 'return', { no: o.no, order: o.id, s: r.status }); return pubOrder(o);
      }],
      'admin.customers': ['a', () => db.all('users').filter(x => x.role === 'customer').map(x => {
        const os = db.all('orders').filter(o => o.userId === x.id);
        return Object.assign(pubUser(x), { orders: os.length, spent: os.reduce((a, o) => a + revenueOf(o), 0), last: os.reduce((m, o) => Math.max(m, o.createdAt), 0) });
      }).sort((a, b) => b.createdAt - a.createdAt)],
      'admin.customer.block': ['a', d => {
        const x = user(d.id); if (!x || x.role !== 'customer') fail('notFound');
        x.blocked = !!d.blocked; db.put('users', x); if (x.blocked) killSessions(x.id); return true;
      }],
      'admin.sales': ['a', () => db.all('orders').filter(live).sort((a, b) => b.createdAt - a.createdAt).flatMap(o => o.items.map((it, i) => ({
        order: o.id, no: o.no, at: o.createdAt, deliveredAt: o.deliveredAt, userId: o.userId, customer: (user(o.userId) || {}).name || o.name, productId: it.productId, name: it.name, size: it.size, qty: it.qty, price: it.price, status: o.status,
        returned: o.ret && o.ret.status === 'completed' ? (o.ret.items.find(x => x.i === i) || { qty: 0 }).qty : 0 })))],
      'admin.reviews': ['a', () => db.all('reviews').slice().sort((a, b) => b.at - a.at).map(r => Object.assign({}, r, { user: (user(r.userId) || {}).name || '-', product: (db.get('products', r.productId) || {}).name || { uz: '-', ru: '-' } }))],
      'admin.review.save': ['a', d => {
        const r = db.get('reviews', d.id) || fail('notFound');
        if (d.reply !== undefined) { const first = !r.reply; r.reply = str(d.reply, 1000); if (first && r.reply) notify(r.userId, 'reviewReply', { product: r.productId }); }
        if (d.hidden !== undefined) r.hidden = !!d.hidden;
        db.put('reviews', r); return true;
      }],
      'admin.review.delete': ['a', d => { db.del('reviews', d.id); return true; }],
      'admin.chats': ['a', () => {
        const m = {};
        for (const x of db.all('messages')) { const c = m[x.userId] = m[x.userId] || { userId: x.userId, unread: 0, at: 0 }; if (x.at >= c.at) { c.at = x.at; c.text = x.text; c.from = x.from; } if (x.from === 'user' && !x.read) c.unread++; }
        return Object.values(m).filter(c => user(c.userId)).map(c => Object.assign(c, { name: user(c.userId).name, phone: user(c.userId).phone })).sort((a, b) => b.at - a.at);
      }],
      'admin.stats': ['a', d => {
        const days = [7, 30, 90].includes(d.days) ? d.days : 30;
        const today = Math.floor((now() + TZ) / DAY), dayOf = t => Math.floor((t + TZ) / DAY);
        const from = today - days + 1, orders = db.all('orders').filter(live);
        const cur = orders.filter(o => dayOf(o.createdAt) >= from), prev = orders.filter(o => dayOf(o.createdAt) >= from - days && dayOf(o.createdAt) < from);
        const sum = (l, f) => l.reduce((a, o) => a + f(o), 0);
        const qty = o => o.items.reduce((a, i) => a + i.qty, 0) - (o.ret && o.ret.status === 'completed' ? o.ret.items.reduce((a, i) => a + i.qty, 0) : 0);
        const pack = l => ({ revenue: sum(l, revenueOf), orders: l.length, items: sum(l, qty), avg: l.length ? Math.round(sum(l, revenueOf) / l.length) : 0 });
        const series = Array.from({ length: days }, (_, i) => ({ at: (from + i) * DAY - TZ, v: 0, n: 0 }));
        cur.forEach(o => { const s = series[dayOf(o.createdAt) - from]; if (s) { s.v += revenueOf(o); s.n++; } });
        const rt = ratings(), by = {};
        for (const o of cur) o.items.forEach((it, i) => {
          const back = o.ret && o.ret.status === 'completed' ? (o.ret.items.find(x => x.i === i) || { qty: 0 }).qty : 0;
          const x = by[it.productId] = by[it.productId] || { sold: 0, revenue: 0, last: 0 };
          x.sold += it.qty - back; x.revenue += (it.qty - back) * it.price; x.last = Math.max(x.last, o.createdAt);
        });
        const products = db.all('products').filter(p => !p.deleted || by[p.id]).map(p => Object.assign({ id: p.id, name: p.name, image: p.images[0], categoryId: p.categoryId, views: p.views || 0, stock: p.sizes.reduce((a, s) => a + s.stock, 0), rating: rt[p.id] ? rt[p.id].s / rt[p.id].n : 0, deleted: !!p.deleted }, by[p.id] || { sold: 0, revenue: 0, last: 0 }));
        const all = db.all('orders');
        return { days, now: pack(cur), prev: pack(prev), series, products,
          low: db.all('products').filter(p => !p.deleted && p.active).flatMap(p => p.sizes.filter(s => s.stock <= 3).map(s => ({ id: p.id, name: p.name, size: s.size, stock: s.stock }))).sort((a, b) => a.stock - b.stock),
          todo: { fresh: all.filter(o => o.status === 'new').length, claims: all.filter(o => o.payStatus === 'claimed' && live(o)).length, returns: all.filter(o => o.ret && ['requested', 'approved'].includes(o.ret.status)).length, refunds: all.filter(o => o.payStatus === 'refund_due').length },
          customers: db.all('users').filter(x => x.role === 'customer').length };
      }],
      'admin.settings.save': ['a', d => {
        const s = shop();
        Object.assign(s, { name: pair(d.name, 40, 2), about: pair(d.about, 400), address: pair(d.address, 200), hours: pair(d.hours, 100), phone: str(d.phone, 30, 5), cardNumber: str(d.cardNumber, 30), cardHolder: str(d.cardHolder, 60), deliveryFee: int(d.deliveryFee, 0, 1e8), freeFrom: int(d.freeFrom, 0, 1e10), returnDays: int(d.returnDays, 1, 60) });
        db.put('settings', s); return s;
      }],
      'admin.admins': ['a', () => db.all('users').filter(x => x.role === 'admin').map(pubUser)],
      'admin.admin.add': ['o', d => {
        const login = str(d.login, 40, 3);
        if (!/^[A-Za-z][A-Za-z0-9_.-]+$/.test(login)) fail('badLoginName');
        if (db.all('users').some(x => x.login.toLowerCase() === login.toLowerCase())) fail('loginTaken');
        const x = makeUser({ role: 'admin', login, name: str(d.name, 80, 2), password: newPass(d.password, 8) });
        db.put('users', x); return pubUser(x);
      }],
      'admin.admin.delete': ['o', (d, { u }) => {
        const x = user(d.id); if (!x || x.role !== 'admin') fail('notFound');
        if (x.owner || x.id === u.id) fail('ownerKeep');
        killSessions(x.id); db.del('users', x.id); return true;
      }],
      'admin.tg': ['o', () => tgPub()],
      'admin.tg.drop': ['o', d => { const c = tgRow(); if (c) { c.chats = c.chats.filter(x => x.id !== d.id); db.put('settings', c); } return tgPub(); }],
      'admin.tg.off': ['o', () => { db.del('settings', 'tg'); return tgPub(); }],
      // '_' bilan boshlangan amallarni faqat server (telegram.js) chaqiradi: ularda bot kaliti bor
      '_tg.get': ['o', () => {
        const c = tgRow() || fail('tgToken'), ru = ownerLang() === 'ru';
        return { token: c.token, code: c.code, chats: c.chats, hello: ru ? '✅ Готово! Сюда будут приходить сообщения о новых заказах.' : '✅ Ulandi! Yangi buyurtmalar haqidagi xabarlar shu yerga keladi.', test: ru ? '🔔 Проверка: сообщения магазина приходят.' : "🔔 Sinov: magazin xabarlari kelyapti." };
      }],
      '_tg.set': ['o', d => { const old = tgRow(); db.put('settings', { id: 'tg', token: d.token, bot: d.bot, code: env.token(), chats: old && old.bot === d.bot ? old.chats : [] }); return tgPub(); }],
      '_tg.add': ['o', d => {
        const c = tgRow() || fail('tgToken'); c.chats = [...c.chats.filter(x => !d.chats.some(y => y.id === x.id)), ...d.chats].slice(-10);
        c.code = env.token(); db.put('settings', c); return tgPub(); // havola bir martalik
      }],
      'admin.demo.clear': ['o', () => {
        // Demo hisobdan sinab berilgan yangi buyurtma, izoh va xabarlar ham ketadi, mahsuloti omborga qaytadi
        const demo = new Set(db.all('users').filter(x => x.demo).map(x => x.id)), mine = x => x.demo || demo.has(x.userId) || demo.has(x.to) || demo.has(x.info && x.info.userId);
        db.all('orders').filter(o => demo.has(o.userId)).forEach(o => {
          if (!o.demo && live(o) && !(o.ret && o.ret.status === 'completed')) restock(o.items);
          db.del('receipts', o.id); db.all('notifs').filter(n => n.info && n.info.order === o.id).forEach(n => db.del('notifs', n.id));
        });
        for (const c of ['orders', 'reviews', 'messages', 'notifs', 'users']) db.all(c).filter(mine).forEach(x => { if (c === 'users') killSessions(x.id); db.del(c, x.id); });
        db.all('products').forEach(p => { if (p.demo) { p.views = 0; db.put('products', p); } });
        const s = shop(); s.demo = false; db.put('settings', s); return true;
      }]
    };

    function call(action, data, ctx) {
      const def = Object.prototype.hasOwnProperty.call(A, action) ? A[action] : fail('notFound');
      const s = ctx.session ? db.get('sessions', ctx.session) : null;
      let u = s && now() - s.at < 30 * DAY ? user(s.userId) : null;
      if (u && u.blocked) u = null;
      const need = def[0];
      if (need !== '*' && !u) fail('needLogin');
      if ((need === 'a' && u.role !== 'admin') || (need === 'o' && !u.owner)) fail('forbidden');
      if (need === 'c' && u.role !== 'customer') fail('customerOnly');
      return def[1](data && typeof data === 'object' ? data : {}, { u, session: ctx.session, ip: ctx.ip });
    }
    return { call, makeUser };
  }
  return { create, ShopError, COLLS, DAY };
});
