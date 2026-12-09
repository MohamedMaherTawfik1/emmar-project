# Phase 01B LITE V2 — implementation and verification status

## Implemented

- S06: monthly training plans with draft/publish/cancel and derived Riyadh schedule state; see `S06-TRAINING-PLANS.md`.
- S07: a single training execution report per eligible plan and atomic completion, with protected evidence; see `S07-TRAINING-REPORTS.md`.
- S08: isolated SOP audit test foundation; forcibly disabled in production. Test audit results are not included in the S09 training metrics. See `S08-SOP-AUDITS.md`.
- S09: `GET /api/v1/metrics/training` and `GET /api/v1/reports/training`, documented in Swagger. Both accept optional `month` (YYYY-MM), `hotelId`, and `departmentId`. They return `{data:{month,hotelId,departmentId,timezone,planned,completed,overdue,executionPercent,reportCount}}`.

## S09 calculation and authorization

The selected month is the planned local training date, including when a report is submitted in another month. Published plans with a publication timestamp form the eligible denominator; draft and cancelled plans are excluded. Each plan is counted once. Completed uses its completion timestamp; overdue means not completed and its scheduled date/time is strictly earlier than now in Asia/Riyadh. Execution percent is completed / eligible plans × 100, rounded to two decimals, and is null when there are no eligible plans. The report count is the number of distinct linked S07 reports for those eligible plans and is null unless the principal has `training.report.read` and the S07 report-reader role. Plans and reports must match on plan, hotel and department. The report endpoint requires both plan-read and report-read permission. Hotel and department scoping follows S06/S07; users outside their scope receive no data or a not-found response. S08 audits are never queried, including in production.

This monthly cohort and the present-state overdue/completion interpretation follow the available implementation; operational approval of the exact reporting interpretation remains outstanding. They do not introduce an official target or automated action.

## Deployment dependencies and limitations

- S09 adds no schema migration. S06 `1774000000000-TrainingPlans` and S07 `1775000000000-TrainingReports` migrations and their provisionally granted permissions must already be applied; S08 `1776000000000-SopAudits` is only needed for the separate nonproduction test feature. Their application status was not checked here. Follow the existing controlled deployment and backup procedures before applying pending migrations or seeds.
- The API-mode client needs the S09 endpoints, authenticated existing S06/S07 permissions, and access to S06/S07 tables. Directories are optional: without directory permission, IDs can be used. Home/KPI remain explicitly labelled demo data, while the S09 panel is labelled actual training data. S09 is also available on the training and authorized report screens.
- Admin/trainer/quality and department-head scopes reuse S06/S07's provisional role rules and grants. The Phase 01B decision and API documents referenced by the root handoff were absent in this workspace. Reconcile permissions, business month definition, report cohort, overdue boundary and production use with the approved matrix before deployment.
- No MySQL, browser, end-to-end, production data or migration execution was performed for S09 at the user's request. SQL compatibility, persisted data, real-user acceptance, and final production authorization remain unverified. No claim of production readiness is made.

## Local automated verification

Backend build and typecheck, frontend build and typecheck, mocked S09 tests and the existing database-independent S01–S08 unit regression suites were run locally. Backend Jest: 25 suites / 103 tests passed (including 5 focused S09 tests). Frontend Vitest: 20 files / 85 tests passed (including 4 focused S09 tests). Both builds and both typechecks passed. These checks do not replace integration tests against a separately approved database.
