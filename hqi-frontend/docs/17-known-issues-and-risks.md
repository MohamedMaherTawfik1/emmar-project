# Known issues and risks

[Documentation index](README.md) · [Modules](modules/README.md)

These are source-backed findings, not penetration-test results.

| Severity | Finding | Evidence |
|---|---|---|
| High | Browser-side hotel scoping and role checks are not server authorization; an empty hotel restriction returns all loaded records. Actual Firestore rules/Worker authorization are unavailable. | [session](../src/core/session.ts#L356), [accounts](../src/core/accounts.ts#L119) |
| High | Public guest complaint/survey writes and token-link operations rely on external provider policies not in this repository; anonymous abuse protection is unverified. | [reviews](../src/core/reviews.ts#L588), [rounds](../src/core/rounds.ts#L994) |
| Medium | `?demo` gate may read Firebase settings and write `demoVisits`, contrary to the adjacent fully-local comment. | [session](../src/core/session.ts#L41) |
| Medium | D1 transaction facade reads then batches without observable transactional isolation; cross-collection operations can race. | [d1](../src/data/d1.ts#L165) |
| Medium | Local time/date arithmetic is mixed with ISO timestamps; behavior across user timezones is not established. | [kpi](../src/core/kpi.ts#L23), [domain](../src/core/domain.ts#L39) |
| Medium | Many domain records are broad `any` and mutations include swallowed asynchronous failures, limiting contract assurance. | [collections](../src/data/collections.ts#L8), [rounds](../src/core/rounds.ts#L177) |
| Medium | Tests and lint scripts are absent from package.json; important external and role flows remain unverified. | [package.json](../package.json) |
| Low | `#sopf` is a compatibility redirect, not a separately accessible screen. | [Pages](../src/shell/Pages.tsx#L56) |
| Low | Page render errors leave an empty page and are rethrown asynchronously. | [Pages](../src/shell/Pages.tsx#L35) |

No security or dependency audit was performed; the list is not a complete vulnerability assessment. No issues were fixed.
