@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js topilmadi. https://nodejs.org saytidan ornating. & pause & exit /b)
echo.
echo 1/5  Vercel akkauntiga kirish. Brauzer ochilsa, ruxsat bering.
call npx --yes vercel login || goto xato
echo.
echo 2/5  Loyiha yaratish. Savollarga Enter bosing.
call npx --yes vercel link || goto xato
echo.
echo 3/5  Malumotlar bazasi (Neon). Hudud soralsa, Frankfurt ni tanlang.
call npx --yes vercel integration add neon || goto xato
echo.
echo 4/5  Admin paroli. Yangi KUCHLI parol yozing (login: admin123).
call npx --yes vercel env add ADMIN_PASSWORD production --force || goto xato
echo.
echo 5/5  Saytni joylash...
call npx --yes vercel deploy --prod || goto xato
echo.
echo Tayyor! Sayt manzili yuqorida yozilgan.
pause
exit /b
:xato
echo.
echo Bu qadam bajarilmadi. Yuqoridagi yozuvni nusxalab, Claude ga yuboring.
pause
