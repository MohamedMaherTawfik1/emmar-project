# Screens, routes and navigation

[Documentation index](README.md) · [Role rules](06-roles-and-permissions.md)

The signed-in shell uses URL fragments, not pathname-based React Router routes. `route()` checks `viewAllowed` then falls back to `firstView`; `#sopf` redirects to `#audr` with SOP state. Navigation items can be hidden by role settings and dynamically grouped. Direct fragment access remains subject to client checks ([Pages.tsx](../src/shell/Pages.tsx#L50), [nav.ts](../src/core/nav.ts#L28)).

| Screen | Route | Component | Purpose / details | Authentication |
|---|---|---|---|---|
| [Glossary](modules/gloss.md) | `#gloss` | [`GlossaryView`](../src/views/GlossaryView.tsx) | terms, definitions and related navigation | signed-in or demo; dynamic role gate |
| [Suppliers](modules/suppliers.md) | `#suppliers` | [`SuppliersView`](../src/views/SuppliersView.tsx) | supplier evaluations and criteria | signed-in or demo; dynamic role gate |
| [Published reports](modules/pubrep.md) | `#pubrep` | [`PubReportsView`](../src/views/PubReportsView.tsx) | approved reports and visibility | signed-in or demo; dynamic role gate |
| [Maintenance](modules/maint.md) | `#maint` | [`MaintenanceView`](../src/views/MaintenanceView.tsx) | work orders and repair status | signed-in or demo; dynamic role gate |
| [Observation walks](modules/walks.md) | `#walks` | [`WalksView`](../src/views/WalksView.tsx) | field observations, evidence and department replies | signed-in or demo; dynamic role gate |
| [Training reports](modules/trrep.md) | `#trrep` | [`TrainingReportView`](../src/views/TrainingReportView.tsx) | training and SOP report exports | signed-in or demo; dynamic role gate |
| [Round schedules](modules/plan.md) | `#plan` | [`PlanView`](../src/views/PlanView.tsx) | scheduled rounds and assignments | signed-in or demo; dynamic role gate |
| [Documents and procedures](modules/docs.md) | `#docs` | [`DocsView`](../src/views/DocsView.tsx) | controlled documents and SOP files | signed-in or demo; dynamic role gate |
| [Compliance and risks](modules/comp.md) | `#comp` | [`ComplianceView`](../src/views/ComplianceView.tsx) | licences, checks and risk tracking | signed-in or demo; dynamic role gate |
| [AI center](modules/aic.md) | `#aic` | [`AiCenterView`](../src/views/AiCenterView.tsx) | agents, analysis and pilot controls | signed-in or demo; dynamic role gate |
| [Guest messaging](modules/msgs.md) | `#msgs` | [`MessagesView`](../src/views/MessagesView.tsx) | guest messaging jobs and templates | signed-in or demo; dynamic role gate |
| [Department SOP reports](modules/sopr.md) | `#sopr` | [`SopReportsView`](../src/views/SopReportsView.tsx) | department training plans and reports | signed-in or demo; dynamic role gate |
| [Employee training files](modules/trfile.md) | `#trfile` | [`TrainingFilesView`](../src/views/TrainingFilesView.tsx) | employee training history and paths | signed-in or demo; dynamic role gate |
| [Corrective actions](modules/capa.md) | `#capa` | [`CapaView`](../src/views/CapaView.tsx) | corrective action lifecycle and escalation | signed-in or demo; dynamic role gate |
| [Root cause analysis](modules/rca.md) | `#rca` | [`RcaView`](../src/views/RcaView.tsx) | root causes, follow-up and closure | signed-in or demo; dynamic role gate |
| [Courtesy calls](modules/calls.md) | `#calls` | [`CallsView`](../src/views/CallsView.tsx) | courtesy call records and exports | signed-in or demo; dynamic role gate |
| [Incidents and lost property](modules/incidents.md) | `#incidents` | [`IncidentsView`](../src/views/IncidentsView.tsx) | incidents and lost-property records | signed-in or demo; dynamic role gate |
| [Department follow-up](modules/deptf.md) | `#deptf` | [`DeptView`](../src/views/DeptView.tsx) | department-specific observations and replies | signed-in or demo; dynamic role gate |
| [KPIs](modules/kpi.md) | `#kpi` | [`KpiView`](../src/views/KpiView.tsx) | monthly measurements and comparisons | signed-in or demo; dynamic role gate |
| [Guest complaints](modules/complaints.md) | `#complaints` | [`ComplaintsView`](../src/views/ComplaintsView.tsx) | complaint intake, SLA and resolution | signed-in or demo; dynamic role gate |
| [External complaints](modules/ext.md) | `#ext` | [`ExtComplaintsView`](../src/views/ExtComplaintsView.tsx) | authority complaints and forwarding | signed-in or demo; dynamic role gate |
| [Guest voice](modules/guest.md) | `#guest` | [`GuestView`](../src/views/GuestView.tsx) | guest surveys, NPS and QR links | signed-in or demo; dynamic role gate |
| [Day closing](modules/close.md) | `#close` | [`CloseDayView`](../src/views/CloseDayView.tsx) | daily checklists, priorities and closeout | signed-in or demo; dynamic role gate |
| [Reports](modules/reports.md) | `#reports` | [`ReportsView`](../src/views/ReportsView.tsx) | operational and management reports | signed-in or demo; dynamic role gate |
| [Training](modules/training.md) | `#training` | [`TrainingView`](../src/views/TrainingView.tsx) | training sessions, agreements and paths | signed-in or demo; dynamic role gate |
| [Audit rounds](modules/audr.md) | `#audr` | [`AuditRoundsView`](../src/views/AuditRoundsView.tsx) | audit and SOP rounds | signed-in or demo; dynamic role gate |
| [Field inspections](modules/rounds.md) | `#rounds` | [`RoundsView`](../src/views/RoundsView.tsx) | inspection forms, runs and reports | signed-in or demo; dynamic role gate |
| [Today](modules/today.md) | `#today` | [`TodayView`](../src/views/TodayView.tsx) | personal daily tasks and schedule | signed-in or demo; dynamic role gate |
| [My dashboard](modules/home.md) | `#home` | [`HomeView`](../src/views/HomeView.tsx) | role-dependent operational overview | signed-in or demo; dynamic role gate |
| [Reviews](modules/reviews.md) | `#reviews` | [`ReviewsView`](../src/views/ReviewsView.tsx) | reviews, responses and platform readings | signed-in or demo; dynamic role gate |
| [Account and settings](modules/account.md) | `#account` | [`AccountView`](../src/views/AccountView.tsx) | personal account, roles, hotels and settings | signed-in or demo; dynamic role gate |

## Other startup modes

| Screen | URL / condition | Source / access |
|---|---|---|
| Sign-in, forgotten password, first-owner and missing configuration | application root with no active session | [Shell](../src/shell/Shell.tsx), [signin](../src/core/signin.ts) |
| Guest complaint | `?g=c&h=…&n=…` | anonymous form, [reviews](../src/core/reviews.ts#L512) |
| Guest survey | `?g=s&h=…&n=…` | anonymous form, [reviews](../src/core/reviews.ts#L512) |
| Guest review links | `?g=r&h=…&n=…` | public, [reviews](../src/core/reviews.ts#L512) |
| Department walk reply | `?w=<32 hex>` (optional `v`) | token-link, [rounds](../src/core/rounds.ts#L994) |
| Shared walk video | `?avt=<32 hex>&vi=…` | token-link, [rounds](../src/core/rounds.ts#L997) |
| SOP legacy compatibility | `#sopf` | redirects to `#audr`; no dedicated `reactViews` entry |

There are 31 registered authenticated/demo screen keys and six additional public/auth startup modes listed above; these are code-path counts, not a count of every tab, dialog or URL parameter combination. Navigation changes by role, current account, hidden pages and state; source alone does not establish that every key is reachable by every role. Modal forms, actions and dependencies are indexed in each [screen guide](modules/README.md).
