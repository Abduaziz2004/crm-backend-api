// =============================================================
// app.js — Express ilovasini yig'ish (server.js va testlar alohida ishlatadi)
// =============================================================
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';

import authRoutes from './routes/auth.js';
import contactRoutes from './routes/contacts.js';
import dealRoutes from './routes/deals.js';
import taskRoutes from './routes/tasks.js';
import reportRoutes from './routes/reports.js';
import activityRoutes from './routes/activity.js';
import { requireAuth, requireRole } from './middleware/auth.js';
import { rateLimit } from './middleware/rateLimit.js';
import { openapi, swaggerHtml } from './openapi.js';

export const app = express();

// Swagger UI CDN'dan yuklanadi, shuning uchun CSP'ni faqat shu sahifa uchun yumshatamiz
app.get('/api/docs', (_req, res) => {
  res.set('Content-Security-Policy', "default-src 'self' https://unpkg.com; style-src 'self' 'unsafe-inline' https://unpkg.com; script-src 'self' 'unsafe-inline' https://unpkg.com; img-src 'self' data: https:");
  res.type('html').send(swaggerHtml);
});
app.get('/api/openapi.json', (_req, res) => res.json(openapi));
app.get('/', (_req, res) => res.redirect('/api/docs'));

app.use(helmet());           // xavfsizlik sarlavhalari
app.use(cors());             // frontend boshqa domendan murojaat qila olishi uchun
app.use(express.json());     // JSON body'ni o'qish
if (process.env.NODE_ENV !== 'test') app.use(morgan('dev')); // so'rovlar logi

// Ochiq marshrutlar
app.get('/api/health', (_req, res) => res.json({ status: 'ok', time: new Date().toISOString() }));
// Parolni tanlab topishga (brute-force) qarshi: 1 daqiqada 10 ta urinish
app.use('/api/auth', rateLimit({ windowMs: 60_000, max: 10 }), authRoutes);

// Quyidagi barcha marshrutlar token talab qiladi
app.use('/api/contacts', requireAuth, contactRoutes);
app.use('/api/deals', requireAuth, dealRoutes);
app.use('/api/tasks', requireAuth, taskRoutes);
app.use('/api/reports', requireAuth, reportRoutes);
app.use('/api/activity', requireAuth, requireRole('admin'), activityRoutes);

// 404 — topilmagan marshrut
app.use((_req, res) => res.status(404).json({ error: 'Marshrut topilmadi' }));

// Markazlashgan xatoliklarni ushlash
app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: 'Serverda ichki xatolik' });
});
