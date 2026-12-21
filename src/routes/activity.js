// =============================================================
// Audit jurnali — kim, qaysi yozuvni, qachon o'zgartirgani (faqat admin)
// =============================================================
import { Router } from 'express';
import { db } from '../db.js';

const router = Router();

// GET /api/activity?entity=deal&limit=50
router.get('/', (req, res) => {
  const limit = Math.min(Number(req.query.limit) || 50, 200);
  const { entity } = req.query;
  const sql = `
    SELECT a.*, u.name AS user_name
    FROM activity_log a LEFT JOIN users u ON u.id = a.user_id
    ${entity ? 'WHERE a.entity = ?' : ''}
    ORDER BY a.id DESC LIMIT ?`;
  res.json(entity ? db.prepare(sql).all(entity, limit) : db.prepare(sql).all(limit));
});

export default router;
