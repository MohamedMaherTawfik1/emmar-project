import type { ReactNode } from 'react';
import { hqi, useLegacyTick, type Audit, type Capa, type SopRow, type WalkItem } from '../bridge/hqi';
import { Act } from '../components/Act';
import { Icon } from '../components/Icon';
import { SopMatrix, TpList } from '../components/TrainingParts';
import { PageHeader } from '../components/PageHeader';
import { gloss } from '../components/gloss';

/**
 * جولات التدقيق — replaces legacy V.audr and aurSopUpdate(). Two modes: all audit rounds, or «تدقيق تطبيق الـSOP»
 * (the training manager always; the quality manager by choosing it). Page state stays in legacy `AUR`.
 * Plan items and the per-job monthly matrix are shared React parts (components/TrainingParts.tsx).
 * Scheduling, opening a round, retraining and corrective actions run the legacy actions.
 */
export function AuditRoundsView() {
  useLegacyTick();
  const h = hqi();
  const AUR = h.AUR;
  const sm = h.aurSopOnly();
  const tabs: [typeof AUR.tab, string, string][] = sm
    ? [['s', 'خطة التدقيق', 'repeat'], ['r', 'نتائج التطبيق', 'rounds'], ['a', 'إعادة التدريب والتدقيق', 'training'], ['c', 'متابعة التطبيق', 'check']]
    : [['s', 'الجدول', 'repeat'], ['r', 'النتائج والمخالفات', 'rounds'], ['a', 'الإجراءات التصحيحية', 'capa'], ['c', 'متابعة الإغلاق', 'check']];
  // «عرض» only: the results tab, and a department account sees its own department
  const vo = !h.audrUse();
  const tabsV = vo ? tabs.filter((t) => t[0] === 'r') : tabs;
  if (vo) { AUR.tab = 'r'; if (h.myDept() && !h.can('training')) AUR.dept = h.myDept(); }
  if (h.hubOn() && !['s', 'r'].includes(AUR.tab)) AUR.tab = 's';
  const ms = [...new Set([h.today().slice(0, 7), ...h.S.audits.map((a) => String(a.date || '').slice(0, 7)).filter(Boolean)])].sort().reverse().slice(0, 12);
  const set = (k: 'hotel' | 'dept' | 'm', v: string) => { AUR[k] = v; h.updateView(); };
  const gated = (act: string) => h.ROLE !== 'admin' && !h.canAct(act);

  return gloss(
    <>
      <PageHeader
        title={sm ? 'تدقيق تطبيق الـSOP' : 'جولات التدقيق'}
        sub={sm ? `التأكد من تطبيق الموظفين لإجراءات التشغيل القياسية: تدقيق كل إجراء ووظيفة، ونسبة التطبيق مقابل الهدف ${h.SOP_TARGET}%، وإعادة التدريب لمن هم دون الهدف ثم إعادة التدقيق` : 'جدولة جولات التدقيق لكل قسم، ونتائجها ومخالفاتها، والإجراءات التصحيحية بالمسؤول والمدة، ومتابعة الإغلاق'}
      >
        {vo ? null : <>
          <Act className="btn pri" act="sch-new" icon="plus" label="جدولة جولة" />
          {h.can('rounds') || h.can('sop') ? <a className="btn" href="#rounds"><Icon name="rounds" />بدء جولة الآن</a> : null}
        </>}
      </PageHeader>
      {h.canSee('rounds') && h.canSee('sop') ? (
        <div className="seg" role="group" style={{ marginBottom: 10 }}>
          <button type="button" data-act="aur-kind" data-k="" aria-pressed={!AUR.kind} hidden={gated('aur-kind')}>كل جولات التدقيق</button>
          <button type="button" data-act="aur-kind" data-k="sop" aria-pressed={AUR.kind === 'sop'} hidden={gated('aur-kind')}>تدقيق تطبيق الـSOP</button>
        </div>
      ) : null}
      {tabsV.length > 1 && !h.hubOn() ? (
        <div className="aic-tabs" role="tablist" style={{ marginBottom: 12 }}>
          {tabsV.map(([k, t, ic]) => <button role="tab" key={k} className={AUR.tab === k ? 'on' : ''} data-act="aur-tab" data-t={k} hidden={gated('aur-tab')}><Icon name={ic} />{t}</button>)}
        </div>
      ) : null}
      <section className="card">
        <div className="filters">
          {h.hotels().length > 1 ? (
            <label className="fld">الفندق
              <select value={AUR.hotel} onChange={(e) => set('hotel', e.target.value)}>
                <option value="">كل الفنادق</option>
                {h.hotels().map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
              </select>
            </label>
          ) : null}
          <label className="fld">القسم
            <select value={AUR.dept} disabled={vo && !!h.myDept() && !h.can('training')} onChange={(e) => set('dept', e.target.value)}>
              <option value="">كل الأقسام</option>
              {h.DEPTS.map((d) => <option key={d}>{d}</option>)}
            </select>
          </label>
          {AUR.tab === 's' ? null : (
            <label className="fld">الشهر
              <select value={AUR.m} onChange={(e) => set('m', e.target.value)}>
                <option value="">كل الأشهر</option>
                {ms.map((m) => <option key={m} value={m}>{h.monthName(m)}</option>)}
              </select>
            </label>
          )}
        </div>
      </section>
      {!h.loaded ? <><section className="kpis" /><div className="card empty">جارٍ تحميل البيانات…</div></> : sm ? <SopBody /> : <RoundsBody />}
    </>,
  );
}

const Kpi = ({ ic, v, l, cls = '' }: { ic: string; v: ReactNode; l: string; cls?: string }) => (
  <div className={`card kpi ${cls}`}><span className="ic"><Icon name={ic} /></span><span className="v num">{v}</span><span className="l">{gloss(l)}</span></div>
);
const Tbl = ({ head, children }: { head: (string | false)[]; children: ReactNode }) => (
  <div className="tbl-wrap">
    <table className="sla-t">
      <thead><tr>{head.filter((x) => x !== false).map((x, i) => <th key={i}>{gloss(x)}</th>)}</tr></thead>
      <tbody>{children}</tbody>
    </table>
  </div>
);
const Open = ({ act, id, label }: { act: string; id: string; label: string }) => (
  <button className="btn sm ghost" data-act={act} data-id={id} hidden={hqi().ROLE !== 'admin' && !hqi().canAct(act)}>{gloss(label)}</button>
);

/* ---------- all audit rounds ---------- */
function RoundsBody() {
  const h = hqi();
  const AUR = h.AUR;
  const A = h.aurAudits();
  const C = h.aurCapa() as (Capa & WalkItem)[];
  const td = h.today();
  const open = C.filter((c) => c.status !== 'مغلقة');
  const late = open.filter((c) => h.aState(c).k === 'overdue');
  const SC = h.S.schedules.filter((x) => (!AUR.hotel || x.hotel === AUR.hotel) && (!AUR.dept || (x.dept || h.aurCl(x.checklistId)?.dept || '') === AUR.dept));
  const up = SC.filter((x) => h.schState(x).k !== 'done' && (x.date || '') >= td);
  const miss = SC.filter((x) => h.schState(x).k !== 'done' && (x.date || '') < td);
  const pcts = A.map((a) => Number(a.pct)).filter((v) => v >= 0);
  const avgP = pcts.length ? Math.round(pcts.reduce((a, b) => a + b, 0) / pcts.length * 10) / 10 : null;
  const fails = A.reduce((n, a) => n + (Number(a.fail) || 0), 0);
  const cl = C.length ? Math.round((C.length - open.length) / C.length * 100) : null;
  const multi = h.hotels().length > 1;

  const kpis = (
    <section className="kpis">
      <Kpi ic="repeat" v={up.length} l="جولات قادمة" />
      <Kpi ic="late" v={miss.length} l="جولات فات موعدها" cls={miss.length ? 'bad' : 'ok'} />
      <Kpi ic="rounds" v={avgP == null ? '—' : `${avgP}%`} l={`متوسط النتائج · ${A.length} جولة`} />
      <Kpi ic="alert" v={fails} l="مخالفات (بنود غير مطابقة)" cls={fails ? 'warn' : 'ok'} />
      <Kpi ic="capa" v={cl == null ? '—' : `${cl}%`} l={`إغلاق الإجراءات · ${late.length} متأخر`} cls={late.length ? 'bad' : cl != null && cl >= 90 ? 'ok' : ''} />
    </section>
  );
  const body = (children: ReactNode) => gloss(<>{kpis}<div id="body">{children}</div></>);

  if (AUR.tab === 's') {
    const dOf = (x: { dept?: string; checklistId?: string }) => x.dept || h.aurCl(x.checklistId)?.dept || '';
    const L = [...miss, ...up].sort((a, b) => String(a.date).localeCompare(String(b.date)));
    return body(
      <section className="card">
        <h2><Icon name="repeat" />جدول جولات التدقيق<span className="meta num">{L.length}</span></h2>
        {L.length ? (
          <Tbl head={['التاريخ', 'الجولة', 'القسم المستهدف', multi && 'الفندق', 'المسؤول', 'الحالة', '']}>
            {L.map((x) => {
              const st = h.schState(x);
              return (
                <tr key={x.id}>
                  <td className="num">{h.fDate(x.date || '')}</td>
                  <td><b>{x.title || h.aurCl(x.checklistId)?.title || ''}</b></td>
                  <td>{dOf(x) || '—'}</td>
                  {multi ? <td>{h.hName(x.hotel)}</td> : null}
                  <td>{x.assigneeName || 'أي شخص'}</td>
                  <td><span className={`pill ${st.cls}`}>{st.label}</span></td>
                  <td><Open act="sch-open" id={x.id} label="فتح" /></td>
                </tr>
              );
            })}
          </Tbl>
        ) : <div className="empty">لا توجد جولات مجدولة. اضغطي «جدولة جولة» وحددي القسم المستهدف والمسؤول والتكرار.</div>}
      </section>,
    );
  }
  if (AUR.tab === 'r') {
    const L = A.slice().sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
    return body(
      <section className="card">
        <h2><Icon name="rounds" />نتائج الجولات والمخالفات<span className="meta num">{L.length}</span></h2>
        {L.length ? (
          <Tbl head={['التاريخ', 'الجولة', 'القسم', multi && 'الفندق', 'النتيجة', 'المخالفات', 'المدقق', '']}>
            {L.slice(0, 80).map((a) => (
              <tr key={a.id}>
                <td className="num">{h.fDate(a.date || '')}</td>
                <td><b>{a.title || ''}</b>{a.room ? <><br /><small>{`غرفة ${a.room}`}</small></> : null}</td>
                <td>{a.dept || '—'}</td>
                {multi ? <td>{h.hName(a.hotel)}</td> : null}
                <td><span className={`pct num ${h.gradeCls(a.pct)}`}>{h.fPct(a.pct)}</span></td>
                <td className={`num ${Number(a.fail) ? 'bad-t' : ''}`}>{Number(a.fail) || 0}</td>
                <td>{a.byName || ''}</td>
                <td><Open act="open-audit" id={a.id} label="التقرير" /></td>
              </tr>
            ))}
          </Tbl>
        ) : <div className="empty">لا توجد جولات مكتملة في هذا النطاق.</div>}
      </section>,
    );
  }
  if (AUR.tab === 'a') {
    const L = C.slice().sort((a, b) => Number(a.status === 'مغلقة') - Number(b.status === 'مغلقة') || String(a.due || '9').localeCompare(String(b.due || '9')));
    return body(
      <section className="card">
        <h2><Icon name="capa" />الإجراءات التصحيحية من الجولات<span className="meta num">{L.length}</span></h2>
        {L.length ? (
          <Tbl head={['رقم', 'الملاحظة / المخالفة', 'القسم', 'المسؤول عن التنفيذ', 'المدة (الموعد)', 'الحالة', '']}>
            {L.slice(0, 120).map((c) => {
              const st = h.aState(c);
              return (
                <tr key={c.id}>
                  <td className="num">{c.no || ''}</td>
                  <td>{String(c.observation || (c.title as string) || '').slice(0, 120)}<br /><small>{h.hName(c.hotel) + (c.room ? ' · غرفة ' + c.room : '')}</small></td>
                  <td>{c.dept || '—'}</td>
                  <td>{c.owner || '—'}</td>
                  <td className="num">{c.due ? h.fDate(c.due) : '—'}</td>
                  <td><span className={`pill ${st.cls || ''}`}>{st.label || c.status || ''}</span></td>
                  <td>{h.can('capa') ? <Open act="edit-a" id={c.id} label="فتح" /> : null}</td>
                </tr>
              );
            })}
          </Tbl>
        ) : <div className="empty">لا توجد إجراءات تصحيحية من الجولات في هذا النطاق.</div>}
      </section>,
    );
  }
  const ds = [...new Set([...h.DEPTS, ...C.map((c) => c.dept).filter(Boolean) as string[]])].map((d) => {
    const l = C.filter((c) => c.dept === d), o = l.filter((c) => c.status !== 'مغلقة');
    return { d, n: l.length, cl: l.length - o.length, o: o.length, late: o.filter((c) => h.aState(c).k === 'overdue').length,
      ev: o.filter((c) => (c.afterPhotos || []).length).length, pct: l.length ? Math.round((l.length - o.length) / l.length * 100) : null };
  }).filter((x) => x.n);
  return body(
    <section className="card">
      <h2><Icon name="check" />متابعة الإغلاق حسب القسم</h2>
      {ds.length ? (
        <Tbl head={['القسم', 'الملاحظات', 'مغلقة', 'مفتوحة', 'متأخرة', 'بانتظار التحقق (صور بعد)', 'نسبة الإغلاق']}>
          {ds.map((x) => (
            <tr key={x.d}>
              <td><b>{x.d}</b></td><td className="num">{x.n}</td><td className="num">{x.cl}</td><td className="num">{x.o}</td>
              <td className={`num ${x.late ? 'bad-t' : ''}`}>{x.late}</td><td className="num">{x.ev}</td>
              <td><div className="tp-bar sm"><i style={{ width: `${x.pct || 0}%` }} /></div><small className="num">{x.pct == null ? '—' : `${x.pct}%`}</small></td>
            </tr>
          ))}
        </Tbl>
      ) : <div className="empty">لا توجد ملاحظات من الجولات في هذا النطاق.</div>}
      {late.length ? <>
        <h3 style={{ marginTop: 14 }}>المتأخرة</h3>
        {late.slice(0, 10).map((c) => (
          <div className="arow" style={{ cursor: 'default' }} key={c.id}>
            <span><b>{`${c.dept || ''} · ${h.hName(c.hotel)}`}</b></span>
            <span className="pill bad">{h.aState(c).label || 'متأخر'}</span>
            <small>{String(c.observation || '').slice(0, 110) + (c.owner ? ' · المسؤول: ' + c.owner : '')}</small>
          </div>
        ))}
      </> : null}
    </section>,
  );
}

/* ---------- SOP application audits ---------- */
function SopBody() {
  const h = hqi();
  const AUR = h.AUR;
  const T = h.SOP_TARGET, RD = h.SOP_REDO;
  const A = h.aurAudits();
  const H = (x: { hotel?: string }) => !AUR.hotel || x.hotel === AUR.hotel;
  const D = (d?: string) => !AUR.dept || (d || '') === AUR.dept;
  const R: SopRow[] = h.sopRows().filter((x) => H(x.r) && D(x.cl?.dept));
  const below = A.filter((a) => a.pct != null && a.pct < T);
  const redo = R.filter((x) => x.redo);
  const RT = (h.S.trplan || []).filter((x) => x.auditId && H(x) && D(x.dept));
  const pcts = A.map((a) => Number(a.pct)).filter((v) => v >= 0);
  const avgP = pcts.length ? Math.round(pcts.reduce((a, b) => a + b, 0) / pcts.length * 10) / 10 : null;
  const multi = h.hotels().length > 1;
  const pctPill = (v: number | null | undefined) => (
    <span className={`pill ${v == null ? '' : v >= T ? 'ok' : v >= RD ? 'warn' : 'bad'}`}>{v == null ? '—' : `${v}%`}</span>
  );

  const kpis = (
    <section className="kpis">
      <Kpi ic="check" v={avgP == null ? '—' : `${avgP}%`} l={`متوسط تطبيق الـSOP · الهدف ${T}% · ${A.length} تدقيق`} cls={avgP == null ? '' : avgP >= T ? 'ok' : 'bad'} />
      <Kpi ic="alert" v={below.length} l="تدقيقات دون الهدف" cls={below.length ? 'warn' : 'ok'} />
      <Kpi ic="late" v={R.filter((x) => x.st.k === 'late').length} l="تدقيقات متأخرة عن موعدها" cls={R.some((x) => x.st.k === 'late') ? 'bad' : 'ok'} />
      <Kpi ic="repeat" v={redo.length} l={`تحتاج إعادة تدقيق (أقل من ${RD}%)`} cls={redo.length ? 'bad' : 'ok'} />
      <Kpi ic="training" v={`${RT.filter((x) => x.status === 'منفذة').length}/${RT.length}`} l="إعادة تدريب (منفذ/مجدول)" />
    </section>
  );
  const body = (children: ReactNode) => gloss(<>{kpis}<div id="body">{children}</div></>);

  if (AUR.tab === 's') {
    const L = R.slice().sort((a, b) => String(a.due).localeCompare(String(b.due)));
    return body(
      <section className="card">
        <h2>
          <Icon name="repeat" />خطة تدقيق تطبيق الـSOP<span className="meta num">{L.length}</span>
          {h.can('sop') ? <Act className="btn sm" act="sop-add" icon="plus" label="إضافة إجراء للخطة" style="margin-inline-start:auto" /> : null}
        </h2>
        {L.length ? (
          <Tbl head={['الإجراء (SOP)', 'الوظيفة', 'القسم', multi && 'الفندق', 'آخر نتيجة', 'الموعد القادم', 'السبب', 'الحالة']}>
            {L.map((x) => (
              <tr key={x.r.id}>
                <td><b>{x.cl?.title || 'قائمة محذوفة'}</b></td>
                <td>{x.r.role || 'كل الوظائف'}</td>
                <td>{x.cl?.dept || '—'}</td>
                {multi ? <td>{h.hName(x.r.hotel)}</td> : null}
                <td>{pctPill(x.last?.pct ?? null)}{x.last ? <><br /><small>{h.fDate(x.last.date)}</small></> : null}</td>
                <td className="num">{h.fDate(x.due || '')}</td>
                <td><small>{x.why}</small></td>
                <td><span className={`pill ${x.st.cls}`}>{x.st.label}</span></td>
              </tr>
            ))}
          </Tbl>
        ) : <div className="empty">لا توجد إجراءات في خطة التدقيق. أضيفي إجراءً بزر «إضافة إجراء للخطة» وحددي الوظيفة وتكرار التدقيق.</div>}
        <p className="note" style={{ margin: '8px 0 0' }}>{`التدقيق يُنفَّذ من «بدء جولة الآن» باختيار قائمة الـSOP والوظيفة. نتيجة أقل من ${RD}% تُعيد التدقيق بعد 7 أيام تلقائياً.`}</p>
      </section>,
    );
  }
  if (AUR.tab === 'r') {
    const L = A.slice().sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
    return body(
      <section className="card">
        <h2><Icon name="rounds" />نتائج تدقيق تطبيق الـSOP<span className="meta num">{L.length}</span></h2>
        {L.length ? (
          <Tbl head={['التاريخ', 'الإجراء (SOP)', 'الوظيفة', 'القسم', multi && 'الفندق', 'نسبة التطبيق', 'بنود غير مطبّقة', 'المدقق', '']}>
            {L.slice(0, 100).map((a) => {
              const rt = (h.S.trplan || []).find((x) => x.auditId === a.id);
              return (
                <tr key={a.id}>
                  <td className="num">{h.fDate(a.date || '')}</td>
                  <td><b>{String(a.title || '').split(' · ')[0]}</b></td>
                  <td>{a.role || '—'}</td>
                  <td>{a.dept || '—'}</td>
                  {multi ? <td>{h.hName(a.hotel)}</td> : null}
                  <td>{pctPill(a.pct ?? null)}</td>
                  <td className={`num ${Number(a.fail) ? 'bad-t' : ''}`}>{Number(a.fail) || 0}</td>
                  <td>{a.byName || ''}</td>
                  <td>
                    <span className="row-btns">
                      <Open act="open-audit" id={a.id} label="البنود" />
                      {a.pct != null && a.pct < T ? (rt
                        ? <span className={`pill ${rt.status === 'منفذة' ? 'ok' : 'warn'}`}>{`إعادة تدريب: ${rt.status}`}</span>
                        : h.can('training') ? <Act className="btn sm pri" act="aur-rt" id={a.id} icon="training" label="إعادة تدريب" /> : null) : null}
                    </span>
                  </td>
                </tr>
              );
            })}
          </Tbl>
        ) : <div className="empty">لا توجد تدقيقات SOP مكتملة في هذا النطاق.</div>}
      </section>,
    );
  }
  if (AUR.tab === 'a') {
    const L = RT.slice().sort((a, b) => String(b.date).localeCompare(String(a.date)));
    return body(
      <>
        <section className="card">
          <h2><Icon name="training" />إعادة التدريب بعد التدقيق<span className="meta num">{L.length}</span></h2>
          {L.length
            ? <TpList items={L} ed={h.can('training')} />
            : <p className="note" style={{ margin: 0 }}>لا توجد إعادة تدريب بعد. من «نتائج التطبيق» اضغطي «إعادة تدريب» عند أي تدقيق دون الهدف.</p>}
        </section>
        <section className="card">
          <h2><Icon name="repeat" />تحتاج إعادة تدقيق<span className="meta num">{redo.length}</span></h2>
          {redo.length ? redo.map((x) => (
            <div className="arow" style={{ cursor: 'default' }} key={x.r.id}>
              <span><b>{(x.cl?.title || '') + (x.r.role ? ' · ' + x.r.role : '')}</b></span>
              <span className={`pill ${x.st.cls}`}>{x.st.label}</span>
              <small>{`آخر نتيجة ${x.last?.pct ?? '—'}% · ${h.hName(x.r.hotel)} · الموعد ${h.fDate(x.due || '')}`}</small>
            </div>
          )) : <p className="note" style={{ margin: 0 }}>لا يوجد إجراء يحتاج إعادة تدقيق.</p>}
        </section>
      </>,
    );
  }
  // application follow-up: each procedure and job — the latest result against the target, retraining and the re-audit after it
  const G: Record<string, Audit[]> = {};
  A.forEach((a) => { const key = `${a.checklistId}|${a.role || ''}|${a.hotel}`; (G[key] = G[key] || []).push(a); });
  const rows = Object.values(G).map((l) => {
    l.sort((a, b) => String(b.date).localeCompare(String(a.date)));
    const last = l[0];
    const rt = (h.S.trplan || []).filter((x) => l.some((a) => a.id === x.auditId)).sort((a, b) => String(b.date).localeCompare(String(a.date)))[0];
    const after = rt && rt.status === 'منفذة' ? l.find((a) => (a.date || '') > (rt.date || '')) : null;
    const st: [string, string] = last.pct == null ? ['', '—'] : last.pct >= T ? ['ok', 'مطبّق'] : rt && rt.status !== 'منفذة' ? ['warn', 'إعادة تدريب مجدولة']
      : rt && !after ? ['warn', 'بانتظار إعادة التدقيق'] : last.pct >= RD ? ['warn', 'دون الهدف'] : ['bad', 'يحتاج إعادة تدريب'];
    return { last, n: l.length, prev: l[1]?.pct ?? null, rt, st };
  }).sort((a, b) => (a.last.pct ?? 101) - (b.last.pct ?? 101));
  return body(
    <>
      <section className="card">
        <h2><Icon name="check" />متابعة تطبيق الـSOP لكل إجراء ووظيفة<span className="meta num">{rows.length}</span></h2>
        {rows.length ? (
          <Tbl head={['الإجراء (SOP)', 'الوظيفة', multi && 'الفندق', 'آخر نتيجة', 'السابقة', 'التدقيقات', 'إعادة التدريب', 'الحالة']}>
            {rows.map((x) => (
              <tr key={x.last.id}>
                <td><b>{String(x.last.title || '').split(' · ')[0]}</b></td>
                <td>{x.last.role || '—'}</td>
                {multi ? <td>{h.hName(x.last.hotel)}</td> : null}
                <td>{pctPill(x.last.pct ?? null)}<br /><small>{h.fDate(x.last.date || '')}</small></td>
                <td className="num">{x.prev == null ? '—' : `${x.prev}%`}</td>
                <td className="num">{x.n}</td>
                <td>{x.rt ? `${x.rt.status} · ${h.fDate(x.rt.date || '')}` : '—'}</td>
                <td><span className={`pill ${x.st[0]}`}>{x.st[1]}</span></td>
              </tr>
            ))}
          </Tbl>
        ) : <div className="empty">لا توجد تدقيقات SOP مكتملة في هذا النطاق.</div>}
      </section>
      <SopMatrix A={A} />
    </>,
  );
}
