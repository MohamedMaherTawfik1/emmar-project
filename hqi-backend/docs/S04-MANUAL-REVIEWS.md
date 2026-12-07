# S04 manual guest reviews

`GET/POST /api/v1/reviews`, `GET/PATCH /api/v1/reviews/:id` and `GET /api/v1/reviews/stats` require review permissions and hotel scope. Lists support hotel, platform, date, contact and negative filters with 50-item pagination. Updates require the current version and reject stale writes. Follow-up is manual. Audit and review events are recorded without storing review content in audit logs.

The legacy normalization uses Google/Tripadvisor scale 5 and Booking/Agoda scale 10; a provided positive score is normalized from the selected 5 or 10 scale, otherwise stars are normalized. Negative means three stars or fewer. Statistics describe only entered records, not platform-wide averages.

The local MariaDB migration and seed were applied. Production role grants, permissions and business policy require approval; `REVIEWS_LOCAL_ROLE_GRANTS` applies only to local/test. Run `node test/s04-reviews-acceptance.cjs` after build with a disposable database-capable account. Excel import is documented in `S04-EXCEL-IMPORT.md`; AI and external integrations are not implemented.
