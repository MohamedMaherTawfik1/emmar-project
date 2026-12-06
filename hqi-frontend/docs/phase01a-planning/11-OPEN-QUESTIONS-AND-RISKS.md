# Open decisions and risks

[Index](README.md) · [Requirements](01-REQUIREMENTS-ANALYSIS.md) · [Prior questions](../phase01a/PHASE01A_OPEN_QUESTIONS.md)

| Decision / risk | Required before | Evidence / constraint |
|---|---|---|
| Session/password recovery, hosting, file storage, retention, backup and recovery, access and environment | S01 | PDF pp.2,8; no presumption OTP/email is approved |
| Exact role capabilities, hotel assignments, inspector scope, room string, custom role policy, deferred visibility | S01 | PDF pp.6–8; do not infer permission from frontend |
| Approved category-to-department and SLA values, two escalation delays, recipients/channel | S02 | PDF p.3 examples are not authorization to invent additional values |
| Daily quality sample size/method, result vocabulary/UI; department processing record; receptionist closure eligibility | S02 | PDF pp.3,6–7 vs prior OQ-04/05; daily sampling required |
| Existing checklist authoritative content, immutable version, score rounding, automatic CAPA numbering and correction | S03 | PDF p.4; source 67/144 lists verified, independent master not verified |
| Independent quality verification fields, allowed actor, timing; department link delivery/expiry and evidence requirements | S03 | PDF pp.4,7–8; round report review is not an automatic substitute |
| Review Excel template, permitted columns, duplicate key, preview/partial commit and reimport policy | before S04 | PDF p.5 and OQ-12/13; no invented duplicate algorithm |
| Saudi business timezone, storage and existing naive complaint timestamps; historical migration and legacy data ownership | before design freeze / launch | PDF p.8 and frontend local date arithmetic; UTC + Riyadh is proposal |
| Existing WhatsApp, daily reports, training and backup continuity | before production | PDF p.8: preserve parallel service or obtain approved transition; Phase 01A does not implement them |
| Generic `/db` or Firestore security and demo gate side effects | S01 | `src/data/d1.ts`, `src/core/session.ts:47`; server must enforce policy; offline test isolation |
| No Git repository; reported build/typecheck only, no current browser/DB integration verification | before implementation | [prior baseline](../16-testing-and-baseline.md); obtain recoverable source snapshot and version control |

Risk levels: high for authorization/isolation, migration consistency, and disruption to existing services; medium for timezone, concurrency, report parity and approval delay. Checklist/PDF and handoff describe requirements, not proof of implementation. Preserve deferred source, exclude deferred APIs/data and never fake production metrics.
