# Doubt Session Platform

A The Delta Firm web app for coaching institutes. Students start or join 30-minute doubt sessions on one topic with one faculty member, in slots built from each week's timetable. Faculty approve (when the institute turns approval on), run the session and mark attendance. Admins get a ready-made WhatsApp message per batch each day.

Built with Next.js 16 and Supabase (Postgres, phone login, row-level security).

## What works today

| Area | Status |
| --- | --- |
| Phone OTP login, linked to the member record the institute added | Done |
| Institutes, branches, five roles, data kept separate per institute | Done (database) |
| Slots from doubt hours minus lectures, blocks and the travel buffer between branches | Done |
| Students: browse open sessions by subject and branch, start a session, join, leave | Done |
| Faculty: approve or reject, cancel, mark attendance | Done |
| Approval switch, caps, cutoffs, one session per slot, open-session limit | Done (enforced in the database) |
| Today's digest with one-tap WhatsApp send per batch | Done |
| Timetable Excel upload, syllabus import, people import | Next |
| Faculty screens for topics, doubt hours and blocks | Next (seed data covers the demo) |
| Settings screen and reports | Next |

## Run it locally

You need Node.js 20+ and Docker Desktop (for the local Supabase stack).

```bash
npm install
npm run db:start          # starts Postgres, Auth and the API in Docker, runs the migration and seed
cp .env.example .env.local
```

`npm run db:start` prints an API URL and a publishable (or anon) key. Put them in `.env.local`, then:

```bash
npm run dev
```

Open http://localhost:3000 and sign in with any demo number below. The code is always `123456`; no SMS is sent.

| Who | Phone |
| --- | --- |
| Owner | 99000 00000 |
| Branch admin (Manjalpur) | 99000 00009 |
| Rohan Shah, Physics (both branches) | 99000 00101 |
| Neha Patel, Chemistry (Alkapuri) | 99000 00102 |
| Arjun Mehta, Maths (Manjalpur) | 99000 00103 |
| Students | 99000 00001 to 99000 00006 |

To try approval, run this in Supabase Studio (http://localhost:54323, SQL editor):

```sql
update institutes set settings = settings || '{"approval_required": true}';
```

`npm run db:reset` wipes the database and reloads the seed. The seed's timetable is always this week and next, so there are always upcoming slots.

## Tests

```bash
npm test
```

Runs the real migration and seed in an in-memory Postgres (PGlite) and checks the booking rules: slot building with the travel buffer, caps, the approval flow, ownership hand-over, the open-session limit, double booking, and that one institute can't see another's data.

## Design and device checks

**Design preview.** Start the app with `DESIGN_PREVIEW=1 npm run dev` and open `/design-preview` to see every card state, the filters and the controls with sample data, no database needed. Without that setting the page doesn't exist, so it never appears on the live site.

**Device tests.** Playwright runs the screens on the Safari engine (WebKit, as on every iPhone and iPad), Chrome (Android) and Firefox at real device sizes, and checks there's no sideways scrolling, every tap target is at least 44 px, no text is under 12.5 px, fields don't trigger iPhone zoom, and the tab bar or sidebar fits the screen.

```bash
npx playwright install                       # once
DESIGN_PREVIEW=1 npm run build && DESIGN_PREVIEW=1 npm start &
npm run test:devices -- --update-snapshots   # first run saves reference screenshots
npm run test:devices                         # later runs compare against them
```

Add `E2E_LOGIN=1 BASE_URL=https://your-site` to also check the signed-in pages with the demo student (needs the demo test numbers in Supabase).

**Look.** Light theme only. Titles use Source Serif 4 and text uses IBM Plex Sans, both self-hosted in `src/app/fonts` (SIL Open Font License). Colours, type sizes and corner radii are tokens in `src/app/globals.css`. Rounded shapes use smooth (G2) corners: `corner-shape: squircle` where the browser supports it, and `src/components/squircle-fallback.tsx` on Safari and Firefox.

## How it's put together

```
supabase/
  migrations/…_init.sql   tables, settings, slot builder, booking functions, views, row-level security
  seed.sql                demo institute
  config.jsonc            local Supabase config (phone login + test numbers)
src/
  proxy.ts                refreshes the login cookie, sends signed-out visitors to /login
  app/actions.ts          server actions; each calls one database function
  app/sessions/…          student screens
  app/faculty/            faculty screen
  app/admin/              today's digest
  lib/                    Supabase clients, current user, formatting, types
tests/db.test.ts          database rule tests
```

Every booking rule lives in Postgres functions (`create_session`, `join_session`, `leave_session`, `decide_session`, `cancel_session`, `mark_attendance`). The app never writes sessions directly, so the rules hold no matter which screen, script or future mobile app calls them.

Settings resolve branch override, then institute setting, then default (see `public.setting`). Defaults: approval off, 2-hour approval cutoff, cap 10, 7-day booking window, 15-minute join cutoff, 60-minute cancellation cutoff, 2 open sessions per student, 30-minute travel buffer.

### Scheduled job

Pending sessions past their approval cutoff expire, and finished sessions complete. The app does this lazily when people book, but in production also schedule it every 5 minutes (Supabase: Database → Cron, or SQL):

```sql
create extension if not exists pg_cron;
select cron.schedule('session-maintenance', '*/5 * * * *', 'select public.run_maintenance()');
```

## Going live

1. Create a Supabase project in the Mumbai region and run `npx supabase link` then `npx supabase db push`.
2. Turn on phone login with a real SMS provider. In India, commercial SMS needs DLT registration of the sender and template, which takes time, so start early.
3. Deploy the Next.js app (for example on Vercel) with the two environment variables.
4. Add the scheduled job above.

## Known limits

- One phone number belongs to one institute.
- Times are shown in India time (`src/lib/format.ts`); the database already stores each institute's time zone.
- Faculty topics, doubt hours and blocks come from the seed until their screens are built.
