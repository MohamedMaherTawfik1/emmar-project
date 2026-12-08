# KPI restoration status — 2026-12-08

Implemented: `/metrics/kpi` exposes authorized current/previous/two-month-prior/year-prior aggregates plus current hotel breakdown, respecting existing capability and hotel isolation. The API page provides month/hotel filters, eleven cards, safe history charts and expandable formulas, a per-hotel scorecard, and removes the extra additional-records section. It displays missing sources as unavailable. Automated checks: 42 backend and 41 frontend tests; S05 integration on both hotels including KPI history and cross-hotel denial; backend/frontend build and typecheck. Browser checked English/dark, eleven cards, expandable scorecard/details and hotel selector against isolated empty fixtures.

Not complete:
- Original visual parity for the whole page, including quality gauge/domain graphics, settings panels, colors and charts; the published reference could not be opened and the local legacy `KpiView.tsx` does not contain the screenshot's six-domain score UI.
- Quality score, domain metrics, weights, target, previous score and score trend require approved weights, domain definitions, source mappings and authorized persistence. No composite score is calculated.
- Room list configuration and inspection coverage require an authorized storage model and approved room-list scope; no configuration is persisted.
- Local-only legacy target achievement, status colors, goal bars, and ranking are available in development; production activation and editable targets remain pending approved targets and ranking policy.
- Guest satisfaction recovery and KPI cards for SOP compliance, external complaints, satisfaction, daily platform readings, recurrence rate and complaints per 1,000 nights require their deferred sources and approved formulas.
- Browser verification with nonempty fixtures, Arabic/light mode, historical changes, date selector and all detail panels remains incomplete; current checks did not prove full visual parity.

Next action: obtain the authorized six-domain formulas, weights, target and room-list policy or locate an approved configuration; implement scoped configuration and score/coverage APIs with focused authorization/integration tests, then validate the complete page in both languages/themes against representative records. Do not implement deferred modules or infer their values.

## API KPI follow-up — 2026-12-08

The month input is now assembled with `Intl.formatToParts` in Riyadh time, avoiding browser-specific locale ordering. `/metrics/kpi` returns four authorized periods per hotel as well as group periods; the expandable scorecard shows the group, hotel values, previous-month changes and local-only legacy achievement thresholds. Legacy targets and ranking are active only in Vite development and are explicitly labelled as test values; production remains gated pending approval. The extra metrics-and-records section has been removed. The local API returned December data (46 complaints, 13 inspections, 28 actions and 70 reviews at the time of verification) and histories for the two requested hotels. Existing data include additional active test hotels, which remain visible to globally scoped users.

Remaining: the six-domain quality score and editable weights have not been implemented: the local legacy source available here does not contain the screenshot's six-domain formulas and mappings. Room inventory/coverage, recovery sources, deferred metrics and production targets remain unavailable. Sample seeding alternates months between hotels, so individual hotel trends have gaps. Visual browser testing against the seeded account and full bilingual/theme parity have not been verified. No production policy is approved by these local test thresholds.
