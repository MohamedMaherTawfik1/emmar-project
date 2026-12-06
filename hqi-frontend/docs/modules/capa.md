# Corrective actions

[Documentation index](../README.md) · [Module index](README.md) · [Routes](../04-routes-and-navigation.md) · [Roles](../06-roles-and-permissions.md)

## Purpose and entry

The `capa` screen supports corrective action lifecycle and escalation. It is registered at `#capa` ([src/views/index.ts:55](../../src/views/index.ts#L55)) and rendered by [src/views/CapaView.tsx:1](../../src/views/CapaView.tsx#L1). The router uses hash navigation; this screen is authenticated except when opened as part of a separate public guest/token flow. Access is decided by `viewAllowed`, configurable role settings, and any explicit checks below; it is not proof of server authorization. See [role matrix](../06-roles-and-permissions.md).

## Observed functionality

Lists corrective actions, supports create/edit/close/escalate, before/after photos, effectiveness feedback and RCA. Linked inspection failures can create automatic CAPA; changing an answer can remove a still-open automatic CAPA.

## Components and data

- Core implementation: [src/core/guests.ts:1](../../src/core/guests.ts#L1) and delegated events in [src/core/main.ts:1](../../src/core/main.ts#L1).
- Shared components directly imported: `Act`, `MiscCards`, `Icon`, `ListDetail`, `PageHeader`, `gloss`; helper calls may render additional shared or legacy markup.
- Direct in-memory collection references in the view: `capa`. `S` is the client-scoped view; `RAW` is the loaded source.
- Explicit view-level `can`/`canSee` checks: `capa`.
- Data sources, error behavior, and demo semantics are shared with [providers](../09-data-providers-and-demo-mode.md); no external service was verified.

## Actions and workflow

Static `data-act`/`Act` values directly present in this screen: `a-del-all`, `add-a`, `close-a`, `cp-eff`, `cp-photos`, `edit-a`, `esc-a`, `rca-from-a`. They are delegated through `src/core/main.ts`; dynamic action names and child-component actions are not fully captured by this list. Review the core implementation for validation, status transitions and writes before relying on an action. The related flow and data can affect other modules; see [business workflows](../10-business-workflows.md) and [data models](../07-data-models.md).

## Forms and dialogs

Related modal source: [src/modals/CapaModals.tsx:1](../../src/modals/CapaModals.tsx#L1). The table lists statically identifiable fields in those files; a shared modal file may serve multiple screens. `required` below means the HTML attribute is present, not a complete list of JavaScript validation.

| Field identifier | Input | HTML required | maxLength | Source |
|---|---|---|---|---|
| `m_no` | number | required | not declared | [src/modals/CapaModals.tsx:26](../../src/modals/CapaModals.tsx#L26) |
| `m_h` | select | not marked required | not declared | [src/modals/CapaModals.tsx:27](../../src/modals/CapaModals.tsx#L27) |
| `m_dep` | input | required | not declared | [src/modals/CapaModals.tsx:28](../../src/modals/CapaModals.tsx#L28) |
| `m_src` | select | not marked required | not declared | [src/modals/CapaModals.tsx:29](../../src/modals/CapaModals.tsx#L29) |
| `m_obs` | textarea | required | not declared | [src/modals/CapaModals.tsx:30](../../src/modals/CapaModals.tsx#L30) |
| `m_own` | input | required | not declared | [src/modals/CapaModals.tsx:31](../../src/modals/CapaModals.tsx#L31) |
| `m_due` | date | required | not declared | [src/modals/CapaModals.tsx:32](../../src/modals/CapaModals.tsx#L32) |
| `m_st` | select | not marked required | not declared | [src/modals/CapaModals.tsx:33](../../src/modals/CapaModals.tsx#L33) |
| `m_cl` | date | not marked required | not declared | [src/modals/CapaModals.tsx:34](../../src/modals/CapaModals.tsx#L34) |
| `x_t` | select | not marked required | not declared | [src/modals/CapaModals.tsx:66](../../src/modals/CapaModals.tsx#L66) |
| `x_l` | select | not marked required | not declared | [src/modals/CapaModals.tsx:68](../../src/modals/CapaModals.tsx#L68) |
| `x_h` | select | not marked required | not declared | [src/modals/CapaModals.tsx:69](../../src/modals/CapaModals.tsx#L69) |
| `x_d` | date | required | not declared | [src/modals/CapaModals.tsx:70](../../src/modals/CapaModals.tsx#L70) |
| `x_p` | textarea | required | not declared | [src/modals/CapaModals.tsx:71](../../src/modals/CapaModals.tsx#L71) |
| `x_dp` | select | not marked required | not declared | [src/modals/CapaModals.tsx:72](../../src/modals/CapaModals.tsx#L72) |
| `x_r` | textarea | not marked required | not declared | [src/modals/CapaModals.tsx:81](../../src/modals/CapaModals.tsx#L81) |
| `x_s` | textarea | not marked required | not declared | [src/modals/CapaModals.tsx:82](../../src/modals/CapaModals.tsx#L82) |
| `x_pv` | textarea | not marked required | not declared | [src/modals/CapaModals.tsx:83](../../src/modals/CapaModals.tsx#L83) |
| `x_fb` | file | not marked required | not declared | [src/modals/CapaModals.tsx:84](../../src/modals/CapaModals.tsx#L84) |
| `x_fa` | file | not marked required | not declared | [src/modals/CapaModals.tsx:85](../../src/modals/CapaModals.tsx#L85) |
| `x_o` | input | required | not declared | [src/modals/CapaModals.tsx:86](../../src/modals/CapaModals.tsx#L86) |
| `x_f` | date | required | not declared | [src/modals/CapaModals.tsx:87](../../src/modals/CapaModals.tsx#L87) |
| `x_st` | select | not marked required | not declared | [src/modals/CapaModals.tsx:88](../../src/modals/CapaModals.tsx#L88) |
| `x_c` | checkbox | not marked required | not declared | [src/modals/CapaModals.tsx:89](../../src/modals/CapaModals.tsx#L89) |
| `rd_w` | textarea | not marked required | 800 | [src/modals/CapaModals.tsx:137](../../src/modals/CapaModals.tsx#L137) |
| `rd_c` | textarea | not marked required | 800 | [src/modals/CapaModals.tsx:138](../../src/modals/CapaModals.tsx#L138) |
| `rd_p` | textarea | not marked required | 800 | [src/modals/CapaModals.tsx:139](../../src/modals/CapaModals.tsx#L139) |
| `dr_s` | select | not marked required | not declared | [src/modals/CapaModals.tsx:154](../../src/modals/CapaModals.tsx#L154) |
| `dr_e` | date | not marked required | not declared | [src/modals/CapaModals.tsx:156](../../src/modals/CapaModals.tsx#L156) |
| `dr_n` | textarea | not marked required | 300 | [src/modals/CapaModals.tsx:157](../../src/modals/CapaModals.tsx#L157) |
| `dr_p` | file | not marked required | not declared | [src/modals/CapaModals.tsx:158](../../src/modals/CapaModals.tsx#L158) |
| `m_send` | textarea | not marked required | not declared | [src/modals/CapaModals.tsx:172](../../src/modals/CapaModals.tsx#L172) |

## Limitations

This document records source-level behavior; individual journeys, actual provider authorization, saves, external notifications and production data were not runtime-verified. Demo writes are in-memory only after initialization, with the separate Firebase demo-gate caveat described in [demo mode](../09-data-providers-and-demo-mode.md). Form tables are an index, not a substitute for validation in core handlers.

## Action dispatch references

- `a-del-all` → [dispatcher](../../src/core/main.ts#L597).
- `add-a` → [dispatcher](../../src/core/main.ts#L384).
- `close-a` → [dispatcher](../../src/core/main.ts#L420).
- `cp-eff` → [dispatcher](../../src/core/main.ts#L733).
- `cp-photos` → [dispatcher](../../src/core/main.ts#L386).
- `edit-a` → [dispatcher](../../src/core/main.ts#L385).
- `esc-a` → [dispatcher](../../src/core/main.ts#L421).
- `rca-from-a` → [dispatcher](../../src/core/main.ts#L672).

## Client data types

[`AState`](../07-data-models.md#astate), [`Capa`](../07-data-models.md#capa). These are view-level types; optional markers do not establish server validation.
