// =============================================================
// Vazifalar — menejerlar uchun eslatmalar (qo'ng'iroq qilish, uchrashuv...)
// =============================================================
import { Router } from 'express';
import { db } from '../db.js';
import { validate, schemas } from '../middleware/validate.js';

const router = Router();

// GET /api/tasks?mine=true&overdue=true
router.get('/', (req, res) => {
  const where = [];
  const params = [];
  if (req.query.mine === 'true') {
    where.push('assignee_id = ?');
    params.push(req.user.id);
  }
  if (req.query.overdue === 'true') {
    // Muddati o'tgan va bajarilmagan vazifalar
    where.push("done = 0 AND due_date < date('now')");
  }
  const sql = `SELECT * FROM tasks ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY due_date`;
  res.json(db.prepare(sql).all(...params));
});

router.post('/', validate(schemas.task), (req, res) => {
  const t = req.body;
  const info = db
    .prepare('INSERT INTO tasks (title, due_date, deal_id, assignee_id) VALUES (?, ?, ?, ?)')
    .run(t.title, t.due_date ?? null, t.deal_id ?? null, t.assignee_id ?? req.user.id);
  res.status(201).json(db.prepare('SELECT * FROM tasks WHERE id = ?').get(info.lastInsertRowid));
});

// PATCH /api/tasks/:id/toggle — bajarildi / bajarilmadi
router.patch('/:id/toggle', (req, res) => {
  const info = db.prepare('UPDATE tasks SET done = 1 - done WHERE id = ?').run(req.params.id);
  if (!info.changes) return res.status(404).json({ error: 'Vazifa topilmadi' });
  res.json(db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.id));
});

export default router;
