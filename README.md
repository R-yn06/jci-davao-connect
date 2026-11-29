# JCI Davao Connect

The Digital Home of JCI Davao. *Connect. Engage. Lead.*

Next.js 16 (App Router) + TypeScript + Tailwind 4 + shadcn/ui, with Supabase (Postgres, Auth, Storage). Delivered as an installable PWA for Android and iOS.

## Status

Phase 1 (foundation) is implemented. See [IMPLEMENTATION_STATUS.md](docs/IMPLEMENTATION_STATUS.md).

## Setup

1. `npm install` (Node 22 recommended; 20 works but supabase-js warns).
2. Follow [ENVIRONMENT_SETUP.md](docs/ENVIRONMENT_SETUP.md) to configure Supabase and `.env.local`.
3. `supabase link --project-ref <ref> && supabase db push`
4. `node --env-file=.env.local scripts/bootstrap-super-admin.mjs --email you@example.com --first Given --last Family`
5. `npm run dev`

## Scripts

`npm run dev`, `npm run build`, `npm run lint`.
