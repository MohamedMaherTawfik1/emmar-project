# Project overview

[Documentation index](README.md) · [Modules](modules/README.md)

HQI is a hotel-quality and operations interface covering staff work, guest-facing forms, quality checks, complaints, reviews, corrective actions, reports, training and administration. Its 31 registered React screen keys are catalogued in [modules](modules/README.md); that screen-oriented count is not a claim about separate backend services. Public guest and token-based views are separate from those keys.

The current bundle is a frontend, not proof of a working backend. It contains Firebase compat integration, a Cloudflare Worker/D1-style adapter, and a demo provider. External services, deployed rules, authorization, data persistence, and end-to-end workflows were not tested. [Source](../src/data/backend.ts#L13) · [Entry](../src/main.tsx#L1) · [existing handoff](../HANDOFF.md).

Existing phase-related material is preserved and not analyzed as scope for this documentation. Read [known risks](17-known-issues-and-risks.md) and [baseline](16-testing-and-baseline.md) before treating the application as production ready.
