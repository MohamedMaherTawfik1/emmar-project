import { hqi, type InHouse } from '../bridge/hqi';
import { Act } from './Act';
import { Icon } from './Icon';
import { gloss } from './gloss';

const TABS = [['now', 'المقيمون الآن'], ['soon', 'يصلون قريباً'], ['gone', 'غادروا (7 أيام)']] as const;

/**
 * النزلاء المقيمون — legacy ihCard(), shared by «مكالمات المجاملة» (mode "cc": the courtesy call per guest) and
 * «رسائل النزلاء» (mode "msg": the scheduled messages per guest). Import, edit, delete, call and schedule run the
 * legacy actions; the tab is the legacy «ih-tab» action.
 */
export function InHouseCard({ mode }: { mode: 'cc' | 'msg' }) {
  const h = hqi();
  const IH = h.IH;
  const hid = mode === 'cc' ? h.CCV.hotel : IH.hotel;
  const by = h.ihRows(hid);
  const list = by[IH.tab] || [];
  const canEdit = h.can('complaints');
  const today = h.today();
  const leaving = by.now.filter((x) => x.dd === today).length;
  const notCalled = by.now.filter((x) => !h.ihCalls(x).length).length;
  const canTab = h.canAct('ih-tab');

  const setHotel = (v: string) => {
    IH.hotel = v;
    if (h.cur === 'msgs') h.MV.hotel = v;
    h.updateView();
  };

  const head = (
    <>
      <h2>
        <Icon name="user" />النزلاء المقيمون
        <span className="meta num">{`${by.now.length} مقيم · ${leaving} يغادرون اليوم${mode === 'cc' ? ` · ${notCalled} بدون مكالمة` : ''}`}</span>
      </h2>
      <div className="ih-bar">
        {mode === 'msg' && h.hotels().length > 1 ? (
          <label className="fld">الفندق
            <select value={IH.hotel} onChange={(e) => setHotel(e.target.value)}>
              <option value="">كل الفنادق</option>
              {h.hotels().map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
            </select>
          </label>
        ) : null}
        <div className="seg wk-tabs" role="tablist">
          {TABS.map(([k, t]) => (
            <button type="button" key={k} data-act="ih-tab" data-t={k} aria-pressed={IH.tab === k} hidden={!canTab}>
              {`${t} `}<span className="num">{by[k].length}</span>
            </button>
          ))}
        </div>
        {canEdit ? (
          <>
            <Act className="btn sm" act="ih-imp" icon="download" label="استيراد قائمة النزلاء" />
            {mode === 'msg' && by.now.length + by.soon.length ? <Act className="btn sm gold" act="ih-sched" icon="mail" label="جدولة الرسائل حسب التواريخ" /> : null}
          </>
        ) : null}
      </div>
    </>
  );

  let body;
  if (!(h.S.inhouse || []).some((x) => !hid || x.hotel === hid)) {
    body = <div className="empty">ارفعي قائمة النزلاء من الاستقبال (Excel أو PDF أو صورة) فيها الغرفة والجوال وموقع الحجز وتاريخ الوصول والمغادرة، وتظهر هنا بكم باقي لكل نزيل.</div>;
  } else if (!list.length) {
    body = <div className="empty">لا يوجد نزلاء في هذا القسم.</div>;
  } else {
    body = (
      <div className="tbl-wrap ih-wrap">
        <table className="sla-t ih-t">
          <thead>
            <tr>
              <th>الغرفة</th><th>رقم الحجز (ID)</th><th>النزيل</th><th>الجوال</th><th>الموقع</th><th>الوصول</th><th>المغادرة</th><th>المتبقي</th>
              {canEdit ? <th></th> : null}<th>{mode === 'cc' ? 'مكالمة المجاملة' : 'الرسائل'}</th>
            </tr>
          </thead>
          <tbody>{list.map((x) => <GuestRow x={x} mode={mode} canEdit={canEdit} key={x.id} />)}</tbody>
        </table>
      </div>
    );
  }
  return gloss(<>{head}{body}</>);
}

function GuestRow({ x, mode, canEdit }: { x: InHouse; mode: 'cc' | 'msg'; canEdit: boolean }) {
  const h = hqi();
  const s = h.ihLeft(x);
  const full = h.ihFull(x);
  const cls = `${s.cls === 'bad' ? 'ih-out' : ''}${full ? '' : ' ih-miss'}`;

  let last;
  let calls = null;
  if (mode === 'cc') {
    last = h.ihCalls(x).slice().sort((a, b) => ((b.date || '') + (b.time || '')).localeCompare((a.date || '') + (a.time || '')))[0];
    calls = (
      <>
        {last ? <><span className={`pill ${h.ccState(last).cls}`}>{h.ccState(last).label}</span>{' '}<small className="num">{h.fDate(last.date || '')}</small></> : null}
        {canEdit && s.k !== 'gone' ? <>{' '}<Act className={`btn sm ${last ? '' : 'pri'}`} act="ih-call" id={x.id} icon="phone" label={last ? 'مكالمة أخرى' : 'تسجيل المكالمة'} /></> : null}
      </>
    );
  } else {
    const jobs = h.ihJobs(x);
    const sent = jobs.filter((y) => h.msgState(y).k === 'done').length;
    const waiting = jobs.length - sent;
    const replied = jobs.some((y) => (y.numbers || []).some((n) => n.reply === 'yes'));
    calls = (
      <>
        {jobs.length ? (
          <small>
            {`${waiting ? `${waiting} مجدولة` : ''}${waiting && sent ? ' · ' : ''}${sent ? `${sent} أُرسلت` : ''}${replied ? ' · ' : ''}`}
            {replied ? <b className="ok-t">ردّ</b> : null}
          </small>
        ) : <small className="note">لا رسائل</small>}
        {canEdit && x.n && s.k !== 'gone' ? <>{' '}<Act className="btn sm" act="ih-sched" id={x.id} label="جدولة" /></> : null}
      </>
    );
  }

  return (
    <tr className={cls} title={full ? undefined : h.ihMiss(x)}>
      <td className="num"><b>{x.room || '—'}</b>{full ? null : <small className="ih-mtag">{h.ihMiss(x)}</small>}</td>
      <td className="num" dir="ltr">{x.resId || '—'}</td>
      <td>{x.guest || '—'}</td>
      <td className="num" dir="ltr">{x.n ? <a href={`tel:+${x.n}`}>{h.msgFmtN(x.n)}</a> : <span className="note">—</span>}</td>
      <td>{x.source || '—'}</td>
      <td className="num">{`${h.fDate(x.ad)}${x.at ? ' ' + x.at : ''}`}</td>
      <td className="num">{`${h.fDate(x.dd)}${x.dt ? ' ' + x.dt : ''}`}</td>
      <td>
        <span className={`pill ${s.cls}`}>{s.label}</span>
        {s.k === 'now' ? <span className="ih-prog" title={`${s.nights} ليالٍ`}><i style={{ width: `${s.pct}%` }} /></span> : null}
      </td>
      {canEdit ? (
        <td style={{ whiteSpace: 'nowrap' }}>
          <Act className="btn sm ghost" act="ih-edit" id={x.id} icon="edit" label="" ariaLabel="تعديل النزيل" title="تعديل" />
          <Act className="btn sm ghost" act="ih-del" id={x.id} icon="trash" label="" ariaLabel="حذف النزيل" title="حذف" />
        </td>
      ) : null}
      <td>{calls}</td>
    </tr>
  );
}
