// =============================================================
// Mijozlar (contacts) CRUD + qidiruv, filtr va sahifalash
// =============================================================
import { Router } from 'express';
import { db, logActivity } from '../db.js';
import { requireRole } from '../middleware/auth.js';
import { validate, schemas } from '../middleware/validate.js';

const router = Router();

/**
 * GET /api/contacts?search=ali&status=lead&page=1&limit=20
 * Ism, telefon yoki kompaniya bo'yicha qidiradi va natijani sahifalaydi.
 */
router.get('/', (req, res) => {
  const { search = '', status, page = 1, limit = 20 } = req.query;
  const offset = (Number(page) - 1) * Number(limit);

  // Dinamik WHERE sharti — SQL injection'dan himoya uchun faqat parametrlar ishlatiladi
  const where = ['(full_name LIKE ? OR phone LIKE ? OR company LIKE ?)'];
  const params = [`%${search}%`, `%${search}%`, `%${search}%`];
  if (status) {
    where.push('status = ?');
    params.push(status);
  }
  const whereSql = where.join(' AND ');

  const total = db.prepare(`SELECT COUNT(*) AS c FROM contacts WHERE ${whereSql}`).get(...params).c;
  const items = db
    .prepare(`SELECT * FROM contacts WHERE ${whereSql} ORDER BY created_at DESC LIMIT ? OFFSET ?`)
    .all(...params, Number(limit), offset);

  res.json({ items, total, page: Number(page), pages: Math.ceil(total / Number(limit)) });
});

/**
 * GET /api/contacts/export.csv — barcha mijozlarni Excel'da ochiladigan CSV faylga eksport.
 * Diqqat: bu marshrut '/:id' dan OLDIN turishi shart, aks holda "export.csv" id deb o'qiladi.
 */
router.get('/export.csv', (_req, res) => {
  const rows = db.prepare('SELECT id, full_name, phone, email, company, source, status, created_at FROM contacts ORDER BY id').all();
  const head = ['ID', 'Ism', 'Telefon', 'Email', 'Kompaniya', 'Manba', 'Status', 'Yaratilgan'];
  const cell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = [head, ...rows.map(Object.values)].map((r) => r.map(cell).join(',')).join('\r\n');

  res.set('Content-Type', 'text/csv; charset=utf-8');
  res.set('Content-Disposition', 'attachment; filename="mijozlar.csv"');
  res.send('\uFEFF' + csv); // BOM — Excel o'zbek harflarini to'g'ri ko'rsatishi uchun
});

// GET /api/contacts/:id — mijoz va uning barcha bitimlari
router.get('/:id', (req, res) => {
  const contact = db.prepare('SELECT * FROM contacts WHERE id = ?').get(req.params.id);
  if (!contact) return res.status(404).json({ error: 'Mijoz topilmadi' });
  const deals = db.prepare('SELECT * FROM deals WHERE contact_id = ?').all(req.params.id);
  res.json({ ...contact, deals });
});

// POST /api/contacts — yangi mijoz
router.post('/', requireRole('admin', 'manager'), validate(schemas.contact), (req, res) => {
  const c = req.body;
  const info = db
    .prepare(
      `INSERT INTO contacts (full_name, phone, email, company, source, status, owner_id)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    .run(c.full_name, c.phone ?? null, c.email ?? null, c.company ?? null,
         c.source ?? 'website', c.status ?? 'lead', req.user.id);

  const id = Number(info.lastInsertRowid);
  logActivity(req.user.id, 'contact', id, 'created');
  res.status(201).json(db.prepare('SELECT * FROM contacts WHERE id = ?').get(id));
});

// PUT /api/contacts/:id — mijozni yangilash
router.put('/:id', requireRole('admin', 'manager'), validate(schemas.contact.partial()), (req, res) => {
  const fields = Object.keys(req.body);
  if (!fields.length) return res.status(400).json({ error: 'Yangilanadigan maydon yo\'q' });

  const setSql = fields.map((f) => `${f} = ?`).join(', ');
  const info = db
    .prepare(`UPDATE contacts SET ${setSql} WHERE id = ?`)
    .run(...fields.map((f) => req.body[f]), req.params.id);

  if (!info.changes) return res.status(404).json({ error: 'Mijoz topilmadi' });
  logActivity(req.user.id, 'contact', Number(req.params.id), 'updated');
  res.json(db.prepare('SELECT * FROM contacts WHERE id = ?').get(req.params.id));
});

// DELETE /api/contacts/:id — faqat admin o'chira oladi
router.delete('/:id', requireRole('admin'), (req, res) => {
  const info = db.prepare('DELETE FROM contacts WHERE id = ?').run(req.params.id);
  if (!info.changes) return res.status(404).json({ error: 'Mijoz topilmadi' });
  logActivity(req.user.id, 'contact', Number(req.params.id), 'deleted');
  res.status(204).end();
});

export default router;
