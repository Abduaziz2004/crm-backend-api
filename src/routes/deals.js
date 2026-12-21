// =============================================================
// Bitimlar (deals) — savdo voronkasi bosqichlari bilan ishlash
// =============================================================
import { Router } from 'express';
import { db, logActivity } from '../db.js';
import { requireRole } from '../middleware/auth.js';
import { validate, schemas } from '../middleware/validate.js';
import { z } from 'zod';

const router = Router();

// GET /api/deals?stage=proposal — bitimlar ro'yxati (mijoz nomi bilan birga)
router.get('/', (req, res) => {
  const { stage } = req.query;
  const sql = `
    SELECT d.*, c.full_name AS contact_name, c.company
    FROM deals d JOIN contacts c ON c.id = d.contact_id
    ${stage ? 'WHERE d.stage = ?' : ''}
    ORDER BY d.created_at DESC`;
  res.json(stage ? db.prepare(sql).all(stage) : db.prepare(sql).all());
});

// POST /api/deals — yangi bitim
router.post('/', requireRole('admin', 'manager'), validate(schemas.deal), (req, res) => {
  const d = req.body;
  const contact = db.prepare('SELECT id FROM contacts WHERE id = ?').get(d.contact_id);
  if (!contact) return res.status(400).json({ error: 'Bunday mijoz mavjud emas' });

  const info = db
    .prepare(
      'INSERT INTO deals (title, amount, stage, contact_id, owner_id, close_date) VALUES (?, ?, ?, ?, ?, ?)'
    )
    .run(d.title, d.amount, d.stage ?? 'new', d.contact_id, req.user.id, d.close_date ?? null);

  const id = Number(info.lastInsertRowid);
  logActivity(req.user.id, 'deal', id, 'created');
  res.status(201).json(db.prepare('SELECT * FROM deals WHERE id = ?').get(id));
});

/**
 * PATCH /api/deals/:id/stage — bitimni voronkada keyingi bosqichga o'tkazish.
 * Bitim "won" bo'lsa, mijoz statusi avtomatik "customer" ga o'zgaradi.
 */
router.patch(
  '/:id/stage',
  requireRole('admin', 'manager'),
  validate(z.object({ stage: schemas.deal.shape.stage.unwrap() })),
  (req, res) => {
    const deal = db.prepare('SELECT * FROM deals WHERE id = ?').get(req.params.id);
    if (!deal) return res.status(404).json({ error: 'Bitim topilmadi' });

    db.prepare('UPDATE deals SET stage = ? WHERE id = ?').run(req.body.stage, deal.id);

    if (req.body.stage === 'won') {
      db.prepare("UPDATE contacts SET status = 'customer' WHERE id = ?").run(deal.contact_id);
    }
    logActivity(req.user.id, 'deal', deal.id, `stage:${deal.stage}->${req.body.stage}`);
    res.json(db.prepare('SELECT * FROM deals WHERE id = ?').get(deal.id));
  }
);

router.delete('/:id', requireRole('admin'), (req, res) => {
  const info = db.prepare('DELETE FROM deals WHERE id = ?').run(req.params.id);
  if (!info.changes) return res.status(404).json({ error: 'Bitim topilmadi' });
  res.status(204).end();
});

export default router;
