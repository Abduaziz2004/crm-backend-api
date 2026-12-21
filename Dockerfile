# =============================================================
# Production obraz: faqat kerakli paketlar, root bo'lmagan foydalanuvchi
# =============================================================
FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production

# Avval faqat package fayllarini nusxalaymiz — Docker kesh qatlami samarali ishlashi uchun
COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY src ./src
RUN mkdir -p data && chown -R node:node /app
USER node

EXPOSE 4000
# Konteyner sog'lig'ini tekshirish
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- http://localhost:4000/api/health || exit 1
CMD ["node", "src/server.js"]
