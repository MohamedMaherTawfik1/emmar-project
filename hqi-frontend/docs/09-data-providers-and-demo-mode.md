# Data providers and demo

[Documentation index](README.md) · [Modules](modules/README.md)

Three implementations are visible: Firebase compat, a Worker-backed D1 adapter and an empty demo `Db` ([backend](../src/data/backend.ts#L13), [d1](../src/data/d1.ts#L25)). Demo is requested by `?demo` or `HQI_FORCE_DEMO`; a gate reads public Firebase settings when configured, defaults to enabled with a date cutoff, and attempts a `demoVisits` write when allowed ([session](../src/core/session.ts#L41)). Thus the comment claiming nothing contacts the database in demo is not fully accurate. After entry the demo provider's writes are no-ops and `demoSave`/`demoDel` update in-memory `RAW`/`S`; reload resets seeded records ([session](../src/core/session.ts#L109), [demoData](../src/data/demoData.ts#L1)).

The demo starts a quality-role stand-in; it does not prove real login or authorization. Browser preferences still persist via local/session storage (language, theme, navigation, filters, demo-visit identifier, selected DB); demo does not imply absolutely no browser persistence. Date-window defaults are documented in [collections](../src/data/collections.ts#L34), with a session option to load all. D1 subscriptions poll every 45 seconds and on return to visibility. Actual external provider status, rules and data integrity were not tested.
