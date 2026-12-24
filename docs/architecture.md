# Architecture

app/[locale] handles language roots and the reserved admin namespace. The catch-all dispatches to server-rendered public pages, Admin and Portal. Metadata and sitemap use the same published content as pages. Header, Hero, Model and Forms are interactive islands. Copy defaults merge with database overrides by kind and slug. English is the fallback for absent Urdu text. Static labels live in copy.ts and components. next-intl supplies formatting. Additional locales require extending routing and translation fields.

server/actions.ts owns form commands. server/auth.ts owns access policies, session and mail operations. server/db.ts holds a server-only Prisma client and small pool. server/storage.ts validates uploads and issues grants. logic.ts contains pure calculation and authorization filters. Page changes revalidate the layout. Private pages read cookies and render dynamically.
