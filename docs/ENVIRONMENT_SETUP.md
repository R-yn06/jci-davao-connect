# Environment setup

## Variables (`.env.local`, template in `.env.example`)

| Name | Where | Notes |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | browser + server | Project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | browser + server | Publishable (anon) key; RLS protects data |
| `NEXT_PUBLIC_SITE_URL` | server | Base URL used in activation links |
| `SUPABASE_SERVICE_ROLE_KEY` | **server only** | Bypasses RLS. Never expose or prefix with `NEXT_PUBLIC_` |

## Supabase dashboard settings (required)

1. **Authentication > Sign In / Providers > Email**: turn **off** "Allow new users to sign up". Accounts are created only by approval.
2. **Authentication > URL Configuration**: Site URL = your deployed URL; add `http://localhost:3000/**` and your production URL to Redirect URLs.
3. **Authentication > Email Templates**: change the links so the app can verify the token server-side.
   - Invite user: `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=invite&next=/set-password`
   - Reset password: `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery&next=/set-password`
4. **Authentication > SMTP**: configure a real SMTP provider. The built-in sender is limited to a few emails per hour and only to project team members.
5. Password minimum length: 10 (matches the app's validation).

## Database

`supabase link --project-ref <ref>` then `supabase db push`. Migrations are in `supabase/migrations`.

## First administrator

Run the bootstrap script once (see README). It creates the current administrative year and the Super Administrator.
