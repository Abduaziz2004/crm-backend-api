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
import { requireAuth } from './middleware/auth.js';

export const app = express();

app.use(helmet());           // xavfsizlik sarlavhalari
app.use(cors());             // frontend boshqa domendan murojaat qila olishi uchun
app.use(express.json());     // JSON body'ni o'qish
if (process.env.NODE_ENV !== 'test') app.use(morgan('dev')); // so'rovlar logi

// Ochiq marshrutlar
app.get('/api/health', (_req, res) => res.json({ status: 'ok', time: new Date().toISOString() }));
app.use('/api/auth', authRoutes);

// Quyidagi barcha marshrutlar token talab qiladi
app.use('/api/contacts', requireAuth, contactRoutes);
app.use('/api/deals', requireAuth, dealRoutes);
app.use('/api/tasks', requireAuth, taskRoutes);
app.use('/api/reports', requireAuth, reportRoutes);

// 404 — topilmagan marshrut
app.use((_req, res) => res.status(404).json({ error: 'Marshrut topilmadi' }));

// Markazlashgan xatoliklarni ushlash
app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: 'Serverda ichki xatolik' });
});
