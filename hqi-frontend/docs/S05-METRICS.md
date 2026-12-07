# S05 dashboard and reports in API mode

The navigation exposes the KPI and report screens only when the user can read at least one underlying S02–S04 source. Hotel and date selections are applied on the server; the screen displays only authorized source sections. Data is real NestJS/MySQL data. A blank percentage means no eligible denominator. Reports support XLSX, CSV, and browser print/PDF; the former legacy Word export and full weekly/monthly layouts are not yet connected to API-mode report data. Deferred-module values remain unavailable.

The backend guide `hqi-backend/docs/S05-METRICS.md` specifies formulas, authorization, filters and the both-hotel reconciliation test.
