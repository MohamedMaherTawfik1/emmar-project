import { useLayoutEffect } from 'react';
import { hqi, useLegacyTick } from '../bridge/hqi';
import { Act } from '../components/Act';
import { PageHeader } from '../components/PageHeader';
import { gloss } from '../components/gloss';
import { trrPaper } from '../reports/more';

/**
 * تقارير التدريب وإجراءات التشغيل — replaces legacy V.trrep.
 * Page, month and hotel filters are React. The report pages are the React document `trrPaper()` (src/reports); the
 * PDF export («trr-pdf») turns exactly that markup into the file.
 */
export function TrainingReportView() {
  const tick = useLegacyTick();
  const h = hqi();
  const TRR = h.TRR;
  const current = h.today().slice(0, 7);
  if (!TRR.m) TRR.m = current;

  const month = (d?: unknown) => String(d || '').slice(0, 7);
  const months = [...new Set([
    current,
    ...h.S.trainings.map((t) => month(t.date)),
    ...(h.S.trplan || []).map((x) => month(x.date)),
    ...h.sopAudits().map((a) => month(a.date)),
  ].filter(Boolean))].sort().reverse().slice(0, 18);

  const set = (k: 'm' | 'hotel', v: string) => { TRR[k] = v; h.updateView(); };
  const paper = h.loaded ? trrPaper() : '';

  // the legacy helper scales the A4 page to the screen width once it is in the page
  useLayoutEffect(() => { if (paper) h.fitPapers(); }, [paper, tick, h]);

  return gloss(
    <>
      <PageHeader
        title="تقارير التدريب وإجراءات التشغيل"
        sub="تقرير شهري: الجلسات والحضور والتفاعل، وتنفيذ جدول التدريب، ومسارات الموظفين، والالتزام بالـSOP لكل قسم ووظيفة"
      >
        <Act className="btn pri" act="trr-pdf" icon="download" label="تصدير PDF" />
      </PageHeader>
      <section className="card">
        <div className="filters">
          <label className="fld">الشهر
            <select value={TRR.m} onChange={(e) => set('m', e.target.value)}>
              {months.map((m) => <option key={m} value={m}>{h.monthName(m)}{m === current ? ' (حتى اليوم)' : ''}</option>)}
            </select>
          </label>
          {h.hotels().length > 1 ? (
            <label className="fld">الفندق
              <select value={TRR.hotel} onChange={(e) => set('hotel', e.target.value)}>
                <option value="">كل الفنادق</option>
                {h.hotels().map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
              </select>
            </label>
          ) : null}
        </div>
      </section>
      {h.loaded ? (
        // id="papers" is what the PDF export reads
        <div className="papers fit" id="papers" dangerouslySetInnerHTML={{ __html: paper }} />
      ) : (
        <div className="card empty">جارٍ تحميل البيانات…</div>
      )}
    </>
  );
}
