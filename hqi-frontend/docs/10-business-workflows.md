# Business workflows

[Documentation index](README.md) · [Modules](modules/README.md)

## Public guest complaint and survey

`?g=c` validates room and description, generates a guest token and saves a complaint with `source: qr`, 60-minute SLA and an open Arabic status. `?g=s` requires NPS, and can store optional ratings, contact, room, comment and source; its fallback retries with fewer optional fields if rejected. `?g=r` is the review route. The database used by public forms is selected in `guestDB`; server authorization and abuse controls are unverified ([reviews](../src/core/reviews.ts#L512), [reviews](../src/core/reviews.ts#L588), [session](../src/core/session.ts#L89)).

## Inspection and corrective actions

```mermaid
flowchart LR
 Pick[Choose hotel and checklist] --> Start[Start inspection]
 Start --> Answer[Answer item]
 Answer -->|non-compliant| CAPA[Create linked corrective action]
 Answer -->|answer corrected| Cancel[Remove open automatic action]
 Answer --> Finish[Finish and summarize]
 CAPA --> Department[Department reply and evidence]
 Department --> Quality[Review / closure]
```

See [rounds](../src/core/rounds.ts#L140), [answer](../src/core/rounds.ts#L177), [walks](../src/core/rounds.ts#L506), and [department](../src/core/dept.ts). Writes and status changes are client-orchestrated; they are not proven atomic across collections.

## Other workflows

The individual [screen guides](modules/README.md) list actions and associated form sources for complaints, external complaints, reviews, training, maintenance, reporting, accounts, AI, communications and operations. Cross-module actions include creating CAPA from inspections and other records, RCA from complaints/CAPA, department replies to findings, PDF/Word/XLSX reports and training/SOP flows. `core/main.ts` is the delegated dispatcher; validation and failures live in module handlers. Runtime journeys are unverified, and the per-screen action lists are static inventories rather than exhaustive executed traces.
