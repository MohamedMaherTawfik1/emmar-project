# Roles, permissions and isolation matrix

[Planning index](README.md) · [Frontend defaults](../06-roles-and-permissions.md) · [Open decisions](11-OPEN-QUESTIONS-AND-RISKS.md)

[Required] PDF pp.6–7; all rules must be enforced server-side. Table describes approved minimum role intent, **not unconditional grants**. Every row additionally requires an active account, per-action capability, hotel assignment and object relationship. Read/write per operation is specified in [API contracts](07-API-CONTRACTS.md). Cross-hotel access is denied even if an ID is guessed; explicit global scope is configured for authorized `admin`/`quality`, not inferred from an empty hotel array. `mustChange` limits access to self identity/password/logout.

| Principal | Classification | Screens / read scope | Actions and sensitive boundaries |
|---|---|---|---|
| `admin` | Shared foundation | Account/settings; configured global administration | manage users/hotels/roles, audit and files through policy; no routine operational complaint closure (PDF p.6) |
| `quality` | Partial | scoped complaints, inspections, walks, CAPA, reviews, KPI/reports | permitted quality workflows, sampling and separate corrective-action verification; no reception substitution for complaint closure without approval |
| `manager` | Partial | assigned hotel operations/KPIs | scoped allowed operational actions; no blanket close or other-hotel attachment |
| `fodesk` | Partial | assigned hotel complaints/QR | intake, act and close as authorized reception; no KPI/report privilege by role alone |
| `afom` | Partial | assigned hotel complaints, reviews, permitted KPI | front-desk visibility and first escalation; no substitute closure without approval |
| `reception` | Partial | assigned hotel field rounds and permitted complaint/review views | own inspection/evidence; complaint closure only if approved as reception under OQ-05 |
| `inspector` | Partial | assigned hotel, only room checklists and own runs | answer own run, evidence and approved own automatic CAPA closure; no complaint/review access |
| `maintlead` | Partial | own hotel and engineering/maintenance department | only permitted reply fields; in progress + ETA, done + evidence; no CAPA closure |
| `hklead` | Partial | own hotel and housekeeping department | same restricted department reply; no CAPA closure |
| `guestrel` | Partial | assigned hotel complaints and manual reviews | manual entry/follow-up where allowed, no AI/calls/extra KPI entitlement |
| `trainer` | Deferred | no Phase 01A operational privilege inferred | role may remain defined; deny deferred APIs |
| `opsmgr` | Deferred / approval | no privilege inferred from existing KPI/published reports | enable only on explicit approval |
| `roomsmgr` | Deferred / approval | same | enable only on explicit approval |
| `viewer` | Deferred / approval | no privilege inferred from existing `kpi` | enable only on explicit approval |
| Anonymous guest | Required public | own QR complaint / token-authorized status only | create allowlisted complaint; confirmation token bound to record, single response per closure; rate-limited, neutral errors |
| Department-link holder | Required public | only token-bound walk + department + hotel, permitted finding and evidence | `progress` requires ETA; `done` requires evidence per approval; no other record, closure or broad files |

## Action matrix

| Action | Required condition |
|---|---|
| Complaint read/create/edit | explicit capability + assigned hotel; preserve reception (`fo`) visibility rules where approved |
| Complaint close | approved reception role/action and hotel; deny other principals unless explicitly amended (PDF pp.3,6–7; OQ-05) |
| Complaint sampling / verification | `quality` with correct scope; sample size/method/UX pending; separate from closure |
| Inspection answer | allowed checklist + hotel + actor ownership; `inspector` restricted to room forms |
| Automatic CAPA close | allowed original inspector/round executor, linked automatic item and required after-evidence; prevent concurrent duplicate effects |
| Department reply | assigned department and hotel or unexpired restricted token; allowlist fields; no direct status close |
| CAPA verification | authorized quality actor; separate persisted verification after closure, distinct from report read and 30-day efficacy |
| Attachment | check owner record and hotel/department on every read/write; token scope when anonymous; no public storage key |
| Deferred operations | deny mutation and do not invent empty datasets or metrics as a substitute for authorization |

Frontend `can`, `canSee`, `roleViews`, `viewAllowed` and `scoped` are descriptive only ([accounts](../../src/core/accounts.ts#L108), [nav](../../src/core/nav.ts#L67)). Custom-role and hotel assignments require an approved subset policy. Public token expiry and limits in prior handoff are proposals; do not assume their business acceptance.
