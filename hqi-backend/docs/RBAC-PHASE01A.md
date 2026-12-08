# Phase 01A RBAC restoration

The role intent is documented in `hqi-frontend/docs/phase01a-planning/04-ROLES-PERMISSIONS-MATRIX.md`: each request also requires an active account, explicit capability, assigned hotel and applicable object or department restriction. This matrix does not grant deferred functions.

| Role | Effective Phase 01A scope |
|---|---|
| admin | Existing administrative grants; authorization still checks hotel/global scope. |
| quality | Explicit assigned-hotel operational read, KPI and report grants; existing quality workflow grants remain separately controlled. An existing explicitly configured quality global scope remains valid. |
| manager | Assigned hotels only: read complaints, inspections, walks, CAPA, reviews, KPIs and reports. Effective grants are restricted to these reads and self even if old database rows include writes. |
| fodesk | Front-desk complaint intake and authorized closure only where granted; no implicit KPI/report access. |
| reception | Field rounds and authorized associated actions where granted; not the front-desk role, and no implicit KPI/report access or complaint closure. |
| afom | Assigned-hotel complaint/review reads and KPI only when separately granted; no implicit report. |
| inspector | Own hotel room inspections and owned permitted corrective actions, subject to grants. |
| maintlead, hklead | Assigned hotel and department access for permitted replies; no closure. |
| guestrel | Assigned hotel manual reviews and explicitly granted complaint visibility; no implicit KPI/report. |
| trainer, opsmgr, roomsmgr, viewer | Deferred/approval roles: only explicitly granted, implemented actions; no new automatic operational rights. |

Migration `RestoreHotelReportingAccess1772000000000` is additive and idempotent, preserving existing assignments and users. It restores only the specifically requested quality/manager hotel reads and reporting permissions. It does not infer further production workflow grants or revoke existing permissions. Its rollback deliberately requires manual review because some rows can predate it. `seed` applies the same baseline; existing local feature flags remain local/test only. The server filters manager effective permissions to the explicit read-only allowlist, including on the roles display and current-user response. If the backend was already running when updated, restart it to load the new code. Each request rereads grants; no role-name-based frontend privilege is inferred.

Run `npm run test:rbac` against MySQL with permission to create a disposable test database. It tests all 14 roles, both allowed and forbidden endpoints, reporting export routes, manager read-only enforcement, and hotel isolation. Test client IPs use a proxy trusted only in the disposable test process to avoid disabling rate limiting.

Production approval remains pending for all other role actions, global quality scope assignments, reception complaint closure and deferred modules. Review any pre-existing discretionary reporting grants to other roles with the policy owner.

## Verification (2026-12-07)

- Applied the additive migration to `hqi_local`; inspected quality, manager, fodesk and reception grants without altering user records.
- RBAC integration: all 14 roles, 140 route allow/deny checks, export authorization, manager write denial despite deliberately injected legacy write grants, and cross-hotel denial passed in a disposable MySQL database.
- S02 complaint, S03 inspection, S03 CAPA and S05 reporting integration suites passed for both hotels. Backend: 35 unit tests. Frontend: 28 tests, including 14 role navigation cases. Both builds and typechecks passed.
