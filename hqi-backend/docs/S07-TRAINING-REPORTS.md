# S07 — SOP training execution reports

S07 adds an authenticated `training-reports` domain to the existing `/api/v1` API. The module links exactly one execution report to a previously published S06 training plan. It does not implement standalone reports, approval, review state, email, PowerPoint, jobs, or an evidence minimum. The Swagger tag is **S07 SOP training reports** at `/api/docs`.

## Routes

- `GET /training-reports?month=YYYY-MM&hotelId=...&departmentId=...&planId=...` lists reports inside the caller's authorized scope; the optional month is the execution month.
- `GET /training-reports/:id` returns report fields and `evidenceIds`.
- `POST /training-reports/plans/:planId/evidence` accepts multipart `file` from an authorized department head for a published, unfinished plan in the head's hotel and department. It uses `FilesService` and the existing image/video validation, private storage, audit, and 25 MB upload limit. It returns the existing file ID; upload alone does not create a report or complete a plan.
- `POST /training-reports` accepts `{ planId, planVersion, executionDate, topic, trainer, targetJob, evidenceIds? }`. Execution date is `YYYY-MM-DD`; evidence is optional, with at most 50 distinct IDs per request as a request-size guard. There is no minimum count. Each supplied file must already exist, have been uploaded by the submitter and belong to the same hotel and exact department as the plan.
- `GET /training-reports/:id/evidence/:fileId` downloads only an attached file after checking report read permission and report/file hotel and department scope. It sends a private no-store attachment response. Training managers may use this context-specific route even when the existing generic file endpoint would not allow their department access.

The server locks the plan row, verifies that it is published, not cancelled or completed and matches `planVersion`, verifies evidence, inserts the uniquely constrained report and evidence links, sets `training_plans.completed_at`, increments the plan version, and inserts the audit log in **one database transaction**. A repeated or concurrent report, an already completed/cancelled/draft plan or stale version yields HTTP 409. S06 derives `completed` from `completed_at`; this timestamp is the server submission time in UTC, and the separately supplied execution date remains the actual training date. There is no additional grace period or date ordering rule. Files uploaded before a failed or cancelled submission remain protected files and are not automatically deleted.

## Permissions and scope

New grants are `training.report.submit` and `training.report.read`. Provisional least-privilege grants use existing role IDs: `hklead` and `maintlead` can submit and read reports for their assigned hotel(s) and their department; `trainer`, `quality` and `admin` can read within their authorized hotel scope, with `admin`/`quality` global scope only where already granted by authentication. Trainer review is read-only; no approval workflow exists. Department-head roles without an assigned department cannot submit or read. Permission checks are applied both by the controller guard and within the service. No generic role, pre-existing data update, or generic file permission is added.

The root `HANDOFF-PHASE01B.md` refers to `hqi-frontend/docs/phase01b/` for approved detailed role mappings and API contracts; those files are absent from the workspace. The above role grants and exact field/API names therefore need reconciliation against Phase 01B LITE V2 and operational approval before production. In particular, the authorized list of department heads is provisional, not inferred for other roles. Uploaded evidence uses the existing local-storage limitations and media rules. Automated policy enforcement beyond the checks above is not asserted.

Migration `1775000000000-TrainingReports` is additive and follows the S06 migration. It creates report and link tables and new permission rows; it is intentionally not automatically reversible because dropping reports or removing independently assigned privileges could destroy data. The idempotent seed also grants the provisional permissions on fresh installs. Existing records and accounts are preserved. Apply migrations and seeds only through the deployment process after reviewing the grants.

## Verification and pending work

Run `npm run build` and `npm test -- --testPathPattern=training-reports`. The tests mock repositories and transactions; they exercise access restrictions, plan-state/version checks, evidence scope, duplicate handling, actor/audit calls and the requested write sequence. Mocked tests cannot prove real transaction rollback, uniqueness under concurrency, MySQL migration compatibility, or actual file streaming. Those checks require a separately authorized integration environment. No browser, E2E, database test, migration or production database access was performed for this change.
