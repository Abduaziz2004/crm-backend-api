// =============================================================
// auth.js — JWT autentifikatsiya va rollarga asoslangan ruxsat (RBAC)
// =============================================================
import jwt from 'jsonwebtoken';

const SECRET = process.env.JWT_SECRET || 'dev-secret-almashtiring';

/** Foydalanuvchi uchun 8 soat amal qiladigan token yaratadi */
export function signToken(user) {
  return jwt.sign({ id: user.id, role: user.role, name: user.name }, SECRET, {
    expiresIn: '8h',
  });
}

/**
 * Har bir himoyalangan so'rovda `Authorization: Bearer <token>` sarlavhasini tekshiradi.
 * Token to'g'ri bo'lsa, foydalanuvchi ma'lumoti `req.user` ga yoziladi.
 */
export function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Token topilmadi' });

  try {
    req.user = jwt.verify(token, SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Token yaroqsiz yoki muddati o\'tgan' });
  }
}

/**
 * Faqat ko'rsatilgan rollarga ruxsat beradi.
 * Misol: router.delete('/:id', requireRole('admin'), handler)
 */
export const requireRole = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user?.role)) {
    return res.status(403).json({ error: 'Bu amal uchun ruxsatingiz yo\'q' });
  }
  next();
};
