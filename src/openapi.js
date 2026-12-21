// =============================================================
// openapi.js — API hujjatlari (OpenAPI 3 spetsifikatsiyasi)
// /api/docs manzilida Swagger UI orqali interaktiv ko'rinadi:
// buyurtmachi yoki frontend dasturchi har bir endpoint'ni brauzerdan sinab ko'ra oladi.
// =============================================================

const bearer = [{ bearerAuth: [] }];
const json = (schema) => ({ content: { 'application/json': { schema } } });
const ref = (name) => ({ $ref: `#/components/schemas/${name}` });
const idParam = { name: 'id', in: 'path', required: true, schema: { type: 'integer' } };

export const openapi = {
  openapi: '3.0.3',
  info: {
    title: 'CRM Backend API',
    version: '1.1.0',
    description:
      "Mijozlar, bitimlar, vazifalar va hisobotlar uchun REST API.\n\n" +
      "**Sinab ko'rish:** `POST /api/auth/login` (admin@crm.uz / admin123) → tokenni nusxalang → yuqoridagi **Authorize** tugmasi.",
  },
  servers: [{ url: '/api' }],
  components: {
    securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } },
    schemas: {
      Login: {
        type: 'object', required: ['email', 'password'],
        properties: { email: { type: 'string', example: 'admin@crm.uz' }, password: { type: 'string', example: 'admin123' } },
      },
      Register: {
        type: 'object', required: ['name', 'email', 'password'],
        properties: { name: { type: 'string' }, email: { type: 'string' }, password: { type: 'string', minLength: 6 } },
      },
      Contact: {
        type: 'object', required: ['full_name'],
        properties: {
          full_name: { type: 'string', example: 'Aziz Rahimov' },
          phone: { type: 'string', example: '+998901112233' },
          email: { type: 'string', example: 'aziz@example.uz' },
          company: { type: 'string', example: 'Texnomart' },
          source: { type: 'string', enum: ['website', 'instagram', 'telegram', 'referral', 'cold_call'] },
          status: { type: 'string', enum: ['lead', 'prospect', 'customer', 'lost'] },
        },
      },
      Deal: {
        type: 'object', required: ['title', 'amount', 'contact_id'],
        properties: {
          title: { type: 'string', example: 'CRM joriy qilish' },
          amount: { type: 'number', example: 32000000 },
          stage: { type: 'string', enum: ['new', 'qualified', 'proposal', 'negotiation', 'won', 'lost'] },
          contact_id: { type: 'integer', example: 1 },
          close_date: { type: 'string', example: '2026-12-31' },
        },
      },
      Task: {
        type: 'object', required: ['title'],
        properties: {
          title: { type: 'string', example: "Mijozga qo'ng'iroq qilish" },
          due_date: { type: 'string', example: '2026-12-25' },
          deal_id: { type: 'integer' },
          assignee_id: { type: 'integer' },
        },
      },
    },
  },
  paths: {
    '/health': { get: { tags: ['Tizim'], summary: 'Server holati', responses: { 200: { description: 'OK' } } } },
    '/auth/register': {
      post: { tags: ['Auth'], summary: "Ro'yxatdan o'tish", requestBody: json(ref('Register')), responses: { 201: { description: 'Yaratildi' }, 409: { description: 'Email band' } } },
    },
    '/auth/login': {
      post: { tags: ['Auth'], summary: 'Kirish (token olish)', requestBody: json(ref('Login')), responses: { 200: { description: 'Token' }, 401: { description: "Noto'g'ri ma'lumot" } } },
    },
    '/contacts': {
      get: {
        tags: ['Mijozlar'], summary: "Ro'yxat, qidiruv, sahifalash", security: bearer,
        parameters: [
          { name: 'search', in: 'query', schema: { type: 'string' } },
          { name: 'status', in: 'query', schema: { type: 'string' } },
          { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 20 } },
        ],
        responses: { 200: { description: 'OK' } },
      },
      post: { tags: ['Mijozlar'], summary: 'Yangi mijoz', security: bearer, requestBody: json(ref('Contact')), responses: { 201: { description: 'Yaratildi' }, 400: { description: 'Validatsiya xatosi' } } },
    },
    '/contacts/{id}': {
      get: { tags: ['Mijozlar'], summary: 'Mijoz va uning bitimlari', security: bearer, parameters: [idParam], responses: { 200: { description: 'OK' }, 404: { description: 'Topilmadi' } } },
      put: { tags: ['Mijozlar'], summary: 'Yangilash', security: bearer, parameters: [idParam], requestBody: json(ref('Contact')), responses: { 200: { description: 'OK' } } },
      delete: { tags: ['Mijozlar'], summary: "O'chirish (faqat admin)", security: bearer, parameters: [idParam], responses: { 204: { description: "O'chirildi" }, 403: { description: "Ruxsat yo'q" } } },
    },
    '/contacts/export.csv': {
      get: { tags: ['Mijozlar'], summary: 'Barcha mijozlarni CSV (Excel) faylga eksport', security: bearer, responses: { 200: { description: 'CSV fayl' } } },
    },
    '/deals': {
      get: { tags: ['Bitimlar'], summary: "Ro'yxat", security: bearer, parameters: [{ name: 'stage', in: 'query', schema: { type: 'string' } }], responses: { 200: { description: 'OK' } } },
      post: { tags: ['Bitimlar'], summary: 'Yangi bitim', security: bearer, requestBody: json(ref('Deal')), responses: { 201: { description: 'Yaratildi' } } },
    },
    '/deals/{id}/stage': {
      patch: {
        tags: ['Bitimlar'], summary: "Bosqichni o'zgartirish ('won' bo'lsa mijoz 'customer' bo'ladi)", security: bearer, parameters: [idParam],
        requestBody: json({ type: 'object', properties: { stage: { type: 'string', example: 'won' } } }),
        responses: { 200: { description: 'OK' } },
      },
    },
    '/tasks': {
      get: {
        tags: ['Vazifalar'], summary: "Ro'yxat", security: bearer,
        parameters: [{ name: 'mine', in: 'query', schema: { type: 'boolean' } }, { name: 'overdue', in: 'query', schema: { type: 'boolean' } }],
        responses: { 200: { description: 'OK' } },
      },
      post: { tags: ['Vazifalar'], summary: 'Yangi vazifa', security: bearer, requestBody: json(ref('Task')), responses: { 201: { description: 'Yaratildi' } } },
    },
    '/tasks/{id}/toggle': { patch: { tags: ['Vazifalar'], summary: 'Bajarildi / bajarilmadi', security: bearer, parameters: [idParam], responses: { 200: { description: 'OK' } } } },
    '/reports/summary': { get: { tags: ['Hisobotlar'], summary: 'KPI: daromad, konversiya...', security: bearer, responses: { 200: { description: 'OK' } } } },
    '/reports/funnel': { get: { tags: ['Hisobotlar'], summary: 'Voronka bosqichlari', security: bearer, responses: { 200: { description: 'OK' } } } },
    '/reports/sources': { get: { tags: ['Hisobotlar'], summary: 'Lid manbalari', security: bearer, responses: { 200: { description: 'OK' } } } },
    '/reports/managers': { get: { tags: ['Hisobotlar'], summary: 'Menejerlar reytingi', security: bearer, responses: { 200: { description: 'OK' } } } },
    '/activity': { get: { tags: ['Hisobotlar'], summary: "Audit jurnali (faqat admin): kim, nima, qachon", security: bearer, responses: { 200: { description: 'OK' } } } },
  },
};

/** Swagger UI sahifasi (CDN orqali, qo'shimcha npm paketisiz) */
export const swaggerHtml = `<!doctype html>
<html lang="uz"><head><meta charset="utf-8"><title>CRM API — hujjatlar</title>
<link rel="stylesheet" href="https://unpkg.com/swagger-ui-dist@5/swagger-ui.css"></head>
<body><div id="ui"></div>
<script src="https://unpkg.com/swagger-ui-dist@5/swagger-ui-bundle.js"></script>
<script>SwaggerUIBundle({ url: '/api/openapi.json', dom_id: '#ui', persistAuthorization: true });</script>
</body></html>`;
