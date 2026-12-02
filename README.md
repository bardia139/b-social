# B — a text-first social network

B is a text-first social network with a Persian-first RTL interface and a soft glass-inspired visual system.

## Stack
- Next.js 15 + React 19 + TypeScript
- Tailwind CSS v4
- Framer Motion + Lucide
- Supabase Auth + Postgres + Row Level Security

## Features currently connected
- Email sign-up and sign-in
- Persistent text posts (280-character limit)
- Persistent likes
- Public read access for posts and profiles
- Row-level security policies for profiles, posts, comments, likes and follows
- No image, video or file uploads

## Run locally
1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env.local` and fill in the Supabase project URL and publishable key.
3. Start the development server:
   ```bash
   npm run dev
   ```
4. Open http://localhost:3000.

## Environment variables
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`

Only the Supabase publishable key belongs in frontend environment variables. Never expose a Supabase secret or service-role key in browser code.

## Deployment
Use Vercel (recommended for this Next.js app) and add the two environment variables above to the project settings. GitHub Pages is not suitable for this app's normal Next.js deployment because the app uses runtime client integration and is not configured as a static export.

The project is designed to start with free tiers. Provider limits, quotas and pricing can change; free usage is not unlimited or guaranteed forever.

## Current limitations
- Comments, follows, reposts, bookmarks, notifications and trends have database foundations or UI placeholders but are not yet fully wired into the interface.
- Authentication uses email and password. Depending on Supabase Auth settings, new users may need to confirm their email.
- Production deployment and end-to-end browser testing are still pending.
