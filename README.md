# mlock-web

The MLock customer web app. Next.js 15 (App Router), React, TypeScript, Tailwind CSS with shadcn/ui. It does what the mobile app does, in a browser.

**Which branch:** work from `feature/web-snapshot-2026-11-12`. As of 30 Nov 2026 the default branch `main` is months behind and should not be used.

Part of a five-repo system. **Full setup guide: see the `mlock-backend` README.** Start the backend first.

## Run it

Needs Node 24.
```bash
npm ci
cp .env.example .env.local     # then fill it in (see below)
npm run dev                    # http://localhost:3001
```

The backend must allow this origin: its `CORS_ALLOWED_ORIGINS` must include `http://localhost:3001`.

## Settings (`.env.local`, git-ignored)

All are `NEXT_PUBLIC_*`, which means they are **built into the app at build time** and visible to anyone. Never put a secret here.

| Name | What it is |
|---|---|
| `NEXT_PUBLIC_API_URL` | The backend address only, no path. Locally `http://localhost:3100`. The app adds `/api/v1` itself. There is deliberately **no default**; the app stops with a clear message if it is missing |
| `NEXT_PUBLIC_FIREBASE_*` (six) | The Firebase web app config (API key, auth domain, project id, storage bucket, messaging sender id, app id). Where to find them: "Third-party accounts" in the `mlock-backend` README |
| `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` | Google Maps key (restrict it to your domains). How to create one: "Third-party accounts" in the `mlock-backend` README |
| `NEXT_PUBLIC_RAZORPAY_KEY_ID` | Razorpay **key id** (test key outside production) |

## Scripts

`npm run dev`, `npm run build`, `npm start`, `npm run lint`, `npm test` (vitest). The `e2e/` folder holds Playwright tests (`playwright.config.ts`); there is no npm script for them yet.

## Folder map

`app/` pages and routes, `components/`, `lib/` (API client, Firebase, env checks, realtime), `public/`, `tests/` and `e2e/`.

## Git rules

No direct commits to `staging` or `main`; open a pull request. Never commit `.env*` files.

## Known gaps

- No security headers are configured (`next.config.ts` is empty). Add the usual set (CSP, frame, referrer and content-type headers) before launch.
- The login session token is kept in the browser's `localStorage` (`lib/auth/session-storage.ts`). A cookie-based session would be safer.
- The support page calls `/api/v1/ai/chat`, which does not exist in `mlock-backend`.
- `public/` still contains unused default Next.js images.
- The repo has no CI. Run `npm run lint`, `npm test` and `npm run build` before opening a PR.
