# Deployment runbook

Use an isolated staging environment first. Configure Node 24, npm ci, npm run build and the Next.js preset in Vercel. For dedicated hosting run npx next start -H 0.0.0.0 behind an HTTPS reverse proxy instead of the loopback-only local start command.

1. Provision managed PostgreSQL with encrypted connections, point-in-time recovery and a connection budget. Set DATABASE_URL. Use a direct connection for the migration job if the app uses a transaction pool.
2. Configure SITE_URL as the exact HTTPS origin without trailing slash, LOCAL_ADAPTERS=false and ADMIN_EMAIL. Set RESEND_API_KEY and MAIL_FROM with a verified sender. Set PROJECT_EMAIL=true only if approved. Configure AWS_REGION, AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY and S3_BUCKET for private object reads and writes. Set S3_ENDPOINT for compatible providers. Never expose secrets to the browser.
3. Snapshot the database. Run npx prisma migrate deploy once, then npx prisma db seed from a protected job. Verify account ownership. Restrict migration permissions separately from runtime permissions.
4. Preview the build with the intended domain and SSL. Check health, login, sign-out, two-account isolation, S3 expiry, delivery, locale and mobile. Enable redacted monitoring, alerts on health failures and mail errors, versioning on storage and scheduled backups.
5. Promote after business sign-off. To roll back, revert to the last compatible app build. Restore a PostgreSQL snapshot into a fresh instance and matched object versions if data recovery is necessary. Validate counts and access grants before switching connections. Revoke restored sessions. Rehearse this on staging.

Local preview files and the temporary PostgreSQL cluster used during implementation are not deployment artifacts.

## Search readiness

Confirm production SITE_URL before building, verify the domain in Google Search Console through the DNS owner, submit /sitemap.xml and inspect each localized service page for correct canonical and language alternates. Validate structured data and social previews. Use the same verified contact information in the CMS and Google Business Profile. Ask the business owner to verify the listing and service coverage. Omit a public office pin until an actual customer-facing address is confirmed.
