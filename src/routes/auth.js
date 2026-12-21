// =============================================================
// Autentifikatsiya marshrutlari: ro'yxatdan o'tish va kirish
// =============================================================
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { db } from '../db.js';
import { signToken } from '../middleware/auth.js';
import { validate, schemas } from '../middleware/validate.js';

const router = Router();

// POST /api/auth/register — yangi menejer qo'shish
router.post('/register', validate(schemas.register), (req, res) => {
  const { name, email, password } = req.body;

  const exists = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (exists) return res.status(409).json({ error: 'Bu email allaqachon ro\'yxatdan o\'tgan' });

  // Parolni xeshlaymiz — bazada hech qachon ochiq parol saqlanmaydi
  const hash = bcrypt.hashSync(password, 10);

  // Birinchi foydalanuvchi avtomatik admin bo'ladi
  const count = db.prepare('SELECT COUNT(*) AS c FROM users').get().c;
  const role = count === 0 ? 'admin' : 'manager';

  const info = db
    .prepare('INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)')
    .run(name, email, hash, role);

  const user = { id: Number(info.lastInsertRowid), name, email, role };
  res.status(201).json({ user, token: signToken(user) });
});

// POST /api/auth/login — tizimga kirish
router.post('/login', validate(schemas.login), (req, res) => {
  const { email, password } = req.body;
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);

  if (!user || !bcrypt.compareSync(password, user.password)) {
    return res.status(401).json({ error: 'Email yoki parol noto\'g\'ri' });
  }
  const { password: _, ...safeUser } = user; // parolni javobdan olib tashlaymiz
  res.json({ user: safeUser, token: signToken(safeUser) });
});

export default router;
