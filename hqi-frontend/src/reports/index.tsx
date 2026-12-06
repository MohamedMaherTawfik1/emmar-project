import { CcBody, Ed, GrBody, OpsBody, PaperFoot, PaperHead, PfPeriodTable, PfStats, RgTable, html, type Any } from './parts';
import { airPaper, mineHtml, trrPaper } from './more';
import { monthlyHtml, monthlyHtml0, mrPapers, mrPapers0 } from './monthly';
import { weeklyHtml, weeklyHtml0, wklPaginate } from './weekly';

/**
 * The report documents, under the legacy names and signatures. Installed before the first render; the legacy
 * functions of the same names call these (see «[react-docs]» in src/core), so the page in «التقارير», the
 * PDF/Word exports, the automatic e-mails and published reports all use the React templates.
 */
export const docs = {
  paperHead: (title: string, sub: string) => html(<PaperHead title={title} sub={sub} raw />),
  paperFoot: (i: number, n: number) => html(<PaperFoot i={i} n={n} />),
  ed: (k: string, text: string) => html(<Ed k={k} text={text} />),
  pfStats: (R: Any[]) => html(<PfStats R={R} />),
  rgTable: (RG: Any[], multi: boolean) => html(<RgTable RG={RG} multi={multi} />),
  grBody: (g: Any, per?: string, prev?: string) => html(<GrBody g={g} per={per} prev={prev} />),
  ccBody: (g: Any, per?: string, prev?: string) => html(<CcBody g={g} per={per} prev={prev} />),
  opsBody: (d: Any, prevTxt: string, part?: 'all' | 'main' | 'follow') => html(<OpsBody d={d} prevTxt={prevTxt} part={part} />),
  pfPeriodTable: (from: string, to: string, label: string) => html(<PfPeriodTable from={from} to={to} label={label} />),
  weeklyHtml0, weeklyHtml, wklPaginate, monthlyHtml0, monthlyHtml, mrPapers0, mrPapers, mineHtml, airPaper, trrPaper,
};

declare global { interface Window { __hqiDocs?: typeof docs } }
export function installDocs() { window.__hqiDocs = docs; }
