# Audit rounds

[Documentation index](../README.md) · [Module index](README.md) · [Routes](../04-routes-and-navigation.md) · [Roles](../06-roles-and-permissions.md)

## Purpose and entry

The `audr` screen supports audit and SOP rounds. It is registered at `#audr` ([src/views/index.ts:67](../../src/views/index.ts#L67)) and rendered by [src/views/AuditRoundsView.tsx:1](../../src/views/AuditRoundsView.tsx#L1). The router uses hash navigation; this screen is authenticated except when opened as part of a separate public guest/token flow. Access is decided by `viewAllowed`, configurable role settings, and any explicit checks below; it is not proof of server authorization. See [role matrix](../06-roles-and-permissions.md).

## Observed functionality

Switches between audit and SOP audit contexts, opens completed rounds or scheduled work, and can add training-plan actions. Visibility depends on `audrOn` and role settings.

## Components and data

- Core implementation: [src/core/audits.ts:1](../../src/core/audits.ts#L1) and delegated events in [src/core/main.ts:1](../../src/core/main.ts#L1).
- Shared components directly imported: `Act`, `Icon`, `TrainingParts`, `PageHeader`, `gloss`; helper calls may render additional shared or legacy markup.
- Direct in-memory collection references in the view: `audits`, `schedules`, `trplan`. `S` is the client-scoped view; `RAW` is the loaded source.
- Explicit view-level `can`/`canSee` checks: `capa`, `rounds`, `sop`, `training`.
- Data sources, error behavior, and demo semantics are shared with [providers](../09-data-providers-and-demo-mode.md); no external service was verified.

## Actions and workflow

Static `data-act`/`Act` values directly present in this screen: `aur-kind`, `aur-rt`, `aur-tab`, `edit-a`, `open-audit`, `sch-new`, `sch-open`, `sop-add`. They are delegated through `src/core/main.ts`; dynamic action names and child-component actions are not fully captured by this list. Review the core implementation for validation, status transitions and writes before relying on an action. The related flow and data can affect other modules; see [business workflows](../10-business-workflows.md) and [data models](../07-data-models.md).

## Forms and dialogs

Related modal source: [src/modals/SopModals.tsx:1](../../src/modals/SopModals.tsx#L1). The table lists statically identifiable fields in those files; a shared modal file may serve multiple screens. `required` below means the HTML attribute is present, not a complete list of JavaScript validation.

| Field identifier | Input | HTML required | maxLength | Source |
|---|---|---|---|---|
| `sr_pl` | select | not marked required | not declared | [src/modals/SopModals.tsx:38](../../src/modals/SopModals.tsx#L38) |
| `sr_d` | select | not marked required | not declared | [src/modals/SopModals.tsx:40](../../src/modals/SopModals.tsx#L40) |
| `sr_h` | select | not marked required | not declared | [src/modals/SopModals.tsx:41](../../src/modals/SopModals.tsx#L41) |
| `sr_dt` | date | required | not declared | [src/modals/SopModals.tsx:41](../../src/modals/SopModals.tsx#L41) |
| `sp_h` | select | not marked required | not declared | [src/modals/SopModals.tsx:87](../../src/modals/SopModals.tsx#L87) |
| `sp_e` | select | not marked required | not declared | [src/modals/SopModals.tsx:88](../../src/modals/SopModals.tsx#L88) |
| `sp_c` | select | not marked required | not declared | [src/modals/SopModals.tsx:89](../../src/modals/SopModals.tsx#L89) |
| `sp_r` | select | not marked required | not declared | [src/modals/SopModals.tsx:91](../../src/modals/SopModals.tsx#L91) |
| `d_c` | input | not marked required | not declared | [src/modals/SopModals.tsx:106](../../src/modals/SopModals.tsx#L106) |
| `d_t` | input | required | not declared | [src/modals/SopModals.tsx:107](../../src/modals/SopModals.tsx#L107) |
| `d_d` | select | not marked required | not declared | [src/modals/SopModals.tsx:108](../../src/modals/SopModals.tsx#L108) |
| `d_h` | select | not marked required | not declared | [src/modals/SopModals.tsx:109](../../src/modals/SopModals.tsx#L109) |
| `d_v` | input | required | not declared | [src/modals/SopModals.tsx:110](../../src/modals/SopModals.tsx#L110) |
| `d_s` | select | not marked required | not declared | [src/modals/SopModals.tsx:111](../../src/modals/SopModals.tsx#L111) |
| `d_e` | date | not marked required | not declared | [src/modals/SopModals.tsx:112](../../src/modals/SopModals.tsx#L112) |
| `d_r` | date | not marked required | not declared | [src/modals/SopModals.tsx:113](../../src/modals/SopModals.tsx#L113) |
| `d_f` | file | not marked required | not declared | [src/modals/SopModals.tsx:115](../../src/modals/SopModals.tsx#L115) |
| `d_u` | input | not marked required | not declared | [src/modals/SopModals.tsx:116](../../src/modals/SopModals.tsx#L116) |
| `d_n` | input | not marked required | not declared | [src/modals/SopModals.tsx:117](../../src/modals/SopModals.tsx#L117) |
| `ad_f` | file | not marked required | not declared | [src/modals/SopModals.tsx:131](../../src/modals/SopModals.tsx#L131) |
| `c_t` | select | not marked required | not declared | [src/modals/SopModals.tsx:148](../../src/modals/SopModals.tsx#L148) |
| `c_h` | select | not marked required | not declared | [src/modals/SopModals.tsx:148](../../src/modals/SopModals.tsx#L148) |
| `c_ti` | input | required | 160 | [src/modals/SopModals.tsx:149](../../src/modals/SopModals.tsx#L149) |
| `c_r` | input | not marked required | 60 | [src/modals/SopModals.tsx:150](../../src/modals/SopModals.tsx#L150) |
| `c_a` | input | not marked required | 80 | [src/modals/SopModals.tsx:150](../../src/modals/SopModals.tsx#L150) |
| `c_o` | input | not marked required | 80 | [src/modals/SopModals.tsx:151](../../src/modals/SopModals.tsx#L151) |
| `c_d` | select | not marked required | not declared | [src/modals/SopModals.tsx:151](../../src/modals/SopModals.tsx#L151) |
| `c_i` | date | not marked required | not declared | [src/modals/SopModals.tsx:152](../../src/modals/SopModals.tsx#L152) |
| `c_e` | date | not marked required | not declared | [src/modals/SopModals.tsx:152](../../src/modals/SopModals.tsx#L152) |
| `c_f` | number | not marked required | not declared | [src/modals/SopModals.tsx:153](../../src/modals/SopModals.tsx#L153) |
| `c_l` | date | not marked required | not declared | [src/modals/SopModals.tsx:153](../../src/modals/SopModals.tsx#L153) |
| `c_lk` | select | not marked required | not declared | [src/modals/SopModals.tsx:154](../../src/modals/SopModals.tsx#L154) |
| `c_im` | select | not marked required | not declared | [src/modals/SopModals.tsx:154](../../src/modals/SopModals.tsx#L154) |
| `c_m` | input | not marked required | 300 | [src/modals/SopModals.tsx:155](../../src/modals/SopModals.tsx#L155) |
| `c_s` | select | not marked required | not declared | [src/modals/SopModals.tsx:155](../../src/modals/SopModals.tsx#L155) |
| `c_n` | textarea | not marked required | 2000 | [src/modals/SopModals.tsx:156](../../src/modals/SopModals.tsx#L156) |
| `ci_h` | select | not marked required | not declared | [src/modals/SopModals.tsx:169](../../src/modals/SopModals.tsx#L169) |
| `ci_f` | file | not marked required | not declared | [src/modals/SopModals.tsx:170](../../src/modals/SopModals.tsx#L170) |
| `ki_h` | select | not marked required | not declared | [src/modals/SopModals.tsx:181](../../src/modals/SopModals.tsx#L181) |
| `ki_d` | date | not marked required | not declared | [src/modals/SopModals.tsx:182](../../src/modals/SopModals.tsx#L182) |
| `ki_f` | file | not marked required | not declared | [src/modals/SopModals.tsx:183](../../src/modals/SopModals.tsx#L183) |
| `i_dt` | datetime-local | required | not declared | [src/modals/SopModals.tsx:196](../../src/modals/SopModals.tsx#L196) |
| `i_h` | select | not marked required | not declared | [src/modals/SopModals.tsx:197](../../src/modals/SopModals.tsx#L197) |
| `i_t` | select | not marked required | not declared | [src/modals/SopModals.tsx:198](../../src/modals/SopModals.tsx#L198) |
| `i_s` | select | not marked required | not declared | [src/modals/SopModals.tsx:199](../../src/modals/SopModals.tsx#L199) |
| `i_l` | input | not marked required | 80 | [src/modals/SopModals.tsx:200](../../src/modals/SopModals.tsx#L200) |
| `i_p` | input | not marked required | 120 | [src/modals/SopModals.tsx:201](../../src/modals/SopModals.tsx#L201) |
| `i_d` | textarea | required | not declared | [src/modals/SopModals.tsx:202](../../src/modals/SopModals.tsx#L202) |
| `i_a` | textarea | not marked required | not declared | [src/modals/SopModals.tsx:203](../../src/modals/SopModals.tsx#L203) |
| `i_st` | select | not marked required | not declared | [src/modals/SopModals.tsx:204](../../src/modals/SopModals.tsx#L204) |
| `i_auth` | checkbox | not marked required | not declared | [src/modals/SopModals.tsx:205](../../src/modals/SopModals.tsx#L205) |
| `l_d` | date | required | not declared | [src/modals/SopModals.tsx:218](../../src/modals/SopModals.tsx#L218) |
| `l_h` | select | not marked required | not declared | [src/modals/SopModals.tsx:219](../../src/modals/SopModals.tsx#L219) |
| `l_i` | input | required | 60 | [src/modals/SopModals.tsx:220](../../src/modals/SopModals.tsx#L220) |
| `l_p` | input | not marked required | 60 | [src/modals/SopModals.tsx:221](../../src/modals/SopModals.tsx#L221) |
| `l_ds` | input | not marked required | 160 | [src/modals/SopModals.tsx:222](../../src/modals/SopModals.tsx#L222) |
| `l_f` | input | not marked required | 60 | [src/modals/SopModals.tsx:223](../../src/modals/SopModals.tsx#L223) |
| `l_s` | input | not marked required | 60 | [src/modals/SopModals.tsx:224](../../src/modals/SopModals.tsx#L224) |
| `l_st` | select | not marked required | not declared | [src/modals/SopModals.tsx:225](../../src/modals/SopModals.tsx#L225) |
| `l_o` | input | not marked required | 100 | [src/modals/SopModals.tsx:226](../../src/modals/SopModals.tsx#L226) |

## Limitations

This document records source-level behavior; individual journeys, actual provider authorization, saves, external notifications and production data were not runtime-verified. Demo writes are in-memory only after initialization, with the separate Firebase demo-gate caveat described in [demo mode](../09-data-providers-and-demo-mode.md). Form tables are an index, not a substitute for validation in core handlers.

## Action dispatch references

- `aur-kind` → [dispatcher](../../src/core/main.ts#L239).
- `aur-rt` → [dispatcher](../../src/core/main.ts#L240).
- `aur-tab` → [dispatcher](../../src/core/main.ts#L238).
- `edit-a` → [dispatcher](../../src/core/main.ts#L385).
- `open-audit` → [dispatcher](../../src/core/main.ts#L690).
- `sch-new` → [dispatcher](../../src/core/main.ts#L566).
- `sch-open` → [dispatcher](../../src/core/main.ts#L574).
- `sop-add` → [dispatcher](../../src/core/main.ts#L571).

## Client data types

[`Audit`](../07-data-models.md#audit), [`Capa`](../07-data-models.md#capa), [`SopRow`](../07-data-models.md#soprow), [`WalkItem`](../07-data-models.md#walkitem). These are view-level types; optional markers do not establish server validation.
