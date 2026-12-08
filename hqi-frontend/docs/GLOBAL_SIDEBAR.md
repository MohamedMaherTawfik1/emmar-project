# API global sidebar

`AppLayout` renders `GlobalSidebar` for authenticated API users. Navigation is filtered by the current principal's backend-provided permissions through `visibleTabs`; no legacy demo state or deferred modules are used. Groups and the whole desktop rail can be collapsed, buttons have accessible names/tooltips, and the navigation list scrolls independently. A compact menu is provided for narrow screens.

The complaint badge is the number of authorized open complaints past their recorded SLA, evaluated against the browser clock. The CAPA badge is the number of authorized actions reported overdue by the server. Counters poll their existing scoped endpoints every 30 seconds, are omitted without permission, and are hidden when a request fails. The original legacy verification-due addition is not included: the API does not expose an approved 30-day verification-due indicator.

Verified with isolated browser fixture: quality and front-desk permissions; Arabic/light and English/dark, group and rail collapse, and one real overdue complaint and CAPA badge. Responsive drawer styling has not been visually verified on a phone-sized viewport in the in-app browser.
