# Gap analysis

[Planning index](README.md) · [Questions](11-OPEN-QUESTIONS-AND-RISKS.md)

| Area | [Verified] frontend | [Required] PDF | Gap / approval |
|---|---|---|---|
| Identity | Firebase Auth + Worker/D1, demo stand-in ([session](../../src/core/session.ts#L130)) | independent authenticated NestJS/MySQL, isolated roles | new auth adapter; reset and OTP pending; no remote dependency in local tests |
| Isolation | UI `scoped()` and role filters; empty hotels means all ([session](../../src/core/session.ts#L356)) | server hotel, department, record/ownership isolation | explicit server policy; no automatic all-hotels for missing membership |
| Guest complaint | QR writes provider directly, category with fixed 60 SLA and client timestamps ([reviews](../../src/core/reviews.ts#L588)) | server category-specific SLA and server time | safe anonymous DTO endpoint or tightly constrained adapter; stored approved categories, no invented SLA |
| Complaint closure | generic `complaints` checks are broader | reception-only authorized closure, quality/afom not substitute without approval (PDF pp.3,6–7) | distinct server action; clarify `fodesk` versus `reception` OQ-05 |
| Escalation | current manual path, old automatic integrations | two levels scheduled server-side and deduplicated | second delay and notification delivery channel require approval OQ-01–03 |
| Complaint QA | no standalone daily sample workflow | daily quality verification (PDF p.3) | explicit minimal flow and records; sample size/method and UX approval OQ-04 |
| Inspections | 67/144 checked, answer labels/results and client CAPA writes ([rounds](../../src/core/rounds.ts#L31)) | preserve order/formulas, evidence and unique automatic CAPA | server transaction and uniqueness; independent approved master not available |
| CAPA verification | round report review and 30-day effectiveness exist | separate quality verification of remediation (PDF p.4) | implement separate approval-backed state/record; do not equate report review or 30-day check |
| Reviews | manual editor and `rvXlsx` export exist ([guests](../../src/core/guests.ts#L666), [reviews](../../src/core/reviews.ts#L420)) | approved Excel import/template, validation, preview, duplicate recognition | new limited UI + backend import; template/key/row rules approval OQ-12/13 |
| Reports | calculations and many exports run client-side on loaded windowed data | only real approved KPIs and reports | authorize complete datasets or equivalent scoped aggregates, avoid mixed fake/deferred metrics |
| Deferred modules | role lists and admin/quality can expose and invoke deferred controls | preserve code, disable production functionality | feature gating and deny writes at server; empty arrays alone can be confused with genuine zero results |

[Approval] Whether `today` task collections, checklist editing, published reports, guest reply image, room entity, complaint Excel import and SMTP/OTP are authorized is unresolved. [Prior handoff questions](../phase01a/PHASE01A_OPEN_QUESTIONS.md); PDF pp.8–9.
