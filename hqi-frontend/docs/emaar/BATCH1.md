# Direction 03 — EMAAR Operational Intelligence · Batch 1 (checkpoint)

Visual-only refinement. No label, card, route, permission, calculation, report or export change.

## What changed
| Area | Change |
|---|---|
| Tokens | `src/styles/emaar/tokens.css` (from `DESIGN_TOKENS.json`, package V1) |
| Theme layer | `src/styles/emaar/theme.css` — maps the legacy variables (`--bg`, `--navy`, `--gold`, …) to the tokens, light + dark + system |
| Shell / rail | Charcoal rail in both themes, 2px gold active indicator, quieter group headers, rail text pinned to light-on-charcoal in dark mode |
| Phone bar | Blurred charcoal bar, gold top indicator on the active tab, 44px targets |
| Login | Ivory surface, charcoal primary button, gold secondary; background art and logo unchanged |
| يومي / لوحتي | Bento: 7/5 asymmetric columns, KPI band with an anchor tile (first KPI, wider, charcoal), status rule per tile, tabular numbers |
| Complaints | Charcoal table head, quiet day rows, department tiles with a thin gold rule |
| CAPA / Dept notes / Rounds | List–detail on white surfaces, hairline rows, gold-soft selection, red late indicator |
| Controls | Buttons 40px (44px on phones), inputs with token borders and focus ring, segmented tabs |

## Not changed (frozen)
- `src/legacy/legacy.css` — byte-identical to the baseline (logo rules `.hq-*`, `--hq-emb` included).
- `src/shell/Shell.tsx` (`Lockup`) — byte-identical.
- All brand/icon/favicon assets and `manifest.webmanifest` — byte-identical.
- Every `.tsx` view, component and modal — untouched. Bento is CSS grid only; DOM order is the same.
- Report / PDF / Word / PPT output.

## Rollback
Remove these two lines from `src/main.tsx`:
```ts
import './styles/emaar/tokens.css';
import './styles/emaar/theme.css';
```

## Known limits (batch 1)
- Qomra Arabic is not supplied, so IBM Plex Sans Arabic stays.
- Screens outside batch 1 already pick up the new colours through the variables; their component-level polish is batch 2.
- Hardcoded colours remain in later-batch screens (`.mr-*`, `.wkl-*`, `.paper` previews, guest pages).
