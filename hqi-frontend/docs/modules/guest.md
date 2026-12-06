# Guest voice

[Documentation index](../README.md) · [Module index](README.md) · [Routes](../04-routes-and-navigation.md) · [Roles](../06-roles-and-permissions.md)

## Purpose and entry

The `guest` screen supports guest surveys, NPS and QR links. It is registered at `#guest` ([src/views/index.ts:63](../../src/views/index.ts#L63)) and rendered by [src/views/GuestView.tsx:1](../../src/views/GuestView.tsx#L1). The router uses hash navigation; this screen is authenticated except when opened as part of a separate public guest/token flow. Access is decided by `viewAllowed`, configurable role settings, and any explicit checks below; it is not proof of server authorization. See [role matrix](../06-roles-and-permissions.md).

## Observed functionality

Displays guest survey/NPS data and filters, offers QR/link generation and PDF/XLSX exports, and can delete survey records when allowed. Public complaint, survey and review routes are separate startup branches.

## Components and data

- Core implementation: [src/core/guestVoice.ts:1](../../src/core/guestVoice.ts#L1) and delegated events in [src/core/main.ts:1](../../src/core/main.ts#L1).
- Shared components directly imported: `Act`, `MiscCards`, `Icon`, `ListDetail`, `PageHeader`, `gloss`; helper calls may render additional shared or legacy markup.
- Direct in-memory collection references in the view: `surveys`. `S` is the client-scoped view; `RAW` is the loaded source.
- Explicit view-level `can`/`canSee` checks: none detected by the literal-call scan; routing and delegated actions may apply additional checks.
- Data sources, error behavior, and demo semantics are shared with [providers](../09-data-providers-and-demo-mode.md); no external service was verified.

## Actions and workflow

Static `data-act`/`Act` values directly present in this screen: `gv-list`, `gv-pdf`, `gv-src`, `gv-tab`, `gv-xlsx`, `sv-del`, `sv-del-all`. They are delegated through `src/core/main.ts`; dynamic action names and child-component actions are not fully captured by this list. Review the core implementation for validation, status transitions and writes before relying on an action. The related flow and data can affect other modules; see [business workflows](../10-business-workflows.md) and [data models](../07-data-models.md).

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

- `gv-list` → [dispatcher](../../src/core/main.ts#L331).
- `gv-pdf` → [dispatcher](../../src/core/main.ts#L527).
- `gv-src` → [dispatcher](../../src/core/main.ts#L526).
- `gv-tab` → [dispatcher](../../src/core/main.ts#L525).
- `gv-xlsx` → [dispatcher](../../src/core/main.ts#L528).
- `sv-del` → [dispatcher](../../src/core/main.ts#L594).
- `sv-del-all` → [dispatcher](../../src/core/main.ts#L595).

## Client data types

[`Survey`](../07-data-models.md#survey). These are view-level types; optional markers do not establish server validation.
