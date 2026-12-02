<p align="center">
  <img src="brand/nexo-logo.svg" alt="NEXO" width="200">
</p>

<p align="center"><strong>Organize your life. Control your priorities.</strong></p>

<p align="center"><a href="https://nexo-life-manager.vercel.app">nexo-life-manager.vercel.app</a></p>

NEXO is a personal life manager that connects money, tasks and calendar in one place. A task such as "Pay the car insurance" can carry a planned payment; when you complete it, NEXO offers to record the expense and shows its impact on your monthly budget.

## Features

- **Finances:** income and expenses by month, categories, monthly budgets and an overview with charts.
- **Organization:** tasks with priorities and planned payments, and a monthly calendar with events.
- **Dashboard:** pending tasks, upcoming payments and events, and budget status at a glance.
- **AI assistant:** record an expense or a task in plain language ("I spent €23.40 at the supermarket") or chat about your data. Write actions always ask for confirmation.
- **Import and export:** transactions as CSV (opens cleanly in Excel) and the calendar as `.ics`.
- **Realtime sync** across tabs and devices.
- **Installable PWA** with push reminders for tasks, events and budgets.
- **Light and dark themes**, WCAG 2.2 AA, Spanish and English.
- **Profile photo**, uploaded to Cloudinary with a signed request.

## Stack

| Area         | Choice                                                                             |
| ------------ | ---------------------------------------------------------------------------------- |
| Frontend     | Angular (standalone, zoneless, signals), TypeScript strict, own SCSS design system |
| Architecture | Hexagonal per feature: domain, application, infrastructure, presentation           |
| Backend      | Supabase: Auth, PostgreSQL with Row Level Security, Realtime, Edge Functions       |
| AI           | Google Gemini through an Edge Function, with a shared tool layer                   |
| PWA          | Angular service worker and Web Push (VAPID)                                        |
| i18n         | Spanish and English (Transloco)                                                    |
| Testing      | Vitest, Playwright with axe-core, pgTAP, Storybook                                 |
| Deploy       | Vercel                                                                             |

## Demo mode

Anyone can try NEXO without signing up at [`/demo`](https://nexo-life-manager.vercel.app/demo). Demo mode runs entirely in the browser with in-memory adapters that implement the same ports as the Supabase adapters, seeded with fictional data relative to today's date. The assistant answers with a scripted model, and the demo stays in sync across tabs.

## Development

Requirements: Node 24 and pnpm 12.

```bash
pnpm install
pnpm start
```

The app runs at http://localhost:4200.

| Script                 | What it does                                                   |
| ---------------------- | -------------------------------------------------------------- |
| `pnpm start`           | Development server                                             |
| `pnpm test`            | Unit tests in watch mode (Vitest)                              |
| `pnpm test:ci`         | Unit tests once                                                |
| `pnpm test:db`         | Database tests (pgTAP) on an in-memory Postgres                |
| `pnpm test:e2e`        | End-to-end and accessibility tests on the demo at three widths |
| `pnpm storybook`       | Storybook for the shared UI and charts                         |
| `pnpm build-storybook` | Static Storybook build                                         |
| `pnpm lint`            | ESLint, including the architecture import rules                |
| `pnpm format`          | Prettier                                                       |
| `pnpm build`           | Production build                                               |
| `pnpm check`           | Format check, lint, tests and build, like the CI               |

### Project structure

```
src/app/
├── core/        app mode, session, i18n, theme, layout, realtime, assistant tools and PWA (never imports features)
├── shared/      reusable UI and charts with no business logic
└── features/    auth, dashboard, finances, organization, assistant, notifications, settings
    └── <feature>/
        ├── domain/          pure TypeScript: models and business rules
        ├── application/     use cases, ports and signal stores
        ├── infrastructure/  Supabase and demo adapters
        └── presentation/    routes, pages and components
```

ESLint enforces the dependency direction between layers.

## Backend

The database lives in `supabase/`: migrations, pgTAP tests and four Edge Functions:

| Function         | Purpose                                                               |
| ---------------- | --------------------------------------------------------------------- |
| `delete-account` | Deletes the user, their data and their profile photo                  |
| `avatar`         | Signs Cloudinary uploads and deletes the previous image               |
| `assistant`      | Calls Gemini with the tools the app exposes                           |
| `push`           | Sends a test notification and, called by `pg_cron`, the due reminders |

- `pnpm test:db` runs the pgTAP tests on [PGlite](https://pglite.dev) (Postgres compiled to WebAssembly) with a small shim for the Supabase roles and `auth.uid()`, so row level security is tested in CI without Docker. The same files run unchanged with `supabase test db`.
- Without Supabase credentials the app still works in demo mode; sign in shows that accounts are not enabled.

To connect a Supabase project:

1. Fill `supabaseUrl` and `supabasePublishableKey` in `src/environments/environment.ts`.
2. Apply the schema: `supabase link --project-ref <ref>` and `supabase db push`.
3. Deploy the functions: `supabase functions deploy delete-account avatar assistant push`.
4. In Authentication → URL configuration, set the site URL and add `<site>/auth/callback` as a redirect URL.
5. Set the function secrets (Cloudinary, Gemini, VAPID keys) and schedule the reminders, as described in [`docs/09-ampliacion.md`](docs/09-ampliacion.md).

## Documentation

Design documents (in Spanish) in [`docs/`](docs/README.md): decisions, sitemap, wireframes, components, user flows, data model, visual identity, demo mode and the post-MVP extension plan.
