# Requirements and verified source evidence

[Planning index](README.md) · [Existing frontend documentation](../README.md)

## Authority and scope

| Area | Requirement | Sprint | Authority |
|---|---|---|---|
| M00 | Two hotels; identity, permissions, tenant/department isolation, protected evidence, server audit, migrations and tested backup/restore | S01 | PDF pp.1–2, 6–7, 9 |
| M01 | Manual/QR complaints; category department/SLA; server time, two-level escalation, authorized closure, guest confirmation/reopen and daily quality sampling | S02 | PDF p.3; closure actor, timing, sample size and notification channel require approval |
| M02 | Both room checklists, evidence, existing scoring, reports and observation walks | S03 | PDF p.4 |
| M03 | Automatic corrective action, department-specific follow-up/link, evidence, closure and **separate quality verification** | S03 | PDF p.4; verify record semantics/UI awaiting approval, not replaceable automatically by round review |
| M04 | Manual reviews; Excel template/preview/validation/duplicates/import once approved | S04 | PDF p.5 |
| M05 | Existing complaint, inspection, CAPA and review KPIs/reports; no fake deferred metrics | S01–S05 | PDF pp.5, 9 |

[Verified] `src/core/accounts.ts` `BUILTIN_FORMS` has `f-room-check` 67 ordered items, scale `cd`, and `f-room-detailed` 144 items, scale `cond` ([accounts.ts:128](../../src/core/accounts.ts#L128)). SHA-256 of UTF-8 `JSON.stringify`-equivalent compact JSON with Unicode preserved for the `items` array: 67 → `1558ea9136c0bdecc4c77d8d245c7ff0b087be8aad77474e8bfe01390e02cd77`; 144 → `389009830fbf13514b4a6d6f4622f8417a7d16a8ba3ecfb4d2219512bf31cda7`. These record current content/order, not independent client approval or equality with an unavailable approved master.

[Verified] `scaleOf` maps `cd` to `all`; multiple groups can be selected, any negative label makes the item fail; `cond` provides condition labels. `calc` and reporting compute pass/(pass+fail), exclude N/A, and treat critical failures as a report verdict ([rounds.ts:31](../../src/core/rounds.ts#L31), [rounds.ts:78](../../src/core/rounds.ts#L78), [rounds.ts:301](../../src/core/rounds.ts#L301)). Verify rounding and critical behavior with fixtures before changes.

[Verified] QR currently stores `sla:60` and client-created timestamps, despite category-specific SLA requirement; `guest/c` tracks status in browser-held guest tokens ([reviews.ts:529](../../src/core/reviews.ts#L529), [reviews.ts:588](../../src/core/reviews.ts#L588)). No SLA duration or sampling rule is newly invented here. Existing review Excel export is present, while review import/preview is new ([reviews.ts:420](../../src/core/reviews.ts#L420), PDF p.5).

## Decisions and conflicts

The older [open questions](../phase01a/PHASE01A_OPEN_QUESTIONS.md) propose treating round report review/30-day effectiveness as quality verification (OQ-08); PDF p.4 explicitly says report review is not automatically a substitute. Treat an independent verification record and user-visible workflow as required; its exact action, timing and evidence need approval. PDF p.3 requires daily quality sampling, while OQ-04 suggests deferral; do not silently defer the requirement. PDF pp.6–7 say quality, `afom` and field staff do not close complaints in place of authorized reception without approval; older matrix proposes broader closure (OQ-05). Dates/timezone and imported historical semantics require confirmation.
