# Palabras — Spanish Vocab Capture

Capture unknown Spanish words, phrases, and sentences while watching series, translate them with OpenRouter, sync everything across phone and laptop via Supabase, and review with SM-2 flashcards and fill-in-the-blank quizzes.

## Stack

- **Next.js (App Router)** + React + TypeScript + Tailwind CSS
- **Supabase Auth + Supabase Postgres** (Row Level Security per user)
- **OpenRouter API** (default model: NVIDIA Nemotron) via the `/api/translate` serverless route
- **Vercel** hosting

## Setup

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Create a Supabase project**
   - In the Supabase Dashboard, open **SQL Editor** and run [`supabase/schema.sql`](supabase/schema.sql).
   - Under **Authentication → Providers**, keep Email enabled and turn off new sign-ups. The app has no sign-up page, so create your account under **Authentication → Users → Add user**.
   - Under **Authentication → URL Configuration**, add your local (`http://localhost:3000/auth/callback`) and Vercel (`https://your-app.vercel.app/auth/callback`) redirect URLs.

3. **Configure environment variables**
   Copy `.env.local.example` to `.env.local`:
   ```bash
   cp .env.local.example .env.local
   ```
   Fill in:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `OPENROUTER_API_KEY`
   - `OPENROUTER_MODEL` (default: `nvidia/nemotron-3.5-lightning:free`)
   - `ALLOWED_EMAILS` (optional comma-separated allowlist for `/api/translate`)

4. **Run locally**
   ```bash
   npm run dev
   ```

5. **Run unit tests**
   ```bash
   npm test
   ```
