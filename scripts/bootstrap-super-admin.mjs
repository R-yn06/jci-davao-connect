// One-time setup: creates the current administrative year (if none) and the
// first Super Administrator, who receives an activation email.
//
// Usage:
//   node --env-file=.env.local scripts/bootstrap-super-admin.mjs \
//     --email you@example.com --first "Given" --last "Family" [--password "min 10 chars"]
import { createClient } from "@supabase/supabase-js";

const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, a, i, all) => {
    if (a.startsWith("--")) acc.push([a.slice(2), all[i + 1]]);
    return acc;
  }, []),
);
const email = args.email?.toLowerCase();
if (!email || !args.first || !args.last) {
  console.error('Required: --email, --first, --last');
  process.exit(1);
}
const { NEXT_PUBLIC_SUPABASE_URL: url, SUPABASE_SERVICE_ROLE_KEY: key, NEXT_PUBLIC_SITE_URL: site } = process.env;
if (!url || !key || !site) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY or NEXT_PUBLIC_SITE_URL");
  process.exit(1);
}

const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
const must = (r, what) => {
  if (r.error) { console.error(`${what}: ${r.error.message}`); process.exit(1); }
  return r.data;
};

const home = must(await db.from("chapters").select("id").eq("is_home", true).single(), "home chapter");

const existing = must(await db.from("user_roles").select("id, roles!inner(key)").eq("roles.key", "super_admin").is("revoked_at", null), "check admins");
if (existing.length > 0) {
  console.error("A Super Administrator already exists. Aborting.");
  process.exit(1);
}

const yr = new Date().getFullYear();
const current = must(await db.from("administrative_years").select("id").eq("status", "current"), "years");
if (current.length === 0) {
  must(await db.from("administrative_years").insert({
    chapter_id: home.id, year: yr, label: `${yr} Administration`,
    starts_on: `${yr}-01-01`, ends_on: `${yr}-12-31`, status: "current",
  }), "create year");
  console.log(`Created ${yr} Administration as the current year.`);
}

// With --password the account is created directly (no email needed). Without
// it, an activation email is sent and the admin sets the password from it.
let uid;
if (args.password) {
  if (args.password.length < 10) { console.error("Password must be at least 10 characters."); process.exit(1); }
  const created = must(await db.auth.admin.createUser({ email, password: args.password, email_confirm: true }), "create user");
  uid = created.user.id;
} else {
  const invited = must(await db.auth.admin.inviteUserByEmail(email, {
    redirectTo: `${site}/auth/confirm?next=/set-password`,
  }), "invite");
  uid = invited.user.id;
}

must(await db.from("profiles").insert({
  id: uid, chapter_id: home.id, first_name: args.first, last_name: args.last,
  email, membership_class: "active_member",
}), "profile");

const role = must(await db.from("roles").select("id").eq("key", "super_admin").single(), "role");
must(await db.from("user_roles").insert({ user_id: uid, role_id: role.id, administrative_year_id: null }), "assign role");
await db.rpc("log_audit", { p_actor: null, p_action: "bootstrap.super_admin", p_entity_type: "profiles", p_entity_id: uid, p_details: { email } });
console.log(args.password ? `Super Administrator created. Sign in at ${site}/login as ${email}.` : `Super Administrator created. Activation email sent to ${email}.`);
