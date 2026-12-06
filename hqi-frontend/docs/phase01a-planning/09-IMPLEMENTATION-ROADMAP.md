# End-to-end roadmap

[Index](README.md) · [Acceptance](10-TESTING-ACCEPTANCE-CRITERIA.md) · [Decisions](11-OPEN-QUESTIONS-AND-RISKS.md)

Estimates below are preliminary engineering person-days, not elapsed calendar time or cost: one full-stack engineer with access to QA and a stable local MySQL environment; assume approved requirements, no historical migration, existing UI retained, limited files and no external integrations. Overlap, review and approvals change duration. PDF p.9 says estimates require engineer evaluation and approval.

## S01 Foundation — 13–19 person-days
- Objective: real login, two-hotel isolation, authorized files, audit and recoverability. Dependencies: recoverable source baseline; auth/session, hosting and storage decisions.
- Backend/MySQL: NestJS configuration, identity and capability guards, migrations, users/hotels/departments, file service, audit, backup/restore; seed only approved reference data.
- Frontend: local-safe auth/data adapter and account/hotel/department flows; gate deferred modules. Security: session lifecycle, CSRF where applicable, input and file validation, policy tests.
- Acceptance: restart persistence, cross-hotel denial through direct API, protected file upload/read, backup restore and working UI. Risks: old auth coupling and unresolved role scope. Stop for approval before S02.

## S02 Guest complaints — 10–16 person-days
- Depends on S01. Implement category configuration, QR/manual intake, server timestamps/SLA, deterministic two-level escalation, authorized reception closure, guest confirmation/reopen and independent daily quality sample.
- Migrations for complaints/events/tokens/verification; bind existing screens and public route; transaction/idempotency and isolated notification mechanism. Test both hotels, token abuse, time boundaries, escalation retries, unauthorized closure and SLA parity.
- Acceptance: complete guest-to-closure-to-verification flow in UI and DB. Approvals: actual category SLA, escalation timing/channel, sampler and closure roles; no invented values.

## S03 Inspections, walks, CAPA — 16–24 person-days
- Depends on S01/S02. Preserve verified 67/144 item order and existing scoring, build snapshot/run/item persistence, observation walks, atomic failure-to-CAPA, scoped department links, evidence, authorized close and independent quality verification.
- Bind existing round, walk and department screens; private file access with scoped tokens. Test duplicate answers, concurrent writes, unauthorized department/hotel, evidence and calculation parity.
- Acceptance: complete two-hotel inspection-to-department-to-closure/verification journey. Approval: verification semantics, delivery and expiry of links, checklist source authority and duplicate/retention policy.

## S04 Reviews and Excel — 8–13 person-days
- Depends on foundation and approved review import template, duplicate key and preview policy. Implement scoped manual reviews, import preview/validation and transactional commit; add minimal UI integration with existing screen.
- Test valid, invalid and duplicate rows, replay/concurrency, permissions and existing report averages. Acceptance: persisted manual and approved import flows plus accurate report, no AI or third-party feed.

## S05 Readiness — 8–12 person-days
- Depends on approved earlier gates. Verify approved KPIs/reports against real scoped records, user journeys and accessibility; test direct API authorization, guest/link security, backup restore, performance and deployment checklist.
- Acceptance: documented evidence for both hotels, real MySQL end-to-end tests, approved transition plan for pre-existing services and stakeholder sign-off. Risks: integrations and unapproved historical conversion.

Total: 55–84 person-days, excluding approval wait, existing-data migration and production hosting work. No sprint is complete on API tests alone; each delivers frontend, backend and real MySQL.
