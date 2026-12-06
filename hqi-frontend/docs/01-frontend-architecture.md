# Frontend architecture

[Documentation index](README.md) · [Modules](modules/README.md)

```mermaid
flowchart LR
  HTML[index.html] --> Main[main.tsx Firebase compat and React]
  Main --> App[App / Shell / PageHost]
  App --> Views[31 React views + modals + reports]
  Views --> Bridge[window.HQI bridge and external-store ticks]
  Bridge --> Core[core state, actions, calculations]
  Core --> Store[session DB, RAW and scoped S]
  Store --> Firebase[Firebase Auth / Firestore]
  Store --> D1[D1 adapter via Worker]
  Store --> Demo[Demo in-memory data]
```

`App` initializes shell, modals, document renderers and core ([App.tsx](../src/App.tsx)); `main.tsx` exposes Firebase compat and mounts React. `core/main.ts` initializes shared globals, registers delegated `data-act` events and selects public vs app startup. The bridge exposes legacy-compatible state/actions; `useSyncExternalStore` invalidation redraws screens ([bridge/hqi.ts](../src/bridge/hqi.ts#L1), [shell/Pages.tsx](../src/shell/Pages.tsx#L1)). `RAW` contains loaded collections; `S` is scoped for the current identity ([collections](../src/data/collections.ts#L11)). Full provider contracts and their limits are in [API](08-api-contracts.md).

Data errors are handled inconsistently: there are explicit toasts, loading/offline modes and catches, while some async branches log or swallow errors. `PageBoundary` makes a failed screen empty and rethrows asynchronously; it does not supply a rich recovery UI ([Pages.tsx](../src/shell/Pages.tsx#L35)).
