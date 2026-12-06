import { hqi, useLegacyTick, type Rca } from '../bridge/hqi';
import { Act } from '../components/Act';
import { Icon } from '../components/Icon';
import { KvRow, ListDetail, type LdItem } from '../components/ListDetail';
import { PageHeader } from '../components/PageHeader';
import { gloss } from '../components/gloss';

const STATUS: [string, string][] = [['active', 'قيد المتابعة'], ['', 'الكل'], ['overdue', 'متابعة متأخرة'], ['closed', 'تمت المتابعة']];
const ORDER = { overdue: 0, near: 1, open: 2, closed: 3 } as const;

/** تحليل السبب الجذري — replaces legacy V.rca. New / edit / follow-up / done / reopen run the legacy actions. */
export function RcaView() {
  useLegacyTick();
  const h = hqi();
  const F = h.F;
  const set = (k: 'hotel' | 'st', v: string) => { F.x = { ...F.x, [k]: v }; h.updateView(); };

  const header = (
    <>
      <PageHeader title="تحليل السبب الجذري" sub="نموذج «لماذا؟ خمس مرات» لشكوى أو ملاحظة، للوصول إلى السبب الحقيقي بدل علاج العَرَض">
        <Act className="btn pri" act="rca-new" icon="plus" label="تحليل جديد" />
      </PageHeader>
      <section className="card">
        <div className="filters">
          <label className="fld">الفندق
            <select value={F.x.hotel} onChange={(e) => set('hotel', e.target.value)}>
              <option value="">كل الفنادق</option>
              {h.hotels().map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
            </select>
          </label>
          <label className="fld">الحالة
            <select value={F.x.st} onChange={(e) => set('st', e.target.value)}>
              {STATUS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
            </select>
          </label>
        </div>
      </section>
    </>
  );
  if (!h.loaded) return gloss(<>{header}<div className="card empty">جارٍ تحميل البيانات…</div></>);

  const rows = h.S.rca
    .map((r) => ({ r, s: h.rcaState(r) }))
    .filter(({ r, s }) => (!F.x.hotel || r.hotel === F.x.hotel) && (!F.x.st || (F.x.st === 'active' ? s.k !== 'closed' : s.k === F.x.st)))
    .sort((a, b) => ORDER[a.s.k] - ORDER[b.s.k] || (a.r.followUp || '').localeCompare(b.r.followUp || ''));

  const items: LdItem[] = rows.map(({ r, s }) => ({
    id: r.id,
    late: s.k === 'overdue',
    title: r.problem || '',
    sub: `${h.rcaSource(r)} · ${h.hName(r.hotel)} · ${h.fDate(r.date || '')}`,
    badge: [s.cls, s.label],
    search: `${r.problem} ${r.root} ${r.owner} ${h.hName(r.hotel)}`,
    detail: () => <RcaDetail r={r} s={s} />,
  }));

  return gloss(
    <>
      {header}
      <section className="card">
        <h2><Icon name="rca" />التحليلات<span className="meta num">{rows.length}</span></h2>
        <ListDetail listKey="rca" items={items} empty="لا توجد تحليلات مطابقة. ابدئي من زر «تحليل جديد»، أو من أيقونة العدسة بجانب أي شكوى أو إجراء تصحيحي." />
      </section>
    </>,
  );
}

function RcaDetail({ r, s }: { r: Rca; s: { k: string; label: string; cls: string } }) {
  const h = hqi();
  const cp = r.capaId ? h.find<{ id: string; no?: number } & Parameters<typeof h.aState>[0]>('capa', r.capaId) : undefined;
  const photos: [string, string[] | undefined][] = [['قبل', r.photosBefore], ['بعد', r.photosAfter]];
  return gloss(
    <>
      <div className="rca-top">
        <span className="chip">{h.rcaSource(r)}</span>
        <span className="note">{`${h.hName(r.hotel)} · ${h.fDate(r.date || '')}`}</span>
        <span className={`pill ${s.cls}`}>{s.label}</span>
      </div>
      <ol className="chain">
        <li className="prob"><span className="k"><Icon name="alert" /></span><div><div className="lab">المشكلة</div>{r.problem}</div></li>
        {(r.whys || []).map((w, i) => w ? (
          <li key={i}><span className="k num">{i + 1}</span><div><div className="lab">{h.WHY_Q[i]}</div>{w}</div></li>
        ) : null)}
        <li className="root"><span className="k"><Icon name="focus" /></span><div className="root-box"><div className="lab">السبب الحقيقي</div><b>{r.root || '—'}</b></div></li>
      </ol>
      <DeptInput r={r} />
      {r.auto ? <p className="note"><Icon name="alert" />{` فُتح تلقائياً: ${r.autoWhy || ''}`}</p> : null}
      {(r.photosBefore || []).length || (r.photosAfter || []).length ? (
        <div className="rca-phs">
          {photos.map(([t, l]) => (l || []).length ? (
            <div key={t}>
              <b>{t}</b>
              <div className="thumbs">
                {(l || []).map((id) => <button type="button" className="thumb" data-act="ph-view" data-pid={id} key={id}><img src={h.photoSrc(id)} alt="" /></button>)}
              </div>
            </div>
          ) : null)}
        </div>
      ) : null}
      {(r.log || []).length ? (
        <div className="rca-log">
          <b><Icon name="list" />سجل المتابعة</b>
          <ol>
            {(r.log || []).map((x, i) => (
              <li key={i}><span className="note num">{`${h.fDate(String(x.at).slice(0, 10))} · ${x.by || ''}`}</span>{` ${x.note}`}</li>
            ))}
          </ol>
        </div>
      ) : null}
      <div className="ud-rows">
        <KvRow k="الإجراء التصحيحي">{r.solution || '—'}</KvRow>
        {r.prevention ? <KvRow k="الإجراء الوقائي">{r.prevention}</KvRow> : null}
        <KvRow k="المسؤول">{r.owner || '—'}</KvRow>
        <KvRow k="موعد المتابعة">{r.followUp ? h.fDateY(r.followUp) : '—'}</KvRow>
        {cp ? <KvRow k="الإجراء التصحيحي"><a href="#capa" style={{ color: 'var(--navy-ink)' }}>{`رقم ${cp.no}`}</a>{` · ${h.aState(cp).label}`}</KvRow> : null}
      </div>
      <div className="mfoot ld-acts">
        {s.k === 'closed'
          ? <Act className="btn sm" act="rca-reopen" id={r.id} label="إعادة فتح" />
          : <Act className="btn sm pri" act="rca-done" id={r.id} icon="check" label="تمت المتابعة" />}
        <Act className="btn sm" act="rca-edit" id={r.id} icon="edit" label="تعديل" />
        {s.k !== 'closed' ? <Act className="btn sm" act="rca-log" id={r.id} icon="note" label="إضافة متابعة" /> : null}
      </div>
    </>,
  );
}

/** What the responsible department wrote about the problem (legacy rcaDeptBox). */
function DeptInput({ r }: { r: Rca }) {
  const h = hqi();
  const d = h.rcaDept(r);
  const x = r.deptInput;
  if (!d) return null;
  if (!x) {
    if (r.status === 'مغلق') return null;
    return gloss(
      <div className="alert" style={{ marginTop: 10 }}>
        <Icon name="reply" />
        <div><b>{`بانتظار مشاركة قسم «${d}»`}</b>يكتبها رئيس القسم من صفحة «ملاحظات قسمي».</div>
      </div>,
    );
  }
  const parts: ['what' | 'causes' | 'proposal', string][] = [['what', 'ما حدث فعلياً'], ['causes', 'الأسباب من واقع العمل'], ['proposal', 'الحل المقترح من القسم']];
  return gloss(
    <div className="rca-dept">
      <div className="lab"><Icon name="reply" />{`مشاركة قسم «${d}»${x.byName ? ` · ${x.byName}` : ''}${x.at ? ` · ${h.fDate(String(x.at).slice(0, 10))}` : ''}`}</div>
      {parts.map(([k, t]) => x[k] ? <div key={k}><b>{`${t}:`}</b>{` ${x[k]}`}</div> : null)}
    </div>,
  );
}
