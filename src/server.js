// =============================================================
// server.js — Serverni ishga tushirish nuqtasi
// =============================================================
import { app } from './app.js';

// Production'da standart (zaif) JWT kaliti bilan ishga tushishga yo'l qo'ymaymiz
if (process.env.NODE_ENV === 'production' && !process.env.JWT_SECRET) {
  console.error('❌ JWT_SECRET muhit o\'zgaruvchisi o\'rnatilmagan. .env.example ga qarang.');
  process.exit(1);
}

const PORT = process.env.PORT || 4000;
const server = app.listen(PORT, () => {
  console.log(`✅ CRM API:        http://localhost:${PORT}/api`);
  console.log(`📖 Swagger hujjat: http://localhost:${PORT}/api/docs`);
});

// Graceful shutdown — Docker konteyner to'xtatilganda joriy so'rovlar tugatiladi
for (const sig of ['SIGINT', 'SIGTERM']) {
  process.on(sig, () => server.close(() => process.exit(0)));
}
