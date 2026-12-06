# Account and settings

[Documentation index](../README.md) · [Module index](README.md) · [Routes](../04-routes-and-navigation.md) · [Roles](../06-roles-and-permissions.md)

## Purpose and entry

The `account` screen supports personal account, roles, hotels and settings. It is registered at `#account` ([src/views/index.ts:72](../../src/views/index.ts#L72)) and rendered by [src/views/AccountView.tsx:1](../../src/views/AccountView.tsx#L1). The router uses hash navigation; this screen is authenticated except when opened as part of a separate public guest/token flow. Access is decided by `viewAllowed`, configurable role settings, and any explicit checks below; it is not proof of server authorization. See [role matrix](../06-roles-and-permissions.md).

## Observed functionality

Provides personal account/settings and, by permission, user, hotel, role, identity and service management. Admin navigation is restricted to this area even though `can()` grants admin permissions.

## Components and data

- Core implementation: [src/core/accounts.ts:1](../../src/core/accounts.ts#L1) and delegated events in [src/core/main.ts:1](../../src/core/main.ts#L1).
- Shared components directly imported: `Act`, `AccountSections`, `AiParts`, `SettingsForms`, `Icon`, `PageHeader`, `gloss`; helper calls may render additional shared or legacy markup.
- Direct in-memory collection references in the view: `members`, `resetRequests`. `S` is the client-scoped view; `RAW` is the loaded source.
- Explicit view-level `can`/`canSee` checks: `users`.
- Data sources, error behavior, and demo semantics are shared with [providers](../09-data-providers-and-demo-mode.md); no external service was verified.

## Actions and workflow

Static `data-act`/`Act` values directly present in this screen: `acc-h`, `acc-tab`, `mem-new`. They are delegated through `src/core/main.ts`; dynamic action names and child-component actions are not fully captured by this list. Review the core implementation for validation, status transitions and writes before relying on an action. The related flow and data can affect other modules; see [business workflows](../10-business-workflows.md) and [data models](../07-data-models.md).

## Forms and dialogs

Related modal source: [src/modals/AccountModals.tsx:1](../../src/modals/AccountModals.tsx#L1), [src/modals/SystemModals.tsx:1](../../src/modals/SystemModals.tsx#L1). The table lists statically identifiable fields in those files; a shared modal file may serve multiple screens. `required` below means the HTML attribute is present, not a complete list of JavaScript validation.

| Field identifier | Input | HTML required | maxLength | Source |
|---|---|---|---|---|
| `mN` | input | required | 60 | [src/modals/AccountModals.tsx:23](../../src/modals/AccountModals.tsx#L23) |
| `mE` | email | required | not declared | [src/modals/AccountModals.tsx:24](../../src/modals/AccountModals.tsx#L24) |
| `mPh` | tel | not marked required | not declared | [src/modals/AccountModals.tsx:25](../../src/modals/AccountModals.tsx#L25) |
| `mR` | select | not marked required | not declared | [src/modals/AccountModals.tsx:26](../../src/modals/AccountModals.tsx#L26) |
| `mD` | select | not marked required | not declared | [src/modals/AccountModals.tsx:27](../../src/modals/AccountModals.tsx#L27) |
| `mP` | input | required | not declared | [src/modals/AccountModals.tsx:29](../../src/modals/AccountModals.tsx#L29) |
| `mA` | select | not marked required | not declared | [src/modals/AccountModals.tsx:30](../../src/modals/AccountModals.tsx#L30) |
| `mM` | checkbox | not marked required | not declared | [src/modals/AccountModals.tsx:32](../../src/modals/AccountModals.tsx#L32) |
| `npP` | input | not marked required | not declared | [src/modals/AccountModals.tsx:90](../../src/modals/AccountModals.tsx#L90) |
| `m_mail` | textarea | not marked required | not declared | [src/modals/AccountModals.tsx:105](../../src/modals/AccountModals.tsx#L105) |
| `rnN` | input | required | 40 | [src/modals/AccountModals.tsx:122](../../src/modals/AccountModals.tsx#L122) |
| `rnD` | textarea | not marked required | 240 | [src/modals/AccountModals.tsx:123](../../src/modals/AccountModals.tsx#L123) |
| `rlN` | input | required | 40 | [src/modals/AccountModals.tsx:138](../../src/modals/AccountModals.tsx#L138) |
| `rlD` | input | not marked required | 120 | [src/modals/AccountModals.tsx:139](../../src/modals/AccountModals.tsx#L139) |
| `rlDp` | select | not marked required | not declared | [src/modals/AccountModals.tsx:142](../../src/modals/AccountModals.tsx#L142) |
| `h_n` | input | required | 60 | [src/modals/AccountModals.tsx:161](../../src/modals/AccountModals.tsx#L161) |
| `h_d` | select | not marked required | not declared | [src/modals/AccountModals.tsx:162](../../src/modals/AccountModals.tsx#L162) |
| `h_t` | input | not marked required | 80 | [src/modals/AccountModals.tsx:163](../../src/modals/AccountModals.tsx#L163) |
| `h_em` | input | not marked required | 300 | [src/modals/AccountModals.tsx:164](../../src/modals/AccountModals.tsx#L164) |
| `h_al` | input | not marked required | 300 | [src/modals/AccountModals.tsx:165](../../src/modals/AccountModals.tsx#L165) |
| `h_wa` | input | not marked required | 20 | [src/modals/AccountModals.tsx:166](../../src/modals/AccountModals.tsx#L166) |
| `h_cc` | input | not marked required | 20 | [src/modals/AccountModals.tsx:167](../../src/modals/AccountModals.tsx#L167) |
| `dg_to` | select | required | not declared | [src/modals/AccountModals.tsx:184](../../src/modals/AccountModals.tsx#L184) |
| `dg_f` | date | required | not declared | [src/modals/AccountModals.tsx:186](../../src/modals/AccountModals.tsx#L186) |
| `dg_u` | date | required | not declared | [src/modals/AccountModals.tsx:187](../../src/modals/AccountModals.tsx#L187) |
| `wzCo` | input | required | 80 | [src/modals/SystemModals.tsx:49](../../src/modals/SystemModals.tsx#L49) |
| `wzApp` | input | not marked required | 40 | [src/modals/SystemModals.tsx:50](../../src/modals/SystemModals.tsx#L50) |
| `wzTitle` | input | not marked required | 60 | [src/modals/SystemModals.tsx:51](../../src/modals/SystemModals.tsx#L51) |
| `wzH` | textarea | required | not declared | [src/modals/SystemModals.tsx:52](../../src/modals/SystemModals.tsx#L52) |
| `wzD` | textarea | not marked required | not declared | [src/modals/SystemModals.tsx:53](../../src/modals/SystemModals.tsx#L53) |
| `ed_t` | input | not marked required | not declared | [src/modals/SystemModals.tsx:72](../../src/modals/SystemModals.tsx#L72) |
| `ed_d` | input | not marked required | not declared | [src/modals/SystemModals.tsx:73](../../src/modals/SystemModals.tsx#L73) |
| `ed_o` | input | not marked required | not declared | [src/modals/SystemModals.tsx:74](../../src/modals/SystemModals.tsx#L74) |
| `ed_k` | select | not marked required | not declared | [src/modals/SystemModals.tsx:75](../../src/modals/SystemModals.tsx#L75) |
| `ed_sc` | select | not marked required | not declared | [src/modals/SystemModals.tsx:76](../../src/modals/SystemModals.tsx#L76) |
| `ed_h` | select | not marked required | not declared | [src/modals/SystemModals.tsx:77](../../src/modals/SystemModals.tsx#L77) |
| `ed_rs` | checkbox | not marked required | not declared | [src/modals/SystemModals.tsx:78](../../src/modals/SystemModals.tsx#L78) |
| `ed_ar` | checkbox | not marked required | not declared | [src/modals/SystemModals.tsx:79](../../src/modals/SystemModals.tsx#L79) |

## Limitations

This document records source-level behavior; individual journeys, actual provider authorization, saves, external notifications and production data were not runtime-verified. Demo writes are in-memory only after initialization, with the separate Firebase demo-gate caveat described in [demo mode](../09-data-providers-and-demo-mode.md). Form tables are an index, not a substitute for validation in core handlers.

## Action dispatch references

- `acc-h` → [dispatcher](../../src/core/main.ts#L591).
- `acc-tab` → [dispatcher](../../src/core/main.ts#L436).
- `mem-new` → [dispatcher](../../src/core/main.ts#L437).
