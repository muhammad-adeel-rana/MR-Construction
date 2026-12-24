# Permissions

| Role | Access |
| --- | --- |
| SUPER_ADMIN | All admin sections including staff roles |
| ADMIN | Admin sections except staff roles, can manage clients |
| PROJECT_MANAGER | Assigned project updates, milestones and shared files |
| CONTENT_EDITOR | Services, content, translations, portfolio and public media |
| CLIENT | Own profile and assigned project reads |

Email links use random tokens and single-use transactional consumption. Only token hashes persist in PostgreSQL. Cookies are HttpOnly, SameSite Lax and secure outside local mode. Sessions expire in eight hours. Saving an account revokes its sessions. Remove assignments before reactivating clients who should no longer have access. The project scope is checked on every private file request. Public media is intentionally readable even without publication of an associated page.

Keep Next origin validation, CSP nonces and frame restrictions enabled. Terminate TLS at a trusted proxy that strips client-supplied x-real-ip and sets the true client address. Without it the database limiter shares one bucket. Set proxy upload and request limits. Use server logs without request bodies or link tokens. Rotate credentials after exposure and revoke sessions.

Untrusted visitors may attach re-encoded JPG, PNG and WebP only. Staff must quarantine PDFs offline, scan with maintained malware detection, flatten active elements, verify recipients and review the file before upload. The server checks PDF signatures and rejects common active markers, which cannot replace scanning. Keep storage private and block public ACLs. A withdrawn file can remain accessible through existing signed links for up to 60 seconds. Schedule retention review and verified deletion of related database rows, objects, mail previews and expired backups under a business-approved policy.
