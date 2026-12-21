// =============================================================
// Hisobotlar — rahbariyat uchun dashboard statistikasi
// =============================================================
import { Router } from 'express';
import { db } from '../db.js';

const router = Router();

// GET /api/reports/summary — asosiy KPI ko'rsatkichlar
router.get('/summary', (_req, res) => {
  const totals = db
    .prepare(
      `SELECT
         (SELECT COUNT(*) FROM contacts)                                   AS contacts,
         (SELECT COUNT(*) FROM contacts WHERE status = 'customer')         AS customers,
         (SELECT COUNT(*) FROM deals WHERE stage NOT IN ('won','lost'))    AS open_deals,
         (SELECT IFNULL(SUM(amount),0) FROM deals WHERE stage = 'won')     AS revenue,
         (SELECT IFNULL(SUM(amount),0) FROM deals WHERE stage NOT IN ('won','lost')) AS pipeline_value`
    )
    .get();

  // Konversiya: yopilgan bitimlar ichida yutilganlar ulushi
  const closed = db
    .prepare("SELECT stage, COUNT(*) AS c FROM deals WHERE stage IN ('won','lost') GROUP BY stage")
    .all();
  const won = closed.find((r) => r.stage === 'won')?.c ?? 0;
  const lost = closed.find((r) => r.stage === 'lost')?.c ?? 0;
  const winRate = won + lost ? Math.round((won / (won + lost)) * 100) : 0;

  res.json({ ...totals, win_rate: winRate });
});

// GET /api/reports/funnel — har bir bosqichdagi bitimlar soni va summasi
router.get('/funnel', (_req, res) => {
  res.json(
    db.prepare('SELECT stage, COUNT(*) AS count, SUM(amount) AS total FROM deals GROUP BY stage').all()
  );
});

// GET /api/reports/sources — lidlar manbasi bo'yicha taqsimot (marketing samaradorligi)
router.get('/sources', (_req, res) => {
  res.json(db.prepare('SELECT source, COUNT(*) AS count FROM contacts GROUP BY source ORDER BY count DESC').all());
});

// GET /api/reports/managers — menejerlar reytingi
router.get('/managers', (_req, res) => {
  res.json(
    db
      .prepare(
        `SELECT u.name, COUNT(d.id) AS deals_won, IFNULL(SUM(d.amount),0) AS revenue
         FROM users u LEFT JOIN deals d ON d.owner_id = u.id AND d.stage = 'won'
         GROUP BY u.id ORDER BY revenue DESC`
      )
      .all()
  );
});

export default router;
