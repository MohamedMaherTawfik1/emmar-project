import { hqi, useLegacyTick, type Courtesy } from '../bridge/hqi';
import { Act } from '../components/Act';
import { HotelNumbers } from '../components/HotelNumbers';
import { Icon } from '../components/Icon';
import { InHouseCard } from '../components/InHouseCard';
import { PageHeader } from '../components/PageHeader';
import { Runs } from '../components/Runs';
import { gloss } from '../components/gloss';

const STATUS: [string, string][] = [['', 'الكل'], ['ans', 'تم الرد'], ['ok', 'تم التواصل'], ['reqs', 'فيها طلب'], ['req', 'طلب قيد المتابعة'], ['none', 'لا يوجد رد']];
const COLS = ['RES ID', 'تاريخ المغادرة', 'الوقت', 'اسم النزيل', 'رقم الغرفة', 'مصدر الحجز', 'تعليقات الإنترنت', 'التعليقات / Comments', 'القسم الذي استلم الطلب', 'اسم الموظف المستلم', 'الإجراء المتخذ', 'وقت المتابعة', 'ملاحظات المتابعة', 'هل الضيف راضي؟', 'درجة الرضا', 'ملاحظات إضافية', ''];

/**
 * مكالمات المجاملة — replaces legacy V.calls, with the in-house guests card (shared React <InHouseCard>).
 * The KPI tiles, opening a day and «فتح الكل» are the legacy actions (they also set the status filter and the open days);
 * new / import / edit / delete / Excel run the legacy actions.
 */
export function CallsView() {
  useLegacyTick();
  const h = hqi();
  const CCV = h.CCV;
  const set = (k: 'hotel' | 'from' | 'to' | 'st', v: string) => { CCV[k] = v; h.updateView(); };
  const canC = h.can('complaints');

  const header = (
    <>
      <PageHeader title="مكالمات المجاملة" sub="الاتصال بالنزلاء المقيمين (Courtesy calls): تعليق النزيل، وأي طلب، ومتابعته حتى رضاه">
        {canC ? (
          <>
            <Act className="btn pri" act="cc-new" icon="plus" label="مكالمة جديدة" />
            <Act act="ki-open" icon="download" label="استيراد من ملف" />
          </>
        ) : null}
        <Act act="cc-xlsx" icon="download" label="Excel" />
      </PageHeader>
      <section className="card">
        <div className="filters">
          <label className="fld">الفندق
            <select value={CCV.hotel} onChange={(e) => set('hotel', e.target.value)}>
              <option value="">كل الفنادق</option>
              {h.hotels().map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
            </select>
          </label>
          <label className="fld">من<input type="date" value={CCV.from} onChange={(e) => set('from', e.target.value)} /></label>
          <label className="fld">إلى<input type="date" value={CCV.to} onChange={(e) => set('to', e.target.value)} /></label>
          <label className="fld">الحالة
            {/* id kept: the KPI tiles («cc-kpi») set this filter */}
            <select id="ccS" value={CCV.st} onChange={(e) => set('st', e.target.value)}>
              {STATUS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
            </select>
          </label>
        </div>
      </section>
    </>
  );
  if (!h.loaded) return gloss(<>{header}<div className="card empty">جارٍ تحميل البيانات…</div></>);

  const l = h.ccRows();
  const answered = l.filter((x) => !x.noAnswer);
  const isReq = (x: Courtesy) => ['req', 'done'].includes(h.ccState(x).k);
  const reqs = l.filter(isReq);
  const scores = l.map((x) => Number(x.score)).filter((n) => n > 0);
  const tiles: [string | number, string, string, string][] = [
    [l.length, 'مكالمة', '', ''],
    [l.length ? `${Math.round((answered.length / l.length) * 100)}%` : '—', 'تم الرد', '', 'ans'],
    [l.length - answered.length, 'لا يوجد رد', '', 'none'],
    [reqs.length, 'طلبات من النزلاء', l.some((x) => h.ccState(x).k === 'req') ? 'warn' : '', 'reqs'],
    [scores.length ? (scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1) : '—', 'متوسط الرضا (1-5)', '', ''],
  ];

  // the newest day starts open, once (as in the original)
  const OPEN = h.CC_OPEN;
  const firstDay = l[0]?.date || '';
  if (!OPEN.size && firstDay && !OPEN.init) { OPEN.add(firstDay); OPEN.init = 1; }
  const canDelAll = h.canDelC();
  const canDel = (x: Courtesy) => canDelAll || (canC && x.by === h.ME.id);
  const perDay: Record<string, { n: number; na: number; req: number }> = {};
  l.forEach((x) => {
    const d = (perDay[x.date || ''] ||= { n: 0, na: 0, req: 0 });
    d.n++;
    if (x.noAnswer) d.na++;
    if (isReq(x)) d.req++;
  });
  const canKpi = h.canAct('cc-kpi');
  const canDay = h.canAct('cc-day');

  const body: JSX.Element[] = [];
  let last: string | null = null;
  l.forEach((x) => {
    const d = x.date || '';
    if (d !== last) {
      last = d;
      const t = perDay[d];
      body.push(
        <tr className={`day-h ${OPEN.has(d) ? 'open' : ''}`} data-act="cc-day" data-d={d} role="button" tabIndex={0} aria-expanded={OPEN.has(d)} hidden={!canDay} key={`d${d}`}>
          <td colSpan={17}>
            <i className="day-chev"><Icon name="next" /></i>
            <b>{d ? h.fLong(h.parseD(d)) : '—'}</b>
            <span><Runs parts={[{ n: t.n }, ' مكالمة · ', { n: t.n - t.na }, ' تم الرد · ', { n: t.na }, ' لا يوجد رد', t.req > 0 && ' · ', t.req > 0 && { n: t.req }, t.req > 0 && ' طلب']} /></span>
            {canDelAll ? <Act className="btn sm danger day-del" act="cc-del-day" data={{ d }} icon="trash" label="حذف مكالمات اليوم" /> : null}
          </td>
        </tr>,
      );
    }
    if (OPEN.has(d)) body.push(<CallRow x={x} canEdit={canC} canDel={canDel(x)} key={x.id} />);
  });

  return gloss(
    <>
      {header}
      <HotelNumbers id={CCV.hotel || (h.hotels().length === 1 ? h.hotels()[0].id : '')} />
      <section className="kpis">
        {tiles.map(([v, t, c, k]) => (
          <button type="button" key={t} className={`card kpi cc-kpi ${c}${k && CCV.st === k ? ' on' : ''}`} data-act="cc-kpi" data-s={k} title="عرض هذه المكالمات" hidden={!canKpi}>
            <span className="ic"><Icon name="phone" /></span><span className="v num">{v}</span><span className="l">{t}</span>
          </button>
        ))}
      </section>
      <section className="card" id="ihCard"><InHouseCard mode="cc" /></section>
      <section className="card">
        <h2>
          <Icon name="phone" />سجل المكالمات<span className="meta num">{`${l.length} مكالمة`}</span>
          {l.length ? (
            <span className="cs-tools">
              <Act className="btn sm ghost" act="cc-open-all" label={OPEN.size ? 'طي الكل' : 'فتح الكل'} />
              {canDelAll ? <Act className="btn sm danger" act="cc-del-all" icon="trash" label="حذف الجدول" /> : null}
            </span>
          ) : null}
        </h2>
        {l.length ? (
          <div className="tbl-wrap cs-wrap">
            <table className="cs-t cc-t">
              <thead><tr>{COLS.map((c, i) => <th key={i}>{c}</th>)}</tr></thead>
              <tbody>{body}</tbody>
            </table>
          </div>
        ) : (
          <div className="empty">لا توجد مكالمات مطابقة. سجّلي كل مكالمة بزر «مكالمة جديدة» أو استورديها من ملف.</div>
        )}
      </section>
    </>,
  );
}

function CallRow({ x, canEdit, canDel }: { x: Courtesy; canEdit: boolean; canDel: boolean }) {
  const h = hqi();
  const s = h.ccState(x);
  return (
    <tr className={s.k === 'req' ? 'late' : ''}>
      <td className="num">{x.resId || ''}</td>
      <td className="num" style={{ whiteSpace: 'nowrap' }}>{x.depart || ''}</td>
      <td className="num">{x.time || ''}</td>
      <td>{x.guest || ''}</td>
      <td className="num"><b>{x.room || ''}</b>{!x.hotel || h.hotels().length < 2 ? null : <small className="note" style={{ display: 'block' }}>{h.hName(x.hotel)}</small>}</td>
      <td>{x.source || ''}</td>
      <td>{x.online || ''}</td>
      <td className="cs-desc">{x.noAnswer ? <span className="note">لا يوجد رد</span> : x.comments || ''}</td>
      <td>{x.reqDept || ''}</td>
      <td>{x.staff || ''}</td>
      <td className="cs-desc">{x.action || ''}</td>
      <td className="num">{x.fuTime || ''}</td>
      <td>{x.fuNotes || ''}</td>
      <td className={x.sat === 'راضٍ' ? 'ok-t' : x.sat === 'غير راضٍ' ? 'bad-t' : ''}>{x.sat || ''}</td>
      <td className="num">{x.score || ''}</td>
      <td className="cs-desc">{x.notes || ''}</td>
      <td>
        <div className="row-acts">
          {canEdit ? <Act className="btn sm" act="cc-edit" id={x.id} icon="edit" label="" title="تعديل" ariaLabel="تعديل" /> : null}
          {canDel ? <Act className="btn sm danger" act="cc-del" id={x.id} icon="trash" label="" title="حذف" ariaLabel="حذف" /> : null}
        </div>
      </td>
    </tr>
  );
}
