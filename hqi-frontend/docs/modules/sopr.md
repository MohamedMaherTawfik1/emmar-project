# Department SOP reports

[Documentation index](../README.md) · [Module index](README.md) · [Routes](../04-routes-and-navigation.md) · [Roles](../06-roles-and-permissions.md)

## Purpose and entry

The `sopr` screen supports department training plans and reports. It is registered at `#sopr` ([src/views/index.ts:53](../../src/views/index.ts#L53)) and rendered by [src/views/SopReportsView.tsx:1](../../src/views/SopReportsView.tsx#L1). The router uses hash navigation; this screen is authenticated except when opened as part of a separate public guest/token flow. Access is decided by `viewAllowed`, configurable role settings, and any explicit checks below; it is not proof of server authorization. See [role matrix](../06-roles-and-permissions.md).

## Observed functionality

Department training/SOP report screen for plans and reports, including report creation/editing and PowerPoint. Department scope differs from full training access.

## Components and data

- Core implementation: [src/core/training.ts:1](../../src/core/training.ts#L1) and delegated events in [src/core/main.ts:1](../../src/core/main.ts#L1).
- Shared components directly imported: `Act`, `Icon`, `TrainingParts`, `PageHeader`, `Runs`, `gloss`; helper calls may render additional shared or legacy markup.
- Direct in-memory collection references in the view: `trplan`, `trreports`. `S` is the client-scoped view; `RAW` is the loaded source.
- Explicit view-level `can`/`canSee` checks: `training`.
- Data sources, error behavior, and demo semantics are shared with [providers](../09-data-providers-and-demo-mode.md); no external service was verified.

## Actions and workflow

Static `data-act`/`Act` values directly present in this screen: `sopr-edit`, `sopr-new`, `sopr-ppt`. They are delegated through `src/core/main.ts`; dynamic action names and child-component actions are not fully captured by this list. Review the core implementation for validation, status transitions and writes before relying on an action. The related flow and data can affect other modules; see [business workflows](../10-business-workflows.md) and [data models](../07-data-models.md).

## Forms and dialogs

Related modal source: [src/modals/TrainingModals.tsx:1](../../src/modals/TrainingModals.tsx#L1), [src/modals/SopModals.tsx:1](../../src/modals/SopModals.tsx#L1). The table lists statically identifiable fields in those files; a shared modal file may serve multiple screens. `required` below means the HTML attribute is present, not a complete list of JavaScript validation.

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

- `sopr-edit` → [dispatcher](../../src/core/main.ts#L242).
- `sopr-new` → [dispatcher](../../src/core/main.ts#L234).
- `sopr-ppt` → [dispatcher](../../src/core/main.ts#L243).

## Client data types

[`SopReport`](../07-data-models.md#sopreport). These are view-level types; optional markers do not establish server validation.
