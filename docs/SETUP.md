# QNews backend setup: Neon + Cloudflare R2 + Vercel

The API in `app/api` uses three free services:

| Piece | Service | Where it's configured |
| --- | --- | --- |
| Database | Neon Postgres (free plan, scales to zero, wakes automatically) | `DATABASE_URL` |
| Files (news photos, video thumbnails, e-papers, greetings) | Cloudflare R2 (10 GB free, no download fees) | `R2_*` |
| Hosting, CDN cache, data cache, daily cleanup cron | Vercel | `vercel.json`, project env vars |

All variables are listed in `.env.example`.

## 1. Database (Neon)

1. Link the project and pull credentials: `neon init` (writes `DATABASE_URL` to `.env`).
2. Create the tables: `npm run db:migrate`. It is safe to run again; it only applies new files in `db/migrations`.
3. In Vercel → Project → Settings → Environment Variables, add the same `DATABASE_URL` (the **pooled** connection string).

To add a schema change later, add `db/migrations/002_<name>.sql` and run `npm run db:migrate`.

## 2. Files (Cloudflare R2)

1. Cloudflare dashboard → R2 → **Create bucket** named `qnews-media` (or anything; put it in `R2_BUCKET`).
2. **Public access**: bucket → Settings → Custom Domains → connect a subdomain (this project uses `media.qgroupmedia.com`)
   (needs the domain on Cloudflare DNS). Until then you can enable the `r2.dev` URL, but Cloudflare
   rate-limits it and does not recommend it for production.
   Put the public URL (no trailing slash) in `R2_PUBLIC_BASE_URL`.
3. **CORS** (the admin pages upload straight from the browser): bucket → Settings → CORS policy:

   ```json
   [
     {
       "AllowedOrigins": ["https://www.qnews.in", "https://qnews.in", "https://www.qgroupmedia.com", "https://qgroupmedia.com", "http://localhost:3000"],
       "AllowedMethods": ["PUT"],
       "AllowedHeaders": ["Content-Type"],
       "MaxAgeSeconds": 3600
     }
   ]
   ```

4. **Lifecycle rules** (safety net so photos never outlive a week, even if a cleanup run is missed):
   bucket → Settings → Object lifecycle rules → add two rules:
   - prefix `news-images/` → delete objects 7 days after upload
   - prefix `video-thumbnails/` → delete objects 7 days after upload

   Do **not** add rules for `papers/`, `paper-thumbnails/` or `greetings/`; those are kept.
5. **API token**: R2 → Manage API tokens → Create → *Object Read & Write*, limited to this bucket.
   Copy the Access Key ID and Secret into `R2_ACCESS_KEY_ID` / `R2_SECRET_ACCESS_KEY`, and the
   account ID (shown on the R2 overview page) into `R2_ACCOUNT_ID`.

## 3. Secrets

Generate each with `openssl rand -base64 48` and add to `.env` and Vercel:

- `JWT_SECRET`: signs login tokens. Changing it signs everyone out.
- `CRON_SECRET`: Vercel sends it to `/api/cron/cleanup`; nobody else can trigger the job.
- `PASSWORD_RESET_SECRET` (optional): falls back to `JWT_SECRET`.

## Domains

The site lives at **www.qnews.in**. The old domain **qgroupmedia.com** stays attached to the same
Vercel project and must not use Vercel's domain-level "Redirect to" option: `next.config.mjs`
redirects its pages to www.qnews.in but keeps serving `/api`, which app versions already
installed on phones still call. Both domains' DNS is on Cloudflare; both are registered at GoDaddy.

## How the pieces behave

- **Caching.** Public GETs carry `s-maxage=600, stale-while-revalidate=600`, so the Vercel CDN answers
  most traffic. Requests that reach the server read from the Next.js data cache
  (`lib/server/cache.js`): entries are refreshed in the background about once an hour, and expired
  immediately when staff add, edit or delete content. A sleeping database therefore never delays a
  visitor, and the database is touched only after a write or about once an hour.
- **Retention.** News (and its photo) lives 7 days, videos 2 days (`lib/server/retention.js`).
  Reads hide anything past its lifetime; the cleanup deletes it from the database and R2, daily
  via Vercel Cron and at most hourly after public requests; the R2 lifecycle rules are the backstop.
- **YouTube.** `/api/video` reads the three channel feeds at most every 10 minutes and inserts only
  videos it has not seen before, so the database is not woken when nothing is new.
- **Login.** Email + password (scrypt hashes), a 1-hour access token (JWT) and a 30-day single-use
  refresh token, with rate limits on sign-in, sign-up and refresh.

## Local development

`npm run dev` with a `.env` holding the variables above. A `localhost` `DATABASE_URL`
(e.g. Postgres in Docker) uses the standard `pg` driver instead of Neon's.

## Push notifications

Approving a news item sends one OneSignal push to the app ("Latest News" plus the
headline and photo). Each article is announced at most once (`news."notifiedAt"`,
migration 002), and a failed push never blocks the approval.

1. OneSignal dashboard -> Settings -> Keys & IDs: create a REST API key.
2. Add `ONESIGNAL_API_KEY` in Vercel (and `.env` for local runs), then redeploy.
3. To test on one phone first, set `ONESIGNAL_TEST_SUBSCRIPTION_IDS` to that phone's
   subscription ID (OneSignal -> Audience -> Subscriptions). Remove it to send to everyone.
