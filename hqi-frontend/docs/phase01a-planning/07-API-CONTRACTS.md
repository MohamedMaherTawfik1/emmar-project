# Proposed API contracts

[Index](README.md) · [Permissions](04-ROLES-PERMISSIONS-MATRIX.md) · [Database](06-MYSQL-DATABASE-DESIGN.md)

[Proposed] Paths and payloads below are design choices, not implemented endpoints. Responses: `{data: ...}` and errors `{error:{code,message,fields?}}`; list endpoints take bounded pagination and approved filters. Every authenticated request requires a secure session, CSRF protection when cookie-based, hotel scope and object/action checks. Public links use short-lived, scoped, hashed tokens, rate limits and neutral errors; validity policy requires approval. Standard errors: 400 invalid input, 401 unauthenticated, 403 forbidden, 404 absent/outside authorized scope, 409 conflict, 429 limited, 500 sanitized. Server controls identity, timestamps, SLA, hotel ownership and transitions. PDF pp.2–7.

| Sprint | Method and path | Request / success data | Policy, screen, entities |
|---|---|---|---|
| S01 | POST `/auth/login`, POST `/auth/logout`, GET `/auth/me` | email/password; session; current identity/capabilities | anonymous login; authenticated logout/me; Account; users/sessions |
| S01 | POST `/auth/password` | current/new password or forced change; success status | own user; Account; users/sessions |
| S01 | GET/POST `/users`, GET/PATCH `/users/:id` | paginated filter or approved member fields; sanitized member | admin capability + scope; Account; users/members/member_hotels |
| S01 | GET `/roles`, GET/POST/PATCH `/hotels`, GET/POST/PATCH `/departments` | role capabilities or approved editable records | admin write; assigned read; Account; roles/hotels/departments |
| S01 | POST `/files`, GET `/files/:id` | multipart evidence; ID and metadata / authorized stream | authenticated + owner/hotel/department or scoped link; files/evidence |
| S01 | GET `/audit-log` | time/entity filters; paged events | admin authorized hotel; audit_log |
| S02 | GET/POST `/complaints`, GET/PATCH `/complaints/:id` | approved complaint fields: hotel, room, category, description, action; record | policy + assigned hotel; Complaints; complaints/events |
| S02 | POST `/complaints/:id/close` | action and version; updated record | approved reception only; optimistic conflict; complaints/events |
| S02 | POST `/complaints/:id/verify` | approved sample result, note/version | quality + scope; complaints/verifications; sample policy pending |
| S02 | POST `/public/complaints` | hotel, room, category, description and allowed contact; reference/token | anonymous, validation and rate limits; QR; complaints/tokens |
| S02 | GET/POST `/public/complaints/:token/confirmation` | status / `{answer}`; restricted result | scoped token, replay control; QR; tokens/events |
| S03 | GET `/checklists`, GET `/checklists/:id` | approved 67/144 forms and ordered items | assigned hotel/role; Rounds; checklists |
| S03 | GET/POST `/inspections`, GET `/inspections/:id` | hotel, checklist, room; inspection/snapshot | hotel + owner; Rounds; audits/items |
| S03 | PUT `/inspections/:id/items/:index`, POST `/inspections/:id/complete` | validated answer, note, department, evidence, version; updated item/run | owner + hotel; unique item and atomic automatic CAPA; audits/items/CAPA |
| S03 | GET/POST `/walks`, GET/PATCH `/walks/:id` | hotel, title, findings and versions | scoped capability; Walks; walks/CAPA |
| S03 | GET `/capa`, GET/PATCH `/capa/:id`, POST `/capa/:id/close`, POST `/capa/:id/verify` | filtered findings, allowed changes, evidence/verification | department read/reply; owner closure; quality verification; CAPA/evidence |
| S03 | POST `/walks/:id/department-links`, GET `/public/department-links/:token`, POST `/public/department-links/:token/replies` | department; token-bound findings; `{id,status,note,eta,evidence}` | issuer capability; public scoped token, hotel/department/object check; links/CAPA |
| S04 | GET/POST `/reviews`, GET/PATCH `/reviews/:id` | hotel, platform, date, score/scale, text and allowed follow-up | allowed role + hotel; Reviews; reviews |
| S04 | GET `/review-import/template`, POST `/review-import/preview`, POST `/review-import/:id/commit` | approved Excel upload; preview valid/invalid/duplicates; approved selection and batch result | approved template/dedup; role + hotel; Reviews; import_batches/reviews |
| S05 | GET `/metrics`, GET `/reports` | allowed type, hotel/date filters; approved metrics/data | permitted role + hotel; KPI/Reports; relevant scoped records |

DTO validation includes allowlisted fields, bounds, valid IDs, dates, file type/size and state transitions; exact value sets and import duplicate keys require approval. Existing `Db` adapter and `/db` contract ([source](../../src/data/d1.ts#L25)) are not safe as an unrestricted public gateway. Typed endpoints require a limited adapter and call-site changes; preserve Arabic status values or map explicitly after approval. Background escalation is internal, not a client-triggered endpoint. No endpoint is verified against a running backend.
