# Tuition Media

**A tuition marketplace for Bangladesh — connecting guardians with tutors, end to end.**

Guardians post a tuition job, tutors apply, admins verify and hire, and the platform tracks the commission through to payment. Built as a full production-shaped application: three role-based portals, deterministic match scoring, bilingual UI (English / বাংলা), real-time-ish messaging, and web push notifications.

<p>
  <img alt="Laravel 13" src="https://img.shields.io/badge/Laravel-13-FF2D20?logo=laravel&logoColor=white">
  <img alt="PHP 8.3+" src="https://img.shields.io/badge/PHP-8.3%2B-777BB4?logo=php&logoColor=white">
  <img alt="React 19" src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5.7-3178C6?logo=typescript&logoColor=white">
  <img alt="Inertia.js" src="https://img.shields.io/badge/Inertia.js-3-9553E9">
  <img alt="Tailwind CSS v4" src="https://img.shields.io/badge/Tailwind-v4-06B6D4?logo=tailwindcss&logoColor=white">
  <img alt="License MIT" src="https://img.shields.io/badge/license-MIT-green">
</p>

---

## Table of contents

- [What it does](#what-it-does)
- [Feature tour](#feature-tour)
- [How matching works](#how-matching-works)
- [Tech stack](#tech-stack)
- [Getting started](#getting-started)
- [Everyday commands](#everyday-commands)
- [Architecture](#architecture)
- [Domain model](#domain-model)
- [Testing](#testing)
- [Project layout](#project-layout)
- [License](#license)

---

## What it does

Private home tutoring in Bangladesh runs almost entirely on phone calls, Facebook groups, and word of mouth. Tuition Media turns that into a structured marketplace with a managed middle layer:

```
Guardian posts a tuition (TID00000001)
        │
        ├─► Tutors browse /tuition-jobs, filter, save, and apply
        │
        ├─► Guardian shortlists applicants
        │
        ├─► Admin reviews ranked "best match" applicants, contacts, and hires
        │
        └─► Commission is recorded, tracked (unpaid → partial → paid), and settled
```

There is also a **direct request** path: a guardian browsing `/find-tutors` can request a specific tutor. Admins triage those requests and, on assignment, the system atomically creates the tuition post, its student rows, and an auto-accepted application in a single transaction.

Three roles, three experiences, one codebase:

| Role | What they get |
|---|---|
| **Guardian** | Post and manage tuition jobs, review applicants, shortlist, request specific tutors, message support |
| **Tutor** | Rich profile (university, subjects, teachable classes/groups/mediums, preferred areas), personalized job feed, saved jobs, application tracking |
| **Admin** | Full operator console — posts, applications with match scores, hiring, commissions, tutor/guardian management, request triage, shared support inbox |

---

## Feature tour

### Phone-first authentication
Login is by **Bangladesh phone number**, not email — the way the market actually works. `App\Support\BangladeshPhoneNumber` normalizes every common variant (`01XXXXXXXXX`, `8801XXXXXXXXX`, `+8801XXXXXXXXX`) to a canonical `+88…` form, and Fortify's `authenticateUsing` callback resolves the user from any of them. Registration, password reset, email verification, and TOTP two-factor auth (with recovery codes) all run through Laravel Fortify.

Password rules are role-aware: guardians and tutors need only 4 characters — a deliberate concession to the audience — while admin accounts are held to Laravel's full default policy.

### Bilingual by default
Every public-facing string ships in English and Bangla (`lang/en/en.php`, `lang/bn/bn.php`, ~257 keys each). Locale is switched with `POST /lang`, persisted in the session, and also accepts a `?lang=` query parameter on the landing page.

### Real Bangladesh geography
Divisions → districts → subdistricts (upazila / thana) are seeded from bundled datasets in `database/data/`, with a supplementary thana file for metropolitan areas. Location filters and the autocomplete endpoint (`GET /api/locations`) work against real administrative units, and match scoring understands the district ↔ subdistrict hierarchy — an exact-area match scores higher than a same-district one.

### Personalized job & tutor feeds
`/tuition-jobs` gives a signed-in tutor three tabs — **Best matches**, **Recent**, and **Saved** — where "best" is a SQL-side scoring expression built from their own profile, so ranking happens in the database rather than in PHP over a full table scan. Gender preferences on a post are respected as a hard filter. `/find-tutors` does the mirror image for guardians, ranking tutors against the aggregated context of the guardian's own posts.

### Explainable admin match scoring
`App\Support\TutorMatchScorer` scores each application against its tuition post on a 0–100 scale, and returns a **per-factor breakdown** so the admin UI can show *why* a tutor ranks where they do:

| Factor | Weight |
|---|---|
| Subjects | 30 |
| Location | 20 |
| Salary fit | 15 |
| Class / group / medium | 15 |
| Experience | 10 |
| University | 10 |

A gender-preference mismatch applies a 0.7 multiplier to the final score rather than filtering the candidate out entirely. All weights live in `config/ranking.php` and are tunable without touching a controller.

### Commission lifecycle
When an admin hires a tutor, the application captures the commission as either a fixed amount or a percentage, with a due date. `CommissionPayment` records partial settlements, and the application's `commission_payment_status` moves `unpaid → partial → paid`. The admin commissions page tracks what's outstanding and overdue.

### Messaging
Guardians and tutors each get a single persistent support thread; admins share one inbox across all of them. Unread counts are denormalized onto the conversation (`admin_unread_count`, `user_unread_count`), and `App\Support\UnreadCounts` is the single source of truth used both by Inertia's shared props on first render and by a lightweight `GET /unread-counts` JSON poll — so badges stay live without re-rendering a whole Inertia page.

### Web push notifications
In-app notifications are the baseline; a curated subset is also delivered as a browser push. `config/webpush.php` holds an **emergency map** keyed by notification type and listing which recipient roles may be pushed — a notification is pushed only when both the type and the recipient's role match. A model hook on `Notification` dispatches `SendWebPushNotification` to the queue; the service worker in `public/sw.js` handles delivery in the background. Generate keys with:

```bash
php artisan webpush:vapid
```

The app also ships a web manifest and icons, so it installs as a PWA.

### Fill with AI (LLM-assisted posting)
Guardians often know what they want but not how the form wants it. On **Post Tuition Job**, a guardian can type one sentence in English, Bangla or Banglish, for example *"Class 8 er jonno math ar science tutor lagbe, Agrabad, week e 3 din, 4000-5000 tk, female preferred"*, and the form is filled in for them to check. Nothing is posted until they submit it through the normal validation.

```
Guardian's text ──► TuitionPostParser ──► LlmProvider (Gemini) ──┐
                         ▲                                        │ tool calls
                         │      lookup_area("Double Mooring")  ◄──┤
                         │      lookup_subjects(["General Math"])◄─┤
                         └──── submit_tuition_post({...})  ◄──────┘
                                   │
                    every id re-checked in the database, enums and numbers clamped,
                    "still to fill in" computed in PHP ──► pre-filled React form
```

- **Tool calls, not guesses.** The model looks up real area and subject ids through `lookup_area` and `lookup_subjects` and returns its answer by calling `submit_tuition_post`. A "terminal" tool collects structured output without depending on a provider's JSON mode.
- **The model is never trusted.** `App\Services\Ai\TuitionPostParser` re-reads every id from the database (a valid area decides the district and division), drops invented or inactive subjects, derives the academic level from the class, and computes the list of fields still to fill in itself.
- **Provider-neutral.** `App\Services\Llm\LlmProvider` hides each provider's wire format; `GeminiProvider` echoes the model's turn back unchanged (Gemini's thought signatures require it). Switch with `LLM_PROVIDER`.
- **Fails safe.** One retry when the answer is unusable, a 6-step cap on the tool loop, a 30-second timeout, 5 requests a minute and 30 a day per guardian, and a clear "fill in the form yourself" message on any failure. The assistant is hidden while no API key is set.
- **Private by default.** Only token counts, steps and timings are logged, never the guardian's text. The request is passed to the model as data, with instructions to ignore commands inside it.

Set it up with a free Google AI Studio key:

```dotenv
LLM_PROVIDER=gemini
GEMINI_API_KEY=your-key
GEMINI_MODEL=gemini-flash-lite-latest   # or any model id listed in AI Studio
```

Free-tier requests may be used by Google to improve its products, so use demo data on the free tier.

**Two kinds of tests.** `tests/Feature/Ai` fakes Gemini's HTTP API, so CI costs nothing: it covers the tool loop, that tool results and thought signatures are sent back, that invented ids are dropped, retries, the step cap, quota errors, authorization, validation and rate limits, and that a suggestion passes the real post validation. How well the *real* model reads requests is measured separately, with 15 sample requests (Banglish, Bangla script, two children, honors, a prompt-injection attempt, ambiguous areas and more) in `tests/Evals/tuition-post-cases.json`:

```bash
php artisan ai:eval-post-parser            # all cases, prints field accuracy
php artisan ai:eval-post-parser --case=prompt-injection
```

It calls the live API against your local database, so it is run by hand after changing the prompt, the tools or the model, not in CI.

### AI Assistant for guardians (RAG + tool calling)
Guardians can chat with an assistant (sidebar → **AI Assistant**) in English, Bangla or Banglish: *"I need a patient female tutor for my class 8 daughter in Panchlaish. She is weak in math."* It finds tutors, explains a tutor's profile, answers questions about commission and privacy from the site's own Terms and Privacy Policy, and turns the conversation into a tuition post the guardian reviews in the normal form.

```
Guardian ──► AssistantController (SSE stream) ──► GuardianAssistant ──► LlmProvider (Gemini, streamed)
                                                       │  tools (read-only, public data only)
     lookup_area / lookup_subjects ── real ids ────────┤
     search_tutors ── SQL filters ─► embeddings ranking ┤──► tutor cards shown by the app
     get_tutor_profile ── public fields, never phone ───┤
     answer_policy ── retrieval over Terms & Privacy ───┤──► answer quotes the section
     draft_tuition_post ── text for the post form ──────┘──► "Open the post form" button
```

- **Search by meaning, with hard filters first.** Each tutor profile is turned into a short text (subjects, classes, areas, background, bio; never contact details) and embedded with `gemini-embedding-001` (768 dimensions) into `tutor_embeddings`, packed as 32-bit floats. A search applies the guardian's requirements as plain SQL filters (gender, subject, area, class, group, medium), so a tutor who doesn't meet them is never shown, then ranks the rest by cosine similarity to the guardian's own words ("patient with a weak student", "BUET admission"). Without a query, or if the embedding call fails, it falls back to verified-and-most-experienced first.
- **Kept current cheaply.** Saving a tutor profile queues `EmbedTutorProfiles` after the commit; a content hash skips the API call when nothing searchable changed. `php artisan ai:embed-tutors` backfills existing profiles (`--district=` to cover one city first), pacing itself for the free tier and retrying after rate limits.
- **Grounded policy answers.** `PolicyKnowledge` splits the published Terms of Service and Privacy Policy into sections, embeds them once (cached until the text changes) and returns the closest sections for the model to answer from, with a keyword fallback.
- **Streams, and stays bounded.** Replies stream token by token over server-sent events, with a status line while tools run. Six tool steps per message, a token budget per chat (`LLM_CHAT_TOKEN_BUDGET`), 8 messages a minute and 60 a day per guardian, the last 10 messages as history, and nothing saved when a reply fails.
- **Safe by construction.** Every tool is read-only and returns public profile fields only; the app, not the model, renders tutor cards and the draft button from what the tools actually returned. Tool output (including tutor bios) is passed as data. Only token counts, tools used and timings are logged.

Seeded tutors all share one generic bio, which leaves nothing to search by meaning, so `DemoTutorBioSeeder` gives them varied demo bios that fit their own subjects and levels (`LargeTestDataSeeder` runs it).

**Measured on the live model.** `tests/Feature/Ai` fakes Gemini's API (embeddings and the streamed chat), so CI costs nothing. Real quality is measured by hand:

```bash
php artisan ai:embed-tutors --district=10   # embed one city's tutors first
php artisan ai:eval-tutor-search            # 15 wishes in guardians' own words vs. the bios that satisfy them
php artisan ai:eval-assistant               # 8 scripted chats: tools used, filters respected, no phone numbers
```

Results on the seeded data (1,201 tutors in Chattogram, 880 of them embedded, free-tier `gemini-flash-lite-latest` and `gemini-embedding-001`):

| | Search by meaning | Baseline (verified, most experienced first) |
|---|---|---|
| A relevant tutor in the top 3 | **14 of 15 (93%)** | 2 of 15 (13%) |
| Relevant tutors in the top 5 (precision@5) | **80%** | 5% |

The wishes are worded so they share no keywords with the bios that satisfy them ("recite the holy book" for a Quran tutor), so these hits come from meaning, not matching words. In the scripted chats, every case that reached the model passed all its checks: right tools, every tutor shown meeting the gender, subject and area asked for, policy answers citing the right section, a post drafted, no phone numbers, off-topic requests declined. The Banglish case once widened the search from Double Mooring to the whole district when no tutor there matched (it said so), and once hit Google's "model overloaded" error.

The free tier embeds about 1,000 texts a day, so a full backfill of the 12,000 seeded tutors takes several days; tutors without an embedding are still found by the filters and ranked after embedded ones.

### Auto-assigned tuition codes
Every `TuitionPost` self-assigns a human-readable code (`TID00000001`) on creation. The generator is concurrency-safe: it only considers canonical fixed-width codes when computing the next value, and `save()` retries with a freshly recomputed code on a unique-constraint violation rather than failing the request.

---

## How matching works

Two scoring systems, deliberately kept separate:

**1. Feed ranking (SQL-side, `config/ranking.php`)** — powers "Best matches for you" on `/tuition-jobs` and "Recommended for you" on `/find-tutors`. Optimized for scanning many rows cheaply.

```
location_full     30   exact preferred subdistrict
location_district 15   same district only
subject           10   per match, capped at 3
class             12   teachable class level
level              8   teachable academic level
group              5   teachable academic group
medium            10   teachable medium
```

**2. Applicant ranking (PHP-side, `TutorMatchScorer`)** — powers the admin's best-match view for a *single* post's applicants. Optimized for explainability, returning a factor-by-factor breakdown with human-readable detail strings.

---

## Tech stack

**Backend** — Laravel 13 · PHP 8.3+ · Laravel Fortify (auth + 2FA) · Inertia.js 3 · Laravel Wayfinder (type-safe route helpers) · `minishlink/web-push` · database queue driver

**Frontend** — React 19 (with the React Compiler) · TypeScript 5.7 · Tailwind CSS v4 · Radix UI primitives (shadcn-style) · Headless UI · react-select · Sonner · Lucide · Zod · Vite 8

**AI** — Google Gemini API (function calling, streaming, embeddings) behind a provider-neutral `LlmProvider` interface · retrieval-augmented generation over tutor profiles and policies · server-sent events · live evaluation commands

**Tooling** — Pest 4 · Laravel Pint · ESLint 9 + typescript-eslint + Stylistic · Prettier (with the Tailwind plugin) · GitHub Actions

---

## Getting started

### Prerequisites

- PHP **8.3+** with the `openssl`, `pdo_mysql`, `mbstring`, `gmp`, and `bcmath` extensions
- Composer 2
- Node.js 22+ and npm
- MySQL 8

> **Database note:** MySQL is the supported target. Several migrations use MySQL-specific SQL (enum alterations, backfills), so SQLite is not a working substitute for `php artisan migrate` — including when running the test suite.

### Install

```bash
git clone https://github.com/atanubarua/tuition-media.git
```

```bash
cd tuition-media && composer install && npm install
```

```bash
cp .env.example .env && php artisan key:generate
```

Then point `.env` at your MySQL database and set the admin seed credentials:

```dotenv
APP_NAME="Tuition Media"
APP_URL=http://localhost:8000

DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=tuition_media
DB_USERNAME=root
DB_PASSWORD=

# Seeded admin account (AdminUserSeeder skips silently if email/password are blank)
ADMIN_NAME="Admin User"
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=secret
ADMIN_PHONE=+8801700000000
```

Optionally add VAPID keys for web push (`php artisan webpush:vapid` prints a fresh pair):

```dotenv
VAPID_PUBLIC_KEY=
VAPID_PRIVATE_KEY=
VAPID_SUBJECT=mailto:admin@example.com
```

### Migrate and seed

```bash
php artisan migrate --seed
```

Seeding loads Bangladesh divisions/districts/subdistricts, universities, 35 subjects across school/college/honours groups, and the admin account from your `.env`.

For a realistic dataset to click through — bulk guardians, tutors, posts, and applications:

```bash
php artisan db:seed --class=LargeTestDataSeeder
```

### Run

```bash
composer run dev
```

That starts the PHP server, the queue listener, and Vite together on colour-coded output. The app is at **http://localhost:8000**. Log in with the phone number of any seeded account.

---

## Everyday commands

### Development

```bash
composer run dev
```

| Command | What it does |
|---|---|
| `composer run dev` | PHP server + queue listener + Vite, concurrently |
| `npm run dev` | Vite dev server only |
| `npm run build` | Production asset build |
| `npm run build:ssr` | Production build including the SSR bundle |
| `php artisan webpush:vapid` | Generate a VAPID key pair for web push |

### Quality gates

```bash
composer run ci:check
```

| Command | What it does |
|---|---|
| `composer run ci:check` | Everything below, in one pass |
| `composer run lint` / `lint:check` | Laravel Pint — fix / check PHP style |
| `npm run lint` / `lint:check` | ESLint — fix / check |
| `npm run format` / `format:check` | Prettier — fix / check |
| `npm run types:check` | `tsc --noEmit` |
| `php artisan test` | Pest test suite |

Two GitHub Actions workflows enforce this on pushes and pull requests to `main`, `master`, and `develop`: **linter** (Pint + ESLint + Prettier) and **tests** (Pest against a PHP 8.3 / 8.4 matrix, after a real asset build and migration run).

---

## Architecture

### Inertia, not an API

There is no separate REST layer. Controllers return `Inertia::render()` with fully-shaped props; React pages consume them as typed components. The only JSON endpoints are the ones that genuinely need to be JSON: location and subject autocomplete, admin user search, and the unread-count poll.

### Type-safe routes via Wayfinder

Laravel Wayfinder generates TypeScript route helpers from the PHP route definitions into `resources/js/wayfinder/` and `resources/js/actions/`, regenerated by a Vite plugin on every build. **Route URLs are never hand-written in TypeScript** — they're imported from `@/wayfinder`, so renaming a route surfaces as a type error rather than a 404 in production.

### Layout resolution

Layout is chosen in `resources/js/app.tsx` from the Inertia page name, so pages never import their own chrome:

| Page name | Layout |
|---|---|
| `welcome`, `FindTutors`, `tuition-jobs/*`, `tuition-posts/*` | none (public marketing / browse pages) |
| `auth/*` | `AuthLayout` |
| `settings/*` | `[AppLayout, SettingsLayout]` |
| everything else | `AppLayout` (authenticated sidebar shell) |

### Authorization

Route model bindings for `{tutor}` and `{guardian}` resolve *only* users with the matching role, so a mismatched ID 404s at the routing layer before any controller runs. Admin routes stack `EnsureUserIsAdmin` on top of `auth` + `verified`.

### Flash toasts

Backends flash a `toast` payload into the session; `HandleInertiaRequests` pulls it, stamps it with a UUID so repeat messages still fire, and shares it as an Inertia prop that Sonner renders client-side.

---

## Domain model

| Model | Relationships and role |
|---|---|
| `User` | One of `admin` / `guardian` / `tutor`. Has one `TutorProfile`; has many `TuitionPost` (as guardian) and `TuitionApplication` (as tutor); has one support `Conversation`; has many `PushSubscription` |
| `TuitionPost` | Belongs to a guardian; has many `TuitionApplication` and `TuitionPostStudent`; belongs to many `University` (preferred). Self-assigns `tuition_code`. Status: `draft → published → shortlisted → assigned → completed → closed / cancelled` |
| `TuitionPostStudent` | One row per student on a post — class level, academic level, academic group, medium; belongs to many `Subject` |
| `TuitionApplication` | Joins post ↔ tutor. Status: `pending → shortlisted → hired` (or `rejected`). Carries the commission fields once hired |
| `CommissionPayment` | Individual settlements against a hired application, driving `unpaid → partial → paid` |
| `TutorProfile` | Occupation, university/department/intake, teachable classes / groups / mediums (JSON), experience, bio, verification flag; belongs to many `Subject` and `Subdistrict` (preferred areas) |
| `TutorRequest` | A guardian's direct request for a specific tutor. Multiple class levels submitted together share a `request_group_id`. On assignment, spawns a post + students + an auto-accepted application in one transaction |
| `Conversation` / `Message` | One support thread per guardian/tutor, shared inbox for admins, with denormalized unread counts |
| `Notification` | In-app notifications; a `created` hook fans emergency types out to web push |
| `Division` / `District` / `Subdistrict` | Bangladesh administrative hierarchy |
| `University` / `Subject` | Reference data (`public` / `private` / `national`; subjects grouped by school / college / honours) |

---

## Testing

```bash
php artisan test
```

```bash
php artisan test --filter AdminHiringFlowTest
```

Pest 4 covers the full auth surface (login, registration, password reset and confirmation, email verification, two-factor challenge), settings (profile, security), the dashboard, messaging, and the admin hiring flow end to end.

> `phpunit.xml` ships with the Laravel default of an in-memory SQLite connection. Because several migrations use MySQL-only SQL, point the test run at a MySQL database (e.g. a dedicated `tuition_media_test` schema) before running the suite locally.

---

## Project layout

```
app/
├── Actions/Fortify/       Registration + password reset actions
├── Concerns/              Shared validation rule traits
├── Console/Commands/      webpush:vapid
├── Http/
│   ├── Controllers/
│   │   ├── Admin/         Posts, applications, commissions, tutors,
│   │   │                  guardians, tutor requests, conversations
│   │   ├── Guardian/      Posts, applications, tutor requests
│   │   ├── Tutor/         Profile, applications, saved posts
│   │   ├── Settings/      Profile, security, notifications
│   │   └── …              Home, dashboard, find-tutors, tuition-jobs,
│   │                      messages, notifications, push, autocomplete
│   ├── Middleware/        EnsureUserIsAdmin, HandleInertiaRequests, HandleAppearance
│   └── Requests/
├── Jobs/                  SendWebPushNotification
├── Models/
└── Support/               BangladeshPhoneNumber, TutorMatchScorer, UnreadCounts

config/                    admin.php, ranking.php, webpush.php + framework config
database/
├── data/                  Bundled Bangladesh location datasets
├── migrations/
└── seeders/               Location, University, Subject, AdminUser, LargeTestData

lang/                      en/en.php, bn/bn.php
resources/js/
├── pages/                 Mirrors Inertia render names
├── components/            ui/ (Radix-based), messaging/, layout chrome
├── hooks/                 Appearance, polling, push, unread counts, 2FA
├── layouts/               App, auth, settings shells
├── wayfinder/ actions/    Generated — do not edit by hand
└── types/                 Shared Inertia prop types

routes/                    web.php, settings.php, console.php
tests/                     Pest — Feature/ and Unit/
```

---

## License

Released under the [MIT License](LICENSE).
