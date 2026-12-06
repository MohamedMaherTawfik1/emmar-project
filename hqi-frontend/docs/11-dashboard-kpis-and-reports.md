# Dashboards, KPIs and reports

[Documentation index](README.md) · [Modules](modules/README.md)

The `home`, `today`, `kpi`, `reports`, `pubrep`, `trrep` and `sopr` views expose cards and reports depending on role ([modules](modules/README.md)). KPI source is `S`, filtered by hotel and month; empty denominators yield `null` rather than a calculated zero. Default KPI start month is `2026-11` unless settings override it ([kpi](../src/core/kpi.ts#L136)).

| KPI (target) | Implemented formula | Source |
|---|---|---|
| Complaint SLA (90%) | On-time / (closed + overdue open), excluding open not yet due; imported estimated dates have special same-day handling | [kSla](../src/core/kpi.ts#L32) |
| CAPA (90%) | On-time closed / (closed + open overdue), filtered by due month | [kCapa](../src/core/kpi.ts#L69) |
| Audit (90%) / SOP (95%) | Passed / (passed + failed), completed rounds separated by kind | [kAudit](../src/core/kpi.ts#L77) |
| External responses (95%) | On-time replied / (replied + open past deadline) | [kExt](../src/core/kpi.ts#L111) |
| Guest satisfaction (85%) | Overall >=4 stars, otherwise NPS >=7, / all monthly surveys | [kGuest](../src/core/kpi.ts#L99) |
| Courtesy-call satisfaction (90%) | Answered calls not classified unhappy / answered calls | [kCalls](../src/core/kpi.ts#L105) |
| Platform readings (85%) | Last monthly reading per platform normalized to scale and averaged; overall averages hotel values | [kPf](../src/core/kpi.ts#L91) |
| Repeat complaints | Count complaints in hotel/category groups of at least two; target -20% yearly | [kRepeat](../src/core/kpi.ts#L82) |
| Average rating | Mean review stars; target +5% yearly | [kRating](../src/core/kpi.ts#L117) |
| NPS | Rounded (promoters >=9 minus detractors <=6) / survey count ×100 | [npsOf](../src/core/guestVoice.ts#L22) |

KPI rates and targets are calculated from loaded data, which can be windowed or demo; see [collections](../src/data/collections.ts#L34). Month matching uses string slices, while some dates use browser local time ([kpi](../src/core/kpi.ts#L23), [domain](../src/core/domain.ts#L39)); no uniform business timezone is proven. Generated reports use React static markup and client-side print/PDF/Word/XLSX and email helpers ([reports](../src/reports/index.tsx), [core reports](../src/core/reports.ts)). Individual card-level formulas beyond this table were not exhaustively verified.
