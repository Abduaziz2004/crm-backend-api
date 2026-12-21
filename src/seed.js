// =============================================================
// seed.js — Demo ma'lumotlar bilan bazani to'ldirish
// Ishga tushirish: npm run seed
// Demo login: admin@crm.uz / admin123
// =============================================================
import bcrypt from 'bcryptjs';
import { db } from './db.js';

db.exec('DELETE FROM tasks; DELETE FROM deals; DELETE FROM contacts; DELETE FROM users;');

const addUser = db.prepare('INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)');
const admin = addUser.run('Admin', 'admin@crm.uz', bcrypt.hashSync('admin123', 10), 'admin');
const manager = addUser.run('Dilnoza Karimova', 'dilnoza@crm.uz', bcrypt.hashSync('manager123', 10), 'manager');

const contacts = [
  ['Aziz Rahimov', '+998901112233', 'Texnomart', 'website', 'customer'],
  ['Malika Yusupova', '+998935554433', 'Korzinka', 'instagram', 'prospect'],
  ['Javohir Tursunov', '+998977778899', 'Uzum Market', 'telegram', 'lead'],
  ['Nodira Aliyeva', '+998991234567', 'Artel', 'referral', 'customer'],
  ['Sardor Qodirov', '+998946665544', 'Click', 'cold_call', 'lost'],
];
const addContact = db.prepare(
  'INSERT INTO contacts (full_name, phone, company, source, status, owner_id) VALUES (?, ?, ?, ?, ?, ?)'
);
const ids = contacts.map((c, i) =>
  Number(addContact.run(...c, i % 2 ? manager.lastInsertRowid : admin.lastInsertRowid).lastInsertRowid)
);

const addDeal = db.prepare('INSERT INTO deals (title, amount, stage, contact_id, owner_id) VALUES (?, ?, ?, ?, ?)');
addDeal.run('Server jihozlari yetkazish', 45000000, 'won', ids[0], admin.lastInsertRowid);
addDeal.run('Kassa dasturi integratsiyasi', 18000000, 'proposal', ids[1], manager.lastInsertRowid);
addDeal.run('Telegram bot ishlab chiqish', 7500000, 'qualified', ids[2], manager.lastInsertRowid);
addDeal.run('Korporativ sayt', 25000000, 'won', ids[3], admin.lastInsertRowid);
addDeal.run('Mobil ilova', 60000000, 'lost', ids[4], manager.lastInsertRowid);
addDeal.run('CRM joriy qilish', 32000000, 'negotiation', ids[1], admin.lastInsertRowid);

console.log('🌱 Demo ma\'lumotlar qo\'shildi. Login: admin@crm.uz / admin123');
