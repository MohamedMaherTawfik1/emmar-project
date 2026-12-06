# Roles and permissions

[Documentation index](README.md) · [Modules](modules/README.md)

Defaults are source definitions, not an exhaustive deployed authorization matrix. `settings/roles` may rename, hide, add custom roles or override use/view permissions; legacy migrations can augment defaults. `can()` checks use, `canSee()` includes view-only; `ACT_PERM`, route checks, ownership, assigned hotels, department and delegation further constrain actions. Admin `can` returns true but its route is restricted to account; do not infer data access solely from its `ALL_P` definition ([accounts](../src/core/accounts.ts#L52), [accounts](../src/core/accounts.ts#L108), [nav](../src/core/nav.ts#L67)).

| Built-in role key | Name | Default permissions / qualification |
|---|---|---|
| `admin` | System administrator | all via can(), account/settings-only navigation |
| `quality` | Quality manager | all except users, hotels, fo by default |
| `manager` | Hotel manager | kpi, complaints, reviews, capa, rounds, audr, rca, maint, guest, incidents, suppliers |
| `reception` | Field staff | complaints, reviews, rounds, reports, incidents |
| `fodesk` | Front desk | complaints |
| `inspector` | Room inspector | rounds |
| `maintlead` | Maintenance lead | reply, soprep; engineering department |
| `hklead` | Housekeeping lead | reply, soprep; housekeeping department |
| `trainer` | Training manager | training, docs, sop, audr |
| `guestrel` | Guest relations | day, complaints, reviews |
| `afom` | Assistant front office manager | day, kpi, complaints, reviews, fo |
| `opsmgr` | Operations manager | kpi; published reports views |
| `roomsmgr` | Rooms division manager | kpi; published reports views |
| `viewer` | Read-only | kpi |

Permission keys include `day`, `kpi`, `complaints`, `fo`, `reviews`, `capa`, `rounds`, `audr`, `sop`, `checklists`, `rca`, `training`, `maint`, `guest`, `docs`, `reports`, `incidents`, `suppliers`, `hotels`, `users`, `reply`, `soprep` ([accounts](../src/core/accounts.ts#L26)). Hotel restrictions applied client-side are not a security boundary; Firebase rules and Worker authorization are not present in this repository and remain unverified. `scoped()` returns all loaded records when `MYHOTELS` is empty ([session](../src/core/session.ts#L356)), making server enforcement essential. Reception/inspector ownership and departmental special handling require source-level conditions in addition to the table.
