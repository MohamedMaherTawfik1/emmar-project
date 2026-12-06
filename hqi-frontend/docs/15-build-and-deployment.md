# Build and deployment

[Documentation index](README.md) · [Modules](modules/README.md)

Scripts in [package.json](../package.json): `npm run dev` (Vite), `npm run typecheck` (`tsc -b`), `npm run build` (`tsc -b && vite build`) and `npm run preview`. Static output goes to `dist`; `public/_headers`, service worker and static configuration participate in hosting ([vite.config.ts](../vite.config.ts), [public/sw.js](../public/sw.js), [public/_headers](../public/_headers)). The source README describes static hosting and cache behavior; those deployment settings were not validated on a real host. See [baseline](16-testing-and-baseline.md) for actual results. No deployment was performed.
