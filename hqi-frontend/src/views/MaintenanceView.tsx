import { hqi, useLegacyTick, type WorkOrder, type WoState } from '../bridge/hqi';
import { Act } from '../components/Act';
import { Icon } from '../components/Icon';
import { KvRow, ListDetail, type LdItem } from '../components/ListDetail';
import { PageHeader } from '../components/PageHeader';
import { gloss } from '../components/gloss';

const STATUS_FILTER: [string, string][] = [['open', 'غير المكتملة'], ['', 'الكل'], ['late', 'المتأخرة'], ['done', 'المكتملة']];

/** أوامر الصيانة — replaces legacy V.maint. New / edit / status changes run through the legacy actions. */
export function MaintenanceView() {
  useLegacyTick();
  const h = hqi();
  const WV = h.WV; // legacy filter state, kept there so it survives page changes

  const setFilter = (k: 'hotel' | 'st', v: string) => {
    WV[k] = v;
    h.updateView();
  };

  const header = (
    <>
      <PageHeader title="أوامر الصيانة" sub="بلاغات الأعطال وتوزيعها ومتابعة إنجازها حسب الأولوية، مع صور قبل وبعد">
        <Act className="btn pri" act="wo-new" icon="plus" label="أمر صيانة جديد" />
      </PageHeader>
      <section className="card">
        <div className="filters">
          <label className="fld">الفندق
            <select value={WV.hotel} onChange={(e) => setFilter('hotel', e.target.value)}>
              <option value="">كل الفنادق</option>
              {h.hotels().map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
            </select>
          </label>
          <label className="fld">الحالة
            <select value={WV.st} onChange={(e) => setFilter('st', e.target.value)}>
              {STATUS_FILTER.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
            </select>
          </label>
        </div>
      </section>
    </>
  );
  if (!h.loaded) return gloss(<>{header}<div className="card empty">جارٍ تحميل البيانات…</div></>);

  const all = h.S.workorders.map((w) => ({ w, s: h.woState(w) }));
  const list = all
    .filter(({ w, s }) => (!WV.hotel || w.hotel === WV.hotel)
      && (!WV.st || (WV.st === 'open' ? s.k !== 'done' : WV.st === 'late' ? s.k === 'late' : s.k === 'done')))
    .sort((a, b) => Number(a.s.k === 'done') - Number(b.s.k === 'done') || (a.w.dueAt || '').localeCompare(b.w.dueAt || ''));

  const month = h.today().slice(0, 7);
  const doneThisMonth = all.filter(({ w }) => w.status === 'مكتمل' && (w.doneAt || '').startsWith(month));
  const onTime = doneThisMonth.filter(({ w }) => (w.doneAt || '') <= (w.dueAt || '')).length;
  const late = all.filter((x) => x.s.k === 'late').length;
  const kpis: [string | number, string, string][] = [
    [all.filter((x) => x.s.k !== 'done').length, 'أوامر مفتوحة', ''],
    [late, 'متأخرة', late ? 'bad' : 'ok'],
    [doneThisMonth.length, 'أُنجزت هذا الشهر', 'ok'],
    [doneThisMonth.length ? `${Math.round((onTime / doneThisMonth.length) * 100)}%` : '—', 'أُنجزت في الوقت', ''],
  ];

  const items: LdItem[] = list.map(({ w, s }) => ({
    id: w.id,
    late: s.k === 'late',
    lead: <b className="ld-no num">{w.no}</b>,
    title: w.issue || '',
    sub: `${h.hName(w.hotel)}${w.location ? ' · ' + w.location : ''} · ${w.priority || ''}`,
    badge: [s.cls, s.label],
    search: `${w.no} ${w.issue} ${w.location} ${w.assignee} ${w.category}`,
    detail: () => <WorkOrderDetail w={w} s={s} />,
  }));

  return gloss(
    <>
      {header}
      <section className="kpis">
        {kpis.map(([v, t, c]) => (
          <div className={`card kpi ${c}`} key={t}>
            <span className="ic"><Icon name="capa" /></span>
            <span className="v num">{v}</span>
            <span className="l">{t}</span>
          </div>
        ))}
      </section>
      <section className="card">
        <h2><Icon name="list" />سجل أوامر الصيانة<span className="meta num">{list.length}</span></h2>
        <ListDetail listKey="wo" items={items} empty="لا توجد أوامر صيانة مطابقة." />
      </section>
    </>
  );
}

function WorkOrderDetail({ w, s }: { w: WorkOrder; s: WoState }) {
  const h = hqi();
  const priorityCls = w.priority === 'عاجل' ? 'bad' : w.priority === 'عالي' ? 'warn' : 'neu';
  const after = w.after || [];
  return gloss(
    <>
      <div className="ld-head">
        <span className="ld-big num">أمر {w.no}</span>
        <span className={`pill ${s.cls}`}>{s.label}</span>
        <span className={`pill ${priorityCls}`}>{w.priority || ''}</span>
      </div>
      <p className="ld-text">{w.issue || ''}</p>
      {after.length ? <span className="chip" style={{ color: 'var(--ok)' }}><Icon name="camera" />صور بعد {after.length}</span> : null}
      <div className="ud-rows">
        <KvRow k="الفندق">{h.hName(w.hotel)}</KvRow>
        <KvRow k="الموقع">{w.location || ''}</KvRow>
        <KvRow k="النوع">{w.category || ''}</KvRow>
        <KvRow k="المسند إليه">{w.assignee || '—'}</KvRow>
        <KvRow k="الموعد">
          <span className="num">{w.dueAt ? `${h.fDate(w.dueAt)} ${h.fTime(w.dueAt)}` : ''}</span>
          {s.rem != null && s.k !== 'done' ? (
            <> · <span className={s.rem < 0 ? 'bad' : ''}>{s.rem < 0 ? 'متأخر ' : 'متبقٍ '}{h.dur(s.rem)}</span></>
          ) : null}
        </KvRow>
        <KvRow k="المصدر">{w.source || ''}</KvRow>
      </div>
      <div className="mfoot ld-acts">
        {w.status === 'جديد' ? <Act className="btn sm" act="wo-st" id={w.id} data={{ s: 'قيد التنفيذ' }} label="بدء التنفيذ" /> : null}
        {w.status !== 'مكتمل' ? <Act className="btn sm pri" act="wo-st" id={w.id} data={{ s: 'مكتمل' }} icon="check" label="إنجاز" /> : null}
        <Act className="btn sm" act="wo-edit" id={w.id} icon="edit" label="التفاصيل والصور" />
      </div>
    </>
  );
}
