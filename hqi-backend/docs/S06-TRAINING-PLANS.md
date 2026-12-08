# S06 — Monthly training plans

S06 adds `/api/v1/training-plans` to the existing authenticated API. It is isolated from S01–S05 and introduces no scheduler, external delivery, Excel, SOP audit, or execution report. The Swagger documentation is available at `/api/docs` when the backend is running.

## Routes

- `GET /training-plans?month=YYYY-MM&hotelId=...&departmentId=...`: scoped list; filters are optional.
- `GET /training-plans/:id`: scoped detail.
- `POST /training-plans`: create a draft with `hotelId`, `departmentId`, `topic`, `trainingDate` (YYYY-MM-DD), `trainingTime` (HH:mm, Riyadh), `trainer`, and optional `sopReference`.
- `PATCH /training-plans/:id`: edit draft fields; include the current `version`.
- `POST /training-plans/:id/publish` and `/cancel`: send `{ "version": 1 }`; operations use a transaction, a row lock and optimistic version checking. Conflict returns 409. Publication stores UTC timestamp and user; cancellation also records actor and time. An audit-log entry is written in the same transaction.

All responses use `{data: ...}`. `status` is the stored workflow state (`draft`, `published`, `cancelled`); `state` is calculated at read time as `draft`, `scheduled`, `overdue`, `completed`, or `cancelled`. Without a completion timestamp, a published plan becomes overdue immediately after its scheduled local date and time; no duration or grace period is invented. Time is interpreted in `Asia/Riyadh` (+03:00); stored event timestamps are UTC. `completedAt` is reserved for future S07 execution-report integration and cannot be set through S06 routes. No completion API or S07 business rules are implemented.

## Authorization and provisional policy

Both `training.plan.read` and `training.plan.manage` are new permissions. Additive migration `1774000000000-TrainingPlans` adds the table and permissions without changing existing records; the idempotent seed also grants these permissions to the same existing roles on fresh installations. Provisional grants are intentionally narrow: `admin` and `trainer` can read/manage within authorized hotels; `quality` can read published plans within authorized hotels; `hklead` and `maintlead` can read previously published plans for their own department and assigned hotels. Users without a department have no department-scoped results. Other roles receive no new grant. Existing global scope applies only as permitted by the authentication guard. A department user cannot see a draft, including a draft cancelled before publication. Managers cannot mutate outside their hotel scope. Editing is restricted to drafts; published plans can be cancelled but completed plans cannot.

The handoff `D:/emmar/HANDOFF-PHASE01B.md` references `hqi-frontend/docs/phase01b/PHASE01B_DECISIONS.md`, implementation, database and API contract files, but that directory was absent from the supplied workspace at implementation time. Therefore exact 01B LITE V2 field names, role matrix, published-plan editing, overdue cutoff and S07 completion rules are **not verified**. The above least-privilege grants and draft-only editing are provisional and must be reconciled with the missing approved documents before production. No new roles are created. The migration is intentionally not automatically reversible: rollback must explicitly preserve records and independently granted permissions.

## Verification

Run `npm run build` and `npm test -- --testPathPattern=training-plan`. Tests mock the repositories and transaction; they cover DTO validation, Riyadh boundaries, publication/cancellation, actor and version recording, hotel and department isolation, draft visibility and month filtering. They do not establish MySQL/MariaDB behavior, migration success, production policy approval or end-to-end integration. Migrations, seeds, browser and database-dependent tests were not run for this change.
