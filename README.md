# 🧩 CRM Backend API

Kichik va o'rta biznes uchun **CRM tizimining backend qismi**: mijozlar, bitimlar (savdo voronkasi), vazifalar, hisobotlar va rollarga asoslangan kirish huquqlari.

> A production-style REST API for a CRM: contacts, sales pipeline, tasks, KPI reports, JWT auth and role-based access control.

## ✨ Imkoniyatlar

| Modul | Nima qiladi |
|---|---|
| 🔐 Autentifikatsiya | JWT token, bcrypt bilan xeshlangan parollar, 3 ta rol: `admin`, `manager`, `viewer` |
| 👥 Mijozlar | CRUD, qidiruv, status bo'yicha filtr, sahifalash |
| 💼 Bitimlar | 6 bosqichli voronka: `new → qualified → proposal → negotiation → won/lost` |
| ✅ Vazifalar | Menejerga biriktirish, muddati o'tganlarni ko'rish |
| 📊 Hisobotlar | Daromad, konversiya (win rate), lid manbalari, menejerlar reytingi |
| 🧾 Audit | Har bir o'zgarish `activity_log` jadvaliga yoziladi |
| 🛡 Xavfsizlik | Helmet, Zod validatsiya, parametrlashgan SQL so'rovlar |

## 🛠 Texnologiyalar
Node.js 22+ · Express · `node:sqlite` · JWT · Zod · bcrypt · Node test runner

## 🚀 Ishga tushirish

```bash
npm install
npm run seed     # demo ma'lumotlar (admin@crm.uz / admin123)
npm run dev      # http://localhost:4000
npm test         # integratsion testlar
```

## 📡 API namunasi

```bash
# Kirish
curl -X POST localhost:4000/api/auth/login -H "Content-Type: application/json" \
     -d '{"email":"admin@crm.uz","password":"admin123"}'

# Mijozlarni qidirish
curl "localhost:4000/api/contacts?search=Aziz&status=customer" -H "Authorization: Bearer <TOKEN>"

# Bitimni keyingi bosqichga o'tkazish
curl -X PATCH localhost:4000/api/deals/2/stage -H "Authorization: Bearer <TOKEN>" \
     -H "Content-Type: application/json" -d '{"stage":"won"}'
```

| Metod | Yo'l | Tavsif |
|---|---|---|
| POST | `/api/auth/register` | Ro'yxatdan o'tish |
| POST | `/api/auth/login` | Kirish |
| GET/POST | `/api/contacts` | Mijozlar ro'yxati / yangi mijoz |
| GET/PUT/DELETE | `/api/contacts/:id` | Bitta mijoz |
| GET/POST | `/api/deals` | Bitimlar |
| PATCH | `/api/deals/:id/stage` | Bosqichni o'zgartirish |
| GET/POST | `/api/tasks` | Vazifalar |
| GET | `/api/reports/summary` | KPI |
| GET | `/api/reports/funnel` | Voronka |

## 📁 Tuzilma
```
src/
 ├─ app.js            # Express ilovasi
 ├─ db.js             # SQLite sxema + audit
 ├─ middleware/       # auth (JWT, RBAC), validate (Zod)
 └─ routes/           # auth, contacts, deals, tasks, reports
tests/api.test.js     # integratsion testlar
```

## 💼 Buyurtmachi uchun
Ushbu API asosida sizning biznesingizga moslashtirilgan CRM tizimi (veb-panel, Telegram bot, mobil ilova) qurib beriladi. PostgreSQL'ga o'tkazish, 1C/Click/Payme integratsiyasi qo'shish mumkin.

MIT License
