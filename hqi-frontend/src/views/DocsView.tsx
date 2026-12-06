import { hqi, useLegacyTick, type DocRecord } from '../bridge/hqi';
import { Act } from '../components/Act';
import { Icon } from '../components/Icon';
import { KvRow, ListDetail, type LdItem } from '../components/ListDetail';
import { PageHeader } from '../components/PageHeader';
import { gloss } from '../components/gloss';

/** الوثائق والإجراءات — replaces legacy V.docs. New / edit / open file run the legacy actions. */
export function DocsView() {
  useLegacyTick();
  const h = hqi();
  const DV = h.DV; // legacy filter state
  const set = (k: 'q' | 'dept', v: string) => { DV[k] = v; h.updateView(); };

  const header = (
    <>
      <PageHeader title="الوثائق والإجراءات" sub="مكتبة إجراءات التشغيل (SOP)‏ والنماذج: الإصدار الساري، تاريخ المراجعة، وسجل الإصدارات">
        <Act className="btn pri" act="doc-new" icon="plus" label="وثيقة جديدة" />
      </PageHeader>
      <section className="card">
        <div className="filters">
          <label className="fld">بحث<input value={DV.q} placeholder="الرمز أو العنوان" onChange={(e) => set('q', e.target.value)} /></label>
          <label className="fld">القسم
            <select value={DV.dept} onChange={(e) => set('dept', e.target.value)}>
              <option value="">كل الأقسام</option>
              {h.DEPTS.map((d) => <option key={d}>{d}</option>)}
            </select>
          </label>
        </div>
      </section>
    </>
  );
  if (!h.loaded) return gloss(<>{header}<div className="card empty">جارٍ تحميل البيانات…</div></>);

  const q = DV.q.trim().toLowerCase();
  const list = h.S.docs
    .filter((d) => (!DV.dept || d.dept === DV.dept) && (!q || (d.code || '').toLowerCase().includes(q) || (d.title || '').toLowerCase().includes(q)))
    .sort((a, b) => (a.code || '').localeCompare(b.code || ''));
  const soon = h.ymd(h.addDays(h.NOW, 30));
  const due = h.S.docs.filter((d) => d.status === 'ساري' && d.review && d.review <= soon);
  const today = h.today();

  const items: LdItem[] = list.map((d) => {
    const overdue = !!(d.status === 'ساري' && d.review && d.review < today);
    const cls = d.status === 'ساري' ? 'ok' : d.status === 'ملغى' ? 'bad' : 'warn';
    return {
      id: d.id,
      late: overdue,
      lead: d.code ? <span className="ld-code" dir="ltr">{d.code}</span> : undefined,
      title: d.title || '',
      sub: `${d.dept || ''} · الإصدار ${d.version || ''}`,
      badge: [overdue ? 'bad' : cls, overdue ? 'مراجعة متأخرة' : d.status || ''],
      search: `${d.code} ${d.title} ${d.dept}`,
      detail: () => <DocDetail d={d} cls={cls} overdue={overdue} />,
    };
  });

  return gloss(
    <>
      {header}
      {due.length ? (
        <div className="alert warn">
          <Icon name="alert" />
          <div><b>{due.length} وثيقة تحتاج مراجعة خلال 30 يوماً أو تجاوزت موعدها</b>{due.map((d) => d.code || d.title).join('، ')}</div>
        </div>
      ) : null}
      <section className="card">
        <h2><Icon name="book" />سجل الوثائق<span className="meta num">{list.length}</span></h2>
        <ListDetail listKey="doc" items={items} empty="لا توجد وثائق بعد. أضيفي أول إجراء تشغيلي بزر «وثيقة جديدة»." />
      </section>
    </>
  );
}

function DocDetail({ d, cls, overdue }: { d: DocRecord; cls: string; overdue: boolean }) {
  const h = hqi();
  const history = (d.history || []).slice().reverse();
  return gloss(
    <>
      <div className="ld-head"><span className="ld-big">{d.title || ''}</span><span className={`pill ${cls}`}>{d.status || ''}</span></div>
      <div className="ud-rows">
        <KvRow k="الرمز">{d.code ? <span dir="ltr">{d.code}</span> : ''}</KvRow>
        <KvRow k="القسم">{d.dept || ''}</KvRow>
        <KvRow k="الفندق">{d.hotel ? h.hName(d.hotel) : 'كل الفنادق'}</KvRow>
        <KvRow k="رقم الإصدار"><span className="num">{d.version || ''}</span></KvRow>
        <KvRow k="تاريخ السريان">{d.effective ? h.fDateY(d.effective) : '—'}</KvRow>
        <KvRow k="المراجعة القادمة">
          {d.review ? <span className={overdue ? 'bad' : ''}>{h.fDateY(d.review)}{overdue ? ' · متأخرة' : ''}</span> : '—'}
        </KvRow>
        <KvRow k="الملف">{d.fileName || (d.url ? 'رابط خارجي' : '')}</KvRow>
      </div>
      {history.length ? (
        <>
          <h3 className="wkl-h3" style={{ marginTop: 12 }}>سجل الإصدارات</h3>
          {history.map((x, i) => (
            <div className="note" key={i}>
              الإصدار <span className="num">{x.version}</span> · {h.fDate(x.effective || x.at || '')} · {x.byName || ''}{x.note ? ' · ' + x.note : ''}
            </div>
          ))}
        </>
      ) : null}
      <div className="mfoot ld-acts">
        {d.fileId || d.url ? <Act className="btn sm pri" act="doc-open" id={d.id} icon="download" label="فتح الملف" /> : null}
        <Act className="btn sm" act="doc-edit" id={d.id} icon="edit" label={h.can('docs') ? 'تعديل' : 'التفاصيل'} />
      </div>
    </>
  );
}
