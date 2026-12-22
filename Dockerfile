FROM node:24-alpine

ENV NODE_ENV=production
WORKDIR /app

# Les dépendances d'abord : cette couche est réutilisée tant que package*.json ne change pas.
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

COPY . .

# Dossier de la base SQLite, exécution sans les droits root.
RUN mkdir -p /etc/todos && chown -R node:node /etc/todos /app
USER node

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/health || exit 1

CMD ["node", "src/index.js"]
