# HQI · EMAAR Direction 03 — changelog

## Batch 2 — all screens (approved direction)
- **Font:** Qomra Arabic (Light 300 / Regular 400 / Medium 500 / Bold 600–700 / Black 900) from the client's brand Drive folder, converted to WOFF2 in `public/fonts/`. IBM Plex Sans Arabic stays loaded for the protected logo and for the report papers.
- **Rail (light theme, desktop):** ivory `#F6F1E8`. The logo is unchanged and sits on a charcoal plate. The active item is a quiet filled state, with no side line and no outline. Dark theme and the phone bar keep the charcoal rail.
- **Cards:** flat, 1px hairline, 14px radius, no shadow, no hover lift. No decorative side stripes anywhere (KPI, AI log, CAPA late, settings nav, training, RCA, verify, late table rows). State is shown by the pill and label only.
- **Surfaces:** lighter secondary surface in light mode (`#F6F2EB`), so item boxes read as white on ivory instead of beige blocks.
- **Remaining green bands** → charcoal feature surface (account cover, AI band and drawer, floating AI button).
- **Gold buttons** → outlined gold-ink (login keeps its filled gold).
- **Links in screens** → gold-ink.

## Batch 1 — shell, يومي/لوحتي, complaints, rounds, CAPA, department notes, login, mobile
See `BATCH1.md`.

## Frozen and verified
- `src/legacy/legacy.css`, `src/shell/Shell.tsx` (Lockup), every `.tsx` view, component and modal: byte-identical to the baseline.
- `public/` brand, icon and manifest files: byte-identical. `public/fonts/` is new.
- Reports, PDF, Word and PPT: report papers on الأسبوعي/الشهري and تقرير التدريب are pixel-identical before and after. Generic table, pill, card and font rules exclude `.paper`.

## Rollback
Remove `import './styles/emaar/tokens.css'` and `import './styles/emaar/theme.css'` from `src/main.tsx`. Optionally delete `public/fonts/`.
