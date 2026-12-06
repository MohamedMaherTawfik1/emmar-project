# Testing and runtime baseline

[Documentation index](README.md) · [Modules](modules/README.md)

| Check | Result |
|---|---|
| `npm ci --ignore-scripts --no-audit --no-fund` | Passed; installed locked dependencies locally, without changing the lockfile |
| `npm run typecheck` | Passed (`tsc -b`) |
| `npm run build` | Passed; 177 modules transformed and static assets produced |
| `npm run dev -- --host 127.0.0.1` | Started; local `GET /?demo` returned HTTP 200 with Vite HTML; server stopped |
| lint / automated test suite | No corresponding scripts in package.json; not run |
| Browser roles, saves, public links, Firebase/Worker | Not executed |

The dev-server HTTP request did not execute browser JavaScript. Opening demo in a browser could read Firebase settings and write a demo visit because a Firebase configuration is present; this was avoided. No remote service/database verification was performed. The package has Python comparison utilities under `tools` but the reference application and full browser comparison were not run. Build output and dependencies are generated locally; no application source or tracked configuration was intentionally changed. This folder has no `.git` repository in its ancestry, so Git status and pre-existing changes cannot be determined.

The pre-existing `docs/phase01a/verification/before.sha256` manifest was compared with 157 present files: 155 matched; `README.md` and `HANDOFF.md` differed from that older snapshot. Those two files were read but not modified during this task. This is not a substitute for Git status and does not establish when those earlier differences occurred.

The local dependency install and build generated `node_modules/`, `dist/` and `tsconfig.tsbuildinfo`. An automated safety review blocked the proposed recursive cleanup; its output did not provide a specific reason. These generated artifacts remain in place.
