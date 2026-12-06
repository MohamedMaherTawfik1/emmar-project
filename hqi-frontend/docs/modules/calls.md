# Courtesy calls

[Documentation index](../README.md) · [Module index](README.md) · [Routes](../04-routes-and-navigation.md) · [Roles](../06-roles-and-permissions.md)

## Purpose and entry

The `calls` screen supports courtesy call records and exports. It is registered at `#calls` ([src/views/index.ts:57](../../src/views/index.ts#L57)) and rendered by [src/views/CallsView.tsx:1](../../src/views/CallsView.tsx#L1). The router uses hash navigation; this screen is authenticated except when opened as part of a separate public guest/token flow. Access is decided by `viewAllowed`, configurable role settings, and any explicit checks below; it is not proof of server authorization. See [role matrix](../06-roles-and-permissions.md).

## Observed functionality

Captures and edits courtesy calls, daily grouping, import/export and status counts; call records feed satisfaction KPI and guest messaging workflows.

## Components and data

- Core implementation: [src/core/guests.ts:1](../../src/core/guests.ts#L1) and delegated events in [src/core/main.ts:1](../../src/core/main.ts#L1).
- Shared components directly imported: `Act`, `HotelNumbers`, `Icon`, `InHouseCard`, `PageHeader`, `Runs`, `gloss`; helper calls may render additional shared or legacy markup.
- Direct in-memory collection references in the view: none detected; data can be supplied through bridge helpers. `S` is the client-scoped view; `RAW` is the loaded source.
- Explicit view-level `can`/`canSee` checks: `complaints`.
- Data sources, error behavior, and demo semantics are shared with [providers](../09-data-providers-and-demo-mode.md); no external service was verified.

## Actions and workflow

Static `data-act`/`Act` values directly present in this screen: `cc-day`, `cc-del`, `cc-del-all`, `cc-del-day`, `cc-edit`, `cc-kpi`, `cc-new`, `cc-open-all`, `cc-xlsx`, `ki-open`. They are delegated through `src/core/main.ts`; dynamic action names and child-component actions are not fully captured by this list. Review the core implementation for validation, status transitions and writes before relying on an action. The related flow and data can affect other modules; see [business workflows](../10-business-workflows.md) and [data models](../07-data-models.md).

## Forms and dialogs

Related modal source: [src/modals/MessageModals.tsx:1](../../src/modals/MessageModals.tsx#L1). The table lists statically identifiable fields in those files; a shared modal file may serve multiple screens. `required` below means the HTML attribute is present, not a complete list of JavaScript validation.

| Field identifier | Input | HTML required | maxLength | Source |
|---|---|---|---|---|
| `g_h` | select | not marked required | not declared | [src/modals/MessageModals.tsx:30](../../src/modals/MessageModals.tsx#L30) |
| `g_t` | select | not marked required | not declared | [src/modals/MessageModals.tsx:31](../../src/modals/MessageModals.tsx#L31) |
| `g_l` | select | not marked required | not declared | [src/modals/MessageModals.tsx:32](../../src/modals/MessageModals.tsx#L32) |
| `g_b` | date | not marked required | not declared | [src/modals/MessageModals.tsx:33](../../src/modals/MessageModals.tsx#L33) |
| `g_d` | date | not marked required | not declared | [src/modals/MessageModals.tsx:34](../../src/modals/MessageModals.tsx#L34) |
| `g_tm` | time | not marked required | not declared | [src/modals/MessageModals.tsx:35](../../src/modals/MessageModals.tsx#L35) |
| `g_n` | textarea | not marked required | not declared | [src/modals/MessageModals.tsx:36](../../src/modals/MessageModals.tsx#L36) |
| `g_md` | select | not marked required | not declared | [src/modals/MessageModals.tsx:37](../../src/modals/MessageModals.tsx#L37) |
| `g_s` | input | not marked required | 60 | [src/modals/MessageModals.tsx:38](../../src/modals/MessageModals.tsx#L38) |
| `g_ti` | input | not marked required | 60 | [src/modals/MessageModals.tsx:39](../../src/modals/MessageModals.tsx#L39) |
| `g_hn` | input | not marked required | 80 | [src/modals/MessageModals.tsx:40](../../src/modals/MessageModals.tsx#L40) |
| `g_sE` | input | not marked required | 60 | [src/modals/MessageModals.tsx:42](../../src/modals/MessageModals.tsx#L42) |
| `g_tiE` | input | not marked required | 60 | [src/modals/MessageModals.tsx:42](../../src/modals/MessageModals.tsx#L42) |
| `g_hnE` | input | not marked required | 80 | [src/modals/MessageModals.tsx:42](../../src/modals/MessageModals.tsx#L42) |
| `g_gr` | select | not marked required | not declared | [src/modals/MessageModals.tsx:43](../../src/modals/MessageModals.tsx#L43) |
| `g_pf` | select | not marked required | not declared | [src/modals/MessageModals.tsx:45](../../src/modals/MessageModals.tsx#L45) |
| `mg_h` | select | not marked required | not declared | [src/modals/MessageModals.tsx:104](../../src/modals/MessageModals.tsx#L104) |
| `mg_md` | select | not marked required | not declared | [src/modals/MessageModals.tsx:105](../../src/modals/MessageModals.tsx#L105) |
| `mg_t1` | select | not marked required | not declared | [src/modals/MessageModals.tsx:106](../../src/modals/MessageModals.tsx#L106) |
| `mg_h1` | number | not marked required | not declared | [src/modals/MessageModals.tsx:107](../../src/modals/MessageModals.tsx#L107) |
| `mg_t2` | select | not marked required | not declared | [src/modals/MessageModals.tsx:108](../../src/modals/MessageModals.tsx#L108) |
| `mg_h2` | time | not marked required | not declared | [src/modals/MessageModals.tsx:109](../../src/modals/MessageModals.tsx#L109) |
| `mg_s` | input | not marked required | 60 | [src/modals/MessageModals.tsx:110](../../src/modals/MessageModals.tsx#L110) |
| `mg_ti` | input | not marked required | 60 | [src/modals/MessageModals.tsx:111](../../src/modals/MessageModals.tsx#L111) |
| `mg_f` | file | not marked required | not declared | [src/modals/MessageModals.tsx:112](../../src/modals/MessageModals.tsx#L112) |
| `sn_h` | select | not marked required | not declared | [src/modals/MessageModals.tsx:126](../../src/modals/MessageModals.tsx#L126) |
| `sn_d` | date | not marked required | not declared | [src/modals/MessageModals.tsx:126](../../src/modals/MessageModals.tsx#L126) |
| `sn_f` | file | not marked required | not declared | [src/modals/MessageModals.tsx:128](../../src/modals/MessageModals.tsx#L128) |
| `gr_m` | select | not marked required | not declared | [src/modals/MessageModals.tsx:169](../../src/modals/MessageModals.tsx#L169) |
| `gr_be` | input | not marked required | not declared | [src/modals/MessageModals.tsx:173](../../src/modals/MessageModals.tsx#L173) |

## Limitations

This document records source-level behavior; individual journeys, actual provider authorization, saves, external notifications and production data were not runtime-verified. Demo writes are in-memory only after initialization, with the separate Firebase demo-gate caveat described in [demo mode](../09-data-providers-and-demo-mode.md). Form tables are an index, not a substitute for validation in core handlers.

## Action dispatch references

- `cc-day` → [dispatcher](../../src/core/main.ts#L611).
- `cc-del` → [dispatcher](../../src/core/main.ts#L613).
- `cc-del-all` → [dispatcher](../../src/core/main.ts#L615).
- `cc-del-day` → [dispatcher](../../src/core/main.ts#L614).
- `cc-edit` → [dispatcher](../../src/core/main.ts#L618).
- `cc-kpi` → [dispatcher](../../src/core/main.ts#L609).
- `cc-new` → [dispatcher](../../src/core/main.ts#L593).
- `cc-open-all` → [dispatcher](../../src/core/main.ts#L612).
- `cc-xlsx` → [dispatcher](../../src/core/main.ts#L619).
- `ki-open` → [dispatcher](../../src/core/main.ts#L616).

## Client data types

[`Courtesy`](../07-data-models.md#courtesy). These are view-level types; optional markers do not establish server validation.
