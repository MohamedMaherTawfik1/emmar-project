# Current API and provider contracts

[Documentation index](README.md) · [Modules](modules/README.md)

`Db` is a Firestore-like client interface with `collection/doc`, query filters/order/limit, snapshots, batched writes and transaction-shaped callbacks ([types](../src/data/types.ts#L7)). Default provider selection is Firebase; a query/session override and last-known setting can choose D1 ([backend](../src/data/backend.ts#L13)). The D1 adapter posts JSON to `/db`, optionally adds a Firebase ID-token bearer header, and expects `ok`, `code`, `message` and operation-specific `doc`, `docs`, `cols` and `now` fields ([d1](../src/data/d1.ts#L25)).

| Operation | Request fields | Client behavior |
|---|---|---|
| `get` | `op,col,id` | returns `doc` or absent snapshot |
| `list` | `op,col,where,order,limit` | returns `docs`; some pagination is client-side |
| `write` | `op,writes[]` where each has `type,col,id,data?,merge?` | update in-memory listeners, chunks of 400 |
| `changes` | `op,cols,since` | poll every 45 seconds and on visibility; response `now,cols` |

`runTransaction` is implemented as separate reads followed by a batch, and does not itself establish server-side isolation ([d1](../src/data/d1.ts#L165)). `worker(path, body, token)` chooses POST when a body is supplied, GET otherwise, returns parsed JSON and throws `{code,message}` on failures ([messaging](../src/core/messaging.ts#L39)). File raw upload/download has a separate text/data contract ([file storage](13-file-storage-and-uploads.md)). The table below is an inventory of literal Worker paths detected at call sites, not a claim that these services work. Dynamic `/admin/<name>` and conditional OTP paths are listed separately.
| Worker path | Call site |
|---|---|
| `/file/migrate` | [src/core/accounts.ts:555](../src/core/accounts.ts#L555) |
| `/db/status` | [src/core/accounts.ts:582](../src/core/accounts.ts#L582) |
| `/db/cols` | [src/core/accounts.ts:595](../src/core/accounts.ts#L595) |
| `/db/import` | [src/core/accounts.ts:599](../src/core/accounts.ts#L599) |
| `/db/switch` | [src/core/accounts.ts:606](../src/core/accounts.ts#L606) |
| `/db/export` | [src/core/accounts.ts:609](../src/core/accounts.ts#L609) |
| `/db/switch` | [src/core/accounts.ts:610](../src/core/accounts.ts#L610) |
| `/xc/forward` | [src/core/complaints.ts:184](../src/core/complaints.ts#L184) |
| `/msg/poke` | [src/core/guests.ts:414](../src/core/guests.ts#L414) |
| `/wa/templates` | [src/core/guests.ts:582](../src/core/guests.ts#L582) |
| `/mail/send` | [src/core/guests.ts:804](../src/core/guests.ts#L804) |
| `/mail/send` | [src/core/guests.ts:982](../src/core/guests.ts#L982) |
| `/mail/send` | [src/core/guests.ts:1002](../src/core/guests.ts#L1002) |
| `/mail/send` | [src/core/guests.ts:1015](../src/core/guests.ts#L1015) |
| `/mail/send` | [src/core/guestVoice.ts:83](../src/core/guestVoice.ts#L83) |
| `/automail/test` | [src/core/main.ts:288](../src/core/main.ts#L288) |
| `/mail/send` | [src/core/main.ts:414](../src/core/main.ts#L414) |
| `/automail/test` | [src/core/main.ts:707](../src/core/main.ts#L707) |
| `/automail/test` | [src/core/main.ts:714](../src/core/main.ts#L714) |
| `/automail/test` | [src/core/main.ts:718](../src/core/main.ts#L718) |
| `/deleg/people` | [src/core/messaging.ts:164](../src/core/messaging.ts#L164) |
| `/deleg/set` | [src/core/messaging.ts:168](../src/core/messaging.ts#L168) |
| `/deleg/cancel` | [src/core/messaging.ts:174](../src/core/messaging.ts#L174) |
| `/av/link` | [src/core/nav.ts:105](../src/core/nav.ts#L105) |
| `/mail/send` | [src/core/reports.ts:807](../src/core/reports.ts#L807) |
| `/ai/rewrite` | [src/core/rounds.ts:567](../src/core/rounds.ts#L567) |
| `/walk/link` | [src/core/rounds.ts:938](../src/core/rounds.ts#L938) |
| `/mail/send` | [src/core/rounds.ts:951](../src/core/rounds.ts#L951) |
| `/av/view` | [src/core/rounds.ts:1006](../src/core/rounds.ts#L1006) |
| `/av/part` | [src/core/rounds.ts:1007](../src/core/rounds.ts#L1007) |
| `/walk/view` | [src/core/rounds.ts:1023](../src/core/rounds.ts#L1023) |
| `/walk/view` | [src/core/rounds.ts:1024](../src/core/rounds.ts#L1024) |
| `/walk/photo` | [src/core/rounds.ts:1028](../src/core/rounds.ts#L1028) |
| `/walk/photo` | [src/core/rounds.ts:1029](../src/core/rounds.ts#L1029) |
| `/walk/reply` | [src/core/rounds.ts:1060](../src/core/rounds.ts#L1060) |
| `/walk/view` | [src/core/rounds.ts:1061](../src/core/rounds.ts#L1061) |
| `/file/get` | [src/core/session.ts:421](../src/core/session.ts#L421) |
| `/file/del` | [src/core/session.ts:431](../src/core/session.ts#L431) |
| `/mail/send` | [src/core/training.ts:237](../src/core/training.ts#L237) |
| `/notify/trainer` | [src/core/training.ts:299](../src/core/training.ts#L299) |
| `/mail/send` | [src/core/training.ts:381](../src/core/training.ts#L381) |
| `/notify/trainer` | [src/core/training.ts:467](../src/core/training.ts#L467) |

Additional paths: `/otp/send`, `/otp/verify`, `/otp/email/send`, `/otp/email/verify` are selected conditionally ([signin](../src/core/signin.ts#L49)); `/health`, `/diag`, `/file/raw`, `/file/get`, `/file/del` and dynamically named `/admin/…` are used by session and messaging. The `?g=c|s|r`, `?w=…`, `?avt=…` routes are browser startup modes, not assumed server endpoints. See [integration reference](18-backend-integration-reference.md). Payload fields and full response behavior of external services are only documented where visible at call sites; server implementation and protection are unverified.

## Selected endpoint payloads observed at call sites

| Method / path | Input and observed output | Source |
|---|---|---|
| GET `/health` | no body; consumes capability flags including `dbMain`, `files`, `wa` and `mail` | [backend](../src/data/backend.ts#L28), [session](../src/core/session.ts#L396) |
| POST `/guest/c` | `{id,k,ans?}`; guest confirmation/reopen | [reviews](../src/core/reviews.ts#L539) |
| POST `/otp/send`, `/otp/email/send` | `{phone}` or `{email}` | [signin](../src/core/signin.ts#L88) |
| POST `/otp/verify`, `/otp/email/verify` | `{phone,code}` or `{email,code}`; consumes `token` for Firebase custom-token sign-in | [signin](../src/core/signin.ts#L88) |
| POST `/deleg/people`, `/deleg/set`, `/deleg/cancel` | `{}`, `{to,from,until}`, `{}` respectively; `people` consumed by selection UI; bearer token | [messaging](../src/core/messaging.ts#L164) |
| POST `/walk/link` | `{walkId,dept}`; bearer token | [rounds](../src/core/rounds.ts#L937) |
| GET `/walk/view?t=…`, `/walk/photo?t=…&id=…` | token query; view payload or `data` | [rounds](../src/core/rounds.ts#L1013) |
| POST `/walk/reply` | `{t,id,status,note,eta,name,photo}`; reloads view after success | [rounds](../src/core/rounds.ts#L1046) |
| POST `/av/link` | `{auditId}` with bearer; consumes `token` | [nav](../src/core/nav.ts#L105) |
| GET `/av/view?t=…&vi=…`, `/av/part?t=…&id=…` | token query; part response consumes `data` | [rounds](../src/core/rounds.ts#L997) |
| POST `/xc/forward` | `{id,hotel,to,note}` with bearer | [complaints](../src/core/complaints.ts#L184) |
| POST `/ai/rewrite` | `{items:[{id,text,area,type}]}` with bearer | [rounds](../src/core/rounds.ts#L561) |
| POST `/notify/trainer` | `{kind,id}` with bearer; notification failures can be ignored | [training](../src/core/training.ts#L299) |
| POST `/mail/send` | `{to,subject,text,attachment}` at one call site; other callers differ | [guests](../src/core/guests.ts#L804) |
| POST `/file/raw?id=…&hotel=…` | text/plain data, bearer; GET `/file/raw?id=…` returns stored data | [session](../src/core/session.ts#L403) |
| POST `/file/get`, `/file/del` | `{ids:[id]}` returns `files`; `{id}` deletes; bearer | [session](../src/core/session.ts#L414) |
| POST `/db/status`, `/db/cols`, `/db/import`, `/db/export`, `/db/switch` | administrative migration/switch controls; call sites use `{}`, `{col,cur}`, `{cur}`, `{to}` as applicable | [accounts](../src/core/accounts.ts#L582) |

The listed call sites demonstrate client expectations, not a verified server specification. Other calls remain indexed above.
