// Serverni ishga tushirish nuqtasi
import { app } from './app.js';

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`✅ CRM API http://localhost:${PORT} manzilida ishlamoqda`));
