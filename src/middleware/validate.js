// =============================================================
// validate.js — Zod sxemalari orqali kiruvchi ma'lumotlarni tekshirish
// Noto'g'ri ma'lumot bazaga yetib bormasdan 400 xato qaytariladi.
// =============================================================
import { z } from 'zod';

export const validate = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body);
  if (!result.success) {
    return res.status(400).json({
      error: 'Ma\'lumotlar noto\'g\'ri',
      details: result.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message })),
    });
  }
  req.body = result.data; // tozalangan ma'lumot
  next();
};

// ---- Sxemalar ----
export const schemas = {
  register: z.object({
    name: z.string().min(2),
    email: z.string().email(),
    password: z.string().min(6, 'Parol kamida 6 belgi bo\'lsin'),
  }),
  login: z.object({
    email: z.string().email(),
    password: z.string().min(1),
  }),
  contact: z.object({
    full_name: z.string().min(2),
    phone: z.string().regex(/^\+?\d{9,15}$/, 'Telefon formati: +998901234567').optional(),
    email: z.string().email().optional(),
    company: z.string().optional(),
    source: z.enum(['website', 'instagram', 'telegram', 'referral', 'cold_call']).optional(),
    status: z.enum(['lead', 'prospect', 'customer', 'lost']).optional(),
  }),
  deal: z.object({
    title: z.string().min(2),
    amount: z.number().nonnegative(),
    stage: z.enum(['new', 'qualified', 'proposal', 'negotiation', 'won', 'lost']).optional(),
    contact_id: z.number().int().positive(),
    close_date: z.string().optional(),
  }),
  task: z.object({
    title: z.string().min(2),
    due_date: z.string().optional(),
    deal_id: z.number().int().positive().optional(),
    assignee_id: z.number().int().positive().optional(),
  }),
};
