# 360 Captures & Events — OneSimpleSite
Build a bespoke public website and integrated private booking CRM. Start with [CLAUDE.md](CLAUDE.md), [content and sources](docs/CONTENT.md), and [CRM architecture](docs/CRM.md). This repository is public: never commit customer data, credentials, private media or unapproved assets. Client supplied video is retained in the originating ChatGPT conversation, not bundled here. This is a planning/content handoff, not an implemented application.

## Management portal, pricing and open-source credits

- **Portal** (`/admin`): built-in sign-in (scrypt hashes, hashed server-side session tokens, throttling, owner-issued one-time password links). Supabase is used only as the Postgres database; its Auth product is not used. First run: set `SETUP_CODE`, open `/admin/setup`, create the owner, then remove the variable.
- **Pricing** (`/admin/pricing`): the owner edits hire lengths and prices; the home page, packages page and booking form read them from `app.hire_options`. Managers can view but not change.
- **Tests**: `npx vitest run` (DB + unit), `node tests/e2e/run.mjs` (core flows), `node tests/e2e/portal.mjs` (portal auth, pricing, roles, phone layout). Real-device, email delivery and OAuth calendar sync are untested.
- **Open source used**: Next.js and React (MIT), `pg` (MIT), FullCalendar (MIT), lucide-react (ISC), Geist font via Fontsource (SIL OFL 1.1), Leaflet with OpenStreetMap data (BSD-2 / ODbL; tile usage policy applies), PostgreSQL. The portal's visual language follows the OneSimpleSite management portal (simplified).
