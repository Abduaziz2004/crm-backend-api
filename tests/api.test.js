// =============================================================
// Integratsion testlar — Node.js ichki test runner (node --test)
// Xotiradagi (:memory:) baza ishlatiladi, asosiy bazaga tegmaydi.
// =============================================================
process.env.DB_PATH = ':memory:';
process.env.NODE_ENV = 'test';

import { describe, test, before, after } from 'node:test';
import assert from 'node:assert/strict';

const { app } = await import('../src/app.js');
const server = app.listen(0);
const base = `http://localhost:${server.address().port}/api`;

/** Kichik HTTP yordamchi: token berilsa Authorization sarlavhasini qo'shadi */
const call = (path, { token, method = 'GET', body, headers = {} } = {}) =>
  fetch(base + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
      ...headers,
    },
    body: body && JSON.stringify(body),
  });

const register = async (name, email) =>
  (await call('/auth/register', { method: 'POST', body: { name, email, password: 'secret1' } })).json();

let admin, manager;

before(async () => {
  admin = await register('Admin', 'admin@t.uz');       // birinchi foydalanuvchi — admin
  manager = await register('Menejer', 'manager@t.uz'); // ikkinchisi — manager
});

after(() => server.close());

describe('Autentifikatsiya', () => {
  test('birinchi foydalanuvchi admin, keyingisi manager bo\'ladi', () => {
    assert.equal(admin.user.role, 'admin');
    assert.equal(manager.user.role, 'manager');
  });

  test('takroriy email 409 qaytaradi', async () => {
    const res = await call('/auth/register', { method: 'POST', body: { name: 'Takror', email: 'admin@t.uz', password: 'secret1' } });
    assert.equal(res.status, 409);
  });

  test('noto\'g\'ri parol 401, javobda parol xeshi yo\'q', async () => {
    assert.equal((await call('/auth/login', { method: 'POST', body: { email: 'admin@t.uz', password: 'xato' } })).status, 401);
    const ok = await (await call('/auth/login', { method: 'POST', body: { email: 'admin@t.uz', password: 'secret1' } })).json();
    assert.ok(ok.token);
    assert.equal(ok.user.password, undefined);
  });

  test('tokensiz yoki soxta token bilan so\'rov rad etiladi', async () => {
    assert.equal((await call('/contacts')).status, 401);
    assert.equal((await call('/contacts', { token: 'soxta.token.qiymat' })).status, 401);
  });
});

describe('Mijozlar', () => {
  test('yaratish, qidirish va sahifalash', async () => {
    for (const [full_name, phone] of [['Aziz Rahimov', '+998901112233'], ['Malika Yusupova', '+998935554433'], ['Aziza Karimova', '+998977778899']]) {
      assert.equal((await call('/contacts', { token: manager.token, method: 'POST', body: { full_name, phone } })).status, 201);
    }
    const found = await (await call('/contacts?search=Aziz&limit=1', { token: admin.token })).json();
    assert.equal(found.total, 2);       // "Aziz" va "Aziza"
    assert.equal(found.items.length, 1); // limit=1
    assert.equal(found.pages, 2);
  });

  test('noto\'g\'ri telefon raqami validatsiyadan o\'tmaydi', async () => {
    const res = await call('/contacts', { token: admin.token, method: 'POST', body: { full_name: 'X Y', phone: 'abc' } });
    assert.equal(res.status, 400);
    assert.equal((await res.json()).details[0].field, 'phone');
  });

  test('manager o\'chira olmaydi (403), admin o\'chira oladi (204)', async () => {
    const c = await (await call('/contacts', { token: admin.token, method: 'POST', body: { full_name: "O'chiriladigan" } })).json();
    assert.equal((await call(`/contacts/${c.id}`, { token: manager.token, method: 'DELETE' })).status, 403);
    assert.equal((await call(`/contacts/${c.id}`, { token: admin.token, method: 'DELETE' })).status, 204);
    assert.equal((await call(`/contacts/${c.id}`, { token: admin.token })).status, 404);
  });

  test('CSV eksport Excel uchun BOM va sarlavha bilan qaytadi', async () => {
    const res = await call('/contacts/export.csv', { token: admin.token });
    assert.equal(res.status, 200);
    assert.match(res.headers.get('content-type'), /text\/csv/);
    // res.text() BOM'ni olib tashlaydi, shuning uchun xom baytlarni tekshiramiz (EF BB BF)
    const bytes = new Uint8Array(await res.arrayBuffer());
    assert.deepEqual([...bytes.slice(0, 3)], [0xef, 0xbb, 0xbf]);
    const text = new TextDecoder().decode(bytes);
    assert.ok(text.startsWith('"ID","Ism"'));
    assert.match(text, /Malika Yusupova/);
  });
});

describe('Bitimlar va hisobotlar', () => {
  test('bitim "won" bo\'lsa mijoz customer bo\'ladi va KPI yangilanadi', async () => {
    const c = await (await call('/contacts', { token: admin.token, method: 'POST', body: { full_name: 'Ali Valiyev' } })).json();
    const d = await (await call('/deals', { token: admin.token, method: 'POST', body: { title: 'Sayt', amount: 1000, contact_id: c.id } })).json();
    await call(`/deals/${d.id}/stage`, { token: admin.token, method: 'PATCH', body: { stage: 'won' } });

    assert.equal((await (await call(`/contacts/${c.id}`, { token: admin.token })).json()).status, 'customer');
    const kpi = await (await call('/reports/summary', { token: admin.token })).json();
    assert.equal(kpi.revenue, 1000);
    assert.equal(kpi.win_rate, 100);
  });

  test('mavjud bo\'lmagan mijozga bitim ochib bo\'lmaydi', async () => {
    const res = await call('/deals', { token: admin.token, method: 'POST', body: { title: 'X', amount: 1, contact_id: 9999 } });
    assert.equal(res.status, 400);
  });

  test('audit jurnali faqat admin uchun va o\'zgarishlarni yozib boradi', async () => {
    assert.equal((await call('/activity', { token: manager.token })).status, 403);
    const log = await (await call('/activity?entity=deal', { token: admin.token })).json();
    assert.ok(log.some((l) => l.action === 'stage:new->won'));
  });
});

describe('Tizim', () => {
  test('OpenAPI spetsifikatsiyasi va Swagger sahifasi mavjud', async () => {
    const spec = await (await call('/openapi.json')).json();
    assert.equal(spec.openapi, '3.0.3');
    assert.ok(spec.paths['/contacts']);
    assert.equal((await call('/docs')).status, 200);
  });

  test('login uchun rate-limit 10 ta urinishdan keyin 429 qaytaradi', async () => {
    const headers = { 'x-test-ratelimit': '1' };
    let last;
    for (let i = 0; i < 11; i++) {
      last = await call('/auth/login', { method: 'POST', headers, body: { email: 'a@a.uz', password: 'x' } });
    }
    assert.equal(last.status, 429);
    assert.ok(last.headers.get('retry-after'));
  });

  test('noma\'lum marshrut 404', async () => {
    assert.equal((await call('/yoq-narsa')).status, 404);
  });
});
