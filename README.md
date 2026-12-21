<div align="center">

# 🧩 CRM Backend API

**Kichik va o'rta biznes uchun CRM tizimining tayyor backend qismi**

Mijozlar · Savdo voronkasi · Vazifalar · KPI hisobotlar · Rollar · Audit jurnali

[![CI](https://github.com/Abduaziz2004/crm-backend-api/actions/workflows/ci.yml/badge.svg)](https://github.com/Abduaziz2004/crm-backend-api/actions/workflows/ci.yml)
![Node](https://img.shields.io/badge/Node.js-22%2B-339933?logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express-4-000000?logo=express)
![OpenAPI](https://img.shields.io/badge/OpenAPI-3.0-6BA539?logo=openapiinitiative&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-ready-2496ED?logo=docker&logoColor=white)
![Tests](https://img.shields.io/badge/tests-14%20passed-brightgreen)
![License](https://img.shields.io/badge/license-MIT-blue)

*A production-style REST API for a CRM: contacts, sales pipeline, tasks, KPI reports, JWT auth, role-based access, audit log, Swagger docs and Docker.*

<img src="docs/swagger.jpg" alt="Swagger UI" width="560">

</div>

---

## 📌 Bu loyiha qanday muammoni hal qiladi?

Ko'p kompaniyalarda mijozlar Excel jadvalda, Telegram chatlarda va menejerlarning daftarida tarqoq yotadi. Natijada:

- ❌ qaysi mijoz qaysi bosqichda ekanini hech kim bilmaydi
- ❌ menejer ketsa, uning mijozlari ham "yo'qoladi"
- ❌ rahbar oylik daromad va konversiyani bilish uchun kunlab hisob-kitob qiladi

**CRM Backend API** bularning hammasini bitta markazga yig'adi va istalgan frontend (veb-panel, mobil ilova, Telegram bot) ulanishi mumkin bo'lgan xavfsiz API beradi.

## ✨ Imkoniyatlar

| Modul | Nima qiladi |
|---|---|
| 🔐 **Autentifikatsiya** | JWT token (8 soat), bcrypt bilan xeshlangan parollar, login'ga rate-limit (brute-force himoyasi) |
| 👮 **Rollar (RBAC)** | `admin` — hammasi; `manager` — yaratish/tahrirlash; o'chirish faqat admin'ga |
| 👥 **Mijozlar** | CRUD, ism/telefon/kompaniya bo'yicha qidiruv, status filtri, sahifalash, **Excel (CSV) eksport** |
| 💼 **Bitimlar** | 6 bosqichli voronka: `new → qualified → proposal → negotiation → won / lost` |
| 🤖 **Avtomatika** | Bitim `won` bo'lsa, mijoz avtomatik `customer` statusiga o'tadi |
| ✅ **Vazifalar** | Menejerga biriktirish, "mening vazifalarim", muddati o'tganlar |
| 📊 **Hisobotlar** | Daromad, voronkadagi summa, konversiya (win rate), lid manbalari, menejerlar reytingi |
| 🧾 **Audit jurnali** | Kim, qaysi yozuvni, qachon o'zgartirgani — faqat admin ko'radi |
| 📖 **Swagger UI** | `/api/docs` — har bir endpoint'ni brauzerdan sinab ko'rish |
| 🛡 **Xavfsizlik** | Helmet sarlavhalari, Zod validatsiya, parametrlashgan SQL (SQL-injection'dan himoya) |
| 🐳 **DevOps** | Dockerfile (non-root, healthcheck), docker-compose, GitHub Actions CI (Node 22/24 + Docker) |

## 🏗 Arxitektura

```
 Frontend (React / Vue / mobil / Telegram bot)
            │  HTTPS + JWT
            ▼
 ┌──────────────────────── Express ────────────────────────┐
 │ helmet · cors · rateLimit · morgan                      │
 │                                                         │
 │ requireAuth ─► requireRole ─► validate(Zod) ─► route    │
 │                                                         │
 │ routes/  auth · contacts · deals · tasks · reports ·    │
 │          activity                                       │
 └───────────────────────────┬─────────────────────────────┘
                             ▼
            node:sqlite  (→ PostgreSQL'ga ko'chirish oson)
   users · contacts · deals · tasks · activity_log
```

## 🚀 Ishga tushirish

**1-variant: Node.js**
```bash
git clone https://github.com/Abduaziz2004/crm-backend-api.git
cd crm-backend-api
npm install
cp .env.example .env
npm run seed     # demo ma'lumotlar
npm run dev      # http://localhost:4000/api/docs
```

**2-variant: Docker (bitta buyruq)**
```bash
docker compose up --build -d
docker compose exec api node src/seed.js   # demo ma'lumotlar (ixtiyoriy)
```

> 🔑 Demo login: **admin@crm.uz / admin123** · menejer: **dilnoza@crm.uz / manager123**

## 📡 API qisqacha

| Metod | Yo'l | Tavsif | Ruxsat |
|---|---|---|---|
| POST | `/api/auth/register` | Ro'yxatdan o'tish | ochiq |
| POST | `/api/auth/login` | Kirish, token olish | ochiq |
| GET | `/api/contacts?search=&status=&page=&limit=` | Mijozlar ro'yxati | token |
| POST | `/api/contacts` | Yangi mijoz | admin, manager |
| GET / PUT | `/api/contacts/:id` | Mijoz kartasi (bitimlari bilan) / yangilash | token / admin, manager |
| DELETE | `/api/contacts/:id` | O'chirish | admin |
| GET | `/api/contacts/export.csv` | Excel'ga eksport | token |
| GET / POST | `/api/deals` | Bitimlar | token / admin, manager |
| PATCH | `/api/deals/:id/stage` | Bosqichni o'zgartirish | admin, manager |
| GET / POST | `/api/tasks?mine=true&overdue=true` | Vazifalar | token |
| GET | `/api/reports/summary` · `funnel` · `sources` · `managers` | Hisobotlar | token |
| GET | `/api/activity` | Audit jurnali | admin |

To'liq hujjat va sinab ko'rish: **`/api/docs`** (Swagger UI).

**Namuna javob** — `GET /api/reports/summary` (demo ma'lumotlarda):
```json
{
  "contacts": 5,
  "customers": 2,
  "open_deals": 3,
  "revenue": 70000000,
  "pipeline_value": 57500000,
  "win_rate": 67
}
```

## 🧪 Testlar

```bash
npm test
```
14 ta integratsion test: autentifikatsiya, rollar, validatsiya, qidiruv/sahifalash, CSV eksport, voronka avtomatikasi, KPI, audit jurnali, rate-limit, OpenAPI. Testlar xotiradagi bazada ishlaydi va CI'da Node 22 va 24 versiyalarida avtomatik bajariladi.

## 📁 Loyiha tuzilmasi

```
src/
 ├─ server.js            # ishga tushirish, graceful shutdown
 ├─ app.js               # Express ilovasi, marshrutlar
 ├─ db.js                # sxema, indekslar, audit yordamchisi
 ├─ openapi.js           # OpenAPI 3 spetsifikatsiyasi + Swagger UI
 ├─ seed.js              # demo ma'lumotlar
 ├─ middleware/
 │   ├─ auth.js          # JWT + rollar
 │   ├─ validate.js      # Zod sxemalari
 │   └─ rateLimit.js     # so'rov cheklovchi
 └─ routes/              # auth, contacts, deals, tasks, reports, activity
tests/api.test.js        # 14 ta integratsion test
Dockerfile · docker-compose.yml · .github/workflows/ci.yml
```

## 🗺 Rivojlantirish rejasi

- [ ] PostgreSQL adapteri
- [ ] Fayl biriktirish (shartnoma, hisob-faktura)
- [ ] Webhook'lar (yangi lid → Telegram)
- [ ] amoCRM / Bitrix24'dan import

## 💼 Buyurtmachilar uchun

Ushbu API asosida **sizning biznesingizga moslashtirilgan CRM tizimi** quriladi:

- 🖥 veb boshqaruv paneli ([crm-react-dashboard](https://github.com/Abduaziz2004/crm-react-dashboard))
- 🤖 Telegram bot orqali lid yig'ish ([crm-telegram-bot](https://github.com/Abduaziz2004/crm-telegram-bot))
- 🧾 hisob-fakturalar ([crm-vue-invoices](https://github.com/Abduaziz2004/crm-vue-invoices))
- 💳 Click / Payme, 1C, SMS (Eskiz) integratsiyalari

📩 Bog'lanish: GitHub profilim orqali yoki issue qoldiring.

---

<div align="center">MIT License · © 2026 Abduaziz Tojiboyev</div>
