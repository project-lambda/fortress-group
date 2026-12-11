# Fortress Group — website redesign

A modern, animated redesign of [fortressgroup.com.bd](https://fortressgroup.com.bd/), built with Next.js 16, Tailwind CSS v4, Motion and Lenis smooth scrolling.

All content (35 projects, leadership bios, sales team, awards, sister concerns, page copy, contact details) lives as JSON under `content/`; images are in `public/images`. `scripts/build-content.mjs` merges `content/**` into the generated, git-ignored `src/data/site.json` before `dev` and `build` (or on demand with `npm run content`), validating it against the zod schemas in `src/lib/schemas`.

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Structure

- `src/app/(site)` — public routes: home, `/projects` (filterable), `/projects/[slug]`, `/about/*`, `/concerns/*`, `/team`, `/team/[slug]`, `/news`, `/contact`
- `src/app/admin` — the back office (see below); `src/app/api/lead` — the form API
- `src/components` — hero, horizontal scroll showcase, reveal animations, navbar with fullscreen menu, etc.; `src/components/admin` — back-office UI
- `src/lib/data.ts` — typed accessors over the generated `site.json`; `src/lib/schemas` — zod schemas and types per content type
- `src/server` — server-only code: GitHub client, content store, media, auth; `src/proxy.ts` — the `/admin` auth guard
- `content/` — the content store (one JSON per project, news item and concern page; flat files for the rest; `pages/*.json` for editorial copy)

## Lead forms (contact page + project booking)

Both forms POST to `/api/lead`, which validates the payload (honeypot + per-IP rate limit) and emails the lead via [Resend](https://resend.com). Copy `.env.example` to `.env.local` and set:

- `RESEND_API_KEY` — your Resend key
- `LEAD_TO_EMAIL` — where enquiries go (comma-separated for several inboxes)
- `LEAD_FROM_EMAIL` — optional verified sender on your domain

Without a key, leads are logged to the server console and the user still sees a success state. Every form also offers a one-click **Chat on WhatsApp** link with the enquiry pre-filled.

## Deployment

- **Live site:** https://emroze.dev/fortress-group (static export served by GitHub Pages from the `project-lambda/apps` repo, which checks this repo out and builds it with `GH_PAGES=1`).
- **Form API:** https://fortress-group-nine.vercel.app (Vercel, `vercel deploy --prod`). The static site posts leads here; `/api/lead` allows the `https://emroze.dev` origin. Set `RESEND_API_KEY`, `LEAD_TO_EMAIL`, `LEAD_FROM_EMAIL` in the Vercel project to deliver emails.
- **Publishing a change:** push to `main`, then run the apps repo's "Deploy to GitHub Pages" workflow (`gh workflow run deploy.yml --repo project-lambda/apps`). With a fine-grained PAT stored as the `APPS_DISPATCH_TOKEN` secret in this repo, that happens automatically on push.

## Back office

`/admin` is a password-protected back office from which the owner edits everything the public site shows. The design and
module split are in [docs/back-office-plan.md](docs/back-office-plan.md). It runs only on Vercel (and locally): the
static export for GitHub Pages deletes `src/app/admin src/app/api src/server src/components/admin src/proxy.ts` before building, so nothing
under `src/app/(site)` or `src/components` outside `admin/` may import from `src/server`.

**How it stores things.** Content is the JSON under `content/`; every Save is one commit on `main` through the GitHub
Contents API, authored `"<name> via back office" <email>` with a message starting `content:`. Images are committed to
`public/images`. Leads are issues, and admin users are `users.json`, in the private repo `project-lambda/fortress-backoffice`.
Sessions are a `jose` HS256 cookie (`fg_admin`, 7 days) that `src/proxy.ts` verifies for every `/admin` route.

**Publish flow.** A content commit does not deploy the public site: `.github/workflows/pages.yml` skips commits whose
message starts with `content:`. Vercel still rebuilds the preview (https://fortress-group-nine.vercel.app) on every push, so
a change can be checked there about two minutes after Save. The **Publish** button (`/admin/publish`) dispatches the
`deploy.yml` workflow of `project-lambda/apps`, which checks this repo out, runs the static build and publishes
https://emroze.dev/fortress-group. Code pushes to `main` keep auto-publishing as before.

**Environment variables** (`.env.example` has them all): `GITHUB_TOKEN` (fine-grained PAT: `fortress-group` Contents RW,
`fortress-backoffice` Contents RW + Issues RW, `apps` Actions RW), `AUTH_SECRET` (32+ random chars), and the optional
`CONTENT_REPO`, `CONTENT_BRANCH`, `BACKOFFICE_REPO`, `PUBLISH_REPO`, `PUBLISH_WORKFLOW`, `NEXT_PUBLIC_SITE_URL`,
`NEXT_PUBLIC_PREVIEW_URL`. On Vercel add them with `vercel env add <NAME> production` (and `preview`).

**Bootstrap** (once, done in December 2026): `npm run bootstrap:backoffice` creates the private repo with the lead labels, a
README and `users.json` holding the first owner. The generated password is written only to the git-ignored
`.backoffice-owner.txt`; change it after the first login and delete the file.

**Run it locally**

```bash
cp .env.example .env.local           # then set AUTH_SECRET (openssl rand -base64 48)
echo "GITHUB_TOKEN=$(gh auth token)" >> .env.local
git push origin main:backoffice-test  # a throwaway branch to save into
echo "CONTENT_BRANCH=backoffice-test" >> .env.local
npm run dev                           # http://localhost:3000/admin/login
```

Sign in with the owner credentials. While `CONTENT_BRANCH` is not `main` the top bar shows the branch name, every Save
lands on that branch and the image thumbnails come from it; delete the branch when done. `/admin/ui-kit` shows every
component of `src/components/admin/ui` live and is the place to try an image upload.

Node 22.18+ or 24+ lets `scripts/build-content.mjs` validate the content with the TypeScript schemas; on older Node it
prints a warning and skips validation (the Vercel build and `next build` still type-check everything).
