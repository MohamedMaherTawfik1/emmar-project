import { hqi, useLegacyTick, type AState, type Capa } from '../bridge/hqi';
import { Act } from '../components/Act';
import { AiBox } from '../components/MiscCards';
import { Icon } from '../components/Icon';
import { KvRow, ListDetail, type LdItem } from '../components/ListDetail';
import { PageHeader } from '../components/PageHeader';
import { gloss } from '../components/gloss';

const STATUS: [string, string][] = [['active', 'غير المغلقة'], ['', 'الكل'], ['overdue', 'متأخرة'], ['near', 'قريبة من الموعد'], ['closed', 'مغلقة']];
const ORDER: Record<AState['k'], number> = { overdue: 0, near: 1, open: 2, closed: 3 };

/**
 * الإجراءات التصحيحية — replaces legacy V.capa. The AI suggestion boxes are `AiBox` (components/MiscCards.tsx). Every form and action (close, escalate, edit, photos, root cause,
 * effectiveness) runs the legacy actions.
 */
export function CapaView() {
  useLegacyTick();
  const h = hqi();
  const F = h.F;
  const f = F.a;
  const set = (k: 'hotel' | 'st' | 'src', v: string) => { F.a = { ...f, [k]: v }; h.updateView(); };

  const header = (
    <>
      <PageHeader title="الإجراءات التصحيحية" sub="متابعة إغلاق الإجراءات التصحيحية والتصعيد عند التأخر">
        <Act className="btn pri" act="add-a" icon="plus" label="إجراء جديد" />
      </PageHeader>
      <section className="card">
        <div className="filters">
          <label className="fld">الفندق
            <select value={f.hotel} onChange={(e) => set('hotel', e.target.value)}>
              <option value="">كل الفنادق</option>
              {h.hotels().map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
            </select>
          </label>
          <label className="fld">الحالة
            <select value={f.st} onChange={(e) => set('st', e.target.value)}>
              {STATUS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
            </select>
          </label>
          <label className="fld">المصدر
            <select value={f.src} onChange={(e) => set('src', e.target.value)}>
              <option value="">كل المصادر</option>
              {h.CAPA_SRC.map(([v, t]) => <option key={v} value={v}>{`${t} (${h.S.capa.filter((a) => h.capaSrc(a) === v).length})`}</option>)}
            </select>
          </label>
        </div>
      </section>
    </>
  );
  if (!h.loaded) return gloss(<>{header}<div className="card empty">جارٍ تحميل البيانات…</div></>);

  const rows = h.S.capa
    .map((a) => ({ a, s: h.aState(a) }))
    .filter(({ a }) => h.capaOk(a, f))
    .sort((x, y) => ORDER[x.s.k] - ORDER[y.s.k] || (x.s.k === 'overdue' ? (y.s.days ?? 0) - (x.s.days ?? 0) : x.a.due.localeCompare(y.a.due)));
  const verify = h.S.capa.filter(h.verifyDue).filter((a) => !f.hotel || a.hotel === f.hotel);
  const canCapa = h.can('capa');

  const items: LdItem[] = rows.map(({ a, s }) => ({
    id: a.id,
    late: s.k === 'overdue',
    lead: <b className="ld-no num">{a.no}</b>,
    title: a.observation || '',
    sub: `${h.hName(a.hotel)} · ${a.dept || ''} · ${h.fDate(a.due)}`,
    badge: [s.cls, s.label],
    search: `${a.no} ${a.observation} ${a.dept} ${a.owner} ${h.hName(a.hotel)}`,
    detail: () => <CapaDetail a={a} s={s} />,
  }));

  return gloss(
    <>
      {header}
      {verify.length ? (
        <section className="card verify-card">
          <h2><Icon name="check" />التحقق من فعالية الإجراءات<span className="meta num">{verify.length}</span></h2>
          <p className="note" style={{ marginTop: 0 }}>مرّ 30 يوماً على إغلاق هذه الإجراءات: هل اختفت المشكلة فعلاً؟ (متطلب ISO 9001)</p>
          {verify.map((a) => (
            <div className="arow" style={{ cursor: 'default' }} key={a.id}>
              <span><b>{`رقم ${a.no} · ${h.hName(a.hotel)}`}</b>{` · ${a.observation}`}</span>
              <small>{`أُغلق ${h.fDate((a.closedAt || '').slice(0, 10))} · ${a.owner || ''}`}</small>
              <span className="row-btns">
                {canCapa ? (
                  <>
                    <Act className="btn sm pri" act="cp-eff" id={a.id} data={{ v: '1' }} icon="check" label="فعّال — لم تتكرر" />
                    <Act className="btn sm danger" act="cp-eff" id={a.id} data={{ v: '0' }} icon="repeat" label="تكررت" />
                  </>
                ) : null}
              </span>
            </div>
          ))}
        </section>
      ) : null}
      <section className="card">
        <h2>
          <Icon name="capa" />سجل الإجراءات التصحيحية<span className="meta num">{`${rows.length} إجراء`}</span>
          {h.canDelC() && rows.length ? <span className="cs-tools"><Act className="btn sm danger" act="a-del-all" icon="trash" label="حذف الإجراءات المعروضة" /></span> : null}
        </h2>
        <ListDetail listKey="capa" items={items} empty="لا توجد إجراءات مطابقة." />
      </section>
    </>,
  );
}

const chip = { marginTop: 4, display: 'inline-flex', gap: 4, alignItems: 'center' } as const;

function CapaDetail({ a, s }: { a: Capa; s: AState }) {
  const h = hqi();
  const after = (a.afterPhotos || []).length;
  const srcLabel = (h.CAPA_SRC.find((x) => x[0] === h.capaSrc(a)) || ['', ''])[1];
  const by = h.capaBy(a);
  return gloss(
    <>
      <div className="ld-head">
        <span className="ld-big num">{`رقم ${a.no}`}</span>
        <span className={`pill ${s.cls}`}>{s.label}</span>
        {a.escalatedAt ? <span className="chip esc">{`صُعِّد ${h.fDate(a.escalatedAt)}`}</span> : null}
      </div>
      <p className="ld-text">{a.observation || ''}</p>
      {/* photos after the fix (legacy capaPhChip) */}
      {after ? (
        <span className="chip" style={{ ...chip, color: 'var(--ok)' }}><Icon name="camera" />صور بعد <span className="num">{after}</span></span>
      ) : a.source === 'جولة' && a.status !== 'مغلقة' ? (
        <span className="chip" style={{ ...chip, color: 'var(--warn)' }}><Icon name="camera" />بانتظار صور بعد</span>
      ) : null}
      {/* effectiveness 30 days after closing (legacy verifyChip) */}
      {a.verifiedAt ? (
        <span className="chip" style={{ marginTop: 4, display: 'inline-flex', color: a.effective ? 'var(--ok)' : 'var(--bad)' }}>
          {a.effective ? '✓ فعّال بعد 30 يوماً' : '✗ تكررت المشكلة'}
        </span>
      ) : h.verifyDue(a) ? (
        <span className="chip" style={{ marginTop: 4, display: 'inline-flex', color: 'var(--warn)' }}>بانتظار التحقق من الفعالية</span>
      ) : null}
      <AiBox x={a} kind="close" />
      <AiBox x={a} kind="finding" />
      <div className="ud-rows">
        <KvRow k="الفندق">{h.hName(a.hotel)}</KvRow>
        <KvRow k="القسم">{a.dept || ''}</KvRow>
        <KvRow k="المصدر">{srcLabel + (a.source && !['جولة', 'حادثة'].includes(a.source) ? ' · ' + a.source : '')}</KvRow>
        {by ? <KvRow k="الفاحص">{by}</KvRow> : null}
        <KvRow k="المسؤول">{a.owner || ''}</KvRow>
        <KvRow k="الموعد">{h.dueTxt(a)}</KvRow>
        <KvRow k="تاريخ الإغلاق">{a.closedAt ? h.fDateY(a.closedAt.slice(0, 10)) : '—'}</KvRow>
      </div>
      <div className="mfoot ld-acts">
        {s.k === 'overdue' ? <Act className="btn sm danger" act="esc-a" id={a.id} icon="mail" label="تصعيد" /> : null}
        {s.k !== 'closed' ? <Act className="btn sm pri" act="close-a" id={a.id} icon="check" label="إغلاق" /> : null}
        <Act className="btn sm" act="edit-a" id={a.id} icon="edit" label="تعديل" />
        <Act className="btn sm" act="cp-photos" id={a.id} icon="camera" label="صور قبل وبعد" />
        <Act className="btn sm" act="rca-from-a" id={a.id} icon="rca" label="تحليل السبب الجذري" />
      </div>
    </>,
  );
}
