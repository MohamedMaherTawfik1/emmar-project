# Field inspections

[Documentation index](../README.md) · [Module index](README.md) · [Routes](../04-routes-and-navigation.md) · [Roles](../06-roles-and-permissions.md)

## Purpose and entry

The `rounds` screen supports inspection forms, runs and reports. It is registered at `#rounds` ([src/views/index.ts:68](../../src/views/index.ts#L68)) and rendered by [src/views/RoundsView.tsx:1](../../src/views/RoundsView.tsx#L1). The router uses hash navigation; this screen is authenticated except when opened as part of a separate public guest/token flow. Access is decided by `viewAllowed`, configurable role settings, and any explicit checks below; it is not proof of server authorization. See [role matrix](../06-roles-and-permissions.md).

## Observed functionality

Select a hotel, checklist and role, start a run, answer items and view/export a report. Non-compliant answers can create linked corrective actions; item evidence and department/due fields are saved separately. Inspector/field-staff ownership and restricted forms affect access.

## Components and data

- Core implementation: [src/core/rounds.ts:1](../../src/core/rounds.ts#L1) and delegated events in [src/core/main.ts:1](../../src/core/main.ts#L1).
- Shared components directly imported: `Act`, `Icon`, `PageHeader`, `Mix`, `Runs`, `gloss`; helper calls may render additional shared or legacy markup.
- Direct in-memory collection references in the view: `audits`, `checklists`. `S` is the client-scoped view; `RAW` is the loaded source.
- Explicit view-level `can`/`canSee` checks: `checklists`, `rounds`, `sop`.
- Data sources, error behavior, and demo semantics are shared with [providers](../09-data-providers-and-demo-mode.md); no external service was verified.

## Actions and workflow

Static `data-act`/`Act` values directly present in this screen: `au-del-all`, `cl-edit`, `cl-new`, `open-audit`, `pf-fold`, `pf-xlsx`, `pick-arch`, `pick-cl`, `pick-h`, `pick-role`, `start-audit`. They are delegated through `src/core/main.ts`; dynamic action names and child-component actions are not fully captured by this list. Review the core implementation for validation, status transitions and writes before relying on an action. The related flow and data can affect other modules; see [business workflows](../10-business-workflows.md) and [data models](../07-data-models.md).

## Forms and dialogs

Related modal source: [src/modals/WalkModals.tsx:1](../../src/modals/WalkModals.tsx#L1). The table lists statically identifiable fields in those files; a shared modal file may serve multiple screens. `required` below means the HTML attribute is present, not a complete list of JavaScript validation.

| Field identifier | Input | HTML required | maxLength | Source |
|---|---|---|---|---|
| `wf_f` | file | not marked required | not declared | [src/modals/WalkModals.tsx:38](../../src/modals/WalkModals.tsx#L38) |
| `wf_v` | file | not marked required | not declared | [src/modals/WalkModals.tsx:40](../../src/modals/WalkModals.tsx#L40) |
| `wf_d` | input | required | 200 | [src/modals/WalkModals.tsx:41](../../src/modals/WalkModals.tsx#L41) |
| `wf_r` | input | not marked required | 8 | [src/modals/WalkModals.tsx:42](../../src/modals/WalkModals.tsx#L42) |
| `wf_p` | select | not marked required | not declared | [src/modals/WalkModals.tsx:43](../../src/modals/WalkModals.tsx#L43) |
| `wf_pl` | input | not marked required | 120 | [src/modals/WalkModals.tsx:44](../../src/modals/WalkModals.tsx#L44) |
| `wf_a` | select | not marked required | not declared | [src/modals/WalkModals.tsx:45](../../src/modals/WalkModals.tsx#L45) |
| `wf_t` | select | not marked required | not declared | [src/modals/WalkModals.tsx:46](../../src/modals/WalkModals.tsx#L46) |
| `wf_dp` | select | not marked required | not declared | [src/modals/WalkModals.tsx:47](../../src/modals/WalkModals.tsx#L47) |
| `wf_dk` | select | not marked required | not declared | [src/modals/WalkModals.tsx:48](../../src/modals/WalkModals.tsx#L48) |
| `wf_du` | date | not marked required | not declared | [src/modals/WalkModals.tsx:49](../../src/modals/WalkModals.tsx#L49) |
| `wn_h` | select | not marked required | not declared | [src/modals/WalkModals.tsx:64](../../src/modals/WalkModals.tsx#L64) |
| `wn_d` | date | not marked required | not declared | [src/modals/WalkModals.tsx:65](../../src/modals/WalkModals.tsx#L65) |
| `wn_t` | input | required | 120 | [src/modals/WalkModals.tsx:66](../../src/modals/WalkModals.tsx#L66) |
| `ai_all` | checkbox | not marked required | not declared | [src/modals/WalkModals.tsx:94](../../src/modals/WalkModals.tsx#L94) |
| `k_r` | input | not marked required | 10 | [src/modals/WalkModals.tsx:114](../../src/modals/WalkModals.tsx#L114) |
| `k_g` | input | not marked required | 80 | [src/modals/WalkModals.tsx:115](../../src/modals/WalkModals.tsx#L115) |
| `k_id` | input | not marked required | 30 | [src/modals/WalkModals.tsx:116](../../src/modals/WalkModals.tsx#L116) |
| `k_dp` | date | not marked required | not declared | [src/modals/WalkModals.tsx:117](../../src/modals/WalkModals.tsx#L117) |
| `k_s` | select | not marked required | not declared | [src/modals/WalkModals.tsx:118](../../src/modals/WalkModals.tsx#L118) |
| `k_h` | select | not marked required | not declared | [src/modals/WalkModals.tsx:119](../../src/modals/WalkModals.tsx#L119) |
| `k_d` | date | not marked required | not declared | [src/modals/WalkModals.tsx:120](../../src/modals/WalkModals.tsx#L120) |
| `k_t` | time | not marked required | not declared | [src/modals/WalkModals.tsx:120](../../src/modals/WalkModals.tsx#L120) |
| `k_na` | checkbox | not marked required | not declared | [src/modals/WalkModals.tsx:123](../../src/modals/WalkModals.tsx#L123) |
| `k_c` | textarea | not marked required | 600 | [src/modals/WalkModals.tsx:125](../../src/modals/WalkModals.tsx#L125) |
| `k_st` | input | not marked required | 60 | [src/modals/WalkModals.tsx:129](../../src/modals/WalkModals.tsx#L129) |
| `k_a` | input | not marked required | 200 | [src/modals/WalkModals.tsx:130](../../src/modals/WalkModals.tsx#L130) |
| `k_ft` | time | not marked required | not declared | [src/modals/WalkModals.tsx:131](../../src/modals/WalkModals.tsx#L131) |
| `k_fn` | input | not marked required | 200 | [src/modals/WalkModals.tsx:132](../../src/modals/WalkModals.tsx#L132) |
| `k_n` | input | not marked required | 300 | [src/modals/WalkModals.tsx:136](../../src/modals/WalkModals.tsx#L136) |
| `cw_w` | select | not marked required | not declared | [src/modals/WalkModals.tsx:151](../../src/modals/WalkModals.tsx#L151) |
| `cw_h` | select | not marked required | not declared | [src/modals/WalkModals.tsx:152](../../src/modals/WalkModals.tsx#L152) |
| `cw_be` | input | not marked required | not declared | [src/modals/WalkModals.tsx:153](../../src/modals/WalkModals.tsx#L153) |
| `cm_w` | date | required | not declared | [src/modals/WalkModals.tsx:168](../../src/modals/WalkModals.tsx#L168) |
| `cm_f` | file | not marked required | not declared | [src/modals/WalkModals.tsx:170](../../src/modals/WalkModals.tsx#L170) |
| `cm_n` | number | required | not declared | [src/modals/WalkModals.tsx:172](../../src/modals/WalkModals.tsx#L172) |
| `cm_d` | number | not marked required | not declared | [src/modals/WalkModals.tsx:173](../../src/modals/WalkModals.tsx#L173) |
| `cm_o` | number | not marked required | not declared | [src/modals/WalkModals.tsx:174](../../src/modals/WalkModals.tsx#L174) |
| `cm_s` | number | not marked required | not declared | [src/modals/WalkModals.tsx:177](../../src/modals/WalkModals.tsx#L177) |
| `cm_sn` | number | not marked required | not declared | [src/modals/WalkModals.tsx:178](../../src/modals/WalkModals.tsx#L178) |
| `bf_h` | select | not marked required | not declared | [src/modals/WalkModals.tsx:226](../../src/modals/WalkModals.tsx#L226) |
| `bf_d` | date | not marked required | not declared | [src/modals/WalkModals.tsx:227](../../src/modals/WalkModals.tsx#L227) |
| `bf_n` | input | not marked required | 40 | [src/modals/WalkModals.tsx:228](../../src/modals/WalkModals.tsx#L228) |
| `ih_h` | select | not marked required | not declared | [src/modals/WalkModals.tsx:242](../../src/modals/WalkModals.tsx#L242) |
| `ih_f` | file | not marked required | not declared | [src/modals/WalkModals.tsx:243](../../src/modals/WalkModals.tsx#L243) |
| `ih_sc` | checkbox | not marked required | not declared | [src/modals/WalkModals.tsx:245](../../src/modals/WalkModals.tsx#L245) |
| `ie_r` | input | not marked required | 10 | [src/modals/WalkModals.tsx:256](../../src/modals/WalkModals.tsx#L256) |
| `ie_id` | input | not marked required | 30 | [src/modals/WalkModals.tsx:257](../../src/modals/WalkModals.tsx#L257) |
| `ie_g` | input | not marked required | 80 | [src/modals/WalkModals.tsx:258](../../src/modals/WalkModals.tsx#L258) |
| `ie_p` | input | not marked required | not declared | [src/modals/WalkModals.tsx:259](../../src/modals/WalkModals.tsx#L259) |
| `ie_s` | input | not marked required | 40 | [src/modals/WalkModals.tsx:260](../../src/modals/WalkModals.tsx#L260) |
| `ie_ad` | date | not marked required | not declared | [src/modals/WalkModals.tsx:261](../../src/modals/WalkModals.tsx#L261) |
| `ie_dd` | date | not marked required | not declared | [src/modals/WalkModals.tsx:262](../../src/modals/WalkModals.tsx#L262) |

## Limitations

This document records source-level behavior; individual journeys, actual provider authorization, saves, external notifications and production data were not runtime-verified. Demo writes are in-memory only after initialization, with the separate Firebase demo-gate caveat described in [demo mode](../09-data-providers-and-demo-mode.md). Form tables are an index, not a substitute for validation in core handlers.

## Action dispatch references

- `au-del-all` → [dispatcher](../../src/core/main.ts#L596).
- `cl-edit` → [dispatcher](../../src/core/main.ts#L687).
- `cl-new` → [dispatcher](../../src/core/main.ts#L688).
- `open-audit` → [dispatcher](../../src/core/main.ts#L690).
- `pf-fold` → [dispatcher](../../src/core/main.ts#L291).
- `pf-xlsx` → [dispatcher](../../src/core/main.ts#L292).
- `pick-arch` → [dispatcher](../../src/core/main.ts#L742).
- `pick-cl` → [dispatcher](../../src/core/main.ts#L686).
- `pick-h` → [dispatcher](../../src/core/main.ts#L684).
- `pick-role` → [dispatcher](../../src/core/main.ts#L685).
- `start-audit` → [dispatcher](../../src/core/main.ts#L689).

## Client data types

[`Audit`](../07-data-models.md#audit). These are view-level types; optional markers do not establish server validation.
