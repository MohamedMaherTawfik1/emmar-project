# Environment and configuration

[Documentation index](README.md) · [Modules](modules/README.md)

`index.html` loads `/firebase-config.js`; values are client-visible and must not contain server secrets. Firebase compat/emulator switches are consulted in [session](../src/core/session.ts#L37). The default Worker URL and `?db=d1|firebase` selection are implemented in [backend](../src/data/backend.ts#L13); settings may override the Worker URL. Do not copy real config values into documentation. No `VITE_` application environment variable contract was established in source. Browser storage includes `qa-lang`, `qa-theme`, `qa-navopen`, `hqi_dbm`, `hqi_db`, and UI preferences; some other keys contain workflow state. Public guest query keys include `g`, `h`, `n`; walk/video modes use `w`, `avt`, `vi` ([reviews](../src/core/reviews.ts#L489), [rounds](../src/core/rounds.ts#L994)). Server rules and current deployed settings are unverified.
