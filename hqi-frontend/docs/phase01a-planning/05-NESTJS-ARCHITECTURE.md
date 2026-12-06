# Proposed NestJS architecture

[Planning index](README.md) · [API contracts](07-API-CONTRACTS.md) · [Data design](06-MYSQL-DATABASE-DESIGN.md)

[Proposed] A single modular NestJS TypeScript application at the requested future backend location, using MySQL and versioned migrations; no project exists as part of this planning task. TypeORM, Swagger and the HTTP adapter are proposed tooling, subject to compatibility/approval, not a stack replacement. No Redis, broker, microservice or unrelated integration is required.

```mermaid
flowchart LR
 React --> API[NestJS controllers + DTO validation]
 API --> Guards[Auth + capability + hotel / department / ownership]
 Guards --> Services[Domain services / transactions]
 Services --> DB[(MySQL)]
 Services --> Files[Private evidence storage]
 Job[Idempotent escalation worker] --> Services
 Services --> Audit[Server audit events]
```

| Proposed module | Responsibilities | Sprint |
|---|---|---|
| Config / Database | validate environment, UTC connections, migrations, health/readiness | S01 |
| Auth / Sessions | password login, refresh rotation, logout, must-change, rate limits; short-lived access and revocable refresh proposed | S01 |
| Users / Membership / Hotels / Departments | approved role assignments and server-scoped identity | S01 |
| Permissions | explicit capability, hotel, department, ownership, field and token policies | S01 onward |
| Compatibility adapter | constrained Firestore-like get/list/changes/write mapping to typed services only; reject unknown resources, fields and operations | S01 onward |
| Private Files / Audit | content validation, authorized streaming and immutable server audit | S01 |
| Complaints / Guest / Escalation / Quality sampling | intake, category SLA, closure and verification, token flow, durable job | S02 |
| Inspections / Walks / CAPA / Department links | ordered forms, results, transactional findings, scoped token reply and independent verification | S03 |
| Reviews / Approved import | manual reviews, validation, preview/commit and duplicate policy after approval | S04 |
| Reports | scoped existing data contract and approved aggregates only if needed | S01–S05 |

Controllers are thin; DTO validation rejects unknown fields, services own authorization-aware transactions, domain events/audit are written on server, and a centralized error filter returns safe stable errors. An optional `/db` compatibility facade is **not** an unrestricted generic database API: policy-check collection, operator, selected fields, server-applied predicates, object state and rate/size limits; mutations dispatch to domain services, and sensitive workflow transitions use dedicated commands. Approve this compatibility tradeoff versus a typed-endpoint-only adapter before implementation. D1 `runTransaction` is not truly atomic ([d1](../../src/data/d1.ts#L165)).

Proposed access JWT in memory plus rotating HttpOnly Secure SameSite refresh cookie requires explicit CSRF protections for cookie-authenticated requests and a documented CORS/origin policy; alternatives need review. Avoid putting tokens in URLs/localStorage. Validate MIME and actual bytes, size, media content, safe SVG policy if ever needed; store privately with opaque keys and authorized file lookup. JWT/cookie details and file store infrastructure remain approval items.

Proposed business timezone `Asia/Riyadh` with UTC instants in MySQL, explicit-offset ISO API serialization and Riyadh date boundaries. Existing `datetime` values are local wall time and must not be reinterpreted blindly; ask for confirmation of historical semantics, operational deadlines and reporting boundaries. Server-authoritative clock and single-writer/lease or DB lock plus unique `(complaint,level)` prevent job duplication. Configurable timing/channel awaits OQ-02/03. MySQL-backed scheduling/locking avoids mandatory extra services; monitor worker restart and overdue backlog.
