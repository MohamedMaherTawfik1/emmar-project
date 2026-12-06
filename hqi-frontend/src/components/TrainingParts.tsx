import type { CSSProperties } from 'react';
import { hqi, type Audit, type PathStage, type TrainPerson, type TrainPersonRec, type TrainPlan } from '../bridge/hqi';
import { Act } from './Act';
import { Details } from './Details';
import { Icon } from './Icon';
import { Mix } from './Mix';
import { gloss } from './gloss';

/**
 * Training blocks shown on several pages («التدريب», «تقارير SOP», «جولات التدقيق», «لوحتي», «ملفات التدريب»).
 * Were legacy tpItem, tpFold, drHtml, trplanHtml, trnPathTable, trnDevHtml, trnProfile and sopMatrixHtml; same
 * markup and classes. Their buttons run the legacy actions (forms, send, PowerPoint…).
 */

/* ---------- one planned training ---------- */
export function TpItem({ x, ed }: { x: TrainPlan; ed: boolean | 'dept' }) {
  const h = hqi();
  const [cls, lbl] = h.tpState(x);
  const rp = h.tpRep(x);
  const dep = ed === 'dept';
  return gloss(
    <div className={`tp-it ${cls}`}>
      <div className="tp-d"><b className="num">{String(x.date || '').slice(8, 10)}</b><small>{h.fDate(x.date || '').replace(/^\d+\s*/, '')}</small></div>
      <div className="tp-b">
        <b><Mix parts={[x.topic || '', x.ref ? ' ' : '', x.ref ? <span className="mut num">{`(${x.ref})`}</span> : null]} /></b>
        <small>
          <Mix parts={[
            `${x.dept || ''} · ${h.hName(x.hotel)}${x.method ? ' · ' + x.method : ''}`,
            x.time ? ' · ' : '', x.time ? <span className="num">{x.time}</span> : null,
            x.duration ? ' · ' : '', x.duration ? <span className="num">{String(x.duration)}</span> : null, x.duration ? ' دقيقة' : '',
            x.trainer ? ` · المدرب: ${x.trainer}` : '', x.place ? ` · ${x.place}` : '',
          ]} />
        </small>
        {x.note ? <small className="note">{x.note}</small> : null}
      </div>
      <span className={`pill ${cls}`}>{lbl}</span>
      {x.draft && !dep ? <span className="pill neu">مسودة: لم تُرسل</span> : null}
      {rp ? <span className="row-btns"><Act className="btn sm" act="sopr-ppt" id={rp.id} icon="download" label="تقرير القسم" /></span> : null}
      {dep && !rp && x.status !== 'ملغاة' && !h.tpIsDone(x)
        ? <span className="row-btns"><Act className="btn sm pri" act="tp-rep" id={x.id} icon="book" label="كتابة تقرير التدريب" /></span> : null}
      {ed && !dep ? (
        <span className="row-btns">
          {x.status === 'مجدولة' && !rp ? <Act className="btn sm pri" act="tp-done" id={x.id} icon="check" label="تسجيل التنفيذ" /> : null}
          {x.sessionId || rp ? null : <Act className="btn sm ghost" act="tp-edit" id={x.id} icon="edit" label="" ariaLabel="تعديل" />}
        </span>
      ) : null}
    </div>,
  );
}

export const TpList = ({ items, ed }: { items: TrainPlan[]; ed: boolean | 'dept' }) => (
  <div className="tp-list">{items.map((x) => <TpItem x={x} ed={ed} key={x.id} />)}</div>
);

/* ---------- a department's month: what needs a report now, the rest folded ---------- */
export function TpFold({ plan }: { plan: TrainPlan[] }) {
  const h = hqi();
  const td = h.today();
  const now = plan.filter((x) => !h.tpIsDone(x) && (x.date || '') <= td);
  const rest = plan.filter((x) => !now.includes(x));
  const nx = rest.find((x) => !h.tpIsDone(x));
  let open = false;
  try { open = localStorage.getItem('qa-tp-fold') === '1'; } catch { /* private mode */ }
  return gloss(
    <>
      {now.length ? <TpList items={now} ed="dept" /> : <p className="note">لا يوجد تدريب يحتاج تقرير اليوم.</p>}
      {rest.length ? (
        <Details className="tp-fold" open={open} onToggle={(e) => { try { localStorage.setItem('qa-tp-fold', e.currentTarget.open ? '1' : '0'); } catch { /* */ } }}>
          <summary>
            <Icon name="today" /><b>باقي تدريبات الشهر</b><span className="num">{rest.length}</span>
            {nx ? <small className="note">{`التالي: ${h.fDate(nx.date || '')} · ${h.tpTitle(nx)}`}</small> : null}
          </summary>
          <TpList items={rest} ed="dept" />
        </Details>
      ) : null}
    </>,
  );
}

/* ---------- development-path requests from departments ---------- */
export function DevRequests({ mine }: { mine: boolean }) {
  const h = hqi();
  const L = h.drList(mine ? h.myDept() : (h.F.t?.dept || ''));
  const tr = h.can('training');
  const nw = L.filter((x) => x.status === 'جديد').length;
  if (!mine && !L.length) return null;
  return gloss(
    <section className="card">
      <h2>
        <Icon name="repeat" />{mine ? 'طلبات مسار التطوير لموظفي قسمي' : 'طلبات مسارات التطوير من الأقسام'}
        <span className="meta num">{nw ? nw + ' جديد' : L.length}</span>
        {mine ? <Act className="btn sm pri" act="dr-new" icon="plus" label="طلب مسار تطوير لموظف" style="margin-inline-start:auto" /> : null}
      </h2>
      {mine ? <p className="note" style={{ marginTop: 0 }}>رشّحي موظفاً لمسار تطوير (مثل: من موظف إلى مشرف)، ويصل الطلب لمدير التدريب بالإيميل ليقبله ويضيفه للمسار.</p> : null}
      {L.length ? L.map((x) => (
        <div className="sr-row" key={x.id}>
          <div className="sr-b">
            <b><Mix parts={[x.emp || '', x.job ? ' ' : '', x.job ? <small className="note">{x.job}</small> : null]} /></b>
            <small>{`${x.pathName || 'مسار غير محدد'} · ${x.dept || ''} · ${h.hName(x.hotel)} · ${h.fDate((x.createdAt || '').slice(0, 10))}${x.byName ? ' · طلبه ' + x.byName : ''}`}</small>
            {x.goal ? <small>{`الهدف: ${x.goal}`}</small> : null}
            {x.reply ? <small>{`رد مدير التدريب: ${x.reply}`}</small> : null}
          </div>
          <span className="row-btns">
            <span className={`pill ${h.DR_CLS[x.status || ''] || 'neu'}`}>{x.status || ''}</span>
            {x.status === 'جديد' && tr ? <>
              <Act className="btn sm pri" act="dr-ok" id={x.id} icon="check" label="قبول" />
              <Act className="btn sm" act="dr-no" id={x.id} label="رد" />
            </> : null}
            {x.status === 'جديد' && (tr || (mine && x.dept === h.myDept())) ? <Act className="btn sm ghost" act="dr-edit" id={x.id} icon="edit" label="" ariaLabel="تعديل" /> : null}
          </span>
        </div>
      )) : <div className="empty">لا توجد طلبات بعد.</div>}
    </section>,
  );
}

/* ---------- جدول التدريب الشهري ---------- */
export function TrainPlanMonth() {
  const h = hqi();
  const TRN = h.TRN;
  const ed = h.can('training');
  const td = h.today();
  TRN.m = TRN.m || td.slice(0, 7);
  const ms = [...new Set([h.shiftMonth(td.slice(0, 7), -1), td.slice(0, 7), h.shiftMonth(td.slice(0, 7), 1), h.shiftMonth(td.slice(0, 7), 2),
    ...(h.S.trplan || []).map((x) => String(x.date || '').slice(0, 7)).filter(Boolean)])].sort();
  const L = h.tpRows(TRN.m) as TrainPlan[];
  const done = L.filter(h.tpIsDone).length, late = L.filter((x) => h.tpState(x)[0] === 'bad').length;
  const due = L.filter((x) => x.status !== 'ملغاة' && !h.tpIsDone(x) && (x.date || '') >= td).length;
  const ds = [...new Set(L.map((x) => x.dept || ''))];
  return gloss(
    <section className="card">
      <h2>
        <Icon name="today" />جدول التدريب الشهري
        <span className="meta">
          <label className="fld" style={{ margin: 0 }}>
            <select id="tpM" aria-label="الشهر" value={TRN.m} onChange={(e) => { TRN.m = e.target.value; h.updateView(); }}>
              {ms.map((m) => <option key={m} value={m}>{h.monthName(m)}</option>)}
            </select>
          </label>
        </span>
        {ed ? <>
          <Act className="btn sm pri" act="tp-new" icon="plus" label="جدولة تدريب" style="margin-inline-start:8px" />
          <Act className="btn sm" act="tp-imp" icon="list" label="استيراد خطة من Excel" />
          {L.some((x) => x.draft) ? <Act className="btn sm" act="tp-send" icon="mail" label="إرسال كل الخطط" data={{ d: '' }} /> : null}
        </> : null}
      </h2>
      <p className="note" style={{ marginTop: 0 }}>
        <Mix parts={[
          'يُعدّه مدير التدريب لكل قسم (أو يستورد ملف خطة القسم) ويبقى «مسودة» عنده، ثم «إرسال للقسم» فيظهر للقسم في «لوحتي» و«تقارير SOP» ويوصله إيميل بجدول الشهر (Excel)، ويصل إيميل تذكير للقسم قبل الموعد بيوم، وإيميل إذا فات الموعد بلا تقرير. القسم يكتب «تقرير التدريب» من الخطة فيصير التدريب «منفذ» ويظهر التقرير هنا.'
          + '\n      · ',
          <span className="num">{L.length}</span>, ' تدريب · ', <span className="num">{done}</span>, ' منفذ · ', <span className="num">{due}</span>, ' قادم',
          late ? ' · ' : '', late ? <b className="bad-t num">{late}</b> : null, late ? ' ' : '', late ? <b className="bad-t">متأخر</b> : null,
        ]} />
      </p>
      {L.length ? ds.map((d) => {
        const l = L.filter((x) => (x.dept || '') === d);
        const dn = l.filter(h.tpIsDone).length, lt = l.filter((x) => h.tpState(x)[0] === 'bad').length, tdN = l.filter((x) => x.date === td && !h.tpIsDone(x)).length;
        const dr = l.filter((x) => x.draft).length, sentAt = l.map((x) => x.sentAt || '').sort().pop();
        return (
          <Details className="tp-g" open={ds.length === 1} key={d}>
            <summary>
              <b>{d || 'بدون قسم'}</b>
              {dr ? <span className="pill neu">{`${dr} مسودة لم تُرسل`}</span> : sentAt ? <span className="pill ok">{`أُرسلت ${h.fDate(sentAt.slice(0, 10))}`}</span> : null}
              <span className="pill ok">{`${dn}/${l.length} منفذ`}</span>
              {tdN ? <span className="pill warn">{`${tdN} اليوم`}</span> : null}
              {lt ? <span className="pill bad">{`${lt} متأخر`}</span> : null}
              {ed && d ? <Act className={`btn sm ${dr ? 'pri' : ''}`} act="tp-send" icon="mail" label={dr ? 'إرسال للقسم' : 'إعادة الإرسال'} data={{ d }} /> : null}
            </summary>
            <TpList items={l} ed={ed} />
          </Details>
        );
      }) : <div className="empty">{`لا يوجد تدريب مجدول في ${h.monthName(TRN.m)}.` + (ed ? ' اضغطي «استيراد خطة من Excel» لرفع ملفات خطط الأقسام.' : '')}</div>}
    </section>,
  );
}

/* ---------- progress of employees along a path ---------- */
export function PathTable({ pid, rows }: { pid: string; rows: { key: string; name: string; dept?: string; hotel?: string; st: PathStage[] }[] }) {
  const h = hqi();
  const P = h.trnPathOf(pid);
  const ed = h.can('training');
  return gloss(
    <div className="tbl-wrap">
      <table className="sla-t trn-path">
        <thead>
          <tr>
            <th>الموظف</th><th>القسم</th><th>الفندق</th>
            {(P?.stages || []).map((st, i) => <th key={i}>{`${h.pad(i + 1)} ${st.t}`}</th>)}
            <th>التقدم</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((x) => {
            const n = x.st.filter((s) => s.done).length;
            return (
              <tr key={x.key}>
                <td>{ed ? <button className="linkish" data-act="tr-st" data-p={pid} data-k={x.key} hidden={h.ROLE !== 'admin' && !h.canAct('tr-st')}><b>{x.name}</b></button> : <b>{x.name}</b>}</td>
                <td>{x.dept || ''}</td>
                <td>{h.hName(x.hotel)}</td>
                {x.st.map((st, i) => (
                  <td key={i}>
                    {st.done ? <span className="pill ok"><Icon name="check" />{h.fDate(st.date || '')}</span> : <span className="note">—</span>}
                    {st.note ? <small className="trn-note" title={st.note}><Icon name="note" />{st.note.slice(0, 60) + (st.note.length > 60 ? '…' : '')}</small> : null}
                  </td>
                ))}
                <td>
                  <div className="tp-bar sm"><i style={{ width: `${x.st.length ? Math.round(n / x.st.length * 100) : 0}%` }} /></div>
                  <small className="num">{`${n}/${x.st.length}`}</small>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>,
  );
}

/* ---------- مسارات التطوير ---------- */
export function DevPaths() {
  const h = hqi();
  const TRN = h.TRN;
  const F = h.F;
  const ed = h.can('training');
  const L = h.trnDPaths().filter((x) => !F.t.dept || !x.dept || x.dept === F.t.dept);
  const all = h.trnPeople();
  TRN.dpOpen = TRN.dpOpen || new Set();
  const q = h.trnNorm(TRN.q);
  return gloss(
    <>
      <DevRequests mine={false} />
      <section className="card">
        <h2>
          <Icon name="repeat" />مسارات تطوير الموظفين<span className="meta num">{L.length}</span>
          {ed ? <Act className="btn sm pri" act="dp-new" icon="plus" label="مسار جديد" style="margin-inline-start:auto" /> : null}
        </h2>
        <p className="note" style={{ marginTop: 0 }}>مسار لكل وظيفة أو مستوى (مثل: من موظف استقبال إلى مشرف). المرحلة تُحتسب منجزة بحضور جلسة باسمها أو بتسجيل مدير التدريب.</p>
        {L.length ? L.map((P) => {
          const g = (h.trnCfg().prog || {})[P.id] || {};
          const rows = Object.entries(g).filter(([, v]) => (!F.t.hotel || v.hotel === F.t.hotel) && (!q || h.trnNorm(v.name).includes(q)))
            .map(([k, v]) => ({ key: k, name: v.name, dept: v.dept, hotel: v.hotel, st: h.trnStages(P.id, k, all.find((x) => x.key === k)?.rec) }));
          const avg = rows.length ? Math.round(rows.reduce((a, r) => a + r.st.filter((s) => s.done).length / Math.max(1, r.st.length), 0) / rows.length * 100) : null;
          return (
            <Details className="dp-card" data-dp={P.id} open={L.length === 1 || TRN.dpOpen!.has(P.id)} key={P.id}
              onToggle={(e) => { if (e.currentTarget.open) TRN.dpOpen!.add(P.id); else TRN.dpOpen!.delete(P.id); }}>
              <summary>
                <b>{P.t}</b>
                <span className="note">
                  <Mix parts={[`${P.dept || 'كل الأقسام'} · `, <span className="num">{P.stages.length}</span>, ' مراحل · ', <span className="num">{rows.length}</span>, ' موظف',
                    avg != null ? ' · التقدم ' : '', avg != null ? <span className="num">{`${avg}%`}</span> : null]} />
                </span>
              </summary>
              {P.desc ? <p className="note">{P.desc}</p> : null}
              <div className="dp-st">
                {P.stages.map((st, i) => <span className="chip" key={i}><Mix parts={[`${h.pad(i + 1)} ${st.t} · `, <span className="num">{String(st.d)}</span>, ' يوم']} /></span>)}
              </div>
              {rows.length ? <PathTable pid={P.id} rows={rows} /> : <p className="note">لم يُضف موظفون لهذا المسار بعد.</p>}
              {ed ? (
                <div className="mfoot" style={{ justifyContent: 'flex-start' }}>
                  <Act className="btn sm pri" act="dp-add" id={P.id} icon="plus" label="إضافة موظفين" />
                  <Act className="btn sm" act="dp-edit" id={P.id} icon="edit" label="تعديل المسار" />
                </div>
              ) : null}
            </Details>
          );
        }) : <div className="empty">{'لا توجد مسارات تطوير بعد.' + (ed ? ' أنشئي أول مسار بزر «مسار جديد».' : '')}</div>}
      </section>
    </>,
  );
}

/* ---------- one employee's training profile ---------- */
const Gauge = ({ v, l }: { v: number | null; l: string }) => (
  <div className="tg" style={{ '--p': v == null ? 0 : Math.max(0, Math.min(100, v)) } as CSSProperties}>
    <div className="tg-a" /><b className="num">{v == null ? '—' : `${v}%`}</b><small>{gloss(l)}</small>
  </div>
);

function CertCell({ p }: { p: TrainPersonRec }) {
  if (p.c === 'yes') return <>
    <span className="pill ok"><Mix parts={['يستحق', p.certNo ? ' · ' : '', p.certNo ? <b className="num" dir="ltr">{p.certNo}</b> : null]} /></span>
    {' '}
    {p.cert ? <Act className="btn sm ghost" act="tr-cert" icon="note" label="الشهادة" data={{ pid: p.cert }} /> : <small className="muted">لم تُرفق</small>}
  </>;
  if (p.c === 'no') return <span className="pill bad">لا يستحق</span>;
  return <>—</>;
}

export function TrnProfile({ x }: { x: TrainPerson }) {
  const h = hqi();
  const E = h.trnEng();
  const lvl = h.TRN_LV[x.lv];
  const initials = x.name.trim().split(/\s+/).map((w) => w.replace(/^ال(?=..)/, '')[0]).slice(0, 2).join(' ');
  return gloss(
    <>
      <div className="tp-head">
        <span className="tp-av">{initials}</span>
        <div><b>{x.name}</b><small>{`${x.dept || ''} · ${h.hName(x.hotel)}`}</small></div>
        <span className={`pill ${lvl[1]}`} style={{ marginInlineStart: 'auto' }}>{lvl[0]}</span>
      </div>
      <div className="tp-stats">
        <div><b className="num">{x.n}</b><small><Mix parts={['دورة حضرها · ', <span className="num">{x.hours}</span>, ' ساعة']} /></small></div>
        <div><b className="num">{x.last ? h.fDate(x.last) : '—'}</b><small>آخر تدريب</small></div>
        <div><b className="num">{x.pts30}</b><small><Mix parts={['نقاط آخر 30 يوماً · المجموع ', <span className="num">{x.pts}</span>]} /></small></div>
      </div>
      <div className="tp-sec">
        <h4><Icon name="book" />ملف المعرفة</h4>
        <div className="tp-row">
          <Gauge v={x.q0} l="أول اختبار" />
          <Gauge v={x.q1} l="آخر اختبار" />
          <div className="tp-lv">{h.TRN_LV.map(([l], i) => <div className={i === x.lv ? 'on' : i < x.lv ? 'past' : ''} key={i}><i /><span>{l}</span></div>)}</div>
        </div>
      </div>
      <div className="tp-sec">
        <h4><Icon name="user" />ملف التفاعل</h4>
        <div className="tp-row">
          <Gauge v={x.engPct} l="متوسط درجة التفاعل" />
          <div className="tp-beh">
            <div className="ok-t"><Icon name="check" /><b className="num">{x.coop}</b>{' متعاون في العمل الجماعي'}</div>
            <div className="bad-t"><Icon name="alert" /><b className="num">{x.need}</b>{' يحتاج تحسين'}</div>
            <div className="note">
              {x.engAvg == null ? 'لا توجد درجات تفاعل بعد'
                : <Mix parts={[`المتوسط: ${E[Math.round(x.engAvg) - 1] || ''} (`, <span className="num">{h.r1(x.engAvg)}</span>, ' من 5)']} />}
            </div>
          </div>
        </div>
      </div>
      <div className="tp-sec">
        <h4><Icon name="flag" />مسار الموظف الجديد<span className="meta num">{`${x.pathDone} من ${x.path.length}`}</span></h4>
        <div className="tp-bar"><i style={{ width: `${x.path.length ? Math.round(x.pathDone / x.path.length * 100) : 0}%` }} /></div>
        <ol className="tp-path">
          {x.path.map((st, i) => (
            <li className={st.done ? 'done' : ''} key={i}>
              <span className="num">{h.pad(i + 1)}</span>
              <div>
                <b>{st.t}</b>
                <small>{st.done ? `أُنجز ${h.fDate(st.date || '')}` : <Mix parts={['خلال ', <span className="num">{String(st.d)}</span>, ' يوماً من التعيين']} />}</small>
              </div>
              {st.done ? <Icon name="check" /> : null}
            </li>
          ))}
        </ol>
      </div>
      <div className="tp-sec">
        <h4><Icon name="training" />الدورات</h4>
        <div className="tbl-wrap">
          <table className="sla-t">
            <thead><tr><th>التاريخ</th><th>الدورة</th><th>درجة التفاعل</th><th>العمل الجماعي</th><th>الاختبار</th><th>الشهادة</th></tr></thead>
            <tbody>
              {x.rec.slice().reverse().map(({ t, p }, i) => (
                <tr key={i}>
                  <td className="num">{h.fDate(t.date || '')}</td>
                  <td>{t.sop || ''}</td>
                  <td>{p.e ? E[Number(p.e) - 1] || '' : '—'}</td>
                  <td>{p.tm || '—'}</td>
                  <td className="num">{p.q !== '' && p.q != null ? `${p.q}%` : '—'}</td>
                  <td><CertCell p={p} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>,
  );
}

/* ---------- SOP compliance per job, month by month ---------- */
export function SopMatrix({ A }: { A: Audit[] }) {
  const h = hqi();
  const T = h.SOP_TARGET, RD = h.SOP_REDO;
  const m = h.today().slice(0, 7);
  const months: string[] = [];
  for (let i = 5; i >= 0; i--) { const d = new Date(h.NOW.getFullYear(), h.NOW.getMonth() - i, 1); months.push(`${d.getFullYear()}-${h.pad(d.getMonth() + 1)}`); }
  const roles = [...new Set(A.map((a) => a.role || a.title).filter(Boolean) as string[])];
  const mat = roles.map((rl) => {
    const l = A.filter((a) => (a.role || a.title) === rl);
    return { rl, vals: months.map((mm) => h.sopPct(l.filter((a) => h.inM(a.date, mm)))), cur: h.sopPct(l.filter((a) => h.inM(a.date, m))) };
  }).sort((a, b) => (a.cur ?? 101) - (b.cur ?? 101));
  const weak = mat.filter((x) => x.cur != null && x.cur < T);
  return gloss(
    <>
      {weak.length ? (
        <div className="alert warn">
          <Icon name="alert" />
          <div>
            <b><Mix parts={['وظائف تحت هدف الالتزام هذا الشهر: ', ...weak.slice(0, 3).flatMap((x, i) => [i ? '، ' : '', `${x.rl} `, <span className="num">{`${x.cur}%`}</span>])]} /></b>
            يُنصح بجلسة تدريب على الإجراء ثم إعادة التدقيق.
          </div>
        </div>
      ) : null}
      <section className="card">
        <h2><Icon name="chart" />الالتزام لكل وظيفة شهراً بشهر<span className="meta">{`الهدف ${T}% · إعادة التدقيق تحت ${RD}%`}</span></h2>
        {mat.length ? (
          <div className="tbl-wrap">
            <table className="sla-t">
              <thead><tr><th>الوظيفة</th>{months.map((mm) => <th key={mm}>{h.monthName(mm)}</th>)}</tr></thead>
              <tbody>
                {mat.map((x) => (
                  <tr key={x.rl}>
                    <td><b>{x.rl}</b></td>
                    {x.vals.map((v, i) => v == null
                      ? <td className="num" style={{ color: 'var(--muted)' }} key={i}>—</td>
                      : <td className="num" key={i}><span className={`pill ${v >= T ? 'ok' : v >= RD ? 'warn' : 'bad'}`}>{`${v}%`}</span></td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <div className="empty">لا توجد تدقيقات SOP مكتملة بعد.</div>}
      </section>
    </>,
  );
}
