# Reviews

[Documentation index](../README.md) · [Module index](README.md) · [Routes](../04-routes-and-navigation.md) · [Roles](../06-roles-and-permissions.md)

## Purpose and entry

The `reviews` screen supports reviews, responses and platform readings. It is registered at `#reviews` ([src/views/index.ts:71](../../src/views/index.ts#L71)) and rendered by [src/views/ReviewsView.tsx:1](../../src/views/ReviewsView.tsx#L1). The router uses hash navigation; this screen is authenticated except when opened as part of a separate public guest/token flow. Access is decided by `viewAllowed`, configurable role settings, and any explicit checks below; it is not proof of server authorization. See [role matrix](../06-roles-and-permissions.md).

## Observed functionality

Captures manual or AI-assisted reviews, communication/follow-up, daily platform readings, weekly/daily reports and Excel exports. Reviews with stars at most 3 are treated as negative by `isNeg`.

## Components and data

- Core implementation: [src/core/reviews.ts:1](../../src/core/reviews.ts#L1) and delegated events in [src/core/main.ts:1](../../src/core/main.ts#L1).
- Shared components directly imported: `Act`, `Icon`, `ListDetail`, `Mix`, `ReviewCards`, `PageHeader`, `gloss`; helper calls may render additional shared or legacy markup.
- Direct in-memory collection references in the view: `reviews`. `S` is the client-scoped view; `RAW` is the loaded source.
- Explicit view-level `can`/`canSee` checks: `reports`, `reviews`.
- Data sources, error behavior, and demo semantics are shared with [providers](../09-data-providers-and-demo-mode.md); no external service was verified.

## Actions and workflow

Static `data-act`/`Act` values directly present in this screen: `add-r`, `ai-rev`, `bk-file`, `edit-r`, `ph-view`, `rd-open`, `rec-del`, `reply-r`, `rv-delsel`, `rv-selmode`, `rv-xlsx`, `rw-open`. They are delegated through `src/core/main.ts`; dynamic action names and child-component actions are not fully captured by this list. Review the core implementation for validation, status transitions and writes before relying on an action. The related flow and data can affect other modules; see [business workflows](../10-business-workflows.md) and [data models](../07-data-models.md).

## Forms and dialogs

Related modal source: [src/modals/ReviewModals.tsx:1](../../src/modals/ReviewModals.tsx#L1). The table lists statically identifiable fields in those files; a shared modal file may serve multiple screens. `required` below means the HTML attribute is present, not a complete list of JavaScript validation.

| Field identifier | Input | HTML required | maxLength | Source |
|---|---|---|---|---|
| `m_pf` | select | not marked required | not declared | [src/modals/ReviewModals.tsx:28](../../src/modals/ReviewModals.tsx#L28) |
| `m_h` | select | not marked required | not declared | [src/modals/ReviewModals.tsx:29](../../src/modals/ReviewModals.tsx#L29) |
| `m_d` | date | required | not declared | [src/modals/ReviewModals.tsx:30](../../src/modals/ReviewModals.tsx#L30) |
| `m_ago` | number | not marked required | not declared | [src/modals/ReviewModals.tsx:31](../../src/modals/ReviewModals.tsx#L31) |
| `m_agu` | select | not marked required | not declared | [src/modals/ReviewModals.tsx:32](../../src/modals/ReviewModals.tsx#L32) |
| `m_sc` | number | not marked required | not declared | [src/modals/ReviewModals.tsx:33](../../src/modals/ReviewModals.tsx#L33) |
| `m_sm` | select | not marked required | not declared | [src/modals/ReviewModals.tsx:34](../../src/modals/ReviewModals.tsx#L34) |
| `m_s` | select | not marked required | not declared | [src/modals/ReviewModals.tsx:35](../../src/modals/ReviewModals.tsx#L35) |
| `m_bk` | input | not marked required | 40 | [src/modals/ReviewModals.tsx:36](../../src/modals/ReviewModals.tsx#L36) |
| `m_gn` | input | not marked required | 80 | [src/modals/ReviewModals.tsx:37](../../src/modals/ReviewModals.tsx#L37) |
| `m_rm` | input | not marked required | 10 | [src/modals/ReviewModals.tsx:38](../../src/modals/ReviewModals.tsx#L38) |
| `m_n` | textarea | required | not declared | [src/modals/ReviewModals.tsx:40](../../src/modals/ReviewModals.tsx#L40) |
| `m_ct` | select | not marked required | not declared | [src/modals/ReviewModals.tsx:43](../../src/modals/ReviewModals.tsx#L43) |
| `m_resp` | input | not marked required | not declared | [src/modals/ReviewModals.tsx:44](../../src/modals/ReviewModals.tsx#L44) |
| `m_cd` | date | not marked required | not declared | [src/modals/ReviewModals.tsx:45](../../src/modals/ReviewModals.tsx#L45) |
| `m_fr` | select | not marked required | not declared | [src/modals/ReviewModals.tsx:46](../../src/modals/ReviewModals.tsx#L46) |
| `m_ns` | select | not marked required | not declared | [src/modals/ReviewModals.tsx:47](../../src/modals/ReviewModals.tsx#L47) |
| `m_fn` | input | not marked required | not declared | [src/modals/ReviewModals.tsx:48](../../src/modals/ReviewModals.tsx#L48) |
| `m_fi` | file | not marked required | not declared | [src/modals/ReviewModals.tsx:51](../../src/modals/ReviewModals.tsx#L51) |
| `ai_h` | select | not marked required | not declared | [src/modals/ReviewModals.tsx:65](../../src/modals/ReviewModals.tsx#L65) |
| `ai_p` | select | not marked required | not declared | [src/modals/ReviewModals.tsx:66](../../src/modals/ReviewModals.tsx#L66) |
| `ai_t` | textarea | not marked required | not declared | [src/modals/ReviewModals.tsx:67](../../src/modals/ReviewModals.tsx#L67) |
| `ai_f` | file | not marked required | not declared | [src/modals/ReviewModals.tsx:68](../../src/modals/ReviewModals.tsx#L68) |
| `rw_w` | select | not marked required | not declared | [src/modals/ReviewModals.tsx:101](../../src/modals/ReviewModals.tsx#L101) |
| `rw_h` | select | not marked required | not declared | [src/modals/ReviewModals.tsx:102](../../src/modals/ReviewModals.tsx#L102) |
| `rg_h` | select | not marked required | not declared | [src/modals/ReviewModals.tsx:196](../../src/modals/ReviewModals.tsx#L196) |
| `rg_since` | date | not marked required | not declared | [src/modals/ReviewModals.tsx:197](../../src/modals/ReviewModals.tsx#L197) |

## Limitations

This document records source-level behavior; individual journeys, actual provider authorization, saves, external notifications and production data were not runtime-verified. Demo writes are in-memory only after initialization, with the separate Firebase demo-gate caveat described in [demo mode](../09-data-providers-and-demo-mode.md). Form tables are an index, not a substitute for validation in core handlers.

## Action dispatch references

- `add-r` → [dispatcher](../../src/core/main.ts#L214).
- `ai-rev` → [dispatcher](../../src/core/main.ts#L215).
- `bk-file` → [dispatcher](../../src/core/main.ts#L258).
- `edit-r` → [dispatcher](../../src/core/main.ts#L382).
- `ph-view` → [dispatcher](../../src/core/main.ts#L401).
- `rd-open` → [dispatcher](../../src/core/main.ts#L233).
- `rec-del` → [dispatcher](../../src/core/main.ts#L491).
- `reply-r` → [dispatcher](../../src/core/main.ts#L383).
- `rv-delsel` → [dispatcher](../../src/core/main.ts#L487).
- `rv-selmode` → [dispatcher](../../src/core/main.ts#L486).
- `rv-xlsx` → [dispatcher](../../src/core/main.ts#L555).
- `rw-open` → [dispatcher](../../src/core/main.ts#L536).

## Client data types

[`Review`](../07-data-models.md#review). These are view-level types; optional markers do not establish server validation.
