# S08 — SOP audit foundation (isolated tests only)

S08 is a separate `sop-audits` module and does not access or change room inspection checklists, their 67/144 items, or CAPA. It has no scheduling, retraining, checklist-import endpoint, official checklist, or compliance target. The S08 Swagger tag is `S08 SOP audits — test only` at `/api/docs`.

## Hard production gate and test fixtures

All S08 controller routes run `SopAuditEnabledGuard` before their handler (and before the upload interceptor), and service entry points independently enforce the same check. The feature is **always disabled if `NODE_ENV=production`**, even when the flag is set. It is also disabled if `NODE_ENV` is missing or is not exactly `development` or `test`. In those explicitly nonproduction environments it requires `SOP_AUDIT_TEST_ENABLED=true`. The default is disabled.

There are no bundled operational checklists or import APIs. To exercise this foundation locally, an operator may set `SOP_AUDIT_TEST_FIXTURE_PATH` to a JSON file under `src/modules/sop-audits/tests/fixtures/` with a `test-sop*.json` filename; paths are resolved and checked to stay in that directory, including symlinks. The sole included fixture is synthetic and test-only: `src/modules/sop-audits/tests/fixtures/test-sop.json`. The file must contain an array of objects with `TEST-SOP-*` IDs and `TEST-ITEM-*` item IDs. The loader validates uniqueness, sizes and text. If no path is configured, the checklist list is empty and starting an audit is unavailable. Fixture content and environment flags must never be used as an official compliance checklist.

## API and state

- `GET /api/v1/sop-audits/checklists` lists configured synthetic test checklists; `GET /sop-audits?hotelId=...&departmentId=...` lists scoped audits and `GET /sop-audits/:id` resumes an audit with its immutable checklist snapshot, answers, evidence IDs and live summary.
- `POST /sop-audits` accepts `{hotelId,departmentId,checklistId}` and records an independent copy of the checklist at start. Subsequent fixture changes do not rewrite an existing snapshot.
- `PUT /sop-audits/:id/items/:itemId` accepts `{version,result,note?,evidenceIds?}` where result is `compliant`, `non_compliant`, or `not_applicable`. Omitted evidence IDs preserve current links; an empty array removes them. Supplied files must be owned by the auditor and match the audit's hotel and department. Each answer and audit version update is transactional.
- `POST /sop-audits/:id/complete` accepts `{version}`. The audit is row-locked, and completion stores counts, the percentage and the UTC completion timestamp atomically with its audit-log entry. Completion is allowed with unanswered items because no approved completeness rule was supplied. `compliance = compliant / (compliant + non_compliant) × 100`, rounded to two decimal places. N/A and unanswered items are excluded; the result is `null` if there are no evaluated answers.
- `POST /sop-audits/:id/evidence` accepts optional multipart `file` using the existing FilesModule image/video validation and 25 MB limit; `GET /sop-audits/:id/evidence/:fileId` serves only evidence linked to that scoped audit. Uploading does not attach a file until its ID is included in an answer. Uploaded but unattached files remain protected; they are not automatically removed.

Updates and completion require the current version and the audit owner. Already completed or stale audits return 409; unauthorized scope uses 404. No minimum evidence count is imposed; a maximum of 50 evidence IDs per answer is a technical request bound.

## Permissions and restrictive scope

The additive migration creates `sop.audit.read` and `sop.audit.write` and provisionally grants them to existing `admin`, `trainer`, and `quality` roles. The idempotent seed supplies the same grants on fresh installations. Role, effective permission and feature flag are all required. Hotel scope is always checked; non-global principals must also be assigned to the audit department, including trainers and quality users. Existing authenticated global scope is honored. A user without an assigned department has no non-global results. These restrictive assignments are provisional: the Phase 01B LITE V2 decision and API documents referenced by the root handoff were absent in this workspace, so the exact production matrix remains unverified.

Migration `1776000000000-SopAudits` only creates S08 tables and adds permission rows; it does not change room inspections or existing records. It intentionally refuses automatic rollback because removing test audits or independently assigned grants can lose data. It was not executed.

## Verification limits

`npm run build` and mocked `npm test -- --testPathPattern=sop-audits` test the feature gate, fixture validation, scope, versions, completion calculation, snapshot copying and evidence authorization. These mocks do not prove MySQL/MariaDB migration compatibility, transaction rollback, simultaneous writes, real file streaming, or production-readiness. Migrations, database tests, browser tests, and E2E were not run. Official checklists and the approved permission matrix are required before any future production design; this implementation remains disabled there regardless of those approvals.
