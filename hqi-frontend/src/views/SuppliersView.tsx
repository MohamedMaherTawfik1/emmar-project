import { hqi, useLegacyTick, type Supplier, type SupplierEval } from '../bridge/hqi';
import { Icon } from '../components/Icon';
import { KvRow, ListDetail, type LdItem } from '../components/ListDetail';
import { PageHeader } from '../components/PageHeader';
import { gloss } from '../components/gloss';

/** تقييم الموردين — replaces legacy V.suppliers. Forms (new / edit / evaluate) still open the legacy modals. */
export function SuppliersView() {
  useLegacyTick();
  const h = hqi();
  const canEdit = h.can('suppliers');

  if (!h.loaded) {
    return gloss(
      <>
        <Header canEdit={false} />
        <div className="card empty">جارٍ تحميل البيانات…</div>
      </>
    );
  }

  const rows = (h.S.suppliers || [])
    .map((x) => {
      const ev = (x.evals || []).slice().sort((a, b) => (b.date || '').localeCompare(a.date || ''));
      const last: SupplierEval | undefined = ev[0];
      return { x, ev, last, avg: last ? h.supAvg(last) : null };
    })
    .sort((a, b) => (b.avg ?? -1) - (a.avg ?? -1));

  const items: LdItem[] = rows.map(({ x, ev, last, avg }) => {
    const [grade, cls] = h.supGrade(avg);
    const score = avg != null ? `${avg.toFixed(1)} / 5` : grade;
    return {
      id: x.id,
      late: cls === 'bad',
      title: x.name || '',
      sub: `${x.category || ''}${last?.date ? ' · آخر تقييم ' + h.fDate(last.date) : ''}`,
      badge: [cls, score],
      search: `${x.name} ${x.category} ${x.contact}`,
      detail: () => <SupplierDetail x={x} ev={ev} last={last} avg={avg} grade={grade} cls={cls} canEdit={canEdit} />,
    };
  });

  return gloss(
    <>
      <Header canEdit={canEdit} />
      <section className="card">
        <h2>
          <Icon name="list" />
          الموردون<span className="meta num">{rows.length}</span>
        </h2>
        <ListDetail listKey="sup" items={items} empty="لا يوجد موردون بعد. أضيفي المورد ثم قيّميه كل فترة (مثلاً كل ربع سنة)." />
      </section>
    </>
  );
}

function Header({ canEdit }: { canEdit: boolean }) {
  return gloss(
    <PageHeader title="تقييم الموردين" sub="تقييم دوري لأداء الموردين على خمسة معايير، لاختيار الأفضل ومراجعة عقود الضعيف">
      {canEdit ? (
        <button className="btn pri" type="button" onClick={() => hqi().supForm()}>
          <Icon name="plus" />
          مورد جديد
        </button>
      ) : null}
    </PageHeader>
  );
}

function SupplierDetail(p: {
  x: Supplier; ev: SupplierEval[]; last?: SupplierEval; avg: number | null; grade: string; cls: string; canEdit: boolean;
}) {
  const h = hqi();
  const { x, ev, last, avg } = p;
  return gloss(
    <>
      <div className="ld-head">
        <span className="ld-big">{x.name || ''}</span>
        <span className={`pill ${p.cls}`}>
          {avg != null ? (
            <>
              <span className="num">{avg.toFixed(1)}</span> / 5 ·{' '}
            </>
          ) : null}
          {p.grade}
        </span>
      </div>
      <div className="ud-rows">
        <KvRow k="الفئة">{x.category || ''}</KvRow>
        <KvRow k="التواصل">{x.contact || ''}</KvRow>
        {last ? (
          <>
            <KvRow k="آخر تقييم">{(last.date ? h.fDateY(last.date) : '') + (last.byName ? ' · ' + last.byName : '')}</KvRow>
            <KvRow k="عدد التقييمات">{String(ev.length)}</KvRow>
            {h.SUP_CRIT.map(([k, t]) => (
              <KvRow key={k} k={t}>
                <span className="num">{String(last[k] || '—')}</span> / 5
              </KvRow>
            ))}
            <KvRow k="ملاحظة">{last.note || ''}</KvRow>
          </>
        ) : null}
      </div>
      <div className="mfoot ld-acts">
        {p.canEdit ? (
          <>
            <button className="btn sm pri" type="button" onClick={() => h.supEval(x)}>
              <Icon name="flag" />
              تقييم
            </button>
            <button className="btn sm" type="button" onClick={() => h.supForm(x)}>
              <Icon name="edit" />
              تعديل
            </button>
          </>
        ) : null}
      </div>
    </>
  );
}
