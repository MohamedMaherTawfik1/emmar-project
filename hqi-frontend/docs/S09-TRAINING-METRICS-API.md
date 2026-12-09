# S09 — actual training KPIs and basic reports

The existing Home and KPI content remains demonstrably labelled as demo. A separate **Actual training metrics** panel reads authenticated `/api/v1/metrics/training`; it also appears on the S06 plan page. Authorized readers see the same basic actual report on the report and S07 report pages through `/api/v1/reports/training`. The existing S07 report list remains the detailed report.

The client requests the Riyadh business month by default; users can filter by month, accessible hotel and department. Department heads are fixed to their assigned department. Names are loaded only when directory permissions permit, with accessible IDs as a fallback. Loading, errors, retry, no-eligible-plan percentages and unavailable report counts are distinct. Changing filters discards stale responses. S07 report submission refreshes the summary.

The backend counts only published, non-cancelled plans in the scheduled-month cohort. The percentage is null without a denominator; a missing report permission hides the report count. Report counts belong to the plan month, not necessarily the execution or submission month. No official target, audit test data, export, notification or retraining is introduced. See backend `docs/PHASE01B-COMPLETION.md` for formulas, authorization, unresolved approvals and migration prerequisites.

The real panel requires an S09-capable backend, already migrated S06/S07 tables, and existing training permissions. The Phase 01B role mappings remain provisional. Builds and mocked tests do not establish real database or browser acceptance.
