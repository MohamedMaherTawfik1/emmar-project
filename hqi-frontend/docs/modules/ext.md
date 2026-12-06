# External complaints

[Documentation index](../README.md) · [Module index](README.md) · [Routes](../04-routes-and-navigation.md) · [Roles](../06-roles-and-permissions.md)

## Purpose and entry

The `ext` screen supports authority complaints and forwarding. It is registered at `#ext` ([src/views/index.ts:62](../../src/views/index.ts#L62)) and rendered by [src/views/ExtComplaintsView.tsx:1](../../src/views/ExtComplaintsView.tsx#L1). The router uses hash navigation; this screen is authenticated except when opened as part of a separate public guest/token flow. Access is decided by `viewAllowed`, configurable role settings, and any explicit checks below; it is not proof of server authorization. See [role matrix](../06-roles-and-permissions.md).

## Observed functionality

Tracks external/authority complaints with edit, reply, follow-up, forwarding, mark-not-complaint, restore-for-review and Excel actions. A forwarding request sends an ID, hotel, recipient and note to the Worker; actual email delivery and authorization remain unverified.

## Components and data

- Core implementation: [src/core/complaints.ts:1](../../src/core/complaints.ts#L1) and delegated events in [src/core/main.ts:1](../../src/core/main.ts#L1).
- Shared components directly imported: `Act`, `Icon`, `ListDetail`, `PageHeader`, `gloss`; helper calls may render additional shared or legacy markup.
- Direct in-memory collection references in the view: `extcomplaints`. `S` is the client-scoped view; `RAW` is the loaded source.
- Explicit view-level `can`/`canSee` checks: `complaints`.
- Data sources, error behavior, and demo semantics are shared with [providers](../09-data-providers-and-demo-mode.md); no external service was verified.

## Actions and workflow

Static `data-act`/`Act` values directly present in this screen: `xc-back`, `xc-cfg`, `xc-edit`, `xc-fwd`, `xc-log`, `xc-new`, `xc-notc`, `xc-xlsx`. They are delegated through `src/core/main.ts`; dynamic action names and child-component actions are not fully captured by this list. Review the core implementation for validation, status transitions and writes before relying on an action. The related flow and data can affect other modules; see [business workflows](../10-business-workflows.md) and [data models](../07-data-models.md).

## Forms and dialogs

Related modal source: [src/modals/ComplaintModals.tsx:1](../../src/modals/ComplaintModals.tsx#L1). The table lists statically identifiable fields in those files; a shared modal file may serve multiple screens. `required` below means the HTML attribute is present, not a complete list of JavaScript validation.

| Field identifier | Input | HTML required | maxLength | Source |
|---|---|---|---|---|
| `m_d` | date | required | not declared | [src/modals/ComplaintModals.tsx:54](../../src/modals/ComplaintModals.tsx#L54) |
| `m_t` | time | required | not declared | [src/modals/ComplaintModals.tsx:55](../../src/modals/ComplaintModals.tsx#L55) |
| `m_h` | select | not marked required | not declared | [src/modals/ComplaintModals.tsx:57](../../src/modals/ComplaintModals.tsx#L57) |
| `m_room` | input | required | 10 | [src/modals/ComplaintModals.tsx:58](../../src/modals/ComplaintModals.tsx#L58) |
| `m_tk` | input | not marked required | 30 | [src/modals/ComplaintModals.tsx:60](../../src/modals/ComplaintModals.tsx#L60) |
| `m_cbk` | input | not marked required | 40 | [src/modals/ComplaintModals.tsx:61](../../src/modals/ComplaintModals.tsx#L61) |
| `m_type` | select | not marked required | not declared | [src/modals/ComplaintModals.tsx:64](../../src/modals/ComplaintModals.tsx#L64) |
| `m_dept` | select | not marked required | not declared | [src/modals/ComplaintModals.tsx:65](../../src/modals/ComplaintModals.tsx#L65) |
| `m_sla` | number | not marked required | not declared | [src/modals/ComplaintModals.tsx:66](../../src/modals/ComplaintModals.tsx#L66) |
| `m_desc` | textarea | required | not declared | [src/modals/ComplaintModals.tsx:67](../../src/modals/ComplaintModals.tsx#L67) |
| `m_act` | textarea | not marked required | not declared | [src/modals/ComplaintModals.tsx:70](../../src/modals/ComplaintModals.tsx#L70) |
| `m_ca` | datetime-local | not marked required | not declared | [src/modals/ComplaintModals.tsx:74](../../src/modals/ComplaintModals.tsx#L74) |
| `m_rcv` | input | not marked required | 60 | [src/modals/ComplaintModals.tsx:75](../../src/modals/ComplaintModals.tsx#L75) |
| `rc_ap` | checkbox | not marked required | not declared | [src/modals/ComplaintModals.tsx:78](../../src/modals/ComplaintModals.tsx#L78) |
| `rc_call` | checkbox | not marked required | not declared | [src/modals/ComplaintModals.tsx:79](../../src/modals/ComplaintModals.tsx#L79) |
| `rc_comp` | select | not marked required | not declared | [src/modals/ComplaintModals.tsx:80](../../src/modals/ComplaintModals.tsx#L80) |
| `rc_note` | input | not marked required | 120 | [src/modals/ComplaintModals.tsx:81](../../src/modals/ComplaintModals.tsx#L81) |
| `m_act` | textarea | required | not declared | [src/modals/ComplaintModals.tsx:97](../../src/modals/ComplaintModals.tsx#L97) |
| `x_no` | input | required | not declared | [src/modals/ComplaintModals.tsx:119](../../src/modals/ComplaintModals.tsx#L119) |
| `x_d` | date | required | not declared | [src/modals/ComplaintModals.tsx:120](../../src/modals/ComplaintModals.tsx#L120) |
| `x_t` | time | not marked required | not declared | [src/modals/ComplaintModals.tsx:120](../../src/modals/ComplaintModals.tsx#L120) |
| `x_h` | select | not marked required | not declared | [src/modals/ComplaintModals.tsx:121](../../src/modals/ComplaintModals.tsx#L121) |
| `x_a` | select | not marked required | not declared | [src/modals/ComplaintModals.tsx:122](../../src/modals/ComplaintModals.tsx#L122) |
| `x_ao` | input | not marked required | not declared | [src/modals/ComplaintModals.tsx:122](../../src/modals/ComplaintModals.tsx#L122) |
| `x_c` | input | required | not declared | [src/modals/ComplaintModals.tsx:125](../../src/modals/ComplaintModals.tsx#L125) |
| `x_n` | input | not marked required | not declared | [src/modals/ComplaintModals.tsx:125](../../src/modals/ComplaintModals.tsx#L125) |
| `x_b` | input | not marked required | not declared | [src/modals/ComplaintModals.tsx:126](../../src/modals/ComplaintModals.tsx#L126) |
| `x_bs` | select | not marked required | not declared | [src/modals/ComplaintModals.tsx:126](../../src/modals/ComplaintModals.tsx#L126) |
| `x_r` | input | not marked required | not declared | [src/modals/ComplaintModals.tsx:127](../../src/modals/ComplaintModals.tsx#L127) |
| `x_s` | input | required | not declared | [src/modals/ComplaintModals.tsx:130](../../src/modals/ComplaintModals.tsx#L130) |
| `x_sm` | textarea | not marked required | not declared | [src/modals/ComplaintModals.tsx:130](../../src/modals/ComplaintModals.tsx#L130) |
| `x_hr` | number | not marked required | not declared | [src/modals/ComplaintModals.tsx:133](../../src/modals/ComplaintModals.tsx#L133) |
| `x_dl` | input | not marked required | not declared | [src/modals/ComplaintModals.tsx:134](../../src/modals/ComplaintModals.tsx#L134) |
| `x_o` | input | not marked required | not declared | [src/modals/ComplaintModals.tsx:134](../../src/modals/ComplaintModals.tsx#L134) |
| `x_rp` | textarea | not marked required | not declared | [src/modals/ComplaintModals.tsx:135](../../src/modals/ComplaintModals.tsx#L135) |
| `x_ra` | datetime-local | not marked required | not declared | [src/modals/ComplaintModals.tsx:136](../../src/modals/ComplaintModals.tsx#L136) |
| `x_ot` | input | not marked required | not declared | [src/modals/ComplaintModals.tsx:136](../../src/modals/ComplaintModals.tsx#L136) |
| `x_nt` | textarea | not marked required | not declared | [src/modals/ComplaintModals.tsx:138](../../src/modals/ComplaintModals.tsx#L138) |
| `xf_h` | select | not marked required | not declared | [src/modals/ComplaintModals.tsx:152](../../src/modals/ComplaintModals.tsx#L152) |
| `xf_to` | input | not marked required | not declared | [src/modals/ComplaintModals.tsx:153](../../src/modals/ComplaintModals.tsx#L153) |
| `xf_n` | textarea | not marked required | not declared | [src/modals/ComplaintModals.tsx:154](../../src/modals/ComplaintModals.tsx#L154) |
| `xs_a` | checkbox | not marked required | not declared | [src/modals/ComplaintModals.tsx:168](../../src/modals/ComplaintModals.tsx#L168) |
| `xs_c` | select | not marked required | not declared | [src/modals/ComplaintModals.tsx:169](../../src/modals/ComplaintModals.tsx#L169) |
| `xs_h` | number | not marked required | not declared | [src/modals/ComplaintModals.tsx:170](../../src/modals/ComplaintModals.tsx#L170) |
| `xs_n` | input | not marked required | not declared | [src/modals/ComplaintModals.tsx:171](../../src/modals/ComplaintModals.tsx#L171) |
| `xs_cc` | input | not marked required | not declared | [src/modals/ComplaintModals.tsx:172](../../src/modals/ComplaintModals.tsx#L172) |
| `xs_al` | checkbox | not marked required | not declared | [src/modals/ComplaintModals.tsx:173](../../src/modals/ComplaintModals.tsx#L173) |
| `em_to` | input | required | not declared | [src/modals/ComplaintModals.tsx:187](../../src/modals/ComplaintModals.tsx#L187) |
| `em_s` | input | not marked required | 200 | [src/modals/ComplaintModals.tsx:188](../../src/modals/ComplaintModals.tsx#L188) |
| `em_t` | textarea | not marked required | not declared | [src/modals/ComplaintModals.tsx:189](../../src/modals/ComplaintModals.tsx#L189) |
| `em_a` | checkbox | not marked required | not declared | [src/modals/ComplaintModals.tsx:190](../../src/modals/ComplaintModals.tsx#L190) |
| `m_mail` | textarea | not marked required | not declared | [src/modals/ComplaintModals.tsx:202](../../src/modals/ComplaintModals.tsx#L202) |

## Limitations

This document records source-level behavior; individual journeys, actual provider authorization, saves, external notifications and production data were not runtime-verified. Demo writes are in-memory only after initialization, with the separate Firebase demo-gate caveat described in [demo mode](../09-data-providers-and-demo-mode.md). Form tables are an index, not a substitute for validation in core handlers.

## Action dispatch references

- `xc-back` → [dispatcher](../../src/core/main.ts#L626).
- `xc-cfg` → [dispatcher](../../src/core/main.ts#L624).
- `xc-edit` → [dispatcher](../../src/core/main.ts#L621).
- `xc-fwd` → [dispatcher](../../src/core/main.ts#L625).
- `xc-log` → [dispatcher](../../src/core/main.ts#L629).
- `xc-new` → [dispatcher](../../src/core/main.ts#L620).
- `xc-notc` → [dispatcher](../../src/core/main.ts#L626).
- `xc-xlsx` → [dispatcher](../../src/core/main.ts#L623).

## Client data types

[`ExtComplaint`](../07-data-models.md#extcomplaint), [`XcState`](../07-data-models.md#xcstate). These are view-level types; optional markers do not establish server validation.
