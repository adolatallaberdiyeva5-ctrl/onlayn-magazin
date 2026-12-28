/* Sahifalar almashishi, umumiy menyu, hodisalar */
const NAMES = Object.keys(V).sort((a, b) => b.length - a.length), NEED = ['orders', 'order', 'chat', 'notifs', 'account'];
const route = () => { const x = location.hash.slice(1) || 'home', n = NAMES.find(k => x === k || x.startsWith(k + '-')) || 'home'; return { name: n, id: x.length > n.length ? x.slice(n.length + 1) : '' }; };
const go = x => { if (location.hash === x) render(); else location.hash = x; };
const applyLook = () => { const r = document.documentElement; r.lang = S.lang; r.dataset.theme = S.theme; $('meta[name=theme-color]').content = S.theme === 'dark' ? '#0c2a1b' : '#cbe8c0'; };

const cnt = k => h`<b class="dot" data-badge="${k}"></b>`;
function paintShell(name) {
  const adm = name.startsWith('admin'), u = S.user, st = S.settings, tools = h`<button class="icon lang" data-act="setLang" data-v="${S.lang === 'uz' ? 'ru' : 'uz'}" aria-label="${t('Русский язык', "O'zbek tili")}">${S.lang === 'uz' ? 'RU' : 'UZ'}</button><button class="icon" data-act="setTheme" data-v="${S.theme === 'dark' ? 'light' : 'dark'}" aria-label="${S.theme === 'dark' ? t('Kunduzgi rejim', 'Дневной режим') : t('Tungi rejim', 'Ночной режим')}">${ic(S.theme === 'dark' ? 'sun' : 'moon')}</button>`;
  const logo = h`<a class="logo" href="#home"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M6 26C5 13 13 6 27 6c0 13-7 21-21 20Zm0 0 11-11"/></svg>${tr(st.name)}</a>`;
  document.body.classList.toggle('is-admin', adm);
  $('.skip').textContent = t("Asosiy qismga o'tish", 'К основному содержанию');
  $('#top').innerHTML = out(adm ? h`<header class="bar"><div class="wrap">${logo}<span class="atag">${t('Admin panel', 'Админ-панель')}</span><span class="grow"></span><a class="btn ghost hide-m" href="#home">${t("Saytni ko'rish", 'Открыть сайт')}</a>${tools}<a class="icon" href="#admin-notifs" aria-label="${t('Bildirishnomalar', 'Уведомления')}">${ic('bell')}${cnt('notifs')}</a></div></header>` :
    h`<header class="bar"><div class="wrap">${logo}<form class="search" data-form="search" role="search"><label class="vh" for="hs">${t('Mahsulot qidirish', 'Поиск товаров')}</label><input id="hs" type="search" name="q" value="${name === 'catalog' ? S.f.q : ''}" placeholder="${t('Mahsulot qidirish', 'Поиск товаров')}"><button class="icon" aria-label="${t('Qidirish', 'Найти')}">${ic('search')}</button></form><a class="hphone" href="${telHref(st.phone)}">${ic('phone')}${st.phone}</a>${tools}${u ? h`<a class="icon" href="${u.role === 'admin' ? '#admin-notifs' : '#notifs'}" aria-label="${t('Bildirishnomalar', 'Уведомления')}">${ic('bell')}${cnt('notifs')}</a>` : ''}<a class="icon hide-m" href="#cart" aria-label="${t('Savat', 'Корзина')}">${ic('cart')}${cnt('cart')}</a>${u ? h`<a class="icon hide-m" href="${u.role === 'admin' ? '#admin' : '#account'}" aria-label="${u.role === 'admin' ? t('Admin panel', 'Админ-панель') : t('Hisobim', 'Мой аккаунт')}">${ic(u.role === 'admin' ? 'shield' : 'user')}</a>` : h`<a class="btn hide-m" href="#login">${t('Kirish', 'Войти')}</a>`}</div></header>`);
  $('#foot').innerHTML = out(adm ? '' : h`<footer><div class="wrap"><div>${logo}<p>${tr(st.hours)}</p><p>${tr(st.address)}</p></div><div><p>${t('Savollar uchun', 'По вопросам')}</p><a class="fphone" href="${telHref(st.phone)}">${st.phone}</a><p><a href="#chat">${t('Chatda yozish', 'Написать в чат')}</a></p></div><nav>${S.categories.map(c => h`<a href="#catalog-${c.id}">${tr(c.name)}</a>`)}</nav><nav><a href="#orders">${t('Buyurtmalarim', 'Мои заказы')}</a><a href="#account">${t('Sozlamalar', 'Настройки')}</a><a href="#admin">${t('Admin panel', 'Админ-панель')}</a></nav></div></footer>
  <nav class="tabbar" aria-label="${t('Asosiy menyu', 'Главное меню')}">${[['home', 'home', t('Bosh', 'Главная')], ['catalog', 'grid', t('Katalog', 'Каталог')], ['cart', 'cart', t('Savat', 'Корзина')], ['chat', 'chat', t('Chat', 'Чат')], u && u.role === 'admin' ? ['admin', 'shield', 'Admin'] : [u ? 'account' : 'login', 'user', u ? t('Hisobim', 'Профиль') : t('Kirish', 'Войти')]].map(([r, i, n]) => h`<a href="#${r}" class="${name === r ? 'on' : ''}">${ic(i)}${n}${r === 'cart' || r === 'chat' ? cnt(r) : ''}</a>`)}</nav>`);
  paintBadges();
}
function paintBadges() {
  const v = { notifs: S.unread.notifs, chat: S.unread.chat, cart: S.cart.reduce((a, c) => a + c.qty, 0) };
  $$('[data-badge]').forEach(b => { const n = v[b.dataset.badge]; b.textContent = n > 99 ? '99+' : n; b.hidden = !n; });
}
let turn = 0;
async function render(keep) {
  const r = route(), my = ++turn, y = scrollY; let body;
  try {
    if ((NEED.includes(r.name) || r.name.startsWith('admin')) && !S.user) { S.next = location.hash; body = V.login(r.name.startsWith('admin') ? t('Admin panelga kirish', 'Вход в админ-панель') : ''); }
    else if (r.name.startsWith('admin') && S.user.role !== 'admin') body = h`<div class="wrap page">${empty(t('Bu bo\'lim faqat admin uchun', 'Раздел только для администратора'), t("Admin hisobi bilan kirish uchun avval chiqing.", 'Чтобы войти как администратор, сначала выйдите.'), '#account', t('Sozlamalar', 'Настройки'))}</div>`;
    else body = await V[r.name](r.id);
  } catch (e) {
    if (e.code === 'needLogin') { S.user = null; S.next = location.hash; body = V.login(); }
    else { if (!e.code) console.error(e); body = h`<div class="wrap page">${empty(errText(e), t("Boshqa bo'limga o'tib ko'ring.", 'Попробуйте другой раздел.'), S.user && S.user.role === 'admin' && r.name.startsWith('admin') ? '#admin' : '#home', t('Boshiga qaytish', 'На главную'))}</div>`; }
  }
  if (my !== turn) return;
  const adm = r.name.startsWith('admin') && S.user && S.user.role === 'admin';
  paintShell(adm ? r.name : r.name.startsWith('admin') ? 'login' : r.name);
  $('#app').innerHTML = out(adm ? h`<div class="alay">${adminNav(r.name)}<div class="abody">${body}</div></div>` : body);
  const h1 = $('#app h1'); document.title = (r.name === 'home' || !h1 ? '' : h1.textContent + ' · ') + tr(S.settings.name) + (r.name === 'home' ? ': ' + t('kiyim, poyabzal va aksessuarlar', 'одежда, обувь и аксессуары') : '');
  paintBadges(); mountMaps(); if (AFTER[r.name]) AFTER[r.name]();
  const on = $('.anav .on, .tabs .on'); if (on && on.parentNode.scrollWidth > on.parentNode.clientWidth) on.parentNode.scrollLeft = on.offsetLeft - 60;
  scrollTo(0, keep === true ? y : 0);
}
async function reload() {
  const d = await api('init'); S.slowPoll = !!d.slowPoll; S.settings = d.settings; S.categories = d.categories; S.products = d.products; S.user = d.user; if (d.unread) S.unread = d.unread;
}
/* Qidiruv maydonida yozayotganda sahifa qayta chizilsa ham kursor joyida qoladi */
const live = async el => { const id = el.id, p = el.selectionStart; await render(true); const n = document.getElementById(id); if (n) { n.focus(); try { n.setSelectionRange(p, p); } catch { /* date va select uchun kerak emas */ } } };

ACT.skip = (el, e) => { e.preventDefault(); $('#app').focus(); };
ACT.setTheme = el => { S.theme = el.dataset.v; store.set('theme', S.theme); if (S.user) { S.user.prefs.theme = S.theme; api('me.prefs', { theme: S.theme }).catch(() => {}); } applyLook(); paintShell(route().name.startsWith('admin') && S.user && S.user.role === 'admin' ? route().name : route().name.replace(/^admin.*/, 'login')); $$('.seg [data-act=setTheme]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === S.theme))); };
ACT.setLang = async el => { S.lang = el.dataset.v; store.set('lang', S.lang); if (S.user) { S.user.prefs.lang = S.lang; await api('me.prefs', { lang: S.lang }).catch(() => {}); } applyLook(); render(true); };
ACT.locate = el => {
  const box = el.closest('[data-addr]'), inp = $('[name=geo]', box), no = () => { el.disabled = false; toast(t("Joyni aniqlab bo'lmadi. Brauzerda ruxsat bering yoki xaritadan belgilang.", 'Не удалось определить место. Разрешите доступ в браузере или отметьте на карте.'), 'bad'); };
  if (!navigator.geolocation) return no(); el.disabled = true;
  navigator.geolocation.getCurrentPosition(p => { el.disabled = false; const g = { lat: p.coords.latitude, lng: p.coords.longitude }; inp.value = g.lat.toFixed(6) + ', ' + g.lng.toFixed(6); if (box._map) box._map.set(g, true); toast(t('Joyingiz belgilandi', 'Место отмечено'), 'ok'); }, no, { enableHighAccuracy: true, timeout: 12000 });
};
FORM.search = async f => { S.f = { q: f.q.value, size: '', sort: 'new', sale: false, max: '' }; go('#catalog'); };

document.addEventListener('click', async e => {
  const el = e.target.closest('[data-act]'); if (!el || !ACT[el.dataset.act]) return;
  try { await ACT[el.dataset.act](el, e); } catch (x) { if (!x.code) console.error(x); toast(errText(x), 'bad'); }
});
document.addEventListener('submit', async e => {
  const form = e.target, fn = FORM[form.dataset.form]; if (!fn) return; e.preventDefault(); if (form._busy) return;
  const err = $('.err', form), btn = e.submitter; form._busy = true; if (err) err.textContent = ''; if (btn) btn.setAttribute('aria-busy', 'true');
  try { await fn(form.elements, form, btn || {}); } catch (x) { if (!x.code) console.error(x); if (x.code === 'needLogin') { S.user = null; render(); } else if (err) { err.textContent = errText(x); err.scrollIntoView({ block: 'nearest' }); } else toast(errText(x), 'bad'); }
  form._busy = false; if (btn) btn.removeAttribute('aria-busy');
});
document.addEventListener('input', e => {
  const d = e.target.dataset;
  if (d.filter) { S.f[d.filter] = e.target.type === 'checkbox' ? e.target.checked : e.target.value; $('#results').innerHTML = out(gridHtml(route().id)); }
  else if (d.live) { S[d.live] = e.target.value; clearTimeout(S.lt); S.lt = setTimeout(() => live(e.target), 250); }
});
document.addEventListener('change', async e => {
  const el = e.target, d = el.dataset;
  try {
    if (el.name === 'size' && S.pd && el.closest('.sizes')) { S.pd.size = el.value; S.pd.qty = 1; $('#pdq').textContent = 1; const s = pdSize(), x = $('#sizehint'); x.classList.remove('warn'); x.textContent = s.stock <= 3 ? t(`Oxirgi ${s.stock} dona`, `Осталось ${s.stock} шт.`) : t('Omborda bor', 'Есть в наличии'); }
    else if (d.pref) {
      if (d.pref === 'nBrowser' && el.checked && (!('Notification' in window) || await Notification.requestPermission() !== 'granted')) { el.checked = false; return toast(t('Brauzer bildirishnomaga ruxsat bermadi', 'Браузер не разрешил уведомления'), 'bad'); }
      S.user.prefs = await api('me.prefs', { [d.pref]: el.checked }); saved();
    } else if (el.name === 'pay' && el.closest('[data-paypref]')) { S.user.prefs = await api('me.prefs', { pay: el.value }); saved(); }
    else if ('pics' in d) await addPics(el);
    else if ('psort' in d) { S.psort = el.value; render(true); }
    else if (d.sf) { S.sf[d.sf] = el.value; render(true); }
  } catch (x) { if (!x.code) console.error(x); toast(errText(x), 'bad'); }
});
document.addEventListener('keydown', e => { if (e.target.id === 'chat-text' && e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); e.target.form.requestSubmit(); } });
addEventListener('hashchange', () => { if ($('#dlg').open) $('#dlg').close(); render(); });

/* Yangi xabar va bildirishnomalarni har 5 soniyada tekshirish */
const seenNotes = new Set();
async function poll() {
  if (S.user) try {
    const u = await api('poll'); S.unread = u; paintBadges(); await refreshChat();
    const fresh = u.latest.filter(n => !seenNotes.has(n.id)); u.latest.forEach(n => seenNotes.add(n.id)); const r = route();
    for (const n of fresh) { if (n.type === 'chat' && (r.name === 'chat' || r.name === 'admin-chat')) { api('notif.read', { id: n.id }).then(x => { S.unread = x; paintBadges(); }).catch(() => {}); continue; } const [, text, href] = noteView(n); toast(text, '', href); if (S.user.prefs.nBrowser && 'Notification' in window && Notification.permission === 'granted') try { new Notification(tr(S.settings.name), { body: text, icon: 'favicon.svg' }); } catch { /* ba'zi telefonlarda mavjud emas */ } }
    if (fresh.some(n => n.type !== 'chat') && ['orders', 'order', 'admin-orders', 'admin-order', 'notifs', 'admin-notifs'].includes(r.name) && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) && !$('#app details[open]')) render(true);
    if (r.name === 'chat' && S.unread.chat) { S.unread.chat = 0; paintBadges(); }
  } catch (e) { if (e.code === 'needLogin') { S.user = null; render(); } }
  const fast = ['chat', 'admin-chat'].includes(route().name); setTimeout(poll, document.hidden ? 60000 : S.slowPoll && !fast ? 20000 : 5000);
}
(async () => {
  S.lang = store.get('lang', 'uz') === 'ru' ? 'ru' : 'uz'; S.theme = store.get('theme', matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') === 'dark' ? 'dark' : 'light';
  const c = store.get('cart', []); S.cart = Array.isArray(c) ? c.filter(x => x && typeof x.id === 'string' && typeof x.size === 'string' && x.qty > 0 && x.qty < 100) : [];
  applyLook();
  try { await reload(); } catch (e) { $('#app').innerHTML = out(h`<p class="loading">${errText(e)}</p>`); return; }
  if (S.user) { S.lang = S.user.prefs.lang; S.theme = S.user.prefs.theme; applyLook(); S.unread.latest.forEach(n => seenNotes.add(n.id)); }
  await render(); poll();
})();
