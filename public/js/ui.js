/* Umumiy yordamchilar: til, xavfsiz HTML, formatlar, belgilar, oynalar */
const S = { user: null, settings: null, categories: [], products: [], unread: { notifs: 0, chat: 0, latest: [] }, lang: 'uz', theme: 'light', cart: [], f: { q: '', size: '', sort: 'new', sale: false, max: '' } };
const store = { get(k, d) { try { const v = localStorage.getItem('barg-' + k); return v === null ? d : JSON.parse(v); } catch { return d; } }, set(k, v) { try { localStorage.setItem('barg-' + k, JSON.stringify(v)); } catch { /* xotira yopiq bo'lsa ham sayt ishlayveradi */ } } };

/* t('o'zbekcha', 'ruscha')  va  tr({uz, ru}) */
const t = (uz, ru) => S.lang === 'ru' ? ru : uz;
const tr = o => !o ? '' : (o[S.lang] || o.uz || '');

/* h`...` ichidagi har bir qiymat avtomatik himoyalanadi; tayyor HTML faqat raw() orqali kiradi */
class Raw { constructor(s) { this.s = s; } toString() { return this.s; } }
const raw = s => new Raw(s);
const esc = v => String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const out = v => v === null || v === undefined || v === false || v === true ? '' : v instanceof Raw ? v.s : Array.isArray(v) ? v.map(out).join('') : esc(v);
const h = (s, ...v) => raw(s.reduce((a, x, i) => a + x + (i < v.length ? out(v[i]) : ''), ''));

const $ = (q, el) => (el || document).querySelector(q), $$ = (q, el) => [...(el || document).querySelectorAll(q)];
const num = n => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0');
const money = n => num(n) + '\u00a0' + t("so'm", 'сум');
const short = n => n >= 1e6 ? (n / 1e6).toFixed(n >= 1e7 ? 0 : 1).replace('.0', '').replace('.', ',') + ' ' + t('mln', 'млн') : n >= 1e3 ? Math.round(n / 1e3) + ' ' + t('ming', 'тыс.') : String(n);
const MON = { uz: ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'], ru: ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'] };
const tz = at => new Date(at + 5 * 36e5); // sana har doim Toshkent vaqtida
const p2 = n => String(n).padStart(2, '0');
const dayText = at => { const d = tz(at), y = d.getUTCFullYear(), same = y === tz(Date.now()).getUTCFullYear(); return S.lang === 'ru' ? `${d.getUTCDate()} ${MON.ru[d.getUTCMonth()]}${same ? '' : ' ' + y}` : `${d.getUTCDate()}-${MON.uz[d.getUTCMonth()]}${same ? '' : ', ' + y}`; };
const clock = at => { const d = tz(at); return p2(d.getUTCHours()) + ':' + p2(d.getUTCMinutes()); };
const when = at => dayText(at) + ', ' + clock(at);
const isoDay = at => tz(at).toISOString().slice(0, 10);
const sizeName = s => s === 'Standart' ? t('Standart', 'Стандарт') : s;
const cat = id => S.categories.find(c => c.id === id);
const norm = s => String(s).toLowerCase().replace(/[ʻʼ‘’`'"]/g, '').replace(/ё/g, 'е');
const plural = (n, a, b, c) => { const m = n % 100, k = n % 10; return m > 10 && m < 20 ? c : k === 1 ? a : k > 1 && k < 5 ? b : c; };
const pcs = n => t(`${n} dona`, `${n} шт.`);

const ICON = {
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>', cart: '<path d="M5 8h14l-1.2 12H6.2L5 8ZM9 10V7a3 3 0 0 1 6 0v3"/>', bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15L6 16ZM10 21h4"/>', user: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c1-4.5 4-6 7.5-6s6.5 1.5 7.5 6"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>', moon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5Z"/>', chat: '<path d="M4 5h16v11H10l-5 4v-4H4V5Z"/>', phone: '<path d="M6 3h4l1.5 5-2.5 1.5a12 12 0 0 0 5.5 5.5L16 12.5l5 1.5v4a3 3 0 0 1-3 3C10 21 3 14 3 6a3 3 0 0 1 3-3Z"/>',
  home: '<path d="m4 11 8-7 8 7v9h-5.5v-6h-5v6H4v-9Z"/>', grid: '<path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"/>', pin: '<path d="M12 21.5s-7-6.5-7-12a7 7 0 0 1 14 0c0 5.5-7 12-7 12Z"/><circle cx="12" cy="9.5" r="2.5"/>', card: '<path d="M3 6h18v12.5H3zM3 10h18M6.5 15h4"/>', cash: '<path d="M3 7h18v10H3z"/><circle cx="12" cy="12" r="2.5"/><path d="M6 10v4M18 10v4"/>',
  back: '<path d="M9 7 4 12l5 5M4 12h10a5 5 0 0 1 0 8"/>', trash: '<path d="M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13"/>', edit: '<path d="m4 20 1-4L16 5l3 3L8 19l-4 1Z"/>', plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>', check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>', x: '<path d="m6 6 12 12M18 6 6 18"/>', left: '<path d="m14 6-6 6 6 6"/>', right: '<path d="m10 6 6 6-6 6"/>', eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/>', send: '<path d="M4 4.5 21 12 4 19.5 6.5 12 4 4.5ZM6.5 12H13"/>', out: '<path d="M10 4H4v16h6M9 12h12M17 8l4 4-4 4"/>', box: '<path d="m12 3 8.5 4.5v9L12 21l-8.5-4.5v-9L12 3ZM3.5 7.5 12 12l8.5-4.5M12 12v9"/>', chart: '<path d="M4 20h16M7 17v-5M12 17V6M17 17V9"/>', users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 19.5c.8-4 3.2-5.5 6.5-5.5s5.7 1.5 6.5 5.5M16 4.8a3.5 3.5 0 0 1 0 6.4M18 14.5c2 .8 3 2.4 3.5 5"/>', gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"/>', star: '<path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9-4.3-4.1 5.9-.8L12 3.5Z"/>', list: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>', shield: '<path d="M12 3 5 6v6c0 4.5 3 7.5 7 9 4-1.5 7-4.5 7-9V6l-7-3Z"/>', tag: '<path d="M4 4h8l8 8-8 8-8-8V4Z"/><path d="M8 8h.01"/>', camera: '<path d="M4 7.5h4L9.5 5h5L16 7.5h4V19H4z"/><circle cx="12" cy="13" r="3.5"/>'
};
const ic = (n, cls) => raw(`<svg class="ic ${cls || ''}" viewBox="0 0 24 24" aria-hidden="true">${ICON[n]}</svg>`);
const pic = (src, alt) => !src ? h`<span class="noimg">${ic('camera')}</span>` : src.startsWith('art:') ? raw(art(src, alt)) : h`<img src="${src}" alt="${alt || ''}" loading="lazy">`;
const stars = n => h`<span class="stars" role="img" aria-label="${n.toFixed(1)} / 5"><i style="width:${n * 20}%"></i></span>`;

const STATUS = { new: ['Yangi', 'Новый'], confirmed: ['Tasdiqlandi', 'Подтверждён'], shipping: ["Yo'lda", 'В пути'], delivered: ['Yetkazildi', 'Доставлен'], cancelled: ['Bekor qilindi', 'Отменён'] };
const PAYST = { pending: ["To'lov kutilmoqda", 'Ожидает оплаты'], claimed: ["Chek tekshirilmoqda", 'Чек проверяется'], paid: ["To'langan", 'Оплачен'], cod: ["Yetkazilganda to'lanadi", 'Оплата при получении'], refund_due: ['Pul qaytarilishi kerak', 'Ожидает возврата денег'], refunded: ['Pul qaytarildi', 'Деньги возвращены'] };
const RETST = { requested: ["Qaytarish so'raldi", 'Запрошен возврат'], approved: ['Qaytarish tasdiqlandi', 'Возврат одобрен'], rejected: ['Qaytarish rad etildi', 'Возврат отклонён'], completed: ['Qaytarildi', 'Возвращён'] };
const st = (m, k) => t(...(m[k] || ['', '']));
const badge = (m, k) => h`<span class="badge b-${k}">${st(m, k)}</span>`;
const payName = p => p === 'card' ? t("Karta orqali, oldindan", 'Картой, предоплата') : t('Naqd, yetkazilganda', 'Наличными при получении');

function errText(e) {
  const i = e.info || {}, M = {
    required: ["Hamma majburiy maydonni to'ldiring.", 'Заполните все обязательные поля.'], tooLong: ['Matn juda uzun.', 'Слишком длинный текст.'], badNumber: ["Sonni to'g'ri kiriting.", 'Введите правильное число.'], badPhone: ["Telefonni +998 90 123 45 67 ko'rinishida yozing.", 'Введите телефон в виде +998 90 123 45 67.'], badGeo: ["Koordinata noto'g'ri. Masalan: 41.3111, 69.2797", 'Неверные координаты. Например: 41.3111, 69.2797'],
    badImage: ['Rasm PNG, JPG yoki WEBP bo\'lsin.', 'Изображение должно быть PNG, JPG или WEBP.'], phoneTaken: ["Bu raqam bilan ro'yxatdan o'tilgan. Kirish sahifasidan foydalaning.", 'Этот номер уже зарегистрирован. Войдите в аккаунт.'], weakPass: [`Parol kamida ${i.min || 8} ta belgidan iborat bo'lsin.`, `Пароль должен быть не короче ${i.min || 8} символов.`], tooMany: ["Urinishlar ko'p bo'ldi. Bir daqiqadan keyin qayta kiring.", 'Слишком много попыток. Повторите через минуту.'], badLogin: ["Login yoki parol noto'g'ri.", 'Неверный логин или пароль.'], blocked: ['Hisobingiz bloklangan. Magazinga telefon qiling.', 'Аккаунт заблокирован. Позвоните в магазин.'], badOldPass: ["Hozirgi parol noto'g'ri.", 'Текущий пароль неверный.'],
    notFound: ['Topilmadi.', 'Не найдено.'], gone: ["Savatdagi mahsulotlardan biri endi sotuvda yo'q. Uni savatdan olib tashlang.", 'Один из товаров больше не продаётся. Уберите его из корзины.'], emptyCart: ["Savat bo'sh.", 'Корзина пуста.'], priceChanged: ["Narx yoki yetkazish haqi o'zgardi. Yangilangan summani ko'rib, qayta tasdiqlang.", 'Цена или стоимость доставки изменилась. Проверьте новую сумму и подтвердите снова.'], needAddress: ['Yetkazish manzilini yozing.', 'Укажите адрес доставки.'], badStep: ['Bu amalni hozir bajarib bo\'lmaydi. Sahifani yangilang.', 'Сейчас это действие недоступно. Обновите страницу.'], needReceipt: ["To'lov cheki rasmini tanlang.", 'Выберите изображение чека.'], returnLate: [`Qaytarish muddati (${i.days} kun) tugagan.`, `Срок возврата (${i.days} дн.) истёк.`], pickItems: ['Qaytariladigan mahsulotni belgilang.', 'Отметьте товар для возврата.'], buyFirst: ['Izohni faqat mahsulotni olgan mijoz yozadi.', 'Отзыв может оставить только покупатель товара.'], reviewed: ['Siz bu mahsulotga izoh yozgansiz.', 'Вы уже оставили отзыв.'],
    needCategory: ['Katalogni tanlang.', 'Выберите категорию.'], needSizes: ["Kamida bitta o'lcham kiriting.", 'Добавьте хотя бы один размер.'], dupSize: ["Bir xil o'lcham ikki marta yozilgan.", 'Один размер указан дважды.'], badOldPrice: ["Eski narx yangi narxdan katta bo'lsin.", 'Старая цена должна быть больше новой.'], needImage: ['Kamida bitta rasm yuklang (8 tagacha).', 'Загрузите хотя бы одно изображение (до 8).'], catUsed: ["Bu katalogda mahsulotlar bor. Avval ularni boshqa katalogga o'tkazing.", 'В категории есть товары. Сначала перенесите их.'], notPaid: ["Avval karta to'lovini tasdiqlang.", 'Сначала подтвердите оплату картой.'], badLoginName: ['Login lotin harfidan boshlansin, faqat harf, raqam va _ . - belgilari.', 'Логин: латинские буквы, цифры и _ . -, начинается с буквы.'], loginTaken: ['Bu login band.', 'Этот логин занят.'], ownerKeep: ["Bosh adminni o'chirib bo'lmaydi.", 'Главного администратора удалить нельзя.'],
    tgToken: ["Bot kaliti noto'g'ri. BotFather bergan kalitni to'liq nusxalab qo'ying.", 'Неверный ключ бота. Скопируйте ключ из BotFather целиком.'], tgNet: ["Telegram javob bermadi. Birozdan keyin qayta urinib ko'ring.", 'Telegram не ответил. Попробуйте позже.'],
    tgNoStart: ["Hali hech kim ulanmagan. Avval botni ochib, START tugmasini bosing.", 'Пока никто не подключён. Сначала откройте бота и нажмите START.'], tgBusy: ["Bu bot boshqa dasturda ishlatilyapti. BotFather'da yangi bot yarating.", 'Этот бот уже используется в другой программе. Создайте нового в BotFather.'],
    tgSend: ["Xabar ketmadi. Bot bloklangan yoki guruhdan chiqarilgan bo'lishi mumkin.", 'Сообщение не отправлено. Возможно, бот заблокирован или удалён из группы.'], noDb: ["Ma'lumotlar bazasi hali ulanmagan. Vercel'da Storage bo'limidan Neon bazasini ulab, saytni qayta deploy qiling.", 'База данных ещё не подключена. Подключите Neon в разделе Storage на Vercel и разверните сайт заново.'], busy: ["Hozir so'rov ko'p. Bir necha soniyadan keyin qayta urinib ko'ring.", 'Сейчас много запросов. Повторите через несколько секунд.'], forbidden: ["Bu amal uchun huquqingiz yo'q.", 'Недостаточно прав.'], customerOnly: ['Buyurtma berish uchun mijoz sifatida kiring.', 'Для заказа войдите как покупатель.'], needLogin: ['Avval tizimga kiring.', 'Сначала войдите.'], tooBig: ['Fayl juda katta.', 'Файл слишком большой.'], storageFull: ["Brauzer xotirasi to'ldi. Kichikroq rasm tanlang.", 'Память браузера заполнена. Выберите изображение поменьше.'], offline: ["Server bilan aloqa yo'q. Internetni tekshirib, qayta urinib ko'ring.", 'Нет связи с сервером. Проверьте интернет и повторите.']
  };
  if (e.code === 'noStock') return i.left ? t(`«${tr(i.product)}», ${sizeName(i.size)} o'lchamdan faqat ${i.left} dona qoldi.`, `«${tr(i.product)}», размер ${sizeName(i.size)}: осталось ${i.left} шт.`) : t(`«${tr(i.product)}», ${sizeName(i.size)} o'lcham tugagan.`, `«${tr(i.product)}», размер ${sizeName(i.size)} закончился.`);
  return M[e.code] ? t(...M[e.code]) : t("Xatolik yuz berdi. Qayta urinib ko'ring.", 'Произошла ошибка. Повторите попытку.');
}
function toast(text, kind, link) {
  const el = document.createElement(link ? 'a' : 'div'); if (link) el.href = link;
  el.className = 'toast ' + (kind || ''); el.textContent = text; $('#toasts').append(el); while ($('#toasts').children.length > 3) $('#toasts').firstChild.remove(); setTimeout(() => el.remove(), link ? 6000 : 3500);
}
function dialog(html) { const d = $('#dlg'); d.innerHTML = html; if (!d.open) d.showModal(); return d; }
function ask(title, text, yes, danger) {
  return new Promise(res => {
    const d = dialog(h`<h2>${title}</h2>${text ? h`<p>${text}</p>` : ''}<div class="row end"><button class="btn ghost" value="no">${t("Yo'q", 'Нет')}</button><button class="btn ${danger ? 'danger' : ''}" value="yes">${yes}</button></div>`);
    let r = false;
    d.onclick = e => { const b = e.target.closest('button'); if (b) { r = b.value === 'yes'; d.close(); } else if (e.target === d) d.close(); };
    d.onclose = () => { d.onclick = d.onclose = null; res(r); };
  });
}
/* Rasmni yuklashdan oldin kichraytirish */
function readImage(file, max) {
  return new Promise((res, rej) => {
    if (!/^image\/(png|jpeg|webp)$/.test(file.type)) return rej({ code: 'badImage' });
    const url = URL.createObjectURL(file), im = new Image();
    im.onload = () => { const k = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.max(1, im.width * k); c.height = Math.max(1, im.height * k); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(url); res(c.toDataURL('image/jpeg', .82)); };
    im.onerror = () => { URL.revokeObjectURL(url); rej({ code: 'badImage' }); }; im.src = url;
  });
}

/* --- manzil tanlash: matn + xarita + geolokatsiya --- */
const addressField = a => h`<div class="addr" data-addr>
  <label class="fld">${t('Manzil', 'Адрес')}<input name="addr" maxlength="300" required value="${a.text}" placeholder="${t("Shahar, ko'cha, uy, xonadon", 'Город, улица, дом, квартира')}"></label>
  <div class="map" role="application" aria-label="${t('Xarita: joyni bosib belgilang', 'Карта: нажмите, чтобы отметить место')}"></div>
  <p class="hint mapfail" hidden>${t("Xarita yuklanmadi. Koordinatani qo'lda yozsangiz ham bo'ladi.", 'Карта не загрузилась. Координаты можно ввести вручную.')}</p>
  <div class="row"><button type="button" class="btn ghost" data-act="locate">${ic('pin')}${t('Turgan joyimni aniqlash', 'Определить моё местоположение')}</button>
  <label class="fld grow">${t('Koordinata', 'Координаты')}<input name="geo" inputmode="text" value="${a.lat === null ? '' : a.lat + ', ' + a.lng}" placeholder="41.3111, 69.2797"></label></div>
  <p class="hint">${t("Xaritada uyingizni bosing yoki joyni aniqlash tugmasidan foydalaning. Kuryer shu nuqtaga boradi.", 'Нажмите на свой дом на карте или определите местоположение кнопкой. Курьер приедет в эту точку.')}</p></div>`;
const readGeo = v => { const m = /^\s*(-?\d+(?:\.\d+)?)\s*[,; ]\s*(-?\d+(?:\.\d+)?)\s*$/.exec(v || ''); return m ? { lat: +m[1], lng: +m[2] } : null; };
function readAddress(form) {
  const v = form.elements.geo.value.trim(), g = readGeo(v); if (v && !g) throw { code: 'badGeo' };
  return { text: form.elements.addr.value, lat: g ? g.lat : null, lng: g ? g.lng : null };
}
const pinIcon = () => window.L.divIcon({ className: 'pin', html: '<svg viewBox="0 0 30 40"><path d="M15 39S2 24 2 14a13 13 0 0 1 26 0c0 10-13 25-13 25Z" fill="#1f7340" stroke="#fff" stroke-width="2"/><circle cx="15" cy="14" r="5" fill="#fff"/></svg>', iconSize: [30, 40], iconAnchor: [15, 39] });
function makeMap(el, at, onPick) {
  if (!window.L) { el.hidden = true; return null; }
  const map = window.L.map(el, { scrollWheelZoom: false }).setView(at ? [at.lat, at.lng] : [41.3111, 69.2797], at ? 15 : 11);
  let ok = false, bad = 0, mark = null;
  window.L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap' }).on('tileload', () => ok = true).on('tileerror', () => { if (!ok && ++bad === 3) { el.hidden = true; const m = $('.mapfail', el.parentNode); if (m) m.hidden = false; } }).addTo(map);
  map.attributionControl.setPrefix('');
  const set = (p, fly) => { if (mark) mark.setLatLng(p); else mark = window.L.marker(p, { icon: pinIcon(), keyboard: false }).addTo(map); if (fly) map.setView(p, 16); };
  if (at) set(at); if (onPick) map.on('click', e => { set(e.latlng); onPick(e.latlng); });
  new ResizeObserver(() => map.invalidateSize()).observe(el);
  return { set };
}
function mountMaps() {
  $$('[data-addr]').forEach(box => { const inp = $('[name=geo]', box); box._map = makeMap($('.map', box), readGeo(inp.value), p => inp.value = p.lat.toFixed(6) + ', ' + p.lng.toFixed(6)); inp.onchange = () => { const g = readGeo(inp.value); if (g && box._map) box._map.set(g, true); }; });
  $$('[data-showmap]').forEach(el => { const [lat, lng] = el.dataset.showmap.split(',').map(Number); makeMap(el, { lat, lng }); });
}
