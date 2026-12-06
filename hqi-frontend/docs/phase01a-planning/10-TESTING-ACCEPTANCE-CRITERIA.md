# Testing and acceptance criteria

[Index](README.md) · [Roadmap](09-IMPLEMENTATION-ROADMAP.md)

[Proposed] Isolated local/test MySQL and private temporary file storage; stub email and legacy services. Configure browser/network isolation explicitly because current demo gate may contact configured Firebase ([session](../../src/core/session.ts#L47)). Never use real credentials or production records.

| Stage | Required checks / evidence |
|---|---|
| S01 | Unit capability/DTO validation; integration login/session expiry/CSRF, forced password, both hotels, department/object isolation, unauthorized upload/download, MIME/size validation, audit writes, restart persistence and tested backup+restore. Browser verifies account/hotel flow. |
| S02 | Manual and QR submission in both hotels; approved category SLA and server timestamps; fake-clock escalation first/second level and idempotency, authorized/unauthorized close, token expiry/replay, yes/no reopen, separately saved quality sample; SLA parity. |
| S03 | Compare 67/144 checklist snapshots/order and score fixtures, N/A and critical outcomes; concurrent item save and single CAPA, image/video upload and access, progress ETA / done evidence, wrong hotel/department/token, authorized owner close and independent quality verification. |
| S04 | Manual create/edit/filter; approved template and preview with valid/invalid/duplicate rows; idempotent concurrent commit, cross-hotel denial, formula parity and export. |
| S05 | Browser role journeys for 10 approved roles and both link principals; direct API negative tests; report/KPI reconciliation with database; file backup recovery, failure/retry and release smoke checks; stakeholder sign-off. |

No tests or services were executed in this planning task. Final acceptance thresholds and business-dependent fixtures require approval. Existing frontend build/typecheck results are previously reported, not independently re-run here.
