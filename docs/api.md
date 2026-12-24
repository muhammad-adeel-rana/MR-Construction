# Route inventory

Prefix public routes with /en or /ur. The bare root redirects according to the language cookie.

- /, /about, /services, /services/[slug], /projects, /projects/[slug], /our-process, /quality-and-safety, /cost-estimator, /request-quote, /contact, /company-profile, /privacy-policy, /terms, /login
- /client/dashboard, /client/projects, /client/projects/[id] with /timeline, /gallery and /documents, /client/notifications, /client/profile
- Unlocalized /admin with /projects, /portfolio, /services, /clients, /inquiries, /quotations, /estimator, /media, /documents, /content, /translations, /users, /settings and /audit-logs
- GET /api/files/[id] checks access before streaming a local file or redirecting to a 60-second signed URL. Missing and unauthorized files return 404. GET /api/health checks database connectivity. /robots.txt and /sitemap.xml support discovery.

Application-owned writes use Next server actions submit, save and logout. They are not stable external APIs. Do not expose a generic CRUD endpoint. Public filters use q, category, status and page.

GET /api/export?kind=quote returns a JSON attachment for privileged staff. The default collection is contact. Export is audited and includes the whole selected collection. Store exports securely and apply the same deletion policy as the source records.
