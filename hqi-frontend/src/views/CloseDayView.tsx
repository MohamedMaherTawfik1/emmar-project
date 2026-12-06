import type { ReactNode } from 'react';
import { hqi, useLegacyTick } from '../bridge/hqi';
import { Act } from '../components/Act';
import { Icon } from '../components/Icon';
import { PageHeader } from '../components/PageHeader';
import { gloss } from '../components/gloss';

const PRIO_HINT = ['الأولوية الأهم للغد', 'الأولوية الثانية', 'الأولوية الثالثة'];

/**
 * إغلاق اليوم — replaces legacy V.close: the end-of-day checklist and tomorrow's three priorities.
 * Ticking an item («chk»), escalating and closing the day («close-day», which reads the typed priorities) run the legacy actions.
 */
export function CloseDayView() {
  useLegacyTick();
  const h = hqi();
  const next = h.nextWorkday(h.today());
  if (h.loaded && (!h.prioDraft || h.prioDraft.for !== next)) {
    const saved = h.S.priorities.filter((p) => p.date === next).sort((a, b) => (a.rank ?? 0) - (b.rank ?? 0));
    h.prioDraft = { for: next, v: [1, 2, 3].map((r) => saved.find((p) => p.rank === r)?.task || '') };
  }
  const draft = h.prioDraft;

  return gloss(
    <>
      <PageHeader title="إغلاق اليوم" sub={h.fLong(h.NOW)} />
      {h.loaded ? <Blocked /> : <div className="card empty">جارٍ تحميل البيانات…</div>}
      <div className="grid2">
        <section className="card"><h2><Icon name="list" />قائمة التحقق</h2><ul className="checks">{h.loaded ? <Checks /> : null}</ul></section>
        <div className="stack">
          <section className="card">
            <h2><Icon name="flag" />أولويات الغد<span className="meta">{h.fLong(h.parseD(next))}</span></h2>
            {/* typed text stays in the legacy draft; «close-day» saves it */}
            <div className="prio-in" key={draft?.for || ''}>
              {[0, 1, 2].map((i) => (
                <label key={i}>
                  <span className="prio"><span className="n num" style={{ display: 'grid' }}>{i + 1}</span></span>
                  <input id={`pr${i}`} maxLength={140} placeholder={PRIO_HINT[i]} defaultValue={draft?.v[i] || ''} onInput={(e) => { if (h.prioDraft) h.prioDraft.v[i] = (e.target as HTMLInputElement).value; }} />
                </label>
              ))}
            </div>
            <p className="note" style={{ margin: '10px 0 0' }}>تظهر هذه الأولويات في بطاقة «أولوياتي اليوم» صباح يوم العمل التالي.</p>
          </section>
          <section className="card">{h.loaded ? <CloseBox /> : null}</section>
        </div>
      </div>
    </>,
  );
}

function dayItems() {
  const h = hqi();
  const td = h.today();
  const dc = h.S.dayclose.find((d) => d.id === td) || { id: td, checks: {} as Record<string, boolean> };
  const unEsc = h.overdueUnesc();
  const neg = h.S.reviews.filter((r) => h.isNeg(r) && !(r as { replied?: boolean }).replied);
  const roundDay = (h.dayPlan(h.NOW.getDay())?.hotels.length || 0) > 0;
  const doneRounds = h.S.audits.filter((a) => a.date === td && a.status === 'مكتملة').length;
  const items: { k: string; auto?: boolean; pass?: boolean; t: string; sub: ReactNode }[] = [
    { k: 'esc', auto: true, pass: !unEsc.length, t: 'لا توجد شكوى متأخرة بلا تصعيد', sub: unEsc.length ? `${unEsc.length} شكوى متأخرة تنتظر التصعيد` : 'كل الشكاوى المتأخرة صُعِّدت' },
    { k: 'neg', auto: true, pass: !neg.length, t: 'كل تقييم سلبي له رد', sub: neg.length ? <>{`${neg.length} تقييم سلبي (3 نجوم أو أقل) بلا رد · `}<a href="#reviews">مراجعة</a></> : 'لا تقييمات سلبية معلقة' },
    { k: 'capa', t: 'سجل الإجراءات التصحيحية محدّث', sub: `${h.overdueA().length} إجراء متأخر حالياً` },
    { k: 'report', t: 'تقرير الجولة مرسل', sub: doneRounds
      ? <>{`${doneRounds} جولة مكتملة اليوم · انسخي تقريرها من `}<a href="#rounds">الجولات</a></>
      : roundDay ? 'اليوم يوم جولة ميدانية ولم تُسجَّل جولة مكتملة بعد' : 'لا جولة مجدولة اليوم، يمكن تأشيره كمنجز' },
    { k: 'kpi', t: 'المؤشرات محدّثة', sub: 'لوحة مؤشرات الشكاوى والتقييمات' },
  ];
  return { dc, unEsc, items };
}

function Checks() {
  const h = hqi();
  const { dc, items } = dayItems();
  const canChk = h.canAct('chk');
  return gloss(
    <>
      {items.map((it) => {
        const pass = it.auto ? !!it.pass : !!dc.checks?.[it.k];
        return (
          <li className={`check ${pass ? 'pass' : it.auto ? 'fail' : ''}`} key={it.k}>
            <button className="box" disabled={!!it.auto} data-act="chk" data-k={it.k} aria-label={it.t} aria-pressed={pass} hidden={!canChk}>
              <Icon name={pass || !it.auto ? 'check' : 'x'} />
            </button>
            <div><b>{it.t}</b><small>{it.sub}</small></div>
            {it.auto ? <span className="auto">تلقائي</span> : null}
          </li>
        );
      })}
    </>,
  );
}

function Blocked() {
  const h = hqi();
  const { dc, unEsc } = dayItems();
  if (unEsc.length) {
    return gloss(
      <div className="alert bad">
        <Icon name="lock" />
        <div>
          <b>{`لا يمكن إغلاق اليوم: توجد ${unEsc.length} شكوى متأخرة بلا تصعيد`}</b>
          <div style={{ display: 'grid', gap: 8, marginTop: 10 }}>
            {unEsc.map((c) => (
              <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }} key={c.id}>
                <span>{`${h.hName(c.hotel)} · غرفة `}<span className="num">{c.room}</span>{` · ${c.category} · متأخرة ${h.dur(h.cState(c).rem ?? 0)}`}</span>
                <Act className="btn sm danger" act="esc-c" id={c.id} icon="mail" label="تصعيد الآن" />
              </div>
            ))}
          </div>
        </div>
      </div>,
    );
  }
  if (dc.closed) {
    return gloss(<div className="alert ok"><Icon name="check" /><div><b>{`تم إغلاق اليوم الساعة ${h.fTime(dc.closedAt || '')}`}</b>أُرسلت أولويات الغد إلى صفحة «يومي».</div></div>);
  }
  return null;
}

function CloseBox() {
  const { dc, unEsc, items } = dayItems();
  const blocked = unEsc.length > 0;
  const left = items.filter((i) => !i.auto && !dc.checks?.[i.k]).length;
  return gloss(
    <>
      <h2><Icon name="close" />إغلاق اليوم</h2>
      <p className="note" style={{ margin: '0 0 12px' }}>
        {blocked ? 'صعّدي الشكاوى المتأخرة أولاً لتفعيل الإغلاق.' : left ? `بقي ${left} بند يدوي غير مؤشَّر. يمكنك الإغلاق، وسيُسجَّل ذلك.` : 'كل البنود مكتملة.'}
      </p>
      <Act className={`btn ${blocked ? '' : 'gold'}`} act="close-day" icon={blocked ? 'lock' : 'check'} label={dc.closed ? 'تحديث الإغلاق والأولويات' : 'إغلاق اليوم وحفظ أولويات الغد'} disabled={blocked} />
    </>,
  );
}
