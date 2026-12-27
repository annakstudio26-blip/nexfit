# NEXFIT

**CONNECT. TRAIN. TRANSFORM.**

A fitness platform: guided programs with animated demonstrations, live workout tracking, nutrition, private progress tracking, community, an AI coach and an admin area.

Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, Recharts, Lucide, Supabase (Auth, Postgres, Storage), Claude API.

## Run it on your computer

You need Node 22 or newer and Docker.

```bash
npm install
npm run db:start          # local Supabase; applies the migrations and the library
cp .env.example .env.local
```

Fill in `.env.local` with the values `npx supabase status` prints: the API URL and the publishable key. Add the secret key as `SUPABASE_SECRET_KEY` only if you want demo data.

```bash
npm run seed:demo         # optional: six demo members with 12 weeks of history; prints the logins
npm run dev
```

Local e-mails (confirmation, password reset) arrive in Mailpit at http://127.0.0.1:54324.

Without Supabase keys the app shows a setup page. It never pretends to log anyone in or to save data.

## Go live

1. **Database.** Create a project at supabase.com, then:

   ```bash
   npx supabase link --project-ref YOUR_PROJECT_REF
   npx supabase db push --include-seed
   ```

   Or, without the command line: paste `nexfit-database.sql` into the SQL Editor of a new, empty project and run it once.

   This creates the tables, access rules, storage buckets, 57 exercises, 10 programs, foods and first challenges. Do not run `seed:demo` against production.
2. **Auth.** In Supabase, Authentication > URL Configuration: set the Site URL to your domain and add `https://YOUR_DOMAIN/auth/callback` to the redirect URLs. Keep e-mail confirmation on.
3. **E-mail.** Supabase's built-in sender is for testing only. Add your own SMTP server under Authentication > Emails before launch.
   Paste the designed e-mails from `supabase/templates` under Authentication > Emails > Templates. They use the Site URL, so set that first; their links also work on another device.
4. **Google login (optional).** Create an OAuth client in Google Cloud with the callback URL Supabase shows, enable the Google provider in Supabase, then set `NEXT_PUBLIC_GOOGLE_AUTH=true`. The button stays hidden until then.
5. **AI coach (optional).** Set `ANTHROPIC_API_KEY` from platform.claude.com and `COACH_MODEL` to a current Claude model ID ([model list](https://platform.claude.com/docs/en/about-claude/models/overview)). `COACH_DAILY_LIMIT` caps messages per member per day (default 40). Some models need 30-day data retention on the Anthropic account. Requests that the model's safety system declines are retried by Anthropic on a fallback model.
6. **Hosting.** Any Node host works. On Vercel: import the repository and add the variables from `.env.example` except `SUPABASE_SECRET_KEY`. `NEXT_PUBLIC_SITE_URL` is only needed with your own domain or another host. `NEXT_PUBLIC_*` values are built in, so rebuild after changing them.
7. **First administrator.** Register in the app, then run this in the Supabase SQL editor:

   ```sql
   update public.users set role = 'admin' where email = 'you@example.com';
   ```

   Later administrators can be appointed in Admin > Members.

Before launch, have the privacy page (`src/app/privacy`) reviewed for your country and add your company details. Members enter health-related data.

## Media

The exercise demonstrations are original: `scripts/media` draws an animated figure for each movement and marks the working muscles, then renders MP4, WebM and still images.

- Replace any demonstration, thumbnail or photo in **Admin > Exercises** and **Admin > Images and categories**. MP4 and WebM are preferred; GIF works.
- To render the built-in set again (needs `ffmpeg`): `npm run media && npm run seed:build`.
- `public/media/site` holds screenshots of the app and four photographs from Unsplash, free for commercial use under the [Unsplash License](https://unsplash.com/license). They were resized and partly desaturated.

  | File | Source image |
  | --- | --- |
  | `coach-photo.webp` | images.unsplash.com/photo-1583454110551-21f2fa2afe61 |
  | `community-photo.webp` | images.unsplash.com/photo-1552674605-db6ffd4facb5 |
  | `banner-photo.webp` | images.unsplash.com/photo-1517836357463-d25dfeac3438 |
  | `gym-photo.webp` | images.unsplash.com/photo-1571902943202-507ec2618e8f |

## How data is protected

- Row Level Security is on for every table. Body data, food, photos, workouts and coach messages can be read by their owner only, administrators included.
- Progress photos and post media are in private buckets and shown through links that expire.
- Members choose who sees their profile, workout totals and each post.
- Workout results and leaderboard scores are calculated in the database, not sent by the browser.
- Photos are resized in the browser before upload, which also removes location data.

## Checks

```bash
npm run typecheck && npm run lint && npm run build
npm test                  # calculations, plus access rules (needs db:start)
```

## Structure

| Path | Contents |
| --- | --- |
| `src/app` | Pages. `(auth)` sign-in, `(app)` member and admin pages, `workout/[id]` live mode, `api/coach` |
| `src/actions` | Server actions; every write is validated here |
| `src/components`, `src/lib` | Interface parts; calculations, queries and types |
| `content` | Exercises, programs and foods as TypeScript; `npm run seed:build` turns them into SQL |
| `nexfit-database.sql` | Migrations and seed in one file, for the SQL Editor |
| `supabase` | Migrations, seed and local configuration |
