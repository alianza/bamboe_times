# Bamboe Times

Time & earnings registration for (dog grooming) salon work. Register your worked hours and treatments on a calendar,
bundle a period into a report, send it to your employer via WhatsApp or PDF, and keep track of what's been sent and paid.

Visitors can explore a sample week with planned shifts and move its report from draft to sent to paid without creating
an account. The home page also shows clickable desktop thumbnails of the calendar, draft report, and report overview.
These screenshots use seeded demo data, match the active light or dark theme, and enlarge in a dialog without leaving the page.
Signed-in users opening the home page go straight to their own calendar. Marking a report as paid celebrates with confetti
in both the sample and the app, unless reduced motion is enabled.

- **Hours**: hours × hourly rate. Durations are shown in hours and minutes in the calendar and reports. Enter a
  duration like `6 hours and 30 minutes` or `6:30`, or log a shift with start and end times.
- **Treatments**: amount the customer paid × your cut (%)
- **Draft entries**: future hours and treatments are saved as drafts and excluded from totals and reports. For a shift,
  you can leave the end time blank until you know it. On the scheduled day or later, fill in the actual times or
  duration and select **Mark as worked** to log it.
- **Reports**: `Draft` → `Sent` → `Paid` (and back). Entries in a sent or paid report are locked.
- **Employers**: add multiple employers in settings, assign entries to them, and filter the calendar by one employer or all.
  The selected employer is kept in the calendar URL; the last-used employer for new entries is remembered on this device.
- **Calendar legend**: hover over a status or select it to see what it means.
- **Report period**: weekly, every 2 weeks or monthly (settings). Used for the calendar summary and the suggested
  period of a new report: the oldest finished period with unreported entries. Two-week periods follow a fixed
  calendar schedule rather than shifting as reports are created.

## Tech stack

- [Next.js 16](https://nextjs.org) (App Router, Server Components, Server Actions, Cache Components)
- [React 19](https://react.dev), TypeScript
- [Tailwind CSS v4](https://tailwindcss.com) & [shadcn/ui](https://ui.shadcn.com) (Base UI)
- [MongoDB](https://www.mongodb.com) & [Mongoose 9](https://mongoosejs.com)
- [Auth.js v5](https://authjs.dev) (email & password or Google sign-in)
- [Resend](https://resend.com) for password reset emails
- [@react-pdf/renderer](https://react-pdf.org) for PDF reports
- [next-intl](https://next-intl.dev) for English & Dutch
- Installable as an app on your phone (web app manifest)

## Getting started

1. Install the dependencies

   ```bash
   npm install
   ```

2. Copy `.env.local.example` to `.env.local` and fill in the values:

   | Variable                                | Where to get it                                                                                                                                                                                                               |
   | --------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
   | `MONGODB_URI`                           | A MongoDB replica set or sharded cluster, such as free [MongoDB Atlas](https://cloud.mongodb.com). Report writes use transactions and do not support standalone MongoDB.                                                      |
   | `AUTH_SECRET`                           | Run `npx auth secret`                                                                                                                                                                                                         |
   | `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET` | [Google Cloud Console](https://console.cloud.google.com/apis/credentials) → OAuth client ID (web). Redirect URI: `http://localhost:3000/api/auth/callback/google` (+ production)                                              |
   | `RESEND_API_KEY` / `EMAIL_FROM`         | [Resend](https://resend.com/api-keys), for password reset emails. Without a verified domain, Resend only delivers to your own Resend account email. In development, emails (with their links) are also logged to the terminal |
   | `AUTH_URL`                              | Production URL of the app, used for links in emails. Not needed on Vercel                                                                                                                                                     |

3. Run the development server and open [http://localhost:3000](http://localhost:3000)

   ```bash
   npm run dev
   ```

### Local development without accounts

No MongoDB, Google or Resend account is needed to try the app locally:

1. In `.env.local` set `MONGODB_URI=mongodb://127.0.0.1:27017/bamboe_times?replicaSet=bamboe-local`, an `AUTH_SECRET` and `AUTH_DEV_LOGIN=true`
2. Start the single-member replica set (keep it running, data is stored in `.localdb/`): `npm run db`
3. Optionally fill it with demo data: `npm run db:seed` (for `demo@bamboe.local`, or `npm run db:seed -- you@example.com`)
4. In a second terminal: `npm run dev`, then use **Dev login** on the login page

The dev login is only available with `next dev` and `AUTH_DEV_LOGIN=true`, never in production builds.
If upgrading an existing local setup, stop the old MongoDB process before restarting `npm run db`; the new runner
uses the same `.localdb/` directory.

## Scripts

| Script              | Description                                                   |
| ------------------- | ------------------------------------------------------------- |
| `npm run dev`       | Start the development server                                  |
| `npm run db`        | Start a local MongoDB replica set on port 27017 (`.localdb/`) |
| `npm run db:seed`   | Replace the demo data of the (dev login) demo user            |
| `npm run build`     | Create a production build                                     |
| `npm start`         | Start the production server                                   |
| `npm test`          | Run the unit tests (Jest)                                     |
| `npm run lint`      | Lint with ESLint                                              |
| `npm run typecheck` | Type check with TypeScript                                    |
| `npm run format`    | Format with Prettier                                          |

## Deployment

Deploy to [Vercel](https://vercel.com) and add the environment variables above. Add the production Google redirect URI
(`https://<your-domain>/api/auth/callback/google`) to your OAuth client. With MongoDB Atlas, allow access from anywhere
(`0.0.0.0/0`) since Vercel has no fixed IPs.

To install it on a phone, open the site and choose **Add to Home Screen** (iOS Safari) or **Install app** (Android Chrome).
On mobile, the saved **Main theme color** also updates the browser or installed app chrome where supported, including the
area behind Android's gesture handle on browsers that support edge-to-edge rendering. Otherwise the system sets the
gesture bar color.
Toast notifications appear at the top on narrow screens to keep the bottom navigation clear.

## Languages

The app is available in English (`/calendar`) and Dutch (`/nl/calendar`). Users choose their language in **Settings** (or
the globe picker on the home & auth pages);
the choice is remembered in the `NEXT_LOCALE` cookie, so unprefixed URLs redirect to it. The locale is a root route
segment (`app/[locale]`), read with `next/root-params`, so pages remain statically prerendered.

- Texts live in `messages/en.json` and `messages/nl.json` (keys are type checked against the English file). Use
  `useTranslations` / `getTranslations` in components and `getActionTranslations` (`lib/serverUtils.ts`) in Server Actions.
- Format money, hours and dates with `useFormatters()` / `getFormatters()` (`lib/formatters.ts`), never directly.
- Import `Link`, `redirect`, `useRouter` and `usePathname` from `@/i18n/navigation` so the locale is kept.
- Model validation and action errors are message keys of the `Errors` namespace, translated by `getErrorMessage`.

## Project structure

```
app/[locale]/        Routes. / is the public home page; (app)/ contains signed-in pages, including /calendar
i18n/, messages/     Locale routing & navigation helpers; English & Dutch texts
appComponents/       App specific components (calendar, statements, forms, layout, common)
components/ui/       shadcn/ui components
lib/actions/         Server Actions (all mutations)
lib/data/            Server-only data access for Server Components
lib/commonUtils.ts   Pure helpers shared by client & server (money, dates, totals, WhatsApp text)
lib/formatters.ts    Locale-aware formatting of money, hours and dates
models/              Mongoose models & constants
auth.ts, proxy.ts    Auth.js setup; proxy.ts redirects signed-out users to /login and handles the locale
```

All amounts are stored as integer cents. Each user only ever sees their own data: every query is filtered on the
`userId` of the session.

## Notes

- `package.json` overrides `mongodb` so `@auth/mongodb-adapter` (which declares a peer dependency on `mongodb@6`) shares
  the same `mongodb@7` driver as Mongoose. Keep `mongodb` pinned to the version Mongoose uses when upgrading.
- Phone numbers starting with `0` are assumed to be Dutch (`06…` → `+316…`) for WhatsApp links.
