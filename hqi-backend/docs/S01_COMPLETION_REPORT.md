# S01 local acceptance report — 2026-12-06

## Result

The S01 engineering acceptance checks exercised locally passed against XAMPP MariaDB 10.4.32. The configured `hqi_local` schema was migrated and the configured administrator was seeded; re-running the seed was successful. The administrator was verified through login and current-user endpoints and must change the initial password at first login. No credential values are recorded here. This is local technical acceptance, not production or business-permission approval. An independent Oracle MySQL server was not available for a separate compatibility run.

## Executed verification

- Backend build and typecheck passed; 7 unit suites / 14 tests passed. Frontend build and typecheck passed; 1 unit suite / 5 tests passed.
- `node test/s01-acceptance.cjs` passed against newly created uniquely named disposable databases and a private temporary storage directory. It runs the foundation migration, seed twice, and `test/mysql.integration.cjs`, including concurrent UTC session checks. It checks login, current identity, forced password change, logout, session expiry, refresh rotation and replay rejection, and revoked sessions.
- End-to-end HTTP checks exercised account create/read/list/update/reset, roles and permissions, hotel and department create/read/update, cross-hotel and cross-department denials, unauthorized upload/download, invalid MIME and oversized upload rejection, authorized image upload and download, audit events, Swagger JSON and the routes represented in the Postman collection. The collection routes were checked against Swagger and exercised through the acceptance script; the Postman application/collection runner itself was not used.
- The isolated backend was restarted and persisted data was checked. The PowerShell backup and restore scripts restored the isolated database to a second isolated database; user counts and an Arabic hotel name matched. Temporary databases and files were removed after the test. File storage should be backed up alongside the database; a storage restore was not part of this database restore test.
- A real browser verified failed and successful login, account and role views, hotel creation and persistence across reload, session restoration and logout. Synthetic test account, hotel, sessions and audit records were removed afterward. The default API mode remained on the login screen with `?demo`, and the observed page script inventory contained no Firebase scripts or Firebase endpoints. The browser check does not establish that every possible route or asset can never contact an external service.
- CSRF token checks are not applicable to the current bearer-token API: authentication is not cookie-based. TLS, hosting configuration and multi-instance rate limiting require deployment validation.

## Fixes made during acceptance

- Allowed an explicitly empty MySQL password only for local non-production connections, as required by the configured XAMPP installation. Empty passwords remain rejected for remote or production connections; a strong database password is recommended for any non-disposable deployment.
- Gave nullable string columns explicit TypeORM types, resolving metadata initialization on MySQL/MariaDB without changing the migration schema.
- Added validation metadata to the multipart file DTO so the global whitelist accepts legitimate uploads.
- Bound the browser's native `fetch` to its global receiver, fixing login failures seen in the browser but not the mocked unit tests. Added regression tests for the configuration, DTO and browser fetch binding.
- Updated backup/restore scripts to support an explicitly local passwordless XAMPP instance.

## Dependency and release review

`npm audit` reported 21 moderate backend advisories (3 in the production dependency tree), and 18 frontend advisories (9 moderate, 7 high, 2 critical; 12 in the production dependency tree: 6 moderate and 6 high). The frontend production dependency findings trace to the retained legacy Firebase dependency tree; API-mode production output did not include the legacy Firebase bundle in the tested build. The critical frontend findings are in the Vitest development toolchain. Audit results and applicable fixes must be reviewed and rechecked before release; no broad breaking upgrades were applied during acceptance.

Non-admin role grants and global business scope remain restrictive pending production approval. The local XAMPP database account has an empty password and is only suitable for this local setup. Complete a production security review, approved RBAC policy, hardened configuration, file malware scanning and infrastructure-specific backup recovery test before deployment.
