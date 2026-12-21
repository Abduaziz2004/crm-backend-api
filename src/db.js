// =============================================================
// db.js — Ma'lumotlar bazasi qatlami
// Node.js ichiga o'rnatilgan `node:sqlite` modulidan foydalanamiz,
// shuning uchun alohida SQL server o'rnatish shart emas.
// Production uchun xuddi shu sxemani PostgreSQL'ga ko'chirish oson.
// =============================================================
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';

mkdirSync('data', { recursive: true });

// Bitta ulanish butun ilova bo'ylab qayta ishlatiladi
export const db = new DatabaseSync(process.env.DB_PATH || 'data/crm.db');

// Tashqi kalitlar (foreign key) tekshiruvini yoqamiz
db.exec('PRAGMA foreign_keys = ON;');

// Jadvallarni yaratish (agar mavjud bo'lmasa)
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    name        TEXT NOT NULL,
    email       TEXT NOT NULL UNIQUE,
    password    TEXT NOT NULL,              -- bcrypt xeshi saqlanadi, ochiq parol emas
    role        TEXT NOT NULL DEFAULT 'manager' CHECK (role IN ('admin','manager','viewer')),
    created_at  TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS contacts (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    full_name   TEXT NOT NULL,
    phone       TEXT,
    email       TEXT,
    company     TEXT,
    source      TEXT DEFAULT 'website',     -- lid qayerdan keldi: website, instagram, telegram...
    status      TEXT NOT NULL DEFAULT 'lead' CHECK (status IN ('lead','prospect','customer','lost')),
    owner_id    INTEGER REFERENCES users(id) ON DELETE SET NULL,
    created_at  TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS deals (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    title       TEXT NOT NULL,
    amount      REAL NOT NULL DEFAULT 0,
    stage       TEXT NOT NULL DEFAULT 'new'
                CHECK (stage IN ('new','qualified','proposal','negotiation','won','lost')),
    contact_id  INTEGER NOT NULL REFERENCES contacts(id) ON DELETE CASCADE,
    owner_id    INTEGER REFERENCES users(id) ON DELETE SET NULL,
    close_date  TEXT,
    created_at  TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS tasks (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    title       TEXT NOT NULL,
    due_date    TEXT,
    done        INTEGER NOT NULL DEFAULT 0,
    deal_id     INTEGER REFERENCES deals(id) ON DELETE CASCADE,
    assignee_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    created_at  TEXT NOT NULL DEFAULT (datetime('now'))
  );

  -- Har bir muhim o'zgarish audit jurnaliga yoziladi (kim, nima, qachon)
  CREATE TABLE IF NOT EXISTS activity_log (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id     INTEGER,
    entity      TEXT NOT NULL,
    entity_id   INTEGER,
    action      TEXT NOT NULL,
    created_at  TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE INDEX IF NOT EXISTS idx_contacts_status ON contacts(status);
  CREATE INDEX IF NOT EXISTS idx_deals_stage ON deals(stage);
`);

/** Audit jurnaliga yozuv qo'shish uchun yordamchi funksiya */
export function logActivity(userId, entity, entityId, action) {
  db.prepare(
    'INSERT INTO activity_log (user_id, entity, entity_id, action) VALUES (?, ?, ?, ?)'
  ).run(userId ?? null, entity, entityId ?? null, action);
}
