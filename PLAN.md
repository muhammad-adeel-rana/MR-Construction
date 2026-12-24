# Implementation plan and handoff

## Delivered

1. Initialized Next, strict TypeScript, locked dependencies, PostgreSQL migrations and administrator bootstrap. Local verification used Node 24 and PostgreSQL 14.
2. Implemented server-only access checks, invitations, database-backed sessions, content publication, file storage, request history, decimal rates, milestones, events and audit.
3. Created bilingual marketing routes, client and staff screens, original brand, WebP concept and optional procedural WebGL assembly.
4. Added test suites, GitHub Actions, local Compose and operating guides. Follow README.md and docs/production-readiness.md before release.

## Remaining engineering work

- In server/auth.ts and server/actions.ts review the custom session lifecycle, invitation delivery, CSRF, account enumeration timing, concurrent revocation and proxy limits independently. Add a transactional mail outbox, retries, idempotency and redacted monitoring. The current mail adapter logs failure and keeps the lead. Review automated file quarantine, deletion and retention.
- In prisma/schema.prisma and components/Forms.tsx add structured estimate snapshots with authoritative server recalculation. Current summaries are untrusted text with version references. Extend rate matching beyond manually selected combined labels, add custom cost factors and field-specific errors. Extend uploads beyond re-encoded quote images after quarantine is available.
- Expand components/Admin.tsx with versioned drafts that retain live copies, per-page SEO controls, reusable structured service FAQs, social and logo settings, media replacement and dependency tracking, and pagination. Split the larger route and admin modules by domain. The first version uses native form and disclosure elements.
- In components/Portal.tsx add notification read states, separate schedule change metadata and milestone-specific media links. Extend automated checks across manager and editor boundaries.
- Extract static strings into complete locale catalogs. Translate remaining statuses, labels, error text and email templates. Commission Urdu and legal review. Add an accessible non-WebGL structure alternative and refine responsive 3D interactions.
- Run cross-browser, full-route accessibility, load, Lighthouse, abuse and recovery testing on staging. Verify production cloud adapters before authorizing launch. See docs/security.md for assumptions.

## Business dependencies

Official content, verified people and contact information, project publication approvals, rates and exclusions, legal review, cloud storage, mail, monitoring, domain, production database and deployment authorization are outstanding. No deployment has been made.

## Local verification

- Applied 001_init to two isolated PostgreSQL databases. Generated Prisma client, seeded administrator, ran production webpack build, TypeScript noEmit and ESLint successfully. npm audit --omit=dev reported zero vulnerabilities after pinning transitive effect and mysql2 versions. Audit results are limited to known advisories.
- Vitest passed four tests across two files covering decimal calculations, area conversion, incomplete weights, project scopes and keyboard dismissal. Development Playwright runs verified public navigation and both submission paths, admin login, assignments, progress updates and denial of a second client's project and image access.
- The loopback production build in headless Chromium measured a 1440×900 first contentful paint of 3.04 seconds, load 3.18 seconds and about 815 KB transferred. A subsequent 390×900 navigation in the same cached context measured 0.46 seconds to first contentful paint and 0.74 seconds to load. Neither viewport had horizontal overflow. These single samples include local machine load and differ in cache state. Do not use them as field performance or compare viewport speeds. Profile on staging with cold starts, constrained networks and Core Web Vitals.
- Final production run passed all seven Chromium tests in one minute. Covered sitemap routes, EN/Urdu and mobile navigation, the structure toggle, quote and contact persistence, malformed phone and spoofed image rejection, staff and client access, protected images, portfolio publication and synthetic estimator activation. Axe found no homepage violations in that run. Other pages still require a broader accessibility review.

## Public design refresh

The inner routes now use image-led layouts, a stage selector, detailed service covers, a featured work gallery and dedicated inquiry layouts. The homepage uses a numbered catalogue and directory with separate imagery from the hero and the footer. See docs/asset-manifest.md for the 22 new WebP illustrations. Production build, TypeScript, lint, four unit tests and nine Playwright tests passed. The last four inquiry image substitutions were checked separately in the running site. Launch gates above still apply.
