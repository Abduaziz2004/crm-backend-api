// =============================================================
// rateLimit.js — Oddiy xotiradagi so'rov cheklovchi (tashqi paketsiz)
// Bitta IP manzildan belgilangan vaqt oynasida ko'p so'rov kelsa 429 qaytaradi.
// Bir nechta server bo'lsa, hisoblagichni Redis'ga ko'chirish tavsiya etiladi.
// =============================================================

export function rateLimit({ windowMs = 60_000, max = 100 } = {}) {
  const hits = new Map(); // ip -> { count, resetAt }

  // Eski yozuvlarni vaqti-vaqti bilan tozalab, xotira o'sib ketishining oldini olamiz
  setInterval(() => {
    const now = Date.now();
    for (const [ip, h] of hits) if (h.resetAt <= now) hits.delete(ip);
  }, windowMs).unref();

  return (req, res, next) => {
    if (process.env.NODE_ENV === 'test' && !req.headers['x-test-ratelimit']) return next();

    const now = Date.now();
    const ip = req.ip;
    let h = hits.get(ip);
    if (!h || h.resetAt <= now) {
      h = { count: 0, resetAt: now + windowMs };
      hits.set(ip, h);
    }
    h.count++;

    res.set('RateLimit-Limit', String(max));
    res.set('RateLimit-Remaining', String(Math.max(0, max - h.count)));

    if (h.count > max) {
      res.set('Retry-After', String(Math.ceil((h.resetAt - now) / 1000)));
      return res.status(429).json({ error: "Juda ko'p urinish. Birozdan keyin qayta urinib ko'ring" });
    }
    next();
  };
}
