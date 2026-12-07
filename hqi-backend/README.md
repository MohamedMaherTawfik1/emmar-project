# HQI S01 backend

NestJS REST API at `/api/v1`; OpenAPI UI at `/api/docs`. Requires Node.js, MySQL and a private local storage directory. Copy `.env.example` to `.env`, configure a dedicated database and independent random secrets of at least 32 characters. Schema synchronization is disabled. Database timestamps and driver connections use UTC; business reporting should use `Asia/Riyadh` (no reporting module is implemented here).

Install with `npm ci`; run `npm run build`, `npm run typecheck`, and `npm test`. Once a disposable MySQL instance is available, run `npm run migration:run` and `npm run seed`. The optional bootstrap admin is created only when both `SEED_ADMIN_EMAIL` and a 12-character `SEED_ADMIN_PASSWORD` are supplied; remove these variables after bootstrap. Re-running seeds does not reset existing passwords or remove grants. The initial admin must change password, which revokes all sessions; log in again afterward. Run `npm start` and import `postman/HQI-S01.postman_collection.json` to exercise routes.

`npm run test:integration` requires `CONFIRM_DISPOSABLE_DB` equal to `DB_NAME` and can apply migrations; run only on a disposable database. It is not included in unit tests. Never run it against production.

Bearer access tokens expire after 15 minutes; refresh tokens rotate on use and expire after seven days. Tokens are returned in the response body and must be stored securely by clients. Logout revokes the current session; password changes and authorization changes revoke sessions. No cookies are used. Login and refresh have a per-process rate limit; use a production edge limiter for multi-instance deployments. Users are restricted to assigned hotels and departments, and explicit global scope is allowed only to admin and quality. Permission checks deny access unless the role is granted the specific action. Non-admin roles receive only self-service access by default; explicitly enabled local/test S02 grants are described below and production permissions remain unapproved. Role grants and any global access need explicit production review. No operational S02 permissions are implied.

Uploads accept JPEG, PNG, WebP and MP4 up to 25 MiB, store opaque names outside the HTTP static root, and are served only after authorization. Back up the storage directory together with the database. Limit filesystem access to the service account; configure `STORAGE_PATH` to a persistent private location. File signature checks are not malware scanning; deploy a scanner before accepting untrusted production uploads.

For backup, set `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_NAME`, and `MYSQL_PWD` in your shell, then run `scripts/backup.ps1 -OutputFile <new-file>`. Restore with `scripts/restore.ps1 -InputFile <file> -ConfirmDatabase <DB_NAME>` only after selecting the intended database. Restore can overwrite data and is not transactional. Protect backups and test restoration separately. Database credentials are read from environment; do not commit `.env`.

The local acceptance suite has been run against XAMPP MariaDB; see [S01 completion report](docs/S01_COMPLETION_REPORT.md) for results and release limitations. Production approval remains necessary for role grants and business authorization. The API should receive security review before production deployment.

## Architecture

`src/app.module.ts` composes the database and S01 domain modules. Each domain owns its controllers, services, DTOs and entities; `permissions` exports its TypeORM repositories to authentication and roles, while `audit-logs` exports its audit writer to mutation domains. The authentication module registers the global deny-by-default guard. Common decorators, scope checks and the error filter live under `src/common`. `src/database/entity-registry.ts` explicitly registers the same entities for runtime, migrations and seeds. No schema synchronization is used.

The collection is in `postman/`, migrations and seed entry point are in `src/database/`, and the opt-in MySQL test remains in `test/`. Database-free tests also compile the domain modules with an in-memory repository stub and verify protected route and OpenAPI registration.

`GET /api/v1/auth/me` returns the authenticated user's id, name, email, role, department, hotel scope, effective permissions and password-change flag. These fields are read from the active account and session on each request. The S01 browser client uses the same-origin `/api/v1` endpoint; configure a reverse proxy in deployed environments.

For repeatable end-to-end acceptance, `npm run test:e2e` creates uniquely named temporary databases, runs migrations, seeds and the database integration suite, starts an isolated backend on port 3002, exercises the API and restores a backup to a second temporary database. It deletes only the databases and temporary directory it created. The configured database user must be allowed to create and drop those temporary databases, and XAMPP client tools and PowerShell must be installed. Do not run against production credentials or infrastructure.

## S02 guest complaints

`/api/v1/complaints` provides scoped complaint intake, follow-up, department reassignment, closure and quality samples; `/api/v1/public/complaints` provides guest options, intake and a complaint-specific tracking/confirmation token. The opaque token is stored only as a SHA-256 hash, expires according to configuration and permits access only to its complaint. Guest links use the URL fragment in the frontend, while API requests necessarily contain the token in the URL path: configure reverse proxies and access logs to redact public-token paths, use HTTPS, and do not publish guest links. No external messaging service is used. Escalation and rejection notifications are persisted as in-app events and displayed on scoped complaint cards.

An in-process background job runs every 30 seconds, using a MySQL advisory lock and unique event keys to prevent duplicate escalations. SLA begins at submission and restarts upon guest rejection; the first event is due at the category SLA. The second delay, daily per-hotel random sample size and guest-token lifetime are configured using `COMPLAINT_ESCALATION_SECOND_MINUTES`, `COMPLAINT_DAILY_SAMPLE_SIZE` and `COMPLAINT_GUEST_TOKEN_TTL_MINUTES`. When unset or invalid, respectively, second escalation, sampling and guest-link issuance are disabled. Production values and sample timing/method remain subject to business approval. `COMPLAINT_CLOSER_ROLES` may contain only `fodesk` and/or `reception` and defaults to `fodesk`; a role must also hold `complaints.close`. Non-admin S02 permissions are not automatically granted in production. `COMPLAINT_LOCAL_ROLE_GRANTS=true` grants narrowly scoped test permissions only outside production.

The local `.env` has explicitly temporary, unapproved test values: second escalation 2 minutes after SLA, one sample per hotel/day, guest token validity 1,440 minutes. They must not be copied to production without approval. Reference category names, responsible department names and SLA durations come from `src/core/messaging.ts` in the existing frontend. Seeds add missing reference departments and categories without replacing existing values; the two named test hotels are added only outside production. The Front Office role can reassign an open complaint to an active department. Departments can access only their assigned complaints within their hotels; only permitted front-desk roles can close.

`npm run test:s02` creates an isolated temporary MariaDB/MySQL database, migrates and seeds it, runs real API journeys for both hotels with local-only test settings, and deletes the isolated database afterward. It requires a local database account permitted to create/drop those temporary databases. Browser acceptance and release limitations are documented in `docs/S02-COMPLETION-REPORT.md`.

## S03 inspections and observation walks

The room inspection API exposes the existing 67-item and 144-item forms, snapshots checklist content when a run starts, records grouped answers, notes and protected file IDs, calculates the original pass/(pass+fail) percentage excluding N/A, and returns a printable report. Inspection owners can change and complete their runs; Quality and administrators can read runs in authorized hotels. Observation walks record original area/type values and structured nonconformity records for later CAPA integration. No CAPA lifecycle or S04 functionality is included.

`INSPECTION_LOCAL_ROLE_GRANTS=true` enables local/test role grants for inspector, reception and Quality; production remains deny-by-default until permissions are approved. `npm run test:s03` creates and deletes a uniquely named isolated test database. The copied form content and ordering match the documented source checksums; independent client master approval is still pending. See `docs/S03-IMPLEMENTATION.md`.

## S03 CAPA and department notes

A failed inspection item atomically creates one corrective action linked to its finding, inspection, hotel, department and item index. The existing checklist's department is the default; an inspection owner can assign an active department and optionally a due date before work starts. No deadline is invented. Department members with permission and matching hotel/department can record in-progress status with an ETA, or completed status with new protected photo/video evidence uploaded after work began. Only the original inspector with close permission may close completed work. A distinct Quality user with verification permission records a free-text verification result and history. Open, overdue and closed indicators use Asia/Riyadh business dates.

`CAPA_LOCAL_ROLE_GRANTS=true` enables explicit test grants only outside production. Production role grants, verification vocabulary, approval workflow and due-date policy require business approval. `npm run test:capa` uses disposable databases and private temporary storage. No external notification, work-order, asset or preventive-maintenance workflow is implemented.

## S04 manual reviews

Authorized users can create, edit, filter and follow up manual Google, Booking, Agoda and Tripadvisor reviews. Hotel assignments are enforced server-side. The `reviews.read` and `reviews.write` permissions are deny-by-default; `REVIEWS_LOCAL_ROLE_GRANTS=true` enables local/test grants only, while production approval remains required. Averages are computed per platform from matching stored reviews using the original normalization formula; three stars or fewer are negative. These figures are not external platform totals. Excel import is available under a configurable policy; see `docs/S04-EXCEL-IMPORT.md`. No AI or external synchronization is included. See `docs/S04-MANUAL-REVIEWS.md`.

## S05 metrics and reports

See `docs/S05-METRICS.md` for scoped formulas, filters, exports, permissions and database acceptance testing.
