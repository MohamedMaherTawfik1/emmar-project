# Backend integration reference — current expectations

[Documentation index](README.md) · [Modules](modules/README.md)

This document describes the existing frontend only; it does not design a new backend. The application expects Firebase Auth identity methods, member and settings records, the Firestore-like [`Db`](../src/data/types.ts#L74), nested collections and listener behavior, optional Worker endpoints and file handling. See [contracts](08-api-contracts.md), [models](07-data-models.md), [providers](09-data-providers-and-demo-mode.md), and [roles](06-roles-and-permissions.md).

A provider has to be evaluated against actual callers rather than inferred from names: the D1 adapter uses `get/list/write/changes`, handles selected query operators, optimistic listener updates, and treats transaction-shaped operations as read-then-batch. Client data filters and UI role flags do not establish server isolation. The contract's flexible `Record<string, unknown>` / `any` shapes do not specify complete required fields for every collection. Current external services and any future implementation are unverified.
