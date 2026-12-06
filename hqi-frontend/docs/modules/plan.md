# Round schedules

[Documentation index](../README.md) · [Module index](README.md) · [Routes](../04-routes-and-navigation.md) · [Roles](../06-roles-and-permissions.md)

## Purpose and entry

The `plan` screen supports scheduled rounds and assignments. It is registered at `#plan` ([src/views/index.ts:48](../../src/views/index.ts#L48)) and rendered by [src/views/PlanView.tsx:1](../../src/views/PlanView.tsx#L1). The router uses hash navigation; this screen is authenticated except when opened as part of a separate public guest/token flow. Access is decided by `viewAllowed`, configurable role settings, and any explicit checks below; it is not proof of server authorization. See [role matrix](../06-roles-and-permissions.md).

## Observed functionality

Navigate months, add or open a scheduled round, and start assigned work. Schedule dates, checklist, assignee and completion state are consumed by round helpers.

## Components and data

- Core implementation: [src/core/rounds.ts:1](../../src/core/rounds.ts#L1) and delegated events in [src/core/main.ts:1](../../src/core/main.ts#L1).
- Shared components directly imported: `Act`, `Icon`, `PageHeader`, `gloss`; helper calls may render additional shared or legacy markup.
- Direct in-memory collection references in the view: `schedules`. `S` is the client-scoped view; `RAW` is the loaded source.
- Explicit view-level `can`/`canSee` checks: none detected by the literal-call scan; routing and delegated actions may apply additional checks.
- Data sources, error behavior, and demo semantics are shared with [providers](../09-data-providers-and-demo-mode.md); no external service was verified.

## Actions and workflow

Static `data-act`/`Act` values directly present in this screen: `plan-m`, `sch-new`, `sch-open`. They are delegated through `src/core/main.ts`; dynamic action names and child-component actions are not fully captured by this list. Review the core implementation for validation, status transitions and writes before relying on an action. The related flow and data can affect other modules; see [business workflows](../10-business-workflows.md) and [data models](../07-data-models.md).

## Forms and dialogs

Related modal source: [src/modals/PlanModals.tsx:1](../../src/modals/PlanModals.tsx#L1). The table lists statically identifiable fields in those files; a shared modal file may serve multiple screens. `required` below means the HTML attribute is present, not a complete list of JavaScript validation.

| Field identifier | Input | HTML required | maxLength | Source |
|---|---|---|---|---|
| `w_h` | select | not marked required | not declared | [src/modals/PlanModals.tsx:29](../../src/modals/PlanModals.tsx#L29) |
| `w_l` | input | required | not declared | [src/modals/PlanModals.tsx:30](../../src/modals/PlanModals.tsx#L30) |
| `w_i` | textarea | required | not declared | [src/modals/PlanModals.tsx:31](../../src/modals/PlanModals.tsx#L31) |
| `w_c` | select | not marked required | not declared | [src/modals/PlanModals.tsx:32](../../src/modals/PlanModals.tsx#L32) |
| `w_p` | select | not marked required | not declared | [src/modals/PlanModals.tsx:33](../../src/modals/PlanModals.tsx#L33) |
| `w_a` | input | not marked required | not declared | [src/modals/PlanModals.tsx:34](../../src/modals/PlanModals.tsx#L34) |
| `w_s` | select | not marked required | not declared | [src/modals/PlanModals.tsx:35](../../src/modals/PlanModals.tsx#L35) |
| `w_n` | input | not marked required | not declared | [src/modals/PlanModals.tsx:36](../../src/modals/PlanModals.tsx#L36) |
| `s_d` | date | required | not declared | [src/modals/PlanModals.tsx:55](../../src/modals/PlanModals.tsx#L55) |
| `s_h` | select | not marked required | not declared | [src/modals/PlanModals.tsx:56](../../src/modals/PlanModals.tsx#L56) |
| `s_c` | select | required | not declared | [src/modals/PlanModals.tsx:57](../../src/modals/PlanModals.tsx#L57) |
| `s_dp` | select | not marked required | not declared | [src/modals/PlanModals.tsx:58](../../src/modals/PlanModals.tsx#L58) |
| `s_a` | select | not marked required | not declared | [src/modals/PlanModals.tsx:60](../../src/modals/PlanModals.tsx#L60) |
| `s_an` | input | not marked required | not declared | [src/modals/PlanModals.tsx:61](../../src/modals/PlanModals.tsx#L61) |
| `s_r` | select | not marked required | not declared | [src/modals/PlanModals.tsx:62](../../src/modals/PlanModals.tsx#L62) |
| `s_n` | input | not marked required | not declared | [src/modals/PlanModals.tsx:63](../../src/modals/PlanModals.tsx#L63) |
| `t_t` | input | required | 120 | [src/modals/PlanModals.tsx:119](../../src/modals/PlanModals.tsx#L119) |
| `t_f` | select | not marked required | not declared | [src/modals/PlanModals.tsx:120](../../src/modals/PlanModals.tsx#L120) |
| `t_wd` | select | not marked required | not declared | [src/modals/PlanModals.tsx:121](../../src/modals/PlanModals.tsx#L121) |
| `t_md` | select | not marked required | not declared | [src/modals/PlanModals.tsx:122](../../src/modals/PlanModals.tsx#L122) |
| `t_ym` | select | not marked required | not declared | [src/modals/PlanModals.tsx:123](../../src/modals/PlanModals.tsx#L123) |
| `t_yd` | number | not marked required | not declared | [src/modals/PlanModals.tsx:124](../../src/modals/PlanModals.tsx#L124) |
| `t_dt` | date | not marked required | not declared | [src/modals/PlanModals.tsx:125](../../src/modals/PlanModals.tsx#L125) |
| `t_tm` | time | not marked required | not declared | [src/modals/PlanModals.tsx:126](../../src/modals/PlanModals.tsx#L126) |
| `t_te` | time | not marked required | not declared | [src/modals/PlanModals.tsx:127](../../src/modals/PlanModals.tsx#L127) |
| `t_go` | select | not marked required | not declared | [src/modals/PlanModals.tsx:128](../../src/modals/PlanModals.tsx#L128) |
| `t_n` | input | not marked required | 160 | [src/modals/PlanModals.tsx:129](../../src/modals/PlanModals.tsx#L129) |
| `gw_f` | date | not marked required | not declared | [src/modals/PlanModals.tsx:145](../../src/modals/PlanModals.tsx#L145) |
| `gw_t` | date | not marked required | not declared | [src/modals/PlanModals.tsx:145](../../src/modals/PlanModals.tsx#L145) |
| `gw_cf` | date | not marked required | not declared | [src/modals/PlanModals.tsx:146](../../src/modals/PlanModals.tsx#L146) |
| `gw_ct` | date | not marked required | not declared | [src/modals/PlanModals.tsx:146](../../src/modals/PlanModals.tsx#L146) |
| `gw_h` | select | not marked required | not declared | [src/modals/PlanModals.tsx:148](../../src/modals/PlanModals.tsx#L148) |
| `gw_be` | input | not marked required | not declared | [src/modals/PlanModals.tsx:149](../../src/modals/PlanModals.tsx#L149) |
| `rd_d` | date | not marked required | not declared | [src/modals/PlanModals.tsx:162](../../src/modals/PlanModals.tsx#L162) |
| `rd_h` | select | not marked required | not declared | [src/modals/PlanModals.tsx:163](../../src/modals/PlanModals.tsx#L163) |
| `mr_m` | select | not marked required | not declared | [src/modals/PlanModals.tsx:178](../../src/modals/PlanModals.tsx#L178) |
| `mr_bn` | input | not marked required | 80 | [src/modals/PlanModals.tsx:179](../../src/modals/PlanModals.tsx#L179) |
| `mr_be` | input | not marked required | not declared | [src/modals/PlanModals.tsx:180](../../src/modals/PlanModals.tsx#L180) |
| `mr_auto` | checkbox | not marked required | not declared | [src/modals/PlanModals.tsx:181](../../src/modals/PlanModals.tsx#L181) |
| `mr_wauto` | checkbox | not marked required | not declared | [src/modals/PlanModals.tsx:182](../../src/modals/PlanModals.tsx#L182) |
| `pub_n` | textarea | not marked required | not declared | [src/modals/PlanModals.tsx:198](../../src/modals/PlanModals.tsx#L198) |
| `sp_n` | input | required | 80 | [src/modals/PlanModals.tsx:211](../../src/modals/PlanModals.tsx#L211) |
| `sp_c` | select | not marked required | not declared | [src/modals/PlanModals.tsx:212](../../src/modals/PlanModals.tsx#L212) |
| `sp_ct` | input | not marked required | 140 | [src/modals/PlanModals.tsx:213](../../src/modals/PlanModals.tsx#L213) |
| `se_d` | date | not marked required | not declared | [src/modals/PlanModals.tsx:226](../../src/modals/PlanModals.tsx#L226) |
| `se_h` | select | not marked required | not declared | [src/modals/PlanModals.tsx:226](../../src/modals/PlanModals.tsx#L226) |
| `se_n` | textarea | not marked required | not declared | [src/modals/PlanModals.tsx:228](../../src/modals/PlanModals.tsx#L228) |

## Limitations

This document records source-level behavior; individual journeys, actual provider authorization, saves, external notifications and production data were not runtime-verified. Demo writes are in-memory only after initialization, with the separate Firebase demo-gate caveat described in [demo mode](../09-data-providers-and-demo-mode.md). Form tables are an index, not a substitute for validation in core handlers.

## Action dispatch references

- `plan-m` → [dispatcher](../../src/core/main.ts#L577).
- `sch-new` → [dispatcher](../../src/core/main.ts#L566).
- `sch-open` → [dispatcher](../../src/core/main.ts#L574).
