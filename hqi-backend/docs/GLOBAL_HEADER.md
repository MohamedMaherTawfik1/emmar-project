# API global header

The authenticated API layout uses `GlobalHeader` on every role and page. Language and theme preferences use the existing `qa-lang` and `qa-theme` browser keys; the English UI reuses an isolated copy of the legacy dictionary without loading demo or Firebase runtime. The current user's department comes from the authenticated profile; initials are used because the existing user schema has no avatar field. The date uses Asia/Riyadh.

`GET /api/v1/notifications` returns authorized complaint-event alerts and a per-user unread count; `POST /api/v1/notifications/:id/read` marks one visible event read. Quality sees quality escalations/reopen notifications; AFOM sees first escalations; front desk/reception with complaint access sees guest reopen events. Other event-to-role mappings remain unapproved and are not invented. All queries enforce source permission, role and assigned hotel scope. Polling occurs every 30 seconds and errors do not display a fabricated count.

Migration `NotificationReads1773000000000` creates read receipts without changing existing event records. Existing backend processes must be restarted. English translations reuse existing legacy strings; coverage for all dynamic text and domain-specific user content is not complete and requires continued review.
