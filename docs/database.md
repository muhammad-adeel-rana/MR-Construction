# Data model

Read prisma/schema.prisma and migrations/001_init for constraints. User, Session and Assignment support passwordless invitations and project membership. Project has Milestone, Event and Asset children. Events form a shared read-only notification feed for current members. Portfolio entries live only in Page. Page holds paired localized fields, order and publication state. Lead holds both contact and quotation requests, JSON details and optional Asset. Change records staff decisions. Rate rows store decimal version parameters. Audit captures actor, target and action. Limit provides shared counters across app instances.

Generate migrations in a development database with npx prisma migrate dev --name change_name. Review SQL before deployment. Never use db push against production. Regularly remove expired Session and Limit rows and review orphan objects against the database after failed writes. Preserve audit records according to approved policy.
