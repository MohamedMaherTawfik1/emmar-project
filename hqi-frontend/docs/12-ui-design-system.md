# UI and design system

[Documentation index](README.md) · [Modules](modules/README.md)

The shell and screens use shared buttons, icons, cards, tables, modal and form components under [`src/components`](../src/components), with React views and legacy HTML/CSS mixed. Branding tokens are declared in [`tokens.css`](../src/styles/emaar/tokens.css), [`DESIGN_TOKENS.json`](../src/styles/emaar/DESIGN_TOKENS.json), [`theme.css`](../src/styles/emaar/theme.css) and [`legacy.css`](../src/legacy/legacy.css). Logos and assets are under `public`; no credentials are documented here. `index.html` preloads theme/language, Arabic RTL default and English LTR override; `core/base.ts` contains translation and locale handling ([index](../index.html), [base](../src/core/base.ts#L16)). Responsive behavior includes mobile rail and component/media-query rules; no browser visual verification was performed. Preserve current styles and interaction behavior in future changes.

The public guest interface additionally defines Arabic, English, Turkish and Urdu options in [reviews.ts](../src/core/reviews.ts#L522); the primary authenticated interface language preference described above is Arabic/English.
