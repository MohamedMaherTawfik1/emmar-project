# Technology stack

[Documentation index](README.md) · [Modules](modules/README.md)

Declared versions in [package.json](../package.json): React/React DOM `^18.3.1`, Firebase compat `10.12.2`, Vite `^5.4.21`, TypeScript `^5.9.3`, React type declarations and Vite React plugin. Install is lockfile-driven. React screens and `src/data` use stricter TypeScript settings; legacy-derived `src/core` is deliberately more permissive ([tsconfig.core.json](../tsconfig.core.json), [README](../README.md)). There is no application router or server-state package declared: routing, global state and refresh are custom. CSS combines legacy styles and Emaar tokens; runtime-loaded export/QR libraries exist in core.

The frontend connects to Firebase Auth/Firestore, Firebase Functions and an HTTP Worker/D1 compatibility layer. These are integrations, not evidence that any remote service is currently available.
