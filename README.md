# Portfolio

Node + Express + MongoDB. Public site + admin at `/admin`.

## Run

```bash
cp .env.example .env
npm install
npm start
```

## Render

Web Service. Build: `npm install`. Start: `npm start`.

Env vars: `MONGODB_URI`, `JWT_SECRET`, `ADMIN_USERNAME`, `ADMIN_PASSWORD`, `CORS_ORIGIN`, `NODE_ENV=production`.

Admin is created on first boot from `ADMIN_USERNAME` / `ADMIN_PASSWORD`.
