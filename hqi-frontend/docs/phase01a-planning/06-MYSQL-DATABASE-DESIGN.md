# Preliminary MySQL design — proposal only

[Planning index](README.md) · [Architecture](05-NESTJS-ARCHITECTURE.md) · [API contracts](07-API-CONTRACTS.md)

[Proposed] This is not a migration and has not been executed. Use MySQL 8/InnoDB, `utf8mb4`, UTC `DATETIME(3)` for explicitly converted instants, `DATE` for business dates and `JSON` where preserving bounded legacy form/snapshot shapes is useful. Native MySQL `JSON` is not PostgreSQL `JSONB`; use `VARCHAR` with a case-insensitive normalized email key, not `CITEXT`; do not copy `TEXT[]` or `TIMESTAMPTZ` from the prior [PostgreSQL proposal](../phase01a/PHASE01A_DATABASE.md). MySQL version, collation, `CHECK` enforcement and timezone interpretation require environment review. `id VARCHAR(64)` accommodates existing IDs; generated UUID choices are not yet approved.

```mermaid
erDiagram
 USERS ||--|| MEMBERS : profile
 USERS ||--o{ SESSIONS : owns
 MEMBERS ||--o{ MEMBER_HOTELS : assigned
 HOTELS ||--o{ MEMBER_HOTELS : contains
 DEPARTMENTS ||--o{ MEMBERS : belongs
 HOTELS ||--o{ COMPLAINTS : contains
 COMPLAINTS ||--o{ COMPLAINT_EVENTS : history
 COMPLAINTS ||--o{ COMPLAINT_VERIFICATIONS : sampled
 CHECKLISTS ||--o{ AUDITS : snapshot
 AUDITS ||--o{ AUDIT_ITEMS : contains
 AUDIT_ITEMS ||--o| CAPA : creates
 HOTELS ||--o{ WALKS : contains
 WALKS ||--o{ CAPA : findings
 WALKS ||--o{ WALK_LINKS : scoped
 CAPA ||--o{ CAPA_VERIFICATIONS : checked
 HOTELS ||--o{ REVIEWS : contains
 IMPORT_BATCHES ||--o{ REVIEWS : imports
 HOTELS ||--o{ FILES : owns
 USERS ||--o{ AUDIT_LOG : actor
```

## Tables and constraints

All identifiers, exact columns and normalization are provisional. `PK`, `FK`, `U` and `I` mean primary, foreign, unique and indexed. Owner/version fields required on mutable business tables; timestamps come from server. Soft-deleted data needs authorization-aware change feeds and tombstones, not invisible hard deletes.

| Table / sprint | Proposed columns and MySQL types | Constraints / purpose |
|---|---|---|
| `users` S01 | `id VARCHAR(64) PK`, `email VARCHAR(255)`, `email_key VARCHAR(255)`, `password_hash VARCHAR(255)`, `disabled BOOLEAN`, `created_at,updated_at,password_changed_at DATETIME(3)` | `U(email_key)` with approved normalization; never expose hash |
| `sessions` S01 | `id VARCHAR(64) PK`, `user_id VARCHAR(64) FK`, `refresh_hash BINARY(32)`, `expires_at,revoked_at,created_at DATETIME(3)` | `I(user_id,revoked_at)`, `I(expires_at)`; rotate/revoke transactionally |
| `members` S01 | `user_id VARCHAR(64) PK/FK`, `name VARCHAR(160)`, `role_key VARCHAR(64)`, `department_id VARCHAR(64) NULL`, `active,must_change BOOLEAN`, `global_scope BOOLEAN`, timestamps | `I(role_key,active)`; explicit scope, do not infer global from no membership |
| `hotels` S01 | `id VARCHAR(64) PK`, `name VARCHAR(200)`, `sort_order INT`, `archived BOOLEAN`, timestamps | seed only approved `grand`,`khalil`; order index if justified |
| `member_hotels` S01 | `member_id,hotel_id VARCHAR(64)` | composite PK, FKs, `I(hotel_id,member_id)` |
| `departments` S01 | `id VARCHAR(64) PK`, `name VARCHAR(160)`, `active BOOLEAN`, timestamps | `U(name)` subject to normalization; list-to-ID adapter required |
| `roles`, `role_capabilities` S01 | role key PK, name, active; role/capability rows | explicit approved capability assignment; custom-role editing policy pending |
| `settings`, `prefs` S01 | `id VARCHAR(64) PK`, `data JSON`, `updated_at DATETIME(3)`; prefs owned by member | only bounded allowed config; validate public/private allowlists |
| `files` S01 | `id VARCHAR(64) PK`, `hotel_id FK`, `storage_key VARCHAR(255)`, `mime VARCHAR(100)`, `size_bytes BIGINT`, `sha256 BINARY(32)`, `owner_id FK`, timestamps, deleted_at | opaque unique storage key, `I(hotel_id,created_at)`; private storage + per-object ACL; approved formats/limits pending |
| `audit_log` S01 | `id BIGINT PK`, `actor_id FK NULL`, `hotel_id FK NULL`, `action VARCHAR(64)`, `entity_type VARCHAR(64)`, `entity_id VARCHAR(64)`, `changed_fields JSON`, `at DATETIME(3)` | append-only; `I(hotel_id,at)`, `I(entity_type,entity_id,at)`; avoid secrets |
| `rate_limits` S01 | `bucket_key VARBINARY(32) PK`, `window_start DATETIME(3)`, `count INT`, `expires_at DATETIME(3)` | bounded cleanup/index; rate policy approved separately, no raw token/IP needed |
| `complaints` S02 | `id VARCHAR(64) PK`, `hotel_id,department_id FK`, `category VARCHAR(120)`, `room VARCHAR(10)`, `description TEXT`, `action TEXT`, `status VARCHAR(24)`, `sla_minutes INT`, `occurred_at,created_at,closed_at DATETIME(3)`, `closed_by FK NULL`, `source VARCHAR(24)`, `fo BOOLEAN`, `version INT` | `I(hotel_id,status,occurred_at)`, `I(hotel_id,department_id,status)`, `I(status,occurred_at)`; server derives SLA/actor/time |
| `complaint_events` S02 | `id BIGINT PK`, `complaint_id FK`, `kind VARCHAR(32)`, `level TINYINT NULL`, `closure_version INT`, `actor_id FK NULL`, `at DATETIME(3)`, `data JSON` | unique escalation `(complaint_id,closure_version,level)` when level non-null; one confirmation per closure via a separate unique event key; MySQL NULL semantics tested |
| `guest_tokens` S02 | `id VARCHAR(64) PK`, `complaint_id FK`, `token_hash BINARY(32)`, `expires_at,revoked_at DATETIME(3)` | `U(token_hash)`; scope to complaint; never return token hash |
| `complaint_verifications` S02 | `id VARCHAR(64) PK`, `complaint_id FK`, `quality_user_id FK`, `closure_version INT`, `result VARCHAR(32)`, `notes TEXT`, `verified_at DATETIME(3)` | `I(complaint_id,closure_version)`; sampling method/size and result enum require approval |
| `checklists` S03 | `id VARCHAR(64) PK`, `title VARCHAR(200)`, `kind VARCHAR(24)`, `scale VARCHAR(24)`, `version INT`, `items JSON`, active, timestamps | immutable version/content hash, approved two ordered source lists; no unapproved editing |
| `audits` S03 | `id VARCHAR(64) PK`, `hotel_id FK`, `checklist_id FK`, `room VARCHAR(10)`, `actor_id FK`, `status VARCHAR(24)`, `items_snapshot JSON`, `pass,fail,na INT`, `pct DECIMAL(7,3) NULL`, timestamps | `I(hotel_id,status,created_at)`, `I(actor_id,created_at)`; derive summary from items |
| `audit_items` S03 | `id VARCHAR(80) PK`, `audit_id FK`, `idx INT`, `result VARCHAR(32)`, `label VARCHAR(255)`, `note TEXT`, `department_id FK NULL`, `updated_at DATETIME(3)` | `U(audit_id,idx)`; hotel derives via audit; enforce result enum and immutable index |
| `walks` S03 | `id VARCHAR(64) PK`, `hotel_id FK`, `title VARCHAR(200)`, `actor_id FK`, `status VARCHAR(24)`, dates/timestamps | `I(hotel_id,status,created_at)` |
| `capa` S03 | `id VARCHAR(64) PK`, `number BIGINT`, `hotel_id,department_id FK`, `audit_item_id FK NULL`, `walk_id FK NULL`, `observation TEXT`, `status,dept_status VARCHAR(24)`, `due_date DATE`, `due_at,closed_at DATETIME(3)`, `closed_by FK NULL`, `version INT` | one active automatic action per audit item: unique generated nullable key or locked association, with tests; number scope OQ-07; `I(hotel_id,department_id,status)`, `I(status,due_at)` |
| `capa_verifications` S03 | `id VARCHAR(64) PK`, `capa_id FK`, `verifier_id FK`, `result VARCHAR(32)`, `notes TEXT`, `verified_at DATETIME(3)` | independent closure verification; exact fields/results require approval; 30-day effectiveness kept distinct |
| `walk_links` S03 | `id VARCHAR(64) PK`, `token_hash BINARY(32)`, `walk_id,department_id,hotel_id FK`, `expires_at,revoked_at DATETIME(3)` | `U(token_hash)`, `I(expires_at)`; enforce walk/department/hotel on every request; expiry approval |
| `evidence_links` S03 | `file_id FK`, `entity_type VARCHAR(24)`, `entity_id VARCHAR(64)`, `kind VARCHAR(24)` | preferably typed join tables/FKs rather than unenforced polymorphism; enforce entity ownership and prevent orphaned files |
| `reviews` S04 | `id VARCHAR(64) PK`, `hotel_id FK`, `platform VARCHAR(40)`, `review_date DATE`, `score DECIMAL(6,2)`, `score_max DECIMAL(6,2)`, `stars TINYINT`, `note TEXT`, `booking_no VARCHAR(40)`, `room VARCHAR(10)`, `followup JSON`, `import_batch_id FK NULL`, `created_by FK`, timestamps | `I(hotel_id,review_date,platform)`; score range, dedup key/index only after approval |
| `import_batches` S04 | `id VARCHAR(64) PK`, `hotel_id FK`, `actor_id FK`, `status VARCHAR(24)`, `file_hash BINARY(32)`, counts INT, `report JSON`, timestamps | approved preview/commit and idempotency key, transactional duplicate detection; don't persist sensitive raw files unnecessarily |

**Approval-only, not initial tables:** `tasks`, `priorities`, `dayclose`, `mytasks`, scheduled rounds, notification delivery/outbox and migration-history tables beyond ordinary TypeORM internals; add only for approved scope. No tables for AI, training, SOP audits, work orders, RCA, external complaints, messaging, calls, suppliers, incidents, compliance or other hotels.

## Transitions, integrity and time

- Complaint: open → closed only by approved reception; guest `no` reopens once per closure, `yes` confirms; quality sample is separate. Escalation events are idempotent per level/closure; delay/channel pending.
- Inspection: in progress → complete; unique item per `(audit_id,idx)`; nonconforming answer and automatic CAPA in **one transaction**. A corrected answer affects open automatic CAPA only according to approved retention rule; ensure no race between concurrent retries.
- Department response: `جاري` requires ETA; `تم` requires evidence; does not itself grant authority to close CAPA. Independent quality verification follows closure; exact result vocabulary and timing pending.
- Import: approved template and dedup algorithm; validate/preview before commit, recheck duplicates at commit under transaction and a DB uniqueness strategy after business key is approved. No fabricated duplicate rule.
- UTC storage and `Asia/Riyadh` business date/time is proposed; confirm historical complaint local `datetime` semantics before conversion. Avoid double conversion and use server time for audit/creation/closure. Backup both DB and evidence; restore-test before rollout.
