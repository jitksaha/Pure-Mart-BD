# Pure Mart BD — Portable VPS & Hosting Transfer Guide

Everything in this project is **environment-driven** (`.env`), with zero hardcoded domain URLs in the Pure Mart BD UI components. Moving to a new VPS, domain, or hosting provider only requires updating `.env` and restoring the MongoDB dump.

---

## 1. Environment Variables (`.env`) for Any Server/Domain

Update only these keys when deploying or transferring to a new domain:

```env
MONGODB_URI=mongodb://localhost:27017/storify   # or MongoDB Atlas URI
MONGODB_DB_NAME=storify
BETTER_AUTH_SECRET=<your-32+-char-random-secret>
BETTER_AUTH_URL=https://yourdomain.com
NEXT_PUBLIC_APP_URL=https://yourdomain.com
```

> Rebuild (`pnpm build`) after changing `NEXT_PUBLIC_APP_URL`.

---

## 2. Option A: Any VPS with Docker (Recommended)

1. Build locally (or on a CI runner with ≥ 4 GB RAM) and upload `Storify-main-app-v3.0`:
   ```bash
   pnpm install --frozen-lockfile
   pnpm build
   ```
2. Start MongoDB + Next.js on the VPS:
   ```bash
   docker compose -f deploy/docker-compose.yml up -d --build
   ```
3. Seed on a fresh VPS:
   ```bash
   docker exec -it pure-mart-web pnpm db:seed
   docker exec -it pure-mart-web pnpm db:seed:users
   docker exec -it pure-mart-web node --env-file=.env scripts/setup-pure-mart-bd.mjs
   ```

---

## 3. Option B: Direct Node.js VPS (PM2, without Docker)

Requirements: **Node.js >= 22.12.0**, **pnpm 10.24.0**, and MongoDB (local or **MongoDB Atlas**).

```bash
pnpm install --frozen-lockfile
pnpm build
pm2 start deploy/ecosystem.config.cjs
pm2 save
```

---

## 4. Easy Hosting Transfer (Backup & Restore Database)

To move your store (products, orders, users, settings, theme) to a new VPS in seconds:

```bash
# On OLD server (export DB + uploaded files):
docker exec pure-mart-mongo mongodump --db=storify --archive=/tmp/puremart.gz --gzip
docker cp pure-mart-mongo:/tmp/puremart.gz ./puremart.gz

# On NEW server (restore DB):
docker cp ./puremart.gz pure-mart-mongo:/tmp/puremart.gz
docker exec pure-mart-mongo mongorestore --archive=/tmp/puremart.gz --gzip --drop
```
