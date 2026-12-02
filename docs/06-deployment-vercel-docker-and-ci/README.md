# Feature 06 — Cloud Deployment (Vercel), Docker/Nginx & GitHub Actions CI

Hey people! Last stop on the frontend tour — how we took `Legal_Frontend` from `127.0.0.1:5173` on a Windows laptop to live global HTTPS at **`https://legal-frontend-eta.vercel.app`** (connected to our live 32,910-case Hugging Face + Neon backend!) while ALSO supporting Docker and automated CI checks!

You might think *"Deploying a Vite React app to Vercel is just clicking one button, right?"* Well... almost! Unless you're following strict Git Flow where `main` is intentionally README-only and all code lives on `develop` — let's laugh through the three classic deployment gotchas we hit and solved!

---

## What Problem Does This Feature Solve?

1. **Zero-cost global CDN hosting on Vercel:** Automatically rebuilds and serves the React SPA from `develop` on every push, wired to our live Hugging Face Space via `VITE_API_BASE_URL`.
2. **Self-hosted Docker option:** Ships a multi-stage `Dockerfile` (Node 22 builder → lightweight Nginx Alpine server with `nginx.conf`) so anyone can run the full stack locally with `docker-compose up`.
3. **Automated TypeScript + Build CI:** GitHub Actions runs `npm ci && npm run build` (`tsc -b && vite build`) on every push/PR to `develop` so broken types never sneak into production.

---

## File-by-File Breakdown

- **`vercel.json`**
  - Configures SPA client-side route rewrites (`/(.*) → /index.html`) so refreshing any URL on Vercel never throws a 404.
- **`Dockerfile` & `.dockerignore`**
  - Stage 1 (`node:22-alpine`): installs dependencies cleanly with `npm ci` and compiles production static assets (`dist/`) with optional `VITE_API_BASE_URL` build arg.
  - Stage 2 (`nginx:alpine`): copies `dist/` and `nginx.conf` into a tiny production web image.
- **`nginx.conf`**
  - Serves static assets with `try_files $uri $uri/ /index.html;` SPA fallback and proxies `/api/` straight to the `backend:8000` container when running under `docker-compose.yml`.
- **`.env.example`**
  - Documents `VITE_API_BASE_URL` cleanly (blank locally to use Vite's `/api` proxy; set to `https://ashermustafa7-legal-backend.hf.space` on Vercel).
- **`.github/workflows/ci.yml`**
  - Continuous Integration workflow running Node 22 `npm ci` and `npm run build` (`tsc -b && vite build`) on every push/PR to `develop`.

---

## Real Issues We Hit (and How We Tackled Them!)

### 1. Vercel Rejecting Uppercase Project Name `Legal_Frontend`
- **What went wrong:** When importing `AsherMustafa7/Legal_Frontend`, Vercel auto-filled Project Name as `Legal_Frontend` and showed a red validation error: *"Project names must be lowercase."*
- **How we tackled it:** Changed the Vercel project name to lowercase `legal-frontend` and set **Application Preset** to **Vite**.

### 2. Vercel Trying to Build `main` (Which Is Strictly README-Only!)
- **What went wrong:** Per our strict Git Flow rule, `main` holds ONLY `README.md` (no `package.json`, no `src/`) while all application code lives on `develop`. So Vercel's very first build on `main` failed immediately — and then Vercel wouldn't let us switch Production Branch to `develop` until at least one deployment existed for `develop`!
- **How we tackled it:** Pushed a tiny trigger commit on `develop` (`38f8876`) so Vercel auto-built a Preview Deployment for `develop`, switched **Project Settings → Environments → Production → Branch Tracking** to `develop`, and clicked **Save** — making **`https://legal-frontend-eta.vercel.app`** live on `develop` without ever touching `main`!

### 3. Backend `CORS_ORIGINS` Accidentally Left as `localhost`
- **What went wrong:** Initially the Hugging Face Space's `CORS_ORIGINS` secret only had `localhost` instead of the new Vercel domain.
- **How we tackled it:** Updated `CORS_ORIGINS` in Hugging Face Space Secrets to:
  ```text
  https://legal-frontend-eta.vercel.app,http://localhost:5173,http://127.0.0.1:5173
  ```
  *(No trailing slashes!)* Verified live `Access-Control-Allow-Origin: https://legal-frontend-eta.vercel.app` on `/api/health` — both Vercel production AND local dev now connect seamlessly!
