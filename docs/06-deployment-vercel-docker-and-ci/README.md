# Feature 06 — Live Deployment on Vercel, Docker/Nginx & GitHub Actions CI

Hey people! Final stop on the `Legal_Frontend` tour — how we shipped our React 19 + TypeScript + Vite dashboard live to **`https://legal-frontend-eta.vercel.app/`** (wired straight to our live 32,910-case Hugging Face + Neon backend!) while ALSO supporting one-command Docker hosting and automated GitHub Actions CI!

Now you might think, *"Deploying a static Vite app to Vercel is a 10-second click-and-forget, right?"* Haha — almost! Unless you're following strict Git Flow where **`main` is intentionally README-only forever** and all real code lives on **`develop`**. Let's walk through every deployment file and the exact three gotchas we ran into and solved!

---

## How Production Hosting Works (Zero-Cost Stack!)

```text
  Git Push to `AsherMustafa7/Legal_Frontend` (`develop` branch)
        │
        ├──► GitHub Actions CI (`.github/workflows/ci.yml`)
        │       Runs Node 22 `npm ci` -> `npm run build` (`tsc -b && vite build`)
        │       Guarantees 0 TypeScript errors and clean bundle!
        │
        └──► Vercel Auto-Deploy (Production Branch = `develop`)
                Injects `VITE_API_BASE_URL=https://ashermustafa7-legal-backend.hf.space`
                Builds static `dist/` -> Serves globally via Vercel Edge CDN
                Live URL: https://legal-frontend-eta.vercel.app/
```

And if someone prefers running the entire app locally in containers instead of Vercel + Hugging Face, our root `docker-compose.yml` builds this frontend with `Dockerfile` + `nginx.conf` and pairs it directly with `Legal_Backend`!

---

## Deep File-by-File Walkthrough

### 1. `vercel.json`
- Configures SPA history fallback rewrites (`"source": "/(.*)", "destination": "/index.html"`) so reloading the browser on any client-side path never returns a Vercel `404`.

### 2. `Dockerfile` & `.dockerignore`
- **Multi-stage Docker build:**
  - **Stage 1 (`node:22-alpine`):** Copies `package*.json`, runs clean reproducible `npm ci`, accepts an optional `VITE_API_BASE_URL` build argument, and runs `npm run build` to emit minified `dist/` assets.
  - **Stage 2 (`nginx:alpine`):** Copies ONLY the compiled `dist/` folder and `nginx.conf` into a tiny ~40 MB Alpine Nginx image — zero `node_modules` shipped to production!
- `.dockerignore` excludes `node_modules/`, `dist/`, and `.env` so Docker builds stay fast and never accidentally bake local secrets into an image.

### 3. `nginx.conf`
- Configures Nginx inside Docker to:
  1. Serve static files from `/usr/share/nginx/html` with `try_files $uri $uri/ /index.html;` SPA fallback,
  2. Reverse-proxy `/api/` requests straight to `http://backend:8000` (with proper `Host`, `X-Real-IP`, and `X-Forwarded-For` headers) when running under `docker-compose.yml`!

### 4. `.env.example`
- Documents the single environment variable needed by the frontend:
  ```env
  # Leave blank locally to use Vite's /api dev proxy (localhost:5173 -> 127.0.0.1:8000)
  # Set to your live backend URL on Vercel (no trailing slash!)
  VITE_API_BASE_URL=https://ashermustafa7-legal-backend.hf.space
  ```

### 5. `.github/workflows/ci.yml`
- Runs automatically on every push and pull request targeting `develop`:
  - Checks out repo → sets up Node 22 with npm cache → runs `npm ci` → runs `npm run build` (`tsc -b && vite build`).

---

## Real Issues We Hit (and How We Tackled Them!)

### Gotcha 1: Vercel Rejecting Uppercase Project Name `Legal_Frontend`
- **What went wrong:** When importing `AsherMustafa7/Legal_Frontend` into Vercel, the form auto-populated Project Name as `Legal_Frontend` and threw a red validation error: *"Project names must be lowercase."*
- **How we fixed it:** Changed Project Name to lowercase **`legal-frontend`** and set **Application Preset** to **Vite**.

### Gotcha 2: Vercel Failing on `main` & Refusing to Switch Production Branch to `develop`!
- **What went wrong:** Remember our strict Git Flow rule — **`main` contains ONLY `README.md`** (no `package.json`, no `src/`), while all application code lives on `develop`! So Vercel's initial production deploy on `main` immediately errored (`[Asher Mustafa]: first commit`), and when we tried switching Production Branch to `develop` in **Project Settings → Environments → Production**, Vercel popped up a red toast:
  > *"No deployments found for 'develop'. Deploy the branch, then retry."*
- **How we fixed it:** Pushed a tiny empty trigger commit onto `develop` (`38f8876`) so Vercel immediately created a healthy Preview Deployment for `develop`, then switched **Production → Branch Tracking** to `develop` and clicked **Save**! Now every push to `develop` automatically updates **`https://legal-frontend-eta.vercel.app/`** while `main` stays strictly README-only forever!

### Gotcha 3: `CORS_ORIGINS` Left as `localhost` on Hugging Face Spaces
- **What went wrong:** Right after bringing Vercel online, our Hugging Face Space's `CORS_ORIGINS` secret still only allowed `localhost` instead of `https://legal-frontend-eta.vercel.app`.
- **How we fixed it:** Updated `CORS_ORIGINS` in Hugging Face Space Secrets to:
  ```text
  https://legal-frontend-eta.vercel.app,http://localhost:5173,http://127.0.0.1:5173
  ```
  *(Exact origins, comma-separated, zero trailing slashes!)* Verified live HTTP header `Access-Control-Allow-Origin: https://legal-frontend-eta.vercel.app` — both production Vercel and local dev work seamlessly!

---

## Try It Yourself!

```bash
# Test the exact production build command that Vercel & GitHub Actions run
npm run build

# Preview the compiled production dist/ locally
npm run preview
```
