# Nuxt Minimal Starter

Look at the [Nuxt documentation](https://nuxt.com/docs/getting-started/introduction) to learn more.

## Setup

Make sure to install dependencies:

```bash
# npm
npm install

# pnpm
pnpm install

# yarn
yarn install

# bun
bun install
```

## Development Server

Start the development server on `http://localhost:3000`:

```bash
# npm
npm run dev

# pnpm
pnpm dev

# yarn
yarn dev

# bun
bun run dev
```

## Production

Build the application for production:

```bash
# npm
npm run build

# pnpm
pnpm build

# yarn
yarn build

# bun
bun run build
```

Locally preview production build:

```bash
# npm
npm run preview

# pnpm
pnpm preview

# yarn
yarn preview

# bun
bun run preview
```

Check out the [deployment documentation](https://nuxt.com/docs/getting-started/deployment) for more information.

## Donations with Flutterwave

The donation experience is available at `/donate`. It uses Flutterwave Standard hosted checkout, which means card and bank details are entered only on Flutterwave's secure payment page.

1. Copy `.env.example` to `.env` locally, then supply the Flutterwave keys as deployment environment variables. Never commit `.env`.
2. Set `NUXT_PUBLIC_SITE_URL=https://innovateohafia.com`. Flutterwave redirects donors to `https://innovateohafia.com/donate/complete` after checkout, where the payment status is confirmed and displayed.
3. Create a long random `NUXT_FLUTTERWAVE_WEBHOOK_HASH` value and add the same value as the webhook secret hash in the Flutterwave dashboard. Set the webhook URL to:

   ```text
   https://your-domain.com/api/flutterwave/webhook
   ```

4. Keep the integration on Flutterwave test keys until the full checkout and callback path has been tested, then replace them with live keys in the hosting provider's environment settings.

The callback page explicitly handles successful, pending, failed, and cancelled payments. The server creates every checkout session, generates the transaction reference, and independently calls Flutterwave's verification endpoint before displaying a successful receipt. After a successful verification, the donor receives a thank-you email with the confirmed amount and payment reference. Set `NUXT_RESEND_API_KEY` and `NUXT_DONATION_THANK_YOU_FROM` (a verified Resend sender) to enable it. The email uses the verified transaction ID as a Resend idempotency key, so it remains single-send when both the callback and webhook run. The webhook acknowledges pending payments (Flutterwave will notify it again once the payment has a final status), verifies only successful payments, and is protected by the configured `verif-hash` header.

`NUXT_PUBLIC_FLUTTERWAVE_PUBLIC_KEY` is retained for a future Flutterwave inline checkout option. This hosted-checkout implementation does not expose or need the secret or encryption key in the browser.

## Volunteer sign-ups

Every indigene of Ohafia is already a member of the initiative, so the website now invites people to **volunteer** instead of "joining". The volunteer button opens a modal that collects first name, last name, email address, phone number, and optional interest and availability. The server endpoint at `/api/volunteers/join` upserts the volunteer into Supabase, then sends a thank-you email through Resend with the configured WhatsApp group link.

The `volunteers` table is created by the `innovate-ohafia-admin` migration `20261204000000_volunteers_and_event_registrations.sql`. It has these columns:

```sql
create table public.volunteers (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  email text not null unique,
  phone text,
  interest text,
  availability text,
  message text,
  status text not null default 'new',
  source text not null default 'website',
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
```

Set the `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `NUXT_RESEND_API_KEY`, `NUXT_COMMUNITY_WELCOME_FROM`, and `NUXT_COMMUNITY_WHATSAPP_GROUP_URL` values from `.env.example` in your deployment environment. They stay server-side; never expose them to the browser. `NUXT_SUPABASE_URL` and `NUXT_SUPABASE_KEY` are still accepted for compatibility, but both projects should point at the **same** Supabase project as `innovate-ohafia-admin`.

## Event registrations

Events are managed from the `innovate-ohafia-admin` dashboard. Each event can be a cohort, meetup, conference or other event, and registrations can be switched on with an optional capacity and deadline. When registrations are open, the public event page shows a form that posts to `/api/events/:id/register`; attendees are stored in `event_registrations` and appear in the admin dashboard under **Registrations**.

The same migration creates the `event_registrations` table and adds `event_type`, `registration_enabled`, `registration_capacity`, and `registration_deadline` to the `events` table.

## Keeping Supabase awake

Supabase Free projects are paused after about 7 days of low database activity, which would break community registrations. `GET /api/keepalive` makes a real read against the members table, using the same server-side Supabase credentials as registration, so it counts as activity. The endpoint is protected by a bearer token.

1. Generate a long random token (for example `openssl rand -hex 32`) and set it as `NUXT_KEEPALIVE_TOKEN` in your hosting environment.
2. In the GitHub repository, add two Actions secrets: `KEEPALIVE_URL` (for example `https://innovateohafia.com/api/keepalive`) and `KEEPALIVE_TOKEN` (the same token).
3. `.github/workflows/keepalive.yml` calls the endpoint at 00:17, 08:17, and 16:17 UTC every day. You can also run it manually from the Actions tab to verify the setup.

Check the Actions run log after the first manual trigger; a failing request means the URL, token, or Supabase credentials need attention. If the project is already paused, resume it from the Supabase dashboard first, since a ping cannot wake a paused project. GitHub disables scheduled workflows in public repositories after 60 days without repository activity, so if that applies, point the same URL and token at any external cron service instead.

If your Supabase project is on a paid plan this is unnecessary, because paid projects are never paused for inactivity.
