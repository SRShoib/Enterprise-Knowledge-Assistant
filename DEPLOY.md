# Deploying the Enterprise Knowledge Assistant (Free Tier)

A complete, click-by-click guide to put this app online for **$0/month**, using your
own OpenAI key. No prior deployment experience needed — just follow the steps in order.

---

## 1. How the deployment is structured

The app has three parts that each get their own free home:

```
        ┌────────────────────────────────────────────────────────┐
        │                      GitHub (your code)                 │
        └───────────────┬───────────────────────┬────────────────┘
                        │ deploys from           │ deploys from
                ┌───────▼────────┐        ┌──────▼─────────┐
                │  Render        │        │  Vercel        │
                │  (backend API) │        │  (frontend UI) │
                │  Docker build  │        │  Next.js build │
                └───────┬────────┘        └──────┬─────────┘
                        │ connects to            │ calls the API
          ┌─────────────▼──────────┐             │
          │  Neon (PostgreSQL DB)  │◄────────────┘
          └────────────────────────┘
                        ▲
                        │ vectors + AI (via API keys)
                 Pinecone  +  OpenAI
```

| Piece | Free host | What it does |
|---|---|---|
| Code | **GitHub** | Stores your code; Render + Vercel deploy from it |
| Backend (FastAPI) | **Render** | Builds `backend/Dockerfile`, runs the API |
| Frontend (Next.js) | **Vercel** | Builds and serves the website |
| Database | **Neon** | PostgreSQL (users, documents, chat history) |
| Vectors | **Pinecone** | Stores document embeddings for search |
| AI | **OpenAI** | Embeddings + chat answers (your key) |

> ℹ️ **Free-tier behaviour:** the Render backend **sleeps after ~15 min of inactivity**.
> The first request after it sleeps takes ~30–50 seconds to wake up, then it's fast again.
> This is normal and fine for demos/portfolios. Free-tier limits change over time — check
> each provider's current limits when you sign up.

**Estimated time:** ~30–45 minutes the first time.

---

## 2. Before you start — accounts & keys checklist

Create these free accounts (all support "Sign in with GitHub"):

- [ ] **GitHub** — https://github.com
- [ ] **Neon** — https://neon.tech
- [ ] **Render** — https://render.com
- [ ] **Vercel** — https://vercel.com
- [ ] **Pinecone** — https://pinecone.io
- [ ] **OpenAI** — you already have a key ✅

You'll also need two secret values ready (we collect them in Step 0):

- [ ] A strong `SECRET_KEY`
- [ ] Your `OPENAI_API_KEY` and a `PINECONE_API_KEY`

---

## Step 0 — Collect your keys and secrets

Do this first so you can paste them later without stopping.

### 0a. Generate a SECRET_KEY
Run this locally (Python is installed):
```powershell
python -c "import secrets; print(secrets.token_urlsafe(48))"
```
Copy the output — that's your `SECRET_KEY`. It must be at least 16 characters (this is 64).

### 0b. Get your OpenAI API key
You already have one. It starts with `sk-...`. Make sure the account has a little billing
credit (embeddings + chat cost a few cents for light testing).

### 0c. Get a Pinecone API key (free)
1. Sign in at https://app.pinecone.io
2. In the left sidebar, open **API Keys**.
3. Click **Create API key**, name it (e.g. `eka`), and copy the value.
4. You do **not** need to create an index manually — the app creates it automatically on
   first use (name `enterprise-knowledge-assistant`, dimension 1536, cosine, on AWS
   `us-east-1`, which matches the free Starter plan).

Keep these four values somewhere safe for the next steps:
`SECRET_KEY`, `OPENAI_API_KEY`, `PINECONE_API_KEY`, and (from Step 2) `DATABASE_URL`.

---

## Step 1 — Put the code on GitHub

The local repo is already initialized and the files are staged (no secrets are included —
`backend/.env` and `frontend/.env.local` are gitignored).

### 1a. Commit locally
```powershell
cd "D:\MY COURSES\LLM\Enterprise Knowledge Assistant"

# set your identity for this repo (use your real name/email)
git config user.name "Your Name"
git config user.email "you@example.com"

# include any recent changes, then commit
git add -A
git commit -m "Initial commit: Enterprise Knowledge Assistant"
```

### 1b. Create an empty GitHub repository
1. Go to https://github.com/new
2. **Repository name:** `enterprise-knowledge-assistant` (or anything you like)
3. **Do NOT** check "Add a README", ".gitignore", or "license" — keep it **empty**.
4. Click **Create repository**.
5. GitHub shows a URL like `https://github.com/yourname/enterprise-knowledge-assistant.git` — copy it.

### 1c. Push
```powershell
git remote add origin https://github.com/<your-username>/<your-repo>.git
git branch -M main
git push -u origin main
```
The first push opens a browser window to sign in to GitHub — approve it.

✅ **Verify:** refresh your GitHub repo page — you should see the `backend/`, `frontend/`,
`DEPLOY.md`, and `docker-compose.yml` files.

---

## Step 2 — Create the database (Neon)

1. Sign in at https://neon.tech and click **New Project** (or **Create a project**).
2. Give it a name (e.g. `eka`), keep the default region, click **Create**.
3. On the project dashboard, find **Connection string** (there's a "Connect" button /
   snippet box). Copy the full string. It looks like:
   ```
   postgresql://alex:AbC123@ep-cool-name-123456.us-east-2.aws.neon.tech/neondb?sslmode=require
   ```
4. **Edit the prefix** — change `postgresql://` to `postgresql+psycopg2://` so it uses the
   driver this app needs. Final result:
   ```
   postgresql+psycopg2://alex:AbC123@ep-cool-name-123456.us-east-2.aws.neon.tech/neondb?sslmode=require
   ```
5. Save this as your **`DATABASE_URL`**. Keep the `?sslmode=require` at the end — Neon needs it.

> 💡 You don't create tables yourself — the backend creates them automatically the first
> time it starts (Step 3).

---

## Step 3 — Deploy the backend (Render)

### 3a. Create the service
1. Sign in at https://render.com → **New +** → **Web Service**.
2. Connect your **GitHub** account and select your repository.
3. Fill in the settings:

   | Setting | Value |
   |---|---|
   | **Name** | `eka-backend` (or anything) |
   | **Region** | pick the one closest to you |
   | **Branch** | `main` |
   | **Root Directory** | `backend` |
   | **Runtime / Language** | **Docker** (Render auto-detects `backend/Dockerfile`) |
   | **Instance Type** | **Free** |

### 3b. Add environment variables
Scroll to **Environment Variables** and add each of these (click "Add" per row):

| Key | Value |
|---|---|
| `SECRET_KEY` | your generated key from Step 0a |
| `DATABASE_URL` | your Neon string from Step 2 (with `+psycopg2`) |
| `OPENAI_API_KEY` | your OpenAI key (`sk-...`) |
| `PINECONE_API_KEY` | your Pinecone key from Step 0c |
| `OPENAI_CHAT_MODEL` | `gpt-4.1-mini` |
| `OPENAI_EMBEDDING_MODEL` | `text-embedding-3-small` |
| `PINECONE_INDEX_NAME` | `enterprise-knowledge-assistant` |
| `PINECONE_CLOUD` | `aws` |
| `PINECONE_REGION` | `us-east-1` |
| `UPLOAD_DIR` | `uploads` |
| `FRONTEND_URL` | `http://localhost:3000` (temporary — you'll fix it in Step 5) |

### 3c. Deploy
1. Click **Create Web Service**. Render builds the Docker image (first build ~5–10 min).
2. Watch the **Logs** tab. When you see `Application startup complete`, it's up.
3. Copy your backend URL from the top of the page, e.g. `https://eka-backend.onrender.com`.

✅ **Verify:** open `https://<your-backend>.onrender.com/health` — it should return
`{"status":"ok"}`. Also `https://<your-backend>.onrender.com/docs` shows the API docs.

### 3d. Seed the demo users
1. In your Render service, open the **Shell** tab.
2. Run:
   ```bash
   python -m app.data.seed_data
   ```
3. It finishes silently — that means 4 accounts were created.

> If the Shell tab isn't available on free tier, you can temporarily set the Docker start
> command to run the seed once, or seed later from a local machine pointed at the same
> `DATABASE_URL`. The Render Shell is the simplest path.

---

## Step 4 — Deploy the frontend (Vercel)

1. Sign in at https://vercel.com → **Add New…** → **Project**.
2. **Import** the same GitHub repository.
3. Configure:

   | Setting | Value |
   |---|---|
   | **Framework Preset** | Next.js (auto-detected) |
   | **Root Directory** | `frontend` (click **Edit** and choose the `frontend` folder) |

4. Expand **Environment Variables** and add:

   | Key | Value |
   |---|---|
   | `NEXT_PUBLIC_API_BASE_URL` | `https://<your-backend>.onrender.com/api/v1` |

   (Use your real Render URL from Step 3c, and keep the `/api/v1` at the end.)

5. Click **Deploy**. After ~1–2 minutes you get a URL like `https://eka.vercel.app`.

✅ **Verify:** open the Vercel URL — the login page loads.

> 📌 Note: Vercel builds the frontend **natively** (it does not use `frontend/Dockerfile`).
> `NEXT_PUBLIC_API_BASE_URL` is baked in at build time, so if you change it later you must
> **redeploy** the frontend on Vercel.

---

## Step 5 — Connect frontend ↔ backend (fix CORS)

The backend only accepts requests from the exact `FRONTEND_URL` you configure.

1. Go to **Render → your backend → Environment**.
2. Edit `FRONTEND_URL` to your Vercel URL, **with no trailing slash**:
   ```
   https://eka.vercel.app
   ```
3. Save. Render redeploys automatically (~1–2 min).

---

## Step 6 — Test the live app

1. Open your **Vercel URL**.
2. Log in with a seeded account:

   | Email | Password | Role |
   |---|---|---|
   | admin@example.com | Admin123! | Admin |
   | hr@example.com | Hr123456! | HR |
   | engineer@example.com | Eng123456! | Engineer |
   | sales@example.com | Sales123! | Sales |

3. Test each area:
   - **Login / navigation** → should work immediately.
   - **Admin dashboard** (as admin) → shows stats.
   - **Upload** a small `.txt`/`.pdf` with roles selected → should index it.
   - **Chat** → ask a question; you should get an answer with citations.

> ⏳ Remember: if the backend was asleep, the **first** action takes ~30–50s while it wakes.

---

## Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| Login fails / network error in the browser console | `FRONTEND_URL` on Render doesn't match the Vercel URL (CORS) | Set `FRONTEND_URL` exactly, no trailing slash (Step 5), redeploy |
| Frontend calls `localhost:8000` | `NEXT_PUBLIC_API_BASE_URL` wrong or not rebuilt | Fix it on Vercel and **redeploy** the frontend |
| Render build fails: "no open ports detected" | App not listening on Render's port | Already handled — the Dockerfile uses `${PORT:-8000}`. Ensure you pushed the latest code |
| Backend logs: `could not connect to server` / SSL | `DATABASE_URL` wrong or missing `?sslmode=require` | Recopy the Neon string, keep `+psycopg2` and `?sslmode=require` |
| Backend won't start: `SECRET_KEY` error | Missing or shorter than 16 chars | Set a proper `SECRET_KEY` in Render env vars |
| Chat/upload errors, login works | Missing/invalid `OPENAI_API_KEY` or `PINECONE_API_KEY` | Add valid keys in Render env vars, redeploy |
| First request very slow | Free backend was asleep | Expected on free tier — it wakes in ~30–50s |
| Can't log in at all | Users not seeded | Run `python -m app.data.seed_data` in Render Shell (Step 3d) |

---

## Notes & gotchas

- **Secrets:** never commit `backend/.env`. All secrets live as env vars in Render/Vercel.
- **Uploaded files on free Render:** the container disk resets on every redeploy, so the
  original uploaded files don't persist (the Pinecone **vectors** do, so search still works).
  Fine for a demo; for durable file storage, add S3/Cloudflare R2 later.
- **Redeploys:** pushing new commits to GitHub `main` auto-redeploys both Render and Vercel.
- **Costs:** hosting is $0. OpenAI is pay-per-use (your key). Pinecone/Neon/Render/Vercel
  free tiers cover a demo. Upgrade any single piece later without changing code.

---

## Appendix — Alternative: run it locally with Docker

To test the exact same setup on your machine (bundled database, no Neon needed):

```powershell
# 1. Install Docker Desktop and start it
winget install -e --id Docker.DockerDesktop

# 2. Create the backend env file and fill in secrets
cd "D:\MY COURSES\LLM\Enterprise Knowledge Assistant\backend"
copy .env.example .env      # then set SECRET_KEY, OPENAI_API_KEY, PINECONE_API_KEY

# 3. Build & run everything (db + backend + frontend)
cd ..
docker compose up --build

# 4. Seed users (second terminal)
docker compose exec backend python -m app.data.seed_data
```
Then open http://localhost:3000. The bundled Postgres is used automatically (the compose
overrides `DATABASE_URL`), so you don't need Neon for local Docker runs.
