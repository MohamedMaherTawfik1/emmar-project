# File storage, exports and QR

[Documentation index](README.md) · [Modules](modules/README.md)

Image/photo data is read as data URLs and may use an authenticated Worker `/file/raw` upload with `id` and hotel, `/file/raw` download, legacy `/file/get`, or `/file/del`; the worker feature check comes from `/health` ([session](../src/core/session.ts#L396)). Other document/file data uses Firestore-like collections, including `docfiles`; video may be compressed/chunked ([rounds](../src/core/rounds.ts#L440), [operations](../src/core/operations.ts#L192)). Exact backend storage policies and server limits are unverified.

Guest links are generated with query parameters and rendered into QR codes; walks and shared videos use opaque tokens ([reviews](../src/core/reviews.ts#L489), [rounds](../src/core/rounds.ts#L994)). Reports support client-rendered print/PDF/Word/XLSX and selected email or presentation flows; dynamic library loading is in [reports](../src/core/reports.ts) and [main](../src/core/main.ts#L791). Never assume possession of a client-generated link enforces access server-side.
