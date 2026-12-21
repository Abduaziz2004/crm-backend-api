// =============================================================
// Integratsion testlar — Node.js ichki test runner (node --test)
// Alohida test bazasi ishlatiladi, asosiy bazaga tegmaydi.
// =============================================================
process.env.DB_PATH = ':memory:';
process.env.NODE_ENV = 'test';

import { test } from 'node:test';
import assert from 'node:assert/strict';

const { app } = await import('../src/app.js');
const server = app.listen(0);
const base = `http://localhost:${server.address().port}/api`;
let token;

const req = (path, opts = {}) =>
  fetch(base + path, {
    ...opts,
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: opts.body && JSON.stringify(opts.body),
  });

test('ro\'yxatdan o\'tish va token olish', async () => {
  const res = await req('/auth/register', {
    method: 'POST',
    body: { name: 'Test', email: 't@t.uz', password: 'secret1' },
  });
  assert.equal(res.status, 201);
  const data = await res.json();
  assert.equal(data.user.role, 'admin'); // birinchi foydalanuvchi — admin
  token = data.token;
});

test('tokensiz so\'rov rad etiladi', async () => {
  const res = await fetch(base + '/contacts');
  assert.equal(res.status, 401);
});

test('mijoz yaratish va bitimni "won" qilish mijozni customer qiladi', async () => {
  const c = await (await req('/contacts', { method: 'POST', body: { full_name: 'Ali Valiyev', phone: '+998901234567' } })).json();
  const d = await (await req('/deals', { method: 'POST', body: { title: 'Test bitim', amount: 1000, contact_id: c.id } })).json();
  await req(`/deals/${d.id}/stage`, { method: 'PATCH', body: { stage: 'won' } });
  const updated = await (await req(`/contacts/${c.id}`)).json();
  assert.equal(updated.status, 'customer');
});

test('noto\'g\'ri telefon raqami validatsiyadan o\'tmaydi', async () => {
  const res = await req('/contacts', { method: 'POST', body: { full_name: 'X Y', phone: 'abc' } });
  assert.equal(res.status, 400);
});

test.after(() => server.close());
