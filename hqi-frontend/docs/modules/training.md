# Training

[Documentation index](../README.md) · [Module index](README.md) · [Routes](../04-routes-and-navigation.md) · [Roles](../06-roles-and-permissions.md)

## Purpose and entry

The `training` screen supports training sessions, agreements and paths. It is registered at `#training` ([src/views/index.ts:66](../../src/views/index.ts#L66)) and rendered by [src/views/TrainingView.tsx:1](../../src/views/TrainingView.tsx#L1). The router uses hash navigation; this screen is authenticated except when opened as part of a separate public guest/token flow. Access is decided by `viewAllowed`, configurable role settings, and any explicit checks below; it is not proof of server authorization. See [role matrix](../06-roles-and-permissions.md).

## Observed functionality

Displays training records and plans, creates/edits sessions, tracks employee training, and offers agreement send/PDF actions. Departmental views may be narrower than training-manager access.

## Components and data

- Core implementation: [src/core/training.ts:1](../../src/core/training.ts#L1) and delegated events in [src/core/main.ts:1](../../src/core/main.ts#L1).
- Shared components directly imported: `Act`, `Icon`, `ListDetail`, `PageHeader`, `Runs`, `TrainingParts`, `gloss`; helper calls may render additional shared or legacy markup.
- Direct in-memory collection references in the view: `trainings`. `S` is the client-scoped view; `RAW` is the loaded source.
- Explicit view-level `can`/`canSee` checks: `training`.
- Data sources, error behavior, and demo semantics are shared with [providers](../09-data-providers-and-demo-mode.md); no external service was verified.

## Actions and workflow

Static `data-act`/`Act` values directly present in this screen: `tr-agr`, `tr-agr-pdf`, `tr-cfg`, `tr-edit`, `tr-new`, `tr-tab`. They are delegated through `src/core/main.ts`; dynamic action names and child-component actions are not fully captured by this list. Review the core implementation for validation, status transitions and writes before relying on an action. The related flow and data can affect other modules; see [business workflows](../10-business-workflows.md) and [data models](../07-data-models.md).

## Forms and dialogs

Related modal source: [src/modals/TrainingModals.tsx:1](../../src/modals/TrainingModals.tsx#L1). The table lists statically identifiable fields in those files; a shared modal file may serve multiple screens. `required` below means the HTML attribute is present, not a complete list of JavaScript validation.

| Field identifier | Input | HTML required | maxLength | Source |
|---|---|---|---|---|
| `t_s` | input | required | not declared | [src/modals/TrainingModals.tsx:35](../../src/modals/TrainingModals.tsx#L35) |
| `t_d` | date | required | not declared | [src/modals/TrainingModals.tsx:36](../../src/modals/TrainingModals.tsx#L36) |
| `t_h` | select | not marked required | not declared | [src/modals/TrainingModals.tsx:37](../../src/modals/TrainingModals.tsx#L37) |
| `t_dp` | select | not marked required | not declared | [src/modals/TrainingModals.tsx:38](../../src/modals/TrainingModals.tsx#L38) |
| `t_tr` | input | not marked required | 60 | [src/modals/TrainingModals.tsx:39](../../src/modals/TrainingModals.tsx#L39) |
| `t_me` | select | not marked required | not declared | [src/modals/TrainingModals.tsx:40](../../src/modals/TrainingModals.tsx#L40) |
| `t_m` | number | required | not declared | [src/modals/TrainingModals.tsx:41](../../src/modals/TrainingModals.tsx#L41) |
| `t_b` | number | not marked required | not declared | [src/modals/TrainingModals.tsx:44](../../src/modals/TrainingModals.tsx#L44) |
| `t_af` | number | not marked required | not declared | [src/modals/TrainingModals.tsx:45](../../src/modals/TrainingModals.tsx#L45) |
| `t_paste` | textarea | not marked required | not declared | [src/modals/TrainingModals.tsx:112](../../src/modals/TrainingModals.tsx#L112) |
| `t_agr` | checkbox | not marked required | not declared | [src/modals/TrainingModals.tsx:122](../../src/modals/TrainingModals.tsx#L122) |
| `tp_t` | input | required | 100 | [src/modals/TrainingModals.tsx:137](../../src/modals/TrainingModals.tsx#L137) |
| `tp_ref` | input | not marked required | 30 | [src/modals/TrainingModals.tsx:138](../../src/modals/TrainingModals.tsx#L138) |
| `tp_me` | select | not marked required | not declared | [src/modals/TrainingModals.tsx:139](../../src/modals/TrainingModals.tsx#L139) |
| `tp_d` | select | not marked required | not declared | [src/modals/TrainingModals.tsx:140](../../src/modals/TrainingModals.tsx#L140) |
| `tp_h` | select | not marked required | not declared | [src/modals/TrainingModals.tsx:141](../../src/modals/TrainingModals.tsx#L141) |
| `tp_dt` | date | required | not declared | [src/modals/TrainingModals.tsx:142](../../src/modals/TrainingModals.tsx#L142) |
| `tp_tm` | time | required | not declared | [src/modals/TrainingModals.tsx:143](../../src/modals/TrainingModals.tsx#L143) |
| `tp_tr` | input | not marked required | 60 | [src/modals/TrainingModals.tsx:144](../../src/modals/TrainingModals.tsx#L144) |
| `tp_du` | number | not marked required | not declared | [src/modals/TrainingModals.tsx:145](../../src/modals/TrainingModals.tsx#L145) |
| `tp_pl` | input | not marked required | 60 | [src/modals/TrainingModals.tsx:146](../../src/modals/TrainingModals.tsx#L146) |
| `tp_st` | select | not marked required | not declared | [src/modals/TrainingModals.tsx:147](../../src/modals/TrainingModals.tsx#L147) |
| `tp_n` | input | not marked required | 200 | [src/modals/TrainingModals.tsx:148](../../src/modals/TrainingModals.tsx#L148) |
| `tp_rep` | checkbox | not marked required | not declared | [src/modals/TrainingModals.tsx:149](../../src/modals/TrainingModals.tsx#L149) |
| `tpi_f` | file | required | not declared | [src/modals/TrainingModals.tsx:221](../../src/modals/TrainingModals.tsx#L221) |
| `tpi_h` | select | not marked required | not declared | [src/modals/TrainingModals.tsx:222](../../src/modals/TrainingModals.tsx#L222) |
| `tpi_r` | checkbox | not marked required | not declared | [src/modals/TrainingModals.tsx:223](../../src/modals/TrainingModals.tsx#L223) |
| `tps_m` | checkbox | not marked required | not declared | [src/modals/TrainingModals.tsx:251](../../src/modals/TrainingModals.tsx#L251) |
| `qz_d` | select | not marked required | not declared | [src/modals/TrainingModals.tsx:266](../../src/modals/TrainingModals.tsx#L266) |
| `qz_n` | select | not marked required | not declared | [src/modals/TrainingModals.tsx:266](../../src/modals/TrainingModals.tsx#L266) |
| `qz_t` | input | not marked required | 200 | [src/modals/TrainingModals.tsx:267](../../src/modals/TrainingModals.tsx#L267) |
| `dr_e` | input | required | 60 | [src/modals/TrainingModals.tsx:280](../../src/modals/TrainingModals.tsx#L280) |
| `dr_j` | input | not marked required | 60 | [src/modals/TrainingModals.tsx:280](../../src/modals/TrainingModals.tsx#L280) |
| `dr_h` | select | not marked required | not declared | [src/modals/TrainingModals.tsx:281](../../src/modals/TrainingModals.tsx#L281) |
| `dr_d` | select | not marked required | not declared | [src/modals/TrainingModals.tsx:282](../../src/modals/TrainingModals.tsx#L282) |
| `dr_p` | select | not marked required | not declared | [src/modals/TrainingModals.tsx:283](../../src/modals/TrainingModals.tsx#L283) |
| `dr_n` | input | not marked required | 80 | [src/modals/TrainingModals.tsx:284](../../src/modals/TrainingModals.tsx#L284) |
| `dr_g` | input | not marked required | 200 | [src/modals/TrainingModals.tsx:285](../../src/modals/TrainingModals.tsx#L285) |
| `dr_o` | textarea | not marked required | 500 | [src/modals/TrainingModals.tsx:286](../../src/modals/TrainingModals.tsx#L286) |
| `dr_r` | textarea | required | 500 | [src/modals/TrainingModals.tsx:298](../../src/modals/TrainingModals.tsx#L298) |
| `dr_p` | select | not marked required | not declared | [src/modals/TrainingModals.tsx:310](../../src/modals/TrainingModals.tsx#L310) |
| `dr_s` | date | not marked required | not declared | [src/modals/TrainingModals.tsx:311](../../src/modals/TrainingModals.tsx#L311) |
| `dr_r` | input | not marked required | 300 | [src/modals/TrainingModals.tsx:311](../../src/modals/TrainingModals.tsx#L311) |
| `dp_t` | input | required | 80 | [src/modals/TrainingModals.tsx:323](../../src/modals/TrainingModals.tsx#L323) |
| `dp_d` | select | not marked required | not declared | [src/modals/TrainingModals.tsx:324](../../src/modals/TrainingModals.tsx#L324) |
| `dp_s` | input | not marked required | 200 | [src/modals/TrainingModals.tsx:325](../../src/modals/TrainingModals.tsx#L325) |
| `dp_st` | textarea | required | not declared | [src/modals/TrainingModals.tsx:326](../../src/modals/TrainingModals.tsx#L326) |
| `dpa_n` | input | not marked required | 60 | [src/modals/TrainingModals.tsx:344](../../src/modals/TrainingModals.tsx#L344) |
| `dpa_h` | select | not marked required | not declared | [src/modals/TrainingModals.tsx:344](../../src/modals/TrainingModals.tsx#L344) |
| `dpa_d` | select | not marked required | not declared | [src/modals/TrainingModals.tsx:345](../../src/modals/TrainingModals.tsx#L345) |
| `dpa_s` | date | not marked required | not declared | [src/modals/TrainingModals.tsx:346](../../src/modals/TrainingModals.tsx#L346) |

## Limitations

This document records source-level behavior; individual journeys, actual provider authorization, saves, external notifications and production data were not runtime-verified. Demo writes are in-memory only after initialization, with the separate Firebase demo-gate caveat described in [demo mode](../09-data-providers-and-demo-mode.md). Form tables are an index, not a substitute for validation in core handlers.

## Action dispatch references

- `tr-agr` → [dispatcher](../../src/core/main.ts#L307).
- `tr-agr-pdf` → [dispatcher](../../src/core/main.ts#L308).
- `tr-cfg` → [dispatcher](../../src/core/main.ts#L295).
- `tr-edit` → [dispatcher](../../src/core/main.ts#L682).
- `tr-new` → [dispatcher](../../src/core/main.ts#L681).
- `tr-tab` → [dispatcher](../../src/core/main.ts#L294).

## Client data types

[`Training`](../07-data-models.md#training). These are view-level types; optional markers do not establish server validation.
