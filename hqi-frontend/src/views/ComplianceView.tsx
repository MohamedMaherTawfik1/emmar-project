import { hqi, useLegacyTick, type Compliance, type CmpState } from '../bridge/hqi';
import { Act } from '../components/Act';
import { Icon } from '../components/Icon';
import { KvRow, ListDetail, type LdItem } from '../components/ListDetail';
import { PageHeader } from '../components/PageHeader';
import { gloss } from '../components/gloss';

const ORDER: Record<CmpState['k'], number> = { bad: 0, warn: 1, none: 2, ok: 3 };

/** الامتثال والتراخيص والمخاطر — replaces legacy V.comp. Add / edit / done / corrective action run the legacy actions. */
export function ComplianceView() {
  useLegacyTick();
  const h = hqi();
  const CMP = h.CMP; // legacy filter state
  const canEdit = h.can('docs');
  const set = (k: 'type' | 'hotel' | 'q', v: string) => { CMP[k] = v; h.updateView(); };

  const header = (
    <>
      <PageHeader title="الامتثال والتراخيص والمخاطر" sub="التراخيص والشهادات وتواريخ انتهائها، والفحوص الدورية، والعقود، ومكتبة المعايير، وسجل المخاطر">
        {canEdit ? <Act className="btn pri" act="cmp-new" icon="plus" label="إضافة" /> : null}
      </PageHeader>
      <section className="card">
        <div className="filters">
          <label className="fld">النوع
            <select value={CMP.type} onChange={(e) => set('type', e.target.value)}>
              <option value="">الكل</option>
              {h.CMP_TYPES.map(([k, t]) => <option key={k} value={k}>{t}</option>)}
            </select>
          </label>
          <label className="fld">الفندق
            <select value={CMP.hotel} onChange={(e) => set('hotel', e.target.value)}>
              <option value="">كل الفنادق</option>
              {h.hotels().map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
            </select>
          </label>
          <label className="fld">بحث<input value={CMP.q} onChange={(e) => set('q', e.target.value)} /></label>
        </div>
      </section>
    </>
  );
  if (!h.loaded) return gloss(<>{header}<div className="card empty">جارٍ تحميل البيانات…</div></>);

  const all = (h.S.compliance || []).filter((x) => !CMP.hotel || !x.hotel || x.hotel === CMP.hotel);
  const q = CMP.q.trim();
  const list = all
    .filter((x) => (!CMP.type || x.type === CMP.type) && (!q || `${x.title} ${x.ref} ${x.authority} ${x.owner}`.includes(q)))
    .sort((a, b) => ORDER[h.cmpState(a).k] - ORDER[h.cmpState(b).k] || (h.cmpNext(a) || '9').localeCompare(h.cmpNext(b) || '9'));
  const count = (k: CmpState['k'], skip: string) => all.filter((x) => x.type !== skip && h.cmpState(x).k === k).length;
  const expired = count('bad', 'risk');
  const expiring = count('warn', 'risk');
  const highRisk = all.filter((x) => x.type === 'risk' && h.cmpState(x).k === 'bad').length;
  // as in the original: each tile's color counts everything but standards, its number leaves risks out
  const anyBad = count('bad', 'standard');
  const anyWarn = count('warn', 'standard');

  const items: LdItem[] = list.map((x) => {
    const s = h.cmpState(x);
    return {
      id: x.id,
      late: s.k === 'bad',
      lead: <span className="chip">{h.cmpType(x.type)}</span>,
      title: x.title || '',
      sub: `${x.hotel ? h.hName(x.hotel) : 'كل الفنادق'}${x.authority ? ' · ' + x.authority : ''}${x.owner ? ' · ' + x.owner : ''}`,
      badge: [s.cls, s.label],
      search: `${x.title} ${x.ref} ${x.authority}`,
      detail: () => <ComplianceDetail x={x} s={s} canEdit={canEdit} />,
    };
  });

  return gloss(
    <>
      {header}
      <section className="kpis">
        <div className={`card kpi ${anyBad ? 'bad' : 'ok'}`}><span className="v num">{expired}</span><span className="l">منتهية أو فائتة الموعد</span></div>
        <div className={`card kpi ${anyWarn ? 'warn' : 'ok'}`}><span className="v num">{expiring}</span><span className="l">تنتهي خلال 30 يوماً</span></div>
        <div className={`card kpi ${highRisk ? 'bad' : 'ok'}`}><span className="v num">{highRisk}</span><span className="l">مخاطر عالية مفتوحة</span></div>
        <div className="card kpi"><span className="v num">{all.filter((x) => x.type === 'standard').length}</span><span className="l">معايير في المكتبة</span></div>
      </section>
      <section className="card">
        <h2><Icon name="flag" />السجل<span className="meta num">{list.length}</span></h2>
        <ListDetail
          listKey="cmp"
          items={items}
          empty="لا توجد سجلات بعد. أضيفي التراخيص (البلدية، الدفاع المدني، السياحة) والشهادات والفحوص الدورية وعقود الصيانة، ومعايير المجموعة، والمخاطر."
        />
      </section>
      <p className="note">
        يُرسل تذكير تلقائي قبل انتهاء الترخيص أو موعد الفحص بـ 30 و7 أيام (عند تفعيل «التذكير» في مركز الذكاء الاصطناعي). مراقب الامتثال الذكي يعتمد على ما في هذا السجل فقط.
      </p>
    </>
  );
}

function ComplianceDetail({ x, s, canEdit }: { x: Compliance; s: CmpState; canEdit: boolean }) {
  const h = hqi();
  const next = h.cmpNext(x);
  const photos = x.photos || [];
  return gloss(
    <>
      <div className="ld-head"><span className="chip">{h.cmpType(x.type)}</span><span className={`pill ${s.cls}`}>{s.label}</span></div>
      <p className="ld-text">{x.title || ''}</p>
      <div className="ud-rows">
        <KvRow k="الفندق">{x.hotel ? h.hName(x.hotel) : 'كل الفنادق'}</KvRow>
        <KvRow k="الرقم أو المرجع">{x.ref || ''}</KvRow>
        <KvRow k="الجهة">{x.authority || ''}</KvRow>
        <KvRow k="المسؤول">{x.owner || ''}</KvRow>
        <KvRow k="القسم">{x.dept || ''}</KvRow>
        {x.issue ? <KvRow k="تاريخ الإصدار">{h.fDateY(x.issue)}</KvRow> : null}
        {x.expiry ? <KvRow k="تاريخ الانتهاء">{h.fDateY(x.expiry)}</KvRow> : null}
        {x.type === 'periodic' ? (
          <>
            <KvRow k="الدورة">{`كل ${x.freq || '—'} يوم`}</KvRow>
            <KvRow k="آخر فحص">{x.lastDone ? h.fDateY(x.lastDone) : '—'}</KvRow>
            <KvRow k="الفحص القادم">{next ? h.fDateY(next) : '—'}</KvRow>
          </>
        ) : null}
        {x.type === 'risk' ? (
          <>
            <KvRow k="الاحتمال × الأثر">{x.likelihood || '—'} × {x.impact || '—'} = <b>{s.s ?? '—'}</b></KvRow>
            <KvRow k="إجراء التخفيف">{x.mitigation || ''}</KvRow>
          </>
        ) : null}
        {x.note ? <KvRow k={x.type === 'standard' ? 'نص المعيار' : 'ملاحظات'}>{x.note}</KvRow> : null}
      </div>
      {photos.length ? (
        <div className="thumbs">
          {photos.map((id) => (
            <button type="button" className="thumb" data-act="ph-view" data-pid={id} key={id}><img src={h.photoSrc(id)} alt="" /></button>
          ))}
        </div>
      ) : null}
      {canEdit ? (
        <div className="mfoot ld-acts">
          {x.type === 'periodic' ? <Act className="btn sm pri" act="cmp-done" id={x.id} icon="check" label="تم الفحص اليوم" /> : null}
          <Act className="btn sm" act="cmp-edit" id={x.id} icon="edit" label="تعديل" />
          {x.type === 'risk' && x.status !== 'مغلق' && h.can('capa') ? <Act className="btn sm" act="cmp-capa" id={x.id} icon="capa" label="إجراء تصحيحي" /> : null}
        </div>
      ) : null}
    </>
  );
}
