# CarbonTrace projects

Public registry of approved carbon projects, plus accounts where developers add a project, attach documents and a video, and follow its review. Next.js 16 (pages router), React 19, plain CSS.

```bash
npm install
cp .env.example .env.local
npm run dev          # http://localhost:3000, proxied to API_URL
```

`API_URL` is the backend. `npm run build` bakes it into the proxy rules, so set it before building.

To work without touching staging, use the in-memory backend:

```bash
npm run mock                                 # log in with dev@example.com / password123
API_URL=http://localhost:4010 npm run dev
```

`docs/openapi.json` is the staging spec. `docs/api-notes.md` covers what the spec leaves out and what the backend still needs to fix.
