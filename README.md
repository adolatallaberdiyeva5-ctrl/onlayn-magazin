# Onlayn magazin

Ikki xil ochish mumkin:

1. **Demo:** `demo.html` ni ikki marta bosing. Server kerak emas, lekin ma'lumotlar faqat shu brauzerda turadi.
2. **Haqiqiy sayt:** [Node.js](https://nodejs.org) 22.13 yoki yangisini o'rnating, Windows'da `ishga-tushirish.bat` ni bosing yoki terminalda `node server.js` yozing. Manzil: http://localhost:3000. Qo'shimcha paket o'rnatilmaydi.

## Kirish

| Kim | Login | Parol |
|---|---|---|
| Bosh admin | `admin123` | `123456789` |
| Demo mijoz | `90 000 00 01` | `demo12345` |

Admin panel: http://localhost:3000/#admin

## Internetga chiqarishdan oldin

1. Admin panel → Sozlamalar: parolni almashtiring. `123456789` ni taxmin qilish oson.
2. Shu yerda telefon, karta raqami, karta egasi, manzil, ish vaqti va yetkazish haqini kiriting. Hozir ular namuna.
3. Mahsulotlar: haqiqiy rasm, narx va qoldiqlarni kiriting.
4. Statistika → "Namunalarni o'chirish": demo mijozlar, buyurtmalar va izohlar o'chadi.
5. Saytni HTTPS orqali oching va `HTTPS=1 node server.js` bilan ishga tushiring. HTTPS bo'lmasa, telefon brauzerlari geolokatsiyaga ruxsat bermaydi.
6. `data/` papkasidan muntazam nusxa oling. Baza va yuklangan rasmlar shu yerda.

## Netlify

`netlify.toml` va `netlify/functions/api.mjs` tayyor. Baza Netlify Blobs'da turadi, alohida baza ochish shart emas.

1. Loyihani GitHub'ga yuklab, Netlify'da "Add new project" orqali ulang yoki shu papkada `npx netlify-cli deploy --prod` ni ishga tushiring. Papkani brauzerga sudrab tashlash ishlamaydi, unda server qismi o'rnatilmaydi.
2. Birinchi ochilishdan **oldin** Netlify sozlamalarida `ADMIN_PASSWORD` o'zgaruvchisiga kuchli parol yozing. Yozilmasa, parol `123456789` bo'ladi.
3. Sinov (preview) deploylarining bazasi alohida, haqiqiy mijozlarga tegmaydi.

Butun baza bitta yozuvda saqlanadi: kichik do'konga mos, minglab buyurtmadan keyin haqiqiy bazaga (Postgres) o'tish kerak bo'ladi.

## Vercel

`vercel.json` va `api/server.mjs` tayyor. Ma'lumotlar Postgres bazasida (Neon) turadi, uni Vercel ichidan ulaysiz.

**Oson yo'l (Windows):** Node.js o'rnating va `vercelga-joylash.bat` ni ikki marta bosing. U quyidagi buyruqlarni ketma-ket bajaradi.

**Qo'lda**, shu papkada:

1. `npx vercel login` - akkauntga kirish
2. `npx vercel link` - loyiha yaratish (savollarga Enter)
3. `npx vercel integration add neon` - baza yaratib, loyihaga ulash. Hudud so'ralsa, Frankfurt'ni tanlang: sayt ham o'sha yerda ishlaydi
4. `npx vercel env add ADMIN_PASSWORD production` - admin uchun kuchli parol
5. `npx vercel deploy --prod` - saytni chiqarish

Bilish kerak:

- `ADMIN_PASSWORD` faqat baza birinchi marta yaratilganda ishlatiladi, shuning uchun uni saytni ochishdan **oldin** yozing. Yozilmasa, parol `123456789` bo'ladi, uni admin panelida almashtiring.
- "Ma'lumotlar bazasi hali ulanmagan" yozuvi chiqsa, Vercel'da loyihaning Storage bo'limidan bazani ulab, saytni qayta deploy qiling.
- Sinov (preview) deploylari alohida jadvallarda ishlaydi, haqiqiy mijozlarga tegmaydi.
- Vercel'ning bepul (Hobby) tarifi faqat notijorat saytlar uchun. Haqiqiy savdo uchun Pro tarifi kerak.

## Telegram xabarlari

Admin panel → Sozlamalar → "Telegram xabarlari" (faqat bosh admin). @BotFather'da bot oching, kalitini shu yerga qo'ying, botni ochib START bosing va "Tekshirish"ni bosing. Kalit bazada saqlanadi, uni kodga yoki GitHub'ga yozmang. O'z serveringizda xabarga sayt havolasi qo'shilishi uchun `SITE_URL` o'zgaruvchisini bering.

## Fayllar

- `server.js` - server va baza (SQLite)
- `telegram.js` - adminga Telegram xabarlari
- `public/js/core.js` - qoidalar: buyurtma, to'lov, qaytarish, huquqlar
- `public/js/shop.js`, `admin.js` - mijoz va admin sahifalari
- `public/js/seed.js` - birinchi ishga tushishdagi demo ma'lumotlar
- `public/css/style.css` - ranglar fayl boshida (`:root` kunduzgi, `[data-theme=dark]` tungi)
- `build-demo.js` - `demo.html` ni qayta yig'adi: `npm run demo`
- Testlar: `npm test`

Sozlash: `PORT` (3000), `DATA_DIR` (`data/`), `HTTPS=1`.
Xarita OpenStreetMap'dan yuklanadi, Leaflet (BSD-2) va Onest shrifti (OFL) ishlatilgan.
