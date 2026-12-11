# Fortress Group back office — plan and shared spec

Status: approved plan, December 2026. Every session working on the back office reads this
file first and keeps to its module's file ownership (section 8). Change this file only in the
foundation session or in the integration session.

## 1. Goal

A password-protected back office at `/admin` from which the owner controls everything the
public site shows: projects, images, company details, every About/Concerns page, people,
news, awards, areas, site settings, plus a leads inbox for the enquiry form and a Publish
button that pushes changes live to https://emroze.dev/fortress-group.

## 2. Stack decision

| Concern | Choice | Why |
| --- | --- | --- |
| App | Same Next.js 16 app, route group `src/app/admin`, server actions, Tailwind v4 | One codebase, one deploy, shared types |
| Hosting of admin + API | Vercel project `fortress-group` (already exists) | Public site stays a static export on GitHub Pages |
| Content store | JSON files under `content/` in this repo, written through the GitHub Contents API | No database to provision or pay for, full history and rollback, static build keeps working |
| Images | `public/images/` in this repo, uploaded as commits (client-side resized) | Served by Pages like today, versioned |
| Leads | Issues in a new **private** repo `project-lambda/fortress-backoffice` | Free, searchable, owner gets GitHub e-mail on every lead, PII stays private |
| Admin users | `users.json` in the same private repo, bcrypt hashes | Not in the public repo, editable from the back office |
| Auth | Email + password, signed JWT cookie (`jose`), `src/proxy.ts` guards `/admin` | Simple, no third-party login |
| Validation | `zod` schemas shared by admin forms, server actions and the content generator | One source of truth per content type |
| Publish | Admin calls `workflow_dispatch` on `project-lambda/apps` `deploy.yml` | That workflow already builds and publishes this site |
| Preview | Vercel deployment auto-rebuilds on every push to `main` (Git connected) | Owner sees a change at the vercel.app URL about 2 minutes after Save |

Rejected: Supabase (free tier pauses after a week of inactivity, needs a new account),
Vercel Marketplace Postgres (needs accepting third-party terms), Keystatic (generic UI, needs
a GitHub App). A database can be added later behind `src/server/content.ts` without touching
the admin pages.

## 3. Data flow

```
Admin form  --server action-->  zod validate  -->  GitHub Contents API commit on main
                                                     "content: update project fortress-elysium"
                                                            |                     |
                                      Vercel redeploys (preview URL)      Publish button
                                                                                  |
                                                     apps repo deploy.yml  -->  emroze.dev/fortress-group
```

- **Save** = one commit on `main` of `project-lambda/fortress-group`, authored
  `"<admin name> via back office" <admin email>`. Commit messages start with `content:`.
- **Preview** = https://fortress-group-nine.vercel.app (rebuilt by Vercel on each push).
- **Publish** = explicit button; dispatches the apps workflow; the admin shows run status.
- `.github/workflows/pages.yml` must skip commits whose message starts with `content:` so
  that a Save does not auto-publish. Code pushes keep auto-publishing as today.
- Build time: `scripts/build-content.mjs` merges `content/**` into `src/data/site.json`
  (generated, git-ignored). Runs as `predev`, `prebuild` and `npm run content`. The public
  components keep importing from `src/lib/data.ts` unchanged.

## 4. Content store layout (`content/`)

```
content/
  company.json            name, tagline, about, mission, vision, phone, phone2, email,
                          whatsapp, address, socials{facebook,instagram,linkedin,youtube,whatsapp},
                          sisterConcerns, videoId, mapQuery
  settings.json           seo{title,description,ogImage}, defaultTheme "dark"|"light",
                          splash{enabled,eyebrow,words[]}, announcement{enabled,text,href},
                          stats[{value,suffix,label}], hero{eyebrow,title,subtitle,ctaLabel,ctaHref}
  values.json             [{t,d}]
  areas.json              [{slug,name,image}]            (count is derived from projects)
  awards.json             [{slug,title,image,description,year?}]
  concerns.json           [{slug,title,image}]           (logo strip)
  directors.json          [{slug,name,role,image,bio[],order}]
  experts.json            [{slug,name,role,image,bio[],order}]       (order replaces the old role-rank sort)
  projects/<slug>.json    Project (see src/lib/schemas/project.ts) + order, one file per project
  news/<slug>.json        {slug,title,image,date,excerpt,body[],published}   (unpublished items never reach site.json)
  concern-pages/<slug>.json  ConcernPage + order
  pages/about.json        header{eyebrow,title,accent,image,intro[]} + story{eyebrow,title,accent,paragraphs[],images[{src,alt}]}
                          + teaser{eyebrow,title,accent,badgeValue,badgeLabel,images[{src,alt}]}   (About Us landing + home teaser)
  pages/story.json        header + chapters[{title,image,body[]}]
  pages/mission.json      header + visionImage, valuesEyebrow, valuesTitle, valuesAccent   (mission/vision text is company.json)
  pages/chairman.json     header + portrait, personSlug, name, role, quote, message[], signature
  pages/advisors.json     header + advisors[{name,role,bio}]            (the page lists the directors first)
  pages/departments.json  header + departments[{icon,name,summary,responsibilities[],team:"sales"|"engineering"|null}]
  pages/csr.json          header + photo, commitmentsEyebrow, initiatives[{title,text,image}]
  pages/contact.json      {eyebrow,title,accent,image,intro,hours,officeNote}

  "header" = {eyebrow,title,accent,image,intro[]}: every editorial page renders <PageHeader eyebrow title accent image>
  with intro paragraphs below. The exact shapes are the zod schemas in src/lib/schemas/pages.ts.
```

The generator maps each file to the key the components already use (`projects` is the
array of `projects/*.json` sorted by `order` then newest `date`; `news` is the published items
newest first; `concernPages`, `directors` and `experts` sort by `order`; `pages.*` is a new
object; `settings` is `settings.json`; `areas[].count` is derived). Where a page currently hardcodes copy in TSX, the foundation session moves that
copy into these files verbatim so the public site renders identically.

## 5. Private repo `project-lambda/fortress-backoffice`

```
users.json     [{id,email,name,passwordHash,role:"owner"|"editor",createdAt}]
README.md      what this repo is
Issues         one per lead. Title "Lead: <name> — <project|general>", body = lead fields,
               labels: new, contacted, visit-booked, won, lost, spam. Notes = issue comments.
```

Created by `scripts/bootstrap-backoffice.mjs` (uses `gh`). The script writes the first
owner's generated password to `.backoffice-owner.txt` (git-ignored) and never prints it.

## 6. Environment variables

| Name | Where | Purpose |
| --- | --- | --- |
| `GITHUB_TOKEN` | Vercel (prod + preview), local `.env.local` | Fine-grained PAT: `fortress-group` Contents RW; `fortress-backoffice` Contents RW + Issues RW; `apps` Actions RW. Locally use `GITHUB_TOKEN=$(gh auth token)` |
| `CONTENT_REPO` | optional | default `project-lambda/fortress-group` |
| `CONTENT_BRANCH` | optional | default `main`; tests use a throwaway branch |
| `BACKOFFICE_REPO` | optional | default `project-lambda/fortress-backoffice` |
| `PUBLISH_REPO` / `PUBLISH_WORKFLOW` | optional | default `project-lambda/apps` / `deploy.yml` |
| `AUTH_SECRET` | Vercel + local | 32+ random bytes for the session JWT |
| `NEXT_PUBLIC_SITE_URL` | optional | `https://emroze.dev/fortress-group` |
| `NEXT_PUBLIC_PREVIEW_URL` | optional | `https://fortress-group-nine.vercel.app` |
| `RESEND_API_KEY`, `LEAD_TO_EMAIL`, `LEAD_FROM_EMAIL` | optional | e-mail copy of each lead |
| `NEXT_PUBLIC_LEAD_API` | Pages build only | already set in the apps workflow |

Secrets are never committed, never echoed in a transcript, never pasted into a web form by
an agent. The owner creates the PAT and adds it with `vercel env add`.

## 7. Code layout

```
src/app/(site)/**                 the public site (its own root layout; moved here by the foundation so /admin
                                  can have a separate root layout without navbar, splash and smooth scroll)
src/app/admin/layout.tsx          admin root layout: sidebar, top bar, toasts (foundation)
src/app/admin/login/page.tsx      (foundation)
src/app/admin/ui-kit/page.tsx     every UI kit component live; ImagePicker upload harness (foundation)
src/app/admin/page.tsx            dashboard (S5)
src/app/admin/projects/**         (S2)
src/app/admin/media/**            (S2)
src/app/admin/company/**          (S3)
src/app/admin/pages/**            (S3)   story, mission, chairman, advisors, departments, csr, about, contact, concerns
src/app/admin/settings/page.tsx   (S3)   seo, theme, splash, announcement, stats, hero
src/app/admin/settings/users/**   (S5)
src/app/admin/people/**           (S4)
src/app/admin/news/**             (S4)
src/app/admin/awards/**           (S4)
src/app/admin/areas/**            (S4)
src/app/admin/leads/**            (S5)
src/app/admin/publish/**          (S5)
src/app/admin/activity/**         (S5)
src/app/api/lead/route.ts         (S5)
src/proxy.ts                      auth guard (foundation)
src/server/github.ts              REST client: getFile, putFile, deleteFile, getTree, createIssue,
                                  listIssues, updateIssue, addComment, listComments,
                                  dispatchWorkflow, listRuns, listCommits  (foundation)
src/server/content.ts             readDoc/readCollection/writeDoc/deleteDoc/moveDoc with sha
                                  handling, retries on 409, `content:` commit messages (foundation)
src/server/auth.ts                users, login, session cookie, requireUser(), hashPassword (foundation)
src/server/session.ts             jose sign/verify shared by proxy.ts and auth.ts (foundation)
src/server/actions/auth.ts        login / signOut (foundation); actions/media.ts listImages / uploadImage / getImageUsages (foundation)
src/server/media.ts               listImages (tree), uploadImage(base64), deleteImage, usages (foundation; S2 extends)
src/server/actions/*.ts           server actions per module, each file owned by one session
src/lib/schemas/{project,company,settings,people,news,pages,concern,award,area,lead,user}.ts + index.ts
                                  zod schemas and TS types; a session edits only its own files
src/components/admin/ui/*         Button, Input, Textarea, Select, Switch, Field, Card, Table,
                                  Tabs, Dialog, Confirm, Toast, EmptyState, SlugInput, ParagraphsEditor,
                                  ListEditor (sortable), ImagePicker, StatusBadge, PageHeader (foundation)
src/components/admin/*            module components (owned per session); AdminChrome, AdminConfig (useAdminConfig,
                                  useImageUrl), UserMenu, LoginForm, Stub, nav.ts, UiKitDemo are foundation
scripts/build-content.mjs         generator (foundation)
scripts/bootstrap-backoffice.mjs  private repo + first owner (foundation)
scripts/migrate-site-json.mjs     one-off split of src/data/site.json (foundation, deleted after)
```

Static export: the apps workflow deletes `src/app/admin src/app/api src/server src/components/admin
src/proxy.ts` before `npm run build` (admin components import server actions, so they go too). Nothing under `src/app/(site)` or `src/components` outside `admin/` may
import from `src/server`. Relative imports inside `src/lib/schemas` carry the `.ts` extension
(`allowImportingTsExtensions`) so `scripts/build-content.mjs` can load the schemas directly in Node.

## 8. Sessions and ownership

**Foundation (sequential, first)**: everything marked foundation above, the content
migration, CI changes, `.env.example`, README section "Back office". Done when: `npm run
lint`, `npm run build` and `GH_PAGES=1 npm run build` (with the deletions) all pass; the
public site renders identically to before (spot-check home, a project, about/story,
concerns page); `/admin/login` works locally against the private repo; a stub page exists for
every sidebar entry; `ImagePicker` can list and upload an image to a test branch.

**S2 Projects & Media** — `/admin/projects` (table: search, status filter, featured toggle,
drag order; editor: every Project field, map pin picker, gallery manager with reorder and
upload, description paragraphs, specs text, create / duplicate / delete with "used by"
checks) and `/admin/media` (grid with usage counts, upload with client-side resize to max
2000px and quality 0.85, rename, delete blocked when in use).

**S3 Company, Pages & Settings** — `/admin/company`, `/admin/pages/*` for every file in
`content/pages` plus `concern-pages` and the `concerns` logo strip, `/admin/settings`. Public
side: `Splash`, theme default, announcement bar and hero copy read from `settings.json`
(touches `src/app/(site)/layout.tsx`, `src/components/Splash.tsx`, `Hero.tsx` only; `stats` already
comes from `settings.stats` through `src/lib/data.ts`).

**S4 People, News, Awards, Areas** — `/admin/people` (directors and experts, order, bio,
photo), `/admin/news` (CRUD, body paragraphs, published flag) plus a public `/news/[slug]`
page and excerpt on `/news`, `/admin/awards`, `/admin/areas` (count derived). Public files
touched: `src/app/(site)/news/**`, `src/app/(site)/team/**`, `src/components/Awards.tsx`, `Experts.tsx`,
`AreasGrid.tsx` only.

**S5 Leads, Publish, Dashboard, Users** — `/api/lead` creates an issue (honeypot, size
limits, per-IP throttle, optional Resend copy, WhatsApp link kept), `/admin/leads` (list with
status filter and search, detail with notes, status change, call / WhatsApp / mail buttons, CSV
export), `/admin/publish` (unpublished commits since last successful run, Publish button,
live run status, history), `/admin` dashboard (counts, new leads, last publish, recent
activity), `/admin/activity` (commit log), `/admin/settings/users` (add, remove, reset
password, change own password).

Each feature session: branch `backoffice/<module>`, its own worktree, touches only its files
plus appended lines in `src/lib/schemas/index.ts`, `src/components/admin/nav.ts` labels only
if a label is wrong, no changes to foundation files (ask the parent session instead). Each
replaces the stub `page.tsx` of its routes. Local run: README section "Back office". Done
when `npm run lint` and `npm run build` pass and every screen was exercised in the browser
against a throwaway `CONTENT_BRANCH`.

**Integration (parent session)**: merge the four branches, run both builds, bootstrap the
private repo, deploy to Vercel, exercise every module end to end against `main`, publish, and
verify the change on emroze.dev/fortress-group.

## 9. Conventions

- Server actions live in `src/server/actions/<module>.ts`, start with `await requireUser()`,
  validate with zod, return `{ ok: true, ... } | { ok: false, error }`; never throw to the client.
- Forms: uncontrolled where possible, `useActionState`, dirty-state guard on navigation,
  optimistic toasts, disabled Save while pending.
- Slugs: kebab-case, unique per collection, renaming moves the file and rewrites references.
- Paragraph fields (`string[]`) edit as one textarea split on blank lines.
- Images: pick from library or upload; store as `/images/<file>`; the public site keeps using
  `next/image` with the custom loader.
- Admin look: light, dense, brand gold `#157a61` accents, system font, 13-14px body, no
  motion library in admin. Mobile usable (sidebar collapses).
- Every destructive action confirms and names what it affects.
- Errors from GitHub (409 sha conflict, 403 rate limit, 404) surface as readable messages.

## 10. Owner's manual steps (cannot be automated)

1. Create a fine-grained GitHub PAT (section 6) and add it: `vercel env add GITHUB_TOKEN production`
   and the same for `preview`.
2. `vercel login` on this machine (the CLI is logged out) so the integration session can deploy.
3. Optional: `vercel git connect` approval in the browser if the Vercel GitHub App is not yet
   installed, so pushes to `main` rebuild the preview.
4. Optional: Resend key for e-mail copies of leads.
