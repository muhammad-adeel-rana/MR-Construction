# MR Constructions

Next.js App Router modular monolith for Islamabad. See [implementation status](PLAN.md) before deploying. Business content needs review. No portfolio, identity claims, prices or external accounts are seeded.

## Local startup

Use Linux, Node 24.11 or newer on the 24 line, npm and a dedicated PostgreSQL database. The Node package also pins a local runtime for npm scripts. The default Compose database is disposable development infrastructure.

```sh
cp .env.example .env
# Set ADMIN_EMAIL to your administrator address in .env.
docker compose up -d db
npm ci
npx prisma generate
npx prisma migrate deploy
npx prisma db seed
npm run dev
```

Open http://127.0.0.1:3208/en and /en/login. Seed only creates a missing super administrator. It never promotes an existing account. Local mail appears under .local/mail as private JSON. Copy the URL from the newest message into the browser and press Sign in. Treat this file as a password. Links expire after 15 minutes. Use the same host for form submissions and login links. Do not expose local adapters to a network.

### Local PostgreSQL without Docker

On Linux with PostgreSQL server tools and `pg_config` installed, you can keep the database in this checkout. For a **new database only**, run these commands after `npm ci` and before migrating. Skip the Compose step.

```sh
"$(pg_config --bindir)/initdb" -D .local/postgres --auth-local=peer --auth-host=scram-sha-256 --encoding=UTF8 --locale=C
node -e 'console.log("postgresql://" + encodeURIComponent(require("os").userInfo().username) + "@localhost:55438/postgres?host=" + encodeURIComponent(process.cwd() + "/.local/postgres"))'
```

Set `DATABASE_URL` in `.env` to the printed URL and keep `LOCAL_ADAPTERS=true`. Run `npm run predev` once before the generate, migrate and seed commands above. Subsequent `npm run dev` calls start PostgreSQL automatically for this socket. The server uses a private Unix socket with no TCP listener. It stays running when Next.js exits. To stop it, run `"$(pg_config --bindir)/pg_ctl" -D .local/postgres stop`.

Keep backups outside the checkout. The ignored `.local/postgres` directory holds the database itself. If you move the checkout, stop PostgreSQL first and regenerate the URL using the second command.

## Verification

```sh
npm run check
npm run lint
npm test
npm run build
npx playwright install chromium
npm start
# In a second terminal, on a disposable database only
npm run e2e
```

Tests create private test accounts, requests, milestones and files. Reset the test database between suites. Never use a production database. If login fails, check the exact email, SITE_URL, mail adapter and request limits. If queries fail, check /api/health, PostgreSQL availability, URL encoding, migrations and generated client. Stop dev before building. Use npm exec prettier -- --write followed by specific changed filenames.

## Operations

- [Architecture](docs/architecture.md), [schema](docs/database.md), [routes](docs/api.md) and [decisions](docs/decisions.md)
- [Access controls](docs/security.md), [deployment](docs/deployment.md) and [launch checklist](docs/production-readiness.md)
- [CMS handbook](docs/content-management.md), [design](docs/design-system.md) and [asset register](docs/asset-manifest.md)

The publication and estimator browser test is additionally gated by MR_DISPOSABLE=true. Use this only against an isolated test instance. It publishes a clearly marked development entry and synthetic prices. TEST_URL can point Playwright to an alternate isolated loopback port when its server uses a matching SITE_URL.
