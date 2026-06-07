# FindsBug 🐛

Community-driven bug testing platform — Next.js 14 + Supabase backend.

## Supabase Backend (already set up for you)
- **Project**: FindsBug (`egwyujziesxwyttgnitz`)
- **Region**: ap-south-1 (Mumbai)
- **Tables**: `profiles`, `bug_reports`, `leaderboard` (view)
- **Edge Functions**: `submit-bug`, `approve-bug`, `apply-beta`
- **Auth**: Google OAuth (configure below)

## 1. Enable Google OAuth in Supabase
1. Go to https://supabase.com/dashboard/project/egwyujziesxwyttgnitz/auth/providers
2. Enable **Google** provider
3. Add your Google OAuth Client ID + Secret (from console.cloud.google.com)
4. Set Redirect URL to: `https://egwyujziesxwyttgnitz.supabase.co/auth/v1/callback`

## 2. Deploy to Vercel

### Option A — Vercel CLI
```bash
npm install -g vercel
cd findsbug
vercel
```
When prompted, add these environment variables:

| Key | Value |
|-----|-------|
| `NEXT_PUBLIC_SUPABASE_URL` | `https://egwyujziesxwyttgnitz.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...` (see .env.local) |

### Option B — GitHub + Vercel Dashboard
1. Push this repo to GitHub
2. Go to vercel.com → New Project → Import repo
3. Add the 2 env vars above in the Environment Variables section
4. Click Deploy ✅

## 3. Add Vercel URL to Supabase allowed redirects
After deploy, go to:
https://supabase.com/dashboard/project/egwyujziesxwyttgnitz/auth/url-configuration

Add your Vercel URL (e.g. `https://findsbug.vercel.app`) to **Redirect URLs**.

## Local Dev
```bash
npm install
npm run dev   # uses .env.local already configured
```
