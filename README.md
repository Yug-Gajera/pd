# pd. — personal dashboard

Tasks, study tracking (spaced repetition) and fitness logging in one place.
Next.js (App Router) · Tailwind · Prisma + Postgres · NextAuth (Google) · Claude API.

## Setup

Copy the env template, then fill in the four values below:

```bash
cp .env.example .env
```

### 1. Database — Neon (free tier)

1. Go to [neon.tech](https://neon.tech), sign in, create a project (any name, region near you).
2. On the project dashboard, copy the **connection string** (the pooled one is fine).
3. Paste it as `DATABASE_URL` in `.env`.
4. Push the schema: `npx prisma db push`

(Supabase works too: Project Settings → Database → URI connection string.)

### 2. Google OAuth

1. Go to [console.cloud.google.com](https://console.cloud.google.com) → create a project.
2. **APIs & Services → OAuth consent screen**: External, fill in app name + your email, add yourself as a test user.
3. **APIs & Services → Credentials → Create credentials → OAuth client ID**:
   - Type: Web application
   - Authorized JavaScript origins: `http://localhost:3000`
   - Authorized redirect URI: `http://localhost:3000/api/auth/callback/google`
4. Copy the client ID/secret into `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET`.
5. Generate `AUTH_SECRET`: `npx auth secret` (or `openssl rand -base64 32`).

`ALLOWED_EMAILS` restricts sign-in to listed Google accounts — keep it set to
your email (add friends' emails comma-separated later).

### 3. Anthropic key

Create a key at [console.anthropic.com](https://console.anthropic.com) → `ANTHROPIC_API_KEY`.
Only needed for AI features (syllabus → study plan, flashcard generation).

### Run

```bash
npm install
npx prisma db push   # first time / after schema changes
npm run dev          # http://localhost:3000
```

## Deploy to Vercel

1. Push this repo to GitHub, import it in Vercel.
2. Add all `.env` values as environment variables (Vercel sets `AUTH_URL` automatically).
3. In Google Cloud Console, add the production URLs:
   - Origin: `https://your-app.vercel.app`
   - Redirect URI: `https://your-app.vercel.app/api/auth/callback/google`

`prisma generate` runs automatically on install (`postinstall`).

## Structure

- `/` — today view: tasks, due flashcards, planned workout
- `/study` — semester plan, topics, study sessions, spaced-repetition reviews
- `/fitness` — exercise library, workout logging (PPL), progression charts
