# Frontend integration plan

[Index](README.md) · [Screen matrix](02-SCREEN-SCOPE-MATRIX.md) · [Contracts](07-API-CONTRACTS.md)

[Proposed] Introduce explicit environment-selected local adapter without altering default live services during planning; isolated test configuration must block Firebase/Worker network access, including the demo gate (`../../src/core/session.ts:47`). Preserve existing design, React screens and deferred source. Feature gates must hide deferred actions and server must deny them; never fill production views with demo values or present deferred data as genuine zero.

| Area / sprint | Existing source and proposed change |
|---|---|
| Authentication S01 | `src/core/session.ts`, `signin.ts`, `accounts.ts`: replace production Firebase identity operations via bounded auth adapter; session restore/logout/forced password and error states. |
| Data S01 | `src/data/types.ts`, `backend.ts`, `d1.ts`, `collections.ts`: narrow adapters and source selection; remove unrestricted dynamic production writes, preserve demo in isolation; audit subscriptions, scoping and incremental synchronization. |
| Foundation S01 | `src/views/AccountView.tsx`, `src/components/AccountSections.tsx`, `SettingsForms.tsx`: bind approved user/hotel/department actions and real validation; keep branding. |
| Complaints S02 | `src/views/ComplaintsView.tsx`, `src/modals/ComplaintModals.tsx`, `src/core/complaints.ts`, `reviews.ts`, `domain.ts`: use server timestamps/category SLA, close permissions, QR and guest confirmation; introduce explicit QA sampling only after approved interaction design. |
| Inspections / CAPA S03 | `src/views/RoundsView.tsx`, `RoundRun.tsx`, `WalksView.tsx`, `CapaView.tsx`, `DeptView.tsx`; `src/core/rounds.ts`, `dept.ts`, `guests.ts`: use typed runs, atomic item/CAPA changes, scoped links/evidence and separate quality verification; preserve lists/scoring. |
| Reviews S04 | `src/views/ReviewsView.tsx`, `src/modals/ReviewModals.tsx`, `src/core/reviews.ts`: integrate manual CRUD; add template/upload/preview and duplicate resolution only after approval; keep AI/calls hidden. |
| Metrics S05 | `src/core/kpi.ts`, `reports.ts`, `src/views/KpiView.tsx`, `ReportsView.tsx`, `HomeView.tsx`: filter to actual approved records, preserve formulas and distinguish unavailable/empty. |
| Common | `src/core/main.ts`, `src/core/nav.ts`, `src/shell/Pages.tsx`, media helpers: gate deferred handlers, localized loading/error/empty states, upload and token route handling. |

All listed modifications are candidates; actual change scope follows endpoint contracts and approvals. The current generic provider uses Firestore-style client-side filtering and broad `any` records; a compatibility layer alone cannot enforce isolation. No runtime integration was tested.
